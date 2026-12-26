// lote5.js: doze coisas de oficina, porão, garagem e jardim. Só brincadeira: nada aqui resolve nada.
// usa() roda em todos os jogadores. Cada uso é uma cena curta em função do tempo desde o toque: quadro perdido não a entorta.
// Posição, dono e física são da base; aqui só se mexe no que fica DENTRO do grupo devolvido por cria(). Não precisa de quadro(dt).
const PI = Math.PI, M5 = {};
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), suave = t => { t = lim(t); return t * t * (3 - 2 * t); };
const pulso = (t, a, b, r = .15) => suave((t - a) / r) * (1 - suave((t - b) / r)); // sobe em a, desce em b
const arco = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * PI)); // 0, 1, 0
const agora = () => performance.now() / 1000;

/* ======================= MODELOS ======================= */
M5.mascara = P => {
  const o = new P.Obra('l5_mascara', { semente: 51, ao: false }), c = '#4d5a52', e = '#23261f';
  // casco em leque: placas em volta de meio cilindro, aberto atrás
  const n = 7, r = .115; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2.5, x = Math.sin(a) * r, z = Math.cos(a) * r * .85; o.cx('metal', i % 2 ? c : '#465249', .056, .2, .008, x, .06, z, { ry: a, ch: 0 }); o.cx('metal', '#414c44', .052, .075, .008, x * .86, 0, z * .9 - .008, { ry: a, rx: .32, ch: 0, ordem: 'YXZ' }); o.cx('metal', '#55635a', .053, .07, .008, x * .87, .252, z * .84 - .006, { ry: a, rx: -.5, ch: 0, ordem: 'YXZ' }); }
  o.anel('couro', '#3a2a1c', .098, .008, 0, .22, 0, { rx: PI / 2, seg: 10, st: 4 });
  for (const s of [-1, 1]) o.cil('couro', e, .017, .02, s * .113, .21, .028, { eixo: 'x', seg: 6 });
  o.cx('metal', e, .132, .078, .02, 0, .158, .098, { ch: 0 });
  const v = o.parte('visor', 0, .234, .112, { eixo: 'rx', de: 0, ate: -1.9 }); v.cx('metal', '#2e332c', .124, .07, .008, 0, -.072, .003, { ch: 0 }); v.cx('metal', '#3f7a4c', .098, .042, .005, 0, -.058, .008, { ch: 0 });
  // dentes pintados à mão por alguém com tempo sobrando
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .24, x = Math.sin(a) * (r + .006), z = Math.cos(a) * (r + .006) * .85 + .002; o.ext('metal', '#d2c49a', [[-.012, .017], [0, -.013], [.012, .017]], .003, x, .118, z, { ry: a }); if (i < 5) { const b = a + .12; o.ext('metal', '#d2c49a', [[-.011, -.015], [.011, -.015], [0, .013]], .003, Math.sin(b) * (r + .005), .083, Math.cos(b) * (r + .005) * .85 + .002, { ry: b }); } }
  for (const s of [-1, 1]) o.cx('metal', '#8a2f22', .05, .012, .004, s * .064, .245, .1, { ry: s * .6, rz: s * .42, ch: 0 });
  return o.fim();
};

M5.ratoeira = P => {
  const o = new P.Obra('l5_ratoeira', { semente: 52, ao: false }), f = '#8b8c84';
  o.cx('madeira', '#9a7146', .1, .016, .19, 0, 0, 0);
  o.cil('metal', '#5d5f59', .005, .092, 0, .022, 0, { eixo: 'x', seg: 6 }); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) o.anel('metal', f, .009, .0022, s * (.018 + i * .006), .023, 0, { ry: PI / 2, seg: 8, st: 4 }); o.cx('metal', '#5d5f59', .006, .016, .012, s * .045, .014, 0, { ch: 0 }); }
  // repouso: arco fechado sobre a isca; aberto: deitado para trás
  const a = o.parte('arco', 0, .023, 0, { eixo: 'rx', de: 0, ate: -PI + .06 }); for (const s of [-1, 1]) a.haste('metal', f, [s * .037, 0, 0], [s * .037, 0, .078], .0028); a.haste('metal', f, [-.037, 0, .078], [.037, 0, .078], .0032);
  o.cx('metal', '#a08c4c', .034, .003, .036, 0, .0165, .045, { ch: 0 });
  const q = o.parte('queijo', 0, .02, .045); q.ext('liso', '#d9a93c', [[-.017, 0], [.019, 0], [.019, .021], [-.017, .004]], .024, 0, 0, 0); for (const [x, y, z] of [[.008, .009, .0125], [-.004, .005, .0125], [.0195, .012, .004]]) q.esf('liso', '#8a5f1c', .0038, x, y, z, { seg: 5 });
  return o.fim();
};

M5.almotolia = P => {
  const o = new P.Obra('l5_almotolia', { semente: 53, ao: false }), c = '#8e3b24', e = '#5a5048', l = '#b09a5a';
  o.torno('metal', c, [[.0, 0], [.056, 0], [.06, .008], [.058, .05], [.034, .088], [.018, .1], [.0, .1]], 0, 0, 0, { seg: 10 }); o.torno('metal', l, [[.02, 0], [.02, .014], [.012, .02], [.0, .02]], 0, .1, 0, { seg: 8 });
  o.tubo('metal', e, [[0, .115, 0], [0, .16, .02], [0, .2, .07], [0, .215, .13]], .0055, { seg: 7, st: 6 }); o.cil('metal', l, .0075, .012, 0, .215, .128, { eixo: 'z', seg: 6 });
  o.tubo('metal', e, [[0, .105, -.016], [0, .135, -.06], [0, .09, -.092], [0, .03, -.058]], .006, { seg: 8, st: 5 });
  const g = o.parte('gatilho', 0, .125, -.02, { eixo: 'rx', de: 0, ate: -.5 }); g.cx('metal', '#77706a', .016, .006, .06, 0, -.003, -.03, { ch: 0 });
  o.cx('metal', '#c7b98c', .05, .034, .003, 0, .012, .0585, { ch: 0 }); o.txt('ÓLEO', .014, '#3a1a10', 0, .034, .0605); o.txt('E SÓ', .009, '#3a1a10', 0, .02, .0605);
  return o.fim();
};

