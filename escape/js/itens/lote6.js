// lote6.js: 12 itens de sótão, baú e canto esquecido. Todos são brincadeira: nenhum traz pista.
//
// Como funciona: cria() devolve o modelo com userData.l6 (estado passageiro, só de imagem).
// usa() dispara o efeito; quadro() anima. Tudo que depende de "quem olha" é decidido em cada
// computador, de propósito: dois amigos lado a lado podem ver coisas diferentes no mesmo objeto.
// A única ligação com base.js está em LIGAÇÃO, logo abaixo.
import * as THREE from 'three';

const PI = Math.PI, lim = (v, a, b) => Math.min(b, Math.max(a, v)), macio = k => k * k * (3 - 2 * k);
const vai = (v, alvo, k, dt) => v + (alvo - v) * (1 - Math.exp(-k * dt));
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();

// ─── LIGAÇÃO com base.js ─────────────────────────────────────────────────────────────────
const corpoDe = i => i?.isObject3D ? i : [i?.obj, i?.grupo, i?.malha, i?.modelo, i?.objeto].find(o => o?.isObject3D) || null;
const estadoDe = i => corpoDe(i)?.userData.l6 || null;
const donoDe = i => i?.dono ?? i?.quem ?? null;

// ─── ajudas ──────────────────────────────────────────────────────────────────────────────
const sou = (ctx, quem) => quem == null || quem === ctx.rede?.eu;
const nome = (ctx, id) => String(ctx.rede?.jogadores?.().find(j => j.id === id)?.nome || 'Alguém').slice(0, 24);
const pensa = (ctx, t, ms) => ctx.ui?.legenda?.(null, `"${t}"`, ms);
const conta = (ctx, t, ms) => ctx.ui?.legenda?.(null, t, ms);
const som = (ctx, g, n, vol = 1, tom = 0, atraso = 0) => ctx.audio?.toca?.(n, { pos: g.getWorldPosition(new THREE.Vector3()), vol, tom, atraso });
const treme = (ctx, f, ms) => ctx.motor?.medo?.treme?.(f, ms);
/** ângulo entre o centro da tela deste jogador e o objeto, e a distância; null se não há câmera */
function mira(ctx, g) {
  const c = ctx?.motor?.camera; if (!c || !g) return null;
  g.getWorldPosition(A); c.getWorldPosition(B); A.sub(B); const d = A.length(); if (d < 1e-3) return { d, ang: 0 };
  c.getWorldDirection(C); return { d, ang: Math.acos(lim(A.dot(C) / d, -1, 1)) };
}
const novo = (o, dados = {}) => { const g = o.fim(); g.userData.l6 = { t: 0, n: 0, fila: [], partes: g.userData.partes, ...dados }; return g; };
/** agenda sem setTimeout: anda junto com o quadro e morre com o item */
const depois = (s, seg, fn) => s.fila.push({ em: s.t + seg, fn });
function anda(s, dt) {
  s.t += dt; if (!s.fila.length) return;
  const f = s.fila; s.fila = []; for (const e of f) { if (s.t >= e.em) e.fn(); else s.fila.push(e); }
}
/** monta o item com um usa e um quadro que recebem (ctx, corpo, estado) já resolvidos */
function item(def, efeito, anima) {
  let ultimo = null, corpo = null; // ctx e modelo atuais, para quando quadro(dt) vier sem eles
  return {
    ...def,
    cria(p, T) { corpo = def.cria(p, T); corpo.userData.tam = { ...def.tam }; return corpo; },
    usa(ctx, it, info = {}) { ultimo = ctx; const g = estadoDe(it) ? corpoDe(it) : corpo, s = g?.userData.l6; if (!s) return; const n = [info.n, info.vez].find(Number.isInteger) ?? s.n; s.n = n + 1; efeito({ ctx, g, s, it, quem: info.quem ?? null, eu: info.eu ?? sou(ctx, info.quem), n }); },
    quadro(dt, it, ctx) { const g = estadoDe(it) ? corpoDe(it) : corpo, s = g?.userData.l6; if (!s) return; if (ctx) ultimo = ctx; const d = Math.min(dt, .1); anda(s, d); anima({ ctx: ultimo, g, s, dt: d, dono: donoDe(it) }); },
  };
}

// ─── 1. boneco de ventríloquo: quem segura nunca vê a boca mexer ─────────────────────────
const boneco = item({
  id: 'l6_ventriloquo', nome: 'Boneco de ventríloquo', desc: 'O sapato foi engraxado faz pouco tempo.',
  lugares: ['sotao', 'porao', 'estudio'], tam: { x: .25, y: .39, z: .25 }, peso: 'medio', verbo: 'Puxar a cordinha',
  cria(p) {
    const o = new p.Obra('ventriloquo', { semente: 61, ao: false }), pau = '#c2a07c', terno = '#3f3038';
    for (const s of [-1, 1]) { o.haste('tecido', '#2a262c', [s * .035, .04, .02], [s * .05, .035, .13], .021); o.esf('liso', '#17120f', .026, s * .052, .026, .15, { s: [.8, .8, 1.3] }); }
    o.loft('tecido', terno, [{ y: .01, rx: .07, rz: .052 }, { y: .1, rx: .06, rz: .045 }, { y: .185, rx: .082, rz: .046 }, { y: .215, rx: .03, rz: .026 }], 0, 0, 0, { seg: 10 });
    o.cx('tecido', '#b7ac92', .036, .1, .01, 0, .1, .043, { ch: 0, rx: -.06 });
    for (const s of [-1, 1]) o.ext('tecido', '#7c2622', [[0, 0], [s * .03, .014], [s * .03, -.014]], .01, 0, .198, .053);
    for (const s of [-1, 1]) { const b = o.parte(s < 0 ? 'bracoE' : 'bracoD', s * .08, .19, 0); b.haste('tecido', terno, [0, 0, 0], [s * .025, -.1, .025], .019); b.esf('liso', pau, .018, s * .027, -.118, .03, { s: [.8, 1.2, .7] }); }
    const h = o.parte('cabeca', 0, .215, 0);
    h.cil('liso', pau, .02, .03, 0, 0, 0);
    h.loft('liso', pau, [{ y: .022, rx: .026, rz: .03, z: -.004 }, { y: .05, rx: .044, rz: .046 }, { y: .1, rx: .056, rz: .054 }, { y: .14, rx: .05, rz: .05 }, { y: .168, rx: .02, rz: .022 }], 0, 0, 0, { seg: 12 });
    h.loft('liso', '#241812', [{ y: .118, rx: .059, rz: .05, z: -.012 }, { y: .155, rx: .053, rz: .05, z: -.006 }, { y: .178, rx: .02, rz: .025, z: -.004 }], 0, 0, 0, { seg: 10 });
    h.esf('liso', '#a8745c', .011, 0, .092, .056, { s: [1, .9, 1.3] });
    h.cx('liso', '#140b09', .042, .024, .006, 0, .045, .042, { ch: 0 });
    for (const s of [-1, 1]) { h.esf('liso', '#d8cdb2', .0125, s * .021, .108, .046, { s: [1, 1, .6] }); h.cx('liso', '#241812', .026, .005, .008, s * .022, .126, .052, { ch: 0, rz: s * .22 }); h.esf('liso', '#a34f43', .012, s * .036, .078, .04, { s: [1, .7, .4] }); h.cx('liso', '#1d1310', .003, .044, .004, s * .022, .026, .045, { ch: 0 }); }
    const olhos = h.parte('olhos', 0, .108, .0525); for (const s of [-1, 1]) olhos.esf('liso', '#120d0b', .0062, s * .021, 0, 0, { s: [1, 1, .5] });
    const boca = h.parte('boca', 0, .052, .012); boca.cx('liso', '#b8906b', .04, .026, .04, 0, -.03, .016, { ch: .004 }); boca.cx('liso', '#8c2f28', .034, .005, .006, 0, -.007, .036, { ch: 0 });
    return novo(o, { boca: 0, fala: 0, proxima: 2 });
  },
}, ({ ctx, g, s, eu, n }) => {
  som(ctx, g, 'madeira.range', .5, 9); s.puxa = 1;
  if (eu) return pensa(ctx, ['Puxei e não acontece nada, acho que arrebentou por dentro.', 'Ué, tá quebrado mesmo.', 'Que foi? Por que vocês tão me olhando assim?'][n % 3]);
  s.fala = 1.7; conta(ctx, ['O boneco abriu a boca, e quem está segurando nem percebeu.', 'O boneco está mexendo a boca de novo, sem som nenhum.', 'O boneco ficou mastigando o ar.'][n % 3]);
}, ({ ctx, g, s, dt, dono }) => {
  const P = s.partes, m = mira(ctx, g), meu = dono != null && dono === ctx?.rede?.eu; let alvo = 0;
  if (s.fala > 0) { s.fala -= dt; alvo = .5 + .5 * Math.sin(s.t * 13); }
  else if (m && !meu) { // de longe do centro da tela ele fala; encarado, para. Com alguém segurando, fala na cara dura.
    const vejo = m.d < 4 && m.ang < 1 && (dono != null || m.ang > .32); s.proxima -= vejo ? dt : 0;
    if (s.proxima < 0) { s.fala = .9 + (s.t * 7 % 1); s.proxima = 5 + s.t * 3 % 6; }
  }
  if (meu) { alvo = 0; s.fala = 0; }
  s.boca = vai(s.boca, alvo, 22, dt); P.boca.rotation.x = s.boca * .55; P.boca.position.y = -s.boca * .009;
  s.puxa = vai(s.puxa || 0, 0, 3, dt); P.cabeca.rotation.z = s.puxa * Math.sin(s.t * 20) * .12; P.bracoD.rotation.x = -s.puxa * .8;
  P.olhos.position.x = vai(P.olhos.position.x, meu ? .004 : 0, 4, dt);
});

