// Peças próprias do capítulo 2: espelho grande, manequim, cavalete, marcas do chão e miudezas do hall.
import { THREE, P, novo, plano, semAmigos, desenhaEm } from './cap1_comum.js';
const { Obra, escurece } = P, PI = Math.PI, SERIF = 'Georgia,"Times New Roman",serif';

/** vidro do espelho: parede norte, x -1.3 a 0.3, y 0.1 a 2.3, plano z -3.95 */
export const ESP = { x0: -1.3, x1: .3, y0: .1, y1: 2.3, z: -3.95 }, K = { x: -3.5, z: 3.2, olho: 1.6 };
export function espelhoGrande() {
  const o = new Obra('c2_espelho_moldura', { semente: 3, ao: false }), w = ESP.x1 - ESP.x0, h = ESP.y1 - ESP.y0, m = 'verniz', c = '#2c1c10';
  for (const s of [-1, 1]) { o.cx(m, c, .11, h + .2, .07, s * (w / 2 + .055), -.1, .035, { ch: .012 }); o.cx('latao', '#8a6c36', .012, h, .012, s * (w / 2 + .008), 0, .064, { ch: 0 }); }
  o.cx(m, c, w + .22, .11, .07, 0, -.1, .035, { ch: .012 }); o.cx(m, c, w + .22, .11, .07, 0, h, .035, { ch: .012 }); o.cx(m, escurece(c, 1.3), w + .34, .06, .1, 0, h + .11, .05, { ch: .014 }); for (const y of [-.006, h - .006]) o.cx('latao', '#8a6c36', w, .012, .012, 0, y, .064, { ch: 0 });
  o.ext(m, escurece(c, 1.4), [[-.3, 0], [.3, 0], [.2, .06], [.07, .1], [0, .16], [-.07, .1], [-.2, .06]], .04, 0, h + .17, .045, { ch: .008 });
  const g = o.fim(); g.name = 'c2_espelho_moldura'; g.position.set((ESP.x0 + ESP.x1) / 2, ESP.y0, -4); return g;
}
export function criaEspelho(motor, esconde = () => []) {
  const w = ESP.x1 - ESP.x0, h = ESP.y1 - ESP.y0, alvo = new THREE.WebGLRenderTarget(512, 704, { type: THREE.HalfFloatType });
  const c = novo(48, 66), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 48, 66); gr.addColorStop(0, '#4a5648'); gr.addColorStop(.45, '#2a3529'); gr.addColorStop(1, '#121812'); x.fillStyle = gr; x.fillRect(0, 0, 48, 66); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${i % 3 ? '160,175,140' : '10,14,8'},.07)`; x.beginPath(); x.ellipse((i * 17) % 48, (i * 29) % 66, 4 + i % 9, 6 + i % 11, i, 0, 7); x.fill(); } x.fillStyle = 'rgba(8,10,6,.5)'; x.beginPath(); x.ellipse(26, 50, 9, 24, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(26, 23, 5, 6.5, 0, 0, 7); x.fill();
  const emb = P.texturaDe(c); emb.magFilter = THREE.LinearFilter; const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, inv = uv.clone(); for (let i = 0; i < inv.count; i++) inv.setX(i, 1 - inv.getX(i));
  const mE = new THREE.MeshBasicMaterial({ map: emb, color: 0xb8c4b0 }), mN = new THREE.MeshBasicMaterial({ map: alvo.texture, fog: false, color: 0xe6f0e2 }), malha = new THREE.Mesh(g, mE); malha.name = 'c2_espelho'; malha.position.set((ESP.x0 + ESP.x1) / 2, (ESP.y0 + ESP.y1) / 2, ESP.z); malha.userData.solto = true;
  // olho refletido no plano do vidro, janela = a própria moldura
  const d = K.z - ESP.z, n = d + .03, e = n / d, cam = new THREE.PerspectiveCamera(); cam.position.set(K.x, K.olho, ESP.z - d); cam.rotation.set(0, PI, 0); cam.updateMatrixWorld(true);
  cam.projectionMatrix.makePerspective(-(ESP.x1 - K.x) * e, -(ESP.x0 - K.x) * e, (ESP.y1 - K.olho) * e, (ESP.y0 - K.olho) * e, n, 40); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateProjectionMatrix = () => {};
  let nitido = false;
  return {
    malha, alvo, cam, get nitido() { return nitido; },
    refaz() { const f = motor.cena.fog, fd = f?.density, fora = esconde().filter(o => o?.visible), v = malha.visible; malha.visible = false; fora.forEach(o => { o.visible = false; }); if (f) f.density = fd * .35; try { return semAmigos(motor, () => desenhaEm(motor, alvo, cam)); } finally { malha.visible = v; fora.forEach(o => { o.visible = true; }); if (f) f.density = fd; } },
    /** nítido só para quem está na marca */
    mostra(sim) { if (sim === nitido) return; nitido = sim; if (sim) this.refaz(); malha.material = sim ? mN : mE; g.setAttribute('uv', sim ? inv : uv); },
    solta() { alvo.dispose(); mE.dispose(); mN.dispose(); },
  };
}

/** manequim de costura com capa de chuva. partes.cabeca gira; frente +Z */
export function manequim() {
  const o = new Obra('c2_manequim', { semente: 7 }), k = '#93690f', k2 = escurece(k, .82), pano = '#b9ab8c';
  for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5; o.haste('metal', '#3a3c3a', [0, .13, 0], [Math.sin(a) * .23, .07, Math.cos(a) * .23], .013); o.cil('fosco', '#171614', .032, .022, Math.sin(a) * .235, .032, Math.cos(a) * .235, { eixo: 'x', seg: 10 }); } o.cil('metal', '#4a4c4a', .02, .9, 0, .12, 0);
  o.loft('tecido', k, [{ y: .34, rx: .3, rz: .235 }, { y: .55, rx: .275, rz: .21 }, { y: .85, rx: .235, rz: .175 }, { y: 1.12, rx: .215, rz: .15 }, { y: 1.34, rx: .222, rz: .135 }, { y: 1.44, rx: .18, rz: .11 }, { y: 1.5, rx: .085, rz: .08 }], 0, 0, 0, { seg: 14 });
  for (const s of [-1, 1]) { o.loft('tecido', k2, [{ y: -.6, rx: .062, rz: .066, x: s * .075, z: .05 }, { y: -.3, rx: .066, rz: .068, x: s * .05, z: .015 }, { y: 0, rx: .068, rz: .066 }], s * .205, 1.4, 0, { seg: 8 }); o.cx('tecido', escurece(k, .7), .11, .012, .05, s * .11, .82, .165, { ch: .004, rx: -.1 }); }
  for (let i = 0; i < 6; i++) o.cil('latao', '#5a4a20', .011, .008, 0, 1.33 - i * .14, .137 + i * .0135, { eixo: 'z', seg: 7 }); o.cx('tecido', escurece(k, .72), .018, 1, .006, .035, .36, .19, { ch: 0, rx: -.085 });
  // cabeça: pano costurado, sem boca, dentro do capuz
  const c = o.parte('cabeca', 0, 1.5, 0, { eixo: 'ry', de: 0, ate: 6.28 }); c.cil('tecido', pano, .045, .08, 0, -.03, 0); c.esf('tecido', pano, .098, 0, .13, 0, { s: [.86, 1.16, .95] });
  c.loft('tecido', k, [{ y: -.02, rx: .125, rz: .115, z: -.02 }, { y: .07, rx: .135, rz: .125, z: -.025 }, { y: .17, rx: .128, rz: .125, z: -.025 }, { y: .24, rx: .085, rz: .09, z: -.03 }, { y: .262, rx: .02, rz: .03, z: -.035 }], 0, 0, 0, { seg: 12 });
  c.anel('tecido', escurece(k, .6), .088, .017, 0, .12, .088, { s: [1, 1.2, 1] });
  const f = novo(96, 112), x = f.getContext('2d'); x.fillStyle = pano; x.beginPath(); x.ellipse(48, 56, 46, 55, 0, 0, 7); x.fill(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${i % 2 ? '60,45,25' : '240,230,200'},.12)`; x.fillRect((i * 37) % 96, (i * 53) % 112, 5, 1); } const g = x.createRadialGradient(48, 60, 20, 48, 56, 56); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,12,4,.8)'); x.fillStyle = g; x.fillRect(0, 0, 96, 112);
  const ponto = (a, b, d, e) => { x.strokeStyle = '#1d130b'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }; for (const s of [-1, 1]) { x.fillStyle = 'rgba(30,18,8,.55)'; x.beginPath(); x.ellipse(48 + s * 18, 46, 12, 9, 0, 0, 7); x.fill(); ponto(48 + s * 18 - 7, 40, 48 + s * 18 + 7, 52); ponto(48 + s * 18 + 7, 40, 48 + s * 18 - 7, 52); } ponto(48, 8, 48, 88); for (let i = 0; i < 9; i++) ponto(43, 14 + i * 9, 53, 12 + i * 9); // costura no meio, nada onde seria a boca
  c.img(f, .15, .19, 0, .125, .126, { alfa: true, geo: (() => { const q = new THREE.PlaneGeometry(.15, .19, 4, 4), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -2.2 * p.getX(i) ** 2 - 1.1 * p.getY(i) ** 2); q.computeVertexNormals(); return q; })() });
  return o.fim();
}

