// lote1.js: 12 itens de quarto e banheiro. Todos são brincadeira: nenhum traz pista.
//
// Segue a API do topo de base.js e usa só as ajudas de lá (ctx.veste, ctx.tela, ctx.noCorpo, ctx.liga, ctx.particulas).
// - Cada item nasce de item(def, usa): usa recebe (f, n), com f = ferramentas já ligadas a este uso e n = usos anteriores, igual em todos.
// - f.cena(seg, fn(t), fim) é a animação. Usar de novo no meio encerra a anterior e volta ao repouso antes de começar.
// - Só mexe em partes de DENTRO do modelo. Posição e rotação do item são de base.js.
// - Nada de número, letra ou desenho que pareça marca: a balança só tem carinhas de propósito.

const PI = Math.PI, seno = Math.sin, cosseno = Math.cos;
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), macio = t => { t = lim(t); return t * t * (3 - 2 * t); };
const entre = (t, a, b) => macio((t - a) / (b - a)), pulso = (t, a, b, c, d) => entre(t, a, b) - entre(t, c, d); // sobe de a até b, desce de c até d
const vai = (v, alvo, k, dt) => v + (alvo - v) * (1 - Math.exp(-k * dt));
const zera = (...l) => { for (const o of l.flat()) { o.position.copy(o.userData.p0 ||= o.position.clone()); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); } };
const some = (...l) => { for (const o of l.flat()) o.visible = false; };
const uma = (n, l) => l[n % l.length];
const nomeDe = ctx => String(ctx.rede?.jogadores?.().find(j => j.id === ctx.quem)?.nome || 'Alguém').slice(0, 24);
const partes = it => it.modelo.userData.partes;

/** som curto próprio: passa pelas frequências de `f` em `d` segundos. ruido troca o tom por chiado filtrado; vib = [vezes por s, fundo em Hz] */
function som(ctx, it, { f = [300], d = .2, tipo = 'triangle', vol = .15, ruido = false, q = 2, vib = null, em = 0 }) {
  try {
    const a = ctx.audio, c = a?.ctx; if (!c || !a.liberado || !a.bus?.d3 || document.hidden || ctx.distancia() > 18) return;
    const t = c.currentTime + em, v = c.createGain(), nos = [v]; let fonte, par;
    if (ruido) {
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
      fonte = c.createBufferSource(); fonte.buffer = b; const fi = c.createBiquadFilter(); fi.type = 'bandpass'; fi.Q.value = q; par = fi.frequency; fonte.connect(fi); fi.connect(v); nos.push(fi);
    } else { fonte = c.createOscillator(); fonte.type = tipo; par = fonte.frequency; fonte.connect(v); }
    par.setValueAtTime(f[0], t); f.forEach((h, i) => { if (i) par.linearRampToValueAtTime(h, t + d * i / (f.length - 1)); });
    if (vib && !ruido) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = vib[0]; k.gain.value = vib[1]; l.connect(k); k.connect(par); l.start(t); l.stop(t + d); nos.push(k); }
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + Math.min(.015, d / 4)); v.gain.setValueAtTime(vol, t + d * .55); v.gain.linearRampToValueAtTime(0, t + d);
    const p = c.createPanner(), o = it.obj.getWorldPosition(new ctx.THREE.Vector3()); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 1.6; p.rolloffFactor = 1.25; p.maxDistance = 60; nos.push(p);
    if (p.positionX) { p.positionX.value = o.x; p.positionY.value = o.y; p.positionZ.value = o.z; } else p.setPosition(o.x, o.y, o.z);
    v.connect(p); p.connect(a.bus.d3); fonte.start(t); fonte.stop(t + d + .02); fonte.onended = () => nos.forEach(n => n.disconnect());
  } catch { /* som nunca derruba a brincadeira */ }
}

/** encerra a cena anterior e devolve ferramentas que só valem enquanto esta for a atual */
function item({ modelo, ...def }, usa) {
  return {
    peso: 'leve', ...def,
    cria(P, T) { const g = modelo(P, T); g.name = def.id; g.userData.tam = { ...def.tam }; g.userData.l1 = { v: 0, fim: null, t: 0 }; return g; },
    usa(ctx, it, { n = 0 } = {}) {
      const s = it.modelo.userData.l1, fim = s.fim; s.fim = null; fim?.(); const v = ++s.v, vale = fn => (...a) => { if (s.v === v) fn(...a); };
      usa({
        ctx, it, s, p: partes(it), nome: nomeDe(ctx), pecas: ctx.pecas,
        pensa: (t, ms) => ctx.legenda(t, { quem: null, ms, soEu: true }), outros: (t, ms) => { if (!ctx.eu) ctx.legenda(t, { quem: null, ms }); }, conta: (t, ms) => ctx.legenda(t, { quem: null, ms }),
        toca: (nome, o) => ctx.som(nome, o), som: o => som(ctx, it, o), em: (seg, fn) => ctx.espera(seg * 1000, vale(fn)),
        cena(seg, fn, fecha) { s.fim = fecha; ctx.anima(seg * 1000, vale(k => fn(k * seg)), vale(() => { s.fim = null; fecha?.(); })); },
      }, n);
    },
  };
}
const obra = (P, id, semente) => new P.Obra(id, { semente, ao: false });
const pinta = (P, w, h, fn) => { const c = P.novoCanvas(w, h); fn(c.getContext('2d'), w, h); c._pix = true; return c; };
/** soma um deslocamento à posição de nascença da parte */
const move = (o, x = 0, y = 0, z = 0) => { const p = o.userData.p0 ||= o.position.clone(); o.position.set(p.x + x, p.y + y, p.z + z); };
const BAQUE = { f: [135, 58], d: .09, tipo: 'sine', vol: .4 };

// ─── 1. dentadura no copo ────────────────────────────────────────────────────────────────
const dentadura = item({
  id: 'l1_dentadura', nome: 'Dentadura no copo', desc: 'A água está limpa. A dentadura, nem tanto.', verbo: 'Sacudir o copo',
  lugares: ['banheiro', 'quarto'], tam: { x: .084, y: .112, z: .084 }, fragil: true, corCaco: '#9fb3a8', somBate: 'vidro.toca', pausa: 900,
  modelo(P) {
    const o = obra(P, 'l1_dentadura', 11);
    o.torno('vidro', '#b9cdc4', [[.001, .003], [.031, .003], [.034, .02], [.0395, .112]], 0, 0, 0, { seg: 12 }); o.cil('liso', '#84968d', .032, .004, 0, 0, 0, { seg: 12 }); o.anel('liso', '#c1cfc6', .0395, .0014, 0, .1105, 0, { rx: PI / 2, st: 4, seg: 14 });
    o.parte('agua', 0, .006, 0).cil('vidro', '#7fa79a', .0325, .07, 0, 0, 0, { r1: .037, seg: 12 });
    const d = o.parte('boca', 0, .038, 0);
    for (const s of [1, -1]) { // arcada: gengiva em ferradura e dentes por fora, com um faltando
      const m = d.parte(s > 0 ? 'cima' : 'baixo', 0, 0, -.012); m.anel('liso', '#a8565a', .0185, .0052, 0, s * .0125, 0, { rx: PI / 2, arco: PI, seg: 9, st: 5 }); if (s > 0) m.cil('liso', '#97494f', .018, .003, 0, .0135, .004, { seg: 9 });
      for (let i = 0; i < 9; i++) { if (s < 0 && i === 6) continue; const w = PI * (i + .5) / 9; m.cx('liso', i % 4 === 1 ? '#c4b27c' : '#dcd3b4', .0062, .0105, .0045, -cosseno(w) * .021, s > 0 ? .0012 : -.0117, seno(w) * .021, { ry: w - PI / 2, ch: 0 }); }
    }
    return o.fim();
  },
}, ({ p, pensa, outros, som, toca, em, cena, ctx }, n) => {
  const k = n % 4, pula = k === 1, mordidas = [[.3, .46, .62, .78, .94, 1.1, 1.26, 1.42], [.95, 1.3], [], [.4, .55, .7, 1.5, 1.65, 1.8, 1.95]][k];
  toca('vidro.toca', { vol: .4 }); som({ ruido: true, f: [500, 900, 600], d: .3, vol: .1, q: 3 }); for (const t of mordidas) som({ f: [980, 620], d: .035, tipo: 'square', vol: .09, em: t });
  const respinga = q => ctx.particulas({ quantas: q, cor: ['#8fb0a6', '#b9cdc4'], vel: 1.2, abre: .6, dura: .6, tam: .006, pos: [0, .05, 0] });
  if (pula) { em(.55, () => respinga(9)); em(2, () => { som({ ruido: true, f: [900, 350], d: .22, vol: .18, q: 1.5 }); respinga(12); }); em(1.5, () => outros('A dentadura pulou do copo e tentou pegar um nariz.')); }
  em([1.7, 1.45, 2.4, 2.3][k], () => pensa(['Tá com frio, coitada.', 'Fui dar oi e ela quase me leva o nariz.', 'Que sorriso lindo. Faltou só a pessoa.', 'Tá rindo de quê, desgraça?'][k]));
  cena([2.2, 2.6, 5, 2.8][k], t => {
    let ab = 0; for (const m of mordidas) ab = Math.max(ab, lim(1 - Math.abs(t - m + .075) / .075)); if (k === 2) ab = .55 * pulso(t, .6, 2.6, 4, 4.7);
    p.cima.rotation.x = -ab * .45; p.baixo.rotation.x = ab * .5; move(p.cima, 0, ab * .003); move(p.baixo, 0, -ab * .004);
    p.boca.rotation.y = k === 2 ? 0 : seno(t * 11) * .25 * lim(1.6 - t); p.agua.rotation.z = seno(t * 14) * .05 * Math.exp(-t * 1.6); p.agua.scale.y = 1 + seno(t * 19) * .03 * Math.exp(-t * 1.6);
    if (pula) { const y = t < 1.35 ? entre(t, .45, .85) : 1 - lim((t - 1.6) / .4) ** 2; move(p.boca, 0, y * .12, pulso(t, .8, .95, 1.3, 1.5) * .045); p.boca.rotation.x = -.15 * y; }
    if (k === 3) p.boca.rotation.x = -.5 * pulso(t, 1.3, 1.5, 2.1, 2.5);
  }, () => zera(p.boca, p.cima, p.baixo, p.agua));
});