// ─── 2. olho de vidro: na tela de cada um, olha para quem está jogando ───────────────────
const olho = item({
  id: 'l6_olho_vidro', nome: 'Olho de vidro', desc: 'Vem num estojo com lugar para dois.',
  lugares: ['sotao', 'escritorio', 'corredor'], tam: { x: .1, y: .1, z: .09 }, peso: 'leve', verbo: 'Encarar',
  cria(p) {
    const o = new p.Obra('olhoVidro', { semente: 62, ao: false }), c = '#3a2620';
    o.cx('couro', c, .096, .03, .076, 0, 0, 0); o.cx('couro', '#5b1f27', .084, .004, .064, 0, .0285, 0, { ch: 0 });
    o.cx('couro', c, .096, .076, .01, 0, .028, -.038, { rx: -.22 }); o.cx('couro', '#5b1f27', .082, .06, .004, 0, .037, -.0335, { ch: 0, rx: -.22 });
    o.cx('latao', '#8d7440', .016, .012, .004, 0, .014, .039, { ch: 0 });
    const g = o.parte('globo', 0, .048, .002); g.esf('liso', '#d9d2c0', .026, 0, 0, 0, { seg: 12 });
    g.cil('liso', '#4d6a5b', .0135, .003, 0, 0, .0235, { eixo: 'z' }); g.cil('liso', '#0b0a09', .0062, .003, 0, 0, .025, { eixo: 'z' }); g.cx('liso', '#f0ead8', .004, .004, .002, -.005, .004, .0262, { ch: 0 });
    for (let i = 0; i < 4; i++) { const a = .5 + i * 1.6; g.haste('liso', '#8d3a30', [Math.cos(a) * .016, Math.sin(a) * .016, .0205], [Math.cos(a + .2) * .023, Math.sin(a + .2) * .023, .0125], .0007, { seg: 4 }); }
    const l = o.parte('palpebra', 0, .048, .002); l.esf('couro', '#6d4335', .0285, 0, 0, 0, { seg: 12, corte: .5 });
    return novo(o, { fecha: 0, duelo: 0 });
  },
}, ({ ctx, g, s, eu, quem }) => {
  if (s.duelo > 0) return;
  if (!eu) { conta(ctx, `${nome(ctx, quem)} está encarando o olho, mas daqui parece que ele olha é para você.`); return; }
  s.duelo = 6; pensa(ctx, 'Tá, vamos ver quem pisca primeiro.');
}, ({ ctx, g, s, dt }) => {
  const cam = ctx?.motor?.camera, P = s.partes;
  if (cam) {
    cam.getWorldPosition(B); P.globo.parent.worldToLocal(B);
    const y = lim(Math.atan2(B.x, B.z), -.75, .75), x = lim(-Math.atan2(B.y, Math.hypot(B.x, B.z)), -.8, .5);
    P.globo.rotation.set(vai(P.globo.rotation.x, x, 9, dt), vai(P.globo.rotation.y, y, 9, dt), 0);
  }
  if (s.duelo > 0) {
    s.duelo -= dt; const m = mira(ctx, g);
    if (s.duelo < 4.8 && m && m.ang > .4) { s.duelo = 0; pensa(ctx, 'Ah, não. Perdi pra um olho de vidro.'); }
    else if (s.duelo <= 0) { s.duelo = 0; s.pisca = .7; som(ctx, g, 'vidro.toca', .4, -8); depois(s, .8, () => pensa(ctx, 'Puta merda, ele piscou!')); }
  }
  s.pisca = Math.max(0, (s.pisca || 0) - dt); s.fecha = vai(s.fecha, s.pisca > .12 ? 1 : 0, 18, dt); P.palpebra.rotation.x = -1.15 + s.fecha * 2.1;
});