/** cavalete: vidro de 0,5 m entre dois pés finos (o desenho encaixa com o centro em y 1.55) */
export function cavalete() {
  const o = new Obra('c2_cavalete', { semente: 2, ao: false }), k = '#3b2918', w = .5;
  for (const s of [-1, 1]) { o.cx('madeira', k, .024, 1.86, .026, s * (w / 2 + .012), 0, 0, { ch: .004 }); o.cx('madeira', k, .034, .035, .32, s * (w / 2 + .012), 0, 0, { ch: .006 }); o.haste('madeira', k, [s * (w / 2 + .012), .03, -.13], [s * (w / 2 + .012), .5, 0], .009); }
  o.cx('madeira', k, w, .03, .022, 0, .42, 0); o.cx('madeira', escurece(k, 1.25), w + .02, .035, .07, 0, 1.24, .012, { ch: .006 }); o.cx('madeira', k, w, .024, .022, 0, 1.836, 0); for (const s of [-1, 1]) o.cx('latao', '#8a6c36', .03, .012, .02, s * .08, 1.7, .012, { ch: 0 });
  // vidro quase invisível: só um brilho frio, para o desenho ficar sobre o espelho
  const g = o.fim(), v = new THREE.Mesh(new THREE.PlaneGeometry(w, .56), new THREE.MeshBasicMaterial({ color: '#b9d2c4', transparent: true, opacity: .06, depthWrite: false, side: THREE.DoubleSide })); v.position.y = 1.555; v.userData.semRaio = true; v.name = 'c2_vidro_cavalete'; g.add(v);
  // alvo da mira na altura do vidro (malha instanciada: o realce do motor não a pinta)
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, .56, .01), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 1); m.setMatrixAt(0, new THREE.Matrix4()); m.position.y = 1.555; m.frustumCulled = false; m.name = 'c2_alvo_cavalete'; g.add(m); g.userData.alvo = m; return g;
}

