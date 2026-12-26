// lote2.js: 12 itens de brincadeira para armários de cozinha e copa. Nenhum é pista.
//
// Segue a API do topo de base.js.
// - usa() roda em TODOS os jogadores. A animação se move sozinha por motor.on('quadro') e se desliga no fim: não precisa de quadro(dt).
// - Só mexe em partes de DENTRO do grupo. Posição e rotação do grupo são da física de base.js.
// - A vez (qual reação sai) é info.n + 1, igual em todos. Pensamento só aparece para quem usou; o resto o grupo todo vê.
// - Usar de novo no meio da animação recomeça do repouso.

const PI = Math.PI, seno = Math.sin;
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const macio = t => { t = lim(t); return t * t * (3 - 2 * t); };
const entre = (t, a, b) => macio((t - a) / (b - a));           // 0 antes de a, 1 depois de b
const pulso = (t, a, b, c, d) => entre(t, a, b) - entre(t, c, d); // sobe de a até b, desce de c até d
const cai = (t, v, g = 9.8) => Math.max(0, v * t - g * t * t / 2); // altura de um pulo com velocidade v

/* ───────── apoio ───────── */
const grupos = new Map(); // id -> último grupo criado (cada item existe uma vez no jogo)
function guarda(id, g) { g.userData.lote2 = { n: 0, para: null, repouso: null }; grupos.set(id, g); return g; }
function achaGrupo(def, item) {
  const c = [item, item?.grupo, item?.g, item?.obj, item?.objeto, item?.modelo, item?.malha];
  for (const o of c) if (o?.isObject3D) { let r = null; o.traverse(q => { if (!r && q.userData.lote2) r = q; }); if (r) return r; }
  return grupos.get(def.id);
}
/** roda fn(t, dt) por `dur` segundos; ao fim (ou se for interrompida) chama repouso */
function anima(ctx, g, dur, fn, repouso) {
  const e = g.userData.lote2; e.para?.(); let t = 0, viva = true, sai = null;
  const fecha = () => { if (!viva) return; viva = false; sai?.(); if (e.para === fecha) e.para = null; repouso(); };
  e.para = fecha;
  sai = ctx.motor.on('quadro', dt => {
    if (!viva) return; if (!g.parent) return fecha();
    t += Math.min(dt || 0, .05); if (t >= dur) return fecha(); fn(t, dt);
  });
}
/** marca que dispara uma vez quando o tempo passa de `em` */
function marcas(lista) { let i = 0; return t => { while (i < lista.length && t >= lista[i][0]) lista[i++][1](); }; }
const distancia = (ctx, g) => { const c = ctx.motor.camera; if (!c) return 0; const a = c.matrixWorld.elements, b = g.matrixWorld.elements; return Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]); };
const fala = (ctx, g, texto, quem = null, ms) => { if (ctx.legenda) ctx.legenda(texto, { quem, ms, soEu: !quem }); else if (distancia(ctx, g) < 7) ctx.ui?.legenda?.(quem, texto, ms); };
const toca = (ctx, g, nome, o = {}) => ctx.som ? ctx.som(nome, o) : ctx.audio?.toca?.(nome, { pos: g, ...o });
const treme = (ctx, g, f, ms) => { if (distancia(ctx, g) < 5) ctx.motor.medo?.treme?.(f, ms); };

/** som curto próprio: desliza pelas frequências de `f` em `d` segundos; ruido:true usa chiado filtrado */
function som(ctx, g, { f = [440], d = .2, tipo = 'triangle', vol = .3, ruido = false, q = 2, vib = 0, atraso = 0 }) {
  const a = ctx.audio, c = a?.ctx; if (!c || c.state !== 'running' || !a.bus?.efeitos) return;
  try {
    const t = c.currentTime + atraso, v = c.createGain(); let fonte, par;
    if (ruido) {
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
      fonte = c.createBufferSource(); fonte.buffer = b; const fi = c.createBiquadFilter(); fi.type = 'bandpass'; fi.Q.value = q; par = fi.frequency; fonte.connect(fi); fi.connect(v);
    } else { fonte = c.createOscillator(); fonte.type = tipo; par = fonte.frequency; fonte.connect(v); }
    par.setValueAtTime(f[0], t); f.forEach((h, i) => { if (i) par.linearRampToValueAtTime(h, t + d * i / (f.length - 1)); });
    let l = null; if (vib && !ruido) { l = c.createOscillator(); l.frequency.value = 11; const k = c.createGain(); k.gain.value = vib; l.connect(k); k.connect(par); l.start(t); l.stop(t + d); }
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + Math.min(.02, d / 4)); v.gain.setValueAtTime(vol, t + d * .6); v.gain.linearRampToValueAtTime(0, t + d);
    const e = g.matrixWorld.elements, p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 1.6; p.rolloffFactor = 1.25; p.maxDistance = 60;
    const o = a._ouve; if (o) { if (p.positionX) { p.positionX.value = e[12]; p.positionY.value = e[13]; p.positionZ.value = e[14]; } else p.setPosition(e[12], e[13], e[14]); v.connect(p); p.connect(a.bus.efeitos); } else v.connect(a.bus.efeitos);
    fonte.start(t); fonte.stop(t + d + .02); fonte.onended = () => { v.disconnect(); p.disconnect(); };
  } catch { /* som nunca derruba a brincadeira */ }
}

/** monta a definição: `faz(n, ferramentas)` recebe a vez (1, 2, 3...) */
function item(def, faz) {
  const { modelo, ...d } = def;
  d.cria = (pecas, THREE) => { const g = guarda(d.id, modelo(pecas, THREE)); g.name = d.id; return g; };
  d.usa = (ctx, it, info = {}) => {
    const g = achaGrupo(d, it); if (!g) return; const e = g.userData.lote2;
    e.n = Number.isInteger(info?.n) && info.n >= 0 ? info.n + 1 : e.n + 1;
    faz(e.n, { ctx, g, p: g.userData.partes, pecas: ctx.pecas, quem: info?.quem,
      diz: (t, q, ms) => fala(ctx, g, t, q, ms), toca: (n, o) => toca(ctx, g, n, o), som: o => som(ctx, g, o), treme: (f, ms) => treme(ctx, g, f, ms), anima: (s, fn, r) => anima(ctx, g, s, fn, r) });
  };
  return d;
}
const obra = (pecas, id) => new pecas.Obra(id, { semente: id, ao: false });
const zera = (...l) => { for (const o of l) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); } };
const uma = (n, lista) => lista[(n - 1) % lista.length];
/** três bolhas de vapor escondidas dentro do modelo */
function vapor(o, x, y, z, cor = '#d8d6cc') { for (let i = 0; i < 3; i++) o.parte('vapor[]', x, y, z).esf('vidro', cor, .035 + i * .008, 0, 0, 0, { seg: 6 }); }
function solta(p, t, dur, { alto = .4, abre = .1, frente = 0 } = {}) {
  p.vapor.forEach((v, i) => { const k = lim((t - i * dur * .18) / (dur * .64)); v.visible = k > 0 && k < 1; const s = Math.max(.01, seno(k * PI) * 1.7); v.scale.set(s, s, s); v.position.set(seno(i * 2.4 + k * 3) * abre * k, k * alto, k * frente); });
}
const semVapor = p => p.vapor.forEach(v => { v.visible = false; v.position.set(0, 0, 0); v.scale.set(1, 1, 1); });

