// Linha do tempo dos filmes: funções puras do tempo, sem three.js e sem DOM.
// A linguagem está documentada no topo de ../filme.js.

export const prende = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mistura = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
export const curvas = {
  linear: k => k,
  suave: k => k * k * (3 - 2 * k),
  entra: k => k * k,
  sai: k => 1 - (1 - k) * (1 - k),
  forte: k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2,
  quica: k => { const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; },
  passa: k => { const c = 1.70158, q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; }
};
export const curva = c => typeof c === 'function' ? c : curvas[c] || curvas.suave;
/** Ruído contínuo de -1 a 1: mesmo t e mesma semente dão sempre o mesmo valor. */
export const ruido = (t, s = 0) => (Math.sin(t * 1.31 + s * 12.9) + Math.sin(t * 2.17 + s * 78.2 + 1.3) * .6 + Math.sin(t * 4.63 + s * 37.7 + 4.1) * .3) / 1.9;
export const progresso = (t, t0, dur) => dur > 0 ? prende((t - t0) / dur) : t >= t0 ? 1 : 0;
export const giraAte = (a, b, k) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };

/** Último evento já começado em t (lista em ordem de t0); -1 se nenhum. */
export const indice = (evs, t) => { let i = evs.length - 1; while (i >= 0 && evs[i].t0 > t) i--; return i; };

/** Valor de uma trilha em t. `base` é o valor antes do primeiro trecho; o alvo pode ser função da base. */
export function valor(evs, t, base, i = indice(evs, t)) {
  if (i < 0) return base;
  const e = evs[i], alvo = typeof e.v === 'function' ? e.v(base) : e.v, k = progresso(t, e.t0, e.dur);
  if (k >= 1) return alvo;
  return mistura(valor(evs, e.t0, base, i - 1), alvo, curva(e.curva)(k));
}

/** Caminho suave por pontos [x,y,z], medido em metros. */
export function caminho(pts) {
  const p = pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]) > 1e-4);
  const d = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const b = p[i], c = p[i + 1], L = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    // tangentes limitadas ao trecho: a curva arredonda o canto sem dar laço
    const tg = (a, m, z) => { const u = [z[0] - a[0], z[1] - a[1], z[2] - a[2]], n = Math.hypot(...u) || 1; return u.map(v => v / n * L * .8); };
    const tb = tg(p[i - 1] || b, b, c), tc = tg(b, c, p[i + 2] || c), n = p.length === 2 ? 1 : 20;
    for (let j = 1; j <= n; j++) {
      const s = j / n, s2 = s * s, s3 = s2 * s;
      d.push([0, 1, 2].map(x => (2 * s3 - 3 * s2 + 1) * b[x] + (s3 - 2 * s2 + s) * tb[x] + (-2 * s3 + 3 * s2) * c[x] + (s3 - s2) * tc[x]));
    }
  }
  const ac = [0]; for (let i = 1; i < d.length; i++) ac.push(ac[i - 1] + Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1], d[i][2] - d[i - 1][2]));
  const total = ac[ac.length - 1];
  const em = m => { if (d.length < 2 || m <= 0) return d[0]; if (m >= total) return d[d.length - 1]; let i = 1; while (ac[i] < m) i++; return mistura(d[i - 1], d[i], (m - ac[i - 1]) / (ac[i] - ac[i - 1] || 1)); };
  const rumo = m => { if (total < 1e-3) return null; const a = em(prende(m - .12, 0, total - .01)), b = em(prende(m + .12, .01, total)); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
  return { total, em, rumo };
}
// Anda com arranque e parada curtos: fração do caminho em função da fração do tempo.
const anda = (k, dur) => { const r = Math.min(.5, .35 / dur), v = 1 / (1 - r); return k < r ? v * k * k / (2 * r) : k > 1 - r ? 1 - v * (1 - k) * (1 - k) / (2 * r) : v * (k - r / 2); };

const p3 = p => p.length === 2 ? [p[0], 0, p[1]] : p.slice(0, 3);

/** Onde o ator está em t: {pos, metros (andados no total), anda (0..1), corre} */
export function andar(at, t) {
  const i = indice(at.passos, t); if (i < 0) return { pos: at.em, metros: 0, anda: 0, i };
  const e = at.passos[i], k = progresso(t, e.t0, e.dur), m = e.cam.total * (e.desliza ? curva(e.curva)(k) : anda(k, e.dur || 1));
  const s = t - e.t0, w = e.desliza || k >= 1 ? 0 : Math.min(1, s / .25, (e.dur - s) / .25);
  return { pos: e.cam.em(m), metros: e.antes + m, anda: w, corre: e.corre, rumo: e.cam.rumo(m), i };
}

