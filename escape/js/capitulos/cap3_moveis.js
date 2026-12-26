// cap3_moveis.js: peças feitas sob medida para o capítulo 3. Mesmas regras da biblioteca: origem no chão, frente +Z, partes em userData.partes.
import * as THREE from 'three';
import * as pecas from '../pecas/index.js';
const { Obra, aleat } = pecas, PI = Math.PI;
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const FONTE = 'Georgia,"Times New Roman",serif', SANS = '"Trebuchet MS","Segoe UI",Verdana,sans-serif', MAO = '"Segoe Print","Bradley Hand",cursive';
const cabe = (x, s, w, t, f, p = 700) => { for (; t > 8; t -= 1) { x.font = `${p} ${t}px ${f}`; if (x.measureText(s).width <= w) break; } return t; };

/** piano de armário oco: 6 oitavas, faixa de nomes atrás de uma oitava, metade direita do tampo levanta (partes.tampo). */
export const PIANO = { oitavas: 6, bw: .0235, midi0: 36, y: .72, ini: 60 };
const NOTAS = ['DÓ', 'DÓ#', 'RÉ', 'RÉ#', 'MI', 'FÁ', 'FÁ#', 'SOL', 'SOL#', 'LÁ', 'LÁ#', 'SI'], IDS = ['do', null, 're', null, 'mi', 'fa', null, 'sol', null, 'la', null, 'si'];
export function piano() {
  const o = new Obra('piano', { semente: 4 }), m = 'verniz', k = '#2e1a14', k2 = '#46291f', { bw } = PIANO, n = PIANO.oitavas * 7 + 1, w = n * bw, W = w + .3, yt = PIANO.y;
  for (const s of [-1, 1]) { o.cx(m, k, .05, 1.2, .3, s * (W / 2 - .025), 0, -.15); o.cx(m, k, .15, .16, .3, s * (w / 2 + .075), .62, .14); o.torno(m, k, [[.03, 0], [.045, .06], [.026, .12], [.042, .35], [.03, .5], [.048, .62]], s * (W / 2 - .06), 0, .23, { seg: 6 }); o.cx(m, k, .08, .05, .32, s * (W / 2 - .06), 0, .13); }
  o.cx(m, k, W - .1, 1.2, .03, 0, 0, -.285, { ch: 0 }); o.cx(m, k, W - .1, .95, .24, 0, 0, -.15, { ch: 0 }); o.cx(m, k, W - .1, .22, .03, 0, .98, -.015, { ch: 0 }); o.cx(m, k, W - .1, .06, .3, 0, .62, .14);
  o.cx(m, k2, W - .3, .24, .01, 0, .9, .004, { ch: .004 }); o.cx(m, k2, W - .3, .4, .01, 0, .14, .004, { ch: .004 }); o.cx('fosco', '#5a1530', w, .03, .02, 0, yt - .02, .006, { ch: 0 });
  o.cx(m, k2, W * .5, .02, .07, 0, .92, .035); for (const s of [-1, 0, 1]) o.cx('latao', '#8a6c36', .035, .012, .13, s * .1, .06, .05);
  o.cx('fosco', '#120b08', W - .12, .005, .22, 0, .951, -.15, { ch: 0 }); o.cx(m, k, W * .36, .03, .36, -W * .32 - .02, 1.2, -.14, { ch: .006 }); // tampo fixo, do lado do abajur
  o.cx('tecido', '#4a1524', W - .2, .13, .1, 0, .956, -.16, { ch: 0 });
  const tl = W * .64 + .04, tx = -W * .14 - .02 + tl / 2 - .02, T = o.parte('tampo', tx, 1.2, -.315, { eixo: 'rx', de: 0, ate: -1.25 }); T.cx(m, k, tl, .03, .355, 0, 0, .178, { ch: .006 });
  let bi = 0; const X = []; for (let i = 0; i <= PIANO.oitavas * 12; i++) { const e = i % 12, pr = [1, 3, 6, 8, 10].includes(e), x = -w / 2 + (pr ? bi * bw : (bi + .5) * bw), midi = PIANO.midi0 + i, mv = midi >= PIANO.ini && midi < PIANO.ini + 12, t = mv ? o.parte('teclas[]', x, yt, .012, { eixo: 'rx', de: 0, ate: .055 }) : o, q = mv ? [0, 0, 0] : [x, yt, .012];
    if (pr) t.cx('fosco', '#15120f', .0125, .024, .095, q[0], q[1], q[2] + .055, { ch: 0 }); else { t.cx('liso', i % 5 ? '#c9bd98' : '#b8a97f', bw - .0016, .02, .15, q[0], q[1] - .012, q[2] + .079, { ch: 0 }); bi++; } if (mv) t.g.userData.midi = midi; X.push({ midi, x, pr, nota: IDS[e] }); }
  for (const t of X) if (!t.pr && t.midi >= PIANO.ini && t.midi < PIANO.ini + 12) { o.cx('papel', '#e2d6b0', bw - .002, .042, .0015, t.x, yt + .03, .0125, { ch: 0 }); const s = NOTAS[t.midi % 12]; o.txt(s, s.length > 2 ? .0118 : .0155, '#1a120c', t.x, yt + .051, .0138); }
  const g = o.fim(); g.userData.teclasX = X; g.userData.larg = w; return g;
}
/** tecla sob o ponto local (x, z) do piano */
export function teclaEm(p, x, z) { const L = p.userData.teclasX, pr = z < .115 && L.find(t => t.pr && Math.abs(t.x - x) < .0068); return pr || L.filter(t => !t.pr).reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)); }

