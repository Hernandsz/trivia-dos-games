// Cenários leves dos filmes, montados com as peças do jogo nas mesmas posições dos capítulos.
// Cada função recebe o ctx do palco e devolve um grupo; o que se mexe tem nome.
import * as THREE from 'three';
import { ruido } from './_linha.js';
// quadros iguais aos das salas; sem navegador (teste de texto) as peças não carregam, e as cenas também não são montadas
const pega = p => p.catch(e => { if (typeof document !== 'undefined') console.warn('cenários:', e); return {}; });
const [{ retratoCanvas }, { bordadoCanvas }, { documentos: DOC3 }] = await Promise.all([pega(import('../capitulos/cap2_retratos.js')), pega(import('../capitulos/cap3_moveis.js')), pega(import('../capitulos/cap3_textos.js'))]);
const R = Math.PI / 180, PI = Math.PI;
export const grupo = (nome, x = 0, z = 0) => { const g = new THREE.Group(); g.name = nome; g.position.set(x, 0, z); return g; };
export const poe = (g, o, x, z, rot = 0, y = 0, nome) => { o.position.set(x, y, z); o.rotation.y = rot * R; if (nome) { o.name = nome; } g.add(o); return o; };
/** peça móvel ou com nome: fica fora da junção */
const solto = o => { o.userData.solto = true; return o; };
export const tela = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
/** plano com desenho; luz > 0 brilha sozinho */
export function placa(c, w, h, { luz = 0, clara = false, dupla = false, transp = false } = {}) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const m = luz ? new THREE.MeshLambertMaterial({ color: '#000', emissive: '#fff', emissiveMap: t, emissiveIntensity: luz }) : clara ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshLambertMaterial({ map: t });
  if (dupla) m.side = THREE.DoubleSide; if (transp) { m.transparent = true; m.depthWrite = false; }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.userData.solto = true; return o;
}
const fecha = (P, g) => { P.junta(g); return g; };
const caixa = (P, g, m, cor, w, h, d, x, y, z, op) => { const o = new P.Obra('caixa', { ao: false }); o.cx(m, cor, w, h, d, 0, 0, 0, op); return poe(g, o.fim(), x, z, 0, y); };

// ---------- objetos próprios
/** toca-fitas de rolo: partes.rolo0, rolo1 giram; luz acende */
export function gravador(P, { contador = '000', comFita = true } = {}) {
  const o = new P.Obra('gravador', { ao: false }), k = '#4c5148';
  o.cx('metal', k, .52, .16, .4, 0, 0, 0); o.cx('fosco', '#23241f', .5, .012, .38, 0, .16, 0); o.cx('metal', '#8b8a78', .5, .05, .012, 0, .05, .2);
  for (const s of [-1, 1]) {
    const r = o.parte('rolo' + (s < 0 ? 0 : 1), s * .125, .19, -.06, { eixo: 'ry', de: 0, ate: 2 * PI });
    if (comFita) r.cil('fosco', '#3a2015', s < 0 ? .085 : .062, .012, 0, .002, 0, { seg: 12 });
    r.cil('metal', '#a9a690', .028, .02, 0, 0, 0, { seg: 8 }); r.cil('metal', '#8f8d7a', .11, .003, 0, 0, 0, { seg: 12 });
    for (let i = 0; i < 3; i++) r.cx('metal', '#c4c0a4', .2, .003, .016, 0, .016, 0, { ry: i * PI / 3, ch: 0 });
  }
  o.cx('metal', '#77776a', .12, .035, .05, 0, .172, .1); if (comFita) { o.cx('fosco', '#3a2015', .16, .008, .002, -.1, .185, .1, { ry: -.5, ch: 0 }); o.cx('fosco', '#3a2015', .16, .008, .002, .1, .185, .1, { ry: .5, ch: 0 }); }
  for (let i = 0; i < 5; i++) o.cx('liso', i ? '#c9c3a8' : '#8f2a1f', .034, .014, .03, -.2 + i * .042, .172, .16);
  const l = o.parte('luz', .2, .18, .16, null, { luz: '#ff3a20' }); l.cx('luz', '#4a1410', .02, .012, .02, 0, 0, 0, { ch: 0 });
  const g = solto(o.fim()), c = tela(96, 40, x => { x.fillStyle = '#0c0c0a'; x.fillRect(0, 0, 96, 40); x.fillStyle = '#e8dfc0'; x.font = 'bold 34px monospace'; x.textAlign = 'center'; [...contador].forEach((d, i) => { x.fillText(d, 18 + i * 30, 32); x.fillStyle = '#55503f'; x.fillRect(32 + i * 30, 0, 2, 40); x.fillStyle = '#e8dfc0'; }); });
  const v = placa(c, .1, .042, { luz: .55 }); v.name = 'contador'; v.position.set(.08, .1785, .15); v.rotation.x = -PI / 2; g.add(v); g.userData.partes.contador = v; return g;
}
export function microfone(P) { const o = new P.Obra('microfone', { ao: false }); o.cil('metal', '#2a2b28', .06, .02, 0, 0, 0, { seg: 10 }); o.cil('metal', '#6c6d62', .008, .24, 0, .02, 0); o.cx('metal', '#8d8b78', .05, .1, .05, 0, .25, 0, { ch: .012 }); o.cx('fosco', '#1d1c19', .054, .05, .054, 0, .275, 0, { ch: .01 }); return o.fim(); }
export function altoFalante(P) { const o = new P.Obra('altofalante', { ao: false }); o.cx('madeira', '#3b2a1d', .36, .36, .16, 0, -.18, 0); o.cil('fosco', '#0c0b0a', .14, .012, 0, 0, .083, { eixo: 'z', seg: 14 }); for (let i = -3; i <= 3; i++) o.cx('metal', '#5e5b4e', .012, .27 * Math.cos(i * .4), .01, i * .036, -.135 * Math.cos(i * .4), .092, { ch: 0 }); return o.fim(); }
export function tesoura(P) { const o = new P.Obra('tesoura', { ao: false }); for (const s of [-1, 1]) { const f = o.parte(s < 0 ? 'laminaA' : 'laminaB', 0, .006 + (s > 0 ? .004 : 0), 0, { eixo: 'ry', de: 0, ate: s * .32 }); f.cx('metal', '#b9b8ab', .016, .004, .15, 0, 0, .075, { topo: .9 }); f.haste('fosco', '#171513', [0, .002, 0], [s * .028, .002, -.055], .006); f.anel('fosco', '#171513', .024, .006, s * .03, .002, -.082, { rx: PI / 2, seg: 10 }); } return solto(o.fim()); }
export function termica(P) { const o = new P.Obra('termica', { ao: false }); o.cil('metal', '#7c2f27', .05, .22, 0, 0, 0, { seg: 10 }); o.cil('metal', '#b8b3a0', .052, .02, 0, .2, 0, { seg: 10 }); o.cil('liso', '#c9c1a6', .036, .07, 0, .22, 0, { seg: 10, r1: .032 }); o.cx('liso', '#1f1d1a', .02, .12, .03, .065, .06, 0); return solto(o.fim()); }
/** sapatos aos pares, todos virados para o mesmo lado */
function sapatos(P, n = 3) { const o = new P.Obra('sapatos', { ao: false }), c = ['#2a2420', '#3b2a1e', '#5a4636', '#232a33']; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = (i - (n - 1) / 2) * .34 + s * .055; o.cx('couro', c[i % 4], .085, .05, .26, x, 0, 0, { ch: .016 }); o.cx('couro', c[i % 4], .078, .055, .13, x, .045, -.06, { ch: .016 }); o.cx('tecido', '#cfc6ab', .05, .008, .1, x, .05, .06); o.cx('fosco', '#14110f', .092, .014, .27, x, 0, 0); } return o.fim(); }
export function noAr(P) { // placa que acende
  const des = a => tela(128, 48, x => { x.fillStyle = a ? '#d41c10' : '#1d0b09'; x.fillRect(0, 0, 128, 48); x.strokeStyle = a ? '#ffb59a' : '#3a1612'; x.lineWidth = 4; x.strokeRect(4, 4, 120, 40); x.fillStyle = a ? '#ffe9cf' : '#4a1c16'; x.font = 'bold 32px sans-serif'; x.textAlign = 'center'; x.fillText('NO AR', 64, 36); });
  const g = new THREE.Group(); solto(g); g.name = 'noar'; const a = placa(des(false), .56, .21, {}), b = placa(des(true), .56, .21, { luz: 1.5 }); a.name = 'apagada'; b.name = 'acesa'; b.position.z = .002; b.visible = false; g.add(a, b); g.userData.partes = { acesa: b }; return g;
}
/** porta de estúdio com trava elétrica */
const portaEm = (P, s, i, op, nome) => { const d = P.porta(op); P.encaixa(d, s, i); d.name = nome; return solto(d); };