/* ───────── 1. açucareiro ───────── */
const acucareiro = item({
  id: 'l2_acucareiro', nome: 'Açucareiro de visita', desc: 'Louça boa, dessas que só saem do armário para impressionar.', verbo: 'Levantar a tampa',
  lugares: ['cozinha', 'sala'], tam: { x: .19, y: .16, z: .13 }, peso: 'leve', fragil: true, corCaco: '#c3bfad',
  modelo(P) {
    const o = obra(P, 'l2_acucareiro'), k = '#c3bfad', f = '#6b4a58';
    o.torno('liso', k, [[.001, 0], [.036, 0], [.034, .012], [.056, .035], [.062, .065], [.052, .1]], 0, 0, 0, { seg: 10 });
    o.torno('liso', '#1a1512', [[.052, .1], [.046, .1], [.044, .086], [.001, .084]], 0, 0, 0, { seg: 10 }); o.torno('liso', f, [[.0605, .066], [.0625, .072], [.059, .079]], 0, 0, 0, { seg: 10 });
    for (const s of [-1, 1]) o.tubo('liso', k, [[s * .052, .088, 0], [s * .084, .085, 0], [s * .082, .055, 0], [s * .056, .045, 0]], .006, { seg: 7, st: 5 });
    const b = o.parte('bicho', 0, .07, 0);
    for (let i = 0; i < 6; i++) { const a = (i < 3 ? -.55 : PI - .55) + (i % 3) * .55, l = b.parte('patas[]', 0, 0, 0, null, { ry: a }); l.haste('liso', '#2b1f19', [.018, 0, 0], [.04, .055, 0], .0032, { seg: 5 }); l.haste('liso', '#2b1f19', [.04, .055, 0], [.068, .022, 0], .0024, { seg: 5 }); }
    const t = o.parte('tampa', 0, .1, 0); t.torno('liso', k, [[.055, 0], [.053, .008], [.03, .026], [.001, .031]], 0, 0, 0, { seg: 10 }); t.esf('liso', f, .012, 0, .04, 0, { seg: 7 });
    const g = o.fim({ tam: { x: .19, y: .16, z: .13 } }); g.userData.partes.bicho.visible = false; return g;
  },
}, (n, { p, diz, toca, som, anima }) => {
  const v = (n - 1) % 3, volta = () => { zera(p.tampa, p.bicho, ...p.patas); p.bicho.visible = false; };
  toca('vidro.toca', { vol: .35 }); if (v) for (let i = 0; i < 7; i++) som({ ruido: true, f: [2600, 3200], d: .035, vol: .13, q: 6, atraso: 1.2 + i * .19 + (i % 3) * .04 });
  const M = marcas([[v === 0 ? 1.1 : 3.1, () => { if (v) toca('vidro.toca', { vol: .7 }); }], [v === 0 ? 1.2 : 3.6, () => diz(['Açúcar empedrado. Só isso.', 'O açúcar tem perna. O açúcar tem MUITA perna.', 'Ele mesmo fechou a tampa. Educado.'][v])]]);
  anima(v ? 4.4 : 2.4, t => { // abre; as patas tateiam a borda, puxam a tampa e somem
    M(t); const a = v ? pulso(t, .1, .7, 2.85, 3.1) : pulso(t, .1, .6, 1.7, 2.2), s = v ? pulso(t, 1, 1.7, 2.7, 3.05) : 0;
    p.tampa.position.set(0, a * .075, -a * .03); p.tampa.rotation.x = -a * .6; if (v === 2 && t > 1.7 && t < 2.85) p.tampa.position.y += seno(t * 24) * .004;
    p.bicho.visible = s > .02; p.bicho.position.y = -.045 * (1 - s); p.bicho.rotation.y = seno(t * 1.7) * .25 * s; const q = .45 + .55 * s; p.bicho.scale.set(q, q, q);
    p.patas.forEach((l, i) => { l.rotation.z = Math.max(0, seno(t * 9 + i * 2.2)) * .32 * s; });
  }, volta);
});

/* ───────── 2. batedeira ───────── */
const batedeira = item({
  id: 'l2_batedeira', nome: 'Batedeira teimosa', desc: 'O fio foi cortado faz tempo. Ninguém contou para ela.', verbo: 'Ligar',
  lugares: ['cozinha'], tam: { x: .2, y: .31, z: .3 }, peso: 'pesado',
  modelo(P) {
    const o = obra(P, 'l2_batedeira'), k = '#8fa596', c = o.parte('corpo', 0, 0, 0);
    c.cx('liso', k, .17, .035, .29, 0, 0, 0, { ch: .008 }); c.cx('liso', k, .085, .17, .075, 0, .035, -.095, { topo: [.85, .9] });
    c.torno('metal', '#a9aca6', [[.035, 0], [.04, .012], [.078, .05], [.086, .105]], 0, .036, .055, { seg: 10 }); c.torno('metal', '#5e605c', [[.084, .105], [.07, .045], [.001, .02]], 0, .036, .055, { seg: 10 });
    c.tubo('liso', '#23211f', [[0, .05, -.13], [.03, .02, -.147], [.075, .008, -.135]], .005, { seg: 6 });
    const h = c.parte('cabeca', 0, .2, -.09);
    h.loft('liso', k, [{ y: -.05, rx: .036, rz: .036 }, { y: 0, rx: .05, rz: .052 }, { y: .13, rx: .056, rz: .058 }, { y: .2, rx: .046, rz: .046 }], 0, .035, -.02, { seg: 8, rx: PI / 2 });
    h.cil('metal', '#a9aca6', .02, .03, 0, -.04, .145, { seg: 8 }); h.cil('metal', '#b8372b', .012, .02, .055, .035, .06, { eixo: 'x', seg: 6 });
    const b = h.parte('pas', 0, -.04, .145);
    for (let i = 0; i < 4; i++) b.tubo('metal', '#c3c5bf', [[0, 0, 0], [Math.cos(i * PI / 2) * .036, -.05, seno(i * PI / 2) * .036], [0, -.1, 0]], .003, { seg: 5, st: 4 });
    return o.fim({ tam: { x: .2, y: .31, z: .3 } });
  },
}, (n, { p, diz, toca, som, anima }) => {
  const v = (n - 1) % 3, d = v === 2 ? 5.4 : 3.6, volta = () => zera(p.corpo, p.cabeca, p.pas);
  toca('botao'); for (let i = 0; i < d * 2 - 1; i++) som({ f: [92 + i % 2 * 9, 104], d: .52, tipo: 'sawtooth', vol: .1, atraso: .15 + i * .5 });
  const M = marcas([[.9, () => diz(uma(n, ['Ela anda. Por que ela anda?', 'Volta aqui, eu ainda não terminei!', 'Desligou. Eu não desliguei.']))], [v === 2 ? 3.6 : d - .3, () => toca('pancada', { vol: .3 })],
    ...(v === 2 ? [[4.4, () => { som({ f: [80, 120, 70], d: .5, tipo: 'sawtooth', vol: .12 }); }]] : [])]);
  anima(d, t => {
    M(t); const f = v === 2 ? pulso(t, 0, .4, 3.4, 3.6) + pulso(t, 4.4, 4.45, 4.7, 4.9) : pulso(t, 0, .4, d - .7, d - .2), k = entre(t, .3, v === 2 ? 3.4 : d - .4) * PI * 2;
    p.pas.rotation.y += f * .9; p.corpo.position.set(seno(k) * .09, Math.abs(seno(t * 31)) * .008 * f, seno(k * 2) * .05);
    p.corpo.rotation.set(seno(t * 27) * .03 * f, seno(k) * .5, seno(t * 23) * .06 * f); p.cabeca.rotation.x = -seno(t * 37) * .03 * f;
  }, volta);
});