export function legivel(txt) { return Math.max(1.8, .9 + String(txt).length / 14); }

/** Transforma o roteiro em listas prontas para avaliar em qualquer instante. */
export function compila(id, rot, le = (k, p) => p, op = {}) {
  const erro = m => { throw new Error(`filme "${id}": ${m}`); };
  if (!rot || typeof rot.linha !== 'function') erro('falta a função linha(f)');
  const atores = {}, objetos = {}, luzes = {};
  for (const [n, a] of Object.entries(rot.atores || {})) atores[n] = { nome: n, em: p3(a.em || [0, 0]), vira: a.vira ?? 0, passos: [], giros: [], poses: a.pose ? [{ t0: -9, dur: 0, nome: a.pose, op: a.op || {} }] : [], gestos: [], olhares: [], falas: [], visto: [], base: a };
  for (const n of Object.keys(rot.luzes || {})) luzes[n] = { int: [], cor: [], pos: [], alvo: [], pisca: [] };
  const L = { id, rot, atores, objetos, luzes, planos: [], falas: [], textos: [], escuro: [], barras: [], sons: [], musica: [], ambiente: [], tremores: [], fazes: [], lacos: [], ruidos: [], dur: 0 };
  let c = 0, fim = 0, ultimo = 0;
  const num = (v, n) => Number.isFinite(v) ? v : erro(`${n} precisa ser número (em ${c.toFixed(2)} s)`);
  const nota = d => { if (Number.isFinite(d)) { ultimo = c + d; fim = Math.max(fim, ultimo); } };
  const poe = (l, e) => { if (l.length && l[l.length - 1].t0 > c + 1e-9) erro(`comando fora de ordem para o mesmo alvo: ${c.toFixed(2)} s depois de ${l[l.length - 1].t0.toFixed(2)} s`); l.push({ t0: c, ...e }); nota(e.dur || 0); return f; };
  const ator = q => atores[q] || erro(`ator desconhecido "${q}"`);
  const obj = r => objetos[r] ||= { ref: r, pos: [], rot: [], esc: [], visto: [] };
  const rad = v => v.map(x => x * Math.PI / 180);
  const f = {
    // tempo
    em(t) { c = Math.max(0, num(t, 'em')); return f; },
    mais(s) { c = Math.max(0, c + num(s, 'mais')); return f; },
    apos(s = 0) { c = ultimo + s; return f; },
    get agora() { return c; },
    // câmera
    plano(p) { if (!p?.de || !(p.olha || p.olhaAte)) erro(`plano em ${c.toFixed(2)} s precisa de "de" e "olha"`); return poe(L.planos, { ...p, dur: p.dur ?? null }); },
    foca(ref, o = {}) { return poe(L.planos, { ...o, foca: ref, dur: o.dur ?? null }); },
    ombro(quem, alvo, o = {}) { const l = o.lado ?? 1; ator(quem); return f.plano({ fov: 38, ...o, de: { de: quem, frente: -(o.dist ?? .75), lado: .38 * l, cima: o.cima ?? 1.68 }, olha: alvo }); },
    treme(forca = .5, dur = .6) { L.tremores.push({ t0: c, dur, forca }); nota(dur); return f; },
    // atores
    anda(q, o) {
      const a = ator(q); if (Array.isArray(o)) o = { ate: o };
      const de = andar(a, c), pts = [...(o.por || []), ...(o.ate ? [o.ate] : [])].map(p3);
      if (!pts.length) erro(`anda("${q}") sem destino`);
      const cam = caminho([de.pos, ...pts]), dur = o.dur ?? cam.total / (o.vel || (o.corre ? 3.2 : 1.25));
      poe(a.passos, { dur, cam, antes: de.metros, corre: !!o.corre, desliza: !!o.desliza, curva: o.curva });
      if (!o.desliza && cam.total > .05) poe(a.giros, { dur: Math.min(.45, dur / 2), cam: a.passos.length - 1 });
      if (o.vira != null) { const g = c; c += dur; poe(a.giros, { dur: .45, v: o.vira }); c = g; ultimo = g + dur; }
      return f;
    },
    /** muda de lugar num corte, sem andar */
    salta(q, p, o = {}) { f.anda(q, { ate: p, dur: 0, desliza: true }); return o.vira == null ? f : poe(ator(q).giros, { dur: 0, v: o.vira }); },
    vira(q, alvo, dur = .6) { return poe(ator(q).giros, { dur, v: alvo }); },
    olha(q, alvo, dur = .4) { return poe(ator(q).olhares, { dur, v: alvo }); },
    pose(q, nome, o = {}) { return poe(ator(q).poses, { dur: o.dur ?? .6, nome, op: o }); },
    gesto(q, nome, dur = 1.6, o = {}) { ator(q).gestos.push({ t0: c, dur, nome, op: o }); nota(dur); return f; },
    // objetos (e atores podem sumir/aparecer)
    anima(ref, alvo, dur = 1, cv) {
      const o = obj(ref), soma = d => b => b.map((v, i) => v + d[i]); let ok = false;
      const p = (l, v) => { ok = true; poe(l, { dur, v, curva: cv }); };
      if (alvo.pos) p(o.pos, alvo.pos); if (alvo.maisPos) p(o.pos, soma(alvo.maisPos));
      if (alvo.rot) p(o.rot, rad(alvo.rot)); if (alvo.maisRot) p(o.rot, soma(rad(alvo.maisRot)));
      if (alvo.esc != null) p(o.esc, Array.isArray(alvo.esc) ? alvo.esc : [alvo.esc, alvo.esc, alvo.esc]);
      return ok ? f : erro(`anima("${ref}") sem pos, rot, esc, maisPos ou maisRot`);
    },
    mostra(q, sim = true) { return poe((atores[q] || obj(q)).visto, { dur: 0, v: sim ? 1 : 0 }); },
    some(q) { return f.mostra(q, false); },
    faz(fn, dur = 0, cv = 'linear') { L.fazes.push({ t0: c, dur, fn, curva: cv }); nota(dur); return f; },
    // luz
    luz(n, o, dur = 0, cv) {
      const l = luzes[n] || erro(`luz desconhecida "${n}"`);
      if (typeof o === 'number') o = { int: o };
      if (o.int != null) poe(l.int, { dur, v: o.int, curva: cv }); if (o.cor != null) poe(l.cor, { dur, v: o.cor, curva: cv });
      if (o.pos) poe(l.pos, { dur, v: o.pos, curva: cv }); if (o.alvo) poe(l.alvo, { dur, v: o.alvo, curva: cv }); return f;
    },
    pisca(n, dur = 1, forca = .8) { (luzes[n] || erro(`luz desconhecida "${n}"`)).pisca.push({ t0: c, dur, forca }); nota(dur); return f; },
    // texto e tela
    legenda(quem, texto, o = {}) {
      const dur = o.dur ?? legivel(texto), a = atores[quem] || Object.values(atores).find(q => quem && q.base.nome === quem);
      L.falas.push({ t0: c, dur, quem: o.nome ?? (a ? a.base.nome || '' : quem || ''), cor: a?.base.cor, texto: String(texto), pensa: !!o.pensa });
      if (a && !o.off && !o.pensa) a.falas.push({ t0: c, dur }); nota(dur); return f;
    },
    fala(quem, texto, o = {}) { f.legenda(quem, texto, o); c = ultimo + (o.pausa ?? .3); return f; },
    ruido(texto, dur = 2.2) { L.ruidos.push({ t0: c, dur, texto: String(texto) }); nota(dur); return f; },
    texto(txt, o = {}) { const dur = o.dur ?? legivel(txt) + 1; L.textos.push({ t0: c, dur, texto: String(txt).replace(/\*\*/g, ''), sub: o.sub, estilo: o.estilo || 'titulo', funde: Math.min(o.funde ?? .7, dur / 2) }); nota(dur); return f; },
    escurece(dur = 1, cor = '#000') { return poe(L.escuro, { dur, v: 1, cor, curva: 'suave' }); },
    clareia(dur = 1) { return poe(L.escuro, { dur, v: 0, curva: 'suave' }); },
    barras(sim = true, dur = .8) { return poe(L.barras, { dur, v: sim ? 1 : 0 }); },
    // som
    som(nome, o = {}) { L.sons.push({ t0: c, nome, op: o }); nota(0); return f; },
    laco(nome, dur, o = {}) { L.lacos.push({ t0: c, dur, nome, op: o }); nota(dur); return f; },
    musica(nome) { return poe(L.musica, { nome }); },
    ambiente(nome) { return poe(L.ambiente, { nome }); }
  };
  rot.linha(f, le, op);
  L.dur = rot.dur ?? fim;
  if (!(L.dur > 0 && L.dur < 1800)) erro('duração inválida');
  if (!L.planos.length) erro('nenhum plano de câmera');
  L.planos.forEach((p, i) => { p.dur ??= Math.max(.01, (L.planos[i + 1]?.t0 ?? L.dur) - p.t0); });
  L.sons.sort((a, b) => a.t0 - b.t0);
  return L;
}
