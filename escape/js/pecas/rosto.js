// Rosto pintado em 64x64, estilo PS1: olhar fixo, traços um pouco errados. Um material por rosto diferente.
import * as THREE from 'three';
import { novoCanvas, ruido, filtro } from './texturas.js';
import { aoMudarSangue, nivel } from './materiais.js';
import { corLin, aleat } from './nucleo.js';
const cache = new Map(), N = 64;
const css = (c, f = 1) => { const [r, g, b] = corLin(c); return new THREE.Color(Math.min(1, r * f), Math.min(1, g * f), Math.min(1, b * f)).getStyle(); };
function desenha(k, o) {
  const { pele, cabelo, idade, fem, barba, bigode, palidez, feridas, sangue, fechados, semente } = o, x = k.getContext('2d', { willReadFrequently: true }), r = aleat(semente * 31 + 5), cr = idade === 'crianca', id = idade === 'idoso';
  const P = f => css(pele, f), px = (c, a, b, w = 1, h = 1) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); }, gore = nivel === 'normal' && !cr;
  x.globalAlpha = 1; x.fillStyle = P(.82); x.fillRect(0, 0, N, N);
  const g = (a, b, rx, ry, c, al) => { x.globalAlpha = al; x.fillStyle = c; x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 7); x.fill(); x.globalAlpha = 1; };
  // y: 0 topo da cabeça, 64 queixo. Olhos em 33, boca em 52
  const ey = 33, e = 9; g(3, 36, 8, 30, P(.4), .4); g(61, 36, 8, 30, P(.4), .4); g(32, 63, 14, 5, P(.45), .45);
  g(18, 46, 5, 8, P(.5), cr ? .1 : id ? .6 : .38); g(46, 46, 5, 8, P(.5), cr ? .1 : id ? .6 : .38);
  if (cr || fem) { g(19, 43, 4, 3, '#a04a3c', .16); g(45, 43, 4, 3, '#a04a3c', .16); }
  for (const s of [-1, 1]) { const a = 32 + s * e; g(a, ey, 6.6, 5, P(.34), cr ? .32 : .62); g(a, ey + 5, 5, 2.4, palidez > .4 ? '#4a3350' : P(.36), cr ? .16 : .5); }
  const roxo = feridas.has('olhoE') ? 1 : feridas.has('olhoD') ? -1 : 0; if (roxo && !cr) { g(32 + roxo * e, ey + 1, 8, 7, '#3b1a35', .75); g(32 + roxo * e, ey + 4, 6, 3, '#5a1620', .6); }
  for (const s of [-1, 1]) { const a = 32 + s * e - 4, y = ey - 1 + (s > 0 ? 1 : 0); // um olho 1 px mais baixo: assimetria discreta
    if (fechados || roxo === s) { px(P(.6), a, y - 1, 8, 3); px('#1a0f0c', a, y + 2, 8, 1); continue; }
    px('#17100e', a - 1, y - 2, 9, 1); px('#17100e', a - 1 + (s > 0 ? 9 : 0), y - 1); px(css('#cfc6b2'), a, y - 1, 8, 4); px(css('#8d7a6c'), a, y - 1, 8, 1); px(css('#a8604f'), s > 0 ? a : a + 7, y + 1);
    px('#0c0807', a + 2, y - 1, 4, 4); px(css(o.iris), a + 2, y + 1); px(css(o.iris), a + 5, y + 1); px('#e8e2d2', a + 3, y - 1); px(P(.42), a, y + 3, 8, 1);
    if (fem) px('#17100e', a + (s > 0 ? 8 : -1), y - 1, 1, 2); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) px(css(cabelo, .7), 32 + s * (4.5 + i), ey - 8 + (i > 5 ? (i - 5) * .6 : 0) + (cr ? -1 : (1.4 - i * .28)), 1, fem || cr ? 1 : 2);
  px(P(.42), 28, 42, 2, 1); px(P(.42), 34, 42, 2, 1); g(27, 38, 1.6, 6, P(.45), .5);
  x.globalAlpha = .55; if (!cr) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) px(P(.4), 32 + s * (5.5 + i * .5), 43 + i); if (id) { for (const y of [17, 20, 23]) for (let i = 0; i < 26; i++) if (r() < .85) px(P(.42), 19 + i, y + (i % 9 === 4 ? 1 : 0)); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { px(P(.38), 32 + s * (15 + i), ey - 1 + i * .7); px(P(.38), 32 + s * (15 + i), ey + 2 + i); } } x.globalAlpha = 1;
  const bw = cr ? 5 : 7, by = 51; px('#2a100e', 32 - bw, by, bw * 2, 1); px('#2a100e', 32 - bw - 1, by + 1); px('#2a100e', 32 + bw, by + (semente % 2)); px(palidez > .4 ? css('#6d5560') : css(fem ? '#8f3f38' : '#8a5247', .9), 32 - bw + 2, by + 1, bw * 2 - 4, 2); px(P(.5), 32 - bw + 2, by + 4, bw * 2 - 4, 1);
  if ((barba || bigode) && !cr) { for (let j = 45; j < 64; j++) for (let i = 8; i < 56; i++) { const d = Math.abs(i - 32), labio = j > 49 && j < 54 && d < 6, dentro = barba && (j > 54 || d > 13 - (j - 45) * .2 && j > 44 + (22 - d) * .1) || j < 50 && j > 45 && d < 10 && d > .5; if (dentro && !labio) px(css(cabelo, .55 + r() * .6), i, j); } }
  else if (!fem && !cr) { x.globalAlpha = .3; for (let j = 46; j < 64; j++) for (let i = 10; i < 54; i++) if (r() < .42 && !(j > 49 && j < 54 && Math.abs(i - 32) < 8)) px(css(cabelo, .5), i, j); x.globalAlpha = 1; }
  if (palidez > .4 && !cr) { x.globalAlpha = .5; for (let q = 0; q < 4; q++) { let a = 8 + r() * 48, b = 8 + r() * 14; for (let i = 0; i < 9; i++) { px('#4b5a72', a, b); a += r() * 2 - 1; b++; } } x.globalAlpha = 1; }
  if (!cr) { const S = ['#7d0808', '#5a0606', '#980f0c'], cor = () => S[Math.floor(r() * 3)], pinga = (a, b, h, w = 1) => { for (let i = 0; i < h; i++) { px(cor(), a, b + i, w); if (r() < .16) a += r() < .5 ? -1 : 1; } px(cor(), a - .4, b + h, w + 1, 2); };
    const corte = (a, b, n) => { for (let i = 0; i < n; i++) { px('#5e4038', a + i, b + i * .3 - 1); px(gore ? '#3a0405' : '#5a2a22', a + i, b + i * .3, 1, gore ? 2 : 1); } };
    if (feridas.has('testa')) { corte(36, 17, 11); if (gore) { pinga(38, 19, 10, 2); pinga(42, 20, 32, 2); pinga(46, 21, 17); } } if (feridas.has('bochecha')) { corte(12, 41, 10); if (gore) { pinga(14, 43, 9); pinga(18, 44, 15, 2); } }
    if (feridas.has('nariz')) { pinga(29, 43, gore ? 9 : 3, 2); if (gore) pinga(34, 43, 6); } if (feridas.has('boca')) { px('#4a0506', 32 - bw, by, bw * 2, gore ? 3 : 1); if (gore) { pinga(37, by + 2, 9, 2); pinga(28, by + 2, 7); } } if (roxo && gore) pinga(32 + roxo * e, ey + 3, 9);
    if (feridas.has('olhosVazados') && gore) for (const s of [-1, 1]) { g(32 + s * e, ey, 5.5, 4.4, '#120203', 1); g(32 + s * e, ey + 1, 3, 2, '#3d0606', 1); pinga(32 + s * e - 2, ey + 3, 20, 2); pinga(32 + s * e + 2, ey + 3, 12, 2); }
    if (sangue && gore) for (let i = 0; i < 70 * sangue; i++) { const a = r() * N, b = 14 + r() * 50, q = r() < .2 ? 2 : 1; px(cor(), a, b, q, q); } }
  const D = x.getImageData(0, 0, N, N), d = D.data; for (let j = 0, i = 0; j < N; j++) for (let a = 0; a < N; a++, i += 4) { const n = (ruido(a / N, j / N, 9, 9, semente) - .5) * (cr ? 5 : 16) + (ruido(a / N, j / N, 40, 40, semente + 3) - .5) * (cr ? 6 : 14); for (let q = 0; q < 3; q++) d[i + q] = Math.round((d[i + q] + n) / 8) * 8; }
  x.putImageData(D, 0, 0);
}
/** material do rosto; o mesmo pedido devolve o mesmo material */
export function matRosto(o) {
  o = { iris: ['#4a3423', '#3c4a4c', '#4c4a2a', '#33241c'][Math.abs(o.semente | 0) % 4], palidez: 0, sangue: 0, fechados: false, ...o, feridas: new Set(o.feridas) }; const k = JSON.stringify({ ...o, feridas: [...o.feridas].sort() }); let m = cache.get(k); if (m) return m;
  const c = novoCanvas(N); desenha(c, o); const t = filtro(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; m = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, flatShading: true }); m.name = 'rosto'; m.userData = { esc: 1, comum: true }; cache.set(k, m);
  if (o.feridas.size || o.sangue) aoMudarSangue(() => { desenha(c, o); t.needsUpdate = true; }); return m;
}