/* ───────── 3. frango ───────── */
const frango = item({
  id: 'l2_frango', nome: 'Frango de borracha', desc: 'Magro, amarelo e com cara de quem viu tudo.', verbo: 'Apertar',
  lugares: ['cozinha', 'corredor'], tam: { x: .16, y: .33, z: .19 }, peso: 'leve', quica: .62,
  modelo(P) {
    const o = obra(P, 'l2_frango'), k = '#d3b04c', b = o.parte('corpo', 0, 0, 0);
    b.loft('liso', k, [{ y: 0, rx: .035, rz: .035 }, { y: .035, rx: .062, rz: .055 }, { y: .085, rx: .055, rz: .05 }, { y: .13, rx: .026, rz: .026 }], 0, 0, -.01, { seg: 8 });
    for (const s of [-1, 1]) {
      b.haste('liso', k, [s * .032, .02, .03], [s * .038, .016, .1], .011, { r1: .008 }); b.cx('liso', '#bf7a2c', .036, .008, .03, s * .038, .01, .112);
      const a = b.parte(s < 0 ? 'asaE' : 'asaD', s * .05, .095, 0); a.ext('liso', '#c09c3d', [[0, .01], [s * .034, -.022], [s * .03, -.056], [s * .004, -.042]], .012, 0, 0, 0);
    }
    const c = b.parte('pescoco', 0, .125, -.01); c.loft('liso', k, [{ y: 0, rx: .025, rz: .025 }, { y: .06, rx: .017, rz: .017 }, { y: .1, rx: .019, rz: .02 }], 0, 0, 0, { seg: 7 });
    const h = b.parte('cabeca', 0, .235, -.01);
    h.esf('liso', k, .032, 0, .02, 0, { seg: 8, s: [.9, 1, 1.05] });
    for (let i = 0; i < 3; i++) h.esf('liso', '#a83226', .013, 0, .054 - Math.abs(i - 1) * .005, -.018 + i * .017, { seg: 5 });
    for (const s of [-1, 1]) { h.esf('liso', '#e4dfcb', .0125, s * .022, .029, .018, { seg: 6 }); h.cx('liso', '#14110e', .005, .006, .005, s * .025, .024 + s * .003, .029); }
    h.cil('liso', '#c97d28', .012, .034, 0, .017, .046, { eixo: 'z', r1: .003, seg: 5 });
    const m = h.parte('bico', 0, .009, .03); m.cil('liso', '#a9651e', .01, .026, 0, 0, .012, { eixo: 'z', r1: .003, seg: 5 }); m.esf('liso', '#a83226', .01, 0, -.014, 0, { seg: 5 });
    return o.fim({ tam: { x: .16, y: .33, z: .19 } });
  },
}, (n, { p, diz, som, anima }) => {
  const longo = n % 4 === 0, d = longo ? 3.8 : .9, volta = () => zera(p.corpo, p.pescoco, p.cabeca, p.bico, p.asaE, p.asaD);
  if (longo) som({ f: [620, 760, 700, 540, 380, 250, 170], d: 3.1, tipo: 'sawtooth', vol: .11, vib: 26, atraso: .3 });
  else { const h = 700 + (n % 4) * 90; som({ f: [h, h * 1.7, h * 1.2], d: .22, tipo: 'square', vol: .1 }); som({ f: [h * 1.1, h * .7], d: .2, tipo: 'square', vol: .06, atraso: .3 }); }
  const M = marcas([[longo ? 3.3 : .45, () => diz(uma(n, ['Isso me fez um bem danado.', 'Discreto. Bem na hora de fazer silêncio.', 'Mais uma e eu paro.', 'Esse último veio do fundo da alma.']))]]);
  anima(d, t => {
    M(t); const a = longo ? pulso(t, 0, .3, 2.9, 3.7) : pulso(t, 0, .07, .12, .4) - .35 * pulso(t, .3, .42, .5, .8), e = longo ? 1 + a * .75 : 1 - a * .35;
    p.corpo.scale.set(1 + a * .22, 1 - a * (longo ? .22 : .38), 1 + a * .22); p.pescoco.scale.y = e; p.cabeca.position.y = .11 * (e - 1);
    p.cabeca.rotation.set(longo ? -a * .7 : a * .2, 0, longo ? seno(t * 5) * .15 * a : 0); p.bico.rotation.x = Math.max(0, a) * .9;
    p.asaE.rotation.z = -a * (.9 + (longo ? seno(t * 18) * .3 : 0)); p.asaD.rotation.z = -p.asaE.rotation.z;
  }, volta);
});