// ─── 3. caixa que respira: prende o ar quando alguém escuta ──────────────────────────────
const caixa = item({
  id: 'l6_caixa_folego', nome: 'Caixa amarrada', desc: 'O couro está morno, como banco de ônibus que alguém acabou de largar.',
  lugares: ['sotao', 'porao'], tam: { x: .34, y: .24, z: .26 }, peso: 'medio', verbo: 'Encostar o ouvido',
  cria(p) {
    const o = new p.Obra('caixaFolego', { semente: 63, ao: false }), c = '#5a3c30';
    o.cx('madeira', '#33241b', .32, .018, .24, 0, 0, 0);
    const b = o.parte('corpo', 0, .018, 0);
    b.loft('couro', c, [{ y: 0, rx: .15, rz: .11 }, { y: .05, rx: .158, rz: .118 }, { y: .13, rx: .156, rz: .116 }, { y: .16, rx: .148, rz: .108 }], 0, 0, 0, { seg: 16, q: .35 });
    for (let i = 0; i < 9; i++) b.haste('madeira', '#c0ab86', [-.115 + i * .029, .148, .118], [-.105 + i * .029, .172, .112], .0018, { seg: 4 });
    const t = b.parte('tampa', 0, .158, 0); t.loft('couro', '#64443a', [{ y: 0, rx: .152, rz: .112 }, { y: .03, rx: .14, rz: .1 }, { y: .045, rx: .09, rz: .06 }], 0, 0, 0, { seg: 16, q: .4 });
    for (const x of [-.085, .085]) { o.cx('couro', '#251712', .024, .205, .004, x, .01, .124, { ch: 0 }); o.cx('couro', '#251712', .024, .205, .004, x, .01, -.124, { ch: 0 }); o.cx('couro', '#251712', .024, .004, .248, x, .213, 0, { ch: 0 }); o.anel('metal', '#8c8577', .017, .003, x, .13, .128, { seg: 8, st: 4 }); }
    return novo(o, { ar: 0, fase: 0, presa: 0 });
  },
}, ({ ctx, g, s, eu }) => {
  if (s.presa > 0) return; s.presa = 7; som(ctx, g, 'madeira.range', .35, -9);
  if (eu) { pensa(ctx, 'Tava mexendo até agora, eu juro.'); depois(s, 3.4, () => pensa(ctx, 'Não vou abrir isso nem fodendo.')); }
  else conta(ctx, 'A caixa parou de se mexer.');
  depois(s, 7, () => { s.solta = 1; som(ctx, g, 'madeira.range', .8, -14); conta(ctx, 'A caixa soltou o ar todo de uma vez.'); });
}, ({ ctx, g, s, dt }) => {
  const b = s.partes.corpo, m = mira(ctx, g), perto = m ? lim(1.6 - m.d, 0, 1) : 0; s.presa = Math.max(0, s.presa - dt);
  s.solta = vai(s.solta || 0, 0, 1.1, dt); s.fase += dt * (1.5 + perto * 1.7);
  const alvo = s.presa > 0 ? .85 + Math.sin(s.t * 31) * .03 * (1 - s.presa / 7) : s.solta > .1 ? -s.solta * .8 : Math.sin(s.fase) * .5;
  s.ar = vai(s.ar, alvo, 7, dt); b.scale.set(1 + s.ar * .03, 1 + s.ar * .055, 1 + s.ar * .04); s.partes.tampa.rotation.z = s.presa > 0 ? 0 : Math.sin(s.fase * .5) * .012;
});

// ─── 4. caixa de dois furos: uma mão de cada lado ────────────────────────────────────────
const furos = item({
  id: 'l6_caixa_furos', nome: 'Caixa de dois furos', desc: 'A borda dos furos está lisa de tanto uso.',
  lugares: ['porao', 'oficina', 'sotao'], tam: { x: .24, y: .25, z: .39 }, peso: 'medio', fixo: true, verbo: 'Enfiar a mão', // fixo: fica no lugar, e duas pessoas usam ao mesmo tempo
  cria(p) {
    const o = new p.Obra('caixaFuros', { semente: 64, ao: false }), c = '#6b513a';
    o.quadroM?.makeRotationY(-PI / 2); // um furo olha para a frente, o outro para trás
    o.cx('madeira', c, .34, .23, .22, 0, .01, 0); o.cx('madeira', '#2f2118', .36, .016, .24, 0, 0, 0); o.cx('madeira', '#2f2118', .36, .016, .24, 0, .234, 0);
    for (const s of [-1, 1]) {
      o.cil('liso', '#070505', .058, .004, s * .1715, .125, 0, { eixo: 'x' }); o.anel('madeira', '#6e5238', .062, .009, s * .173, .125, 0, { ry: PI / 2, seg: 12, st: 5 });
      for (const z of [-.09, .09]) o.cx('liso', '#6f675a', .006, .012, .012, s * .173, .04, z, { ch: 0 });
    }
    o.face('sangueSeco+', '#6a1a10', .11, .1, .1755, .07, .01, { ry: PI / 2, uv: [.502, .002, .748, .248] });
    for (const s of [-1, 1]) { const d = o.parte(s < 0 ? 'dedosE' : 'dedosD', s * .12, .125, 0); for (let i = 0; i < 4; i++) { const z = -.03 + i * .02, L = [.05, .062, .066, .052][i]; d.haste('liso', '#a99c8c', [0, .004, z], [s * L * .6, .012, z * 1.15], .0085, { seg: 6 }); d.haste('liso', '#a99c8c', [s * L * .6, .012, z * 1.15], [s * L, -.008, z * 1.2], .0075, { seg: 6 }); d.cx('liso', '#4b3a30', .012, .004, .009, s * L, -.003, z * 1.2, { ch: 0 }); } }
    const g = novo(o, { sai: 0, lado: 1, mao: null }); g.userData.partes.dedosE.visible = g.userData.partes.dedosD.visible = false; return g;
  },
}, ({ ctx, g, s, eu, quem }) => {
  const outra = s.mao && s.t - s.mao.em < 8 && s.mao.quem !== quem ? s.mao : null; s.mao = { quem, em: s.t, eu };
  if (outra) { // duas pessoas de verdade: só os dois envolvidos sabem o que a mão sentiu
    som(ctx, g, 'pancada', .3, 6); s.mao = null; s.sai = 0;
    if (eu || outra.eu) { treme(ctx, .25, 400); conta(ctx, `Você esbarrou na mão de ${nome(ctx, eu ? outra.quem : quem)} lá no meio.`); depois(s, 2.6, () => pensa(ctx, 'Peraí, e essa outra aqui embaixo, é de quem?')); }
    return;
  }
  som(ctx, g, 'arranha', .3, -5); { const c = ctx.motor?.camera; if (c) { c.getWorldPosition(B); g.worldToLocal(B); s.lado = B.z >= 0 ? 1 : -1; } } // saem do furo virado para quem está vendo
  const mao = s.mao;
  if (!eu) { depois(s, 1.2, () => { if (s.mao === mao) { s.sai = 2.6; conta(ctx, `Saíram dedos do outro furo. ${nome(ctx, quem)} não alcançaria até ali.`); } }); return; }
  pensa(ctx, 'Meu braço já entrou até o cotovelo e eu não achei o fundo.');
  depois(s, 2.4, () => { if (s.mao === mao) { treme(ctx, .3, 450); conta(ctx, 'Alguém aí dentro está apalpando os seus dedos, um por um.'); } });
}, ({ s, dt }) => {
  s.sai = Math.max(0, s.sai - dt); s.fora = vai(s.fora || 0, s.sai > .5 ? 1 : 0, 6, dt);
  for (const l of [-1, 1]) { const d = s.partes[l < 0 ? 'dedosE' : 'dedosD']; d.visible = l === s.lado && s.fora > .03; d.position.x = l * s.fora * .055; d.rotation.z = Math.sin(s.t * 5) * .1 * s.fora; }
});