/** rádio de mesa largo. partes: ponteiro, sintonia (botão), tambor. userData: mostra(f), acende(v), fx(f), daX(x) */
export function radioGrande() {
  const o = new Obra('radio', { semente: 2, ao: false }), W = .66, H = .4, D = .26, k = '#4b2a20', z = D / 2;
  o.cx('verniz', k, W, H - .02, D, 0, .02, 0, { ch: .03 }); for (const s of [-1, 1]) o.cx('fosco', '#1b1410', .05, .02, D - .05, s * .24, 0, 0); o.cx('verniz', '#6a4230', W - .04, .012, .008, 0, .165, z, { ch: 0 });
  o.cx('tecido', '#6d5b48', .3, .12, .004, -.15, .035, z + .001, { ch: 0 }); for (let i = 0; i < 7; i++) o.cx('verniz', '#33200f', .006, .13, .008, -.27 + i * .04, .03, z + .003, { ch: 0 });
  const L = .54, x0 = -L / 2, fx = f => x0 + .02 + (f - 540) / 1060 * (L - .04), [c, x] = tela(1024, 256); x.fillStyle = '#d9b45e'; x.fillRect(0, 0, 1024, 256); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(60,20,0,.5)'); g.addColorStop(.4, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,20,0,.55)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
  const U = f => (fx(f) - x0) / L * 1024; x.fillStyle = '#1c0e06'; x.textAlign = 'center'; for (let f = 540; f <= 1600; f += 20) { const cem = f % 100 === 0; x.fillRect(U(f) - (cem ? 4 : 2), 120, cem ? 8 : 4, cem ? 58 : 32); if (f % 200 === 0) { x.font = `800 62px ${SANS}`; x.fillText(String(f), U(f) - (f === 1600 ? 30 : 0), 92); } } x.font = `700 38px ${SANS}`; x.fillText('ONDAS MÉDIAS  ·  kHz', 512, 230);
  o.cx('fosco', '#120c08', L + .03, .155, .006, 0, .205, z, { ch: 0 }); const face = o.img(c, L, .135, 0, .2825, z + .0045, { rug: .5 }); face.material.emissive = new THREE.Color('#ffb050'); face.material.emissiveMap = face.material.map; face.material.emissiveIntensity = 0; face.name = 'mostrador';
  const p = o.parte('ponteiro', x0, .2825, z + .008, null); p.cx('liso', '#b01c12', .006, .13, .002, 0, -.065, 0, { ch: 0 });
  const t = o.parte('tambor', .1, .1, z + .003, null); t.cx('latao', '#7c6230', .15, .07, .006, 0, -.035, -.001, { ch: 0 }); const [ct, y] = tela(256, 112); const it = t.img(ct, .13, .054, 0, 0, .0035, { rug: .6 }); it.material.emissive = new THREE.Color('#ffd9a0'); it.material.emissiveMap = it.material.map; it.material.emissiveIntensity = 0;
  o.cil('latao', '#6d5528', .011, .02, .25, .1, z + .005, { eixo: 'z', seg: 8 }); o.cil('fosco', '#0d0906', .005, .001, .25, .1, z + .0155, { eixo: 'z', seg: 6 });
  const b = o.parte('sintonia', .25, .1, z + .008, null); b.cil('liso', '#2a1710', .042, .034, 0, 0, .017, { eixo: 'z', seg: 12, r1: .036 }); b.cil('latao', '#a8843f', .022, .004, 0, 0, .035, { eixo: 'z', seg: 10 }); b.cx('liso', '#e9dfc0', .007, .02, .002, 0, .014, .0365, { ch: 0 });
  const gr = o.fim(), u = gr.userData; u.fx = fx; u.face = face; u.daX = lx => Math.max(540, Math.min(1600, Math.round((540 + (lx - x0 - .02) / (L - .04) * 1060) / 20) * 20));
  u.mostra = f => { y.fillStyle = '#1a120b'; y.fillRect(0, 0, 256, 112); for (let i = 0; i < 4; i++) { y.fillStyle = '#e8dcb8'; y.fillRect(6 + i * 62, 8, 58, 96); y.fillStyle = 'rgba(0,0,0,.25)'; y.fillRect(6 + i * 62, 8, 58, 12); y.fillRect(6 + i * 62, 92, 58, 12); } y.fillStyle = '#16100a'; y.font = `800 84px ${SANS}`; y.textAlign = 'center'; y.textBaseline = 'middle'; [...String(f).padStart(4, ' ')].forEach((d, i) => y.fillText(d, 35 + i * 62, 60)); it.material.map.needsUpdate = true; p.g.position.x = fx(f) - x0; b.g.rotation.z = -(f - 540) / 20 * .3; };
  u.acende = v => { face.material.emissiveIntensity = v * .55; it.material.emissiveIntensity = v * .5; }; return gr;
}

