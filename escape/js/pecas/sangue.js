// Sangue: atlas de manchas 4x4 (64 px cada), materiais e o ajuste "Reduzir sangue".
// O ajuste age nos materiais, então vale na hora e continua valendo depois de junta():
//   sufixo '+' = só aparece com sangue 'normal'; sufixo '-' = só aparece com 'reduzido'; sem sufixo = sempre.
import * as THREE from 'three';
import { novoCanvas, ruido } from './texturas.js';
import { criaExtra } from './materiais.js';
const N = 64; let tex = null;
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const CELULA = { poca: [0, 1, 2], esfregaco: [3], respingo: [4, 5, 6], gotas: [7], mao: [8], maoArrastada: [9], escorrido: [10, 11], arrasto: [12, 13], mancha: [14, 15] };
function atlas() {
  if (tex) return tex; const c = novoCanvas(N * 4), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round';
  const bola = (a, b, r, e = 1, g = 0) => { x.beginPath(); x.ellipse(a, b, r, r * e, g, 0, 7); x.fill(); };
  const palma = () => { bola(32, 40, 11.5, 1.05); for (const [a, b, l, g] of [[-13, -8, 17, -.38], [-5, -13, 21, -.12], [4, -13, 21, .08], [12, -9, 18, .28]]) { x.save(); x.translate(32 + a * .75, 40 + b * .75); x.rotate(g); x.beginPath(); x.roundRect(-2.6, -l, 5.2, l * .55, 2.5); x.fill(); x.beginPath(); x.roundRect(-2.7, -l * .4, 5.4, l * .36, 2.5); x.fill(); x.restore(); } x.save(); x.translate(43, 42); x.rotate(1.05); x.beginPath(); x.roundRect(-3, -15, 6, 13, 3); x.fill(); x.restore(); };
  const P = [
    ...[3, 11, 29].map(s => () => { const r = rnd(s * 977), k = 9 + (s % 3); x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, q = 21 + 5 * Math.sin(a * 3 + s) + 3 * Math.sin(a * k + s * 2); x.lineTo(32 + Math.cos(a) * q * 1.08, 32 + Math.sin(a) * q * .95); } x.fill(); for (let i = 0; i < 6; i++) { const a = r() * 7; bola(32 + Math.cos(a) * 23, 32 + Math.sin(a) * 21, 2 + r() * 4); } for (let i = 0; i < 5; i++) { const a = r() * 7; bola(32 + Math.cos(a) * 29, 32 + Math.sin(a) * 28, .8 + r() * 1.2); } }),
    () => { const r = rnd(71); for (let i = 0; i < 26; i++) { x.lineWidth = 1 + r() * 2.4; const y = 14 + i * 1.4; x.beginPath(); x.moveTo(6 + r() * 12, y); x.quadraticCurveTo(32, y - 5, 40 + r() * 20, y + r() * 4); x.stroke(); } },
    ...[5, 17, 41].map(s => () => { const r = rnd(s * 313), a0 = r() * 7, j = s === 17, ox = j ? Math.cos(a0) * 13 : 0, oy = j ? Math.sin(a0) * 13 : 0; for (let i = 0; i < 60; i++) { const a = j ? a0 + (r() - .5) * 1.5 : r() * 7, d = r() ** .75 * 29, q = Math.max(.7, (1 - d / 32) * 4.2 * r() + .6); bola(32 + Math.cos(a) * d - ox, 32 + Math.sin(a) * d - oy, q * (1 + d / 28), .5, a); } bola(32 - ox, 32 - oy, 6 + r() * 3); }),
    () => { const r = rnd(97); bola(32, 32, 12, .92); for (let i = 0; i < 9; i++) { const a = i * .7 + r() * .3; bola(32 + Math.cos(a) * 14, 32 + Math.sin(a) * 13, 1.6 + r() * 2); } for (let i = 0; i < 6; i++) { const a = r() * 7; bola(32 + Math.cos(a) * 25, 32 + Math.sin(a) * 24, 1 + r()); } },
    () => palma(), () => { palma(); for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(20 + i * 5.5, 42); x.lineTo(22 + i * 5.2, 63 - (i * 7) % 9); x.lineWidth = i % 2 ? 1.6 : 3; x.stroke(); } },
    ...[7, 23].map(s => () => { const r = rnd(s * 531); for (let i = 0; i < 13; i++) { const a = 6 + i * 4.3, m = 1 - Math.abs(i - 6) / 9; bola(a, 7 + r() * 3 - m * 2, 2 + r() * 2.5 + m * 2.4, .8 + r() * .6, r() * 3); } for (let i = 0; i < 8; i++) bola(3 + r() * 58, 2 + r() * 16, .7 + r()); for (let i = 0; i < 9; i++) { const a = 6 + i * 6.4 + r() * 3, l = 14 + r() * 44, w = 1 + r() * 2.2; x.lineWidth = w; x.beginPath(); x.moveTo(a, 8); x.lineTo(a + (r() - .5) * 2, l); x.stroke(); bola(a, l, w * .85, 1.3); } }),
    ...[13, 37].map(s => () => { const r = rnd(s * 211); for (let i = 0; i < 30; i++) { const a = 8 + r() * 48, m = 1 - Math.abs(a - 32) / 30; x.lineWidth = .8 + r() * 3 * m; if (r() < .62 + m * .3) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a, 64); x.stroke(); } } x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) x.fillRect(4 + r() * 56, 4 + r() * 50, 1 + r() * 2, 3 + r() * 7); x.globalCompositeOperation = 'source-over'; }),
    ...[19, 43].map(s => () => { const r = rnd(s * 409); for (let i = 0; i < 9; i++) bola(32 + (r() - .5) * 22, 26 + (r() - .5) * 22, 6 + r() * 7, .8 + r() * .5, r() * 3); for (let i = 0; i < 4; i++) { const a = 20 + r() * 24; x.lineWidth = 2 + r() * 2; x.beginPath(); x.moveTo(a, 30); x.lineTo(a + r() * 3, 46 + r() * 14); x.stroke(); } }),
  ];
  P.forEach((f, i) => { x.save(); x.beginPath(); x.rect((i % 4) * N, (i >> 2) * N, N, N); x.clip(); x.translate((i % 4) * N, (i >> 2) * N); f(); x.restore(); });
  const W = N * 4, D = x.getImageData(0, 0, W, W), d = D.data, A = new Uint8Array(W * W); for (let i = 0; i < W * W; i++) A[i] = +(d[i * 4 + 3] > 110);
  const at = (i, j) => A[Math.max(0, Math.min(W - 1, j)) * W + Math.max(0, Math.min(W - 1, i))];
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, borda = 4 - at(i - 1, j) - at(i + 1, j) - at(i, j - 1) - at(i, j + 1), perto = 4 - at(i - 3, j) - at(i + 3, j) - at(i, j - 3) - at(i, j + 3), n = ruido(i / W, j / W, 40, 40, 5), l = Math.round((.86 - (borda ? .3 : perto ? 0 : .16) + (n - .5) * .34) * 9) / 9 * 255; d[k] = d[k + 1] = d[k + 2] = Math.max(60, Math.min(255, l)); d[k + 3] = A[j * W + i] * 255; }
  x.putImageData(D, 0, 0); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; return tex;
}
const decal = { vertexColors: true, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 };
criaExtra('sangueFresco', () => new THREE.MeshStandardMaterial({ ...decal, map: atlas(), roughness: .22, metalness: 0 }), { esc: 0 });
criaExtra('sangueSeco', () => new THREE.MeshLambertMaterial({ ...decal, map: atlas() }), { esc: 0 });
criaExtra('carne', () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .38 }), { esc: 1 });
export const COR = { fresco: '#8a0a0a', seco: '#42150c' };
/** retângulo de uv [u0,v0,u1,v1] de uma mancha */
export function celula(nome, i = 0) { const L = CELULA[nome], k = L[i % L.length], a = k % 4, b = k >> 2, m = .5 / (N * 4); return [a / 4 + m, 1 - (b + 1) / 4 + m, (a + 1) / 4 - m, 1 - b / 4 - m]; }
export const matSangue = (seco, sufixo = '') => (seco ? 'sangueSeco' : 'sangueFresco') + sufixo;
/** mancha estendida por cima de uma superfície em anéis: cx, cy no plano (a,b) = índices dos eixos do plano; vira = eixo que aponta para fora e o sinal */
export function drapeja(o, aneis, { nome = 'mancha', i = 0, seco = false, sufixo = '+', centro = [0, 0], larg = .4, alt = .4, eixos = [0, 1], fora = [2, -1], seg = 14, q = 1, folga = .004 } = {}) {
  const [u0, v0, u1, v1] = celula(nome, i), vz = [u0 + .001, v0 + .001], l = x => Math.max(0, Math.min(1, x)); o.loft(matSangue(seco, sufixo), seco ? COR.seco : COR.fresco, aneis.map(a => ({ ...a, rx: a.rx + folga, rz: a.rz + folga })), 0, 0, 0, { seg, q, aberto: true, uvf: (p, ce) => fora && ce[fora[0]] * fora[1] < .03 ? vz : [u0 + (u1 - u0) * l(.5 + (p[eixos[0]] - centro[0]) / larg), v0 + (v1 - v0) * l(.5 + (p[eixos[1]] - centro[1]) / alt)] });
}
/** mancha que veste uma parte do corpo (anéis do loft), só do lado escolhido: 1 frente, -1 costas */
export function veste(o, aneis, { nome = 'mancha', i = 0, seco = false, folga = 1.03, lado = 1, sufixo = '+', cor, q = 1, seg = 12 } = {}) {
  const [u0, v0, u1, v1] = celula(nome, i), y0 = aneis[0].y, y1 = aneis[aneis.length - 1].y, rx = Math.max(...aneis.map(a => a.rx)) * folga, vazio = [u0 + .001, v0 + .001];
  o.loft(matSangue(seco, sufixo), cor || (seco ? COR.seco : COR.fresco), aneis.map(a => ({ ...a, rx: a.rx * folga + .002, rz: a.rz * folga + .002 })), 0, 0, 0, { seg, q, aberto: true, uvf: (p, ce) => (ce[2] - (aneis[0].z || 0)) * lado < 0 ? vazio : [u0 + (u1 - u0) * Math.max(0, Math.min(1, .5 + .5 * (p[0] - (aneis[0].x || 0)) / rx)), v0 + (v1 - v0) * (p[1] - y0) / (y1 - y0)] });
}