// ─── 2. pantufa de coelho ────────────────────────────────────────────────────────────────
/** k = quanto cada orelha está caída (0 em pé, 1 murcha, pendurada do lado) */
function poeOrelhas(p, k = [0, 1], mexe = 0) { p.orelhas.forEach((o, i) => { const c = k[i]; o.rotation.x = -.08 + .1 * c + mexe; o.rotation.z = (i ? -1 : 1) * (.12 + 2.1 * c); }); }
const pantufa = item({
  id: 'l1_pantufa', nome: 'Pantufa de coelho', desc: 'Uma orelha continua em pé. A outra desistiu da vida.', verbo: 'Coçar a orelha',
  lugares: ['quarto'], tam: { x: .15, y: .2, z: .265 }, quica: .3, tomBate: -6, pausa: 700,
  modelo(P) {
    const o = obra(P, 'l1_pantufa', 12), c = '#a08f8a', c2 = '#c7bba9', b = o.parte('corpo', 0, 0, -.125); // o pivô fica no calcanhar, para bater o pé
    const Z = .125; // tudo dentro de `corpo` é medido a partir do calcanhar
    b.loft('tecido', '#4a3b36', [{ y: 0, rx: .05, rz: .122, q: .85 }, { y: .014, rx: .053, rz: .126, q: .85 }], 0, 0, Z, { seg: 12 });
    b.loft('tecido', c, [{ y: .012, rx: .052, rz: .074, z: .05 }, { y: .045, rx: .056, rz: .074, z: .047 }, { y: .078, rx: .046, rz: .058, z: .04 }, { y: .096, rx: .022, rz: .03, z: .034 }], 0, 0, Z, { seg: 11 });
    for (const s of [-1, 1]) b.tubo('tecido', c2, [[s * .046, .058, Z + .02], [s * .05, .05, Z - .03], [s * .042, .046, Z - .085], [0, .046, Z - .112]], .0135, { seg: 8, st: 6 });
    b.loft('tecido', c, [{ y: .012, rx: .052, rz: .1 }, { y: .046, rx: .048, rz: .096 }], 0, 0, Z - .02, { seg: 12, aberto: true }); b.cil('tecido', '#2b211f', .043, .002, 0, .044, Z - .04, { seg: 10, s: [1, 1, 1.6] });
    for (const s of [-1, 1]) {
      b.esf('liso', '#1a1413', .0085, s * .024, .066, Z + .102, { seg: 6 }); b.esf('tecido', c2, .017, s * .013, .038, Z + .113, { seg: 7, s: [1, .8, .7] }); b.cx('liso', '#d8ceb0', .0075, .014, .004, s * .0042, .013, Z + .122, { ch: 0 });
      for (const q of [-1, 1]) b.haste('liso', '#3a2f2b', [s * .02, .04, Z + .122], [s * .05, .042 + q * .009, Z + .126], .0008, { seg: 3 });
    }
    b.esf('liso', '#8f4f52', .0085, 0, .052, Z + .122, { seg: 6, s: [1.2, .8, .7] }); b.esf('tecido', c2, .021, 0, .06, Z - .12, { seg: 7 });
    for (const s of [-1, 1]) {
      const e = b.parte('orelhas[]', s * .022, .088, Z + .03); e.loft('tecido', c, [{ y: 0, rx: .012, rz: .007 }, { y: .04, rx: .019, rz: .008 }, { y: .085, rx: .015, rz: .007 }, { y: .11, rx: .004, rz: .003 }], 0, 0, 0, { seg: 8 });
      e.loft('tecido', '#a5767a', [{ y: .012, rx: .006, rz: .003 }, { y: .045, rx: .011, rz: .003 }, { y: .086, rx: .006, rz: .002 }], 0, 0, .0065, { seg: 6 });
    }
    const g = o.fim(); poeOrelhas(g.userData.partes); return g;
  },
}, ({ p, pensa, outros, conta, som, em, cena }, n) => {
  const k = n % 3;
  if (k === 0) for (let i = 0; i < 7; i++) som({ ...BAQUE, em: .45 + i * .16 }); if (k === 1) for (const t of [.62, 1.17, 1.72]) som({ ...BAQUE, vol: .5, d: .13, em: t });
  em([1.3, 1.9, 2.1][k], () => k === 2 ? conta('A pantufa ergueu as duas orelhas e ficou escutando.') : pensa(['Bateu o pezinho. Achei o ponto fraco.', 'Pula mais baixo, vão ouvir a gente.'][k])); if (k === 1) em(1, () => outros('A pantufa saiu pulando sem pé nenhum dentro.')); if (k === 2) em(4.7, () => pensa('Ela ouviu alguma coisa. Eu não ouvi nada.'));
  cena([2, 2.6, 6.2][k], t => {
    if (k === 0) { const a = pulso(t, .2, .4, 1.4, 1.7); p.corpo.rotation.x = -Math.abs(seno((t - .45) * PI / .16)) * .2 * a; poeOrelhas(p, [.25 * a, 1 - .3 * a], seno(t * 24) * .1 * a); }
    if (k === 1) { const no = t > .1 && t < 1.75, h = no ? Math.abs(seno((t - .1) * PI / .55)) : 0, w = lim((t - .1) / 1.65) * 2 * PI; move(p.corpo, (1 - cosseno(w)) * .05, h * .11, seno(w) * .07); p.corpo.rotation.set(-h * .25, w, 0); poeOrelhas(p, [h * .7, 1 - h * .2]); }
    if (k === 2) { const a = pulso(t, .5, 1, 5.4, 5.9); poeOrelhas(p, [0, 1 - a]); p.orelhas.forEach((o, i) => { o.rotation.y = seno(t * 1.3 + i * .4) * .9 * a; }); p.corpo.rotation.z = seno(t * 47) * .012 * pulso(t, 3.2, 4, 5.2, 5.5); }
  }, () => { zera(p.corpo, p.orelhas); poeOrelhas(p); });
});