/** cristaleira com louça. Prateleiras em y .915, 1.29 e 1.63; livre no meio da do meio (caixinhas) e da de baixo. */
export function cristaleira() {
  const o = new Obra('cristaleira', { semente: 3 }), m = 'verniz', k = '#33201d', k2 = '#4b2f2a', W = 1.25, D = .42, H = 2.02, r = aleat(8);
  o.cx(m, k, W, .84, D, 0, .06, 0); for (const s of [-1, 1]) { for (const q of [-1, 1]) o.cx(m, k, .07, .07, .07, s * (W / 2 - .05), 0, q * (D / 2 - .05)); o.cx(m, k2, W / 2 - .06, .6, .015, s * (W / 4), .19, D / 2 + .004, { ch: .006 }); o.esf('latao', '#8a6c36', .016, s * .05, .5, D / 2 + .02, { seg: 6 }); }
  o.cx(m, k2, W + .06, .035, D + .04, 0, .88, 0); const y0 = .915, d = .34, zc = -.04; for (const s of [-1, 1]) o.cx(m, k, .03, H - y0 - .06, d, s * (W / 2 - .015), y0, zc, { ch: 0 }); o.cx('madeira', '#2a1a18', W - .04, H - y0 - .06, .015, 0, y0, zc - d / 2 + .01, { ch: 0 }); o.cx(m, k, W + .06, .06, d + .06, 0, H - .06, zc); o.cx(m, k2, W * .5, .07, .03, 0, H, zc + .1, { topo: [.4, 1] });
  for (const y of [1.27, 1.61]) o.cx(m, k2, W - .06, .02, d - .03, 0, y, zc, { ch: 0 });
  for (const s of [-1, 1]) for (const [y, L] of [[1.29, [.2, .38, .54]], [1.63, [.08, .24, .4, .54]]]) for (const x of L) { if (s < 0 && x === .08) continue; o.cil('liso', x * 50 % 2 < 1 ? '#a49d8f' : '#b3aa98', .08, .012, s * x, y + .08, zc - .11, { eixo: 'z', seg: 10 }); }
  for (const [y, n] of [[1.63, 6], [y0, 4]]) for (let i = 0; i < n; i++) { const x = (i < n / 2 ? -1 : 1) * (.42 + (i % (n / 2)) * .08 - (y > 1 ? .1 : 0)); r() < .5 ? o.torno('liso', '#7f8a86', [[.022, 0], [.004, .01], [.004, .05], [.026, .08], [.024, .13]], x, y, zc + .05, { seg: 6 }) : o.torno('liso', '#a89d92', [[.02, 0], [.034, .02], [.036, .06]], x, y, zc + .05, { seg: 7 }); }
  // portas abertas, encostadas para os lados
  for (const s of [-1, 1]) o.em(s * (W / 2 - .005), 0, zc + d / 2 + .01, { ry: s * 1.95 }, () => { const w = W / 2 - .03, x = -s * w / 2; for (const q of [-1, 1]) { o.cx(m, k2, .045, H - y0 - .1, .02, x + q * (w / 2 - .022), y0 + .01, 0, { ch: 0 }); o.cx(m, k2, w - .09, .045, .02, x, q < 0 ? y0 + .01 : H - .135, 0, { ch: 0 }); } o.face('vidro', '#7d8f8a', w - .09, H - y0 - .19, x, (y0 + H) / 2 - .04, 0); });
  return o.fim();
}