M5.anao = P => {
  const o = new P.Obra('l5_anao', { semente: 54, ao: false }), pele = '#b78a6c', barba = '#bfb7a2', az = '#3d5566', gorro = '#8a3426';
  o.cil('liso', '#4f5a39', .078, .022, 0, 0, 0, { r1: .07, seg: 9 });
  for (const s of [-1, 1]) { o.cx('liso', '#3a2a20', .044, .036, .075, s * .03, .02, .016); o.cil('liso', '#5b4a36', .026, .04, s * .03, .05, 0, { seg: 7 }); }
  o.loft('liso', az, [{ y: .08, rx: .064, rz: .056 }, { y: .12, rx: .072, rz: .066 }, { y: .17, rx: .062, rz: .054 }, { y: .2, rx: .034, rz: .032 }], 0, 0, 0, { seg: 9 });
  o.loft('liso', '#3a2a1c', [{ y: .1, rx: .073, rz: .066 }, { y: .114, rx: .075, rz: .068 }], 0, 0, 0, { seg: 9, aberto: true }); o.cx('liso', '#b1933f', .024, .02, .008, 0, .097, .066, { ch: 0 });
  for (const s of [-1, 1]) { o.haste('liso', az, [s * .06, .175, 0], [s * .082, .13, .03], .018, { seg: 6 }); o.haste('liso', az, [s * .082, .13, .03], [s * .028, .122, .072], .016, { seg: 6 }); o.esf('liso', pele, .015, s * .02, .121, .078, { seg: 6 }); }
  const h = o.parte('cabeca', 0, .2, 0, { eixo: 'ry', de: 0, ate: PI });
  h.esf('liso', pele, .05, 0, .036, 0, { seg: 9, s: [1, .95, .95] }); h.esf('liso', '#a86a50', .014, 0, .034, .052, { seg: 6 });
  h.loft('liso', barba, [{ y: -.055, rx: .006, rz: .006, z: .05 }, { y: -.02, rx: .034, rz: .018, z: .045 }, { y: .016, rx: .05, rz: .03, z: .026 }, { y: .03, rx: .047, rz: .022, z: .014 }], 0, 0, 0, { seg: 8 }); for (const s of [-1, 1]) h.esf('liso', '#cfc8b4', .015, s * .014, .021, .053, { seg: 6, s: [1.35, .55, .7] });
  for (const s of [-1, 1]) { h.esf('liso', '#d8d2bd', .0115, s * .019, .046, .039, { seg: 6 }); h.cx('liso', barba, .023, .006, .008, s * .02, .056, .046, { rz: s * -.18, ch: 0 }); h.esf('liso', '#16120f', .0062, s * .019, .046, .048, { seg: 5 }); }
  const chapeu = (q, k) => q.loft('liso', gorro, [{ y: 0, rx: .056 * k, rz: .054 * k }, { y: .02 * k, rx: .05 * k, rz: .048 * k }, { y: .068 * k, rx: .026 * k, rz: .026 * k, z: -.008 * k }, { y: .108 * k, rx: .003 * k, rz: .003 * k, z: -.026 * k }], 0, 0, 0, { seg: k < .3 ? 6 : 8 });
  chapeu(h.parte('gorros[]', 0, .058, 0), 1);
  // debaixo do gorro mora outro menor, e debaixo do gorro dele...
  const mini = (pai, y, k) => { const m = pai.parte('minis[]', 0, y, 0), sg = k < .3 ? 5 : 7; m.esf('liso', pele, .052 * k, 0, .034 * k, 0, { seg: sg }); m.esf('liso', '#a86a50', .016 * k, 0, .034 * k, .052 * k, { seg: 5 }); m.loft('liso', barba, [{ y: -.02 * k, rx: .034 * k, rz: .018 * k, z: .04 * k }, { y: .02 * k, rx: .05 * k, rz: .03 * k, z: .026 * k }], 0, 0, 0, { seg: 6 }); for (const s of [-1, 1]) m.esf('liso', '#16120f', .009 * k, s * .019 * k, .05 * k, .046 * k, { seg: 4 }); chapeu(m.parte('gorros[]', 0, .06 * k, 0), k); return m; };
  mini(mini(h, .078, .46), .034, .2); const g = o.fim(); g.userData.partes.minis.forEach(m => { m.visible = false; }); return g;
};

M5.casinha = P => {
  const o = new P.Obra('l5_casinha', { semente: 55, ao: false }), m = 'madeira', c = '#7f8a72', t = '#6d3527', esc = '#070605', H = .13;
  o.cx(m, '#5b4632', .17, .012, .16, 0, 0, 0);
  // frente com furo redondo de verdade: dá para olhar para dentro
  const furo = Array.from({ length: 10 }, (_, i) => [Math.cos(-i * PI / 5) * .03, .1 + Math.sin(-i * PI / 5) * .03]);
  o.ext(m, c, [[-.07, .012], [.07, .012], [.07, H], [0, .195], [-.07, H]], .01, 0, 0, .06, { furos: [furo] }); o.ext(m, '#6d7862', [[-.07, .012], [.07, .012], [.07, H], [0, .195], [-.07, H]], .01, 0, 0, -.06);
  for (const s of [-1, 1]) { o.cx(m, '#75806a', .01, H - .012, .11, s * .065, .012, 0, { ch: 0 }); o.cx(m, s < 0 ? t : '#5e2d22', .115, .01, .165, s * .046, .164, 0, { rz: -s * .75, ch: 0 }); }
  o.cx('liso', esc, .118, .15, .003, 0, .013, -.045, { ch: 0 }); o.anel(m, '#4f3b29', .032, .004, 0, .1, .066, { seg: 10, st: 4 }); o.cil(m, '#8d6b45', .005, .05, 0, .05, .088, { eixo: 'z', seg: 6 });
  for (const [x, y, z, r] of [[-.05, .15, .05, .02], [.03, .185, -.03, .024], [-.062, .012, .06, .018]]) o.esf('liso', '#4c5a33', r, x, y, z, { seg: 6, s: [1.2, .45, 1] });
  for (let i = 0; i < 6; i++) o.haste('liso', '#a08a52', [-.024 + i * .01, .07 + i % 2 * .004, .058], [-.032 + i * .013, .055 - i % 3 * .008, .072], .0016, { seg: 4 });
  const e = o.parte('olho', 0, .1, .02); e.esf('liso', '#cdbf9c', .034, 0, 0, 0, { seg: 9 }); for (const [a, b] of [[.4, .5], [2.3, .45], [3.9, .5]]) e.haste('liso', '#8c3a30', [Math.cos(a) * .031, Math.sin(a) * .031, .013], [Math.cos(a) * .018, Math.sin(a) * .018, .0295], .0009, { seg: 4 });
  const i = e.parte('iris', 0, 0, 0); i.cil('liso', '#8a7a2e', .0145, .003, 0, 0, .0335, { eixo: 'z', seg: 9 }); i.cil('liso', '#0c0a08', .0068, .003, 0, 0, .0352, { eixo: 'z', seg: 7 });
  for (const s of [-1, 1]) { const p = e.parte('palpebras[]', 0, 0, 0, { eixo: 'rx', de: 0, ate: s * 1.45 }); p.esf('liso', '#6b4a3e', .0385, 0, 0, 0, { seg: 9, corte: .5, rx: s > 0 ? -.15 : PI + .15 }); }
  const g = o.fim(); g.userData.partes.olho.visible = false; return g;
};

M5.espantalho = P => {
  const o = new P.Obra('l5_espantalho', { semente: 56, ao: false }), saco = '#a08455', linha = '#2b2018', palha = '#b99a48', t = 'tecido';
  const h = o.parte('cabeca', 0, .03, 0, { eixo: 'rz', de: 0, ate: .4 });
  h.loft(t, saco, [{ y: 0, rx: .05, rz: .046 }, { y: .035, rx: .092, rz: .082 }, { y: .1, rx: .108, rz: .096 }, { y: .16, rx: .096, rz: .086 }, { y: .2, rx: .05, rz: .046 }], 0, 0, 0, { seg: 10 });
  h.cx(t, '#6c6a4a', .045, .04, .006, .058, .085, .077, { ry: .55, rz: .12, ch: 0 });
  h.cil(t, '#4a3a28', .165, .01, 0, .168, 0, { rx: .06, rz: .05, seg: 10 }); h.loft(t, '#55432e', [{ y: .172, rx: .094, rz: .086 }, { y: .225, rx: .086, rz: .078 }, { y: .285, rx: .04, rz: .03, x: .02 }], 0, 0, 0, { seg: 8 }); h.loft(t, '#6d2f22', [{ y: .176, rx: .097, rz: .089 }, { y: .196, rx: .094, rz: .086 }], 0, 0, 0, { seg: 8, aberto: true });
  for (const s of [-1, 1]) { const y = h.parte('olhos[]', s * .038, .125, .084, { eixo: 'rz', de: 0, ate: 1 }, { ry: s * .32 }); y.cil(t, s < 0 ? '#1c1a18' : '#3a2230', .0165, .006, 0, 0, .003, { eixo: 'z', seg: 8 }); for (const q of [-1, 1]) y.haste(t, '#cbbd93', [-.007, q * .007, .007], [.007, -q * .007, .007], .0016, { seg: 4 }); }
  h.ext(t, '#7a5c34', [[-.011, -.012], [.011, -.012], [0, .014]], .008, 0, .1, .098);
  // três bocas costuradas: só uma aparece por vez
  const boca = (larg, curva, abre) => { const b = h.parte('bocas[]', 0, .055, 0), pt = q => { const x = q * larg; return [x, curva * q * q, .093 - x * x * 5.4]; }, n = 6; for (let i = 0; i < n; i++) b.haste(t, linha, pt(-1 + 2 * i / n), pt(-1 + 2 * (i + 1) / n), .0024, { seg: 4 }); for (let i = 0; i <= n; i++) { const p = pt(-1 + 2 * i / n), k = abre ? .014 : .008; b.haste(t, abre ? '#cfc299' : linha, [p[0], p[1] - k, p[2] + .003], [p[0] + (abre ? 0 : .002), p[1] + k, p[2] + .003], abre ? .0036 : .0016, { seg: 4 }); } };
  boca(.036, -.004); boca(.056, .026); boca(.07, .046, true);
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, k = o.r(); o.haste(t, i % 3 ? palha : '#8f7434', [Math.cos(a) * .03, .036, Math.sin(a) * .028], [Math.cos(a) * (.055 + k * .03), .003 + k * .008, Math.sin(a) * (.05 + k * .03)], .0028, { seg: 4 }); }
  o.anel(t, '#6a5636', .046, .006, 0, .036, 0, { rx: PI / 2, seg: 10, st: 4 });
  const g = o.fim(); g.userData.partes.bocas.forEach((b, i) => { b.visible = i === 0; }); return g;
};

