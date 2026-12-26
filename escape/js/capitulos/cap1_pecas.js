// Peças próprias do capítulo 1.
import { THREE, P, novo, figura, SIMBOLOS } from './cap1_comum.js';
const { Obra, PI, escurece, circulo } = { ...P, PI: Math.PI };
const SERIF = 'Georgia,"Times New Roman",serif', MAO = '"Segoe Script","Bradley Hand","Snell Roundhand","Comic Sans MS",cursive';

/** baú oco, frente +Z. partes.tampa abre para trás; userData.ferrolho = onde o cadeado pendura */
export function bau({ w = .66, d = .46, h = .34 } = {}) {
  const o = new Obra('bau', { semente: 4 }), m = 'madeira', c = '#6a4527', f = '#2f2b27', e = .022;
  for (const s of [-1, 1]) { o.cx(m, c, e, h, d, s * (w - e) / 2, .03, 0); for (let i = 0; i < 2; i++) o.cx(m, escurece(c, i ? .92 : 1.08), w - 2 * e, h / 2 - .003, e, 0, .03 + i * h / 2, s * (d - e) / 2, { ch: .003 }); }
  o.cx(m, escurece(c, .6), w - 2 * e, .015, d - 2 * e, 0, .03, 0, { ch: 0 });
  o.cx('tecido', '#6e5d49', w - 2 * e - .01, .05, d - 2 * e - .01, 0, .045, 0, { ch: .015 }); // forro dobrado no fundo
  for (const x of [-w * .32, w * .32]) for (const s of [-1, 1]) o.cx('metal', f, .035, h + .01, .006, x, .025, s * (d / 2 + .002), { ch: 0 });
  for (const s of [-1, 1]) for (const q of [-1, 1]) { o.cx('metal', f, .05, .05, .05, s * (w / 2 - .02), .015, q * (d / 2 - .02), { ch: .006 }); o.esf('madeira', '#3a2616', .024, s * (w / 2 - .06), .018, q * (d / 2 - .06), { seg: 8 }); }
  for (const s of [-1, 1]) { o.cx('metal', f, .006, .05, .12, s * (w / 2 + .003), h * .62, 0); o.anel('metal', '#4a453f', .035, .006, s * (w / 2 + .012), h * .58, 0, { ry: PI / 2, seg: 14 }); }
  o.cx('metal', f, .075, .07, .008, 0, h - .06, d / 2 + .003); o.anel('metal', '#5d5850', .016, .0045, 0, h - .035, d / 2 + .02, { ry: PI / 2, seg: 12 });
  const t = o.parte('tampa', 0, .03 + h, -d / 2 + .005, { eixo: 'rx', de: 0, ate: -1.75 }), n = 6, r = d / 2;
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * PI, y = Math.sin(a) * .13, z = r - .005 + Math.cos(a) * r, L = r * PI / n * .88, inc = Math.atan2(Math.cos(a) * .13, Math.sin(a) * r); t.cx(m, escurece(c, i % 2 ? 1.04 : .94), w, .02, L, 0, y - .01, z, { rx: inc, ch: .003 }); for (const x of [-w * .32, w * .32]) t.cx('metal', f, .035, .006, L + .012, x, y + .01, z, { rx: inc, ch: 0 }); }
  for (const s of [-1, 1]) t.ext(m, c, [[-r + .008, 0], ...Array.from({ length: 9 }, (_, i) => [-Math.cos(i / 8 * PI) * (r - .008), Math.sin(i / 8 * PI) * .122]), [r - .008, 0]], .02, s * (w / 2 - .012), 0, r - .005, { ry: PI / 2 });
  t.cx('metal', f, .05, .1, .008, 0, -.055, d + .002, { ch: .003 });
  const g = o.fim(); g.userData.ferrolho = [0, h - .035, d / 2 + .02]; g.userData.dentro = .1; return g;
}