// ---------- mostrador de rádio
const freq = [550, 700, 850, 1000, 1180, 1400, 1600], posF = f => -.1 + (f - 550) / 1050 * .2;
export function mostrador({ pecas: P }, x = 0, z = 0) {
  const g = grupo('mostrador', x, z), o = new P.Obra('radio', { ao: false });
  o.cx('verniz', '#4a2a18', .5, .3, .2, 0, 0, -.105, { ch: .02 }); o.cx('tecido', '#6d5735', .46, .1, .006, 0, .02, -.002); for (let i = -5; i <= 5; i++) o.cx('verniz', '#2c170c', .008, .11, .01, i * .042, .015, 0);
  o.cx('fosco', '#0e0a07', .26, .13, .006, 0, .15, -.003); for (const s of [-1, 1]) { o.cil('liso', '#1c120b', .032, .03, s * .185, .215, .008, { eixo: 'z', seg: 10 }); o.cx('liso', '#8b7a52', .004, .026, .003, s * .185, .215, .023, { ch: 0 }); }
  o.cx('madeira', '#2a1a10', 1.6, .04, .8, 0, -.045, 0); g.add(o.fim());
  const c = tela(256, 96, (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#d98a24'); q.addColorStop(1, '#8a4a10'); x.fillStyle = q; x.fillRect(0, 0, w, h); x.fillStyle = '#1b0d04'; for (let f = 550; f <= 1600; f += 50) { const u = (posF(f) / .24 + .5) * w; x.fillRect(u, 44, 1, f % 200 ? 8 : 14); } x.textAlign = 'center'; x.font = 'bold 15px sans-serif'; for (const f of freq) { const u = (posF(f) / .24 + .5) * w; x.font = f === 1180 ? 'bold 19px sans-serif' : 'bold 13px sans-serif'; x.fillText(f, u, f === 1180 ? 30 : 38); } x.font = 'bold 13px sans-serif'; x.fillText('ONDAS MÉDIAS · kHz', w / 2, 84); });
  const v = placa(c, .24, .09, { luz: 1 }); v.name = 'visor'; v.position.set(0, .215, .002); g.add(v);
  const p = new THREE.Mesh(new THREE.BoxGeometry(.0024, .062, .002), new THREE.MeshBasicMaterial({ color: '#e02414' })); p.name = 'ponteiro'; p.position.set(posF(1180), .213, .006); p.userData.solto = true; g.add(p);
  return fecha(P, g);
}
mostrador.x = posF;

// ---------- capítulo 1
const GLIFOS = { sol: '☀', estrela: '★', sino: 'sino', lua: '☾', folha: 'folha', chave: 'chave' };
const discoFace = s => tela(64, 64, x => { x.fillStyle = '#8a7440'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#5b4a24'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = '#e6d6a0'; x.strokeStyle = '#e6d6a0'; x.lineWidth = 4;
  if (s === 'sino') { x.beginPath(); x.moveTo(16, 44); x.quadraticCurveTo(22, 38, 22, 26); x.arc(32, 24, 10, PI, 0); x.quadraticCurveTo(42, 38, 48, 44); x.fill(); x.fillRect(28, 46, 8, 6); }
  else if (s === 'folha') { x.beginPath(); x.moveTo(32, 10); x.quadraticCurveTo(54, 30, 32, 48); x.quadraticCurveTo(10, 30, 32, 10); x.fill(); x.fillRect(30, 44, 4, 12); }
  else { x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.fillText(GLIFOS[s], 32, 48); } });
export function quarto({ pecas: P }, x = 0, z = 0) {
  const g = grupo('quarto', x, z), papel = { papel: { fundo: '#9c7a42', desenho: '#74552a', padrao: 'flores', desgaste: .5, semente: 3 } };
  const s = P.sala({ larg: 6, prof: 5, alt: 2.8, parede: papel, lambri: .85, corLambri: '#4a3019', corRodape: '#2e1d10', moldura: true, aberturas: [{ parede: 'norte', x: 1.7, base: 1, alt: 1.2, larg: 1.2 }, { parede: 'sul', x: .6 }] }); g.add(s);
  poe(g, P.cama({ tipo: 'ferro', cor: '#3d362c', coberta: '#6d5a3a', lencol: '#b7a67e', arrumada: true, semente: 2 }), -2.3, -1.4); poe(g, P.cama({ tipo: 'ferro', cor: '#3d362c', coberta: '#6d5a3a', lencol: '#b7a67e', arrumada: true, semente: 5 }), -.3, -1.4);
  const q = new P.Obra('colcha', { ao: false }), cs = ['#7a3429', '#6d6a3a', '#3d5358', '#8a6a34', '#55405a', '#7c5a44']; for (let i = 0; i < 6; i++) q.cx('tecido', cs[i], .4, .012, .43, (i % 2 - .5) * .42, .575, -.18 + Math.floor(i / 2) * .44); poe(g, q.fim(), -.3, -1.4);
  poe(g, P.criadoMudo(), -1.3, -2.2); poe(g, solto(P.lampada({ tipo: 'abajur', acesa: true })), -1.3, -2.2, 0, .58, 'abajur');
  poe(g, P.escrivaninha(), 2.6, -.9, -90); poe(g, P.estante({ alt: 1.1, prateleiras: 3, cheia: .6 }), 2.75, .8, -90); poe(g, P.guardaRoupa({ roupas: false }), -2.2, 2.15, 180); poe(g, P.cavalinho(), 1.2, .3, 40);
  poe(g, P.caixaCofre({ larg: .8, alt: .42, prof: .45, madeira: true, cor: '#4a3020' }), -2.6, 1, 90); g.add(portaEm(P, s, 1, { tipo: 'almofadada', cor: '#4d2f1a' }, 'porta'));
  const jn = P.janela({ larg: 1.2, alt: 1.2 }); P.encaixa(jn, s, 0); g.add(jn); poe(g, P.cortina({ larg: 1.5, alt: 1.5, cor: '#5d4023', cor2: '#473018' }), 1.7, -2.42, 0, .85); caixa(P, g, 'fosco', '#050506', 1.6, 1.6, .02, 1.7, .8, -2.75);
  poe(g, solto(P.tapete({ larg: 1.9, prof: 1.2, cor: '#6a3a1c', cor2: '#8a6a3a', cor3: '#c09a54' })), -.9, .3); poe(g, P.quadro(P.pintura({ tipo: 'casa', semente: 3 }), { larg: .62, moldura: 'madeira' }), -1.3, -2.49, 0, 1.45); poe(g, sapatos(P, 4), -.9, .3, 0, .012);
  const cob = new P.Obra('cobertor', { ao: false }); cob.cx('tecido', '#7b7a5e', .42, .05, .3, 0, 0, 0, { ch: .018 }); cob.cx('tecido', '#6d6c52', .41, .045, .29, 0, .048, 0, { ch: .018 }); poe(g, cob.fim(), -1.5, 1.35, 12);
  poe(g, altoFalante(P), 2.8, -2.3, -45, 2.5);
  // discos da porta, presos à folha
  const D = new THREE.Group(); D.name = 'discos'; D.position.set(.447, 1.2, .032); g.getObjectByName('porta').userData.partes.folha.add(D);
  ['estrela', 'sino', 'lua', 'folha'].forEach((n, i) => { const d = placa(discoFace(n), .15, .15); d.geometry.dispose(); d.geometry = new THREE.CircleGeometry(.075, 14); d.name = 'disco' + i; d.position.x = -.27 + i * .18; D.add(d); });
  return fecha(P, g);
}

// ---------- capítulo 2 (o reflexo é um cômodo de verdade atrás do vidro)
export function hall({ pecas: P }, x = 0, z = 0) {
  const g = grupo('hall', x, z), papel = { papel: { fundo: '#64785a', desenho: '#4c5f46', padrao: 'damasco', desgaste: .4, semente: 7 } };
  const s = P.sala({ larg: 10, prof: 8, alt: 2.8, parede: papel, lambri: .9, corLambri: '#3a2718', aberturas: [{ parede: 'sul', x: -3.5 }, { parede: 'leste', x: -2.5 }, { parede: 'leste', x: 1.2 }, { parede: 'sul', x: 2.5 }, { parede: 'norte', x: -.5, base: .1, alt: 2.2, larg: 1.6 }] }); g.add(s);
  g.add(portaEm(P, s, 0, { tipo: 'almofadada', cor: '#573519', lado: 'dir' }, 'portaQuarto')); g.add(portaEm(P, s, 1, { tipo: 'almofadada', cor: '#4a2a18' }, 'portaEstudio')); g.add(portaEm(P, s, 2, { tipo: 'almofadada', cor: '#573519' }, 'portaSala')); g.add(portaEm(P, s, 3, { tipo: 'madeira', cor: '#5a6448' }, 'portaServico'));
  caixa(P, g, 'fosco', '#64785a', .15, 2.8, 3.5, -1.5, 0, 2.25);
  poe(g, solto(P.relogio({ cor: '#6e4423', hora: 11, minuto: 0 })), -4.82, -1.5, 90, 0, 'relogio');
  // os mesmos cinco retratos da sala, na mesma ordem
  [1, 1.8, 2.6, 3.4, 4.2].forEach((rx, i) => { const q = solto(P.quadro(retratoCanvas(i), { larg: .56, moldura: i % 2 ? 'dourada' : 'madeira', semente: i + 1 })), b = new THREE.Box3().setFromObject(q); poe(g, q, rx, -3.99, 0, 1.68 - (b.max.y + b.min.y) / 2, 'retrato' + (i + 1)); });
  poe(g, P.comoda({ larg: 1.7, alt: .84, prof: .42, linhas: 4, colunas: 3, cor: '#5a371f' }), 2.6, -3.75); poe(g, P.mesa({ tipo: 'redonda', larg: .84, alt: .76, cor: '#5c3a20' }), 1.4, -1.4); poe(g, P.planta({ tipo: 'samambaia' }), 3.3, 3.1, 0, 1.1); poe(g, P.coluna({ alt: 1.1, lado: .3, tipo: 'madeira' }), 3.3, 3.1);
  poe(g, noAr(P), 4.9, -2.5, -90, 2.35);
  const gr = new P.Obra('gravadorzinho', { ao: false }); gr.cx('liso', '#23241f', .14, .05, .22, 0, 0, 0); gr.cx('metal', '#8b8a78', .1, .006, .08, 0, .05, -.03); poe(g, gr.fim(), 4.72, -1.86, -90, 0);
  // moldura do espelho e o outro lado
  const m = new P.Obra('moldura', { ao: false }); for (const q of [-1, 1]) m.cx('latao', '#8a6c36', .09, 2.38, .07, q * .84, 0, 0); m.cx('latao', '#8a6c36', 1.77, .09, .07, 0, 0, 0); m.cx('latao', '#8a6c36', 1.77, .09, .07, 0, 2.29, 0); poe(g, m.fim(), -.5, -3.95, 0, .01);
  const r = P.sala({ larg: 10, prof: 8, alt: 2.8, parede: papel, lambri: .9, corLambri: '#3a2718', paredes: { sul: false }, aberturas: [{ parede: 'norte', x: 2.5 }] }); r.position.z = -8.15; g.add(r); const pr = P.porta({}); pr.position.set(2.5, 0, -12.2); g.add(pr); caixa(P, g, 'fosco', '#64785a', .15, 2.8, 3.5, -1.5, 0, -10.4);
  const v = placa(tela(16, 16, x => { const q = x.createLinearGradient(0, 0, 16, 16); q.addColorStop(0, 'rgba(150,190,180,.10)'); q.addColorStop(.5, 'rgba(60,90,85,.07)'); q.addColorStop(1, 'rgba(140,175,160,.09)'); x.fillStyle = q; x.fillRect(0, 0, 16, 16); }), 1.6, 2.2, { clara: true, transp: true }); v.name = 'vidro'; v.position.set(-.5, 1.2, -4.02); g.add(v);
  // cavalete com o desenho no vidro
  const c = new P.Obra('cavalete', { ao: false }); for (const q of [-1, 1]) c.haste('madeira', '#5b4128', [q * .24, 0, .1], [q * .27, 1.5, 0], .012); c.haste('madeira', '#5b4128', [.24, 0, -.34], [.26, 1.3, -.02], .012); c.cx('madeira', '#5b4128', .56, .03, .04, 0, .74, .02); poe(g, c.fim(), -3.1, 2.3, -24);
  return fecha(P, g);
}

// ---------- capítulo 3
export function luaPintada(w = 384, h = 352) { return tela(w, h, x => {
  const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0d1626'); q.addColorStop(.6, '#22344a'); q.addColorStop(1, '#31404a'); x.fillStyle = q; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) { x.strokeStyle = `rgba(${50 + (i * 37) % 40},${70 + (i * 13) % 40},${95 + (i * 7) % 40},.16)`; x.lineWidth = 2 + i % 4; const a = (i * 97) % w, b = (i * 61) % (h * .7); x.beginPath(); x.moveTo(a, b); x.lineTo(a + 22 + i % 20, b + 3 - i % 7); x.stroke(); }
  x.fillStyle = '#e4dbb0'; x.beginPath(); x.arc(w * .31, h * .35, 27, 0, 7); x.fill(); for (let i = 0; i < 26; i++) { x.strokeStyle = i % 2 ? '#c9bd8c' : '#f4edc9'; x.lineWidth = 3; x.beginPath(); x.arc(w * .31, h * .35, 4 + i % 23, i, i + 1.1); x.stroke(); } x.fillStyle = '#e4dbb0'; x.fillRect(w * .31 + 9, h * .35 + 22, 3, 26); x.fillRect(w * .31 - 5, h * .35 + 24, 2, 14);
  for (const [k, c] of [[0, '#1b2836'], [1, '#111b22']]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 12; i++) x.lineTo(i / 12 * w, h * (.66 + k * .12) - Math.abs(Math.sin(i * 1.7 + k * 2)) * h * .17); x.lineTo(w, h); x.fill(); }
  for (let i = 0; i < 170; i++) { x.strokeStyle = i % 3 ? 'rgba(70,92,100,.35)' : 'rgba(10,14,18,.5)'; x.lineWidth = 3; const a = (i * 83) % w, b = h * .7 + (i * 29) % (h * .3); x.beginPath(); x.moveTo(a, b); x.lineTo(a + 14, b - 9); x.stroke(); } }); }
export function jantar({ pecas: P }, x = 0, z = 0) {
  const g = grupo('jantar', x, z), s = P.sala({ larg: 11, prof: 8, alt: 2.8, parede: { papel: { padrao: 'damasco', fundo: '#92406c', desenho: '#4f2040', desgaste: .8 } }, lambri: .9, corLambri: '#4a3636', moldura: true, aberturas: [{ parede: 'sul', x: 0, base: .6, alt: 2, larg: 2.2 }] }); g.add(s);
  poe(g, P.mesa({ tipo: 'jantar', larg: 2.6, prof: 1.1, cor: '#442b26' }), 0, 0); for (const [a, b, r] of [[-1.7, 0, 90], [-.7, -.95, 0], [.7, -.95, 0], [1.7, 0, -90], [.7, .95, 180], [-.7, .95, 180]]) { poe(g, P.cadeira({ tipo: 'estofada', cor: '#3a2421', estofado: '#6b2a4a', semente: 2 }), a, b, r); } for (const [a, b] of [[-1.05, 0], [-.7, -.35], [.7, -.35], [1.05, 0], [.7, .35], [-.7, .35]]) poe(g, P.prato(), a, b, 0, .77);
  poe(g, solto(P.cortina({ larg: 2.5, alt: 2.15, cor: '#4e1f38' })), 0, 3.86, 180, .5, 'cortina'); poe(g, P.sofa({ larg: 1.9, cor: '#4b4549', manta: '#6b2a48' }), -4.2, 3, 135);
  [[0, -3.98, 0], [5.48, -2.6, -90], [-3, 3.98, 180], [-5.48, 2, 90]].forEach(([a, b, r], i) => { const q = P.quadro(bordadoCanvas([].concat(DOC3.find(d => d.id === 'c3.bordado' + (i + 1)).texto)[0], ['#7a2450', '#5a2c5e', '#8a2f3a', '#6a3a20'][i], i), { larg: .72, moldura: 'madeira', semente: i }), c = new THREE.Box3().setFromObject(q); poe(g, q, a, b, r, 1.6 - (c.max.y + c.min.y) / 2); });
  // painel pintado, preso embaixo: cai para fora
  const e = solto(new THREE.Group()); e.name = 'painel'; e.position.set(0, .45, 4.17); g.add(e); const p = placa(luaPintada(), 2.6, 2.4); p.rotation.y = PI; p.position.y = 1.2; e.add(p); const t = new P.Obra('sarrafos', { ao: false }); t.cx('madeira', '#7a5b38', 2.6, 2.4, .02, 0, 0, .02); for (const q of [-1.1, 0, 1.1]) t.cx('madeira', '#5e4226', .06, 2.4, .04, q, 0, .05); e.add(t.fim());
  const tj = P.sala({ larg: 9, prof: 3.6, alt: 4.6, piso: 'concreto', parede: 'tijolo', rodape: false, paredes: { norte: false }, teto: false }); tj.position.set(0, 0, 6.1); fecha(P, tj); tj.name = 'muro'; solto(tj); g.add(tj); poe(g, solto(P.lampada({ tipo: 'bulbo', fio: .5, acesa: true })), .5, 4.6, 0, 3.1, 'lampadaPano');
  return fecha(P, g);
}

// ---------- capítulo 4
export function galpao({ pecas: P }, x = 0, z = 0) {
  const g = grupo('galpao', x, z), s = P.sala({ larg: 16, prof: 11, alt: 5, piso: 'concreto', parede: 'tijolo', rodape: false, teto: false, paredes: { norte: false }, aberturas: [{ parede: 'leste', x: 2.5, larg: 1.6, alt: 2.4 }] }); g.add(s);
  // as costas do cenário: a casa é uma caixa de compensado
  const c = new P.Obra('caixote', { semente: 4 }), zf = -5.5, cor = i => ['#8a6a42', '#7c5c38', '#94744a', '#84643e'][i % 4]; let i = 0;
  for (const [a, w, y, h] of [[-3.7, 5.2, 0, 2.95], [3.7, 5.2, 0, 2.95], [0, 2.2, 0, .6], [0, 2.2, 2.6, .35]]) { const n = Math.max(1, Math.round(w / 1.15)); for (let k = 0; k < n; k++) c.cx('madeira', cor(i++), w / n - .01, h, .03, a - w / 2 + (k + .5) * w / n, y, zf, { ch: 0 }); }
  for (let k = -5; k <= 5; k++) if (Math.abs(k * 1.2) > 1.1) { c.cx('madeira', '#5e4226', .07, 2.95, .09, k * 1.2, 0, zf + .06); if (k % 2) c.haste('madeira', '#5e4226', [k * 1.2, 2.2, zf + .08], [k * 1.2, .02, zf + 1.1], .03, { quad: true }); }
  c.cx('madeira', '#5e4226', 12.6, .08, .09, 0, 2.9, zf + .06); c.cx('madeira', '#6b4d2e', 12.6, .04, 8, 0, 2.95, zf - 4.02, { ch: 0 }); for (let k = 0; k < 6; k++) c.cx('madeira', '#4e3720', 12.6, .1, .07, 0, 2.99, zf - .7 - k * 1.4, { ch: 0 }); for (const q of [-6.3, 6.3]) c.cx('madeira', '#7c5c38', .03, 2.95, 8, q, 0, zf - 4, { ch: 0 });
  c.cx('fosco', '#3a1f18', 2.4, 2.2, .02, 0, .5, zf - 3.4); g.add(c.fim());
  const f = P.sala({ larg: 26, prof: 12, alt: 8, piso: 'concreto', parede: 'tijolo', rodape: false, teto: false, paredes: { sul: false } }); f.position.set(0, -.01, -11.4); g.add(f); for (let k = 0; k < 5; k++) poe(g, P.viga({ comp: 26, tipo: 'metal', altura: .25 }), 0, -15 + k * 5, 0, 7.2);
  poe(g, P.quadroLuz({}), -7.95, -2, 90, 1.1); poe(g, P.mesa({ tipo: 'simples', larg: 2.4, prof: .7, alt: .88 }), 5.5, -2.8); poe(g, gravador(P), 5, -2.75, 0, .88, 'rolo');
  poe(g, solto(P.mala({ deitada: true, cor: '#3b2a20' })), 6.4, -2.8, 0, .88, 'maleta'); const sb = new P.Obra('sobras', { ao: false }), a = P.aleat(5); for (let k = 0; k < 26; k++) { const cx = a.entre(-.17, .17), cz = a.entre(-.12, .12), ry = a.entre(0, 6); sb.em(cx, .06 + k * .0012, cz, { ry }, () => { sb.cx('fosco', k % 4 ? '#4a2a1a' : '#6b3d22', a.entre(.05, .12), .0015, .012, 0, 0, 0, { ch: 0 }); for (const q of [-1, 1]) sb.cx('fosco', '#6b3d22', .009, .0015, .009, q * .045, 0, 0, { ry: PI / 4, ch: 0 }); }); } poe(g, sb.fim(), 6.4, -2.8, 0, .88);
  poe(g, solto(P.geladeira()), -7.5, 1.2, 90, 0, 'geladeira'); poe(g, P.cama({ tipo: 'ferro', coberta: '#55584a', arrumada: true, larg: .75 }), -6.6, 4.4, 90); poe(g, P.escrivaninha(), 3, 4.8, 180); poe(g, solto(P.maquinaEscrever()), 3, 4.8, 180, .76); poe(g, P.mesa({ tipo: 'simples', larg: 1.4 }), -3.6, 4.7, 180); poe(g, P.criadoMudo(), -7.6, 3.75, 90);
  poe(g, solto(P.calendario({ mes: 'MAIO', ano: '2013', inicio: 3, dias: 31, riscadosAte: 1 })), -7.97, 3.2, 90, 1.36, 'calendario');
  const pt = P.porta({ tipo: 'correr', larg: 1.6, alt: 2.4 }); P.encaixa(pt, s, 0, { recuo: 0 }); g.add(solto(pt)); pt.name = 'portao'; caixa(P, g, 'fosco', '#030303', .02, 3, 3, 8.9, 0, 2.5);
  // varal
  const vr = new P.Obra('varal', { ao: false }); vr.cil('fosco', '#2c2a26', .005, 4, 5.5, 1.85, -.6, { eixo: 'x' }); for (const q of [3.5, 7.5]) vr.cil('madeira', '#5e4226', .03, 2, q, 0, -.6); g.add(vr.fim()); const riso = tela(64, 88, x => { x.fillStyle = '#cfc4a0'; x.fillRect(0, 0, 64, 88); x.fillStyle = '#3a3428'; x.fillRect(8, 8, 26, 4); for (let k = 0; k < 12; k++) x.fillRect(8, 20 + k * 5, 30 + (k * 17) % 18, 2); }); for (let k = 0; k < 8; k++) { const f = solto(new THREE.Group()); f.name = 'folha' + k; f.position.set(3.85 + k * .47, 1.85, -.6); const q = placa(riso, .24, .33, { dupla: true }); q.position.y = -.17; f.add(q); g.add(f); }
  return fecha(P, g);
}
/** mural com os cartões que acendem um por um */
export function mural({ pecas: P }) {
  const g = solto(grupo('mural')); g.position.set(-1, 1.6, 5.42); g.rotation.y = PI; const f = placa(tela(256, 128, x => { x.fillStyle = '#6d4f2e'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 700; i++) { x.fillStyle = i % 2 ? '#5c4125' : '#7e5e38'; x.fillRect((i * 71) % 256, (i * 43) % 128, 2, 2); } x.fillStyle = '#2a1d10'; x.fillRect(12, 66, 232, 2); }), 3.2, 1.6); g.add(f);
  const horas = ['22h00', '22h30', '22h48', '22h55', '23h02', '23h10', '23h14'];
  horas.forEach((h, i) => { const falta = h === '23h02', d = placa(tela(96, 64, x => { x.fillStyle = falta ? '#2a1c10' : '#d8caa0'; x.fillRect(0, 0, 96, 64); x.fillStyle = falta ? '#c3372a' : '#2b2114'; x.font = 'bold 28px monospace'; x.textAlign = 'center'; x.fillText(h, 48, 28); if (!falta) for (let k = 0; k < 3; k++) x.fillRect(12, 38 + k * 8, 70 - k * 14, 3); else { x.strokeStyle = '#c3372a'; x.lineWidth = 3; x.strokeRect(4, 4, 88, 56); } }), .4, .27, {}); d.name = 'cartao' + (falta ? 'Falta' : i > 4 ? i - 1 : i); d.position.set((i - 3) * .435, i % 2 ? .28 : -.3, .012); d.material.emissive.set('#ffb45a'); d.material.emissiveMap = d.material.map; d.material.emissiveIntensity = 0; g.add(d); });
  return g;
}