// ─── 5. mariposas espetadas: batem asa só na tela de quem chega perto ────────────────────
const mariposas = item({
  id: 'l6_mariposas', nome: 'Quadro de mariposas', desc: 'Cada uma presa com alfinete no meio das costas.',
  lugares: ['sotao', 'estudio', 'corredor'], tam: { x: .3, y: .24, z: .06 }, peso: 'leve', verbo: 'Tirar o pó',
  cria(p) {
    const o = new p.Obra('mariposas', { semente: 65, ao: false }), m = '#3a2719';
    o.cx('papel', '#b3a788', .27, .21, .008, 0, .015, -.012, { ch: 0 });
    for (const s of [-1, 1]) { o.cx('madeira', m, .018, .24, .036, s * .141, 0, 0); o.cx('madeira', m, .264, .018, .036, 0, s < 0 ? 0 : .222, 0); }
    // [x, y, tamanho, cor, inclinação]: tortas de propósito, para não formar fileira
    for (const [x, y, k, c, r] of [[-.072, .155, 1, '#6d5a45', .1], [.058, .168, .72, '#4a3d38', -.22], [.07, .078, 1.12, '#80694a', .06], [-.06, .062, .8, '#54453c', -.12]]) o.em(x, y, -.006, { rz: r, s: k }, () => {
      const b = o.parte('bichos[]', 0, 0, 0);
      b.esf('tecido', '#2f241d', .0075, 0, .002, .005, { s: [.8, 2.5, .8], seg: 7 }); b.haste('papel', '#c9c4b4', [0, .004, 0], [0, .004, .021], .0008, { seg: 4 }); b.esf('papel', '#8a2a24', .0024, 0, .004, .022, { seg: 5 });
      for (const s of [-1, 1]) {
        b.haste('tecido', '#2f241d', [s * .002, .018, .006], [s * .013, .031, .009], .0007, { seg: 4 });
        const a = b.parte('asas[]', s * .003, .002, .005); a.g.userData.lado = s;
        a.ext('tecido', c, [[0, .012], [s * .046, .034], [s * .05, .014], [s * .022, -.004], [s * .034, -.026], [s * .012, -.03], [0, -.01]], .0016);
        a.cil('papel', '#d1bf8c', .0068, .0022, s * .031, .013, .0006, { eixo: 'z', seg: 8 }); a.cil('papel', '#120d0b', .0036, .003, s * .031, .013, .0008, { eixo: 'z', seg: 7 });
      }
    });
    return novo(o, { sopro: 0, perto: 0 });
  },
}, ({ ctx, g, s, eu, quem, n }) => {
  s.sopro = 3.2; som(ctx, g, 'papel', .5, 5); depois(s, .7, () => som(ctx, g, 'papel', .35, 9));
  if (eu) depois(s, 1.5, () => pensa(ctx, ['Já parei de soprar e elas continuam.', 'Tão tentando sair. Com o alfinete e tudo.', 'Eu juro que era só pra tirar o pó.'][n % 3]));
  else conta(ctx, `${nome(ctx, quem)} tirou o pó do quadro e acordou uma delas.`);
}, ({ ctx, g, s, dt }) => {
  const m = mira(ctx, g); s.sopro = Math.max(0, s.sopro - dt); s.perto = vai(s.perto, m && m.d < 1.3 ? 1 : 0, 1.2, dt);
  s.partes.asas.forEach((a, i) => { // cada bicho tem o próprio ritmo; de vez em quando um deles treme sozinho
    const b = i >> 1, tique = Math.sin(s.t * (.7 + b * .19) + b * 2.1) > .82 ? s.perto : 0, f = s.sopro > 0 ? Math.min(1, s.sopro) : tique * .5;
    a.rotation.y = -a.userData.lado * (.12 + f * (.55 + .5 * Math.sin(s.t * (17 + b * 3) + b)));
  });
  s.partes.bichos.forEach((b, i) => { b.rotation.z = s.sopro > 0 ? Math.sin(s.t * 15 + i * 2) * .1 * Math.min(1, s.sopro) : 0; });
});

// ─── 6. orelha de cera: o cochicho chega em outra pessoa ─────────────────────────────────
const orelha = item({
  id: 'l6_orelha', nome: 'Orelha de cera', desc: 'Molde de aula, bem maior que o normal. Tem cera na cera.',
  lugares: ['porao', 'escritorio', 'sotao'], tam: { x: .13, y: .23, z: .11 }, peso: 'leve', verbo: 'Cochichar',
  cria(p) {
    const o = new p.Obra('orelhaCera', { semente: 66, ao: false }), c = '#c39a7f', e = '#9c6b58';
    o.cx('madeira', '#33231a', .12, .022, .09, 0, 0, 0); o.cil('metal', '#80745a', .006, .04, 0, .02, -.012);
    const a = o.parte('orelha', 0, .055, 0);
    a.loft('liso', c, [{ y: 0, rx: .016, rz: .011, x: -.012 }, { y: .03, rx: .028, rz: .012, x: -.008 }, { y: .08, rx: .044, rz: .013 }, { y: .125, rx: .046, rz: .013, x: .003 }, { y: .158, rx: .026, rz: .01, x: .002 }], 0, 0, -.012, { seg: 12 });
    a.tubo('liso', c, [[-.03, .07, .004], [-.036, .115, .008], [-.018, .152, .009], [.018, .158, .009], [.044, .128, .009], [.044, .085, .008], [.024, .045, .006], [.004, .016, .004]], .009, { seg: 20, st: 6 });
    a.tubo('liso', c, [[-.006, .13, .005], [.02, .118, .008], [.024, .086, .008], [.008, .056, .007], [-.016, .05, .006]], .0068, { seg: 12, st: 5 });
    a.esf('liso', c, .012, -.029, .07, .006, { s: [.8, 1.3, .9] }); a.cil('liso', '#24110d', .0115, .004, -.007, .078, .0015, { eixo: 'z', seg: 9 }); a.esf('liso', '#b38a35', .005, -.002, .072, .004, { s: [1.3, .8, .6] });
    a.esf('liso', c, .016, -.012, .008, -.002, { s: [1, 1, .7] });
    for (let i = 0; i < 5; i++) a.haste('liso', '#2a1b15', [-.012 + i * .003, .078 + (i % 2) * .005, .002], [-.02 + i * .008, .07 + (i % 3) * .008, .02], .0006, { seg: 4 });
    o.haste('liso', e, [.045, .022, .03], [.03, .022, .036], .003, { seg: 5 });
    return novo(o, { ouve: 0, coca: 4 });
  },
}, ({ ctx, g, s, eu, quem, n }) => {
  s.ouve = 2.6; som(ctx, g, 'papel', .25, 10);
  const v = (ctx.rede?.jogadores?.() || []).filter(j => j.vivo !== false && j.id !== quem).map(j => j.id).sort(), alvo = v.length ? v[(n * 2 + 1) % v.length] : null;
  if (eu) pensa(ctx, alvo ? 'Falei baixinho. Ninguém ouviu, né?' : 'Falei baixinho e ela chegou mais perto pra ouvir.');
  if (alvo && sou(ctx, alvo)) depois(s, 1.6, () => conta(ctx, [`${nome(ctx, quem)} falou mal de você para a orelha, e ela veio contar.`, `A orelha mandou avisar que ${nome(ctx, quem)} acha que você atrasa todo mundo.`, `Pelo que a orelha contou, ${nome(ctx, quem)} te deixaria para trás sem pensar duas vezes.`][n % 3], 5200));
}, ({ s, dt }) => {
  const a = s.partes.orelha; s.ouve = Math.max(0, s.ouve - dt); s.coca -= dt; if (s.coca < -.5) s.coca = 5 + s.t * 5 % 7;
  s.vira = vai(s.vira || 0, s.ouve > 0 ? 1 : 0, 6, dt); const t = s.coca < 0 ? Math.sin(s.t * 40) * .05 : 0;
  a.rotation.set(s.vira * .22, s.vira * .25, t + Math.sin(s.t * 18) * .05 * s.vira * (s.ouve > 1.8 ? 1 : 0)); const k = 1 + s.vira * .07; a.scale.set(k, k, k);
});