M5.planta = P => {
  const o = new P.Obra('l5_planta', { semente: 57, ao: false }), v = '#5a7a3a', v2 = '#40592c', dente = '#d3cb9c', boca = '#8e2f3c';
  o.torno('liso', '#8f5236', [[0, 0], [.042, 0], [.058, .07], [.066, .07], [.067, .09], [.058, .09], [.055, .078], [0, .078]], 0, 0, 0, { seg: 9 });
  o.cil('terra', '#4a3726', .054, .004, 0, .078, 0, { seg: 9 });
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + .5; o.ext('liso', i % 2 ? v : v2, [[0, 0], [.03, -.012], [.075, -.008], [.1, 0], [.075, .012], [.03, .012]], .004, Math.cos(a) * .012, .094, Math.sin(a) * .012, { rx: -PI / 2 + .15, ry: -a, ordem: 'YZX' }); }
  const c = o.parte('caule', 0, .08, 0, { eixo: 'rz', de: 0, ate: .5 }); c.tubo('liso', v2, [[0, 0, 0], [.012, .05, -.012], [-.006, .1, -.006], [0, .135, .004]], .0085, { seg: 6, st: 6 });
  const h = c.parte('cabeca', 0, .135, 0, { eixo: 'rx', de: 0, ate: -.5 });
  const J = (nome, s) => { const j = h.parte(nome, 0, .012, -.03, { eixo: 'rx', de: 0, ate: s * -.6 }); j.esf('liso', s > 0 ? v : v2, .058, 0, 0, .052, { seg: 9, corte: .5, s: [.92, .72 * s, 1.05] }); j.cil('liso', boca, .0505, .003, 0, s > 0 ? .0005 : -.0035, .052, { seg: 9, s: [.96, 1, 1.1] }); for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 3.6 + (s > 0 ? 0 : .22), x = Math.sin(a) * .049, z = .052 + Math.cos(a) * .055; j.cil('liso', dente, s > 0 ? .0006 : .0052, .024, x, s > 0 ? -.024 : 0, z, { r1: s > 0 ? .0052 : .0006, seg: 4 }); } if (s > 0) for (const q of [-1, 1]) j.esf('liso', '#8aa04a', .009, q * .02, .038, .045, { seg: 5 }); };
  J('cima', 1); J('baixo', -1); return o.fim();
};

M5.camara = P => {
  const o = new P.Obra('l5_camara', { semente: 58, ao: false });
  const a = o.parte('anel', 0, .03, 0); a.anel('couro', '#34363a', .15, .03, 0, 0, 0, { rx: PI / 2, seg: 18, st: 6 });
  for (const [t, k, w] of [[.5, '#a5482e', .05], [2.4, '#7c8a4a', .042], [4.1, '#a5482e', .036]]) a.cx('couro', k, w * .8, .006, w, Math.cos(t) * .15, .0265, Math.sin(t) * .15, { ry: -t, ch: 0 });
  const v = o.parte('valvula', -.13, .03, 0); v.cil('metal', '#a08c50', .006, .035, .012, 0, 0, { eixo: 'x', seg: 6 }); v.cil('metal', '#2a2a2a', .008, .012, .034, 0, 0, { eixo: 'x', seg: 6 });
  const g = o.fim(), pt = g.userData.partes, k = pt.anel.children.find(q => q.isMesh), p = k.geometry.attributes.position, b = p.array.slice();
  // murcha e gorda são a mesma malha: afasta cada ponto do miolo do tubo
  g.userData.incha = t => {
    const R = .15 + t * .035, gr = .34 + t * 1.5, onda = 1 - Math.min(1, t * 2.2);
    for (let i = 0; i < b.length; i += 3) { const r = Math.hypot(b[i], b[i + 2]), q = Math.atan2(b[i + 2], b[i]), rr = R + (r - .15) * (.75 + t * 1.55) + onda * Math.sin(q * 3 + .7) * .016; p.array[i] = Math.cos(q) * rr; p.array[i + 1] = b[i + 1] * gr + onda * (1 + Math.sin(q * 5)) * .003; p.array[i + 2] = Math.sin(q) * rr; }
    p.needsUpdate = true; pt.anel.position.y = pt.valvula.position.y = .03 * gr - .03; pt.valvula.position.x = -t * .006;
  };
  k.geometry.boundingSphere.radius = .3; k.geometry.boundingBox = null; g.userData.incha(0); return g;
};

M5.mangueira = P => {
  const o = new P.Obra('l5_mangueira', { semente: 59, ao: false }), v = '#4c6b3c', w = '#445f36', v2 = '#8a8c40', la = '#a5853e';
  for (let i = 0; i < 3; i++) o.anel('liso', i === 1 ? w : v, .118 - i * .017, .0155, (i % 2) * .006, .0155 + i * .023, 0, { rx: PI / 2, seg: 14, st: 5 });
  for (let i = 0; i < 9; i++) { const a = i * .698, k = i % 3; o.cx('liso', v2, .012, .006, .02, Math.cos(a) * (.118 - k * .017) + (k % 2) * .006, .0275 + k * .023, Math.sin(a) * (.118 - k * .017), { ry: -a, ch: 0 }); }
  let p = o; const L = .046; for (let i = 0; i < 6; i++) { const q = p.parte('pescoco[]', 0, i ? L : .09, i ? 0 : -.05, { eixo: 'rx', de: 0, ate: .3 }); q.cil('liso', i % 2 ? w : v, .0155, L + .006, 0, 0, 0, { seg: 6 }); q.cx('liso', v2, .013, .014, .004, 0, L * .4, -.0145, { ch: 0 }); p = q; }
  const h = p.parte('cabeca', 0, L, 0, { eixo: 'rx', de: 0, ate: 1.25 }); h.torno('metal', la, [[0, 0], [.019, 0], [.022, .014], [.021, .034], [.013, .046], [.0105, .076], [.013, .082], [.006, .082], [0, .074]], 0, 0, 0, { seg: 8 }); for (let i = 0; i < 6; i++) h.cx('metal', '#7d632b', .004, .018, .003, Math.sin(i * 1.047) * .0215, .015, Math.cos(i * 1.047) * .0215, { ry: i * 1.047, ch: 0 });
  for (const s of [-1, 1]) { h.cil('liso', '#d6cfb4', .0095, .005, s * .0145, .04, -.0195, { eixo: 'z', seg: 8, ry: s * .45 }); h.esf('liso', '#14110e', .0048, s * .016, .042, -.0225, { seg: 5 }); }
  const l = h.parte('lingua', 0, .078, 0, { eixo: 'sy', de: .01, ate: 1 }); l.cx('liso', '#97343a', .007, .034, .002, 0, 0, 0, { ch: 0 }); for (const s of [-1, 1]) l.cx('liso', '#97343a', .004, .018, .002, s * .005, .032, 0, { rz: -s * .45, ch: 0 });
  const g = o.fim(), q = g.userData.partes, EM_PE = [-.5, -.25, .1, .25, .2, .1]; q.lingua.visible = false;
  g.userData.ergue = (t, bal = 0) => { q.pescoco.forEach((s, i) => { s.rotation.x = (i ? 0 : 1.45) * (1 - t) + EM_PE[i] * t; s.rotation.z = (1 - t) * (i ? -.5 : -.1) + bal * Math.sin(i * .9 + 1) * .22; }); q.cabeca.rotation.x = 1.25 * t; }; // 0 enrolada, 1 em pé
  g.userData.ergue(0); return g;
};