/** quatro caixinhas forradas com o que sobrou do fogo */
export function caixinhas(reduz) {
  const o = new Obra('caixinhas', { ao: false }), P = '#1a0d0b', B = '#24110d'; for (let i = 0; i < 4; i++) o.em((i - 1.5) * .083, 0, 0, () => {
    o.cx('madeira', '#40291f', .078, .02, .1, 0, 0, 0, { ch: 0 }); for (const s of [-1, 1]) { o.cx('madeira', '#4d3226', .005, .035, .1, s * .037, 0, 0, { ch: 0 }); o.cx('madeira', '#4d3226', .078, .035, .005, 0, 0, s * .0475, { ch: 0 }); } o.cx('tecido', '#6b6052', .068, .003, .088, 0, .0195, 0, { ch: 0 }); o.cil('fosco', B, reduz ? .008 : .024, .001, .004, .0225, .006, { seg: 7, s: [1, 1, 1.3] });
    if (i === 0) { for (const s of [-1, 1]) o.anel('fosco', P, .013, .0025, s * .017, .027, -.01, { rx: PI / 2 + s * .15, seg: 8 }); o.haste('fosco', P, [-.03, .026, -.01], [-.022, .03, .034], .002); o.haste('fosco', P, [.03, .026, -.01], [.034, .024, .02], .002); if (!reduz) o.cx('liso', '#4a1f16', .008, .003, .014, -.023, .028, .028, { ch: 0 }); }
    if (i === 1) { o.esf('metal', '#7d7768', .014, 0, .026, 0, { seg: 6, s: [1.3, .5, 1] }); o.esf('metal', '#6b6558', .007, .017, .025, .012, { seg: 5 }); }
    if (i === 2) for (let j = 0; j < 6; j++) o.esf('fosco', j < 2 ? '#0f0a09' : '#3a2418', .009, Math.sin(j * 2) * .006, .029, -.032 + j * .012, { seg: 5, s: [1.25, .8, 1] });
    if (i === 3) { o.anel('latao', '#a8843f', .01, .0025, 0, .034, .004, { ry: PI / 2, seg: 10 }); o.haste('liso', '#8f8468', [-.026, .032, .004], [.02, .034, .004], .0055); o.esf('liso', '#8f8468', .0085, -.027, .032, .004, { seg: 5 }); }
  }); return o.fim();
}

/** lustre de cinco braços; origem no teto. partes.luzes */
export function lustre() {
  const o = new Obra('lustre', { ao: false }); o.cil('latao', '#7c5f2c', .06, .03, 0, -.03, 0, { seg: 8 }); o.cil('latao', '#7c5f2c', .008, .34, 0, -.36, 0, { seg: 6 }); o.torno('latao', '#7c5f2c', [[.01, -.64], [.05, -.56], [.03, -.48], [.06, -.42], [.012, -.36]], 0, 0, 0, { seg: 8 });
  const l = o.parte('luzes', 0, 0, 0, null, { luz: '#ffbf66', aceso: true });
  for (let i = 0; i < 5; i++) { const a = i * PI * .4 + .3; o.em(0, 0, 0, { ry: a }, () => { o.tubo('latao', '#7c5f2c', [[.03, -.5, 0], [.16, -.6, 0], [.3, -.56, 0], [.34, -.48, 0]], .009, { seg: 7, st: 4 }); o.cil('latao', '#7c5f2c', .035, .015, .34, -.49, 0, { seg: 8 }); }); l.torno('luz', '#e9d9ac', [[.03, 0], [.05, .05], [.06, .12]], Math.cos(a) * .34, -.475, -Math.sin(a) * .34, { seg: 7 }); }
  return o.fim();
}