// ─── 3. desentupidor: gruda na testa de quem usa ─────────────────────────────────────────
const desentupidor = item({
  id: 'l1_desentupidor', nome: 'Desentupidor de pia', desc: 'Já viu coisas que ninguém devia ver, e viu de perto.', verbo: 'Grudar na testa',
  lugares: ['banheiro'], tam: { x: .12, y: .3, z: .12 }, tomBate: -3, pausa: 700, veste: { parte: 'rosto', pos: [0, .055, .13], rot: [PI / 2 - .12, 0, 0] },
  modelo(P) {
    const o = obra(P, 'l1_desentupidor', 13), q = o.parte('copo', 0, 0, 0);
    q.torno('liso', '#8c3c2c', [[.058, 0], [.06, .008], [.053, .034], [.038, .056], [.018, .064], [.014, .078], [.001, .078]], 0, 0, 0, { seg: 12 }); q.torno('liso', '#4e2119', [[.001, .046], [.03, .044], [.046, .026], [.056, .001]], 0, 0, 0, { seg: 12 }); q.anel('liso', '#6f2d22', .057, .003, 0, .004, 0, { rx: PI / 2, st: 4, seg: 14 });
    const h = o.parte('cabo', 0, .07, 0); h.cil('madeira', '#9a7748', .0095, .222, 0, 0, 0, { seg: 7 }); h.esf('madeira', '#86643b', .0125, 0, .2175, 0, { seg: 7 }); h.cil('tecido', '#5a6a5e', .0108, .02, 0, .17, 0, { seg: 7 }); return o.fim();
  },
}, ({ ctx, it, som, p, cena }) => {
  if (!it.vestido) { som({ ruido: true, f: [300, 1100], d: .16, vol: .2, q: 1.5 }); som({ f: [120, 330], d: .12, tipo: 'sine', vol: .25, em: .1 }); }
  cena(.7, t => { p.cabo.rotation.z = seno(t * 38) * .13 * (1 - t / .7); }, () => zera(p.cabo)); ctx.veste('rosto');
});
desentupidor.aoVestir = (ctx, it, parte, inicial) => {
  const n = Math.max(0, it.usos - 1); if (!parte) { if (!inicial) { som(ctx, it, { f: [260, 640, 180], d: .13, tipo: 'sine', vol: .3 }); if (ctx.eu) ctx.legenda('Fez ploc. Acho que levou uma ideia junto.', { quem: null }); } return; }
  if (ctx.eu) ctx.tela({ forca: 1, entra: 60, sai: 60, desenha(g, w, h, t) { // o cabo sai do alto da testa e aponta para a frente
    const b = seno(t * 5) * 9 * Math.exp(-t * .6) + seno(t * 1.7) * 1.5; g.fillStyle = '#4e2119'; g.beginPath(); g.ellipse(w / 2, -10, 82, 27, 0, 0, 7); g.fill(); g.fillStyle = '#8c3c2c'; g.beginPath(); g.ellipse(w / 2, -14, 74, 24, 0, 0, 7); g.fill();
    g.fillStyle = '#86643b'; g.beginPath(); g.moveTo(w / 2 - 11, 4); g.lineTo(w / 2 + 11, 4); g.lineTo(w / 2 + 3 + b, 40); g.lineTo(w / 2 - 3 + b, 40); g.fill(); g.fillStyle = '#a98553'; g.fillRect(w / 2 - 4 + b, 37, 8, 7); } });
  if (!inicial) ctx.legenda(ctx.eu ? uma(n, ['Pronto. Unicórnio de pobre.', 'Grudou de um jeito que virou parente.', 'Sinto os pensamentos descendo pelo ralo.']) : uma(n, [`${nomeDe(ctx)} está com um desentupidor na testa.`, `${nomeDe(ctx)} se plugou de novo.`, `Ninguém desgruda aquilo de ${nomeDe(ctx)}.`]), { quem: null });
};

// ─── 4. meia: cheirar é por conta e risco ────────────────────────────────────────────────
const meia = item({
  id: 'l1_meia', nome: 'Meia abandonada', desc: 'Ficou tanto tempo no canto que pegou o formato do pé.', verbo: 'Cheirar',
  lugares: ['quarto', 'banheiro'], tam: { x: .076, y: .2, z: .172 }, quica: .1, tomBate: -9, pausa: 1200,
  modelo(P) {
    const o = obra(P, 'l1_meia', 14), c = '#a39d86', f = '#6d4a42', b = o.parte('pe', 0, 0, 0);
    b.loft('tecido', c, [{ y: -.06, rx: .029, rz: .024, z: .002 }, { y: -.02, rx: .034, rz: .027, z: 0 }, { y: .05, rx: .034, rz: .025, z: .002 }, { y: .078, rx: .031, rz: .022, z: .003, cor: f }, { y: .097, rx: .018, rz: .014, z: .004, cor: f }], 0, .028, .008, { seg: 9, rx: PI / 2 }); b.esf('tecido', f, .032, 0, .034, -.048, { seg: 8 });
    b.esf('liso', '#b98a72', .0085, -.017, .033, .102, { seg: 6, s: [1, .9, .8] }); b.cx('liso', '#d1c3a0', .008, .002, .005, -.017, .041, .104, { ch: 0 }); // o dedão já saiu para passear
    const h = b.parte('cano', 0, .05, -.042); h.loft('tecido', c, [{ y: -.012, rx: .031, rz: .031 }, { y: .04, rx: .027, rz: .027, z: -.003 }, { y: .1, rx: .031, rz: .03, z: 0 }], 0, 0, 0, { seg: 9, aberto: true });
    for (const y of [.062, .084]) h.loft('tecido', y < .07 ? f : '#54605a', [{ y, rx: .0302, rz: .0296, z: -.001 }, { y: y + .011, rx: .0318, rz: .0312, z: 0 }], 0, 0, 0, { seg: 9, aberto: true });
    h.loft('tecido', '#b7b098', [{ y: .1, rx: .0335, rz: .0325 }, { y: .148, rx: .035, rz: .034 }, { y: .148, rx: .029, rz: .028 }, { y: .11, rx: .025, rz: .024 }], 0, 0, 0, { seg: 9, aberto: true }); h.cil('tecido', '#211b17', .027, .002, 0, .112, 0, { seg: 9 });
    return o.fim();
  },
}, ({ ctx, p, pensa, outros, som, em, cena, nome }, n) => {
  const k = n % 3; som({ ruido: true, f: [900, 1900], d: .55, vol: .1, q: 1.2 }); som({ ruido: true, f: [900, 2300], d: .4, vol: .12, q: 1.2, em: .65 });
  for (let i = 0; i < 4; i++) em(.9 + i * .4, () => ctx.particulas({ quantas: 4, cor: ['#7d8a45', '#99a05c', '#5e6b36'], vel: .35, abre: .5, dura: 1.6, tam: .009, gravidade: -.35, pos: [0, .1, -.04] }));
  em(1, () => ctx.tela({ ms: 3400, forca: .75, entra: 500, sai: 1200, desenha(g, w, h, t) { for (let i = 0; i < 9; i++) { const y = h + 30 - (t * 26 + i * 37) % (h + 60), x = i * 31 + seno(t * 1.8 + i) * 14; g.fillStyle = i % 2 ? 'rgba(118,132,62,.34)' : 'rgba(84,98,44,.38)'; g.beginPath(); g.ellipse(x, y, 34, 22, seno(t + i) * .5, 0, 7); g.fill(); } } }));
  em(1.7, () => { som({ f: [210, 130], d: .35, tipo: 'sawtooth', vol: .05, vib: [19, 25] }); pensa(['Queijo. Queijo com ódio.', 'Eu sabia, e cheirei mesmo assim.', 'Ela virou a ponta. Quem se ofendeu foi ela.'][k]); outros(`O cheiro que ${nome} soltou já chegou aqui.`); });
  cena(4.6, t => {
    const a = pulso(t, .1, .5, 1.2, 1.6), m = pulso(t, 1.5, 2, 3.8, 4.4); p.cano.rotation.x = .3 * a - (k === 2 ? .9 : .5) * m; p.cano.scale.y = 1 + .12 * a; p.cano.rotation.z = seno(t * 4) * .1 * m;
    if (k === 2) { p.pe.rotation.y = 2.6 * m; move(p.pe, 0, Math.abs(seno(t * 9)) * .008 * m); } p.pe.rotation.z = seno(t * 31) * .03 * a;
  }, () => zera(p.pe, p.cano));
});