/* ───────── 4. gelatina ───────── */
let matGel = null;
const gelatina = item({
  id: 'l2_gelatina', nome: 'Gelatina com sardinha', desc: 'Alguém teve essa ideia e ninguém impediu.', verbo: 'Cutucar',
  lugares: ['cozinha'], tam: { x: .23, y: .14, z: .23 }, peso: 'leve', fragil: true, corCaco: '#a5432f',
  modelo(P) {
    if (!matGel) { matGel = P.materiais.vidro.clone(); matGel.name = 'gelatina'; matGel.opacity = .62; matGel.userData = { esc: 1 }; }
    const o = obra(P, 'l2_gelatina');
    o.torno('liso', '#c4c1b0', [[.05, 0], [.055, .008], [.105, .018], [.112, .024], [.1, .024], [.001, .016]], 0, 0, 0, { seg: 12 });
    const j = o.parte('gel', 0, .02, 0);
    j.torno(matGel, '#a5432f', [[.078, 0], [.082, .02], [.068, .055], [.058, .06], [.052, .092], [.036, .108], [.001, .108]], 0, 0, 0, { seg: 9 });
    const s = j.parte('peixe', 0, .05, 0);
    s.loft('liso', '#8b979b', [{ y: -.045, rx: .003, rz: .006 }, { y: -.02, rx: .009, rz: .015 }, { y: .015, rx: .01, rz: .017 }, { y: .045, rx: .003, rz: .006 }], 0, 0, 0, { seg: 6, rz: PI / 2 });
    s.ext('liso', '#6f7c80', [[.04, 0], [.062, .017], [.056, 0], [.062, -.017]], .004); for (const q of [-1, 1]) { s.esf('liso', '#e0dcc6', .005, -.03, .004, q * .01, { seg: 5 }); s.cx('liso', '#111', .003, .003, .002, -.03, .0025, q * .015); }
    return o.fim({ tam: { x: .23, y: .14, z: .23 } });
  },
}, (n, { p, diz, som, anima }) => {
  const v = (n - 1) % 3, volta = () => { zera(p.gel); p.peixe.position.set(0, 0, 0); p.peixe.rotation.set(0, 0, 0); }, dir = n * 2.1;
  const plop = (a, h) => som({ f: [h, h * .55, h * .9], d: .16, tipo: 'sine', vol: .28, atraso: a }); plop(0, 210); plop(.16, 170); if (v === 2) { plop(2.4, 120); plop(2.62, 120); }
  const M = marcas([[v === 2 ? 3 : .9, () => diz(uma(n, ['Quem põe sardinha em gelatina? Quem?', 'Ela me encarou. A sardinha, não a gelatina.', 'Eu cutuquei uma vez só.']))]]);
  let a = 0, va = 7, y = 0, vy = -4;
  anima(v === 2 ? 5 : 3, (t, dt) => {
    M(t); dt = Math.min(dt, .03); if (v === 2 && t > 2.4 && t - dt <= 2.4) { va += 6; vy -= 4; }
    va += (-420 * a - 3.4 * va) * dt; a += va * dt; vy += (-560 * y - 4 * vy) * dt; y += vy * dt;
    p.gel.rotation.set(Math.cos(dir) * a * .9, a * .35, seno(dir) * a * .9); p.gel.scale.set(1 - y * .6, 1 + y, 1 - y * .6);
    p.peixe.rotation.y = entre(t, 0, 2.8) * PI * 2; p.peixe.rotation.z = a * 1.2;
  }, volta);
});

/* ───────── 5. torradeira ───────── */
const CARAS = [ // cada cara: olhos e boca em pixels de 32 x 32
  x => { x.fillRect(9, 10, 4, 5); x.fillRect(19, 10, 4, 5); x.fillRect(8, 20, 2, 3); x.fillRect(22, 20, 2, 3); x.fillRect(10, 23, 12, 2); },
  x => { x.fillRect(8, 12, 6, 2); x.fillRect(18, 12, 6, 2); x.fillRect(10, 22, 12, 2); },
  x => { x.fillRect(8, 9, 3, 2); x.fillRect(11, 11, 3, 2); x.fillRect(21, 9, 3, 2); x.fillRect(18, 11, 3, 2); x.fillRect(9, 14, 4, 3); x.fillRect(19, 14, 4, 3); x.fillRect(11, 21, 10, 2); x.fillRect(9, 23, 2, 2); x.fillRect(21, 23, 2, 2); },
  x => { x.fillRect(8, 12, 6, 2); x.fillRect(18, 9, 5, 6); x.fillRect(11, 21, 9, 2); x.fillRect(18, 23, 5, 4); },
];
const torradas = [];
function caraTorrada(P, i) {
  if (torradas[i]) return torradas[i]; const c = P.novoCanvas(32), x = c.getContext('2d'); x.fillStyle = '#b58a4e'; x.fillRect(0, 0, 32, 32);
  const r = P.aleat(i + 3); for (let k = 0; k < 130; k++) { x.fillStyle = r() < .5 ? '#a1773d' : '#c49a5d'; x.fillRect(r() * 32 | 0, r() * 32 | 0, 2, 2); }
  x.fillStyle = '#4a2c17'; CARAS[i](x); c._pix = true; return torradas[i] = c;
}
const torradeira = item({
  id: 'l2_torradeira', nome: 'Torradeira de uma fatia', desc: 'Uma vaga só. Personalidade para duas.', verbo: 'Baixar a alavanca',
  lugares: ['cozinha', 'sala'], tam: { x: .215, y: .17, z: .14 }, peso: 'medio',
  modelo(P) {
    const o = obra(P, 'l2_torradeira'), k = '#b9b4a2';
    for (const s of [-1, 1]) o.cx('liso', k, .17, .14, .045, 0, .015, s * .038, { ch: .012 });
    for (const s of [-1, 1]) { o.cx('liso', '#2b2724', .02, .15, .125, s * .088, .01, 0, { ch: .005 }); o.cx('liso', '#1c1917', .02, .012, .12, s * .06, 0, 0); }
    o.cx('liso', '#7a4334', .13, .012, .002, 0, .05, .0615); o.cx('liso', '#7a4334', .13, .006, .002, 0, .068, .0615);
    const a = o.parte('alavanca', .1, .12, 0, { eixo: 'y', de: 0, ate: -.075 }); a.cx('liso', '#4d2f24', .022, .014, .036, .004, -.007, 0);
    const b = o.parte('brasa', 0, .03, 0, null, { luz: '#ff7a2a' }); b.cx('luz', '#5c4030', .13, .1, .006, 0, 0, -.013); b.cx('luz', '#5c4030', .13, .1, .004, 0, 0, .0135);
    const f = o.parte('fatia', 0, .125, 0), forma = [[-.055, -.055], [.055, -.055], [.055, .025], [.062, .038], [.05, .052], [-.05, .052], [-.062, .038], [-.055, .025]];
    f.ext('liso', '#8a5a2c', forma, .016); f.img(caraTorrada(P, 0), .096, .096, 0, -.003, .0085);
    const g = o.fim({ tam: { x: .2, y: .19, z: .14 } }); g.userData.partes.fatia.position.y = -.01; return g;
  },
}, (n, { p, pecas, diz, toca, som, anima }) => {
  const i = n % CARAS.length, volta = () => { zera(p.alavanca, p.fatia); p.fatia.position.y = -.01; pecas.acende(p.brasa, 0); };
  toca('interruptor', { vol: .7 }); som({ f: [118, 122], d: 1.7, tipo: 'sawtooth', vol: .035, atraso: .1 });
  const M = marcas([[1.9, () => { pecas.pinta(p.fatia, caraTorrada(pecas, i)); som({ f: [260, 900, 500], d: .13, tipo: 'square', vol: .14 }); }], [2.55, () => toca('item.larga', { vol: .5 })],
    [2.9, () => diz(uma(n, ['Essa acordou emburrada.', 'Olha a cara dela. Ofendida.', 'Essa aí já desistiu de tudo.', 'Sorriu pra mim. Vou comer com culpa.']))]]);
  anima(5.2, t => {
    M(t); const desce = pulso(t, 0, .15, 1.88, 1.92); p.alavanca.position.y = -.075 * desce; pecas.acende(p.brasa, pulso(t, .1, 1, 1.9, 2.4));
    if (t < 1.9) p.fatia.position.y = -.01 - .06 * desce; else { const s = t - 1.9, h = cai(s, 3.2), k = pulso(t, 1.9, 2, 4.7, 5.1); p.fatia.position.y = -.01 + .07 * k + h; p.fatia.rotation.x = h > 0 ? macio(s / .65) * PI * 4 : 0; }
  }, volta);
});

