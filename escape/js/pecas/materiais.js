// Materiais compartilhados. Todos aceitam cor por vértice (a peça é que tinge).
import * as THREE from 'three';
import { texturas, papelParede, novoCanvas, retro, filtro } from './texturas.js';
const cache = new Map();
// nome: [textura, metros por ladrilho, brilho (0 = fosco pintado; >0 = rugosidade com reflexo discreto), {grao, n: pixels, sujo, contraste}]
const DEF = {
  madeira: ['madeira', 1, 0, { grao: 1, contraste: 1.9 }], verniz: ['madeira', 1, 0, { grao: 1, contraste: 1.6, sujo: .2 }],
  assoalho: ['assoalho', 1.2, 0, { contraste: 1.35, sujo: .16 }], taco: ['taco', 1.4, 0, { contraste: 1.3, sujo: .16 }], concreto: ['concreto', 2, 0, { sujo: .26, contraste: 1.5 }], reboco: ['reboco', 2.4, 0, { sujo: .24, contraste: 1.4 }],
  tijolo: ['tijolo', 1, 0, { contraste: 1.3, sujo: .14 }], azulejo: ['azulejo', .7, .6, { sujo: .07 }], ladrilho: ['ladrilho', .9, 0, { sujo: .12, contraste: 1 }],
  metal: ['metal', 1.4, 0, { sujo: .42, contraste: 1.3 }], ferrugem: ['ferrugem', 1, 0, { sujo: .4, contraste: 1.4 }], latao: ['metal', .7, 0, { n: 64, sujo: .35 }], cromado: ['metal', .7, 0, { n: 64, sujo: .25 }],
  terra: ['terra', 1.6, 0, { contraste: 1.5 }], grama: ['grama', 1.6, 0, { contraste: 1.4 }], couro: ['couro', .45, 0, { n: 64, sujo: .4, contraste: 1.6 }], tecido: ['tecido', .6, 0, { n: 64, sujo: .4, contraste: 1.5 }], papel: ['papel', .4, 0, { n: 64, sujo: .22 }], cortica: ['cortica', .5, 0, { n: 64, sujo: .14, contraste: .7 }], casca: ['casca', .8, 0, { grao: 1, n: 64, contraste: 1.5 }],
  roupa: ['roupa', .5, 0, { n: 64, sujo: .34, contraste: 1.3 }], pele: ['pele', .3, 0, { n: 64, sujo: .12, contraste: 1.1, passo: 8 }], cabelo: ['cabelo', .16, 0, { n: 64, sujo: .1, contraste: 1.4 }],
  liso: ['papel', .5, 0, { n: 64, sujo: .3, contraste: 1.3 }], fosco: ['papel', .5, 0, { n: 64, sujo: .3, contraste: 1.3 }], brilho: [null, 1, 0, {}],
};
const texs = new Map();
// quanto a textura escurece a cor do vértice; compensado na hora de gravar a cor
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
function ganho(c, alvo = .82) { const k = novoCanvas(16), x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += lin(d[i]) * .3 + lin(d[i + 1]) * .59 + lin(d[i + 2]) * .11; return Math.min(2.6, Math.max(1, alvo / (t / 256))); }
export function textura(nome, o = {}) { const k = nome + JSON.stringify(o); let t = texs.get(k); if (!t) { t = filtro(new THREE.CanvasTexture(retro(texturas[nome](), o.n || 128, o))); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; texs.set(k, t); } return t; }
// Lambert facetado para quase tudo (barato e sem cara de plástico); só vidro, metal polido, louça e sangue fresco refletem
const base = (o, brilho = 0) => brilho ? new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: brilho, metalness: 0, ...o }) : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });
function cria(nome) {
  let m;
  if (DEF[nome]) { const [t, esc, r, { grao, ...ex }] = DEF[nome]; m = base({ map: t ? textura(t, ex) : null }, r); m.userData = { esc, grao: !!grao, ganho: t ? ganho(m.map.image) : 1 }; }
  else if (nome === 'vidro') { m = new THREE.MeshStandardMaterial({ flatShading: true, roughness: .3, metalness: 0, transparent: true, opacity: .26, vertexColors: true, depthWrite: false, side: THREE.DoubleSide }); m.userData = { esc: 1 }; }
  else if (nome === 'folha') { m = new THREE.MeshLambertMaterial({ map: filtro(new THREE.CanvasTexture(reduz(texturas.folha(), 64))), vertexColors: true, alphaTest: .4 }); m.map.colorSpace = THREE.SRGBColorSpace; m.userData = { esc: 0 }; }
  else if (nome === 'dupla') { m = base({ map: textura('roupa', { n: 64, sujo: .34, contraste: 1.3 }), side: THREE.DoubleSide }); m.userData = { esc: .5, ganho: ganho(m.map.image) }; }
  else if (nome === 'letras') { m = new THREE.MeshLambertMaterial({ map: atlas().tex, vertexColors: true, alphaTest: .42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData = { esc: 0 }; }
  else if (nome === 'luz') { m = new THREE.MeshStandardMaterial({ roughness: .4, vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 }); m.userData = { esc: 1 }; }
  else if (nome === 'espelho') { const c = novoCanvas(128, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 128, 256); g.addColorStop(0, '#b4c0c2'); g.addColorStop(.45, '#6b7a82'); g.addColorStop(.5, '#a2b0b4'); g.addColorStop(1, '#4a565e'); x.fillStyle = g; x.fillRect(0, 0, 128, 256); for (let i = 0; i < 160; i++) { const b = Math.random; x.fillStyle = `rgba(18,16,12,${b() * .3})`; const e = b() < .5; x.beginPath(); x.arc(e ? (b() < .5 ? b() * 9 : 128 - b() * 9) : b() * 128, e ? b() * 256 : (b() < .5 ? b() * 10 : 256 - b() * 10), b() * 4, 0, 7); x.fill(); } m = base({ map: filtro(new THREE.CanvasTexture(retro(c, 64, { sujo: .3, contraste: 1.1 }))) }); m.map.colorSpace = THREE.SRGBColorSpace; m.userData = { esc: 0 }; }
  else throw new Error('material desconhecido: ' + nome);
  m.name = nome; m.userData.comum = true; return m;
}
function reduz(c, n) { const k = novoCanvas(n), x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, n, n); return k; }
const EXTRA = new Map(), regulados = new Set(), ouvintes = new Set(); export let nivel = 'normal';
export function criaExtra(nome, f, dados) { EXTRA.set(nome, [f, dados]); Object.defineProperty(materiais, nome, { get: () => mat(nome), enumerable: true, configurable: true }); }
/** ajuste "Reduzir sangue": 'normal' | 'reduzido'. Vale na hora para tudo que já está em cena. */
export function defineSangue(n) { nivel = n === 'reduzido' ? 'reduzido' : 'normal'; for (const m of regulados) m.visible = (m.userData.so === '+') === (nivel === 'normal'); for (const f of ouvintes) f(nivel); }
export const aoMudarSangue = f => { ouvintes.add(f); };
export function mat(nome) { let m = cache.get(nome); if (m) return m; const s = nome[nome.length - 1];
  if (s === '+' || s === '-') { const b = mat(nome.slice(0, -1)); m = b.clone(); m.userData = { ...b.userData, so: s }; m.name = nome; regulados.add(m); m.visible = (s === '+') === (nivel === 'normal'); }
  else if (EXTRA.has(nome)) { const [f, d] = EXTRA.get(nome); m = f(); m.name = nome; m.userData = { ...d, comum: true }; }
  else m = cria(nome); cache.set(nome, m); return m; }
export const nomesMateriais = [...Object.keys(DEF), 'vidro', 'folha', 'dupla', 'letras', 'luz', 'espelho'];
/** materiais.madeira, materiais.concreto... criados só quando usados */
export const materiais = {}; for (const n of nomesMateriais) Object.defineProperty(materiais, n, { get: () => mat(n), enumerable: true });
/** material de parede com papel antigo; mesmo pedido devolve o mesmo material */
export function matPapelParede(o = {}) { const k = 'pp' + JSON.stringify(o); let m = cache.get(k); if (!m) { const t = filtro(new THREE.CanvasTexture(papelParede(o))); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; m = base({ map: t }); m.name = 'papelParede'; m.userData = { esc: o.esc || 1.1, comum: true }; cache.set(k, m); } return m; }
/** material compartilhado feito de um canvas ladrilhável seu; esc = metros por repetição */
export function matCanvas(canvas, { esc = 1, rugosidade = .85, chave } = {}) { if (chave && cache.has(chave)) return cache.get(chave); const t = filtro(new THREE.CanvasTexture(canvas.width > 128 ? retro(canvas, 128, { sujo: .25, contraste: 1.1 }) : canvas)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; const m = base({ map: t }, rugosidade < .6 ? Math.max(.42, rugosidade) : 0); m.name = chave || 'canvas'; m.userData = { esc, comum: true }; if (chave) cache.set(chave, m); return m; }

// ---- atlas de letras: um só material para números, rótulos e setas
const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúçÜü←↑→↓↖↗↘↙★●○▲▼■□◆♥♠♦♣☾☀✚.,:;!?-–+=/%()#*×\'"&°ºª|_<>$@§∞~[]'; let at = null; const SETA = { '↑': 0, '↗': 1, '→': 2, '↘': 3, '↓': 4, '↙': 5, '←': 6, '↖': 7 };
function atlas() {
  if (at) return at; const n = 16, k = 96, c = novoCanvas(n * k), x = c.getContext('2d'), mapa = new Map(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `700 ${k * .667}px "Segoe UI","Roboto","Helvetica Neue",Arial,"Segoe UI Symbol","Noto Sans Symbols2",sans-serif`;
  [...CH].forEach((ch, i) => { const a = i % n, b = Math.floor(i / n); if (SETA[ch] !== undefined) { x.save(); x.translate((a + .5) * k, (b + .507) * k); x.rotate(SETA[ch] * Math.PI / 4); x.beginPath(); for (const [p, q] of [[0, -27], [21, -3], [8, -3], [8, 25], [-8, 25], [-8, -3], [-21, -3]]) x.lineTo(p, q); x.fill(); x.restore(); mapa.set(ch, { u0: a / n, u1: (a + 1) / n, v0: 1 - (b + 1) / n, v1: 1 - b / n, w: .75 }); return; } x.fillText(ch, (a + .5) * k, (b + .74) * k); mapa.set(ch, { u0: a / n, u1: (a + 1) / n, v0: 1 - (b + 1) / n, v1: 1 - b / n, w: x.measureText(ch).width / (k * .667) + .03 }); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return at = { tex, mapa };
}
export function glifo(ch) { const m = atlas().mapa; return m.get(ch) || m.get(ch.toUpperCase()) || { vazio: true, w: .3 }; }