// ─── 7. boneco de pano: a alfinetada chega em outra pessoa ───────────────────────────────
const pano = item({
  id: 'l6_boneco_pano', nome: 'Boneco de estopa', desc: 'Costurado às pressas. Já veio com alfinete.',
  lugares: ['sotao', 'quarto', 'porao'], tam: { x: .18, y: .25, z: .13 }, peso: 'leve', verbo: 'Espetar',
  cria(p) {
    const o = new p.Obra('bonecoPano', { semente: 67, ao: false }), c = '#93805a';
    const b = o.parte('corpo', 0, -.011, 0);
    b.loft('tecido', c, [{ y: .06, rx: .036, rz: .024 }, { y: .1, rx: .045, rz: .032 }, { y: .145, rx: .032, rz: .024 }, { y: .158, rx: .018, rz: .016 }], 0, 0, 0, { seg: 10 });
    b.loft('tecido', c, [{ y: .152, rx: .02, rz: .018 }, { y: .175, rx: .042, rz: .034 }, { y: .21, rx: .044, rz: .034 }, { y: .238, rx: .02, rz: .016 }], 0, 0, 0, { seg: 10 });
    for (const s of [-1, 1]) { b.haste('tecido', c, [s * .022, .07, 0], [s * .036, .015, .008], .017, { r1: .014 }); b.haste('tecido', c, [s * .03, .14, 0], [s * .082, .115, .012], .014, { r1: .011 }); b.cil('liso', s < 0 ? '#23201d' : '#6b2420', .0095, .004, s * .018, .2, .034, { eixo: 'z', seg: 8 }); }
    for (let i = 0; i < 5; i++) b.haste('liso', '#2a1a14', [-.018 + i * .009, .176, .0345], [-.018 + i * .009, .186, .035], .0012, { seg: 4 });
    b.haste('liso', '#5c1c1a', [0, .072, .028], [.004, .142, .027], .0018, { seg: 4 });
    for (let i = 0; i < 5; i++) b.haste('tecido', '#3f2f22', [-.02 + i * .01, .232, 0], [-.03 + i * .015, .249, (i % 2) * .012 - .006], .0025, { seg: 4 });
    const alf = [[.02, .125, .03, .35], [-.024, .09, .03, -.3], [.03, .215, .026, .5]]; for (const [x, y, z, r] of alf) b.em(x, y, z, { ry: r, rx: -.2 }, q => { q.haste('metal', '#a7a59c', [0, 0, -.01], [0, 0, .035], .001, { seg: 4 }); q.esf('liso', '#7a2a24', .0045, 0, 0, .037, { seg: 6 }); });
    const a = o.parte('agulha', .004, .101, .034); a.haste('metal', '#c2c0b6', [0, 0, 0], [0, 0, .055], .0013, { seg: 4 }); a.esf('liso', '#c9b23a', .006, 0, 0, .057, { seg: 6 });
    return novo(o, { fura: 0 });
  },
}, ({ ctx, g, s, quem, n }) => {
  s.fura = 1; som(ctx, g, 'papel', .3, 8);
  // mesma ordem em todos os computadores: a vítima sai da lista ordenada, andando a cada espetada
  const v = (ctx.rede?.jogadores?.() || []).filter(j => j.vivo !== false && j.id !== quem).map(j => j.id).sort(), alvo = v.length ? v[n % v.length] : quem, sozinho = alvo === quem;
  depois(s, .45, () => {
    if (sou(ctx, alvo)) { treme(ctx, .55, 420); som(ctx, g, 'pancada', .35, 5); conta(ctx, sozinho ? 'A alfinetada doeu em você mesmo.' : `Uma pontada nas costas. ${nome(ctx, quem)} está com cara de quem não fez nada.`); }
    else conta(ctx, `${nome(ctx, alvo)} levou uma alfinetada.`);
  });
}, ({ s, dt }) => { s.fura = vai(s.fura, 0, 2.2, dt); s.partes.agulha.position.z = -.03 * Math.sin(PI * Math.min(1, s.fura)); s.partes.corpo.rotation.z = Math.sin(s.t * 34) * .09 * s.fura; });

// ─── 8. pata seca: cada pedido gasta um dedo ─────────────────────────────────────────────
const PEDIDOS = ['Você pediu para sair daqui. Um dedo se dobrou e ficou por isso mesmo.', 'Você pediu um café. O dedo que se dobrou era bem peludo.', 'Você pediu desculpas pelos outros pedidos, e ela cobrou esse também.', 'Você pediu dinheiro. Ela dobrou mais um e quase deu para ouvir a risada.'];
const pata = item({
  id: 'l6_pata', nome: 'Pata seca', desc: 'Dizem que atende pedido.',
  lugares: ['sotao', 'escritorio', 'jardim'], tam: { x: .12, y: .2, z: .1 }, peso: 'leve', verbo: 'Fazer um pedido',
  cria(p) {
    const o = new p.Obra('pataSeca', { semente: 68, ao: false }), c = '#7a604c';
    o.cil('madeira', '#4a3222', .05, .018, 0, 0, 0, { r1: .044 });
    o.loft('couro', c, [{ y: .015, rx: .022, rz: .02 }, { y: .07, rx: .018, rz: .016 }, { y: .1, rx: .032, rz: .017 }, { y: .13, rx: .036, rz: .017 }, { y: .14, rx: .028, rz: .013 }], 0, 0, 0, { seg: 10 });
    o.torno('tecido', '#6b2a2a', [[.026, .02], [.028, .034], [.021, .036]], 0, 0, 0, { seg: 10 });
    for (let i = 0; i < 4; i++) o.haste('couro', '#2b211b', [-.02 + i * .013, .05 + i % 2 * .02, .014], [-.024 + i * .015, .035 + i % 2 * .02, .026], .0016, { seg: 4 });
    const D = [[-.034, .095, .8, .032], [-.026, .134, .2, .036], [-.007, .14, .04, .043], [.012, .138, -.1, .038], [.029, .13, -.28, .03]];
    D.forEach(([x, y, r, L], i) => { const d = o.parte('dedos[]', x, y, .002, null, { rz: r }); d.haste('couro', c, [0, -.005, 0], [0, L * .55, .002], .009, { seg: 6 }); const e = d.parte('pontas[]', 0, L * .55, .002); e.haste('couro', c, [0, 0, 0], [0, L * .5, .003], .0078, { seg: 6 }); e.haste('couro', '#2a1f19', [0, L * .48, .003], [0, L * .72, .01], .004, { r1: .001, seg: 5 }); });
    return novo(o, { dobra: [0, 0, 0, 0, 0] });
  },
}, ({ ctx, g, s, eu, n }) => {
  som(ctx, g, 'madeira.range', .6, 12);
  if (n < 4) { if (eu) conta(ctx, PEDIDOS[n], 5200); return; }
  if (n === 4) return conta(ctx, eu ? 'Os pedidos acabaram. O dedo que sobrou em pé é o do meio.' : 'A pata respondeu com o dedo do meio.', 5200);
  if (eu) pensa(ctx, ['Continua me mandando à merda.', 'Pata filha da puta.'][n % 2]);
}, ({ s, dt }) => {
  [0, 4, 1, 3].forEach((i, k) => { s.dobra[i] = vai(s.dobra[i], s.n > k ? 1 : 0, 2.6, dt); s.partes.dedos[i].rotation.x = s.dobra[i] * 1.5; s.partes.pontas[i].rotation.x = s.dobra[i] * 1.55; });
  s.partes.dedos[2].rotation.x = s.n >= 5 ? Math.sin(s.t * 2) * .05 : 0;
});