/* ───────── 6. pote de sorvete ───────── */
const sorvete = item({
  id: 'l2_sorvete', nome: 'Pote de sorvete', desc: 'A esperança pesa quase um quilo.', verbo: 'Abrir',
  lugares: ['cozinha'], tam: { x: .24, y: .13, z: .17 }, peso: 'medio',
  modelo(P) {
    const o = obra(P, 'l2_sorvete');
    o.cx('liso', '#b9b7a6', .2, .1, .135, 0, 0, 0, { ch: 0, topo: [1.1, 1.12] }); o.cx('liso', '#7d3f45', .21, .03, .1435, 0, .034, 0, { ch: 0, topo: [1.025, 1.035] });
    o.txt('SORVETE', .03, '#d9d3bd', 0, .05, .0752, { rx: .08 }); o.cx('liso', '#1d1410', .205, .004, .14, 0, .0985, 0, { ch: 0 });
    const f = o.parte('feijao', 0, .095, 0), r = P.aleat(9); f.loft('liso', '#43241a', [{ y: 0, rx: .1, rz: .066 }, { y: .007, rx: .08, rz: .05 }], 0, 0, 0, { seg: 8, q: .6 });
    for (let i = 0; i < 15; i++) f.esf('liso', i % 3 ? '#5b3022' : '#6d3d2b', .012, r.entre(-.075, .075), .008, r.entre(-.045, .045), { seg: 5, s: [1.3, .75, .85], ry: r() * 3 });
    const u = o.parte('fujao', .03, .105, .02); u.esf('liso', '#7b4632', .013, 0, 0, 0, { seg: 6, s: [1.35, .8, .9] });
    const t = o.parte('tampa', 0, .103, -.078, { eixo: 'rx', de: 0, ate: -1.9 }); t.cx('liso', '#7d3f45', .232, .014, .164, 0, -.003, .078); t.cx('liso', '#96565b', .19, .004, .12, 0, .0105, .078, { ch: 0 });
    return o.fim({ tam: { x: .24, y: .13, z: .17 } });
  },
}, (n, { p, diz, toca, som, anima }) => {
  const v = (n - 1) % 4, volta = () => { zera(p.tampa, p.fujao, p.feijao); p.feijao.visible = p.fujao.visible = true; };
  som({ ruido: true, f: [500, 1800], d: .16, vol: .2, q: 1 });
  const M = marcas([[.9, () => { if (v === 1) som({ f: [300, 640], d: .12, tipo: 'sine', vol: .25 }); }], [1.1, () => diz(['Feijão. É sempre feijão.', 'Volta pro pote, você.', 'Vazio? Cadê o feijão?', 'O feijão voltou. Não pergunta.'][v])], [3.3, () => toca('item.larga', { vol: .5 })]]);
  anima(3.5, t => {
    M(t); p.feijao.visible = p.fujao.visible = v !== 2; p.tampa.rotation.x = -1.9 * pulso(t, .05, .4, 2.9, 3.3) - (t < .8 ? seno(t * 30) * .05 * pulso(t, .3, .4, .5, .8) : 0);
    if (v === 1 && t > .9) { const s = t - .9, h = cai(s, 2.6) || cai(s - .53, 1.1); p.fujao.position.set(-seno(lim(s / .75) * PI) * .02, h, 0); p.fujao.rotation.set(s < .75 ? s * 15 : 0, 0, s < .75 ? s * 9 : 0); }
    if (v === 3) { const k = pulso(t, .7, 1.4, 1.8, 2.6); p.feijao.scale.y = 1 + k * 1.6; p.fujao.position.y = k * .024; }
  }, volta);
});

/* ───────── 7. molho de pimenta ───────── */
const pimenta = item({
  id: 'l2_pimenta', nome: 'Molho sem rótulo decente', desc: 'No lugar da marca, alguém desenhou uma careta.', verbo: 'Provar',
  lugares: ['cozinha', 'oficina'], tam: { x: .07, y: .21, z: .07 }, peso: 'leve', fragil: true, corCaco: '#8e2419',
  modelo(P) {
    const o = obra(P, 'l2_pimenta'), c = o.parte('garrafa', 0, 0, 0);
    c.torno('liso', '#8e2419', [[.001, 0], [.027, 0], [.03, .01], [.03, .105], [.012, .14], [.011, .165]], 0, 0, 0, { seg: 9 });
    c.cx('liso', '#c8ba92', .044, .055, .004, 0, .032, .0285, { ch: 0 });
    for (const s of [-1, 1]) { c.cx('liso', '#1b1512', .012, .003, .002, s * .01, .071, .0312, { ch: 0, rz: s * .5 }); c.cx('liso', '#1b1512', .012, .003, .002, s * .01, .071, .0314, { ch: 0, rz: -s * .5 }); }
    c.ext('liso', '#1b1512', [[-.013, .006], [.013, .006], [.008, -.007], [-.008, -.007]], .002, 0, .05, .0312); c.cx('liso', '#a83226', .008, .014, .002, .002, .036, .0325, { ch: 0 });
    const t = c.parte('tampa', 0, .163, 0); t.cil('liso', '#3c5a34', .013, .026, 0, 0, 0, { seg: 8, r1: .009 }); t.cil('liso', '#2f4629', .004, .014, 0, .025, 0, { seg: 5, rz: .3 });
    vapor(o, 0, .2, 0, '#c96a58'); const g = o.fim({ tam: { x: .07, y: .21, z: .07 } }); semVapor(g.userData.partes); return g;
  },
}, (n, { ctx, g, p, diz, toca, som, anima }) => {
  const volta = () => { zera(p.garrafa, p.tampa); semVapor(p); };
  som({ ruido: true, f: [900, 400], d: .15, vol: .15, q: 2, atraso: .35 });
  const M = marcas([[1.5, () => { som({ f: [500, 1500, 2100, 1900], d: 1.5, tipo: 'sine', vol: .13, vib: 40 }); som({ ruido: true, f: [2500, 4200], d: 1.6, vol: .14, q: 1 }); if (distancia(ctx, g) < 4) ctx.motor.medo?.distorce?.(.35, 2200); }],
    [2.1, () => toca('tosse', { vol: .7 })], [2.6, () => diz(uma(n, ['Isso não é tempero, é castigo.', 'Não sinto a língua. Nem as pernas.', 'Achei que na terceira acostumava.']))]]);
  anima(3.8, t => {
    M(t); const v = pulso(t, .05, .35, .8, 1.1); p.garrafa.position.y = v * .11; p.garrafa.rotation.z = v * 1.9; p.tampa.position.y = pulso(t, 0, .15, 1.2, 1.4) * .05;
    const a = pulso(t, 1.5, 1.6, 2.6, 3.1); p.garrafa.rotation.x = seno(t * 60) * .05 * a; p.tampa.position.y += Math.abs(seno(t * 26)) * .02 * a;
    if (t > 1.5) solta(p, t - 1.5, 2, { alto: .55, abre: .14 }); }, volta);
});