// ---------- capítulo 5
export function estudio({ pecas: P }, x = 0, z = 0) {
  const g = grupo('estudio', x, z), s = P.sala({ larg: 14, prof: 7, alt: 2.8, piso: { mat: 'tecido', cor: '#4a1f1f' }, parede: { mat: 'reboco', cor: '#4b3330' }, lambri: .86, corLambri: '#43291b', aberturas: [{ parede: 'sul', x: -4 }] }); g.add(s);
  poe(g, P.mesa({ larg: 1.8, prof: .8, cor: '#5a3320' }), -3, 0); poe(g, solto(P.telefone({ cor: '#7a1c14' })), -3, 0, 0, .8, 'telefone'); poe(g, microfone(P), -3.55, -.1, 20, .8); poe(g, P.cadeira({ tipo: 'escritorio' }), -3, -.8, 10); poe(g, P.bancada({ larg: 1.2, painel: false }), -5.9, 0, 90); poe(g, gravador(P), -5.8, 0, 90, .88, 'rolo');
  const e = new P.Obra('espuma', { ao: false }); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) e.cx('tecido', (i + j) % 2 ? '#8d7672' : '#7b6562', .44, .44, .05, -6.4 + i * .46, .7 + j * .46, -3.46, { topo: .8 }); g.add(e.fim()); caixa(P, g, 'metal', '#3c4640', .12, 2.8, 7, 1, 0, 0);
  poe(g, P.arquivo({}), 2, -3.1); g.add(portaEm(P, s, 0, { tipo: 'metal', cor: '#6b2a22' }, 'porta'));
  // além da porta: máquinas e um vidro escuro no fundo
  const a = P.sala({ larg: 8, prof: 9, alt: 3.2, piso: 'concreto', parede: { mat: 'reboco', cor: '#2a2e2c' }, rodape: false, paredes: { norte: false } }); a.position.set(-4, 0, 8.2); g.add(a);
  const m = new P.Obra('maquinas', { ao: false }); for (let k = 0; k < 4; k++) { m.cx('metal', '#2b322f', .7, 2.1, .8, -6.6, 0, 5.4 + k * 1.1); } m.cx('metal', '#22241f', 3.4, .9, .1, -3.6, 0, 11.4); m.cx('vidro', '#0d1a1c', 3.4, 1.3, .03, -3.6, .9, 11.4); m.cx('metal', '#22241f', 3.4, 1, .1, -3.6, 2.2, 11.4); g.add(m.fim());
  const cd = P.cadeira({ tipo: 'escritorio', cor: '#1a1a18' }); poe(g, solto(cd), -3.5, 12.1, 180, 0, 'cadeira');
  const N = 34, li = new THREE.InstancedMesh(new THREE.BoxGeometry(.022, .022, .022), new THREE.MeshBasicMaterial(), N), M = new THREE.Matrix4(), cor = new THREE.Color(), r = P.aleat(9); for (let i = 0; i < N; i++) { M.setPosition(-6.23, .6 + Math.floor(i / 9) * .32 + r() * .06, 5.15 + (i % 9) * .46); li.setMatrixAt(i, M); li.setColorAt(i, cor.set(i % 5 === 0 ? '#ff3a1a' : i % 3 ? '#3f8f5a' : '#c98a2a')); } li.name = 'luzinhas'; li.userData.solto = true; g.add(li);
  return fecha(P, g);
}