M5.pato = P => {
  const o = new P.Obra('l5_pato', { semente: 60, ao: false }), m = 'madeira';
  o.cil(m, '#6b4c30', .05, .016, 0, 0, 0, { seg: 8 }); o.cil(m, '#7d5b3a', .007, .1, 0, .014, 0, { seg: 6 });
  const c = o.parte('corpo', 0, .1, 0, { eixo: 'ry', de: 0, ate: 2 * PI });
  // perfil recortado em tábua: bico para +Z
  c.ext(m, '#c2b58c', [[-.13, .075], [-.1, .03], [-.05, .004], [.03, 0], [.075, .025], [.08, .06], [.045, .082], [-.03, .07], [-.08, .066]], .036, 0, 0, 0, { ry: -PI / 2, ch: .004 });
  c.ext(m, '#35604f', [[.036, .062], [.085, .056], [.094, .1], [.11, .118], [.104, .15], [.078, .162], [.052, .148], [.046, .11]], .034, 0, 0, 0, { ry: -PI / 2, ch: .004 }); c.ext(m, '#c07a2c', [[.1, .108], [.152, .112], [.158, .122], [.1, .134]], .024, 0, 0, 0, { ry: -PI / 2 });
  c.cx(m, '#d8cfae', .04, .008, .05, 0, .058, .062, { rx: .1, ch: 0 }); for (const s of [-1, 1]) { c.cil(m, '#e0d8ba', .0105, .003, s * .0185, .134, .083, { eixo: 'x', seg: 8 }); c.cil(m, '#17130f', .005, .003, s * .0208, .132 + s * .003, .086 - s * .002, { eixo: 'x', seg: 6 }); }
  for (const s of [-1, 1]) { const w = c.parte('asas[]', s * .026, .048, -.012, { eixo: 'rx', de: 0, ate: 2 * PI }); w.cil(m, '#4a3826', .009, .022, 0, 0, 0, { eixo: 'x', seg: 6 }); for (const q of [-1, 1]) w.ext(m, q > 0 ? '#8d3b2c' : '#c9bd95', [[-.008, 0], [.008, 0], [.021, .085], [.012, .108], [-.016, .1]], .005, s * .008, 0, 0, { ry: PI / 2 + s * q * .45, rx: q > 0 ? 0 : PI }); }
  return o.fim();
};

M5.galocha = P => {
  const o = new P.Obra('l5_galocha', { semente: 61, ao: false }), c = '#8a7a2c', s = '#2c2a22', d = '#6a5d22', l = 'liso';
  const b = o.parte('bota', 0, 0, .13, { eixo: 'rx', de: 0, ate: 1.9 }); // tomba apoiada no bico
  b.em(0, 0, -.13, () => {
    b.loft(l, s, [{ y: 0, rx: .046, rz: .125, z: .03, q: .8 }, { y: .018, rx: .048, rz: .128, z: .03, q: .8 }], 0, 0, 0, { seg: 12 });
    b.loft(l, c, [{ y: .017, rx: .044, rz: .122, z: .03, q: .85 }, { y: .055, rx: .045, rz: .112, z: .022, q: .85 }, { y: .09, rx: .042, rz: .078, z: -.012 }, { y: .12, rx: .041, rz: .056, z: -.034 }, { y: .2, rx: .046, rz: .058, z: -.036 }, { y: .275, rx: .053, rz: .064, z: -.036 }], 0, 0, 0, { seg: 12, aberto: true });
    b.loft(l, d, [{ y: .262, rx: .056, rz: .067, z: -.036 }, { y: .28, rx: .056, rz: .067, z: -.036 }, { y: .2801, rx: .047, rz: .057, z: -.036 }, { y: .23, rx: .043, rz: .054, z: -.036 }], 0, 0, 0, { seg: 12, aberto: true });
    b.cil(l, '#15140f', .045, .003, 0, .235, -.036, { seg: 12, s: [1, 1, 1.25] }); b.cx(l, '#b5a765', .003, .05, .024, .049, .18, -.036, { ch: 0 });
  });
  const f = o.parte('sapo', 0, 0, 0), v = '#5b7440', v2 = '#8d9a5c'; f.esf(l, v, .03, 0, .026, 0, { seg: 8, s: [1, .78, 1.15] }); f.esf(l, v2, .026, 0, .017, .006, { seg: 7, s: [1, .6, 1.1] }); f.cx(l, '#2c3320', .04, .0025, .004, 0, .024, .031, { ch: 0 });
  for (const q of [-1, 1]) { f.esf(l, v, .0115, q * .015, .047, .014, { seg: 6 }); f.esf(l, '#c9a23a', .008, q * .0185, .049, .0185, { seg: 6 }); f.cx(l, '#14110c', .008, .0025, .003, q * .02, .048, .026, { ry: q * .4, ch: 0 }); f.esf(l, '#4b6135', .017, q * .027, .015, -.016, { seg: 6, s: [.7, .8, 1.4] }); f.cx(l, '#4b6135', .014, .005, .034, q * .034, 0, -.004, { ry: q * .4, ch: 0 }); f.haste(l, v, [q * .02, .02, .02], [q * .026, .003, .032], .005, { seg: 5 }); }
  const g = o.fim(); g.userData.partes.sapo.visible = false; return g;
};

M5.minhocas = P => {
  const o = new P.Obra('l5_minhocas', { semente: 62, ao: false }), l = '#8b8d86';
  o.cil('metal', l, .046, .1, 0, 0, 0, { seg: 11 }); for (const y of [.002, .098]) o.anel('metal', '#a3a59c', .046, .0032, 0, y, 0, { rx: PI / 2, seg: 11, st: 4 });
  o.cil('metal', '#a34f36', .0472, .062, 0, .02, 0, { seg: 11, aberto: true }); o.cil('metal', '#d3c591', .0476, .03, 0, .034, 0, { seg: 11, aberto: true }); o.txt('PÊSSEGO', .0125, '#5a2a1c', 0, .049, .0485); o.cil('liso', '#4b3524', .042, .004, 0, .098, 0, { seg: 10 });
  const t = o.parte('tampa', 0, .103, -.046, { eixo: 'rx', de: 0, ate: -1.75 }); t.cil('metal', '#9b9d94', .046, .003, 0, 0, .046, { seg: 11 }); t.anel('metal', '#77796f', .026, .002, 0, .003, .046, { rx: PI / 2, seg: 9, st: 4 });
  const cor = ['#b0675a', '#a0584f', '#bb7768', '#96504a', '#a96a55'], L = .017;
  for (let i = 0; i < 5; i++) { const a = i * 1.257, k = i ? .026 : 0, S = o.parte('minhocas[]', Math.cos(a) * k, .1, Math.sin(a) * k); let p = S; for (let j = 0; j < 4; j++) { const q = p.parte('gomos' + i + '[]', 0, j ? L : 0, 0); q.cil('liso', j === 2 ? '#d09484' : cor[i], .0055 - j * .0003, L + .003, 0, 0, 0, { seg: 5 }); if (j === 3) { q.esf('liso', cor[i], .0055, 0, L + .002, 0, { seg: 5 }); for (const s of [-1, 1]) q.esf('liso', '#14100e', .0019, s * .0028, L + .004, .0044, { seg: 4 }); } p = q; } }
  const g = o.fim(); g.userData.partes.minhocas.forEach(m => { m.visible = false; }); return g;
};

