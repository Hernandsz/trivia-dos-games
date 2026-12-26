// Núcleo da biblioteca de peças: construtor de geometria, junção e peças móveis.
// Tudo é acumulado por material (cor vai nos vértices), então cada peça sai com poucas malhas.
import * as THREE from 'three';
import { mat, glifo } from './materiais.js';

export function aleat(s = 1) { // gerador com semente
  let a = (typeof s === 'string' ? [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) : (s * 2654435761) | 0) >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.entre = (x, y) => x + (y - x) * f();
  f.um = l => l[Math.floor(f() * l.length)];
  f.int = (x, y) => Math.floor(f.entre(x, y + 1));
  return f;
}
const cc = new Map();
export function corLin(c) {
  const k = c && c.isColor ? '#' + c.getHexString() : c;
  let v = cc.get(k); if (!v) { const q = new THREE.Color(k); const l = q.r * .3 + q.g * .59 + q.b * .11, d = .24; v = [q.r + (l - q.r) * d, q.g + (l - q.g) * d, q.b + (l - q.b) * d]; cc.set(k, v); } return v;
}
export const escurece = (c, f) => { const q = new THREE.Color(c); const h = {}; q.getHSL(h); return q.setHSL(h.h, h.s, Math.min(1, h.l * f)).getHex(); };

// ---- caixa chanfrada: topologia pronta, só preenche
const TOPO = (() => {
  const montar = chan => {
    const tris = [], v = (s, a) => ({ s, a });
    const poe = (lista, n) => {
      const L = Math.hypot(...n), nn = n.map(k => k / L), P = lista.map(q => q.s.map((s, k) => s * (k === q.a || !chan ? 1 : .7)));
      for (let i = 1; i < lista.length - 1; i++) {
        const [A, B, C] = [P[0], P[i], P[i + 1]], u = B.map((x, k) => x - A[k]), w = C.map((x, k) => x - A[k]);
        const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const ok = c[0] * nn[0] + c[1] * nn[1] + c[2] * nn[2] > 0;
        const d = nn.map(Math.abs).indexOf(Math.max(...nn.map(Math.abs)));
        for (const q of ok ? [lista[0], lista[i], lista[i + 1]] : [lista[0], lista[i + 1], lista[i]]) tris.push({ s: q.s, a: q.a, n: nn, d });
      }
    };
    const S = [-1, 1], mk = (a, sa, b, sb, c, sc) => { const s = [0, 0, 0]; s[a] = sa; s[b] = sb; s[c] = sc; return s; };
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3;
      for (const sa of S) { const n = [0, 0, 0]; n[a] = sa; poe([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => v(mk(a, sa, b, p, c, q), a)), n); }
      if (chan) for (const sb of S) for (const sc of S) { const n = [0, 0, 0]; n[b] = sb; n[c] = sc;
        poe([v(mk(a, -1, b, sb, c, sc), b), v(mk(a, 1, b, sb, c, sc), b), v(mk(a, 1, b, sb, c, sc), c), v(mk(a, -1, b, sb, c, sc), c)], n); } }
    if (chan) for (const x of S) for (const y of S) for (const z of S) poe([0, 1, 2].map(a => v([x, y, z], a)), [x, y, z]);
    return tris;
  };
  return { liso: montar(false), chan: montar(true) };
})();
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), N3 = new THREE.Matrix3();
const cacheG = new Map(); // geometrias unitárias não indexadas
const pega = (k, f) => { let g = cacheG.get(k); if (!g) { const b = f(); g = b.index ? b.toNonIndexed() : b; cacheG.set(k, g); } return g; };