// ─── 5. papel higiênico: múmia de emergência ─────────────────────────────────────────────
const PAPEL = ['#cbc3ae', '#bab19a', '#d3ccb8'];
function faixas(P) { // o que os amigos veem enrolado na cabeça
  const o = obra(P, 'l1_faixas', 5); [[-.2, .118, .12, .1], [-.155, .128, .15, -.16], [-.11, .131, .152, .12], [-.03, .127, .146, -.14], [.004, .11, .126, .1]].forEach(([y, rx, rz, t], i) => o.em(0, y, 0, { rz: t, rx: -t * .7 }, () => o.loft('papel', PAPEL[i % 3], [{ y: 0, rx, rz }, { y: .04, rx: rx * 1.005, rz: rz * 1.005 }], 0, 0, 0, { seg: 12, aberto: true })));
  o.cx('papel', PAPEL[1], .036, .19, .003, .06, -.37, -.165, { rx: .12, rz: .1, ch: 0 }); return o.fim();
}
const papel = item({
  id: 'l1_papel', nome: 'Papel higiênico econômico', desc: 'Tão fino que deixa passar até o arrependimento.', verbo: 'Enrolar na cabeça',
  lugares: ['banheiro'], tam: { x: .1, y: .112, z: .118 }, somBate: 'papel', pausa: 1800,
  modelo(P) {
    const o = obra(P, 'l1_papel', 15), r = o.parte('rolo', 0, .054, 0);
    r.cil('papel', '#c9c1ab', .054, .098, 0, 0, 0, { eixo: 'x', seg: 14 }); for (const s of [-1, 1]) { r.anel('papel', '#a89f88', .037, .0012, s * .049, 0, 0, { ry: PI / 2, st: 3, seg: 12 }); r.cil('papel', '#7d6445', .0225, .0015, s * .0494, 0, 0, { eixo: 'x', seg: 10 }); r.cil('liso', '#1c1511', .019, .002, s * .0496, 0, 0, { eixo: 'x', seg: 10 }); }
    const f = o.parte('ponta', 0, .066, .0545); f.cx('papel', '#d3ccb8', .096, .062, .0016, 0, -.058, 0, { ch: 0 }); for (let i = 0; i < 6; i++) f.cx('papel', '#d3ccb8', .012, .006, .0016, -.042 + i * .0168, -.063, 0, { ch: 0 }); return o.fim();
  },
}, ({ ctx, p, pecas, pensa, outros, toca, som, em, cena, nome }, n) => {
  for (let i = 0; i < 5; i++) som({ ruido: true, f: [1500, 2600], d: .2, vol: .1, q: 1, em: i * .27 }); em(1.45, () => toca('papel.rasga', { vol: .45 }));
  em(.35, () => { ctx.noCorpo('cabeca', faixas(pecas), 14000); ctx.tela({ ms: 14000, forca: 1, entra: 700, sai: 500, desenha(g, w, h, t) { // só sobra uma fresta para os olhos
    const b = seno(t * 1.1) * 2; [[-12, 46, .07, 0], [20, 26, -.05, 1], [98, 26, .06, 2], [112, 48, -.04, 0]].forEach(([y, a, r, c]) => { g.save(); g.translate(w / 2, y + a / 2 + b); g.rotate(r); g.fillStyle = PAPEL[c]; g.fillRect(-160, -a / 2, 320, a); g.fillStyle = 'rgba(90,78,56,.35)'; g.fillRect(-160, a / 2 - 2, 320, 2); for (let i = 0; i < 9; i++) g.fillRect(-150 + i * 37, -a / 2, 1, a); g.restore(); });
    g.save(); g.translate(188, 88); g.rotate(.15 + seno(t * 2.3) * .12); g.fillStyle = PAPEL[2]; g.fillRect(-9, 0, 18, 44); g.restore(); } }); });
  em(1.8, () => { pensa(uma(n, ['Múmia de orçamento apertado.', 'Respiro bem. O papel é praticamente uma ideia.', 'Se alguém espirrar, eu desmancho.'])); outros(uma(n, [`${nome} se enrolou em papel higiênico.`, `${nome} virou múmia. Que descanse.`, `Olha ${nome}. Só faltou o sarcófago.`])); }); em(14, () => pensa('Rasgou sozinho. Eu nem me mexi.'));
  cena(2.2, t => { const k = pulso(t, .05, .3, 1.3, 1.6); p.rolo.rotation.x = 4 * PI * entre(t, .05, 1.6); p.ponta.rotation.x = -.7 * k + seno(t * 21) * .2 * k; p.ponta.scale.y = 1 + .7 * k; }, () => zera(p.rolo, p.ponta));
});

// ─── 6. secador: liga, sopra e tosse ─────────────────────────────────────────────────────
const secador = item({
  id: 'l1_secador', nome: 'Secador asmático', desc: 'Sopra pouco, reclama muito.', verbo: 'Ligar e desligar',
  lugares: ['banheiro', 'quarto'], tam: { x: .1, y: .2, z: .21 }, mao: { pos: [.2, -.17, -.46], rot: [.05, PI + .2, 0] },
  modelo(P) {
    const o = obra(P, 'l1_secador', 16), c = '#7f9088', e = '#3b3734', b = o.parte('corpo', 0, .147, 0);
    b.loft('liso', c, [{ y: -.082, rx: .034, rz: .034 }, { y: -.06, rx: .046, rz: .046 }, { y: -.01, rx: .049, rz: .049 }, { y: .04, rx: .036, rz: .036 }, { y: .1, rx: .031, rz: .031 }], 0, 0, 0, { seg: 10, rx: PI / 2 }); b.cil('metal', '#8f8d80', .033, .018, 0, 0, .109, { eixo: 'z', seg: 10 }); b.cil('liso', '#120f0e', .027, .002, 0, 0, .1185, { eixo: 'z', seg: 10 });
    for (let i = 0; i < 4; i++) b.cx('liso', e, .05 - Math.abs(i - 1.5) * .008, .004, .004, 0, -.018 + i * .011, -.083, { ch: 0 }); b.anel('metal', '#a09d8e', .047, .003, 0, 0, -.04, { st: 4, seg: 12 });
    const l = b.parte('brasa', 0, 0, .114, null, { luz: '#ff6a24' }); for (let i = 0; i < 3; i++) l.haste('luz', '#6b3a26', [-.02 + i * .004, -.013 + i * .013, .006], [.02 - i * .004, -.013 + i * .013, .006], .0022, { seg: 4 });
    o.em(0, .1, -.018, { rx: .16 }, () => { o.cx('liso', c, .034, .098, .04, 0, -.098, 0, { topo: [1.1, 1.1], ch: .006 }); o.cx('liso', e, .012, .024, .006, 0, -.036, .021, { ch: .001 }); });
    o.tubo('liso', e, [[0, .006, -.034], [.012, .006, -.055], [.034, .005, -.05], [.036, .005, -.012], [.03, .005, .03]], .0045, { seg: 10, st: 5 }); return o.fim();
  },
}, ({ ctx, toca, pensa, it }, n) => { toca('interruptor', { vol: .45, tom: 4 }); if (!it.ligado) pensa(uma(n >> 1, ['Vento de pneu furado.', 'Seca cabelo e a alegria da casa.', 'Isso não sopra, isso suspira.'])); ctx.liga(); });
secador.aoLigar = (ctx, it, ligado) => { const s = it.modelo.userData.l1; Object.assign(s, { ligado, t: 0, tosse: 3.2, po: 0, engasgou: false, bafo: false, cansou: false }); if (ligado) ctx.som('vento', { laco: true, vol: .35, tom: 9 }); else ctx.calaSom(); };
secador.quadro = (dt, it, ctx) => {
  const s = it.modelo.userData.l1, p = partes(it); if (!s.ligado && !s.quente) return; s.forca = vai(s.forca || 0, s.ligado ? 1 : 0, 5, dt);
  if (!s.ligado) { s.quente = s.forca > .02; ctx.pecas.acende(p.brasa, s.quente ? s.forca : 0); zera(p.corpo); return; }
  s.t += dt; s.quente = true; s.tosse -= dt; const engasga = s.tosse < 0; ctx.pecas.acende(p.brasa, s.forca * (engasga ? .2 : .75 + .2 * seno(s.t * 7)));
  move(p.corpo, 0, seno(s.t * 90) * .0012 * s.forca); p.corpo.rotation.x = engasga ? -.18 * Math.abs(seno(s.tosse * 9)) : 0;
  if (engasga && !s.engasgou) {
    s.engasgou = true; ctx.som('tosse', { vol: .45, tom: 7 }); ctx.particulas({ quantas: 22, cor: ['#8b8171', '#6b6255', '#a49a86'], vel: 1.9, abre: .22, dura: 1.1, tam: .011, gravidade: .5, dir: [0, .06, 1], pos: [0, .045, .13] });
    const T = ctx.THREE, a = ctx.motor.camera.position.clone().sub(it.obj.getWorldPosition(new T.Vector3())), d = a.length(), f = new T.Vector3(0, 0, 1).transformDirection(it.obj.matrixWorld);
    if (!ctx.eu && it.dono && d < 1.9 && a.normalize().dot(f) > .8 && !s.bafo) { s.bafo = true; ctx.legenda('Veio uma bolota de poeira direto na sua cara.', { quem: null }); }
  }
  if (s.tosse < -.8) { s.tosse = 3 + seno(s.t * 5) * .8; s.engasgou = false; }
  s.po -= dt; if (!engasga && s.po < 0) { s.po = .16; ctx.particulas({ quantas: 2, cor: ['#a49a86', '#8b8171'], vel: 2.4, abre: .1, dura: .5, tam: .005, gravidade: -.2, dir: [0, 0, 1], pos: [0, .045, .13] }); }
  if (s.t > 25 && !s.cansou && (ctx.eu || (!it.dono && ctx.rede?.anfitriao))) { s.cansou = true; it.muda({ _l: false }); if (ctx.eu) ctx.legenda('Desligou para recuperar o fôlego.', { quem: null }); }
};