/* ======================= MOTORZINHO DAS CENAS ======================= */
const topo = o => { while (o.parent) o = o.parent; return o; };
/** cria(): o modelo vai dentro de um grupo de fora, que é o que a base move. */
const monta = (id, tam) => (P, THREE) => {
  const g = M5[id](P), O = new THREE.Group(); O.name = g.name; O.add(g);
  Object.assign(O.userData, { partes: g.userData.partes, tam: { ...tam }, peca: g.userData.peca, l5: { P, THREE, g, n: 0, cena: null } }); return O;
};
function achaGrupo(item) { // a base pode mandar o grupo, a alça ou algo que o contenha
  for (const o of [item, item?.grupo, item?.g, item?.obj, item?.objeto, item?.modelo, item?.malha]) if (o?.isObject3D) { let r = null; o.traverse(q => { if (!r && q.userData.l5) r = q; }); if (r) return r; } return null;
}
const souEu = (ctx, info) => info?.eu ?? (info?.quem == null || (info.quem.id ?? info.quem) === ctx?.rede?.eu);

/** Lascas, gotas, palha: poucas, somem sozinhas e param no piso (y=0) da sala. */
function pedacos(v, { n = 8, cor = ['#888888'], tam = .008, de = [0, 0, 0], vel = [0, 1, 0], abre = .6, dura = 1.2, cai = 6, mat = 'fosco' }) {
  const { THREE, P, g } = v, raiz = topo(g); if (!raiz.isScene) return null;
  g.updateWorldMatrix(true, false); const q = g.getWorldQuaternion(new THREE.Quaternion()), p0 = g.localToWorld(new THREE.Vector3(...de)), v0 = new THREE.Vector3(...vel).applyQuaternion(q), G = new THREE.Group(), L = [];
  G.position.copy(p0); G.userData.solto = true; const s = () => (Math.random() - .5) * 2 * abre;
  for (let i = 0; i < n; i++) { const o = new P.Obra('l5_pedaco', { ao: false }); o.cx(mat, cor[i % cor.length], tam, tam * .6, tam * 1.4, 0, -tam * .3, 0, { ch: 0 }); const m = o.fim(); m.traverse(k => { k.raycast = () => {}; k.castShadow = false; }); L.push([m, v0.x + s(), v0.y + s() * .5, v0.z + s(), Math.random() * 9]); G.add(m); }
  raiz.add(G);
  return { dura, anda(t) { for (const [m, a, b, c, w] of L) { m.position.set(a * t, Math.max(b * t - cai * t * t / 2, .004 - p0.y), c * t); m.rotation.set(w * t, w, w * t * .7); m.scale.setScalar(Math.max(.001, 1 - suave((t - dura * .7) / (dura * .3)))); } }, fim() { G.removeFromParent(); P.descarta(G); } };
}

/** usa(): a cena recebe (c, v, partes, extras) e devolve {dura, anda(t), fim()}. Usar de novo no meio encerra a anterior. */
const encena = faz => (ctx, item, info) => {
  const O = achaGrupo(item); if (!O) return; const v = O.userData.l5; v.cena?.encerra(); v.n = Number.isInteger(info?.n) ? info.n + 1 : v.n + 1; v.g.position.set(0, 0, 0); v.g.rotation.set(0, 0, 0);
  const eu = souEu(ctx, info), t0 = agora(), fila = [], soltos = [];
  const perto = () => { const c = ctx.motor?.camera; if (!c) return true; const a = c.matrixWorld.elements, b = O.matrixWorld.elements; return Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) < 6; };
  const c = {
    eu, ctx, n: Math.max(1, v.n),
    som(nome, op = {}) { try { ctx.audio?.toca?.(nome, { pos: v.g, ...op }); } catch { /* som nunca derruba a brincadeira */ } },
    diz(texto, ms = 2800) { if (eu) ctx.ui?.legenda?.(null, texto, ms); },       // só quem usou
    outros(texto, ms = 2800) { if (!eu && perto()) ctx.ui?.legenda?.(null, texto, ms); }, // só quem está vendo
    em(t, fn) { fila.push([t, fn]); },
    solta(op) { const p = pedacos(v, op); if (p) soltos.push([p, agora() - t0]); },
  };
  const cena = faz(c, v, v.g.userData.partes, v.g.userData); let acabou = false, desliga = null;
  const termina = () => { if (acabou) return; acabou = true; fila.length = 0; cena.fim?.(); v.g.position.set(0, 0, 0); v.g.rotation.set(0, 0, 0); if (v.cena === eta) v.cena = null; };
  const quadro = () => {
    const t = agora() - t0, fora = !O.parent; for (let i = 0; i < fila.length;) { if (!fora && t >= fila[i][0]) fila.splice(i, 1)[0][1](); else i++; }
    for (let i = soltos.length; i--;) { const [p, ini] = soltos[i], k = t - ini; if (fora || k >= p.dura) { p.fim(); soltos.splice(i, 1); } else p.anda(k); }
    if (!acabou) { if (fora || t >= cena.dura) termina(); else cena.anda?.(t); }
    if (acabou && !soltos.length) { desliga?.(); desliga = null; }
  };
  const eta = v.cena = { encerra: termina }; desliga = ctx.motor?.on?.('quadro', quadro) || null; if (desliga) quadro(); else termina();
};

// visor da máscara: só para quem vestiu, atrás da interface e das leituras
function visor() {
  if (typeof document === 'undefined') return null;
  const d = document.createElement('div'), j = document.createElement('div'), b = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.dataset.l5 = 'visor';
  d.style.cssText = 'position:fixed;inset:0;z-index:5;pointer-events:none;overflow:hidden;transform:translateY(-100%)';
  j.style.cssText = 'position:absolute;left:14%;right:14%;top:27%;height:40%;border:10px solid #1d211b;border-radius:14px;background:rgba(40,120,60,.34);box-shadow:0 0 0 200vmax #0c0e0b';
  b.style.cssText = 'position:absolute;left:52%;top:18%;width:34%;height:74%;opacity:0;background:radial-gradient(ellipse,rgba(196,214,200,.8),rgba(196,214,200,.45) 45%,transparent 70%)';
  j.append(b); d.append(j); (document.querySelector('.itens-telas') || document.body).append(d); // ali some junto quando a sala sai
  return { poe(k, bafo) { d.style.transform = `translateY(${-100 * (1 - k)}%)`; b.style.opacity = bafo; }, tira() { d.remove(); } };
}

/* ======================= CENAS ======================= */
const vez = (c, l) => l[(c.n - 1) % l.length];