/** argola de guardanapo com plaqueta: userData.nome(texto|null) */
export function argola() {
  const o = new Obra('argola', { ao: false }); o.loft('tecido', '#b0a59a', [{ y: -.09, rx: .034, rz: .012 }, { y: -.02, rx: .016, rz: .013 }, { y: .02, rx: .016, rz: .013 }, { y: .1, rx: .042, rz: .012 }], 0, .017, 0, { rx: PI / 2, seg: 7 }); o.cil('latao', '#a58543', .026, .034, 0, .022, 0, { eixo: 'z', seg: 10, aberto: true });
  o.cx('latao', '#7c5f2c', .156, .004, .058, 0, .05, .008, { ch: 0, rx: .5 }); const [c, x] = tela(256, 88), k = o.img(c, .15, .052, 0, .0548, .0092, { rx: -PI / 2 + .5, rug: .7 }); const g = o.fim();
  g.userData.nome = n => { g.visible = !!n; if (!n || g.userData.atual === n) return; g.userData.atual = n; x.fillStyle = '#d9c488'; x.fillRect(0, 0, 256, 88); x.fillStyle = '#23150a'; x.textAlign = 'center'; x.textBaseline = 'middle'; const t = cabe(x, n, 240, 80, FONTE); x.font = `800 ${t}px ${FONTE}`; x.fillText(n, 128, 48); k.material.map.needsUpdate = true; }; g.userData.nome(null); return g;
}

/** bordado em ponto cruz: linhas de texto, com a primeira palavra maior e mais escura. */
export function bordadoCanvas(texto, cor = '#7a2450', semente = 1) {
  const [c, x] = tela(640, 400), r = aleat(semente + 31); x.fillStyle = '#c9bc9c'; x.fillRect(0, 0, 640, 400); for (let i = 0; i < 400; i += 4) { x.fillStyle = i % 8 ? 'rgba(80,60,30,.16)' : 'rgba(255,245,215,.16)'; x.fillRect(0, i, 640, 2); } for (let i = 0; i < 640; i += 4) { x.fillStyle = i % 8 ? 'rgba(80,60,30,.13)' : 'rgba(255,245,215,.12)'; x.fillRect(i, 0, 2, 400); }
  for (let i = 0; i < 6; i++) { const a = r() * 640, b = r() * 400, g = x.createRadialGradient(a, b, 0, a, b, 130); g.addColorStop(0, 'rgba(80,52,18,.28)'); g.addColorStop(1, 'rgba(80,52,18,0)'); x.fillStyle = g; x.fillRect(0, 0, 640, 400); }
  const xis = (a, b, k, e = 5) => { x.strokeStyle = k; x.lineWidth = 3; x.beginPath(); x.moveTo(a - e, b - e); x.lineTo(a + e, b + e); x.moveTo(a + e, b - e); x.lineTo(a - e, b + e); x.stroke(); };
  for (let i = 0; i < 38; i++) for (const y of [20, 380]) xis(24 + i * 16, y, i % 4 < 2 ? cor : '#4b5a45'); for (let i = 1; i < 22; i++) for (const a of [20, 620]) xis(a, 24 + i * 16, i % 4 < 2 ? cor : '#4b5a45');
  const L = texto.split('\n'); L.forEach((l, i) => { const [p, ...resto] = l.split(' '), y = 200 + (i - (L.length - 1) / 2) * 150, q = resto.join(' '); let t1 = 92, t2 = 56; const mede = () => { x.font = `800 ${t1}px ${FONTE}`; const a = x.measureText(p + ' ').width; x.font = `700 ${t2}px ${FONTE}`; return [a, x.measureText(q).width]; }; let [a, b] = mede(); while (a + b > 565) { t1 -= 1; t2 -= .55; [a, b] = mede(); } x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const x0 = 320 - (a + b) / 2; x.fillStyle = '#1c0d12'; x.font = `800 ${t1}px ${FONTE}`; x.fillText(p, x0, y + 24); x.fillStyle = '#5a1a3c'; x.font = `700 ${t2}px ${FONTE}`; x.fillText(q, x0 + a, y + 24); });
  return c;
}