export class Obra {
  constructor(nome, { semente = 1, ao = true, pai = null } = {}) {
    this.nome = nome; this.r = pai ? pai.r : aleat(semente); this.ao = ao; this.pai = pai; this.raiz = pai ? pai.raiz : this;
    this.g = new THREE.Group(); this.g.name = nome; this.quadroM = new THREE.Matrix4(); this.lotes = new Map(); this.filhos = []; this.extra = [];
    if (!pai) { this.partes = {}; this.obras = {}; this.caixas = Obra.depura ? [] : null; }
  }
  // sistema de coordenadas temporário
  em(x, y, z, rot, fn) {
    if (typeof rot === 'function') { fn = rot; rot = {}; }
    const antes = this.quadroM.clone();
    this.quadroM.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot.rx || 0, rot.ry || 0, rot.rz || 0)), new THREE.Vector3(1, 1, 1).multiplyScalar(rot.s || 1)));
    fn(this); this.quadroM.copy(antes); return this;
  }
  // peça móvel: em repouso posição e rotação são zero. nome terminado em [] vai para uma lista
  parte(nome, x, y, z, mov = null, extra = {}) {
    const f = new Obra(nome.replace('[]', ''), { pai: this, ao: false });
    const suporte = new THREE.Group(); suporte.name = 'eixo';
    M.makeTranslation(x, y, z); suporte.matrix.multiplyMatrices(this.quadroM, M); suporte.matrix.decompose(suporte.position, suporte.quaternion, suporte.scale);
    if (extra.rx || extra.ry || extra.rz) suporte.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(extra.rx || 0, extra.ry || 0, extra.rz || 0)));
    suporte.add(f.g); f.suporte = suporte; f.g.userData.movel = true; f.g.userData.mov = mov;
    if (extra.luz !== undefined) { const m = mat('luz').clone(); m.emissive.set(extra.luz); m.emissiveIntensity = extra.aceso ? 1.4 : 0; m.userData = { ...m.userData, proprio: true }; f.matLuz = m; f.g.userData.luz = m; }
    this.filhos.push(f);
    const P = this.raiz.partes;
    if (nome.endsWith('[]')) { const k = nome.slice(0, -2); (P[k] ||= []).push(f.g); f.g.name = k + (P[k].length - 1); } else { P[nome] = f.g; this.raiz.obras[nome] = f; }
    return f;
  }
  _lote(m) { const k = m === 'luz' && this.matLuz ? this.matLuz : typeof m === 'string' ? mat(m) : m; let l = this.lotes.get(k); if (!l) this.lotes.set(k, l = { p: [], n: [], u: [], c: [] }); return l; }
  _matriz(x, y, z, o) {
    EU.set(o.rx || 0, o.ry || 0, o.rz || 0, o.ordem || 'XYZ'); Q.setFromEuler(EU); V.set(x, y, z); V2.set(1, 1, 1); if (o.s) V2.set(...o.s);
    M.compose(V, Q, V2).premultiply(this.quadroM); N3.getNormalMatrix(M); return M;
  }
  _grava(m, cor, P, N, U, C) { // matriz já em M/N3
    const n = P.length / 3, c = corLin(cor ?? 0xffffff), p2 = new Float32Array(n * 3), n2 = new Float32Array(n * 3), c2 = new Float32Array(n * 3), e = M.elements, q = N3.elements;
    const mt = typeof m === 'string' ? mat(m) : m, vf = (mt.userData.ganho || 1) * (mt.userData.grao ? 1 + (this.r() - .5) * .12 : 1), inv = M.determinant() < 0;
    let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) {
      const j = inv ? (i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i) : i, k = j * 3, x = P[k], y = P[k + 1], z = P[k + 2], t = i * 3;
      const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
      p2[t] = X; p2[t + 1] = Y; p2[t + 2] = Z;
      const nx = N[k], ny = N[k + 1], nz = N[k + 2]; let A = q[0] * nx + q[3] * ny + q[6] * nz, B = q[1] * nx + q[4] * ny + q[7] * nz, D = q[2] * nx + q[5] * ny + q[8] * nz; let L = Math.hypot(A, B, D) || 1;
      if (m === 'folha') { A *= .35; D *= .35; B = Math.abs(B) * .35 + L; L = Math.hypot(A, B, D) || 1; } n2[t] = A / L; n2[t + 1] = B / L; n2[t + 2] = D / L;
      let f = vf; if (this.ao && m !== 'letras' && !mt.name.startsWith('sangue')) { if (B / L < -.5) f *= .6; if (Y < .3) f *= .72 + .28 * Math.max(0, Y) / .3; }
      const cv = C ? [C[k], C[k + 1], C[k + 2]] : c;
      c2[t] = cv[0] * f; c2[t + 1] = cv[1] * f; c2[t + 2] = cv[2] * f;
      if (X < a[0]) a[0] = X; if (Y < a[1]) a[1] = Y; if (Z < a[2]) a[2] = Z; if (X > b[0]) b[0] = X; if (Y > b[1]) b[1] = Y; if (Z > b[2]) b[2] = Z;
    }
    let u2 = U; if (inv) { u2 = new Float32Array(U.length); for (let i = 0; i < n; i++) { const j = i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i; u2[i * 2] = U[j * 2]; u2[i * 2 + 1] = U[j * 2 + 1]; } }
    const l = this._lote(m); l.p.push(p2); l.n.push(n2); l.u.push(u2); l.c.push(c2);
    if (this.raiz.caixas) this.raiz.caixas.push({ o: this, a, b, m });
    return this;
  }
  // caixa: x,z no centro, y na BASE. ch = chanfro (automático; 0 desliga)
  cx(m, cor, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    const men = Math.min(w, h, d), c = o.ch === undefined ? (men >= .02 ? Math.min(.007, men * .14) : 0) : Math.min(o.ch, men * .49);
    const T = c > 0 ? TOPO.chan : TOPO.liso, H = [w / 2, h / 2, d / 2], n = T.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
    const mt = typeof m === 'string' ? mat(m) : m, es = mt.userData.esc || 1, gr = mt.userData.grao, oy = gr ? this.r() * 5 : 0, ox = gr ? this.r() * 5 : 0, D = [w, h, d], cc = gr ? [0, 0, 0] : [x, y + h / 2, z];
    for (let i = 0; i < n; i++) {
      const t = T[i], k = i * 3;
      for (let e = 0; e < 3; e++) { P[k + e] = t.s[e] * (e === t.a ? H[e] : H[e] - c); N[k + e] = t.n[e]; }
      let a = t.d === 0 ? 2 : 0, b = t.d === 1 ? 2 : 1; if (gr && (o.vira ? D[b] < D[a] : D[b] > D[a])) [a, b] = [b, a];
      U[i * 2] = (P[k + a] + cc[a]) / es + ox; U[i * 2 + 1] = (P[k + b] + cc[b]) / es + oy;
    }
    // topo mais estreito/largo (afunila): escala x,z de cima
    if (o.topo) { const [tx, tz] = [].concat(o.topo, o.topo); for (let i = 0; i < n; i++) if (P[i * 3 + 1] > 0) { P[i * 3] *= tx; P[i * 3 + 2] *= tz; } }
    this._matriz(x, y + h / 2, z, o); return this._grava(m, cor, P, N, U);
  }
  _geo(m, cor, g, x, y, z, o, su, sv) {
    const mt = typeof m === 'string' ? mat(m) : m, es = mt.userData.esc || 1, u = g.attributes.uv.array, U = new Float32Array(u.length), gr = mt.userData.grao, ox = gr ? this.r() * 5 : 0;
    for (let i = 0; i < u.length; i += 2) { const a = u[i] * su / es, b = u[i + 1] * sv / es; U[i] = gr ? b + ox : a; U[i + 1] = gr ? a : b; }
    this._matriz(x, y, z, o); return this._grava(m, cor, g.attributes.position.array, g.attributes.normal.array, U);
  }
  // cilindro/cone: em pé, y na BASE; com eixo 'x' ou 'z' o ponto é o CENTRO
  cil(m, cor, r0, h, x = 0, y = 0, z = 0, o = {}) {
    const r1 = o.r1 ?? r0, seg = o.seg || (Math.max(r0, r1) < .008 ? 6 : Math.max(r0, r1) < .022 ? 8 : 12), rr = Math.max(r0, r1), k = `c${seg}|${(r1 / rr).toFixed(3)}|${(r0 / rr).toFixed(3)}|${(h / rr).toFixed(2)}|${o.aberto ? 1 : 0}|${o.arco || 0}|${o.ini || 0}`;
    const g = pega(k, () => new THREE.CylinderGeometry(r1 / rr, r0 / rr, h / rr, seg, 1, !!o.aberto, o.ini || 0, o.arco || Math.PI * 2));
    const op = { ...o, s: [rr, rr, rr] }; if (o.s) op.s = o.s.map(q => q * rr);
    if (o.eixo === 'x') op.rz = (o.rz || 0) + Math.PI / 2; else if (o.eixo === 'z') op.rx = (o.rx || 0) + Math.PI / 2; else y += h / 2;
    return this._geo(m, cor, g, x, y, z, op, 2 * Math.PI * rr, h);
  }
  esf(m, cor, r, x = 0, y = 0, z = 0, o = {}) {
    const a = o.seg || (r < .02 ? 6 : r < .08 ? 8 : 12), b = Math.max(4, Math.round(a * .7)), g = pega(`e${a}|${o.corte || 1}|${o.duro ? 1 : 0}`, () => { let q = new THREE.SphereGeometry(1, a, b, 0, Math.PI * 2, 0, Math.PI * (o.corte || 1)); if (o.duro) { q = q.toNonIndexed(); q.computeVertexNormals(); } return q; });
    return this._geo(m, cor, g, x, y, z, { ...o, s: (o.s || [1, 1, 1]).map(q => q * r) }, 2 * Math.PI * r, Math.PI * r);
  }
  // anel (no plano XY)
  anel(m, cor, r, t, x = 0, y = 0, z = 0, o = {}) {
    const s = o.seg || (r < .04 ? 12 : 16), st = o.st || 6, g = pega(`t${s}|${st}|${(t / r).toFixed(3)}|${o.arco || 0}`, () => new THREE.TorusGeometry(1, t / r, st, s, o.arco || Math.PI * 2));
    return this._geo(m, cor, g, x, y, z, { ...o, s: (o.s || [1, 1, 1]).map(q => q * r) }, 2 * Math.PI * r, 2 * Math.PI * t);
  }
  // torno: perfil [[raio,altura],...] girado em torno de Y, y na base
  torno(m, cor, perfil, x = 0, y = 0, z = 0, o = {}) {
    const seg = o.seg || 12, g = pega('l' + seg + (o.arco || '') + JSON.stringify(perfil), () => new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(...p)), seg, 0, o.arco || Math.PI * 2));
    const hs = perfil[perfil.length - 1][1] - perfil[0][1], rs = Math.max(...perfil.map(p => p[0]));
    return this._geo(m, cor, g, x, y, z, o, 2 * Math.PI * rs, Math.abs(hs) || rs);
  }
  // tubo por pontos (fios, alças, canos curvos)
  tubo(m, cor, pontos, r, o = {}) {
    const c = new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(...p)), !!o.fechado, 'catmullrom', o.tensao ?? .5), seg = o.seg || Math.max(4, pontos.length * 4);
    const g = new THREE.TubeGeometry(c, seg, r, o.st || (r < .008 ? 5 : 8), !!o.fechado).toNonIndexed(); return this._geo(m, cor, g, 0, 0, 0, o, 2 * Math.PI * r, c.getLength());
  }
  // haste reta entre dois pontos
  haste(m, cor, a, b, r, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); if (L < 1e-5) return this;
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    const c = A.add(B).multiplyScalar(.5); return o.quad ? this.cx(m, cor, r * 2, L, (o.esp || r * 2), c.x, c.y - L / 2, c.z, { ...o, rx: e.x, ry: e.y, rz: e.z }) : this.cil(m, cor, r, L, c.x, c.y - L / 2, c.z, { ...o, rx: e.x, ry: e.y, rz: e.z });
  }
  // extrusão de contorno 2D [[x,y],...] com espessura e, centrada em z; furos: lista de contornos
  ext(m, cor, pts, e, x = 0, y = 0, z = 0, o = {}) {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); for (const f of o.furos || []) sh.holes.push(new THREE.Path(f.map(p => new THREE.Vector2(...p))));
    const b = o.ch || 0, g0 = new THREE.ExtrudeGeometry(sh, { depth: Math.max(1e-4, e - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 6 }), g = g0.index ? g0.toNonIndexed() : g0; g.translate(0, 0, -(e - 2 * b) / 2); if ((typeof m === 'string' ? mat(m) : m).userData.esc === 0) { const u = g.attributes.uv.array, X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y), dx = Math.max(...X) - x0, dy = Math.max(...Y) - y0, P = g.attributes.position.array; for (let i = 0; i < u.length / 2; i++) { u[i * 2] = (P[i * 3] - x0) / dx; u[i * 2 + 1] = (P[i * 3 + 1] - y0) / dy; } } return this._geo(m, cor, g, x, y, z, o, 1, 1);
  }
  // superfície por anéis elípticos [{y,rx,rz,x?,z?,cor?}] — corpos, almofadas, capotes
  loft(m, cor, aneis, x = 0, y = 0, z = 0, o = {}) {
    const seg = o.seg || 12, P = [], Nn = [], U = [], C = [], pt = (a, i) => { const t = i / seg * Math.PI * 2, e = a.q || o.q || 1, c = Math.cos(t), s = Math.sin(t); return [(a.x || 0) + Math.sign(c) * Math.abs(c) ** e * a.rx, a.y, (a.z || 0) + Math.sign(s) * Math.abs(s) ** e * a.rz]; };
    const G = aneis.map(a => Array.from({ length: seg }, (_, i) => pt(a, i))), nm = G.map(l => l.map(() => new THREE.Vector3()));
    const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), F = [];
    const tri = (r) => { A.set(...G[r[0][0]][r[0][1]]); B.set(...G[r[1][0]][r[1][1]]); D.set(...G[r[2][0]][r[2][1]]); const n = B.sub(A).cross(D.sub(A)); if (n.lengthSq() < 1e-16) return; for (const [i, j] of r) nm[i][j].add(n); F.push(r); };
    for (let i = 0; i < G.length - 1; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; tri([[i, j], [i + 1, j], [i + 1, k]]); tri([[i, j], [i + 1, k], [i, k]]); }
    for (const l of nm) for (const n of l) n.normalize();
    const mt = typeof m === 'string' ? mat(m) : m, es = mt.userData.esc || 1;
    const v = (p, n, c, u) => { P.push(...p); Nn.push(n.x, n.y, n.z); U.push(...u); C.push(...corLin(c ?? cor ?? 0xffffff)); };
    for (const r of F) { const m0 = Math.min(...r.map(q => q[1])), m1 = Math.max(...r.map(q => q[1])), volta = m1 - m0 > 1; for (const [i, j] of r) { const jj = volta && j === 0 ? seg : j; v(G[i][j], nm[i][j], aneis[i].cor, [jj / seg * 2 * Math.PI * Math.max(aneis[i].rx, aneis[i].rz) / es, G[i][j][1] / es]); } if (o.uvf) { const T = r.map(q => G[q[0]][q[1]]), ce = [0, 1, 2].map(e => (T[0][e] + T[1][e] + T[2][e]) / 3); U.length -= 6; for (const p of T) U.push(...o.uvf(p, ce)); } }
    if (!o.aberto) for (const [i, up] of [[0, -1], [G.length - 1, 1]]) { const a = aneis[i], ce = [a.x || 0, a.y, a.z || 0], n = new THREE.Vector3(0, up, 0); if (a.rx < .001) continue; for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; const s = up > 0 ? [k, j] : [j, k]; v(ce, n, a.cor, [0, 0]); v(G[i][s[0]], n, a.cor, [G[i][s[0]][0] / es, G[i][s[0]][2] / es]); v(G[i][s[1]], n, a.cor, [G[i][s[1]][0] / es, G[i][s[1]][2] / es]); } }
    this._matriz(x, y, z, o); return this._grava(m, cor, new Float32Array(P), new Float32Array(Nn), new Float32Array(U), new Float32Array(C));
  }
  // face plana virada para +Z, ponto no centro. uv [u0,v0,u1,v1] opcional
  face(m, cor, w, h, x = 0, y = 0, z = 0, o = {}) {
    const a = w / 2, b = h / 2, mt = typeof m === 'string' ? mat(m) : m, es = mt.userData.esc || 0, [u0, v0, u1, v1] = o.uv || (es ? [0, 0, w / es, h / es] : [0, 0, 1, 1]);
    this._matriz(x, y, z, o); this._grava(m, cor, new Float32Array([-a, -b, 0, a, -b, 0, a, b, 0, -a, -b, 0, a, b, 0, -a, b, 0]), new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), new Float32Array([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1])); 
    return o.dupla ? this.face(m, cor, w, h, x, y, z, { ...o, dupla: false, ry: (o.ry || 0) + Math.PI }) : this;
  }
  // texto (atlas compartilhado), altura t em metros, centrado, virado para +Z
  txt(s, t, cor, x = 0, y = 0, z = 0, o = {}) {
    const L = [...String(s)].map(glifo), esp = t * 1.0, W = L.reduce((a, g) => a + g.w * esp, 0); let cx = o.alinha === 'e' ? 0 : -W / 2;
    const P = [], Nn = [], U = [];
    for (const g of L) { const c = cx + g.w * esp / 2, a = esp * .75, b = esp * .75; cx += g.w * esp; if (g.vazio) continue;
      for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { P.push(c + (i ? a : -a), j ? b : -b, 0); Nn.push(0, 0, 1); U.push(i ? g.u1 : g.u0, j ? g.v1 : g.v0); } }
    if (!P.length) return this; this._matriz(x, y, z, o); return this._grava('letras', cor, new Float32Array(P), new Float32Array(Nn), new Float32Array(U));
  }
  // superfície com imagem própria (canvas), trocável depois com pinta()
  img(canvas, w, h, x = 0, y = 0, z = 0, o = {}) {
    const t = canvas ? texturaDe(canvas) : null, basico = !!o.brilha, mt = new (basico ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ map: t, color: canvas ? 0xffffff : (o.cor ?? 0x151817), side: o.dupla ? THREE.DoubleSide : THREE.FrontSide, alphaTest: o.alfa ? .5 : 0 });
    mt.userData.proprio = true;
    const g = o.geo || new THREE.PlaneGeometry(w, h), k = new THREE.Mesh(g, mt); this._matriz(x, y, z, o); M.decompose(k.position, k.quaternion, k.scale); k.name = 'imagem'; k.receiveShadow = !basico; this.extra.push(k); this.g.userData.imagem = k;
    if (this.raiz.caixas) this.raiz.caixas.push({ o: this, a: [k.position.x - w / 2, k.position.y - h / 2, k.position.z - .01], b: [k.position.x + w / 2, k.position.y + h / 2, k.position.z + .01] });
    return k;
  }
  _fecha() {
    for (const [m, l] of this.lotes) this.g.add(malha(l, m));
    for (const e of this.extra) this.g.add(e);
    for (const f of this.filhos) { f._fecha(); this.g.add(f.suporte); }
  }
  fim(dados = {}) {
    this._fecha(); const u = this.g.userData; u.partes = this.partes; u.peca = this.nome; Object.assign(u, dados);
    if (!u.tam) { const b = new THREE.Box3().setFromObject(this.g), s = b.getSize(new THREE.Vector3()); u.tam = { x: +s.x.toFixed(3), y: +s.y.toFixed(3), z: +s.z.toFixed(3) }; u.min = { x: b.min.x, y: b.min.y, z: b.min.z }; }
    if (this.caixas) { this.g.updateMatrixWorld(true); u.caixas = this.caixas; }
    return this.g;
  }
}
const cola = L => { if (L.length === 1) return L[0]; let n = 0; for (const a of L) n += a.length; const r = new Float32Array(n); n = 0; for (const a of L) { r.set(a, n); n += a.length; } return r; };
function malha(l, m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(cola(l.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(cola(l.n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(cola(l.u), 2)); g.setAttribute('color', new THREE.BufferAttribute(cola(l.c), 3));
  g.computeBoundingSphere(); g.computeBoundingBox();
  const k = new THREE.Mesh(g, m); k.name = m.name; k.castShadow = !m.transparent && m.name !== 'letras' && m.name !== 'luz' && !m.name.startsWith('sangue'); if (m.name.startsWith('sangue')) k.userData.semRaio = true; k.receiveShadow = !m.transparent; return k;
}
export function texturaDe(canvas) { if (canvas.isTexture) return canvas; const t = canvas._tex || new THREE.CanvasTexture(canvas); canvas._tex = t; t.colorSpace = THREE.SRGBColorSpace; if (canvas._pix) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; } else t.anisotropy = 4; return t; }

/** Junta toda a geometria parada de um grupo (sala inteira, por exemplo), por material.
 *  Partes móveis, imagens próprias e o que estiver em `exceto` (ou com userData.solto) ficam como estão. */
export function junta(grupo, { exceto = [] } = {}) {
  const fora = new Set(exceto), lotes = new Map(), tira = []; grupo.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(grupo.matrixWorld).invert(), W = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const anda = o => {
    if (o !== grupo && (fora.has(o) || o.userData.movel || o.userData.solto || !o.visible)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.material.userData?.comum && o.geometry.attributes.color) {
      W.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(W); const a = o.geometry.attributes, neg = W.determinant() < 0;
      const p = new Float32Array(a.position.array), n = new Float32Array(a.normal.array), u = new Float32Array(a.uv.array), c = new Float32Array(a.color.array);
      for (let i = 0; i < p.length; i += 3) { v.fromArray(p, i).applyMatrix4(W).toArray(p, i); v.fromArray(n, i).applyMatrix3(n3).normalize().toArray(n, i); }
      if (neg) for (const [ar, k] of [[p, 3], [n, 3], [u, 2], [c, 3]]) for (let t = 0; t < ar.length; t += k * 3) for (let e = 0; e < k; e++) { const x = ar[t + k + e]; ar[t + k + e] = ar[t + 2 * k + e]; ar[t + 2 * k + e] = x; }
      let l = lotes.get(o.material); if (!l) lotes.set(o.material, l = { p: [], n: [], u: [], c: [] }); l.p.push(p); l.n.push(n); l.u.push(u); l.c.push(c); tira.push(o);
    }
    for (const f of [...o.children]) anda(f);
  };
  anda(grupo); for (const o of tira) { o.removeFromParent(); o.geometry.dispose(); }
  for (const [m, l] of lotes) { const k = malha(l, m); k.userData.junto = true; grupo.add(k); }
  return grupo;
}
/** Move uma parte: t de 0 (repouso) a 1 (fim do curso). */
export function move(parte, t) {
  const m = parte?.userData?.mov; if (!m) return; const v = (m.de || 0) + ((m.ate ?? 1) - (m.de || 0)) * t, e = m.eixo;
  if (e[0] === 'r') parte.rotation[e[1]] = v; else if (e[0] === 's') parte.scale[e[1]] = v; else parte.position[e] = v;
}
/** Põe um disco/seletor num valor inteiro (usa mov.passo). Aceita fração, para animar. */
export function gira(parte, valor) { const m = parte?.userData?.mov; if (!m) return; const v = valor * (m.passo ?? 1); if (m.eixo[0] === 'r') parte.rotation[m.eixo[1]] = v; else parte.position[m.eixo] = v; }
/** Acende (0..1 ou true/false) uma parte luminosa. */
export function acende(parte, forca = 1, cor) { const m = parte?.userData?.luz; if (!m) return; m.emissiveIntensity = (+forca) * 1.4; if (cor !== undefined) m.emissive.set(cor); }
/** Troca a imagem de uma parte com tela, papel ou foto. */
export function pinta(alvo, canvas, brilho = 1) { const k = alvo?.userData?.imagem || (alvo?.isMesh ? alvo : null); if (!k) return; const nova = canvas ? texturaDe(canvas) : null; if (!!k.material.map !== !!nova) k.material.needsUpdate = true; k.material.map = nova; k.material.color.set(nova ? 0xffffff : 0x151817).multiplyScalar(brilho); if (nova) nova.needsUpdate = true; }
/** Libera geometrias e texturas próprias (as compartilhadas ficam). */
export function descarta(grupo) { grupo.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.userData?.proprio) { o.material.map?.dispose(); o.material.dispose(); } } }); }
export const circulo = (r, n = 16, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);
export const PI = Math.PI;
/** Realça (ou tira o realce de) um objeto sem tocar nos materiais compartilhados: troca por uma cópia acesa guardada em cache. */
const claros = new Map();
export function destaca(obj, liga = true, cor = '#ffb45a', forca = .22) {
  obj.traverse(o => { if (!o.isMesh || Array.isArray(o.material)) return; const base = o.userData.matBase;
    if (!liga) { if (base) { o.material = base; delete o.userData.matBase; } return; }
    if (base || !o.material.emissive || o.material.userData.proprio && o.parent?.userData.luz) return;
    let m = claros.get(o.material); if (!m) { m = o.material.clone(); m.userData = { ...o.material.userData, realce: true }; if (!o.material.userData.proprio) claros.set(o.material, m); }
    m.emissive.set(cor); m.emissiveIntensity = forca; o.userData.matBase = o.material; o.material = m; });
}