// ─── 7. sabonete: bolha com personalidade ────────────────────────────────────────────────
const sabonete = item({
  id: 'l1_sabonete', nome: 'Sabonete usado', desc: 'Tem um pelo grudado. Todo mundo jura que não é seu.', verbo: 'Fazer espuma',
  lugares: ['banheiro'], tam: { x: .13, y: .05, z: .09 }, quica: .5, pausa: 1100,
  modelo(P) {
    const o = obra(P, 'l1_sabonete', 17);
    o.loft('liso', '#8a9c93', [{ y: 0, rx: .046, rz: .029 }, { y: .006, rx: .052, rz: .034 }, { y: .017, rx: .064, rz: .044 }, { y: .018, rx: .057, rz: .038 }, { y: .009, rx: .046, rz: .029 }], 0, 0, 0, { seg: 12, q: .75 }); o.cil('liso', '#6d7f77', .044, .001, 0, .0095, 0, { seg: 10, s: [1, 1, .64] });
    const s = o.parte('barra', 0, .011, 0); s.loft('liso', '#b99c94', [{ y: 0, rx: .034, rz: .02 }, { y: .01, rx: .043, rz: .027 }, { y: .026, rx: .042, rz: .026 }, { y: .036, rx: .03, rz: .017 }], 0, 0, 0, { seg: 10, q: .8 }); s.loft('liso', '#a4857d', [{ y: .0345, rx: .026, rz: .013 }, { y: .037, rx: .02, rz: .009 }], 0, 0, 0, { seg: 9 });
    s.tubo('liso', '#1d1511', [[-.026, .036, .006], [-.008, .038, -.006], [.01, .0378, .008], [.022, .036, -.002], [.034, .028, .012]], .0008, { seg: 10, st: 3 });
    for (let i = 0; i < 4; i++) o.parte('bolhas[]', [-.03, .026, -.008, .04][i], .045, [.01, .016, -.012, -.008][i]).esf('vidro', '#c9d6d0', [.011, .009, .013, .007][i], 0, 0, 0, { seg: 7 });
    const b = o.parte('grande', 0, .045, 0); b.esf('vidro', '#c5d5d6', .05, 0, .05, 0, { seg: 11 }); b.cx('liso', '#e6ebe0', .009, .013, .003, -.026, .073, .029, { ch: 0, rz: .5 });
    for (const q of [-1, 1]) b.esf('liso', '#1f2624', .0062, q * .016, .058, .044, { seg: 6, s: [.8, 1.25, .5] }); const br = b.parte('bravo', 0, 0, 0); for (const q of [-1, 1]) br.cx('liso', '#1f2624', .018, .0035, .003, q * .017, .069, .0445, { rz: q * .5, ch: 0 }); br.cx('liso', '#1f2624', .02, .004, .003, 0, .034, .047, { ch: 0 });
    b.parte('feliz', 0, 0, 0).tubo('liso', '#1f2624', [[-.015, .041, .0465], [0, .033, .0485], [.015, .041, .0465]], .0021, { seg: 6, st: 4 }); const g = o.fim(), p = g.userData.partes; some(p.bolhas, p.grande); return g;
  },
}, ({ ctx, p, pensa, conta, som, em, cena }, n) => {
  const k = n % 3, ESTOURA = 3.9; for (let i = 0; i < 6; i++) som({ ruido: true, f: [1700, 900], d: .13, vol: .08, q: 3, em: i * .15 }); [.8, 1.05, 1.2, 1.6].forEach((t, i) => som({ f: [420 + i * 90, 760 + i * 90], d: .06, tipo: 'sine', vol: .12, em: t }));
  p.feliz.visible = k !== 1; p.bravo.visible = k === 1;
  if (k === 1) em(2.4, () => { conta('"Para de me encarar, seu encardido."', 2600); som({ f: [520, 610, 480, 590], d: .7, vol: .06, vib: [14, 40] }); });
  if (k < 2) em(ESTOURA, () => { som({ f: [900, 200], d: .06, tipo: 'sine', vol: .3 }); ctx.particulas({ quantas: 16, cor: ['#c5d5d6', '#dfe6dc'], vel: .9, abre: .9, dura: .5, tam: .005, pos: [0, .17, 0] }); });
  em(k < 2 ? ESTOURA + .5 : 4.4, () => pensa(['Não! Eu já tinha dado nome pra ela.', 'Morreu brigando. Respeito.', 'Voltou pra dentro. Eu também não ia querer sair hoje.'][k]));
  cena(5, t => {
    const e = pulso(t, 0, .15, .8, 1); move(p.barra, seno(t * 24) * .012 * e); p.barra.rotation.y = seno(t * 13) * .15 * e;
    p.bolhas.forEach((b, i) => { const q = lim((t - .8 - i * .28) / 1.5); b.visible = q > 0 && q < 1; b.scale.setScalar(.3 + .8 * macio(q * 3)); move(b, seno(t * 3 + i * 2) * .02 * q, q * .19, cosseno(t * 2.4 + i) * .02 * q); });
    const v = k === 2 ? pulso(t, 1.2, 2.2, 3.4, 4.1) : entre(t, 1.2, 2.2), g = p.grande; g.visible = v > .02 && (k === 2 || t < ESTOURA); g.scale.set(v * (1 + seno(t * 9) * .04) || .01, v * (1 - seno(t * 9) * .04) || .01, v || .01); move(g, 0, .07 * v + seno(t * 2.2) * .008 * v); g.rotation.set(0, seno(t * 1.6) * .5 * v, k === 1 ? seno(t * 26) * .06 * pulso(t, 2.4, 2.5, 3.1, 3.3) : 0);
  }, () => { zera(p.barra, p.bolhas, p.grande); some(p.bolhas, p.grande); });
});