/* ───────── 8. moedor ───────── */
const moedor = item({
  id: 'l2_moedor', nome: 'Moedor de manivela', desc: 'Limpo, seco e vazio. Pode olhar lá dentro.', verbo: 'Girar a manivela',
  lugares: ['cozinha', 'porao'], tam: { x: .2, y: .29, z: .24 }, peso: 'pesado', somBate: 'metal.bate',
  modelo(P) {
    const o = obra(P, 'l2_moedor'), k = '#8a8d88', leve = P.sangue === 'reduzido';
    o.cx('metal', k, .09, .016, .1, 0, 0, 0, { ch: .004 }); o.cx('metal', k, .034, .12, .045, 0, .014, 0, { topo: [.9, .8] });
    o.cil('metal', k, .042, .11, 0, .155, .01, { eixo: 'z', seg: 10 }); o.cil('metal', '#a3a69f', .05, .022, 0, .155, .072, { eixo: 'z', seg: 10 }); o.cil('liso', '#2c2624', .039, .003, 0, .155, .0845, { eixo: 'z', seg: 10 });
    o.torno('metal', k, [[.022, .185], [.026, .215], [.062, .28], [.064, .287], [.056, .28], [.018, .21]], 0, 0, .005, { seg: 9 });
    const m = o.parte('manivela', 0, .155, -.05); m.cil('metal', '#a3a69f', .009, .03, 0, 0, -.012, { eixo: 'z', seg: 6 }); m.haste('metal', k, [0, 0, -.025], [.085, 0, -.03], .007, { quad: 1 }); m.cil('liso', '#59351f', .011, .045, .083, 0, -.052, { eixo: 'z', seg: 7 });
    const c = o.parte('fios', 0, .155, .082), r = P.aleat(4), pt = [[0, 0], [.02, .008], [-.019, .01], [.011, -.02], [-.012, -.019], [.001, .025]];
    for (const [x, y] of pt) { const d = r.entre(.8, 1.15); c.tubo(leve ? 'liso' : 'carne', leve ? '#b9a27e' : r() < .4 ? '#9c5a50' : '#873a33', [[x, y, 0], [x * 1.1, y, .024 * d], [x * 1.3, y - .03, .044 * d], [x * 1.5, y - .085 * d, .05 * d]], .0068, { seg: 7, st: 5 }); }
    const g = o.fim({ tam: { x: .2, y: .29, z: .24 } }); g.userData.partes.fios.visible = false; return g;
  },
}, (n, { p, diz, som, anima }) => {
  const volta = () => { zera(p.manivela, p.fios); p.fios.visible = false; }, rang = (a, h) => som({ f: [h, h * 1.25, h * .9], d: .45, tipo: 'sawtooth', vol: .035, atraso: a });
  for (let i = 0; i < 4; i++) rang(i * .6, 210 + i * 14); som({ ruido: true, f: [240, 420, 260], d: 1.7, vol: .24, q: 4, atraso: .7 }); som({ ruido: true, f: [300, 1500], d: .45, vol: .28, q: 3, atraso: 3.75 });
  const M = marcas([[2.7, () => diz(uma(n, ['Estava vazio. Eu olhei antes.', 'Está morno. Por que está morno?', 'Chega. Hoje eu janto alface.']))]]);
  anima(4.6, t => { // sai sozinho, espera, e volta para dentro de uma vez
    M(t); p.manivela.rotation.z = -entre(t, 0, 2.4) * PI * 6 + entre(t, 3.7, 4.2) * PI * 6;
    const k = pulso(t, .7, 2.4, 3.75, 4.15); p.fios.visible = k > .01; p.fios.scale.set(1, Math.max(.02, k * k), Math.max(.02, lim(k * 1.6))); p.fios.rotation.z = seno(t * 3) * .04 * k;
  }, volta);
});

/* ───────── 9. pinguim ───────── */
const pinguim = item({
  id: 'l2_pinguim', nome: 'Pinguim de geladeira', desc: 'Louça lascada. Os olhos seguem intactos.', verbo: 'Virar de costas',
  lugares: ['cozinha', 'corredor'], tam: { x: .13, y: .25, z: .12 }, peso: 'medio', fragil: true, corCaco: '#22262a',
  modelo(P) {
    const o = obra(P, 'l2_pinguim'), k = '#22262a', b = '#cfcab8', c = o.parte('corpo', 0, 0, 0);
    c.loft('liso', k, [{ y: .008, rx: .042, rz: .038 }, { y: .055, rx: .053, rz: .047 }, { y: .12, rx: .045, rz: .041 }, { y: .165, rx: .029, rz: .028 }], 0, 0, 0, { seg: 9 });
    c.loft('liso', b, [{ y: .014, rx: .028, rz: .02 }, { y: .058, rx: .039, rz: .027 }, { y: .12, rx: .032, rz: .022 }, { y: .155, rx: .014, rz: .012 }], 0, 0, .024, { seg: 8 });
    for (const s of [-1, 1]) { c.cx('liso', '#c0782b', .04, .012, .05, s * .023, 0, .022, { ch: .004 }); c.ext('liso', k, [[0, 0], [s * .02, -.03], [s * .024, -.075], [s * .008, -.06]], .018, s * .04, .14, 0); }
    c.ext('liso', '#8f2f28', [[-.022, .011], [0, .003], [.022, .011], [.022, -.011], [0, -.003], [-.022, -.011]], .01, 0, .158, .034);
    const h = c.parte('cabeca', 0, .165, 0); h.esf('liso', k, .038, 0, .034, 0, { seg: 9 });
    for (const s of [-1, 1]) { h.esf('liso', b, .017, s * .015, .036, .024, { seg: 7, s: [1, 1.15, .7] }); h.cil('liso', '#0a0908', .0065, .003, s * .014, .037, .0365, { eixo: 'z', seg: 6 }); }
    h.cil('liso', '#c0782b', .011, .03, 0, .021, .046, { eixo: 'z', r1: .002, seg: 6 });
    return o.fim({ tam: { x: .13, y: .25, z: .12 } });
  },
}, (n, { p, diz, som, anima }) => {
  const v = (n - 1) % 3, raspa = (a, d, h = 700) => som({ ruido: true, f: [h, h * 1.3], d, vol: .16, q: 5, atraso: a }), volta = () => zera(p.corpo, p.cabeca);
  raspa(0, .35);
  if (v === 0) { // some a prova: já está de frente de novo
    const M = marcas([[3.6, () => som({ f: [1500, 1300], d: .05, tipo: 'sine', vol: .2 })], [4.3, () => diz('Eu virei. Tenho certeza de que virei.')]]);
    anima(4.8, t => { M(t); p.corpo.rotation.y = t < 3.6 ? PI * entre(t, 0, .4) : 0; }, volta);
  } else if (v === 1) { // só a cabeça volta
    raspa(2.6, 2.1, 420); const M = marcas([[5.2, () => diz('Não, não, não. Pescoço não faz isso.')]]);
    anima(8, t => { M(t); p.corpo.rotation.y = PI * pulso(t, 0, .4, 6.8, 7.5); p.cabeca.rotation.y = PI * pulso(t, 2.6, 4.7, 6.8, 7.5); }, volta);
  } else { // agora obedece, e balança de rir
    const M = marcas([[2.6, () => diz('Agora ficou. Não sei se eu preferia.')], [4.2, () => { for (let i = 0; i < 4; i++) som({ f: [340 - i * 20, 300 - i * 20], d: .07, tipo: 'sine', vol: .16, atraso: i * .16 }); }]]);
    anima(6.4, t => { M(t); p.corpo.rotation.y = PI * pulso(t, 0, .4, 5.6, 6.2); const a = pulso(t, 4.1, 4.3, 4.8, 5.2); p.corpo.rotation.z = seno(t * 38) * .07 * a; p.corpo.position.y = Math.abs(seno(t * 38)) * .004 * a; }, volta);
  }
});