// ─── 9. caixãozinho: tem gente ───────────────────────────────────────────────────────────
const RESPOSTAS = ['Tem gente!', 'Ô, já falei que tem gente, porra.', 'Se for cobrança, eu morri.', 'Trouxe cigarro, pelo menos?', 'Fecha essa merda que tá entrando vento.'];
const caixao = item({
  id: 'l6_caixaozinho', nome: 'Caixão de bolso', desc: 'Forrado de cetim. Tem coisa solta dentro.',
  lugares: ['sotao', 'corredor', 'jardim'], tam: { x: .16, y: .1, z: .3 }, peso: 'leve', verbo: 'Bater na tampa',
  cria(p) {
    const o = new p.Obra('caixaoBolso', { semente: 69, ao: false }), m = '#5e3b28', F = e => [[-.045, -.14], [.045, -.14], [.074, .06], [.045, .14], [-.045, .14], [-.074, .06]].map(([x, y]) => [x * e, y * (1 - (1 - e) * .5)]);
    o.quadroM?.makeRotationY(PI); // construído com a cabeça em +z; virado, o morador se senta de frente
    o.ext('madeira', m, F(1), .008, 0, .004, 0, { rx: PI / 2 }); o.ext('madeira', m, F(1), .058, 0, .037, 0, { rx: PI / 2, furos: [F(.86)] }); o.ext('tecido', '#5e1b26', F(.86), .012, 0, .014, 0, { rx: PI / 2 });
    const t = o.parte('tampa', -.07, .067, 0); t.ext('madeira', '#6d452e', F(1.04), .012, .07, .006, 0, { rx: PI / 2 }); t.ext('madeira', '#6d452e', F(.72), .008, .07, .015, 0, { rx: PI / 2 }); t.cx('liso', '#8a7a55', .008, .003, .07, .07, .019, .03, { ch: 0 }); t.cx('liso', '#8a7a55', .036, .003, .008, .07, .019, .045, { ch: 0 });
    // a largura maior fica do lado +z: é ali que está a cabeça
    const e = o.parte('morador', 0, .026, -.02), c = '#c4b78f';
    for (let i = 0; i < 4; i++) e.anel('liso', c, .02 - i * .002, .0026, 0, 0, .062 - i * .014, { seg: 8, st: 4, s: [1, .55, 1] }); e.haste('liso', c, [0, -.008, -.01], [0, -.004, .085], .0032, { seg: 5 });
    for (const s of [-1, 1]) e.haste('liso', c, [s * .012, 0, -.01], [s * .015, -.004, -.075], .0032, { seg: 5 });
    e.haste('liso', c, [-.024, .002, .064], [.024, .002, .064], .0028, { seg: 5 }); e.haste('liso', c, [-.024, .002, .064], [-.03, -.004, .0], .0028, { seg: 5 });
    const b = e.parte('braco', .022, .004, .062); b.haste('liso', c, [0, 0, 0], [.008, .002, -.035], .003, { seg: 5 }); b.haste('liso', c, [.008, .002, -.035], [-.004, .006, -.062], .0026, { seg: 5 }); for (let i = 0; i < 3; i++) b.haste('liso', c, [-.004, .006, -.062], [-.012 + i * .006, .008, -.078], .0015, { seg: 4 });
    const h = e.parte('cabeca', 0, .004, .088); h.esf('liso', c, .021, 0, .004, .02, { s: [.9, 1, 1.1], seg: 10 }); h.cx('liso', c, .02, .014, .012, 0, .008, .002, { ch: .003 }); for (const s of [-1, 1]) h.esf('liso', '#0d0a08', .0062, s * .0085, .021, .02, { s: [1, .6, 1.1] }); h.cx('liso', '#0d0a08', .013, .002, .003, 0, .0225, .003, { ch: 0 });
    return novo(o, { abre: 0, aberto: 0 });
  },
}, ({ ctx, g, s, n }) => {
  if (s.aberto > 0 || s.espera) return; s.espera = true; som(ctx, g, 'item.larga', .6, 7);
  depois(s, .9, () => { som(ctx, g, 'item.larga', .5, 2); });
  depois(s, 1.7, () => { s.espera = false; s.aberto = 3.6; som(ctx, g, 'madeira.range', .5, 7); ctx.ui?.legenda?.('DE DENTRO DO CAIXÃO', RESPOSTAS[n % RESPOSTAS.length], 3200); });
  depois(s, 5.4, () => som(ctx, g, 'livro.fecha', .6, 4));
}, ({ s, dt }) => {
  const P = s.partes; s.aberto = Math.max(0, s.aberto - dt); s.abre = vai(s.abre, s.aberto > 0 ? 1 : 0, s.aberto > 0 ? 7 : 11, dt);
  P.tampa.rotation.z = s.abre * 1.9; const k = macio(lim(s.abre * 1.6 - .6, 0, 1)); P.morador.rotation.x = -k * .95; P.morador.position.y = k * .02; P.cabeca.rotation.y = k * Math.sin(s.t * 3) * .35; P.braco.rotation.z = -k * (1.2 + Math.sin(s.t * 9) * .3);
});