const C = {
  // a cada duas vezes, o vidro embaça. Do lado de fora.
  mascara: encena((c, v, p) => {
    const bafo = c.n % 2 === 0, d = bafo ? 8.5 : 6.5, tela = c.eu ? visor() : null; c.som('metal.bate', { vol: .35, tom: 5 });
    if (bafo) { c.em(3.4, () => c.diz('Ué, embaçou. Peraí que eu limpo.')); c.em(6, () => c.diz('Tá embaçado do lado de fora.', 3000)); } else c.em(.5, () => c.diz(vez({ n: (c.n + 1) / 2 }, ['Nossa, que bafo. Quem usou isso aqui antes tava morto por dentro.', 'Não enxergo porra nenhuma, mas tô me achando.'])));
    c.outros('A dentadura pintada até combinou.'); c.em(d - .35, () => c.som('metal.bate', { vol: .25, tom: 8 }));
    return { dura: d, anda(t) { const sai = suave((t - d + .5) / .4), k = suave(t / .3) * (1 - sai); p.visor.rotation.x = -1.9 * (t < .35 ? 1 - suave(t / .3) : Math.sin(sai * PI)); v.g.rotation.z = Math.sin(t * 2.2) * .03 * k; tela?.poe(c.ctx.motor?.jogador?.travado ? 0 : k, bafo ? lim(Math.max(0, arco(t, 1.6, 3.2), arco(t, 2.6, 5) * 1.1, arco(t, 4.2, 8.4) * 1.4)) : 0); }, fim() { p.visor.rotation.x = 0; tela?.tira(); } };
  }),

  ratoeira: encena((c, v, p) => {
    const aberto = -PI + .06;
    if (c.n % 2) { // arma
      c.som('metal.range', { vol: .4, tom: 7 }); c.em(.55, () => c.som('botao', { vol: .5 })); c.em(.7, () => c.diz(vez({ n: (c.n + 1) / 2 }, ['Armei. Não sei por que eu armei.', 'De novo. Eu não aprendo.'])));
      return { dura: .8, anda(t) { p.arco.rotation.x = aberto * suave(t / .55) + (t > .6 ? Math.sin(t * 60) * .02 : 0); }, fim() { p.arco.rotation.x = aberto; } };
    }
    c.som('metal.bate', { vol: .6, tom: 6 }); c.em(.05, () => c.solta({ n: 4, cor: ['#d9a93c', '#b98a2a'], tam: .007, de: [0, .03, .05], vel: [0, 1.6, .5], abre: .7 }));
    c.em(.62, () => c.som('item.larga', { vol: .5 })); c.em(.95, () => c.som('item.larga', { vol: .25, tom: 3 }));
    c.em(.3, () => { c.diz(vez({ n: c.n / 2 }, ['AI, CARALHO!', 'Filha da puta! Quase leva meu dedo.', 'Hoje não, desgraçada.'])); c.outros('A ratoeira pulou. Alguém gritou fino.'); });
    return { dura: 1.4, anda(t) { p.arco.rotation.x = aberto * (1 - lim(t / .05)); const a = lim(t / .6), b = lim((t - .6) / .35); v.g.position.y = .34 * 4 * a * (1 - a) + .07 * 4 * b * (1 - b); v.g.rotation.x = -2 * PI * suave(a); v.g.rotation.z = Math.sin(b * PI) * .25; p.queijo.position.y = .5 * Math.max(0, t * 3 - t * t * 3.4); p.queijo.rotation.z = t < .882 ? t * 14 : 0; }, fim() { p.arco.rotation.x = p.queijo.position.y = p.queijo.rotation.z = 0; } };
  }),

  almotolia: encena((c, v, p) => {
    c.som('botao', { vol: .4, tom: -4 }); c.em(.3, () => c.som('botao', { vol: .4, tom: -6 })); const gota = () => c.solta({ n: 5, cor: ['#2b2412', '#4a3d18'], tam: .009, de: [0, .215, .14], vel: [0, .5, .9], abre: .22, dura: 1.6 }); c.em(.12, gota); c.em(.42, gota);
    c.em(.8, () => c.som('madeira.range', { vol: .25, tom: 16 })); c.em(1, () => { c.diz(vez(c, ['Opa. Opa, opa, opa.', 'Vem cá, sua ensebada.', 'Tá, essa calça já era.'])); c.outros('A latinha tá dando uma surra em quem segurou.'); });
    c.em(2, () => c.som('item.larga', { vol: .35, tom: 4 }));
    // depois de espremer, escapa e patina sozinha até voltar
    return { dura: 2.3, anda(t) { p.gatilho.rotation.x = -.5 * Math.max(pulso(t, 0, .14, .08), pulso(t, .3, .44, .08)); const k = lim((t - .75) / 1.35), e = Math.sin(k * PI); v.g.position.set(Math.sin(k * PI * 2) * .13, 0, e * .16); v.g.rotation.y = suave(k) * PI * 4; v.g.rotation.z = Math.sin(k * PI * 6) * .22 * (1 - k); }, fim() { p.gatilho.rotation.x = 0; } };
  }),

  anao: encena((c, v, p) => {
    const [g0, g1, g2] = p.gorros, d = 6.2; c.som('pedra.arrasta', { vol: .15, tom: 12 }); c.em(1.5, () => c.som('pedra.arrasta', { vol: .1, tom: 18 })); c.em(5.75, () => c.som('item.larga', { vol: .3, tom: 5 }));
    c.em(.8, () => c.diz(vez(c, ['Tem outro embaixo.', 'Continua todo mundo aí?']))); c.em(2.6, () => { c.diz(vez(c, ['Ah, vai se foder. Tem outro.', 'E o pequenininho? Tá aí também.'])); c.outros('Tem um anão dentro do anão dentro do anão.'); }); c.em(4.3, () => c.diz(vez(c, ['Fecha, fecha. Tão me olhando.', 'Tá bom, desculpa. Boa noite pra vocês.'])));
    return { dura: d, anda(t) {
      const a = pulso(t, .1, 5.1, .6), b = pulso(t, 1.5, 4.7, .5), e = pulso(t, 2.9, 4.4, .2) * Math.abs(Math.sin(t * 9));
      g0.position.set(0, a * .16, -a * .05); g0.rotation.x = -.5 * a; p.minis[0].visible = a > .3; p.minis[0].scale.setScalar(Math.max(.01, suave((a - .3) / .5)));
      g1.position.set(0, b * .062, -b * .02); g1.rotation.x = -.5 * b; p.minis[1].visible = b > .3; p.minis[1].scale.setScalar(Math.max(.01, suave((b - .3) / .5)));
      g2.position.y = e * .022; p.minis[0].rotation.y = Math.sin(t * 2.4) * .5 * a; p.minis[1].rotation.y = -Math.sin(t * 4) * .7;
    }, fim() { for (const q of p.gorros) { q.position.set(0, 0, 0); q.rotation.set(0, 0, 0); } for (const m of p.minis) { m.visible = false; m.scale.setScalar(1); m.rotation.y = 0; } } };
  }),

  // espia de volta. O olho segue a câmera de cada jogador.
  casinha: encena((c, v, p) => {
    const tarde = c.n % 3 === 0, ini = tarde ? .05 : 1.7, d = 6; if (!tarde) c.em(.2, () => c.diz(vez(c, ['Só tem palha.', 'Tá vazia agora.', '']))); else c.som('arranha', { vol: .2, tom: 4 });
    c.em(ini, () => c.som('arranha', { vol: .25, tom: 6 })); c.em(ini + 1.1, () => { c.diz(vez(c, ['Não era passarinho.', 'Voltou. Puta que pariu, voltou.', 'Ele já tava me esperando.']), 3200); c.outros('Tem um olho na casinha. Grande demais pra casinha.', 3200); }); c.em(d - .5, () => c.som('pancada', { vol: .3, tom: 9 }));
    const alvo = new v.THREE.Vector3(); return { dura: d, anda(t) {
      const k = pulso(t, ini, d - .6, .4); p.olho.visible = k > .02; if (!p.olho.visible) return; p.olho.position.set((1 - k) * -.03, 0, (1 - k) * -.02 + k * .012);
      const cam = c.ctx.motor?.camera; if (cam) { v.g.worldToLocal(alvo.setFromMatrixPosition(cam.matrixWorld)); const treme = Math.sin(t * 31) > .93 ? .1 : 0; p.iris.rotation.y = lim(Math.atan2(alvo.x, Math.max(.05, alvo.z)), -.5, .5) + treme; p.iris.rotation.x = lim(-Math.atan2(alvo.y - .1, Math.hypot(alvo.x, alvo.z)), -.45, .45); }
      const f = t < ini + .5 ? 0 : Math.max(arco(t, ini + 1.7, ini + 1.95), arco(t, ini + 2.6, ini + 2.8), suave((t - d + .75) / .15)); p.palpebras.forEach((q, i) => { q.rotation.x = (i ? 1 : -1) * 1.15 * (1 - f); });
      v.g.position.x = Math.sin(t * 70) * .004 * pulso(t, d - .5, d - .3, .05);
    }, fim() { p.olho.visible = false; p.olho.position.set(0, 0, 0); } };
  }),

  espantalho: encena((c, v, p) => {
    const e = c.n % 4, b = [0, 0, 1, 2][e]; c.som('papel', { vol: .4, tom: -5 });
    c.em(.15, () => c.solta({ n: 9, cor: ['#b99a48', '#8f7434', '#cdb163'], tam: .012, de: [0, .04, .04], vel: [0, .5, .5], abre: .5, cai: 2.4, dura: 1.6, mat: 'tecido' }));
    c.em(.3, () => p.bocas.forEach((m, i) => { m.visible = i === b; }));
    c.em(.8, () => { c.diz(['Voltou ao normal. Vou fingir que não vi.', 'Fofinho.', 'Ele tava sorrindo antes?', 'Esses dentes não tavam aí. Não tavam.'][e], 3000); if (e === 3) c.outros('O espantalho tá com dente.'); });
    return { dura: 1.5, anda(t) { const k = arco(t, 0, .45); p.cabeca.scale.set(1 + k * .14, 1 - k * .22, 1 + k * .1); const w = suave((t - .5) / .9); p.cabeca.rotation.z = e === 3 ? .4 * w : (e === 0 && c.n > 1 ? .4 * (1 - w) : 0); p.olhos.forEach((o, i) => { o.rotation.z = e === 3 ? w * (i ? 1.2 : -1.2) : 0; }); }, fim() { p.cabeca.scale.set(1, 1, 1); p.cabeca.rotation.z = e === 3 ? .4 : 0; p.olhos.forEach((o, i) => { o.rotation.z = e === 3 ? (i ? 1.2 : -1.2) : 0; }); p.bocas.forEach((m, i) => { m.visible = i === b; }); } };
  }),

  planta: encena((c, v, p) => {
    const arrota = c.n % 3 === 0; c.em(.62, () => c.som('livro.fecha', { vol: .6, tom: 5 })); c.em(.95, () => c.som('livro.fecha', { vol: .4, tom: 7 }));
    if (arrota) c.em(2, () => { c.som('cadeira.range', { vol: .4, tom: -14 }); c.solta({ n: 6, cor: ['#8aa04a', '#5a7a3a'], tam: .008, de: [0, .24, .08], vel: [0, .9, .7], abre: .3, cai: 1, dura: 1.2 }); });
    c.em(arrota ? 2.3 : 1.1, () => { c.diz(vez(c, ['Ela mordeu! A planta me mordeu!', 'Deixa eu ver... tá, os dedos vieram todos.', 'Arrotou na minha cara. Que nojo, velho.'])); c.outros(arrota ? 'A planta arrotou.' : 'A planta mordeu alguém. Bem feito.'); });
    return { dura: arrota ? 3 : 1.8, anda(t) { const m = t < .5 ? suave(t / .35) : t < .62 ? 1 - lim((t - .5) / .1) : t < .95 ? .7 * arco(t, .62, .95) : arrota ? .9 * pulso(t, 1.95, 2.5, .1) : 0; p.cima.rotation.x = -.75 * m; p.baixo.rotation.x = .6 * m; const bote = pulso(t, .42, .75, .14); p.caule.rotation.x = -.3 * pulso(t, 0, .4, .2) + .6 * bote; p.caule.rotation.z = Math.sin(t * 5) * .1; p.cabeca.rotation.x = -.45 * bote - (arrota ? .5 * pulso(t, 1.8, 2.5, .15) : 0); }, fim() { p.cima.rotation.x = p.baixo.rotation.x = p.caule.rotation.x = p.caule.rotation.z = p.cabeca.rotation.x = 0; } };
  }),

  camara: encena((c, v, p, u) => {
    const e = (c.n - 1) % 4;
    if (e < 3) { const de = e / 3, ate = (e + 1) / 3; c.som('vento', { vol: .25, tom: 6 }); c.em(.75, () => c.diz(['Fuuuu... ai, minha cabeça.', 'Gosto de pneu. Lógico que tem gosto de pneu.', 'Cabe mais um sopro? Cabe.'][e])); return { dura: 1, anda(t) { u.incha(de + (ate - de) * suave(t / .7) + (e === 2 ? Math.sin(t * 40) * .015 : 0)); }, fim() { u.incha(ate); } }; }
    // passou do ponto: sai voando e se esvazia
    c.som('vento', { vol: .6, tom: 12 }); c.em(.15, () => { c.diz('Não cabia!'); c.outros('Abaixa!'); }); for (const t of [.2, .6, 1, 1.4]) c.em(t, () => c.solta({ n: 2, cor: ['#a5482e', '#7c8a4a'], tam: .012, vel: [0, .4, 0], dura: .8 })); c.em(2.3, () => c.som('item.larga', { vol: .5, tom: -5 }));
    return { dura: 2.6, anda(t) { const k = lim(t / 2.2), r = Math.sin(k * PI) * .55, a = k * PI * 5; u.incha(1 - k); v.g.position.set(Math.cos(a) * r, Math.sin(k * PI) * .75 + Math.abs(Math.sin(t * 9)) * .1 * (1 - k), Math.sin(a) * r); v.g.rotation.set(Math.sin(t * 11) * (1 - k), a * 1.2, Math.sin(t * 9) * (1 - k)); }, fim() { u.incha(0); } };
  }),

  mangueira: encena((c, v, p, u) => {
    c.som('madeira.range', { vol: .15, tom: 12 }); c.em(1.1, () => c.som('vento', { vol: .3, tom: 14 })); c.em(2.2, () => { c.som('agua.pinga', { vol: .7 }); c.solta({ n: 10, cor: ['#6d8790', '#8fa6aa'], tam: .008, de: [0, .34, .16], vel: [0, .7, 1.7], abre: .3, dura: 1.1 }); });
    c.em(1, () => c.diz(vez(c, ['Eita, eita, calma, bicho.', 'Vai, vem então, quero ver.', 'Olha ela se achando.']), 1100)); c.em(2.4, () => { c.diz(vez(c, ['Cuspiu em mim!', 'Tá. Ela veio.', 'Água velha na boca. Que delícia.'])); c.outros('A mangueira cuspiu em alguém.'); });
    return { dura: 4, anda(t) { const k = suave(t / .9) * (1 - suave((t - 3.1) / .8)); u.ergue(k, k * Math.sin(t * 3.2)); p.lingua.visible = t > 1 && t < 2 && Math.sin(t * 16) > 0; p.cabeca.rotation.x -= .4 * pulso(t, 1.9, 2.15, .1); }, fim() { u.ergue(0); p.lingua.visible = false; } };
  }),

  pato: encena((c, v, p) => {
    c.som('manivela', { vol: .35, tom: 4 }); c.em(.9, () => c.som('vento', { vol: .35, tom: 8 })); c.em(3.25, () => c.som('item.larga', { vol: .5, tom: 2 }));
    c.em(1.5, () => { c.diz(vez(c, ['Ele voa! Gente, ele voa!', 'Vai, meu filho, foge daqui.', 'Me leva junto, porra.'])); c.outros('O pato tá voando.'); }); c.em(3.4, () => c.diz(vez(c, ['Voava.', 'Voltou. Burro.', 'É, eu também não ia longe.']), 2200));
    return { dura: 4.2, anda(t) { const giro = t < 3.2 ? 24 * t * lim(t / 1.4) : 76.8 + 8 * (1 - Math.exp(-(t - 3.2) * 3)); p.asas.forEach((w, i) => { w.rotation.x = i ? giro : -giro; }); const k = lim((t - .9) / 2.35), h = Math.sin(k * PI); v.g.position.set(Math.sin(k * 2 * PI) * .16, .55 * h, (1 - Math.cos(k * 2 * PI)) * .1); v.g.rotation.y = suave(k) * 2 * PI; v.g.rotation.x = .25 * h; const q = lim((t - 3.25) / .7); v.g.rotation.z = Math.sin(t * 8) * .06 * h + Math.sin(q * PI * 5) * .12 * (1 - q); }, fim() { p.asas.forEach(w => { w.rotation.x = 0; }); } };
  }),

  galocha: encena((c, v, p) => {
    const S = p.sapo, boca = [0, .06, .42], pts = [boca, [.1, 0, .56], [.24, 0, .42], [.2, 0, .2]], ini = 1; c.som('item.pega', { vol: .3, tom: -6 });
    c.em(.55, () => { c.som('agua.pinga', { vol: .8, tom: -3 }); c.solta({ n: 9, cor: ['#5c6a5c', '#77816a'], tam: .009, de: [0, .08, .42], vel: [0, .1, .6], abre: .3, dura: 1 }); });
    for (let i = 0; i < 3; i++) c.em(ini + .35 + i * .55, () => c.som('agua.pinga', { vol: .5, tom: -5 })); c.em(ini + 1.8, () => c.som('cadeira.range', { vol: .3, tom: 8 }));
    c.em(ini + .3, () => c.outros('Saiu um sapo da galocha.')); c.em(ini + 1.7, () => c.diz(vez(c, ['Opa, foi mal. Não sabia que tinha gente.', 'Que cara feia é essa? A bota nem é sua.', 'Tá, tá, já vou embora.'])));
    c.em(4.35, () => c.som('item.larga', { vol: .3, tom: -4 }));
    return { dura: 4.5, anda(t) {
      p.bota.rotation.x = 1.9 * suave(t / .5) * (1 - suave((t - 4) / .35)); const s = t - ini; S.visible = s > 0 && s < 2.95; if (!S.visible) return;
      const i = Math.floor(s / .55), volta = lim((s - 2.4) / .5); let a, b, k; if (i < 3) { a = pts[i]; b = pts[i + 1]; k = lim((s - i * .55) / .38); } else { a = pts[3]; b = boca; k = volta; }
      const alto = 4 * k * (1 - k) * (i < 3 ? .13 : .2); S.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + alto, a[2] + (b[2] - a[2]) * k); if (k > 0 && k < 1) S.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]); else if (i >= 3) S.rotation.y = 0; const papo = i >= 3 && !volta ? Math.abs(Math.sin(s * 9)) * .16 : 0; S.scale.set(1 + papo, 1 + alto * 1.5, 1 + papo);
    }, fim() { p.bota.rotation.x = 0; S.visible = false; S.scale.set(1, 1, 1); } };
  }),

  minhocas: encena((c, v, p) => {
    c.som('metal.range', { vol: .25, tom: 10 }); c.em(.5, () => c.diz(vez(c, ['Isso não é pêssego, não.', 'Lá vem elas.', 'Vai, a do meio. Arrasa.']), 2400)); c.em(3.7, () => { c.diz(vez(c, ['Por que pararam? Pararam por quê?', 'Tá, eu que atrapalhei. Fecha.', 'Bravo. Nunca mais.'])); c.outros('As minhocas pararam de dançar e olharam pra cá.'); }); c.em(.6, () => c.solta({ n: 5, cor: ['#4b3524', '#38281b'], tam: .007, de: [0, .11, 0], vel: [0, .9, 0], abre: .35, dura: 1 })); c.em(5.2, () => c.som('metal.bate', { vol: .3, tom: 9 }));
    return { dura: 5.6, anda(t) { p.tampa.rotation.x = -1.75 * suave(t / .4) * (1 - suave((t - 5) / .22)); const danca = 1 - suave((t - 3.5) / .15); p.minhocas.forEach((m, i) => { const k = suave((t - .4 - i * .09) / .5) * (1 - suave((t - 4.6) / .3)); m.visible = k > .02; m.scale.setScalar(Math.max(.02, k * 1.25)); const a = danca * Math.sin(t * 6.5 + (i % 2 ? PI : 0)) * .34, b = .05 + danca * Math.cos(t * 13) * .1; p['gomos' + i].forEach((q, j) => { q.rotation.z = a * (j < 2 ? 1 : -1.3); q.rotation.x = b * (j + 1) * .6; }); }); }, fim() { p.tampa.rotation.x = 0; p.minhocas.forEach(m => { m.visible = false; }); } };
  }),
};

