// lote3.js: 12 itens de gaveta, arquivo e armário de escritório e corredor. Todos de brincadeira.
//
// Cada item é feito por `item(dados, monta)`. monta(pecas,THREE) devolve {g, usa(c), quadro(dt,c)?}.
// c = {ctx, n, eu, quem}: n = quantas vezes já foi usado, eu = fui eu que usei. O que acontece depende só de n,
// então basta avisar "usou" pela rede para todos verem a mesma coisa.
// Nada aqui tem número, código, data ou nome: enfeite não pode parecer pista.
import * as THREE from 'three';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const macio = k => { k = lim(k, 0, 1); return k * k * (3 - 2 * k); };
const vai = (v, alvo, k, dt) => v + (alvo - v) * (1 - Math.exp(-k * dt));
// sobe até o meio e volta: 0 -> 1 -> 0 entre a e b
const pulso = (t, a, b) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * PI);
function sorte(s) { s = Math.imul(s + 1, 2654435761) | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ─── imagem, som e fala ──────────────────────────────────────────────────────
function tela(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; c._pix = true; // _pix: o núcleo usa pixel aparente
  fn(c.getContext('2d'), w, h); return c;
}
function suja(x, w, h, s, n = 60) { const r = sorte(s); for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${r() < .5 ? '40,28,14' : '90,74,44'},${.05 + r() * .16})`; const e = 1 + r() * 4 | 0; x.fillRect(r() * w | 0, r() * h | 0, e, e); } }
function toca(c, nome, o) { try { c.ctx?.audio?.toca?.(nome, o); } catch {} }
// som curto próprio, para o que a biblioteca não tem: f0 desliza até f1
function apito(c, obj, { f0 = 300, f1 = f0, d = .2, vol = .1, tipo = 'triangle', treme = 0, vel = 18, atraso = 0 }) {
  try {
    const a = c.ctx?.audio, k = a?.ctx; if (!k || !a.liberado || !a.bus?.d2 || document.hidden) return;
    let v = vol; const cam = c.ctx.motor?.camera; if (cam && obj) v /= 1 + Math.max(0, cam.position.distanceTo(obj.getWorldPosition(V())) - 1) * .8;
    const t = k.currentTime + atraso, o = k.createOscillator(), g = k.createGain(); o.type = tipo;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    if (treme) { const l = k.createOscillator(), lg = k.createGain(); l.frequency.value = vel; lg.gain.value = treme; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + d);
    o.connect(g); g.connect(a.bus.d2); o.start(t); o.stop(t + d + .02); o.onended = () => { o.disconnect(); g.disconnect(); };
  } catch {}
}
// estalo seco próprio: os cliques da biblioteca são som de pista
const estalo = (c, g, vol = .16, tom = 0, atraso = 0) => apito(c, g, { f0: 1500 * 2 ** (tom / 12), f1: 260 * 2 ** (tom / 12), d: .045, vol, tipo: 'square', atraso });
// comentário do personagem: só na tela de quem mexeu
const diz = (c, texto, ms = 3200) => { if (c.eu) try { c.ctx?.ui?.legenda?.(null, texto, ms); } catch {} };

// ─── pedacinhos que voam (confete, poeira, grampo) ───────────────────────────
// Uma InstancedMesh por item: uma chamada de desenho, criada só na primeira vez que precisa.
class Pedacos {
  constructor(max, geo, mat, { pica = .3, grav = 9.8, vida = 9, arrasto = .2 } = {}) { Object.assign(this, { max, geo, mat, pica, grav, vida, arrasto, l: [], i: 0, m: null }); this.d = new THREE.Object3D(); }
  _liga(c) {
    if (this.m) return !!this.m.parent; const s = c.ctx?.motor?.sala; if (!s?.add) return false;
    const m = this.m = new THREE.InstancedMesh(this.geo, this.mat, this.max); m.frustumCulled = false; m.userData.semRaio = true; m.name = 'pedacos';
    this.d.scale.setScalar(0); this.d.updateMatrix(); const b = new THREE.Color(1, 1, 1); for (let i = 0; i < this.max; i++) { m.setMatrixAt(i, this.d.matrix); m.setColorAt(i, b); } s.add(m); return true;
  }
  solta(c, p, v, { cor = '#ffffff', giro = 12, esc = 1, chao = 0, vida = this.vida } = {}) {
    if (!this._liga(c)) return; const i = this.i++ % this.max;
    this.l[i] = { p: p.clone(), v: v.clone(), r: [giro * (i % 3 - 1), giro * .7, giro * (i % 2 - .5)], a: [i, i * 2, i * 3], esc, chao, t: 0, vida }; this.m.setColorAt(i, new THREE.Color(cor)); this.m.instanceColor.needsUpdate = true;
  }
  quadro(dt) {
    if (!this.m) return; let mexeu = false;
    this.l.forEach((q, i) => { if (!q) return; mexeu = true; q.t += dt;
      if (q.p.y > q.chao + .004 || Math.abs(q.v.y) > .05) { q.v.y -= this.grav * dt; q.v.multiplyScalar(Math.exp(-this.arrasto * dt)); q.p.addScaledVector(q.v, dt); for (let k = 0; k < 3; k++) q.a[k] += q.r[k] * dt;
        if (q.p.y <= q.chao + .003) { q.p.y = q.chao + .003; if (Math.abs(q.v.y) > .5 && this.pica > 0) { q.v.y *= -this.pica; q.v.x *= .6; q.v.z *= .6; } else { q.v.set(0, 0, 0); q.a[0] = -PI / 2; q.a[1] = 0; } } }
      const e = q.esc * lim((q.vida - q.t) * 2, 0, 1); this.d.position.copy(q.p); this.d.rotation.set(...q.a); this.d.scale.setScalar(e); this.d.updateMatrix(); this.m.setMatrixAt(i, this.d.matrix); if (q.t > q.vida) this.l[i] = null; });
    if (mexeu) this.m.instanceMatrix.needsUpdate = true;
  }
}
const chapa = cor => new THREE.MeshLambertMaterial({ color: cor, side: THREE.DoubleSide, flatShading: true });
const ponto = (g, x, y, z) => g.updateWorldMatrix(true, false) || g.localToWorld(V(x, y, z));
// altura de onde a coisa cai: em cima do móvel se o item estiver parado, no piso se estiver na mão
const chaoDe = (g, c) => { const y = g.getWorldPosition(V()).y, pe = c.ctx?.motor?.jogador?.pos?.y ?? 0, nivel = pe > y ? 0 : pe; return y - nivel < .12 ? y : nivel; };

// ─── fábrica ─────────────────────────────────────────────────────────────────
function item(dados, monta) {
  let v = null, ctxUlt = null;
  return {
    peso: 'leve', ...dados,
    cria(pecas) { const t = dados.tam; v = monta(pecas); v.n = 0; v.t = 99; const u = v.g.userData; u.tam = { ...t }; u.item = dados.id; return v.g; },
    usa(ctx, alca, info = {}) {
      if (!v) return; ctxUlt = ctx || ctxUlt; const eu = info.eu ?? (info.quem == null || info.quem === ctx?.rede?.eu);
      const c = { ctx: ctxUlt, quem: info.quem, eu, n: [info.vez, info.n].find(Number.isInteger) ?? v.n, info }; v.n = c.n + 1; v.t = 0; v.c = c; v.usa(c);
    },
    quadro(dt) { if (!v) return; dt = Math.min(dt || 0, .05); v.t += dt; v.quadro?.(dt, v.c || { ctx: ctxUlt, n: 0, eu: false }, v.t); },
    // para conferir na sala de teste sem esperar o tempo passar
    _vida: () => v,
  };
}

// ═════════════════════════════════════════════════════════════════════════════
// 1. Carimbo de caretas
const TINTA = '#4d3566';
const CARETAS = [
  x => { x.beginPath(); x.arc(32, 34, 15, .25, PI - .25); x.stroke(); olhos(x, 22, 26); },
  x => { x.beginPath(); x.moveTo(20, 42); x.lineTo(44, 42); x.stroke(); x.fillRect(28, 42, 10, 12); x.fillRect(16, 25, 10, 4); x.fillRect(38, 25, 10, 4); },
  x => { x.beginPath(); x.arc(32, 52, 12, PI + .3, -.3); x.stroke(); olhos(x, 22, 28); x.fillRect(14, 14, 14, 4); x.fillRect(38, 18, 14, 4); },
  x => { x.beginPath(); x.arc(32, 44, 8, 0, 2 * PI); x.stroke(); x.beginPath(); x.arc(21, 25, 6, 0, 2 * PI); x.stroke(); x.beginPath(); x.arc(43, 25, 6, 0, 2 * PI); x.stroke(); },
];
function olhos(x, a, y) { x.fillRect(a - 3, y - 4, 6, 9); x.fillRect(61 - a, y - 4, 6, 9); }
const careta = (i, fundo) => tela(64, 64, x => {
  if (fundo) { x.fillStyle = fundo; x.fillRect(0, 0, 64, 64); }
  x.strokeStyle = x.fillStyle = TINTA; x.lineWidth = 5; x.beginPath(); x.arc(32, 32, 28, 0, 2 * PI); x.stroke(); x.lineWidth = 5; CARETAS[i](x);
  const r = sorte(i + 5); if (!fundo) x.globalCompositeOperation = 'destination-out'; else x.fillStyle = fundo; for (let k = 0; k < 46; k++) x.fillRect(r() * 64 | 0, r() * 64 | 0, 2, 2); // tinta falhada
});
const carimbo = item({
  id: 'l3_carimbo', nome: 'Carimbo de caretas', desc: 'Um carimbo só de careta. Alguém pagou por isso.', lugares: ['escritorio', 'estudio', 'corredor'],
  tam: { x: .1, y: .155, z: .1 }, verbo: 'Carimbar',
}, pecas => {
  const o = new pecas.Obra('carimbo', { semente: 31 }), p = o.parte('corpo', 0, 0, 0);
  p.cx('verniz', '#4b2a18', .085, .028, .085, 0, .012, 0); p.cx('fosco', '#3a2a49', .08, .013, .08, 0, 0, 0, { ch: 0 });
  p.torno('verniz', '#7a4524', [[.03, 0], [.022, .012], [.012, .03], [.013, .05], [.026, .07], [.031, .088], [.024, .106], [.001, .114]], 0, .04, 0, { seg: 10 });
  const sola = p.img(careta(0, '#c8bb95'), .07, .07, 0, -.0006, 0, { rx: PI / 2 }), selo = p.img(null, .024, .024, 0, .026, .0435); selo.material.dispose(); selo.material = sola.material;
  const g = o.fim(), corpo = g.userData.partes.corpo, marcas = [], raio = new THREE.Raycaster();
  const mats = CARETAS.map((_, i) => { const t = new THREE.CanvasTexture(careta(i)); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); });
  const geo = new THREE.PlaneGeometry(.16, .16);
  const FALAS = ['Ficou torto. Ficou ótimo.', 'Isso aqui vicia, hein.', 'Quem paga essa parede?', 'Agora só falta o teto.', 'Igualzinho ao meu cunhado.'];
  const marca = (c, pai, pos, normal) => {
    const m = new THREE.Mesh(geo, mats[c.n % 4]); m.userData.semRaio = true; m.name = 'careta'; pai.add(m); pai.updateWorldMatrix(true, false);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), normal), giro = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), ((c.n * 37) % 50 - 25) * PI / 180); // cada batida sai torta de um jeito
    m.position.copy(pai.worldToLocal(pos.clone().addScaledVector(normal, .004))); m.quaternion.copy(pai.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q).multiply(giro));
    marcas.push({ m, t: 0 }); while (marcas.length > 14) marcas.shift().m.removeFromParent();
  };
  const bate = c => {
    const M = c.ctx?.motor, cena = M?.cena; if (!cena) return; const de = V(), dir = V();
    const gente = []; cena.traverse(a => { if (a.name === 'avatar' && a.visible) gente.push(a); });
    let autor = null;
    if (c.eu) { M.camera.getWorldPosition(de); M.camera.getWorldDirection(dir); }
    else { const w = g.getWorldPosition(V()); autor = gente.map(a => [a, a.position.distanceTo(V(w.x, a.position.y, w.z))]).sort((a, b) => a[1] - b[1])[0]?.[0]; if (!autor) return; de.copy(autor.position).y += 1.5; dir.set(0, 0, -1).applyAxisAngle(V(0, 1, 0), autor.rotation.y); }
    // amigo na frente? a careta vai no peito dele
    let perto = null, menor = 1.9; const eu = M.jogador?.pos;
    const alvos = gente.filter(a => a !== autor).map(a => ({ a, p: a.position })); if (!c.eu && eu) alvos.push({ a: null, p: eu });
    for (const q of alvos) { const s = V(q.p.x - de.x, 0, q.p.z - de.z), d = s.length(); if (d < menor && s.normalize().dot(V(dir.x, 0, dir.z).normalize()) > .86) { menor = d; perto = q; } }
    if (perto) {
      if (!perto.a) { try { c.ctx.ui?.aviso?.('Você foi carimbado.', 2600); } catch {} return; }
      const s = V(de.x - perto.p.x, 0, de.z - perto.p.z).normalize(); marca(c, perto.a, V(perto.p.x, perto.p.y + 1.28 + (c.n % 3) * .05, perto.p.z).addScaledVector(s, .17), s); diz(c, 'Combinou com você.'); return;
    }
    // só parede, piso e teto: nunca papel, quadro, painel ou móvel
    raio.set(de, dir); raio.near = .05; raio.far = 2.4; raio.camera = M.camera;
    const h = raio.intersectObjects(cena.children.filter(a => !a.userData.motor), true).find(k => { if (!k.object.isMesh || k.object.userData.semRaio || !k.face) return false; for (let a = k.object; a; a = a.parent) if (a === g || !a.visible) return false; return true; });
    let sala = false; for (let a = h?.object; a; a = a.parent) if (a.userData.peca === 'sala') sala = true;
    if (!sala) return diz(c, h ? 'Aí não. Vai que é importante.' : 'Tá longe. Tem que chegar perto da parede.');
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(dir) > 0) n.negate(); marca(c, M.sala?.grupo?.isObject3D ? M.sala.grupo : cena, h.point, n); if (c.n % 3 === 0) diz(c, FALAS[(c.n / 3 | 0) % FALAS.length]);
  };
  let feito = true;
  return { g, usa(c) { feito = false; toca(c, 'botao', { pos: g, vol: .5, tom: -5 }); },
    quadro(dt, c, t) {
      corpo.position.z = -.07 * pulso(t, 0, .3); corpo.rotation.x = -.5 * pulso(t, 0, .3); corpo.scale.y = 1 - .12 * pulso(t, .1, .25);
      if (!feito && t > .15) { feito = true; toca(c, 'item.larga', { pos: g, vol: .9, tom: 3 }); bate(c); }
      for (let i = marcas.length; i--;) { const k = marcas[i]; k.t += dt; if (k.t > 45) k.m.scale.setScalar(Math.max(.01, 1 - (k.t - 45) / 3)); if (k.t > 48) { k.m.removeFromParent(); marcas.splice(i, 1); } }
    } };
});

// 2. Pêndulo de bolinhas: cinco pêndulos de verdade, com batida que passa adiante
const pendulo = item({
  id: 'l3_pendulo', nome: 'Bolinhas de chefe', desc: 'Fica em mesa de quem não faz nada.', lugares: ['escritorio', 'estudio'],
  tam: { x: .2, y: .175, z: .12 }, verbo: 'Soltar as bolinhas', peso: 'medio',
}, pecas => {
  const o = new pecas.Obra('bolinhas', { semente: 32 });
  o.cx('verniz', '#3a2015', .2, .02, .12); for (const z of [-.045, .045]) { o.tubo('cromado', '#a9aaa2', [[-.085, .018, z], [-.085, .15, z], [-.075, .168, z], [.075, .168, z], [.085, .15, z], [.085, .018, z]], .0035, { seg: 12, st: 5 }); }
  const L = .11, R = .0135; for (let i = 0; i < 5; i++) { const x = (i - 2) * R * 2.04, p = o.parte('bolas[]', x, .167, 0); p.esf('cromado', '#94958c', R, 0, -L, 0, { seg: 8 }); for (const z of [-.045, .045]) p.haste('cromado', '#6d6a60', [0, 0, z], [0, -L + R * .8, 0], .0009, { seg: 3 }); }
  const g = o.fim(), b = g.userData.partes.bolas, a = [0, 0, 0, 0, 0], w = [0, 0, 0, 0, 0]; let parado = true, ultimo = 0, falou = true, relogio = 0, birra = 0;
  return { g, usa(c) {
    const k = c.n % 4 + 1; for (let i = 0; i < 5; i++) { a[i] = i < k && k < 5 ? -.85 : 0; w[i] = 0; } parado = false; falou = false; relogio = 0; birra = c.n % 5 === 4 ? 1 : 0;
    toca(c, 'vidro.toca', { pos: g, vol: .25, tom: 8 }); if (c.n % 4 === 3) diz(c, 'Soltei todas. Foda-se.'); else if (c.n === 0) diz(c, 'Eu podia ficar aqui o dia inteiro.');
  }, quadro(dt, c) {
    if (parado) return; relogio += dt; const passos = 4, h = dt / passos;
    for (let s = 0; s < passos; s++) {
      for (let i = 0; i < 5; i++) { w[i] += (-9.8 / L * .55 * Math.sin(a[i]) - w[i] * .11) * h; a[i] += w[i] * h; }
      for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) if (a[i] > a[i + 1]) { // encostaram: trocam a velocidade
        const m = (a[i] + a[i + 1]) / 2; a[i] = a[i + 1] = m; if (w[i] > w[i + 1]) { const forca = w[i] - w[i + 1], q = w[i]; w[i] = w[i + 1] * .985; w[i + 1] = q * .985; if (forca > .5 && relogio - ultimo > .09) { ultimo = relogio; toca(c, 'ui.clique', { pos: g, vol: lim(forca * .12, .1, .9), tom: 14 }); } } }
    }
    // de vez em quando param todas no ar, juntas, e só então caem
    if (birra && relogio > 3.2) { if (relogio < 4.6) { for (let i = 0; i < 5; i++) { a[i] = vai(a[i], -.42, 9, dt); w[i] = 0; } } else { birra = 0; diz(c, 'Ué. Elas pararam no ar ou eu tô com sono?'); } }
    for (let i = 0; i < 5; i++) b[i].rotation.z = a[i];
    if (Math.max(...a.map(Math.abs)) < .02 && Math.max(...w.map(Math.abs)) < .08 && relogio > 5) { parado = true; a.fill(0); b.forEach(q => { q.rotation.z = 0; }); }
  } };
});

// 3. Grampeador ranzinza
const grampeador = item({
  id: 'l3_grampeador', nome: 'Grampeador ranzinza', desc: 'Funciona quando quer. Hoje ele não quer.', lugares: ['escritorio', 'estudio', 'corredor'],
  tam: { x: .05, y: .098, z: .175 }, verbo: 'Grampear', peso: 'medio',
}, pecas => {
  const o = new pecas.Obra('grampeador', { semente: 33 });
  o.cx('fosco', '#2b2d2a', .046, .009, .17); o.cx('metal', '#8f9088', .03, .004, .03, 0, .009, .06); o.cx('fosco', '#6f2a22', .036, .034, .03, 0, .007, -.068);
  const p = o.parte('cima', 0, .034, -.068); p.cx('metal', '#92938a', .024, .012, .135, 0, -.008, .072); // trilho dos grampos
  p.loft('fosco', '#8a3327', [{ y: -.012, rx: .019, rz: .018 }, { y: .02, rx: .022, rz: .021 }, { y: .1, rx: .021, rz: .019 }, { y: .145, rx: .018, rz: .012 }], 0, .013, 0, { rx: PI / 2, q: .6, seg: 8 });
  p.cx('metal', '#aaaba0', .02, .018, .008, 0, -.008, .139);
  const g = o.fim(), cima = g.userData.partes.cima, DE = -.2; cima.rotation.x = DE;
  const voa = new Pedacos(16, new THREE.BoxGeometry(.016, .002, .005), chapa('#c4c4ba'), { pica: .45, vida: 12 }); let fila = [], tremor = 0;
  const cospe = (c, i) => { const r = sorte(c.n * 9 + i), p0 = ponto(g, 0, .03, .1), p1 = ponto(g, 0, .03, .2); voa.solta(c, p0, p1.sub(p0).normalize().multiplyScalar(2 + r() * 1.6).add(V((r() - .5) * 1.2, 1.2 + r(), (r() - .5) * 1.2)), { giro: 25, chao: chaoDe(g, c) }); toca(c, 'metal.corrente', { pos: g, vol: .12, tom: 14 }); };
  const bate = (c, tom = 0) => { estalo(c, g, .2, tom); estalo(c, g, .12, tom - 9, .05); };
  return { g, usa(c) {
    const m = c.n % 6; // [quando, o quê]
    fila = [[[.1, 'bate'], [.1, 'cospe']], [[.1, 'seco'], [.45, 'seco'], [.8, 'seco'], [.9, 'engasgou']], [[.1, 'bate'], [.1, 'cospe'], [.32, 'bate'], [.32, 'cospe'], [.54, 'bate'], [.54, 'cospe'], [.76, 'bate'], [.76, 'cospe'], [.98, 'bate'], [.98, 'cospe'], [1.2, 'rajada']],
      [[.1, 'bate'], [.1, 'cospe'], [.3, 'elogio']], [[.1, 'seco'], [1.7, 'morde']], [[.1, 'bate'], [.1, 'cospe'], [.5, 'paz']]][m].map(q => [...q]);
  }, quadro(dt, c, t) {
    let alvo = DE; tremor = Math.max(0, tremor - dt);
    while (fila.length && t >= fila[0][0]) { const q = fila.shift()[1];
      if (q === 'bate') { bate(c); cima.rotation.x = .02; } else if (q === 'cospe') cospe(c, fila.length); else if (q === 'seco') { estalo(c, g, .08, 7); cima.rotation.x = -.1; tremor = .2; }
      else if (q === 'morde') { bate(c, -3); cima.rotation.x = .02; tremor = .3; diz(c, 'AI! Filho da puta, me mordeu!'); } else diz(c, { engasgou: 'Engasgou. Nem encostei direito.', rajada: 'Para, porra! Para!', elogio: 'Aí, viu? Era só não ter frescura.', paz: 'Tá bom. Trégua.' }[q]); }
    if (c.n % 6 === 4 && t > .6 && t < 1.7) alvo = DE - .5 * macio((t - .6) / 1); // abre a boca devagar antes de morder
    cima.rotation.x = vai(cima.rotation.x, alvo, 14, dt); cima.rotation.z = tremor > 0 ? Math.sin(t * 70) * .05 : 0; voa.quadro(dt);
  } };
});

// 4. Furador que guarda confete
const furador = item({
  id: 'l3_furador', nome: 'Furador de papel', desc: 'A gavetinha de baixo está cheia de bolinhas de papel. Anos de festa acumulada.', lugares: ['escritorio', 'estudio'],
  tam: { x: .12, y: .095, z: .11 }, verbo: 'Furar', peso: 'medio',
}, pecas => {
  const o = new pecas.Obra('furador', { semente: 34 });
  o.cx('fosco', '#3b4a42', .118, .022, .1, 0, .004, 0); o.cx('metal', '#83867e', .1, .006, .03, 0, .026, .032); for (const x of [-.04, .04]) { o.cil('metal', '#b0b0a4', .006, .03, x, .03, .03); o.cx('fosco', '#33413a', .012, .034, .05, x * 1.32, .026, -.015); }
  const p = o.parte('alavanca', 0, .055, -.028); p.cx('metal', '#9da097', .098, .008, .1, 0, .008, .042, { topo: [.8, 1] }); p.cx('fosco', '#4c5f54', .07, .012, .028, 0, .014, .078);
  const b = o.parte('bandeja', 0, 0, 0); b.cx('fosco', '#232a26', .1, .004, .09, 0, 0, 0); b.cx('fosco', '#232a26', .1, .012, .004, 0, 0, .049);
  const g = o.fim(), P = g.userData.partes; P.alavanca.rotation.x = -.35;
  const conf = new Pedacos(140, new THREE.CircleGeometry(.006, 6), chapa('#ffffff'), { pica: 0, grav: 1.9, arrasto: 1.6, vida: 14 }), CORES = ['#d8cfb4', '#cfc7ae', '#b98f3a', '#7d9a8c', '#a8615a', '#d8cfb4']; let feito = 9;
  const joga = (c, n, forca) => { const r = sorte(c.n + n), p0 = ponto(g, 0, .02, .05), ch = chaoDe(g, c); for (let i = 0; i < n; i++) conf.solta(c, p0, V((r() - .5) * forca, .4 + r() * forca, (r() - .5) * forca), { cor: CORES[i % 6], giro: 9, chao: ch + i * .00004 }); };
  return { g, usa(c) { feito = 0; }, quadro(dt, c, t) {
    const festa = c.n % 4 === 3; P.alavanca.rotation.x = -.35 + .33 * pulso(t, 0, .4);
    if (!feito && t > .18) { feito = 1; estalo(c, g, .2, -7); toca(c, 'papel', { pos: g, vol: .4, tom: 6 }); joga(c, 7, .8); if (c.n % 4 === 1) diz(c, 'Tá vazando bolinha por baixo.'); }
    P.bandeja.rotation.x = festa ? 1.1 * macio((t - .5) / .15) * (1 - macio((t - 2.6) / .4)) : 0;
    if (festa && feito === 1 && t > .6) { feito = 2; toca(c, 'gaveta.fecha', { pos: g, vol: .5, tom: 9 }); joga(c, 120, 3.2); [0, .09, .18].forEach((a, i) => apito(c, g, { f0: 520 + i * 130, f1: 900 + i * 200, d: .3, vol: .05, tipo: 'sawtooth', treme: 40, atraso: a })); diz(c, 'Uhul. Quem é que vai varrer isso?'); }
    conf.quadro(dt);
  } };
});

// 5. Bola de elásticos
const elasticos = item({
  id: 'l3_elasticos', nome: 'Bola de elásticos', desc: 'Alguém foi juntando, juntando, e deu nisso.', lugares: ['escritorio', 'corredor', 'estudio'],
  tam: { x: .1, y: .1, z: .1 }, verbo: 'Esticar',
}, pecas => {
  const CORES = ['#9a5a3a', '#7d8c5a', '#a88a48', '#5a6c7d', '#8a4338', '#b39b77'], o = new pecas.Obra('elasticos', { semente: 35, ao: false }), p = o.parte('bola', 0, .05, 0); p.esf('fosco', '#6b4a33', .043, 0, 0, 0, { seg: 8 });
  const r = sorte(35); for (let i = 0; i < 15; i++) p.anel('fosco', CORES[i % 6], .0435 + r() * .002, .0032, 0, 0, 0, { rx: r() * PI, ry: r() * PI, st: 3, seg: 10 });
  const e = o.parte('solto', 0, .05, 0); e.anel('fosco', '#b8503c', .047, .0036, 0, 0, 0, { st: 3, seg: 12 });
  const g = o.fim(), P = g.userData.partes; const voa = new Pedacos(6, new THREE.TorusGeometry(.045, .004, 3, 10), chapa('#b8503c'), { pica: .55, vida: 7 }); let fase = 9;
  return { g, usa(c) { fase = 0; apito(c, g, { f0: 90 + c.n % 4 * 25, f1: 260 + c.n % 4 * 70, d: .62, vol: .05, tipo: 'sawtooth' }); }, quadro(dt, c, t) {
    const forte = c.n % 4, puxa = .5 + forte * .45, k = t < .6 ? macio(t / .6) : 0, vib = t >= .6 ? Math.sin((t - .6) * 55) * Math.exp(-(t - .6) * 5) * .3 : 0;
    P.solto.scale.set(1 + .05 * k, 1 + k * puxa + vib, 1); P.solto.position.y = k * puxa * .045; P.bola.scale.set(1 + vib * .25, 1 - .12 * k - vib * .25, 1 + vib * .25);
    if (!fase && t >= .6) { fase = 1; apito(c, g, { f0: 210 + forte * 60, f1: 120, d: .5, vol: .13, treme: 30 + forte * 14, vel: 26 }); estalo(c, g, .1, 6);
      if (forte === 3) { const p0 = ponto(g, 0, .14, 0), m = c.ctx?.motor?.camera, f = c.eu && m ? m.getWorldDirection(V()) : V(.6, 0, .6); voa.solta(c, p0, f.multiplyScalar(4).add(V(0, 2.4, 0)), { giro: 20, chao: 0 }); fase = 2; diz(c, 'Opa. Pegou em alguém?'); } else if (forte === 1) diz(c, 'Barulhinho bom do caralho.'); }
    P.solto.visible = !(fase === 2 && t < 4); // o que voou faz falta por um tempo; depois ela mostra que tinha outro por baixo
    // esvaziada, a bola quica de alívio
    const s = t - .7; P.bola.position.y = fase === 2 && s > 0 && s < 1.6 ? Math.abs(Math.sin(s * PI / .4)) * .09 * Math.exp(-s * 1.4) : 0; voa.quadro(dt);
  } };
});

// 6. Bonequinho cabeçudo. Concorda com tudo. (arrepio)
const cabecudo = item({
  id: 'l3_cabecudo', nome: 'Funcionário do mês', desc: 'Bonequinho de cabeça mole. Concorda com qualquer coisa.', lugares: ['escritorio', 'estudio'],
  tam: { x: .085, y: .185, z: .08 }, verbo: 'Dar um peteleco', fragil: true,
}, pecas => {
  const rosto = tipo => tela(64, 64, (x, w, h) => {
    x.fillStyle = '#c29a72'; x.fillRect(0, 0, w, h); x.fillStyle = '#b0855f'; x.fillRect(0, 46, w, 18); x.fillStyle = '#3a2618'; x.fillRect(0, 0, w, 11); x.fillRect(0, 0, 7, 26); x.fillRect(57, 0, 7, 26); x.fillRect(11, 19, 15, 3); x.fillRect(38, 19, 15, 3);
    x.fillStyle = '#e6dcc0'; x.fillRect(12, 25, 14, 11); x.fillRect(38, 25, 14, 11); x.fillStyle = '#17120e'; const d = tipo ? 0 : 3; x.fillRect(16 + d, 27, tipo ? 7 : 6, 8); x.fillRect(42 + d, 27, tipo ? 7 : 6, 8);
    x.fillStyle = '#9a6f4c'; x.fillRect(29, 32, 7, 11); x.fillStyle = '#5a221c';
    if (tipo) x.fillRect(22, 50, 20, 2); else { x.fillRect(16, 47, 32, 8); x.fillRect(13, 44, 5, 5); x.fillRect(46, 44, 5, 5); x.fillStyle = '#ddd2b0'; x.fillRect(18, 48, 28, 4); } suja(x, w, h, 6 + tipo, 40);
  });
  const caras = [rosto(0), rosto(1)], o = new pecas.Obra('cabecudo', { semente: 36, ao: false });
  o.cil('fosco', '#2c1f17', .04, .014, 0, 0, 0, { seg: 10 }); for (const x of [-.012, .012]) o.cx('fosco', '#2f3338', .017, .038, .02, x, .014, 0); o.cx('fosco', '#3b4148', .05, .044, .03, 0, .05, 0, { topo: [.85, 1] }); o.cx('fosco', '#cfc6ac', .016, .036, .004, 0, .056, .0145); o.cx('fosco', '#7d3a2c', .007, .032, .004, 0, .057, .017); for (const s of [-1, 1]) o.cx('fosco', '#363b42', .013, .042, .018, s * .031, .048, 0, { rz: s * .12 });
  o.tubo('cromado', '#8b8b80', Array.from({ length: 10 }, (_, i) => [Math.cos(i * 1.9) * .005, .093 + i * .0016, Math.sin(i * 1.9) * .005]), .0012, { seg: 18, st: 3 });
  const p = o.parte('cabeca', 0, .104, 0); p.loft('fosco', '#c29a72', [{ y: 0, rx: .022, rz: .02 }, { y: .012, rx: .035, rz: .031 }, { y: .05, rx: .038, rz: .034 }], 0, 0, 0, { seg: 10, q: .7 }); p.loft('fosco', '#3a2618', [{ y: .05, rx: .039, rz: .035 }, { y: .07, rx: .035, rz: .031 }, { y: .078, rx: .018, rz: .016 }], 0, 0, 0, { seg: 10, q: .7 });
  const mascara = p.img(caras[0], .056, .056, 0, .036, .0345);
  const g = o.fim(), cab = g.userData.partes.cabeca; let vx = 0, vz = 0, sozinha = 0, calado = 99, ja = false, fora = 0;
  const FALAS = ['"Concordo plenamente."', '"Excelente ideia, chefe."', '"Fico até mais tarde, sim, sem problema."', '"Feriado? Que feriado?"'];
  return { g, usa(c) {
    if (sozinha) { sozinha = 0; ja = true; calado = 0; fora = 0; vx = vz = 0; cab.rotation.set(0, 0, 0); pecas.pinta(cab, caras[1]); toca(c, 'ui.clique', { pos: g, vol: .5, tom: -9 }); diz(c, 'Parou. Ele tava concordando com quem?', 4200); return; }
    calado = 0; fora = 0; if (c.n % 5 === 4) { vz = 9; vx = 0; diz(c, 'Dessa vez ele disse que não.', 4000); toca(c, 'metal.range', { pos: g, vol: .15, tom: 12 }); return; } else diz(c, FALAS[c.n % 4]);
    pecas.pinta(cab, caras[0]); vx = 11; vz = 1.5; apito(c, g, { f0: 340, f1: 190, d: .7, vol: .09, treme: 60, vel: 13 });
  }, quadro(dt, c) {
    calado += dt; const nao = c.n % 5 === 4 && calado < 3;
    vx += (-150 * cab.rotation.x - 2.2 * vx) * dt; cab.rotation.x = lim(cab.rotation.x + vx * dt, -.6, .6);
    if (nao) cab.rotation.y = Math.sin(calado * 5) * .5 * (1 - calado / 3); // não. bem devagar.
    else cab.rotation.y = vai(cab.rotation.y, sozinha ? .55 : 0, sozinha ? .8 : 5, dt);
    vz += (-120 * cab.rotation.z - 2.2 * vz) * dt; cab.rotation.z = lim(cab.rotation.z + vz * dt * .5, -.3, .3);
    // Deixado quieto e fora de vista, começa a concordar sozinho, virado para um canto vazio. Uma vez só, e só na sua tela.
    const cam = c.ctx?.motor?.camera; if (cam && !ja && !sozinha && calado > 18) { const d = g.getWorldPosition(V()).sub(cam.position), l = d.length(); fora = l < 7 && l > .8 && d.normalize().dot(cam.getWorldDirection(V())) < .25 ? fora + dt : 0; if (fora > 1.5) sozinha = 1e-6; }
    if (sozinha) { sozinha += dt; vx = 0; cab.rotation.x = .13 * (1 - Math.cos(sozinha * 2.6)) * lim(Math.sin(sozinha * .7) * 3 + 1, 0, 1); } // concorda, para para ouvir, concorda de novo
  } };
});

// 7. Aviãozinho de papel: dá a volta e retorna; quando erra, vira bolinha, e a bolinha vira avião de novo
const aviao = item({
  id: 'l3_aviao', nome: 'Aviãozinho de reunião', desc: 'Folha em branco dos dois lados. Alguém não estava prestando atenção.', lugares: ['escritorio', 'corredor', 'estudio'],
  tam: { x: .14, y: .045, z: .2 }, verbo: 'Lançar',
}, pecas => {
  const o = new pecas.Obra('aviao', { semente: 37, ao: false }), p = o.parte('voo', 0, 0, 0);
  for (const s of [-1, 1]) { // asa em duas dobras, bico em +Z
    p.ext('papel', s > 0 ? '#d3cbb2' : '#c4bca2', [[0, .1], [s * .068, -.085], [s * .066, -.1], [0, -.1]], .0014, 0, .036, 0, { rx: PI / 2 });
    p.ext('papel', '#b3aa8f', [[0, .1], [s * .024, -.03], [s * .03, -.1], [0, -.1]], .0014, 0, .0378, 0, { rx: PI / 2 });
    p.ext('papel', '#a99f84', [[.1, .036], [-.1, .036], [-.1, 0], [-.04, .002]], .0012, s * .002, 0, 0, { ry: -PI / 2 });
  }
  const q = o.parte('bolinha', 0, .03, 0); q.esf('papel', '#c9c0a5', .03, 0, 0, 0, { seg: 7, duro: true, s: [1, .88, 1.06] }); q.esf('papel', '#aaa085', .026, .007, .004, -.005, { seg: 5, duro: true, rx: .7, ry: .4 });
  const g = o.fim(), { voo, bolinha } = g.userData.partes; bolinha.visible = false; const raio = new THREE.Raycaster(), O = V(), F = V(0, 0, -1), D = V(), pt = V(), pt2 = V(), pt3 = V(), alvo = new THREE.Object3D(), qi = new THREE.Quaternion(), DUR = 2.6; let modo = 9, alc = 1.6, fez = 0;
  // caminho no mundo: k de 0 a 1, ida pela direita e volta pela esquerda
  const onde = (m, k, v) => { const a = k * 2 * PI;
    if (m === 1) { const l = lim((k - .3) / .4, 0, 1) * 2 * PI; return v.copy(O).addScaledVector(F, alc * .55 * Math.sin(k * PI) + .22 * Math.sin(l)).addScaledVector(D, Math.sin(k * PI) * .15 * alc).add(pt3.set(0, .22 * (1 - Math.cos(l)) + .15 * Math.sin(k * PI), 0)); } // com pirueta
    return v.copy(O).addScaledVector(F, alc * .5 * (1 - Math.cos(a))).addScaledVector(D, alc * .32 * Math.sin(a)).add(pt3.set(0, .22 * Math.sin(k * PI) + .05 * Math.sin(a * 2), 0)); };
  return { g, usa(c) {
    modo = c.n % 5; fez = 0; const M = c.ctx?.motor; g.updateWorldMatrix(true, false); O.copy(g.getWorldPosition(V())); F.set(0, 0, -1);
    if (c.eu && M?.camera) M.camera.getWorldDirection(F); else F.set(0, 0, 1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())); F.y = 0; if (F.length() < .05) F.set(0, 0, -1); F.normalize(); D.set(-F.z, 0, F.x);
    alc = 2; if (M?.cena) { raio.set(O, F); raio.near = .15; raio.far = 2.4; raio.camera = M.camera; const h = raio.intersectObjects(M.cena.children.filter(a => !a.userData.motor), true).find(k => { for (let a = k.object; a; a = a.parent) if (a === g || a.userData.semRaio) return false; return true; }); if (h) alc = lim(h.distance - .25, .3, 2); }
    if (modo === 4) toca(c, 'papel', { pos: g, vol: .8, tom: 3 }); else { voo.visible = true; bolinha.visible = false; toca(c, 'livro.pagina', { pos: g, vol: .4, tom: 9 }); }
  }, quadro(dt, c, t) {
    if (modo === 9) return;
    if (modo === 4) { // desamassa: a bolinha incha, estala e volta a ser avião
      const k = macio(t / .9); bolinha.scale.setScalar(1 + .35 * k + .06 * Math.sin(t * 40) * (1 - k)); bolinha.rotation.y = k * 5;
      if (t > .9) { modo = 9; bolinha.visible = false; bolinha.scale.setScalar(1); voo.visible = true; voo.position.set(0, 0, 0); voo.rotation.set(0, 0, 0); diz(c, 'Oxe. Desamassou sozinho.'); } return; }
    const cai = modo === 3, fim = cai ? DUR * .42 : DUR, k = lim(t / DUR, 0, cai ? .42 : 1);
    if (t < fim) { g.updateWorldMatrix(true, false); onde(modo, k, pt); onde(modo, Math.min(1, k + .02), pt2); if (cai) { const b = macio((k - .2) / .2) * .2; pt.y -= b; pt2.y -= b + .05; pt.addScaledVector(D, Math.sin(t * 22) * .02); }
      alvo.position.copy(pt); if (k < .97) alvo.lookAt(pt2); alvo.updateMatrix(); g.getWorldQuaternion(qi).invert(); const volta = macio((t - DUR + .3) / .3); // no fim encaixa na mão de quem lançou
      voo.position.copy(g.worldToLocal(pt)).multiplyScalar(1 - volta); voo.quaternion.copy(qi.multiply(alvo.quaternion)); return; }
    if (cai) { if (!fez) { fez = 1; toca(c, 'papel', { pos: g, vol: .8, tom: -3 }); voo.visible = false; bolinha.visible = true; voo.position.set(0, 0, 0); voo.rotation.set(0, 0, 0); diz(c, 'Bateu de bico e virou isso aqui.'); } const s = t - fim; bolinha.position.y = Math.abs(Math.sin(s * PI / .35)) * .07 * Math.exp(-s * 3); if (s > 2) { bolinha.position.y = 0; modo = 9; } return; }
    voo.position.set(0, 0, 0); voo.rotation.set(0, 0, 0); toca(c, 'papel', { pos: g, vol: .3, tom: 5 }); diz(c, ['Voltou na mão! Alguém viu?', 'Ele deu uma pirueta, mano.', 'De novo. Tô ficando bom nisso.'][modo]); modo = 9;
  } };
});

// 8. Pasta de borrões: dobra, abre e a tinta virou outra coisa (arrepio)
const espelhado = (s, fn) => tela(128, 96, (x, w, h) => { // só a metade direita é desenhada; a outra é reflexo, como no papel dobrado
  x.fillStyle = '#c9bd9c'; x.fillRect(0, 0, w, h); suja(x, w, h, s, 90); const m = tela(64, 96, y => { y.fillStyle = '#26283f'; y.strokeStyle = '#26283f'; const r = sorte(s), b = (px, py, q) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, d = q * (.75 + r() * .5); y.beginPath(); y.arc(px + Math.cos(a) * d * .4, py + Math.sin(a) * d * .4, d * .75, 0, 2 * PI); y.fill(); } }; fn(y, b, r); for (let i = 0; i < 9; i++) y.fillRect(r() * 58, r() * 92, 2 + r() * 2, 2 + r() * 2); });
  x.drawImage(m, 64, 0); x.save(); x.translate(64, 0); x.scale(-1, 1); x.drawImage(m, 0, 0); x.restore(); x.fillStyle = 'rgba(60,44,24,.35)'; x.fillRect(63, 0, 2, h);
});
const borrao = item({
  id: 'l3_borrao', nome: 'Pasta de borrões', desc: 'Papel dobrado com tinta no meio. Cada vez que abre, parece outra coisa.', lugares: ['escritorio', 'estudio'],
  tam: { x: .15, y: .024, z: .21 }, verbo: 'Abrir e olhar',
}, pecas => {
  const D = [
    [espelhado(3, (y, b) => { b(3, 50, 6); b(3, 36, 5); b(3, 62, 5); b(26, 30, 14); b(40, 24, 11); b(24, 66, 11); y.lineWidth = 3; y.beginPath(); y.moveTo(2, 32); y.lineTo(12, 10); y.stroke(); }), 'Borboleta. Todo mundo fala borboleta, né?'],
    [espelhado(5, (y, b) => { b(3, 34, 12); b(14, 60, 8); b(16, 80, 8); b(24, 40, 5); b(34, 30, 6); b(42, 18, 7); b(48, 12, 4); }), 'Um sapo pedindo aumento.'],
    [espelhado(8, (y, b) => { b(4, 14, 9); b(12, 26, 10); b(18, 46, 9); b(20, 64, 9); b(21, 84, 9); }), 'Uma calça. Só uma calça.'],
    [espelhado(11, (y, b) => { b(18, 40, 12); b(38, 34, 9); b(30, 52, 8); b(52, 28, 5); b(4, 58, 7); b(4, 22, 5); }), 'Dois cachorros brigando por uma almofada.'],
    // olhos e boca vazados: a tinta faz o resto
    [espelhado(13, (y, b) => { b(6, 30, 20); b(8, 62, 18); b(20, 46, 15); y.globalCompositeOperation = 'destination-out'; y.beginPath(); y.ellipse(16, 38, 6, 4, .2, 0, 7); y.fill(); y.beginPath(); y.ellipse(0, 68, 11, 4, 0, 0, 7); y.fill(); y.globalCompositeOperation = 'source-over'; y.fillRect(15, 36, 3, 4); }), 'Esse... parece comigo. Dormindo de olho aberto.'],
  ];
  const partes = D.map(([c]) => [0, 64].map(sx => tela(64, 96, x => x.drawImage(c, sx, 0, 64, 96, 0, 0, 64, 96)))), o = new pecas.Obra('borroes', { semente: 38, ao: false });
  // fechada, a capa fica por cima da folha de baixo; a dobra é na esquerda
  const a = o.parte('fixa', 0, 0, 0); a.cx('papel', '#6f5233', .145, .006, .205, 0, 0, 0, { ch: 0 }); a.img(partes[0][1], .135, .196, 0, .0068, 0, { rx: -PI / 2 });
  const p = o.parte('capa', -.0725, .012, 0); p.cx('papel', '#7b5c3a', .145, .006, .205, .0725, 0, 0, { ch: 0 }); p.cx('papel', '#4c2b22', .012, .0066, .206, .008, .0002, 0, { ch: 0 }); p.img(partes[0][0], .135, .196, .0725, -.0008, 0, { rx: PI / 2, rz: PI });
  p.cx('papel', '#a08a62', .07, .0012, .03, .08, .0062, -.05, { ch: 0 }); // etiqueta em branco
  const g = o.fim(), P = g.userData.partes; let troca = true, falou = true;
  return { g, usa(c) { troca = false; falou = false; toca(c, 'livro.pagina', { pos: g, vol: .6 }); }, quadro(dt, c, t) {
    const k = c.n % 5, dura = k === 4 ? 8 : 6; if (!troca) { troca = true; pecas.pinta(P.fixa, partes[k][1]); pecas.pinta(P.capa, partes[k][0]); }
    P.capa.rotation.z = 3.06 * macio((t - .15) / .55) * (1 - macio((t - dura) / .5));
    if (!falou && t > .9) { falou = true; diz(c, D[k][1], 4200); } if (falou === true && t > dura + .35) { falou = 2; toca(c, 'livro.fecha', { pos: g, vol: .4, tom: 5 }); if (k === 4) diz(c, 'Não vou abrir de novo tão cedo.'); }
  } };
});

// 9. Clipes no ímã: um punhado de clipes que se arruma sozinho em penteados
const clipes = item({
  id: 'l3_clipes', nome: 'Clipes no ímã', desc: 'Um potinho com ímã no fundo. Os clipes fazem o que querem.', lugares: ['escritorio', 'estudio', 'corredor'],
  tam: { x: .1, y: .11, z: .1 }, verbo: 'Bagunçar',
}, pecas => {
  const N = 26, o = new pecas.Obra('clipes', { semente: 39 }); o.torno('fosco', '#4a3b2c', [[.001, 0], [.044, 0], [.049, .012], [.046, .026], [.04, .028], [.036, .02], [.001, .019]], 0, 0, 0, { seg: 12 }); o.cil('metal', '#5a5c58', .03, .004, 0, .019, 0, { seg: 10 });
  const g = o.fim(), geo = new THREE.TorusGeometry(.0125, .0011, 3, 7); geo.scale(.42, 1, 1); geo.translate(0, .0125, 0); // de pé, com a ponta na origem
  const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#b9b8ac', flatShading: true }), N); m.material.userData.proprio = true; m.frustumCulled = false; m.name = 'clipes'; g.add(m); g.userData.partes.clipes = m;
  const Y = .023, X = V(0, 1, 0), pose = (p, d, giro = 0) => ({ p, q: new THREE.Quaternion().setFromUnitVectors(X, d.normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(X, giro)) }), r = sorte(9);
  const monte = Array.from({ length: N }, () => { const a = r() * 6.28, d = r() * .028; return pose(V(Math.cos(a) * d, Y + r() * .014, Math.sin(a) * d), V(r() - .5, .25, r() - .5), r() * 6); });
  const FORMAS = [
    ['Fez um moicano, o desgraçado.', i => pose(V(0, Y + (i > 12 ? .02 : 0) + .012 * Math.cos((i % 13 - 6) / 5), (i % 13 - 6) * .0048), V(0, 1, (i % 13 - 6) * .09), PI / 2)],
    ['Fez uma coroa. Obrigado, obrigado.', i => { const a = i / 13 * 2 * PI, cima = i > 12; return pose(V(Math.cos(a) * .031, Y + (cima ? .02 : 0), Math.sin(a) * .031), V(Math.cos(a) * .35, 1, Math.sin(a) * .35), PI / 2 - a); }],
    ['Ó, uma flor!', i => { if (i < 5) return pose(V(0, Y + i * .012, 0), V(0, 1, 0), i); const a = i / 7 * 2 * PI, k = (i - 5) / 7 | 0; return pose(V(0, Y + .06, 0), V(Math.cos(a), .9 - k * .5, Math.sin(a)), PI / 2); }],
    ['Aranha. Aranha. ARANHA.', i => { if (i < 2) return pose(V(0, Y + .024, (i - .5) * .012), V(0, .2, 1), i); const j = i - 2, a = (j % 8) / 8 * 2 * PI + .39, s = j / 8 | 0, d = [.004, .024, .036][s], y = [.026, .035, .022][s]; return pose(V(Math.cos(a) * d, Y + y, Math.sin(a) * d), V(Math.cos(a) * .9, [.45, -.6, -1.4][s], Math.sin(a) * .9), 0); }],
  ].map(([f, fn]) => [f, Array.from({ length: N }, (_, i) => fn(i))]);
  const est = monte.map(q => ({ p: q.p.clone(), q: q.q.clone() })), d = new THREE.Object3D(); let falou = true, som = 0, quieto = 0;
  const grava = () => { est.forEach((e, i) => { d.position.copy(e.p); d.quaternion.copy(e.q); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.instanceMatrix.needsUpdate = true; }; grava();
  return { g, usa(c) { falou = false; som = 0; quieto = 0; for (let i = 0; i < 4; i++) apito(c, g, { f0: 2600 + i % 3 * 500, d: .05, vol: .05, atraso: i * .05 }); }, quadro(dt, c, t) {
    const k = c.n % 4, alvo = t > .45 && t < 9 ? FORMAS[k][1] : monte; if (t > 12 && quieto > 1) return; if (t > 11) quieto += dt;
    est.forEach((e, i) => { const a = alvo[i], v = lim((t < 9 ? t - .45 : t - 9) * 9 - i * .22, 0, 1) * 13; if (t < .45) { e.p.x += Math.sin(t * 60 + i * 2) * .0012; e.p.z += Math.cos(t * 53 + i) * .0012; e.p.y = Y + Math.abs(Math.sin(t * 24 + i)) * .02; } else { const f = 1 - Math.exp(-v * dt); e.p.lerp(a.p, f); e.q.slerp(a.q, f); } });
    if (k === 3 && t > 3 && t < 9) for (let i = 2; i < N; i++) est[i].p.y += Math.max(0, Math.sin(t * 9 + i * 2.4)) * .0011; // mexe as patas
    if (t > .45 && t < 3 && t - som > .17) { som = t; apito(c, g, { f0: 2300 + (t * 10 | 0) % 5 * 260, d: .04, vol: .04 }); }
    if (!falou && t > 2.6) { falou = true; diz(c, FORMAS[k][0]); } if (k === 3) { m.rotation.y = t > 4 && t < 9 ? Math.sin((t - 4) * 1.6) * .5 : vai(m.rotation.y, 0, 6, dt); } else m.rotation.y = vai(m.rotation.y, 0, 6, dt); grava();
  } };
});

// 10. Guarda-chuva com opinião própria
const guardachuva = item({
  id: 'l3_guardachuva', nome: 'Guarda-chuva rebelde', desc: 'Abrir dentro de casa dá azar. A essa altura, tanto faz.', lugares: ['corredor', 'escritorio'],
  tam: { x: .1, y: .72, z: .1 }, verbo: 'Abrir', peso: 'medio',
}, pecas => {
  const o = new pecas.Obra('guardachuva', { semente: 40, ao: false }); o.cil('metal', '#6f716b', .006, .6, 0, .1, 0, { seg: 6 }); o.cil('metal', '#a5a498', .004, .03, 0, .69, 0, { r1: .001, seg: 5 });
  o.tubo('verniz', '#54301b', [[0, .16, 0], [0, .06, 0], [0, .022, .012], [0, .012, .034], [0, .024, .056], [0, .046, .058]], .0105, { seg: 12, st: 6 });
  const g = o.fim(), GO = 8, S = GO * 2, AN = 4, L = .43, pos = new Float32Array((S + 1) * (AN + 1) * 3), cor = new Float32Array(pos.length), uv = new Float32Array((S + 1) * (AN + 1) * 2), idx = [], tinta = new THREE.Color();
  for (let j = 0; j <= AN; j++) for (let i = 0; i <= S; i++) { const k = j * (S + 1) + i; tinta.set((i >> 1) % 2 ? '#5d6b62' : '#8a9a86').multiplyScalar(i % 2 ? .85 : 1.15); cor.set([tinta.r, tinta.g, tinta.b], k * 3); uv.set([i / S * 3, j / AN], k * 2); if (j < AN && i < S) { const a = k, b = k + 1, e = k + S + 1, f = e + 1; idx.push(a, e, f, a, f, b); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3)); geo.setAttribute('color', new THREE.BufferAttribute(cor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const pano = new THREE.Mesh(geo, pecas.materiais.dupla); pano.name = 'pano'; pano.frustumCulled = false; g.add(pano); g.userData.partes.pano = pano;
  let a = 0, inv = 0, antes = [-1, -1], fez = 0;
  const arma = () => { // a = aberto (0..1), inv = virado do avesso (0..1)
    if (Math.abs(a - antes[0]) + Math.abs(inv - antes[1]) < .0015) return; antes = [a, inv];
    for (let j = 0; j <= AN; j++) for (let i = 0; i <= S; i++) { const t = j / AN, ang = i / S * 2 * PI, vale = i % 2 === 1, rf = .008 + .024 * Math.sin(t * PI * .8), ra = t * L * .96, r = (rf + (ra - rf) * a) * (vale ? 1 - .3 * (1 - a) - .07 * a * t : 1), yf = -t * L, ya = -.17 * t * t + (vale ? .02 * t * a : 0), yi = .19 * t * t - .05 * Math.sin(t * PI), y = yf + (ya + (yi - ya) * inv - yf) * a, k = (j * (S + 1) + i) * 3; pos[k] = Math.cos(ang) * r; pos[k + 1] = .69 + y; pos[k + 2] = Math.sin(ang) * r; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  }; arma();
  return { g, usa(c) { fez = 0; estalo(c, g, .16, -5); }, quadro(dt, c, t) {
    const m = c.n % 3, fim = m === 1 ? 3.6 : 2.6; let A = t < fim ? 1 : 0, I = 0;
    if (m === 1 && t > 1.3 && t < fim) I = 1; if (m === 2) A = t < 1.2 ? .16 + .1 * Math.max(0, Math.sin(t * 16)) : t < fim ? 1 : 0; // emperra, depois vai de uma vez
    if (t > fim + 3 && a < .001) return; a = vai(a, A, A ? 13 : 7, dt); inv = vai(inv, I, 16, dt); if (A && a > .9) a += Math.sin(t * 38) * .02 * Math.exp(-(t % 1.3) * 5); arma();
    const abre = m === 2 ? 1.2 : .03; if (!fez && t > abre) { fez = 1; toca(c, 'livro.fecha', { pos: g, vol: 1, tom: -4 }); toca(c, 'papel', { pos: g, vol: .5, tom: -9 }); if (c.n === 0) diz(c, 'Dá azar abrir dentro de casa? Agora já foi.'); if (m === 2) diz(c, 'Porra! Quase fico sem sobrancelha.'); }
    if (m === 1 && fez === 1 && t > 1.3) { fez = 2; toca(c, 'livro.fecha', { pos: g, vol: .8, tom: 5 }); apito(c, g, { f0: 160, f1: 420, d: .25, vol: .08 }); diz(c, 'Virou do avesso. Sem vento nenhum.'); }
    if (fez < 3 && t > fim) { fez = 3; toca(c, 'papel', { pos: g, vol: .5, tom: -5 }); }
  } };
});

// 11. Sorriso de reunião: plaquinha com boca para pôr na frente da cara (arrepio no fim)
const boca = i => tela(96, 64, (x, w, h) => {
  const v = '#6b2a2c', d = '#d9cda6'; x.lineJoin = 'round'; x.fillStyle = '#c79d78'; x.beginPath(); x.ellipse(48, 32, 47, 31, 0, 0, 7); x.fill();
  const labio = (y, a, b) => { x.beginPath(); x.moveTo(48 - a, y); x.quadraticCurveTo(48, y - 5, 48 + a, y); x.quadraticCurveTo(48, y + b, 48 - a, y); x.closePath(); };
  const dentes = (y, n, a, alt) => { x.save(); x.clip(); x.fillStyle = d; x.fillRect(48 - a, y - 5, a * 2, alt); x.fillStyle = '#6d5a3c'; for (let k = 1; k < n; k++) x.fillRect(48 - a + k * a * 2 / n | 0, y - 5, 1, alt); x.restore(); };
  if (i === 0) { labio(27, 26, 30); x.fillStyle = v; x.fill(); dentes(27, 9, 26, 11); }
  if (i === 1) { labio(20, 38, 62); x.fillStyle = '#3a1214'; x.fill(); dentes(20, 11, 38, 12); x.fillStyle = '#a04a4a'; x.beginPath(); x.ellipse(48, 44, 13, 7, 0, 0, 7); x.fill(); }
  if (i === 2) { x.strokeStyle = v; x.lineWidth = 5; x.beginPath(); x.moveTo(26, 36); x.lineTo(68, 32); x.stroke(); }
  if (i === 3) { labio(16, 45, 72); x.fillStyle = '#1c090a'; x.fill(); dentes(16, 25, 45, 18); x.save(); labio(16, 45, 72); x.clip(); x.fillStyle = d; for (let k = 0; k < 19; k++) x.fillRect(12 + k * 4, 40 - Math.abs(k - 9) * .9 | 0, 3, 13); x.restore(); }
  suja(x, w, h, 20 + i, 50); x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; x.beginPath(); x.ellipse(48, 32, 47, 31, 0, 0, 7); x.fill();
});
const sorriso = item({
  id: 'l3_sorriso', nome: 'Sorriso de reunião', desc: 'Para quando a cara de verdade não colabora.', lugares: ['escritorio', 'estudio', 'corredor'],
  tam: { x: .15, y: .24, z: .02 }, verbo: 'Trocar o sorriso',
}, pecas => {
  const B = [0, 1, 2, 3].map(boca), o = new pecas.Obra('sorriso', { semente: 41, ao: false }); o.cx('verniz', '#8a6a42', .013, .15, .007, 0, 0, 0);
  const p = o.parte('placa', 0, .19, 0); p.cil('papel', '#7a6040', .074, .004, 0, 0, 0, { eixo: 'z', seg: 14, s: [1, 1, .665] });
  const f = p.img(B[0], .15, .1, 0, 0, .0042, { alfa: true }), t2 = p.img(B[0], .15, .1, 0, 0, -.0042, { alfa: true, ry: PI }); t2.material.dispose(); t2.material = f.material; // frente e verso com a mesma imagem
  const g = o.fim(), pl = g.userData.partes.placa; let i = 0, fez = 9;
  const FALAS = ['"Vamos alinhar essas expectativas."', '"Que legal! Adorei! Quem fez?"', '"Entendo. Vou levar isso para o time."', null];
  const poe = k => { i = k; pecas.pinta(f, B[k]); };
  return { g, usa() { fez = 0; }, quadro(dt, c, t) {
    const k = (c.n + 1) % 4, mau = k === 3; pl.rotation.y = t < .6 ? macio(t / .6) * PI * 4 : 0;
    if (!fez && t > .3) { fez = 1; toca(c, 'livro.pagina', { pos: g, vol: .5, tom: 7 }); poe(k); if (!mau) diz(c, FALAS[c.n % 4 === 3 ? 0 : k]); }
    if (mau) { // esse chega devagar e fica respirando
      const s = 1 + .05 * macio((t - 1) / 3) * (1 + Math.sin(t * 1.7) * .6); pl.scale.set(t < 14 ? s : vai(pl.scale.x, 1, 4, dt), 1, 1); if (fez === 1 && t > 1.5) { fez = 2; toca(c, 'arranha', { pos: g, vol: .16, tom: 5 }); diz(c, 'Esse não vinha na caixa.', 3600); }
    } else pl.scale.set(1 + .12 * pulso(t, .55, .9), 1 + .12 * pulso(t, .55, .9), 1);
  } };
});

// 12. Espanador: mais espalha do que limpa
const espanador = item({
  id: 'l3_espanador', nome: 'Espanador de penas', desc: 'Tira a pó de um lugar e põe no seu nariz.', lugares: ['corredor', 'escritorio'],
  tam: { x: .23, y: .43, z: .2 }, verbo: 'Espanar',
}, pecas => {
  const o = new pecas.Obra('espanador', { semente: 42, ao: false }); o.torno('verniz', '#6a3d22', [[.001, 0], [.011, .003], [.013, .02], [.008, .035], [.009, .12], [.012, .15], [.015, .17], [.009, .185]], 0, 0, 0, { seg: 8 }); o.anel('verniz', '#8a6a42', .0045, .0015, 0, -.001, 0, { st: 3, seg: 6 });
  const p = o.parte('penas', 0, .18, 0), C = ['#5b4a38', '#74604a', '#46382b', '#8a7659']; let k = 0;
  for (const [n, y, incl, L, w] of [[11, 0, 1.75, .085, .03], [11, .025, 1.4, .1, .032], [10, .055, 1.05, .105, .032], [9, .085, .7, .105, .03], [6, .105, .36, .11, .028], [3, .12, .1, .11, .024]]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + y * 23, L2 = L * (.86 + (i * 7 % 5) * .07); // penas curtas, em camadas, as de baixo caídas
    p.em(0, y, 0, { ry: a }, q => q.em(0, 0, 0, { rx: incl + (i % 3 - 1) * .1, ry: (i % 2 - .5) * .5 }, s => s.ext('dupla', C[k++ % 4], [[-w * .12, 0], [w * .12, 0], [w * .5, L2 * .6], [w * .1, L2], [-w * .5, L2 * .72]], .0012))); }
  p.cil('verniz', '#4c2d1b', .012, .1, 0, -.005, 0, { seg: 6 });
  const g = o.fim(), pe = g.userData.partes.penas; const po = new Pedacos(60, new THREE.PlaneGeometry(.022, .022), new THREE.MeshLambertMaterial({ color: '#a79a80', transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide }), { pica: 0, grav: .12, arrasto: 1.9, vida: 3.2 }); let fez = 0;
  const nuvem = (c, n, f) => { const r = sorte(c.n * 3 + n), p0 = ponto(g, 0, .3, 0); for (let i = 0; i < n; i++) po.solta(c, p0, V((r() - .5) * f, (r() - .2) * f * .7, (r() - .5) * f), { giro: 1.5, esc: .6 + r() * 1.6, chao: 0, vida: 1.6 + r() * 1.6 }); };
  return { g, usa(c) { fez = 0; }, quadro(dt, c, t) {
    const v = t < 1 ? Math.sin(t * PI * 6) * (1 - t) : 0; pe.rotation.z = v * .5; pe.rotation.x = v * .22; pe.scale.x = pe.scale.z = 1 + Math.abs(v) * .18;
    if (fez < 3 && t > fez * .33) { apito(c, g, { f0: 190 + fez * 25, f1: 70, d: .09, vol: .2, tipo: 'sine' }); toca(c, 'papel', { pos: g, vol: .25, tom: 9 }); nuvem(c, 9, 1.3); fez++; }
    if (c.n % 2 === 1) { // ah... ah... atchim
      if (fez === 3 && t > 1.3) { fez = 4; diz(c, 'Ah... ah...', 1100); } if (fez === 4 && t > 2.4) { fez = 5; apito(c, g, { f0: 420, f1: 110, d: .22, vol: .12, tipo: 'sawtooth' }); toca(c, 'tosse', { pos: g, vol: .5, tom: 6 }); nuvem(c, 30, 3.6); diz(c, 'ATCHIM! Puta que pariu.'); if (c.eu) try { c.ctx?.motor?.medo?.treme?.(.18, 260); } catch {} }
    } else if (fez === 3 && t > 1.2) { fez = 6; diz(c, ['Pronto. Agora o pó tá todo em mim.', 'Isso aqui não vê pano faz anos.'][(c.n / 2 | 0) % 2]); }
    po.quadro(dt);
  } };
});

export const itens = [carimbo, pendulo, grampeador, furador, elasticos, cabecudo, aviao, borrao, clipes, guardachuva, sorriso, espanador];