// ─── 10. rato no triciclo ────────────────────────────────────────────────────────────────
const rato = item({
  id: 'l6_rato_triciclo', nome: 'Rato empalhado de triciclo', desc: 'Trabalho muito bem feito, infelizmente.',
  lugares: ['sotao', 'oficina', 'sala'], tam: { x: .12, y: .21, z: .26 }, peso: 'leve', verbo: 'Dar corda',
  cria(p) {
    const o = new p.Obra('ratoTriciclo', { semente: 70, ao: false }), b = o.parte('corpo', 0, 0, 0), pelo = '#8d7c6a', f = '#7c2f28', R = [[0, .042, .075], [-.05, .028, -.055], [.05, .028, -.055]];
    b.haste('metal', f, [0, .05, .075], [0, .058, -.05], .005); b.haste('metal', f, [0, .042, .075], [0, .125, .055], .005); b.haste('metal', '#8f8a80', [-.035, .125, .055], [.035, .125, .055], .004); b.haste('metal', f, [-.05, .028, -.055], [.05, .028, -.055], .004); b.cx('metal', '#2a2019', .036, .01, .042, 0, .066, -.035);
    for (const [x, y, z] of R) { const q = b.parte('rodas[]', x, y, z); q.anel('metal', '#211e1c', y - .005, .005, 0, 0, 0, { ry: PI / 2, seg: 12, st: 4 }); for (let i = 0; i < 3; i++) q.haste('metal', '#8f8a80', [0, -Math.cos(i * PI / 3) * y * .8, -Math.sin(i * PI / 3) * y * .8], [0, Math.cos(i * PI / 3) * y * .8, Math.sin(i * PI / 3) * y * .8], .0016, { seg: 4 }); }
    b.loft('cabelo', pelo, [{ y: .074, rx: .024, rz: .026, z: -.036 }, { y: .1, rx: .03, rz: .031, z: -.03 }, { y: .135, rx: .02, rz: .022, z: -.016 }, { y: .148, rx: .01, rz: .012, z: -.01 }], 0, 0, 0, { seg: 10 });
    for (const s of [-1, 1]) { b.haste('cabelo', pelo, [s * .016, .13, -.005], [s * .03, .128, .05], .006, { seg: 5 }); b.haste('cabelo', pelo, [s * .02, .085, -.02], [s * .016, .05, .055], .008, { seg: 5 }); }
    const r = b.parte('rabo', 0, .08, -.06); r.tubo('liso', '#a07a6c', [[0, 0, 0], [.01, -.01, -.03], [-.012, .008, -.055], [.004, .03, -.07]], .003, { seg: 8, st: 4 });
    const h = b.parte('cabeca', 0, .15, -.006); h.esf('cabelo', pelo, .023, 0, .008, .006, { s: [.95, .9, 1.1], seg: 10 }); h.cil('cabelo', pelo, .015, .03, 0, .003, .036, { eixo: 'z', r1: .006, seg: 8 }); h.esf('liso', '#a07a6c', .005, 0, .003, .052);
    for (const s of [-1, 1]) { h.cil('liso', '#a07a6c', .012, .003, s * .02, .025, -.002, { eixo: 'z', seg: 8 }); h.esf('liso', '#0e0b0a', .0045, s * .013, .014, .024); } h.esf('liso', '#d8cfae', .0035, .0045, -.006, .045, { s: [.6, 1.4, .5] });
    const c = h.parte('cartola', .002, .026, .002, null, { rz: -.14 }); c.cil('liso', '#1a1716', .02, .003, 0, 0, 0, { seg: 10 }); c.cil('liso', '#1a1716', .013, .026, 0, .002, 0, { seg: 10 }); c.cil('liso', '#7c2f28', .0135, .005, 0, .003, 0, { seg: 10 });
    return novo(o, { anda: 0 });
  },
}, ({ ctx, g, s, eu, n }) => {
  if (s.anda > 0) return; s.anda = 4; som(ctx, g, 'manivela', .4, 9); depois(s, 1.1, () => som(ctx, g, 'metal.range', .3, 14)); depois(s, 3.9, () => { som(ctx, g, 'rato', .8); if (eu) pensa(ctx, ['Eu queria muito não ter gostado disso.', 'Meu chefe anda igualzinho.', 'Ele tirou a cartola pra mim, vocês viram?'][n % 3]); });
}, ({ s, dt, dono }) => {
  const P = s.partes; s.anda = Math.max(0, s.anda - dt); const v = lim(Math.min(3 - s.anda, s.anda), 0, 1) * (s.anda > 0 ? 1 : 0), na = dono != null; s.giro = (s.giro || 0) + v * dt * 16; for (const r of P.rodas) r.rotation.x = s.giro;
  // no chão ou na prateleira ele dá uma voltinha curta em torno do próprio lugar e para onde saiu
  const k = lim((3 - s.anda) / 3, 0, 1), a = s.anda > 0 && s.anda < 3 ? macio(k) * PI * 2 : 0; if (na || !a) { P.corpo.position.set(0, 0, 0); P.corpo.rotation.y = 0; } else { P.corpo.position.set(.09 * (1 - Math.cos(a)), 0, .09 * Math.sin(a)); P.corpo.rotation.y = a; }
  P.corpo.rotation.z = v * .07; P.cabeca.rotation.y = Math.sin(s.t * 7) * .12 * v; P.rabo.rotation.y = Math.sin(s.t * 11) * .5 * v;
  const c = s.anda > 0 && s.anda < .8 ? Math.sin(s.anda / .8 * PI) : 0; P.cartola.position.y = c * .025; P.cartola.rotation.x = -c * .5;
});

// ─── 11. peruca: anda quando ninguém daquela tela está olhando ───────────────────────────
const peruca = item({
  id: 'l6_peruca', nome: 'Peruca ruiva', desc: 'Cabelo comprido, com cheiro de talco e laquê vencido.',
  lugares: ['sotao', 'quarto', 'estudio'], tam: { x: .4, y: .12, z: .42 }, peso: 'leve', verbo: 'Pentear',
  cria(p) {
    const o = new p.Obra('peruca', { semente: 71, ao: false }), b = o.parte('corpo', 0, 0, 0), c = '#8a4422', e = '#6b3018';
    b.loft('tecido', e, [{ y: .002, rx: .082, rz: .094 }, { y: .045, rx: .08, rz: .092 }, { y: .08, rx: .055, rz: .07 }, { y: .096, rx: .02, rz: .045 }], 0, 0, 0, { seg: 10 });
    for (let i = 0; i < 16; i++) { // mechas onduladas que saem do repartido e se espalham no chão
      const s = i % 2 ? 1 : -1, k = (i >> 1) / 7, z = .075 - k * .145, a = 1.05 - k * 2.3, L = .15 + (i * 5 % 4) * .012 + k * .02, x = s * Math.cos(a), d = Math.sin(a), v = i % 4 < 2 ? .016 : -.014;
      b.tubo('tecido', ['#a4522a', c, '#94481f'][i % 3], [[s * .003, .098, z * .8], [x * .062, .078, z * .7 + d * .05], [x * .1, .03, z * .55 + d * .09 + v], [x * (L - .03), .018, z * .4 + d * (L - .03) - v], [x * L, .0175, z * .3 + d * (L - .005) + v]], .0165 - k * .002, { seg: 7, st: 5 });
    }
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, z = -.06 + (i >> 1) * .055, q = b.parte('patas[]', s * .085, .02, z); q.haste('liso', '#1c130f', [0, 0, 0], [s * .032, .014, 0], .003, { seg: 4 }); q.haste('liso', '#1c130f', [s * .032, .014, 0], [s * .045, -.018, .004], .0025, { r1: .001, seg: 4 }); }
    const g = novo(o, { mexe: 0, sumida: 0, fuga: 0 }); for (const q of g.userData.partes.patas) q.visible = false; return g;
  },
}, ({ ctx, g, s, eu, quem, n }) => {
  s.mexe = 1.6; som(ctx, g, 'papel', .4, -6);
  if (eu) pensa(ctx, ['Tem um nó aqui que fica fugindo do pente.', 'Gente, ela tá ronronando.', 'Tá quente por baixo. Alguém segura isso aqui?'][n % 3]); else conta(ctx, `A peruca arrepiou na mão de ${nome(ctx, quem)}.`);
}, ({ ctx, g, s, dt, dono }) => {
  const P = s.partes, b = P.corpo; s.mexe = Math.max(0, s.mexe - dt); const m = mira(ctx, g), chao = dono == null && g.getWorldPosition(A).y < .06;
  if (!chao || !m) { b.position.x = b.position.z = 0; b.rotation.y = 0; s.foi = false; }
  else if (m.ang > 1.05 && m.d < 5) { // fora da tela deste jogador: chega um palmo mais perto dele, e só dele
    s.sumida += dt; if (s.sumida > 2 && Math.hypot(b.position.x, b.position.z) < .16) { ctx.motor.camera.getWorldPosition(B); b.parent.worldToLocal(B); B.y = 0; const L = B.length(); if (L > .8) { b.position.addScaledVector(B, dt * .07 / L); b.position.y = 0; s.foi = true; } }
  } else { if (m.ang < .4 && s.foi && !s.disse) { s.disse = true; pensa(ctx, 'Essa peruca não estava aí.'); } s.sumida = 0; }
  // logo depois de penteada, as patinhas aparecem por um instante
  const k = s.mexe > 0 ? 1 : 0; P.patas.forEach((q, i) => { q.visible = s.mexe > .5 && s.mexe < 1.2; q.rotation.z = Math.sin(s.t * 26 + i * 2) * .5; }); const i = k * Math.sin(s.t * 30) * .03; b.scale.set(1 + i, 1 - i * 1.4 + k * .06, 1 + i);
});