// ─── 8. balança que só tem opinião ───────────────────────────────────────────────────────
const mostrador = P => pinta(P, 96, 48, (x, w, h) => { // meia-lua com quatro carinhas, da contente à passada
  x.fillStyle = '#c6bc9d'; x.fillRect(0, 0, w, h); x.fillStyle = '#afa483'; for (let i = 0; i < 40; i++) x.fillRect(i * 37 % 96, i * 23 % 48, 2, 1); x.lineWidth = 2; x.strokeStyle = '#33291f';
  [[14, 30, 1], [36, 14, .3], [60, 14, -.5], [82, 30, -1.4]].forEach(([a, b, s], i) => { x.beginPath(); x.arc(a, b, 9, 0, 7); x.fillStyle = ['#8c9b66', '#b3a253', '#b5803f', '#9c4a36'][i]; x.fill(); x.stroke(); x.fillStyle = '#33291f'; x.fillRect(a - 5, b - 4, 3, i === 3 ? 1 : 3); x.fillRect(a + 2, b - 4, 3, i === 3 ? 1 : 3); x.beginPath(); x.moveTo(a - 4, b + 4 - s); x.quadraticCurveTo(a, b + 4 + s * 3, a + 4, b + 4 - s); x.stroke(); });
});
const REPOUSO = 1.12;
const balanca = item({
  id: 'l1_balanca', nome: 'Balança de banheiro', desc: 'No mostrador só tem carinha. Nenhuma está do seu lado.', verbo: 'Pisar com cuidado',
  lugares: ['banheiro'], tam: { x: .26, y: .056, z: .25 }, peso: 'medio', somBate: 'metal.bate', pausa: 1500, mao: { pos: [.12, -.2, -.5], rot: [.85, .1, 0] },
  modelo(P) {
    const o = obra(P, 'l1_balanca', 18); for (const x of [-1, 1]) for (const z of [-1, 1]) o.cil('liso', '#26211e', .014, .01, x * .1, 0, z * .095, { seg: 7 }); o.cx('metal', '#5f6a66', .24, .022, .23, 0, .008, 0, { ch: .005 });
    const t = o.parte('tampo', 0, .03, 0); t.cx('liso', '#8b9a92', .26, .018, .25, 0, 0, 0, { ch: .006 }); t.cx('liso', '#4c5450', .225, .003, .13, 0, .0175, .045, { ch: 0 }); for (let i = 0; i < 7; i++) t.cx('liso', '#5d6661', .21, .002, .006, 0, .0203, -.008 + i * .0175, { ch: 0 });
    t.cx('metal', '#a19f91', .142, .006, .078, 0, .0175, -.072, { ch: .002 }); t.img(mostrador(P), .128, .064, 0, .0238, -.072, { rx: -PI / 2 });
    const a = t.parte('ponteiro', 0, .0252, -.047); a.cx('liso', '#7e2b20', .0032, .0012, .044, 0, 0, -.019, { ch: 0 }); a.cil('metal', '#4c4a44', .006, .0025, 0, -.0005, 0, { seg: 8 });
    const g = o.fim(); g.userData.partes.ponteiro.rotation.y = REPOUSO; return g;
  },
}, ({ p, pensa, conta, som, toca, em, cena }, n) => {
  const k = n % 3, alvo = [-.95, .35, -.3][k]; toca('metal.range', { vol: .25, tom: 9 }); som({ f: [150, 95], d: .25, tipo: 'sawtooth', vol: .06 });
  em(1.9, () => pensa(['Ela suspirou. Balança não devia suspirar.', 'Com um pé só e segurando a barriga, deu isso.', 'Mentirosa. Mas mentiu a meu favor, então deixa.'][k])); if (k === 0) em(1.5, () => som({ ruido: true, f: [900, 350], d: .8, vol: .12, q: 1 }));
  if (k === 1) { em(4, () => { som({ f: [95, 150], d: .3, tipo: 'sawtooth', vol: .05 }); toca('metal.range', { vol: .2, tom: 6 }); }); em(5, () => conta('O ponteiro subiu de novo. Não tem ninguém em cima.')); }
  cena(k === 1 ? 8 : 4.2, t => {
    const f = k === 1 ? 7.2 : 3.4, sobe = lim(t / .2) * (1 - entre(t, f, f + .7)), osc = seno(t * 15) * .7 * Math.exp(-t * 2.2), visita = k === 1 ? pulso(t, 4, 5.4, 6.8, 7.4) : 0, meio = lim(sobe * (k === 1 ? 1 - entre(t, 3.2, 3.7) + visita : 1));
    p.ponteiro.rotation.y = REPOUSO + (lim(alvo + osc - visita * 1.3, -REPOUSO, REPOUSO) - REPOUSO) * meio; move(p.tampo, 0, -.0055 * meio); p.tampo.rotation.z = seno(t * 22) * .012 * Math.exp(-t * 2.5) + seno(t * 2.1) * .012 * visita;
  }, () => { zera(p.tampo); p.ponteiro.rotation.set(0, REPOUSO, 0); });
});