// ---------- capítulo 6
export function transmissor({ pecas: P }, x = 0, z = 0, { contador = '372', limpa = false } = {}) {
  const g = grupo('transmissor', x, z), s = P.sala({ larg: 12, prof: 9, alt: 3.2, piso: 'concreto', parede: { mat: 'reboco', cor: '#4d4e3c' }, rodape: false, aberturas: [{ parede: 'norte', x: -2 }, { parede: 'sul', x: -4.6 }] }); g.add(s);
  g.add(portaEm(P, s, 0, { tipo: 'metal', cor: '#6b2a22' }, 'portaEstudio')); g.add(portaEm(P, s, 1, { tipo: 'metal', cor: '#4a4c3c' }, 'portaRua'));
  const t = new P.Obra('maquina', { ao: false }); for (let k = 0; k < 3; k++) { t.cx('metal', ['#46524c', '#4c5852', '#404b46'][k], .95, 2.1, .7, -1 + k, 0, 0); t.cx('fosco', '#0c0e0d', .72, .5, .02, -1 + k, 1.35, .35); for (let j = 0; j < 5; j++) t.cx('metal', '#2a302d', .7, .02, .02, -1 + k, .3 + j * .1, .35, { ch: 0 }); } for (let j = 0; j < 5; j++) { t.cil('fosco', '#1d1a16', .03, .03, -.3 + j * .15, 1.1, .36, { eixo: 'z', seg: 8 }); t.cx('metal', '#b0a98e', .016, .09, .03, -.3 + j * .15, 1.06, .38); } poe(g, t.fim(), -5.55, -1, 90);
  const V = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .055, .2, 8), new THREE.MeshStandardMaterial({ color: '#2a1206', emissive: '#ff7a20', emissiveIntensity: 0, roughness: .5 }), 9), M = new THREE.Matrix4(); for (let i = 0; i < 9; i++) { M.setPosition(-5.17, 1.57, -1 + (Math.floor(i / 3) - 1) + (i % 3 - 1) * .2); V.setMatrixAt(i, M); } V.name = 'valvulas'; V.userData.solto = true; g.add(V);
  poe(g, noAr(P), -5.12, -1, 90, 2.35); const bt = new P.Obra('botaoAr', { ao: false }); bt.cx('metal', '#8b8a78', .14, .14, .02, 0, -.07, 0); const bb = bt.parte('luz', 0, 0, .02, { eixo: 'z', de: 0, ate: -.012 }, { luz: '#ff3a20' }); bb.cil('luz', '#7a1c12', .04, .03, 0, 0, 0, { eixo: 'z', seg: 12 }); poe(g, solto(bt.fim()), -5.17, -.1, 90, 1.2, 'botaoAr');
  poe(g, P.mesa({ tipo: 'metal', larg: 1.5, prof: .75 }), 0, 0); poe(g, gravador(P, { contador }), 0, 0, 0, .8, 'gravador'); poe(g, microfone(P), .5, .15, -30, .8);
  // divisória, com vidro e gaveta de passagem
  const d = new P.Obra('divisoria', { ao: false }), k = '#4d4e3c'; d.cx('reboco', k, .12, 3.2, 2.5, 3, 0, -3.25); d.cx('reboco', k, .12, 3.2, 2.5, 3, 0, 3.25); d.cx('reboco', k, .12, .9, 4, 3, 0, 0); d.cx('reboco', k, .12, 1, 4, 3, 2.2, 0); for (const [y, h] of [[.88, .05], [2.17, .05]]) d.cx('metal', '#33372f', .16, h, 4.05, 3, y, 0); for (const q of [-2, 2]) d.cx('metal', '#33372f', .16, 1.3, .05, 3, .9, q); g.add(d.fim());
  const vd = placa(tela(256, 84, x => { x.fillStyle = 'rgba(110,140,130,.045)'; x.fillRect(0, 0, 256, 84); x.fillStyle = 'rgba(190,215,200,.05)'; for (const [i, w] of [[30, 16], [54, 5], [170, 24], [202, 4]]) { x.beginPath(); x.moveTo(i + 40, 0); x.lineTo(i + 40 + w, 0); x.lineTo(i + w, 84); x.lineTo(i, 84); x.fill(); } }), 4, 1.3, { clara: true, transp: true, dupla: true }); vd.name = 'vidro'; vd.rotation.y = -PI / 2; vd.position.set(3, 1.55, 0); g.add(vd);
  const gv = new P.Obra('gaveta', { ao: false }); gv.cx('metal', '#6c6d62', .34, .1, .3, 0, 0, 0); gv.cx('fosco', '#14140f', .3, .02, .26, 0, .085, 0); poe(g, solto(gv.fim()), 2.9, .8, 0, .93, 'gaveta');
  // sala dela
  const w = new P.Obra('mesaDela', { ao: false }); w.cx('madeira', '#5b4128', .7, .04, 1.7, 3.8, .74, 0); for (const a of [3.5, 4.1]) for (const b of [-.78, .78]) w.cx('madeira', '#46301c', .05, .74, .05, a, 0, b); g.add(w.fim());
  if (!limpa) poe(g, tesoura(P), 3.72, .2, 90, .78, 'tesoura'); poe(g, termica(P), 3.75, .62, 0, .78, 'termica'); poe(g, solto(P.telefone({ cor: '#1d1d18' })), 3.8, -.5, -90, .78, 'telefone'); poe(g, gravador(P, { contador: '000' }), 5.6, -1.4, -90, .88, 'rolo'); poe(g, P.bancada({ larg: 1.2, painel: false }), 5.65, -1.4, -90);
  poe(g, solto(P.cadeira({ cor: '#4a3020' })), 4.85, 0, -90, 0, 'cadeira'); poe(g, P.criadoMudo(), 5.7, 1.9, -90);
  const it = new P.Obra('caixinha', { ao: false }); it.cx('metal', '#8b8a78', .12, .05, .16, 0, 0, 0); const l = it.parte('luz', 0, .05, -.05, null, { luz: '#ff2a14' }); l.cx('luz', '#4a0f0a', .03, .016, .03, 0, 0, 0, { ch: 0 }); const b = it.parte('botao', 0, .05, .03, { eixo: 'y', de: 0, ate: -.01 }); b.cil('liso', '#c9c1a6', .022, .016, 0, 0, 0, { seg: 10 }); poe(g, solto(it.fim()), 3.72, -.12, -90, .78, 'caixinha'); poe(g, microfone(P), 3.58, .42, -90, .78, 'micDela');
  const tv = new P.Obra('trava', { ao: false }); tv.cx('metal', '#7c7a66', .14, .2, .07, 0, 0, 0); const tl = tv.parte('luz', 0, .15, .036, null, { luz: '#ff2a14', aceso: true }); tl.cx('luz', '#4a0f0a', .03, .02, .01, 0, 0, 0, { ch: 0 }); poe(g, solto(tv.fim()), -4.02, 4.44, 180, 1.05, 'trava');
  return fecha(P, g);
}