/* ───────── 10. panela de pressão ───────── */
const pressao = item({
  id: 'l2_pressao', nome: 'Panela de pressão', desc: 'Todo mundo na cozinha dá um passo para trás.', verbo: 'Mexer no pino',
  lugares: ['cozinha'], tam: { x: .4, y: .23, z: .23 }, peso: 'pesado', somBate: 'metal.bate',
  modelo(P) {
    const o = obra(P, 'l2_pressao'), k = '#9b9e98', c = o.parte('corpo', 0, 0, 0);
    c.torno('metal', k, [[.001, 0], [.1, 0], [.108, .01], [.108, .13], [.113, .135]], 0, 0, 0, { seg: 12 }); c.torno('metal', '#4d4f4b', [[.105, .134], [.1, .02], [.001, .015]], 0, 0, 0, { seg: 10 });
    c.cx('liso', '#1f1c1a', .12, .024, .032, .165, .105, 0, { ch: .006 }); c.cx('liso', '#1f1c1a', .035, .02, .05, -.122, .105, 0, { ch: .005 });
    const t = c.parte('tampa', 0, .135, 0); t.torno('metal', '#aeb1aa', [[.114, 0], [.114, .012], [.09, .026], [.03, .036], [.001, .037]], 0, 0, 0, { seg: 12 }); t.cx('liso', '#1f1c1a', .11, .02, .03, .165, .004, 0, { ch: .005 }); t.cx('liso', '#8f2f24', .02, .012, .02, .06, .026, 0);
    const q = t.parte('pino', 0, .035, 0); q.cil('metal', '#6e706b', .006, .014, 0, 0, 0, { seg: 6 }); q.cil('liso', '#2a2725', .015, .024, 0, .013, 0, { seg: 7, r1: .012 }); q.cx('liso', '#2a2725', .04, .007, .009, 0, .02, 0, { ch: 0 });
    vapor(o, 0, .22, 0); const g = o.fim({ tam: { x: .4, y: .23, z: .23 } }); semVapor(g.userData.partes); return g;
  },
}, (n, { p, diz, toca, som, treme, anima }) => {
  const forte = n % 2 === 0, B = 2.7, volta = () => { zera(p.corpo, p.tampa, p.pino); semVapor(p); };
  som({ ruido: true, f: [1800, 2600, 5200], d: B, vol: .13, q: 1.4 });
  const M = marcas([[B, () => { if (forte) { toca('metal.bate', { vol: .9, tom: -3 }); som({ ruido: true, f: [900, 200], d: .5, vol: .5, q: .8 }); treme(.3, 450); } else som({ f: [420, 150], d: .22, tipo: 'sine', vol: .18 }); }],
    ...(forte ? [[B + .74, () => { toca('metal.bate', { vol: .6, tom: 2 }); }]] : []), [B + (forte ? 1.5 : .7), () => diz(uma(n, ['Pif. Tanto suor pra um pif.', 'Eu falei pra não mexer no pino!', 'Dessa vez, só um suspiro.', 'Alguém viu onde foi parar a minha dignidade?']))]]);
  anima(forte ? 5 : 4, t => {
    M(t); const a = t < B ? (t / B) ** 2 : 0; p.pino.rotation.y = t < B ? t * t * 5 : 0; p.pino.position.y = Math.abs(seno(t * 40)) * .01 * a;
    p.corpo.position.set(seno(t * 71) * .004 * a, Math.abs(seno(t * 47)) * .008 * a, 0); p.corpo.rotation.z = seno(t * 53) * .035 * a;
    if (t < B) return p.tampa.rotation.set(0, 0, 0); const s = t - B; solta(p, s, 1.7, { alto: forte ? .7 : .16, abre: forte ? .2 : .03 });
    if (!forte) return; const h = cai(s, 3.6); p.tampa.position.y = h; p.tampa.rotation.set(0, h ? s * 13 : (1 - entre(s, 1.6, 2.2)) * 9.55, h ? seno(s * 9) * .5 : seno(s * 34) * .16 * Math.exp(-(s - .735) * 4));
  }, volta);
});