// ─── 12. estola de raposa: o fecho é a mandíbula ─────────────────────────────────────────
const raposa = item({
  id: 'l6_estola', nome: 'Estola de raposa', desc: 'Ainda está com a cabeça e as patas. Dizem que é chique.',
  lugares: ['sotao', 'quarto', 'corredor'], tam: { x: .54, y: .11, z: .22 }, peso: 'leve', verbo: 'Pôr no pescoço',
  cria(p) {
    const o = new p.Obra('estolaRaposa', { semente: 72, ao: false }), c = '#b0602c', e = '#3d241a', w = '#d8ccb2';
    o.em(0, .036, 0, { rz: PI / 2 }, q => q.loft('tecido', c, [{ y: -.13, rx: .02, rz: .032, z: .05 }, { y: -.07, rx: .03, rz: .05, z: .015 }, { y: .02, rx: .033, rz: .055, z: -.02 }, { y: .1, rx: .03, rz: .048, z: .005 }, { y: .15, rx: .022, rz: .032, z: .03 }], 0, 0, 0, { seg: 10 }));
    for (const [x, z] of [[-.085, .075], [.08, .07], [-.06, -.055], [.1, -.05]]) o.haste('tecido', e, [x, .026, z * .5], [x * 1.12, .01, z * 1.45], .011, { r1: .007, seg: 6 });
    const r = o.parte('rabo', -.145, .034, .03); r.em(0, 0, 0, { rz: PI / 2 }, q => q.loft('tecido', c, [{ y: 0, rx: .015, rz: .017 }, { y: .045, rx: .029, rz: .034, z: .012 }, { y: .1, rx: .028, rz: .032, z: .034, cor: c }, { y: .125, rx: .016, rz: .018, z: .044, cor: '#e0d5ba' }, { y: .14, rx: .002, rz: .002, z: .05, cor: '#e0d5ba' }], 0, 0, 0, { seg: 9 }));
    const h = o.parte('cabeca', .145, .036, .04, null, { ry: -.55 });
    h.esf('tecido', c, .042, .012, .01, 0, { s: [1, .85, 1.05], seg: 10 }); for (const s of [-1, 1]) h.haste('tecido', w, [.022, -.004, s * .031], [.062, -.004, s * .012], .013, { r1: .008, seg: 6 }); o.esf('tecido', w, .024, .1, .034, .058, { s: [1.5, .8, .8] }); h.cil('tecido', c, .012, .05, .068, .004, 0, { eixo: 'x', r1: .019, seg: 8 }); h.esf('liso', '#15100e', .0075, .096, .006, 0);
    for (const s of [-1, 1]) { h.cil('tecido', e, .0155, .042, -.004, .032, s * .024, { r1: .001, seg: 5, rx: s * .3 }); h.cil('tecido', c, .012, .03, .003, .032, s * .023, { r1: .001, seg: 5, rx: s * .3 }); h.esf('liso', '#d09a34', .0068, .045, .021, s * .021, { seg: 8 }); h.cx('liso', '#0b0908', .002, .009, .002, .0505, .0165, s * .0245, { ch: 0 }); h.haste('liso', '#ddd2b2', [.084, -.003, s * .007], [.085, -.014, s * .007], .0018, { r1: .0005, seg: 4 }); }
    const j = h.parte('mandibula', .035, -.01, 0); j.cx('tecido', e, .05, .008, .02, .025, -.008, 0, { ch: .003 }); j.cx('metal', '#8f8a7e', .012, .004, .014, .004, -.012, 0, { ch: 0 }); for (const s of [-1, 1]) j.haste('liso', '#ddd2b2', [.045, 0, s * .006], [.045, .008, s * .006], .0016, { r1: .0005, seg: 4 });
    return novo(o, { morde: 0, abana: 0 });
  },
}, ({ ctx, g, s, eu, quem, n }) => {
  const k = n % 3; s.abana = 2.4; som(ctx, g, 'papel', .3, -3);
  if (k < 2) { if (eu) pensa(ctx, k ? 'O rabo abanou. Deve ter arame, sei lá.' : 'Ficou bom em mim, vai.'); else conta(ctx, `${nome(ctx, quem)} ficou chique, só que a raposa não para de olhar para cá.`); return; }
  s.abana = 0; s.morde = 1.5; depois(s, .5, () => { som(ctx, g, 'metal.bate', .5, 9); if (eu) { treme(ctx, .4, 350); pensa(ctx, 'Ai, caralho! A boca dela é o fecho!'); } else conta(ctx, `A estola mordeu ${nome(ctx, quem)}. Era só o fecho.`); });
}, ({ s, dt }) => {
  const P = s.partes; s.abana = Math.max(0, s.abana - dt); s.morde = Math.max(0, s.morde - dt); P.rabo.rotation.y = Math.sin(s.t * 13) * .35 * Math.min(1, s.abana);
  const a = s.morde > 1 ? 1 : 0; s.boca = vai(s.boca || 0, a, a ? 14 : 45, dt); P.mandibula.rotation.z = -s.boca * .75; P.cabeca.rotation.z = s.boca * .3; P.cabeca.rotation.y = s.morde > 0 && s.morde < 1 ? Math.sin(s.t * 40) * .1 * s.morde : 0;
});

export const itens = [boneco, olho, caixa, furos, mariposas, orelha, pano, pata, caixao, rato, peruca, raposa];
export default itens;