// ---------- a cidade à noite: janelas que acendem uma a uma
export function cidade({ pecas: P }, x = 0, z = 0) {
  const g = grupo('cidade', x, z), o = new P.Obra('casas', { ao: false }), r = P.aleat(11), jan = [];
  for (let f = 0; f < 5; f++) for (let i = 0; i < 13; i++) { const h = r.entre(.9, 2.1) + (r() < .12 ? 2 : 0), w = r.entre(1.3, 2.3), px = (i - 6) * 2.6 + r.entre(-.5, .5) + (f % 2) * 1.2, pz = -f * 4.2, y = f * 1.15 - 1; o.cx('fosco', ['#11151c', '#0d1118', '#151922'][(i + f) % 3], w, h, 1.8, px, y, pz, { ch: 0 }); if (h < 2.2) o.cx('fosco', '#0a0c12', w * .75, .4, 1.9, px, y + h, pz, { topo: .2, ch: 0 }); const n = h > 2.4 ? 5 : r.int(1, 2); for (let k = 0; k < n; k++) jan.push([px + r.entre(-.32, .32) * w, y + (h > 2.4 ? .5 + k * .6 : h * .55), pz + .92]); }
  const c = new P.Obra('igreja', { ao: false }); c.cx('fosco', '#141821', 1.1, 4.6, 1.1, 5.2, 2, -10); c.cx('fosco', '#0f131a', 1.15, 1.5, 1.15, 5.2, 6.6, -10, { topo: .05, ch: 0 }); g.add(o.fim(), c.fim());
  const N = jan.length, li = new THREE.InstancedMesh(new THREE.PlaneGeometry(.3, .36), new THREE.MeshBasicMaterial({ fog: false }), N), M = new THREE.Matrix4(); jan.forEach((p, i) => { M.setPosition(...p); li.setMatrixAt(i, M); li.setColorAt(i, new THREE.Color('#05070a')); }); li.name = 'janelas'; li.userData.solto = true; li.frustumCulled = false;
  const ordem = jan.map((_, i) => ((i * 7919) % N) / N), cor = new THREE.Color(), esc = new THREE.Color('#05070a'); g.add(li);
  /** k de 0 a 1: quantas já acenderam. Só depende de k. */
  li.userData.acende = k => { for (let i = 0; i < N; i++) { const q = Math.min(1, Math.max(0, (k * 1.05 - ordem[i]) * 30)); li.setColorAt(i, cor.set(i % 7 === 0 ? '#9fc0c8' : i % 3 ? '#f0a640' : '#e07f2c').lerp(esc, 1 - q)); } li.instanceColor.needsUpdate = true; };
  return fecha(P, g);
}