/* ───────── 11. casal de saleiros ───────── */
const casal = item({
  id: 'l2_casal', nome: 'Casal de saleiros', desc: 'Ele é o sal, ela é a pimenta. Ou o contrário, depende da briga.', verbo: 'Fazer as pazes',
  lugares: ['cozinha', 'sala'], tam: { x: .19, y: .13, z: .07 }, peso: 'leve', fragil: true,
  modelo(P) {
    const o = obra(P, 'l2_casal');
    for (const [nome, x, cor, pele, gordo] of [['sal', -.06, '#cbc7b4', '#c9a68a', 1.15], ['pim', .06, '#5a4038', '#a97f63', .85]]) {
      const c = o.parte(nome, x, 0, 0), R = .026 * gordo;
      c.torno('liso', cor, [[.001, 0], [R, 0], [R * 1.1, .02], [R * .75, .058], [R * .45, .066]], 0, 0, 0, { seg: 8 }); for (let i = 0; i < 2; i++) c.cx('liso', nome === 'sal' ? '#7a2f28' : '#d0c39a', .006, .006, .004, 0, .022 + i * .016, R * (1.04 - i * .14), { ch: 0 });
      const h = c.parte(nome + 'Cabeca', 0, .064, 0); h.esf('liso', pele, .021, 0, .016, 0, { seg: 8 });
      for (const s of [-1, 1]) { h.cx('liso', '#14110e', .004, .006, .003, s * .008, .016, .0195, { ch: 0 }); h.esf('liso', '#b5665a', .005, s * .014, .01, .014, { seg: 5 }); }
      if (nome === 'sal') { h.cil('liso', '#d8d4c2', .017, .012, 0, .03, 0, { seg: 7 }); h.esf('liso', '#d8d4c2', .021, 0, .046, 0, { seg: 7, s: [1, .6, 1] }); h.cx('liso', '#3a2a20', .018, .004, .004, 0, .008, .021, { ch: 0 }); }
      else { h.esf('liso', '#3a2a20', .023, 0, .021, -.005, { seg: 7 }); h.esf('liso', '#3a2a20', .012, 0, .045, -.006, { seg: 6 }); h.cx('liso', '#9b2f2b', .009, .004, .003, 0, .007, .0205, { ch: 0 }); }
    }
    o.parte('coracao', 0, .13, .01).txt('♥', .05, '#b23a3a'); const g = o.fim({ tam: { x: .19, y: .13, z: .07 } }); g.userData.partes.coracao.visible = false; return g;
  },
}, (n, { p, diz, toca, som, anima }) => {
  const v = (n - 1) % 3, volta = () => { zera(p.sal, p.pim, p.salCabeca, p.pimCabeca, p.coracao); p.coracao.visible = false; };
  som({ ruido: true, f: [800, 1000], d: .8, vol: .08, q: 5 });
  const M = marcas([[1.05, () => { if (v !== 1) som({ f: [900, 1500], d: .07, tipo: 'sine', vol: .22 }); else som({ f: [420, 260], d: .3, tipo: 'triangle', vol: .16 }); }], [1.95, () => { if (v === 2) toca('vidro.toca', { vol: .6 }); }],
    [2, () => diz(['Pronto. Gente que se acerta.', 'Ih. Virou a cara. Problema de vocês.', 'Calma, gente. Tem visita.'][v])]]);
  anima(4.4, t => {
    M(t); const j = pulso(t, .1, 1, 3.5, 4.2), pulo = Math.abs(seno(t * 16)) * .006 * (entre(t, 0, .1) - entre(t, .9, 1)), q = v === 1 ? .55 : 1;
    p.sal.position.set(.03 * j * (v === 1 ? 1.2 : 1), pulo, 0); p.pim.position.set(-.032 * j * q, pulo, 0); p.sal.rotation.y = .8 * j; p.pim.rotation.y = v === 1 ? -.8 * j + 3.1 * pulso(t, 1, 1.3, 3.5, 4.2) : -.8 * j;
    const b = v === 1 ? 0 : pulso(t, .95, 1.1, 1.5, 1.8); p.salCabeca.rotation.z = -.25 * b + (v === 1 ? pulso(t, 1.5, 1.9, 3.2, 3.6) * .35 : 0); p.pimCabeca.rotation.z = .25 * b;
    const c = v === 1 ? 0 : lim((t - 1.05) / 1.3); p.coracao.visible = c > 0 && c < 1; p.coracao.position.y = c * .12; p.coracao.position.x = seno(c * 9) * .012; const e = Math.max(.01, seno(c * PI)); p.coracao.scale.set(e, e, e);
    if (v === 2) { const d = pulso(t, 1.6, 2, 3.2, 3.7); p.sal.rotation.z = 1.35 * d; p.sal.position.y += .022 * d; p.sal.position.x -= .015 * d; p.pim.rotation.z = -1.35 * d; p.pim.position.y += .02 * d; p.pim.position.x += .015 * d; }
  }, volta);
});

/* ───────── 12. luva térmica ───────── */
const FALAS = ['Já segurei travessa mais interessante que vocês.', 'Tira a mão daí. Ah, não. É aí mesmo que ela fica.', 'Se der medo, grita. Não ajuda, mas distrai.', 'Eu não julgo. Mentira, julgo sim.', 'Vocês sempre andam em fila, ou é só quando estão perdidos?'];
const luva = item({
  id: 'l2_luva', nome: 'Luva térmica bocuda', desc: 'Um dia foi um jacaré simpático. Hoje é só um jacaré.', verbo: 'Fazer falar',
  lugares: ['cozinha', 'oficina'], tam: { x: .14, y: .16, z: .27 }, peso: 'leve',
  modelo(P) {
    const o = obra(P, 'l2_luva'), k = '#5f7a4a', b = o.parte('corpo', 0, 0, 0);
    b.loft('tecido', k, [{ y: 0, rx: .055, rz: .042 }, { y: .05, rx: .05, rz: .04 }, { y: .1, rx: .053, rz: .036 }], 0, .055, -.125, { seg: 8, rx: PI / 2 }); b.loft('tecido', '#b6a981', [{ y: 0, rx: .06, rz: .047 }, { y: .022, rx: .06, rz: .047 }], 0, .055, -.132, { seg: 8, rx: PI / 2 });
    const forma = (c, y, z) => c.loft('tecido', k, [{ y: 0, rx: .053, rz: .019 }, { y: .07, rx: .053, rz: .018 }, { y: .125, rx: .044, rz: .015 }, { y: .145, rx: .025, rz: .009 }], 0, y, z, { seg: 8, rx: PI / 2 });
    const m = b.parte('baixo', 0, .044, -.03); forma(m, -.006, 0); m.cx('tecido', '#8c3a34', .07, .004, .11, 0, .012, .06, { ch: 0 });
    const c = b.parte('cima', 0, .064, -.03); forma(c, .014, 0); c.cx('tecido', '#8c3a34', .074, .004, .115, 0, -.007, .06, { ch: 0 });
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) c.cil('liso', '#d8d2ba', .001, .013, s * (.04 - i * .003), -.018, .03 + i * .028, { r1: .007, seg: 4 }); c.esf('liso', '#ddd8c4', .023, s * .026, .046, .018, { seg: 8 }); }
    for (const s of [-1, 1]) { const q = c.parte('pupilas[]', s * .026, .046, .034); q.cil('liso', '#0e0d0b', .009, .005, 0, 0, .006, { eixo: 'z', seg: 7 }); }
    return o.fim({ tam: { x: .14, y: .16, z: .27 } });
  },
}, (n, { p, diz, som, anima }) => {
  const f = uma(n, FALAS), sil = Math.min(16, Math.round(f.length / 3)), d = sil * .15, volta = () => zera(p.corpo, p.cima, p.baixo, ...p.pupilas);
  for (let i = 0; i < sil; i++) { const h = 150 + ((i * 7 + n * 3) % 5) * 16; som({ f: [h, h * 1.15, h * .85], d: .11, tipo: 'sawtooth', vol: .06, atraso: .25 + i * .15 }); }
  diz(f, 'LUVA', Math.max(3200, d * 1000 + 1600));
  let a = 0, va = 0;
  anima(d + 1.2, (t, dt) => {
    const on = pulso(t, .15, .25, d + .2, d + .35), boca = Math.abs(seno((t - .25) / .15 * PI)) * on; dt = Math.min(dt, .03);
    p.cima.rotation.x = -.5 * boca; p.baixo.rotation.x = .16 * boca; p.corpo.rotation.set(-.12 * on, seno(t * 2.6) * .22 * on, seno(t * 4.1) * .08 * on); p.corpo.position.y = .012 * boca;
    va += (-130 * a - 3 * va + (boca - .4) * on * 260) * dt; a = lim(a + va * dt, -1.6, 1.6); // pupilas soltas chacoalham
    p.pupilas.forEach((q, i) => q.position.set(seno(a * 2 + i * 2) * .008 * on, a * .006, 0));
  }, volta);
});

export const itens = [acucareiro, batedeira, frango, gelatina, torradeira, sorvete, pimenta, moedor, pinguim, pressao, casal, luva];
export default itens;