const MARCAS = [['05/02/87', .30], ['18/07/87', .50], ['10/01/88', .70], ['12/06/88', .90]]; // fração da altura
export function reguaCanvas() {
  const c = novo(512, 1536), x = c.getContext('2d'), H = 1536; x.fillStyle = '#cdb98c'; x.fillRect(0, 0, 512, H);
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(90,60,25,${.03 + (i % 5) * .012})`; x.fillRect((i * 97) % 512, 0, 3 + i % 4, H); }
  x.fillStyle = '#4a3420'; for (let i = 0; i <= 90; i++) { const y = H - i / 90 * H, g = i % 10 === 0; x.fillRect(0, y - (g ? 3 : 1.5), g ? 74 : i % 5 ? 30 : 48, g ? 6 : 3); if (g && i && i < 90) { x.font = `700 46px ${SERIF}`; x.textBaseline = 'middle'; x.fillText(String(60 + i), 84, y); } }
  const cor = ['#7b2b22', '#2c4a74', '#3c5b2c', '#6a3a70', '#8a5a1c'];
  MARCAS.forEach(([d, f], k) => { const y = H - f * H; for (let i = 0; i < 5; i++) { x.strokeStyle = cor[i]; x.lineWidth = 6; x.beginPath(); const q = y + (i - 2) * 17 + (k * i % 3) * 4; x.moveTo(176 + i * 9, q); x.lineTo(244 + i * 14, q - 3 + (i * k) % 6); x.stroke(); } x.fillStyle = '#231a12'; x.font = `700 58px ${SERIF}`; x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.fillText(d, 352, y - 50); x.textAlign = 'left'; });
  P.desgasta(c, .16, 3); return c;
}
/** tábua de medir crianças, costas em z=0, base em y=0 */
export function regua() { const o = new Obra('regua', { semente: 2, ao: false }), w = .32, h = .96; o.cx('madeira', '#7a5530', w + .03, h + .03, .018, 0, -.015, .009); const k = o.img(reguaCanvas(), w, h, 0, h / 2, .0195); k.material.map.anisotropy = 8; for (const s of [-1, 1]) for (const y of [.03, h - .03]) o.cil('latao', '#7a6030', .008, .004, s * (w / 2 - .02), y, .021, { eixo: 'z' }); return o.fim(); }

/** retalhos: [bicho, símbolo, pano, tinta] */
export const RETALHOS = [['coruja', 'folha', '#5f6b46', '#f0e3c0'], ['galo', 'estrela', '#b98a3c', '#43201a'], ['baleia', 'sino', '#3f5a72', '#efe2c4'], ['gato', 'lua', '#7b3a33', '#f2dfb6'], ['cachorro', 'sol', '#c9b489', '#3d2a1c'], ['peixe', 'chave', '#4d4660', '#eadcb8']];
export function colchaCanvas(assinatura) {
  const W = 1280, H = 1200, c = novo(W, H), x = c.getContext('2d'); x.fillStyle = '#8d7552'; x.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${i % 2 ? '40,25,10' : '255,240,210'},.05)`; x.fillRect((i * 733) % W, (i * 419) % H, 26, 2); }
  const cw = 416, ch = 360, x0 = 220, y0 = 40; // miolo (o resto cai pelos lados da cama)
  RETALHOS.forEach(([b, s, pano, tinta], i) => {
    const a = x0 + (i % 2) * 424, q = y0 + Math.floor(i / 2) * 372, n = 17, m = 13; x.fillStyle = pano; x.beginPath(); // borda cortada em zigue-zague
    for (let k = 0; k <= n * 2; k++) x.lineTo(a + cw * k / (n * 2), q + (k % 2 ? m : 0)); for (let k = 1; k <= 30; k++) x.lineTo(a + cw - (k % 2 ? m : 0), q + ch * k / 30); for (let k = 1; k <= n * 2; k++) x.lineTo(a + cw - cw * k / (n * 2), q + ch - (k % 2 ? m : 0)); for (let k = 1; k < 30; k++) x.lineTo(a + (k % 2 ? m : 0), q + ch - ch * k / 30); x.closePath(); x.fill();
    x.save(); x.clip(); x.globalAlpha = .1; x.fillStyle = '#000'; for (let k = 0; k < 60; k++) x.fillRect(a + (k * 67) % cw, q, 2, ch); x.restore();
    x.setLineDash([13, 9]); x.lineWidth = 4; x.strokeStyle = tinta; x.strokeRect(a + 24, q + 24, cw - 48, ch - 48); x.setLineDash([]);
    figura(x, b, a + cw * .335, q + ch * .5, 104, tinta, pano); figura(x, s, a + cw * .765, q + ch * .5, 62, tinta, pano);
  });
  x.fillStyle = '#24407c'; x.font = `italic 700 32px ${MAO}`; x.textAlign = 'right'; x.fillText(assinatura, x0 + 840, y0 + 1140);
  return c;
}
/** pano sobre a cama: topo de largura w, caindo dos lados. Origem no centro, y = altura do colchão */
export function colcha(canvas, { w = .94, cai = .24, comp = 1.4 } = {}) {
  const g = new THREE.BufferGeometry(), nu = 14, nv = 10, p = [], u = [], ix = [], T = w + 2 * cai;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * T, z = (j / nv - .5) * comp, e = a < cai ? a - cai : a > cai + w ? a - cai - w : 0, s = Math.sign(e); p.push(e ? s * (w / 2 + .012 + Math.abs(e) * .1 + .008 * Math.sin(z * 13 + s)) : a - cai - w / 2, e ? -Math.abs(e) + .004 : .012 + .007 * Math.sin(a * 9 + z * 4) * Math.cos(z * 8), z); u.push(i / nu, 1 - j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: P.texturaDe(canvas), roughness: 1, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.name = 'c1_colcha'; m.userData.solto = true; return m;
}

/** placa da porta com 4 rodas de símbolos. userData.rodas[i]; poe(i, nome) mostra o símbolo na janela de cima */
export function discos(entalhe) {
  const o = new Obra('c1_discos', { semente: 6, ao: false }), W = .8, H = .3; o.cx('verniz', '#3f2716', W, H, .022, 0, -H / 2, .011, { ch: .006 });
  const pl = novo(1024, 96), y = pl.getContext('2d'); y.fillStyle = '#3f2716'; y.fillRect(0, 0, 1024, 96); y.font = `700 62px ${SERIF}`; y.textAlign = 'center'; y.textBaseline = 'middle'; y.letterSpacing = '14px'; y.fillStyle = '#140b05'; y.fillText(entalhe, 512, 47); y.fillStyle = '#d2ab6a'; y.fillText(entalhe, 514, 51); o.img(pl, .72, .0675, 0, H / 2 - .036, .0228);
  const c = novo(512), x = c.getContext('2d'); x.fillStyle = '#b8935c'; x.beginPath(); x.arc(256, 256, 256, 0, 7); x.fill(); for (let i = 0; i < 9; i++) { x.strokeStyle = 'rgba(70,40,12,.16)'; x.lineWidth = 5; x.beginPath(); x.arc(256, 256, 24 + i * 27, 0, 7); x.stroke(); }
  x.strokeStyle = '#4a2f18'; x.lineWidth = 7; for (let i = 0; i < 6; i++) { x.save(); x.translate(256, 256); x.rotate(i * PI / 3 + PI / 6); x.beginPath(); x.moveTo(0, -84); x.lineTo(0, -250); x.stroke(); x.restore(); x.save(); x.translate(256, 256); x.rotate(i * PI / 3); figura(x, SIMBOLOS[i], 0, -168, 62, '#241207', '#b8935c'); x.restore(); }
  const mt = new THREE.MeshStandardMaterial({ map: P.texturaDe(c), roughness: .8 }), g = new THREE.CircleGeometry(.079, 24), rodas = [];
  for (let i = 0; i < 4; i++) {
    const X = (i - 1.5) * .19, Y = -.045, q = o.parte('rodas[]', X, Y, .024, { eixo: 'rz', de: 0, ate: PI * 2, passo: PI / 3 }); q.cil('verniz', '#6a4526', .083, .018, 0, 0, .009, { eixo: 'z', seg: 24 }); q.cil('latao', '#9c7a3e', .02, .012, 0, 0, .024, { eixo: 'z', seg: 14 });
    const f = new THREE.Mesh(g, mt); f.position.z = .0186; f.receiveShadow = true; q.extra.push(f); q.g.userData.i = i + 1; rodas.push(q.g);
    // janela: moldura de latão em volta do símbolo escolhido, e o número
    for (const s of [-1, 1]) o.cx('latao', '#c79a4c', .0045, .05, .006, X + s * .0275, Y + .03, .045, { ch: 0 }); for (const s of [0, 1]) o.cx('latao', '#c79a4c', .0595, .0045, .006, X, Y + .028 + s * .05, .045, { ch: 0 });
    o.txt(String(i + 1), .03, '#d2ab6a', X - .072, Y + .078, .0235);
  }
  const u = o.fim(); u.userData.rodas = rodas; u.userData.angulo = nome => SIMBOLOS.indexOf(nome) * PI / 3; u.userData.poe = (i, nome) => { rodas[i - 1].rotation.z = u.userData.angulo(nome); }; return u;
}

/** globo de mesa */
export function globo() {
  const o = new Obra('c1_globo', { semente: 3, ao: false }); o.torno('verniz', '#4a2c1a', [[.085, 0], [.085, .014], [.05, .026], [.016, .04], [.014, .07], [0, .072]], 0, 0, 0, { seg: 16 });
  o.anel('latao', '#a8843f', .128, .006, 0, .2, 0, { rz: -.4, arco: PI * 1.02, seg: 18 });
  const c = novo(128, 64), x = c.getContext('2d'); x.fillStyle = '#6f9296'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#c2a45c'; for (const l of [[[28, 10], [44, 14], [40, 26], [34, 32], [42, 36], [44, 46], [38, 56], [34, 44], [32, 34], [22, 24], [20, 14]], [[66, 14], [78, 10], [106, 12], [114, 20], [102, 28], [94, 26], [88, 34], [80, 26], [74, 34], [78, 44], [72, 50], [66, 38], [60, 30], [64, 22]], [[100, 40], [112, 40], [112, 48], [102, 48]]]) { x.beginPath(); for (const p of l) x.lineTo(...p); x.fill(); }
  const m = new THREE.Mesh(new THREE.SphereGeometry(.115, 16, 11), new THREE.MeshStandardMaterial({ map: P.texturaDe(c), roughness: .7 })); m.position.y = .2; m.rotation.set(0, 1.9, -.4); m.castShadow = true; o.extra.push(m); return o.fim();
}
/** relógio de madeira sobre a mesa; userData.hora(h) */
export function relogioMesa() {
  const o = new Obra('c1_relogio', { semente: 8, ao: false }), Y = .175; o.ext('verniz', '#6b4020', [[-.17, 0], [.17, 0], [.17, .17], ...Array.from({ length: 11 }, (_, i) => [Math.cos(i / 10 * PI) * .17, .175 + Math.sin(i / 10 * PI) * .165]), [-.17, .17]], .09, 0, .012, 0, { ch: .01 }); o.cx('verniz', '#472a14', .38, .022, .12, 0, 0, 0);
  const c = novo(256), x = c.getContext('2d'); x.fillStyle = '#e8dcb8'; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill(); x.strokeStyle = '#7a5a2c'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.stroke(); x.fillStyle = '#1c130b'; x.font = `700 42px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i * PI / 6; x.fillText(String(i), 128 + Math.sin(a) * 92, 131 - Math.cos(a) * 92); }
  const f = new THREE.Mesh(new THREE.CircleGeometry(.13, 28), new THREE.MeshStandardMaterial({ map: P.texturaDe(c), roughness: .8 })); f.position.set(0, Y, .0465); o.extra.push(f);
  const h = o.parte('horas', 0, Y, .05, { eixo: 'rz', de: 0, ate: -2 * PI, passo: -PI / 6 }), m = o.parte('minutos', 0, Y, .053, { eixo: 'rz', de: 0, ate: -2 * PI }); h.cx('fosco', '#140d08', .016, .078, .003, 0, -.01, 0, { ch: 0 }); m.cx('fosco', '#140d08', .009, .108, .003, 0, -.01, 0, { ch: 0 }); m.cil('latao', '#a8843f', .011, .005, 0, 0, .002, { eixo: 'z' });
  const g = o.fim(); g.userData.hora = v => { h.g.rotation.z = -v * PI / 6; m.g.rotation.z = -(v % 1) * 2 * PI; }; return g;
}
/** um par de sapatos de adulto, bico para -Z */
export function sapatos(cor, tipo = 0) {
  const o = new Obra('sapatos', { semente: 1 + tipo }), L = tipo % 2 ? .125 : .138;
  for (const s of [-1, 1]) { const x = s * .058; o.loft('couro', cor, [{ y: .012, rx: .044, rz: L }, { y: .03, rx: .046, rz: L * 1.01 }, { y: .055, rx: .042, rz: L * .92, z: .008 }, { y: .078, rx: .037, rz: L * .6, z: .045 }, { y: tipo === 2 ? .15 : .096, rx: .036, rz: L * .45, z: .06 }], x, 0, 0, { seg: 9, q: .85 }); o.cx('couro', '#17110d', .088, .014, L * 2 + .004, x, 0, 0, { ch: .004 }); o.cx('couro', '#17110d', .078, .016, .075, x, 0, L - .042, { ch: .004 }); o.cil('couro', '#0b0807', .028, .004, x, tipo === 2 ? .149 : .095, .06, { s: [1, 1, 1.5], seg: 9 }); }
  return o.fim();
}
/** alto-falante de canto, grade redonda, costas em z=0 */
export function falante() {
  const o = new Obra('c1_falante', { semente: 5, ao: false }); o.cx('madeira', '#3a2a1c', .3, .3, .13, 0, -.15, .065, { ch: .008 }); o.cil('fosco', '#070605', .118, .004, 0, 0, .132, { eixo: 'z', seg: 24 }); o.anel('metal', '#8d8778', .122, .009, 0, 0, .134, { seg: 26 });
  for (let i = -3; i < 4; i++) { const l = 2 * Math.sqrt(.115 ** 2 - (i * .032) ** 2); o.cx('metal', '#7a7466', l, .007, .004, 0, i * .032 - .0035, .138, { ch: 0 }); o.cx('metal', '#7a7466', .007, l, .004, i * .032, -l / 2, .139, { ch: 0 }); }
  o.tubo('fosco', '#0f0d0c', [[.1, -.15, .03], [.13, -.24, .0], [.12, -.34, -.03], [.1, -.4, -.12]], .006); return o.fim();
}
/** a noite do lado de fora: quase nada, só mato e chuva */
export function noiteCanvas() {
  const c = novo(128, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#2c4f94'); g.addColorStop(.6, '#1a3468'); g.addColorStop(1, '#0a1428'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#060a10'; for (let i = 0; i < 9; i++) { const a = i * 16 - 4, h = 34 + (i * 37) % 40; x.beginPath(); x.moveTo(a - 9, 128); x.lineTo(a + 4, 128 - h); x.lineTo(a + 17, 128); x.fill(); } x.strokeStyle = 'rgba(140,170,210,.22)'; for (let i = 0; i < 46; i++) { const a = (i * 53) % 128, b = (i * 31) % 120; x.beginPath(); x.moveTo(a, b); x.lineTo(a - 2, b + 9); x.stroke(); } return c;
}
/** casaquinho no cabide; origem no gancho */
export function casaquinho() {
  const o = new Obra('c1_casaco', { semente: 5, ao: false }), k = '#8a3b30'; o.tubo('metal', '#8a857a', [[0, -.02, 0], [0, .02, 0], [.012, .036, 0], [.0, .05, 0], [-.014, .036, 0]], .003, { seg: 10 }); o.haste('madeira', '#8a6238', [-.15, -.055, 0], [0, -.018, 0], .007); o.haste('madeira', '#8a6238', [.15, -.055, 0], [0, -.018, 0], .007);
  o.loft('tecido', k, [{ y: -.46, rx: .17, rz: .05 }, { y: -.3, rx: .155, rz: .055 }, { y: -.1, rx: .16, rz: .05 }, { y: -.055, rx: .135, rz: .035 }, { y: -.03, rx: .05, rz: .03 }], 0, 0, 0, { seg: 12 }); for (const s of [-1, 1]) o.loft('tecido', escurece(k, .9), [{ y: -.33, rx: .03, rz: .032, x: s * .06 }, { y: -.15, rx: .034, rz: .036, x: s * .035 }, { y: 0, rx: .036, rz: .038 }], s * .155, -.07, 0, { seg: 8 });
  for (let i = 0; i < 4; i++) o.cil('madeira', '#d8c49a', .011, .006, 0, -.13 - i * .085, .056, { eixo: 'z', seg: 8 }); o.cx('tecido', '#efe5cc', .05, .026, .004, 0, -.066, .046, { ch: 0 }); return o.fim();
}