/** foto antiga da inauguração */
export function fotoInauguracao() {
  const [c, x] = tela(800, 560), r = aleat(5); const g = x.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#6f6553'); g.addColorStop(1, '#2d261d'); x.fillStyle = g; x.fillRect(0, 0, 800, 560); x.fillStyle = '#3b3226'; x.fillRect(470, 170, 270, 330); for (let i = 0; i < 3; i++) { x.fillStyle = '#94866a'; x.beginPath(); x.arc(530 + i * 75, 230, 26, 0, 7); x.fill(); x.strokeStyle = '#1c150d'; x.lineWidth = 4; x.beginPath(); x.moveTo(530 + i * 75, 230); x.lineTo(545 + i * 75, 212); x.stroke(); } x.fillStyle = '#1a140d'; x.fillRect(590, 290, 34, 120); x.fillStyle = '#c9b98d'; x.fillRect(598, 262, 18, 80);
  const R = pecas.retrato({ estilo: 'sepia', cabelo: { cor: 'preto', estilo: 'curto' }, roupa: { estilo: 'terno', cor: '#2b2824' }, fundo: '#51483a', w: 300, h: 380, semente: 12 }); x.save(); x.beginPath(); x.ellipse(300, 330, 150, 210, 0, 0, 7); x.clip(); x.drawImage(R, 130, 130, 340, 430); x.restore(); x.strokeStyle = '#2a241c'; x.lineWidth = 44; x.lineCap = 'round'; x.beginPath(); x.moveTo(400, 440); x.lineTo(500, 400); x.lineTo(596, 318); x.stroke(); x.fillStyle = '#b7a27c'; x.beginPath(); x.arc(602, 306, 22, 0, 7); x.fill();
  x.save(); x.translate(400, 92); x.rotate(-.015); x.fillStyle = '#d8caa2'; x.fillRect(-385, -80, 770, 158); x.fillStyle = '#1f150c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${cabe(x, 'RÁDIO SERRA CLARA', 730, 72, FONTE)}px ${FONTE}`; x.fillText('RÁDIO SERRA CLARA', 0, -36); x.font = `800 70px ${FONTE}`; x.fillText('1180 no seu rádio', 0, 38); x.restore();
  for (let i = 0; i < 3500; i++) { x.fillStyle = `rgba(${r() < .5 ? '255,235,190' : '10,5,0'},${r() * .1})`; x.fillRect(r() * 800, r() * 560, 3, 3); } x.fillStyle = 'rgba(90,60,20,.18)'; x.fillRect(0, 0, 800, 560); return c;
}

/** noite pintada: de longe convence, de perto é pincel */
export function noitePintada() {
  const [c, x] = tela(1024, 900), r = aleat(9), g = x.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#0a1230'); g.addColorStop(.6, '#25365c'); g.addColorStop(1, '#47567a'); x.fillStyle = g; x.fillRect(0, 0, 1024, 900);
  for (let i = 0; i < 1300; i++) { x.strokeStyle = `rgba(${r() < .5 ? '110,140,190' : '8,12,34'},${r() * .16})`; x.lineWidth = r.entre(4, 18); const a = r() * 1024, b = r() * 640; x.beginPath(); x.moveTo(a, b); x.lineTo(a + r.entre(20, 110), b + r.entre(-10, 10)); x.stroke(); } for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(225,225,205,${r.entre(.4, .9)})`; const q = r.entre(2, 5); x.fillRect(r() * 1024, r() * 420, q, q); }
  const h = x.createRadialGradient(700, 230, 50, 700, 230, 260); h.addColorStop(0, 'rgba(230,225,180,.55)'); h.addColorStop(1, 'rgba(230,225,180,0)'); x.fillStyle = h; x.fillRect(400, 0, 624, 520); x.fillStyle = '#ded7b0'; x.beginPath(); x.arc(700, 230, 82, 0, 7); x.fill(); for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${r() < .5 ? '165,155,115' : '250,245,215'},.35)`; x.lineWidth = 9; const a = r() * 6.3, q = r() * 66; x.beginPath(); x.arc(700, 230, q, a, a + .5); x.stroke(); }
  for (const [y, amp, k] of [[560, 170, '#1c2742'], [660, 130, '#121a2c'], [780, 90, '#0a0f18']]) { x.fillStyle = k; x.beginPath(); x.moveTo(0, 900); for (let i = 0; i <= 1024; i += 16) x.lineTo(i, y - amp * (.5 + .5 * Math.sin(i * .006 + y) * Math.cos(i * .013 + y * 2)) - r() * 7); x.lineTo(1024, 900); x.fill(); for (let i = 0; i < 90; i++) { x.strokeStyle = 'rgba(90,110,140,.10)'; x.lineWidth = 8; const a = r() * 1024, b = y + r() * 120; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 60, b + r.entre(-20, 24)); x.stroke(); } } return c;
}