// ---------- lado de fora, ao amanhecer
export function rua({ pecas: P }, x = 0, z = 0) {
  const g = grupo('rua', x, z), ceu = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 94, 24, 1, true), new THREE.MeshBasicMaterial({ fog: false, side: THREE.BackSide, map: new THREE.CanvasTexture(tela(8, 128, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); [[0, '#27303f'], [.45, '#5b5a5e'], [.68, '#a8704a'], [.8, '#e0a050'], [.86, '#8a5a3c'], [1, '#2a241f']].forEach(e => q.addColorStop(...e)); c.fillStyle = q; c.fillRect(0, 0, w, h); })) })); ceu.material.map.colorSpace = THREE.SRGBColorSpace; ceu.userData.solto = true; ceu.position.y = 22; g.add(ceu);
  const sol = new THREE.Mesh(new THREE.CircleGeometry(2.3, 14), new THREE.MeshBasicMaterial({ color: '#ffd898', fog: false })); sol.name = 'sol'; sol.position.set(7, 5.2, 45); sol.rotation.y = PI; sol.userData.solto = true; g.add(sol);
  const o = new P.Obra('morro', { semente: 3, ao: false }), r = o.r; o.cx('terra', '#4b4236', 60, .1, 44, 0, -.1, 21, { ch: 0 }); for (let i = 0; i < 16; i++) o.cil('fosco', i % 2 ? '#2f2f33' : '#26282d', r.entre(6, 11), r.entre(2.5, 5.5), -50 + i * 6.6, -.5, r.entre(38, 43), { r1: .8, seg: 6 });
  o.cx('concreto', '#6d675a', 2.2, .16, 1.2, 0, 0, .65); o.cx('concreto', '#625c50', 2.6, .08, 1.7, 0, 0, .9);
  for (let i = 0; i < 60; i++) { const a = r.entre(-14, 14), b = r.entre(3, 24); o.cx('grama', '#5d5a38', .05, r.entre(.1, .32), .02, a, 0, b, { ry: r() * 3, ch: 0 }); }
  // antena treliçada
  const A = '#5a2f26', ax = -7, az = 17, H = 21; for (let k = 0; k < 14; k++) { const y0 = k * H / 14, y1 = (k + 1) * H / 14, l = y => 1.25 * (1 - y / H * .82), c = (i, y) => [ax + [-1, 1, 1, -1][i] * l(y) / 2, y, az + [-1, -1, 1, 1][i] * l(y) / 2]; for (let i = 0; i < 4; i++) { o.haste('metal', k % 2 ? '#8b8478' : A, c(i, y0), c(i, y1), .045, { quad: true }); o.haste('metal', k % 2 ? '#8b8478' : A, c(i, y0), c((i + 1) % 4, y1), .028, { quad: true }); } } o.cil('metal', '#777', .03, 3, ax, H, az); g.add(o.fim());
  const lz = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3018', fog: false })); lz.name = 'luzAntena'; lz.position.set(ax, H + 3, az); lz.userData.solto = true; g.add(lz);
  const s = P.sala({ larg: 14, prof: 3, alt: 4.2, piso: 'concreto', parede: 'reboco', rodape: false, aberturas: [{ parede: 'sul', x: 0 }] }); s.position.z = -1.58; g.add(s); g.add((() => { const d = portaEm(P, s, 0, { tipo: 'metal', cor: '#5a4a3a' }, 'portaFora'); d.position.z += -1.58; return d; })());
  // furgão
  const v = new P.Obra('furgao', { ao: false }), k = '#8a8672'; v.cx('metal', k, 1.8, 1.35, 3.1, 0, .45, -.5, { ch: .06 }); v.cx('metal', k, 1.76, .7, 1, 0, .45, 1.5, { ch: .06 }); v.cx('metal', k, 1.7, .62, .85, 0, 1.14, 1.35, { topo: [1, .55], ch: .04 }); v.cx('brilho', '#1a2226', 1.5, .42, .03, 0, 1.24, 1.68, { rx: -.42 }); for (const q of [-1, 1]) { v.cx('brilho', '#1a2226', .02, .38, .5, q * .9, 1.28, .75); v.cx('fosco', '#e0d6b0', .2, .13, .03, q * .62, .72, 2.01); for (const b of [-1.4, 1.35]) v.cil('fosco', '#14120f', .33, .2, q * .82, .33, b, { eixo: 'x', seg: 10 }); } v.cx('metal', '#55524a', 1.8, .1, .1, 0, .4, 2.02); poe(g, v.fim(), 3.9, 5.2, 200);
  return fecha(P, g);
}
// ---------- 1988
/** sala sem janelas, uma cadeira, uma lâmpada */
export function salaVazia({ pecas: P }, x = 0, z = 0) {
  const g = grupo('salaVazia', x, z), s = P.sala({ larg: 4, prof: 4, alt: 2.7, piso: 'concreto', parede: { mat: 'azulejo', cor: '#7d8a72' }, rodape: false }); g.add(s); poe(g, P.cadeira({ tipo: 'metal' }), 0, 0); poe(g, solto(P.lampada({ tipo: 'pendente', acesa: true, fio: .55 })), 0, .35, 0, 2.7, 'lampada'); poe(g, P.arquivo({}), -1.5, -1.6); return fecha(P, g);
}
/** corredor e quarto queimando, com a porta no meio (z = -2.5) */
export function corredor({ pecas: P }, x = 0, z = 0) {
  const g = grupo('corredor', x, z), o = new P.Obra('paredes', { semente: 8, ao: false }), a = '#3a2418', b = '#17100d';
  for (const q of [-1, 1]) { o.cx('reboco', a, .1, 2.6, 5.5, q * 1.05, 0, .25, { ch: 0 }); o.cx('madeira', b, .04, .9, 5.5, q * .99, 0, .25, { ch: 0 }); o.cx('reboco', a, .56, 2.6, .12, q * .76, 0, -2.5, { ch: 0 }); o.cx('reboco', b, .1, 2.6, 4, q * 2.2, 0, -4.6, { ch: 0 }); o.cx('reboco', b, 1.3, 2.6, .1, q * 1.7, 0, -2.52, { ch: 0 }); }
  o.cx('reboco', b, .96, .42, .12, 0, 2.18, -2.5, { ch: 0 }); o.cx('assoalho', '#3a2417', 2.2, .05, 5.5, 0, -.05, .25, { ch: 0 }); o.cx('assoalho', '#1c120d', 4.4, .05, 4.2, 0, -.05, -4.6, { ch: 0 }); o.cx('madeira', '#120c0a', 2.2, .06, 5.5, 0, 2.6, .25, { ch: 0 }); o.cx('madeira', '#0c0807', 4.4, .06, 4.2, 0, 2.6, -4.6, { ch: 0 }); o.cx('reboco', b, 4.4, 2.6, .1, 0, 0, -6.6, { ch: 0 });
  for (let i = 0; i < 9; i++) o.haste('madeira', '#0c0807', [o.r.entre(-1.8, 1.8), .02, -5 - o.r()], [o.r.entre(-1.8, 1.8), o.r.entre(.1, 1.6), -5.4 - o.r()], .04, { quad: true }); g.add(o.fim()); return fecha(P, g);
}
export { sapatos, ruido };