const I = (id, nome, desc, verbo, lugares, [x, y, z], peso) => ({ id: 'l5_' + id, nome, desc, verbo, lugares, tam: { x, y, z }, peso, cria: monta(id, { x, y, z }), usa: C[id] });
export const itens = [
  I('mascara', 'Máscara de solda', 'Alguém pintou uma dentadura nela, e caprichou.', 'Vestir', ['oficina', 'porao'], [.25, .33, .22], 'medio'),
  I('ratoeira', 'Ratoeira', 'O queijo é de mentira, os ratos já sacaram.', 'Cutucar', ['porao', 'oficina', 'cozinha'], [.1, .05, .19], 'leve'),
  I('almotolia', 'Latinha de óleo', 'Tá mais ensebada por fora do que por dentro.', 'Espremer', ['oficina'], [.12, .23, .24], 'leve'),
  I('anao', 'Anão de jardim', 'O gorro tá meio solto.', 'Levantar o gorro', ['jardim', 'porao'], [.2, .37, .2], 'medio'),
  I('casinha', 'Casinha de passarinho', 'Não se ouve passarinho nenhum.', 'Espiar', ['jardim', 'oficina'], [.2, .21, .18], 'leve'),
  I('espantalho', 'Cabeça de espantalho', 'O corpo não veio junto.', 'Apertar as bochechas', ['jardim', 'porao'], [.33, .32, .33], 'medio'),
  I('planta', 'Planta carnívora', 'A terra tá seca e ela tá de mau humor.', 'Fazer carinho', ['jardim'], [.22, .28, .22], 'medio'),
  I('camara', 'Câmara de ar', 'Tem mais remendo do que borracha.', 'Soprar', ['oficina', 'porao'], [.4, .06, .4], 'leve'),
  I('mangueira', 'Mangueira enrolada', 'Colaram dois olhinhos no esguicho.', 'Provocar', ['jardim', 'oficina'], [.38, .13, .28], 'medio'),
  I('pato', 'Pato de cata-vento', 'Pato de tábua, com pás no lugar das asas.', 'Girar as asas', ['jardim', 'oficina'], [.12, .27, .29], 'leve'),
  I('galocha', 'Galocha sem par', 'Tá mais pesada do que devia.', 'Virar', ['jardim', 'porao'], [.12, .28, .27], 'medio'),
  I('minhocas', 'Lata de isca', 'No rótulo diz pêssego.', 'Abrir', ['oficina', 'jardim'], [.1, .11, .1], 'leve'),
];
