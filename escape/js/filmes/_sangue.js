// Sangue, queimaduras e fogo dos filmes. Tudo respeita pecas.sangue === 'reduzido'.
import * as THREE from 'three';
import { tela, placa, grupo, poe } from './_cenarios.js';
const PI = Math.PI;
export const COR = { fresco: '#8e0b0f', seco: '#4a1512', velho: '#24110d' };
export const reduz = P => P?.sangue === 'reduzido';
const acaso = s => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
const nitida = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };

/** mancha irregular num plano (frente +Z). forma: 'poca' | 'fio' | 'mao' | 'respingo' */
export function mancha(P, { w = .3, h = w, cor = 'seco', forma = 'poca', semente = 3 } = {}) {
  const r = acaso(semente * 971), N = 64, fresco = cor === 'fresco', tom = reduz(P) ? COR.velho : COR[cor] || cor;
  const c = tela(N, N, x => {
    x.fillStyle = tom; const bola = (a, b, q) => { x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); };
    if (forma === 'poca') { bola(32, 32, 17); for (let i = 0; i < 16; i++) { const a = r() * 6.3; bola(32 + Math.cos(a) * 15, 32 + Math.sin(a) * 15, 4 + r() * 8); } }
    else if (forma === 'fio') { for (let y = 0; y < N; y++) x.fillRect(27 + Math.sin(y * .19 + semente) * 3 + Math.sin(y * .53) * 1.4, y, 8 + Math.sin(y * .31) * 2, 1); bola(31 + Math.sin(12 + semente) * 3, 57, 7); }
    else if (forma === 'mao') { x.beginPath(); x.ellipse(32, 24, 14, 13, 0, 0, 7); x.fill(); x.lineCap = 'round'; x.strokeStyle = tom; x.lineWidth = 7; [[-13, 2], [-5, -1], [4, -1], [12, 2]].forEach(([a, b], i) => { x.beginPath(); x.moveTo(32 + a * .8, 20); x.lineTo(32 + a * 1.15, 5 + b + 2); x.stroke(); }); x.beginPath(); x.moveTo(20, 28); x.lineTo(7, 21); x.stroke(); x.lineWidth = 4; for (const a of [22, 30, 38]) { x.beginPath(); x.moveTo(a, 32); x.lineTo(a + 2, 42 + r() * 18); x.stroke(); } }
    else for (let i = 0; i < 26; i++) bola(6 + r() * 52, 6 + r() * 52, .8 + r() * r() * 5);
    if (fresco && !reduz(P)) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#b3262a'; for (let i = 0; i < 7; i++) x.fillRect(14 + r() * 34, 8 + r() * 46, 2 + r() * 4, 1); x.fillStyle = '#5a0508'; for (let i = 0; i < 9; i++) x.fillRect(12 + r() * 38, 10 + r() * 46, 4, 3); }
  });
  const g = new THREE.PlaneGeometry(w, h); if (forma === 'fio') g.translate(0, -h / 2, 0); if (reduz(P)) g.scale(.3, .3, 1);
  const m = new THREE.MeshLambertMaterial({ map: nitida(c), alphaTest: .5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); if (fresco) { m.color.setScalar(.55); m.emissive.set('#120102'); }
  const o = new THREE.Mesh(g, m); o.userData.solto = true; return o;
}
const pele = (s, base, racha, brilho) => tela(64, 64, x => { const r = acaso(s); x.fillStyle = base; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { x.fillStyle = ['#0b0807', '#241712', '#3a2a22', '#4d4038'][Math.floor(r() * 4)]; x.fillRect(r() * 64, r() * 64, 1 + r() * 5, 1 + r() * 4); } for (let i = 0; i < 17; i++) { let a = r() * 64, b = r() * 64; for (let k = 0; k < 9; k++) { x.fillStyle = k % 3 ? racha : brilho; x.fillRect(a, b, 2, 2); a += (r() - .5) * 7; b += (r() - .4) * 6; } } });
/** corpo queimado; no modo reduzido, um vulto coberto por pano */
export function queimado(P, op = {}, s = 5) {
  const g = P.pessoa({ cabelo: { estilo: 'careca' }, roupa: { estilo: 'pijama' }, ...op, semRosto: true }), pano = reduz(P);
  const tx = pano ? null : nitida(pele(s, '#191110', '#5c1410', '#b0382c')); if (tx) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; }
  const m = new THREE.MeshLambertMaterial(pano ? { color: '#77736a' } : { map: tx }); g.traverse(o => { if (o.isMesh) o.material = m; });
  if (!pano && g.userData.partes.cabeca) { const c = new P.Obra('caveira', { ao: false }); for (const q of [-1, 1]) c.cx('fosco', '#020101', .034, .026, .02, q * .034, .125, .092, { ch: 0 }); c.cx('fosco', '#080202', .074, .05, .02, 0, .035, .092, { ch: 0 }); for (let i = 0; i < 7; i++) for (const y of [.064, .037]) c.cx('fosco', i % 3 ? '#b9ab86' : '#8f7f5c', .0085, .016, .012, (i - 3) * .0102, y, .1, { ch: 0 }); g.userData.partes.cabeca.add(c.fim()); }
  return g;
}
/** antebraço e mão pretos, com aliança, para a borda do lençol */
export function lencol(P, x = 0, z = 0) {
  const g = grupo('lencol', x, z), geo = new THREE.PlaneGeometry(2.3, 1.1, 26, 12), p = geo.attributes.position, r = acaso(77);
  const alto = (a, b) => { const cab = Math.max(0, .24 - Math.hypot((a + .78) * 1.1, b * 1.1)) * 1.1, tr = a > -.62 && a < .1 ? Math.max(0, .24 - Math.abs(b) * .75) : 0, pe = a >= .1 && a < .95 ? Math.max(0, .17 - Math.abs(Math.abs(b) - .11) * .95) * (1 - a * .25) : 0, jo = Math.max(0, .22 - Math.hypot(a - .3, b) * .9); return Math.max(cab, tr, pe, jo, .012); };
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i); p.setZ(i, alto(a, b) + r() * .018); } geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: nitida(tela(64, 64, c => { const q = acaso(5); c.fillStyle = '#a39c8a'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 90; i++) { c.fillStyle = i % 4 ? '#938b78' : reduz(P) ? '#877e6c' : '#5a3a30'; c.fillRect(q() * 64, q() * 64, 1 + q() * 7, 1 + q() * 3); } })), flatShading: true })); m.rotation.x = -PI / 2; m.position.y = .01; g.add(m);
  const o = new P.Obra('chao', { ao: false }); o.cx('concreto', '#3c3630', 6, .04, 5, 0, -.045, 0, { ch: 0 }); if (!reduz(P)) { const k = '#1a100d'; o.haste(new THREE.MeshLambertMaterial({ map: nitida(pele(8, '#1a1110', '#5c1410', '#a03226')) }), '#fff', [-.2, .1, .3], [-.12, .045, .66], .035, { seg: 7 }); o.cx('fosco', k, .085, .03, .09, -.11, .02, .7, { ry: .2 }); for (let i = 0; i < 4; i++) { const a = -.145 + i * .024; o.haste('fosco', i % 2 ? k : '#2a1814', [a, .04, .74], [a + .008, .07, .79], .009, { seg: 5 }); o.haste('fosco', k, [a + .008, .07, .79], [a + .012, .03, .815], .008, { seg: 5 }); } o.haste('fosco', k, [-.07, .035, .69], [-.03, .05, .74], .01, { seg: 5 }); o.anel('latao', '#d9ab3c', .0125, .004, -.092, .06, .766, { rx: -.6, seg: 8 }); }
  g.add(o.fim()); return g;
}
/** curativo e dedo em carne viva na mão direita; devolve as partes para o roteiro mexer */
export function ferida(P, partes, prefixo = 'cel') {
  const mao = partes.maoD, o = new P.Obra('curativo', { ao: false }); for (let i = 0; i < 4; i++) o.cx('tecido', i % 2 ? '#8a6a5a' : '#75584c', .036 + (i % 2) * .003, .017, .036, 0, -.1 - i * .016, -.018, { ry: i * .3, ch: 0 }); for (const q of [-1, 1]) o.cx('tecido', '#8a6a5a', .012, .012, .012, q * .014, -.15, .004, { ry: PI / 4, ch: 0 });
  const c = o.fim(); c.name = prefixo + 'Curativo'; c.userData.solto = true; mao.add(c); if (!reduz(P)) { const s = mancha(P, { w: .034, h: .05, cor: 'fresco', semente: 9 }); s.position.set(0, -.127, .003); c.add(s); }
  const d = new P.Obra('dedo', { ao: false }); d.cx('fosco', reduz(P) ? '#5a3a34' : '#a3161a', .017, .038, .019, 0, -.158, -.018, { ch: .004 }); if (!reduz(P)) d.cx('fosco', '#d9584e', .012, .016, .004, 0, -.152, -.006, { ch: 0 }); const e = d.fim(); e.name = prefixo + 'Dedo'; e.userData.solto = true; mao.add(e);
  const fio = mancha(P, { w: .03, h: .2, cor: 'fresco', forma: 'fio', semente: 4 }); fio.name = prefixo + 'Fio'; fio.rotation.z = PI; fio.position.set(0, -.2, .046); partes.antebracoD.add(fio);
  return { c, e, fio };
}
/** labaredas: planos que trocam de forma em função do tempo */
export function fogo(P, pontos, nome = 'fogo') {
  const g = grupo(nome), ts = [0, 1, 2].map(k => nitida(tela(32, 48, x => { const r = acaso(31 + k * 17); for (const [cor, l] of [['#7a1c08', 1], ['#d4560f', .74], ['#f7b13a', .42]]) { x.fillStyle = cor; x.beginPath(); x.moveTo(16 - 13 * l, 48); for (let i = 0; i <= 6; i++) x.lineTo(16 - 13 * l + i * 26 * l / 6, 48 - (i % 2 ? 1 : .55) * (44 * l) * (.65 + r() * .35) * (1 - Math.abs(i - 3) / 6)); x.lineTo(16 + 13 * l, 48); x.fill(); } })));
  const ms = ts.map(t => new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, fog: false })), l = pontos.map(([x, y, z, h, ry = 0], i) => { const q = new THREE.PlaneGeometry(h * .62, h); q.translate(0, h / 2, 0); const o = new THREE.Mesh(q, ms[i % 3]); o.position.set(x, y, z); o.rotation.y = ry; o.userData.solto = true; g.add(o); return o; });
  g.userData.solto = true; g.userData.arde = t => { const k = Math.floor(t * 7); l.forEach((o, i) => { o.material = ms[(k + i * 2) % 3]; o.scale.set((k + i) % 2 ? 1 : -1, .82 + ((k * 7 + i * 3) % 5) * .09, 1); }); }; return g;
}
/** porta queimada (frente +Z com os sulcos) */
export function portaQueimada(P, { cavalete = true } = {}) {
  const g = grupo('portaQueimada'), o = new P.Obra('folha', { ao: false }), k = '#1c1613'; o.cx('madeira', k, .9, 2.1, .05, 0, .06, 0); for (const y of [.2, 1.2]) for (const q of [-1, 1]) for (const z of [-1, 1]) o.cx('madeira', '#120e0c', .32, .78, .012, q * .2, y, z * .028, { ch: .004 }); o.cx('metal', '#6a5a40', .05, .16, .02, .37, .98, .03); o.haste('metal', '#8a744a', [.37, 1.06, .06], [.25, 1.06, .07], .011); o.cx('metal', '#6a5a40', .05, .16, .02, .37, .98, -.03); o.haste('metal', '#8a744a', [.37, 1.06, -.06], [.25, 1.06, -.07], .011);
  if (cavalete) for (const q of [-1, 1]) { o.cx('metal', '#3b4247', .05, 2.3, .05, q * .5, 0, 0); o.cx('metal', '#3b4247', .06, .04, .9, q * .5, 0, 0); } g.add(o.fim());
  const s = placa(tela(96, 160, x => { const r = acaso(1234); for (let i = 0; i < 46; i++) { const a = 8 + r() * 76, b = 6 + r() * 100, n = 14 + r() * 42, dx = (r() - .5) * 22; for (const [c, w] of [[reduz(P) ? '#2a1a14' : '#3b0d0b', 3], [reduz(P) ? '#4a3a2c' : i % 3 ? '#84201a' : '#a9805a', 1]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + dx * .2, b + n * .5, a + dx, b + n); x.stroke(); } } }), .8, 1.3, { transp: true }); s.name = 'sulcos'; s.position.set(0, .92, .046); s.material.emissive?.set('#ff6a4a'); s.material.emissiveMap = s.material.map; s.material.emissiveIntensity = 0; g.add(s);
  return g;
}
export { grupo, poe };