/** disco de latão gravado no chão */
export function marca(letra) { const c = novo(128), x = c.getContext('2d'); x.fillStyle = '#a8843f'; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill(); x.strokeStyle = '#4a3414'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.stroke(); x.fillStyle = '#2c1d0a'; x.font = `700 84px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letra, 64, 69); const m = plano(c, .4, .4, { alfa: true }); m.rotation.x = -PI / 2; m.position.y = .012; m.name = 'c2_marca_' + letra; return m; }
export function marcaK(linhas) { const c = novo(320, 224), x = c.getContext('2d'); x.fillStyle = '#a8843f'; x.beginPath(); x.roundRect(0, 0, 320, 224, 18); x.fill(); x.strokeStyle = '#4a3414'; x.lineWidth = 7; x.strokeRect(14, 14, 292, 196); x.fillStyle = '#2c1d0a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 50px ${SERIF}`; linhas.forEach((l, i) => x.fillText(l, 160, 54 + i * 60, 270)); const m = plano(c, .74, .52, { alfa: true }); m.rotation.x = -PI / 2; m.position.set(K.x, .012, K.z); m.name = 'c2_marca_K'; return m; }

export function placaNoAr(texto) { const g = new THREE.Group(), o = new Obra('c2_placa', { ao: false }); o.cx('metal', '#2a2523', .56, .2, .07, 0, -.1, .035, { ch: .008 }); g.add(o.fim()); const f = (fundo, cor) => { const c = novo(256, 84), x = c.getContext('2d'); x.fillStyle = fundo; x.fillRect(0, 0, 256, 84); x.fillStyle = cor; x.font = '700 58px "Arial Narrow",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 128, 45); return c; }; const a = plano(f('#2a0d0a', '#7b3022'), .5, .16), b = plano(f('#ff3a1c', '#fff0d0'), .5, .16, { basico: true }); a.position.z = b.position.z = .0715; b.visible = false; b.name = 'c2_placa_acesa'; g.add(a, b); g.name = 'c2_placa_no_ar'; g.userData.acende = v => { a.visible = !v; b.visible = v; }; return g; }

/** plaquinha de latão com nome; frente +Z, costas em z=0 */
export function plaquinha(nome) { const c = novo(256, 72), x = c.getContext('2d'); x.fillStyle = '#b08d48'; x.fillRect(0, 0, 256, 72); x.strokeStyle = '#4a3414'; x.lineWidth = 6; x.strokeRect(5, 5, 246, 62); x.fillStyle = '#241706'; x.font = `700 48px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nome, 128, 39, 226); const g = new THREE.Group(), o = new Obra('c2_plaquinha', { ao: false }); o.cx('latao', '#7a5f2c', .27, .08, .008, 0, -.04, .004, { ch: 0 }); const f = plano(c, .262, .0737); f.position.z = .0088; g.add(o.fim(), f); g.name = 'c2_plaquinha_' + nome; return g; }

export function chapeleira() { const o = new Obra('c2_chapeleira', { semente: 5 }), k = '#5a3a20'; o.torno('verniz', k, [[.17, 0], [.17, .03], [.05, .07], [.03, .2], [.028, 1], [.036, 1.05], [.026, 1.1], [.024, 1.72], [.04, 1.76], [.012, 1.82], [0, 1.83]], 0, 0, 0, { seg: 10 }); for (let i = 0; i < 6; i++) o.em(0, 0, 0, { ry: i * PI / 3 + .3 }, () => o.tubo('verniz', k, [[0, 1.6, .02], [0, 1.63, .11], [0, 1.7, .16], [0, 1.76, .15]], .011, { seg: 7 })); return o.fim(); }

export function lustre() { const o = new Obra('c2_lustre', { semente: 4, ao: false }), k = '#6b5226'; o.cil('latao', k, .05, .03, 0, -.03, 0); o.cil('fosco', '#1a1713', .006, .34, 0, -.36, 0); o.torno('latao', k, [[0, -.62], [.03, -.6], [.05, -.52], [.025, -.46], [.02, -.36]], 0, 0, 0, { seg: 12 }); for (let i = 0; i < 6; i++) o.em(0, 0, 0, { ry: i * PI / 3 }, () => { o.tubo('latao', k, [[0, -.54, .02], [0, -.62, .14], [0, -.58, .27], [0, -.5, .3]], .008, { seg: 8 }); o.cil('latao', k, .032, .012, 0, -.5, .3); o.cil('liso', '#c9bd98', .012, .07, 0, -.488, .3); }); const l = o.parte('luz', 0, 0, 0, null, { luz: '#e8c878', aceso: true }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; if (i !== 2 && i !== 5) l.esf('luz', '#e3dcc4', .016, Math.sin(a) * .3, -.4, Math.cos(a) * .3, { s: [1, 1.7, 1], seg: 7 }); } return o.fim(); }

/** vidro de remédio com dois dentes */
export function vidroDentes() { const o = new Obra('c2_vidro', { ao: false }); o.torno('vidro', '#a9b8a0', [[0, 0], [.022, 0], [.0235, .004], [.0235, .046], [.015, .054], [.015, .06]], 0, 0, 0, { seg: 12 }); o.cx('papel', '#c9bb95', .03, .02, .001, 0, .018, .0235, { ch: 0 }); for (const [x, z, r] of [[-.007, .003, .4], [.008, -.003, -.7]]) o.em(x, .003, z, { rz: r }, () => { o.cx('liso', '#d8cba0', .011, .012, .009, 0, .011, 0, { ch: .003 }); for (const s of [-1, 1]) o.cx('liso', '#4a2016', .0045, .013, .006, s * .003, 0, 0, { ch: .001 }); }); return o.fim(); }

/** teclas do relógio: placa com seis teclas e a trava do pêndulo. userData.teclas = [[parte, minutos]], userData.soltar */
export function teclasRelogio(soltar) {
  const o = new Obra('c2_teclas', { ao: false }), L = [['-1 h', -60], ['-5', -5], ['-1', -1], ['+1', 1], ['+5', 5], ['+1 h', 60]], T = []; o.cx('latao', '#7a5f2c', .42, .15, .008, 0, -.075, .004, { ch: .002 });
  L.forEach(([n, m], i) => { const t = o.parte('teclas[]', (i - 2.5) * .066, .034, .008, { eixo: 'z', de: 0, ate: -.005 }); t.cx('latao', '#c19a4c', .058, .05, .012, 0, -.025, .006, { ch: .003 }); T.push([t.g, m]); const c = novo(116, 100), x = c.getContext('2d'); x.fillStyle = '#c19a4c'; x.fillRect(0, 0, 116, 100); x.fillStyle = '#1f1406'; x.font = '700 50px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 58, 53, 104); t.img(c, .05, .043, 0, 0, .0125); });
  const s = o.parte('soltar', 0, -.036, .008, { eixo: 'z', de: 0, ate: -.006 }); s.cx('latao', '#8a3a22', .39, .048, .012, 0, -.024, .006, { ch: .003 }); { const c = novo(780, 88), x = c.getContext('2d'); x.fillStyle = '#7d2f1c'; x.fillRect(0, 0, 780, 88); x.fillStyle = '#f0dfb0'; x.font = '700 58px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(soltar, 390, 47); s.img(c, .372, .042, 0, 0, .0125); }
  const g = o.fim(); g.userData.teclas = T; g.userData.soltar = s.g; return g;
}