// ─── 9. máscara de dormir: quem usa não vê nada, e ela vê por você ───────────────────────
const olhos = (P, aberto) => pinta(P, 96, 40, (x, w, h) => {
  x.fillStyle = '#4b3f58'; x.fillRect(0, 0, w, h);
  for (const a of [25, 71]) {
    const iris = a + (a < 48 ? 2 : -3);
    if (aberto) { x.fillStyle = '#d6ccb0'; x.beginPath(); x.ellipse(a, 21, 16, 12, 0, 0, 7); x.fill(); x.fillStyle = '#6f7a45'; x.beginPath(); x.arc(iris, 21, 8, 0, 7); x.fill(); x.fillStyle = '#15100f'; x.beginPath(); x.arc(iris, 21, 4, 0, 7); x.fill(); x.strokeStyle = '#8f3a34'; x.lineWidth = 1; x.beginPath(); x.moveTo(a - 15, 22); x.lineTo(a - 9, 20); x.moveTo(a + 14, 24); x.lineTo(a + 9, 25); x.stroke(); }
    x.strokeStyle = '#17110f'; x.lineWidth = 3; x.beginPath(); if (aberto) x.ellipse(a, 21, 16, 12, 0, PI, 2 * PI); else x.ellipse(a, 18, 16, 8, 0, .1, PI - .1); x.stroke();
    for (let i = -2; i < 3; i++) { const q = Math.abs(i); x.beginPath(); x.moveTo(a + i * 6, aberto ? 10 + q * 2 : 26 - q); x.lineTo(a + i * 8, aberto ? 4 + q * 2 : 32 - q); x.stroke(); }
  }
});
let OLHOS = null;
const mascara = item({
  id: 'l1_mascara_sono', nome: 'Máscara de dormir', desc: 'Por fora, pintaram dois olhos muito acordados.', verbo: 'Pôr no rosto',
  lugares: ['quarto'], tam: { x: .2, y: .09, z: .06 }, quica: .05, tomBate: -8, pausa: 700, veste: { parte: 'rosto', pos: [0, .015, -.012], esc: 1.15 },
  modelo(P) {
    OLHOS ||= [olhos(P, true), olhos(P, false)]; const o = obra(P, 'l1_mascara_sono', 19), forma = [[-.098, .052], [-.09, .078], [-.05, .09], [0, .082], [.05, .09], [.09, .078], [.098, .052], [.084, .018], [.046, .002], [.016, .012], [0, .036], [-.016, .012], [-.046, .002], [-.084, .018]];
    o.ext('tecido', '#4b3f58', forma, .012, 0, 0, .018, { ch: .003 }); o.ext('tecido', '#7d6a72', forma.map(([x, y]) => [x * .93, .047 + (y - .047) * .9]), .003, 0, 0, .0105);
    o.parte('olhar', 0, .056, .0248).img(OLHOS[0], .144, .056, 0, 0, 0); o.tubo('tecido', '#2f2736', [[-.094, .055, .015], [-.092, .054, -.012], [-.05, .05, -.026], [.05, .058, -.026], [.092, .054, -.012], [.094, .055, .015]], .0035, { seg: 12, st: 4 }); return o.fim();
  },
}, ({ ctx, som }) => { som({ f: [310, 240], d: .09, vol: .08, tipo: 'sine' }); som({ ruido: true, f: [700, 1200], d: .15, vol: .06 }); ctx.veste('rosto'); });
mascara.aoVestir = (ctx, it, parte, inicial) => {
  const n = Math.max(0, it.usos - 1), s = it.modelo.userData.l1; Object.assign(s, { vestida: !!parte, pisca: 5, disse: false, fechou: false }); ctx.pecas.pinta(partes(it).olhar, OLHOS[0]);
  if (!parte) { if (!inicial && ctx.eu) ctx.legenda(uma(n, ['Claridade é superestimada.', 'Vocês não saíram do lugar? Certeza?']), { quem: null }); return; }
  if (!ctx.eu) { if (!inicial) ctx.legenda(uma(n, [`${nomeDe(ctx)} tapou os olhos. Os pintados continuam abertos.`, `${nomeDe(ctx)} resolveu cochilar em pé.`]), { quem: null }); return; }
  ctx.tela({ forca: 1, entra: 250, desenha(g, w, h, t) { // breu, menos a fresta do nariz
    g.fillStyle = '#08060a'; g.fillRect(0, 0, w, h); const a = 15 + seno(t * .9) * 2, m = w / 2; for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(110,92,130,${.1 + .08 * seno(t * 1.3 + i * 2)})`; g.beginPath(); g.arc(40 + i * 44 + seno(t * .5 + i) * 16, 48 + cosseno(t * .4 + i * 2) * 26, 9, 0, 7); g.fill(); }
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(m - 34, h); g.quadraticCurveTo(m - 13, h - a * 2.2, m, h - a * 2.3); g.quadraticCurveTo(m + 13, h - a * 2.2, m + 34, h); g.fill(); g.restore(); } });
  if (!inicial) ctx.legenda(uma(n, ['Escuro bom. Até esqueci onde eu estou.', 'Só uma pestana e já volto.', 'Boa noite para quem fica.']), { quem: null });
};
mascara.quadro = (dt, it, ctx) => { // nos amigos, os olhos pintados piscam; em quem usa, alguém chega perto demais
  const s = it.modelo.userData.l1; if (!s.vestida) return; s.pisca -= dt;
  if (ctx.eu) { if (s.pisca < -3 && !s.disse) { s.disse = true; if (it.usos % 2) { ctx.legenda('Tem alguém respirando bem na minha frente.', { quem: null }); som(ctx, it, { ruido: true, f: [420, 700, 380], d: 1.3, vol: .07, q: 1.4 }); } } return; }
  const fecha = s.pisca < 0; if (fecha !== s.fechou) { s.fechou = fecha; ctx.pecas.pinta(partes(it).olhar, OLHOS[fecha ? 1 : 0]); if (fecha && !s.disse) { s.disse = true; ctx.legenda('Os olhos pintados piscaram.', { quem: null }); } } if (s.pisca < -.22) s.pisca = 3 + Math.random() * 4;
};

// ─── 10. bolsa de água quente: barriga emprestada ────────────────────────────────────────
const bolsa = item({
  id: 'l1_bolsa_agua', nome: 'Bolsa de água quente', desc: 'Vem com capinha de crochê e barriga própria.', verbo: 'Abraçar',
  lugares: ['quarto', 'banheiro'], tam: { x: .17, y: .26, z: .075 }, peso: 'medio', quica: .12, somBate: 'agua.pinga', tomBate: -9, pausa: 1500,
  modelo(P) {
    const o = obra(P, 'l1_bolsa_agua', 20), c = '#8a4a3f', b = o.parte('corpo', 0, 0, 0);
    b.loft('tecido', c, [{ y: 0, rx: .06, rz: .018 }, { y: .014, rx: .08, rz: .03 }, { y: .07, rx: .084, rz: .036 }, { y: .14, rx: .08, rz: .031 }, { y: .18, rx: .062, rz: .022 }, { y: .2, rx: .028, rz: .016 }], 0, 0, 0, { seg: 12, q: .72 });
    const e = [.032, .036, .036, .032]; for (let i = 0; i < 4; i++) { const y = .036 + i * .036; b.loft('tecido', i % 2 ? '#b39c6a' : '#5f6f63', [{ y, rx: [.0835, .0855, .084, .078][i], rz: e[i] + .0025 }, { y: y + .012, rx: [.0848, .0855, .0825, .0755][i], rz: e[i] + .002 }], 0, 0, 0, { seg: 12, q: .72, aberto: true }); }
    b.loft('liso', '#4a2a27', [{ y: .196, rx: .02, rz: .013 }, { y: .222, rx: .019, rz: .0125 }, { y: .234, rx: .032, rz: .016 }], 0, 0, 0, { seg: 9 }); b.cil('liso', '#2a2422', .013, .022, 0, .234, 0, { seg: 8 }); b.cx('liso', '#3b3330', .034, .007, .007, 0, .252, 0, { ch: .001 });
    for (const s of [-1, 1]) b.tubo('tecido', '#b39c6a', [[0, .204, .017], [s * .022, .214, .021], [s * .028, .198, .022], [0, .203, .018]], .0032, { seg: 8, st: 4 }); return o.fim();
  },
}, ({ ctx, p, pensa, outros, som, em, cena, nome }, n) => {
  const k = n % 3; som({ f: [95, 70, 130, 60, 110, 75], d: 1.5, vol: .3, vib: [9, 14], em: .5 }); som({ ruido: true, f: [260, 420, 200, 380], d: 1.4, vol: .22, q: 6, em: .55 }); som({ f: [160, 240], d: .09, tipo: 'sine', vol: .25, em: 2 });
  em(.1, () => ctx.tela({ ms: 3800, forca: .55, entra: 700, sai: 900, fundo: `radial-gradient(ellipse,transparent 38%,${k === 2 ? 'rgba(74,112,138,.85)' : 'rgba(190,96,38,.8)'} 105%)` }));
  em(2.2, () => { pensa(['Foi ela. Juro que foi ela.', 'Quentinha. Quase dá para confiar em alguém.', 'Agora gelou. Bolsa não gela assim.'][k]); outros([`A barriga de ${nome} roncou alto.`, `${nome} está abraçando uma bolsa de borracha.`, `Que barulho foi esse, ${nome}?`][k]); });
  cena(3.4, t => { const a = pulso(t, .05, .35, 2.4, 3), g = pulso(t, .5, .8, 1.7, 2.1); p.corpo.scale.set(1 + .1 * a + seno(t * 17) * .03 * g, 1 - .08 * a + seno(t * 13 + 1) * .03 * g, 1 - .2 * a + seno(t * 21) * .09 * g); p.corpo.rotation.z = seno(t * 5) * .07 * a; }, () => zera(p.corpo));
});

// ─── 11. perfume: derruba até mosca ──────────────────────────────────────────────────────
const perfume = item({
  id: 'l1_perfume', nome: 'Perfume de madame', desc: 'Uma borrifada e o cheiro chega antes da pessoa.', verbo: 'Borrifar',
  lugares: ['quarto', 'banheiro'], tam: { x: .15, y: .125, z: .06 }, fragil: true, corCaco: '#a88a6c', somBate: 'vidro.toca', pausa: 900,
  modelo(P) {
    const o = obra(P, 'l1_perfume', 21), l = '#9a8046';
    o.loft('liso', '#8d6a72', [{ y: 0, rx: .034, rz: .025 }, { y: .012, rx: .041, rz: .029 }, { y: .045, rx: .035, rz: .025 }, { y: .068, rx: .014, rz: .012 }], -.025, 0, 0, { seg: 8, q: .8 }); for (let i = 0; i < 5; i++) o.haste('liso', '#b1919a', [-.052 + i * .0135, .008, .0275 - Math.abs(i - 2) * .0025], [-.041 + i * .008, .054, .0215 - Math.abs(i - 2) * .0015], .0013, { seg: 4 });
    o.cil('latao', l, .015, .012, -.025, .066, 0, { seg: 9 }); const b = o.parte('bico', -.025, .078, 0); b.cil('latao', l, .009, .02, 0, 0, 0, { seg: 8 }); b.cil('latao', l, .005, .02, 0, .013, .012, { eixo: 'z', seg: 6 }); b.torno('latao', '#b39a5c', [[.011, .02], [.013, .026], [.006, .036], [.007, .041], [.001, .047]], 0, 0, 0, { seg: 8 });
    o.tubo('tecido', '#5a3340', [[-.016, .091, 0], [.012, .094, 0], [.03, .082, .004], [.04, .07, .004]], .004, { seg: 8, st: 5 }); const q = o.parte('pera', .05, .052, .004); q.esf('tecido', '#7a4152', .023, 0, 0, 0, { seg: 9, s: [.95, 1.12, .95] }); for (let i = 0; i < 6; i++) q.haste('tecido', '#a88650', [0, -.022, 0], [cosseno(i * 1.05) * .009, -.049, seno(i * 1.05) * .009], .0018, { seg: 4 }); q.esf('tecido', '#a88650', .006, 0, -.024, 0, { seg: 5 });
    const m = o.parte('mosca', -.025, .1, .1); m.esf('liso', '#1d1f1c', .005, 0, 0, 0, { seg: 6, s: [1, .9, 1.5] }); m.esf('liso', '#5c2a24', .0032, 0, .001, .0075, { seg: 5 }); for (const s of [-1, 1]) m.parte('asas[]', s * .002, .004, 0).cx('liso', '#a4a698', .012, .0006, .009, s * .006, 0, -.003, { ch: 0 }); const g = o.fim(); some(g.userData.partes.mosca); return g;
  },
}, ({ ctx, it, p, pensa, conta, som, toca, em, cena }, n) => {
  const k = n % 4, mata = k === 3, espirra = () => { som({ ruido: true, f: [3600, 5200, 3000], d: .28, vol: .13, q: .8 }); ctx.particulas({ quantas: 16, cor: ['#cdb7ba', '#b99ca2', '#ddd0c8'], vel: .9, abre: .3, dura: 1.3, tam: .006, gravidade: .15, dir: [0, .1, 1], pos: [-.025, .035, .03] }); };
  if (mata) { som({ f: [205, 230, 195, 225], d: 1.5, tipo: 'sawtooth', vol: .04, vib: [23, 14] }); em(1.55, espirra); som({ f: [225, 90], d: .5, tipo: 'sawtooth', vol: .04, em: 2 }); em(2.55, () => toca('item.larga', { vol: .15, tom: 14 })); em(3, () => conta('A mosca não resistiu ao perfume.')); }
  else { espirra(); em(.45, espirra); em(1.3, () => pensa(['Notas de naftalina, com fundo de rancor.', 'Cheiro de velório com salgadinho.', 'Isso aqui é inseticida de lacinho.'][k])); }
  em(mata ? 1.9 : .8, () => { if (ctx.eu || ctx.distancia() > 1.7) return; ctx.som('tosse', { vol: .3, tom: 3 }); if (!mata) ctx.legenda('O perfume bateu aqui. Bateu mesmo.', { quem: null }); });
  cena(mata ? 4.6 : 1.4, t => {
    const a = mata ? pulso(t, 1.45, 1.55, 1.7, 1.95) : pulso(t, 0, .09, .2, .4) + pulso(t, .42, .52, .65, .9); p.pera.scale.set(1 - .32 * a, 1 + .1 * a, 1 - .32 * a); move(p.bico, 0, -.002 * a); if (!mata) return;
    const m = p.mosca, w = t * 5.2, d = lim((t - 2) / .55); m.visible = t < 4.2; move(m, seno(w) * .06 * (1 - d), (.03 + seno(t * 9) * .014) * (1 - d) - .096 * d * d, -cosseno(w) * .035 * (1 - d)); m.rotation.set(0, t < 2 ? w : 2 + d * 9, d * PI); p.asas.forEach((q, i) => { q.rotation.z = t < 2.1 ? seno(t * 120) * .7 * (i ? 1 : -1) : 0; }); m.scale.setScalar(lim((4.2 - t) * 4, .01, 1));
  }, () => { zera(p.pera, p.bico, p.mosca, p.asas); some(p.mosca); });
});

// ─── 12. creme de barbear: barba na hora ─────────────────────────────────────────────────
function barba(P) { // o que os amigos veem grudado no rosto
  const o = obra(P, 'l1_barba', 9), r = P.aleat(9);
  for (let i = 0; i < 21; i++) { const w = -1.45 + (i % 7) / 6 * 2.9, l = i / 7 | 0; o.esf('tecido', i % 3 ? '#d6d2c4' : '#c4c0b1', .026 + r() * .01, seno(w) * (.098 - l * .018), -.06 - l * .032 - cosseno(w) * .03, -.115 + cosseno(w) * (.128 - l * .008), { seg: 6 }); }
  for (const s of [-1, 1]) o.esf('tecido', '#d6d2c4', .019, s * .026, -.034, .02, { seg: 6, s: [1.5, .7, .8] }); return o.fim();
}
const creme = item({
  id: 'l1_creme', nome: 'Creme de barbear', desc: 'A lata chia sozinha, de tanta vontade.', verbo: 'Passar na cara',
  lugares: ['banheiro'], tam: { x: .062, y: .165, z: .062 }, somBate: 'metal.bate', tomBate: 6, pausa: 2200,
  modelo(P) {
    const o = obra(P, 'l1_creme', 22); o.cil('metal', '#8b8d84', .03, .006, 0, 0, 0, { seg: 12 }); o.cil('liso', '#4e6a6c', .0285, .108, 0, .005, 0, { seg: 12 }); for (const y of [.02, .1]) o.cil('liso', '#c2b99b', .0291, .006, 0, y, 0, { seg: 12 }); o.torno('metal', '#8b8d84', [[.03, .112], [.029, .118], [.017, .13], [.001, .131]], 0, 0, 0, { seg: 12 });
    for (const s of [-1, 1]) { o.esf('liso', '#c2b99b', .0085, s * .0075, .063, .0262, { seg: 7, s: [1.1, .6, .4] }); o.esf('liso', '#c2b99b', .0055, s * .0165, .066, .0222, { seg: 6, s: [1, .6, .5] }); } // um bigode de rótulo, sem nome nenhum
    const b = o.parte('valvula', 0, .13, 0); b.cil('liso', '#b9b29c', .012, .024, 0, 0, 0, { seg: 9, r1: .0105 }); b.cil('liso', '#b9b29c', .0055, .018, 0, .015, .013, { eixo: 'z', seg: 6 }); b.esf('liso', '#b9b29c', .0105, 0, .024, 0, { seg: 8, s: [1, .95, 1] });
    [[0, .148, .03, .017], [.012, .16, .034, .016], [-.012, .165, .03, .017], [.002, .182, .032, .018], [.006, .203, .034, .014], [-.002, .219, .03, .009]].forEach(([x, y, z, r], i) => o.parte('espuma[]', x, y, z).esf('tecido', i % 2 ? '#c9c5b6' : '#d6d2c4', r, 0, 0, 0, { seg: 7 })); const g = o.fim(); some(g.userData.partes.espuma); return g;
  },
}, ({ ctx, p, pecas, pensa, outros, som, em, cena, nome }, n) => {
  const k = n % 3; som({ ruido: true, f: [2600, 4300, 3500], d: 1.3, vol: .15, q: .7 }); som({ ruido: true, f: [500, 900], d: .16, vol: .2, q: 1.2, em: 1.45 });
  em(1.5, () => { ctx.noCorpo('rosto', barba(pecas), 16000); ctx.tela({ ms: 16000, forca: 1, entra: 120, sai: 700, desenha(g, w, h, t) { const cai = lim((t - 9) / 7) * 20; for (let i = 0; i < 15; i++) { const b = Math.abs(i - 7) * 1.9, y = h + 12 - b + cai + seno(t * 1.4 + i) * 1.2; g.fillStyle = i % 2 ? '#c9c5b6' : '#d6d2c4'; g.beginPath(); g.arc(i * 18 + 2, y, 17 + i * 7 % 5, 0, 7); g.fill(); } } }); });
  em(2, () => { pensa(['Papai Noel em fim de contrato.', 'Envelheci bem, até.', 'Engoli um pouco. Refrescante e errado.'][k]); outros([`${nome} apareceu de barba.`, `A barba de ${nome} cresceu de novo. Do nada.`, `${nome} está espumando. Deve ser normal.`][k]); });
  cena(3, t => { const a = pulso(t, 0, .1, 1.25, 1.4); move(p.valvula, 0, -.005 * a); p.valvula.rotation.z = seno(t * 50) * .04 * a; p.espuma.forEach((b, i) => { const q = pulso(t, .1 + i * .16, .4 + i * .18, 1.4, 1.55); b.visible = q > .02; b.scale.setScalar(Math.max(.01, q * (1 + seno(t * 12 + i) * .05))); move(b, seno(t * 7 + i * .5) * .003 * i * q); }); }, () => { zera(p.valvula, p.espuma); some(p.espuma); });
});

export const itens = [dentadura, pantufa, desentupidor, meia, papel, secador, sabonete, balanca, mascara, bolsa, perfume, creme];
export default itens;