/** bloco de papel: em branco (só um rastro) ou com as marcas fundas à vista. Linhas separadas por | */
export function blocoCanvas(marcas, texto) {
  const [c, x] = tela(384, 512), r = aleat(3); x.fillStyle = marcas ? '#a89f86' : '#cfc6ac'; x.fillRect(0, 0, 384, 512); x.fillStyle = 'rgba(60,80,120,.16)'; for (let y = 90; y < 500; y += 44) x.fillRect(0, y, 384, 2); x.fillStyle = '#6a1c3c'; x.fillRect(0, 0, 384, 34); for (let i = 0; i < 40; i++) { x.fillStyle = '#e4dcc4'; x.fillRect(r() * 384, 34, 8, r() * 9); }
  texto.split('|').forEach((l, i) => { const t = cabe(x, l, 345, i === 1 ? 130 : 70, MAO, 800); x.font = `800 ${t}px ${MAO}`; x.textAlign = 'center'; const y = 150 + i * 130; x.fillStyle = marcas ? '#efe6c8' : 'rgba(240,234,205,.3)'; x.fillText(l, 196, y + 4); x.fillStyle = marcas ? '#241a10' : 'rgba(110,98,70,.2)'; x.fillText(l, 192, y); }); return c;
}

/** fuligem em leque pintada no teto (transparente) */
export function fuligemCanvas() { const [c, x] = tela(256, 256), r = aleat(6); for (let i = 0; i < 420; i++) { const a = -PI / 2 + (r() - .5) * 2.5, d = r() ** .7 * 118, q = 10 + r() * 24 * (1 - d / 150), px = 128 + Math.cos(a + PI) * d * 1.0, py = 18 - Math.sin(a) * d * 1.7; x.fillStyle = `rgba(12,8,9,${.05 + .16 * (1 - d / 120)})`; x.beginPath(); x.arc(px, py, q, 0, 7); x.fill(); } return c; }

/** parede de tijolo e vão escuro atrás do painel pintado */
export function atrasDaJanela() { const o = new Obra('muro', { ao: false }); o.cx('tijolo', '#4c3a34', 5.2, 3.6, .1, 0, -.4, 0, { ch: 0 }); for (const s of [-1, 1]) o.cx('madeira', '#33261f', .1, 3.6, .9, s * 2.55, -.4, -.45, { ch: 0 }); o.cx('concreto', '#2b2928', 5.2, .05, .9, 0, -.45, -.45, { ch: 0 }); return o.fim(); }
export function manivela() { const o = new Obra('manivela', { ao: false }); o.cil('metal', '#9a9e96', .012, .1, 0, 0, .05, { eixo: 'z', seg: 6 }); o.cx('metal', '#8b8f88', .032, .2, .014, 0, -.016, .1, { ch: 0 }); o.cil('madeira', '#8a3324', .017, .09, 0, .168, .15, { eixo: 'z', seg: 8 }); return o.fim(); }
export function encaixe() { const o = new Obra('encaixe', { ao: false }); o.cx('metal', '#5c574f', .14, .2, .06, 0, -.1, .03, { ch: .006 }); o.cil('latao', '#8a6c36', .03, .012, 0, 0, .066, { eixo: 'z', seg: 8 }); o.cx('fosco', '#0b0907', .016, .016, .004, 0, -.008, .072, { ch: 0 }); o.cil('metal', '#5c574f', .008, 1.1, 0, .1, .02, { seg: 5 }); for (const y of [-.085, .085]) o.cil('metal', '#2a2822', .007, .004, .05, y, .061, { eixo: 'z', seg: 5 }); return o.fim(); }
