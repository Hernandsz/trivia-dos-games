// Peças próprias do capítulo 5. Origem no chão (ou nas costas, quando de parede), frente para +Z, metros.
import { THREE, tela, simbolo, SANS } from './cap5_comum.js';

export const SIMBOLOS = ['circulo', 'onda', 'triangulo', 'cruz', 'quadrado'];   // ordem na mesa, da esquerda para a direita
const CORES = { circulo: '#b8452f', onda: '#c9a23a', triangulo: '#5b7f8f', cruz: '#a89f8c', quadrado: '#5d7a4a' };
const plano = (c, w, h, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE[o.brilha ? 'MeshBasicMaterial' : 'MeshStandardMaterial']({ map: t, transparent: !!o.alfa, ...(o.brilha ? {} : { roughness: 0.9 }) })); m.receiveShadow = !o.brilha; return m; };
export const repinta = (m, fn) => { const c = m.material.map.image, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); fn(x, c.width, c.height); m.material.map.needsUpdate = true; };
export { plano };

let espumaMat = null;
/** espuma acústica em cunhas, clara e escura em xadrez */
export function espuma(pecas) {
  if (espumaMat) return espumaMat;
  const c = tela(128, 128, (x) => {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) {
      const de = (i + j) % 2, a = i * 64, b = j * 64, g = de ? x.createLinearGradient(a + k * 16, 0, a + k * 16 + 16, 0) : x.createLinearGradient(0, b + k * 16, 0, b + k * 16 + 16);
      g.addColorStop(0, '#1b1a1c'); g.addColorStop(0.45, '#a09a98'); g.addColorStop(0.55, '#8b8684'); g.addColorStop(1, '#151416'); x.fillStyle = g; de ? x.fillRect(a + k * 16, b, 16, 64) : x.fillRect(a, b + k * 16, 64, 16);
    }
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${i % 3 ? '10,8,8' : '120,100,80'},.18)`; x.fillRect((i * 53) % 128, (i * 97) % 128, 2, 2); }
  });
  espumaMat = pecas.matCanvas(c, { esc: 0.45, rugosidade: 1, chave: 'cap5espuma' }); return espumaMat;
}

/** Mesa de cabos. partes: painel (grupo), plugues{}, saidas[] ; poe(simbolo, canal|null), arrasta(simbolo, ponto), luz(estado) */
export function mesaDeCabos(pecas, A) {
  const o = new pecas.Obra('mesaDeCabos', { semente: 4 });
  o.cx('madeira', '#4a3222', 1.6, 0.04, 0.6, 0, 0.7, 0); for (const s of [-1, 1]) o.cx('madeira', '#3c281b', 0.05, 0.7, 0.56, s * 0.74, 0, 0); o.cx('madeira', '#35241a', 1.46, 0.3, 0.02, 0, 0.36, -0.24);
  o.cx('metal', '#3c3f3e', 1.56, 0.66, 0.2, 0, 0.74, -0.18, { ch: 0.012 }); o.cx('fosco', '#1a1a1b', 1.5, 0.03, 0.2, 0, 0.74, 0.08);
  for (let i = 0; i < 12; i++) { o.cil('liso', '#1b1a19', 0.016, 0.02, -0.66 + i * 0.12, 0.77, 0.12, { seg: 8 }); o.cx('liso', '#cfc6ae', 0.004, 0.003, 0.014, -0.66 + i * 0.12, 0.79, 0.12, { ch: 0 }); }
  const g = o.fim(), painel = new THREE.Group(); painel.name = 'mesa_painel'; painel.position.set(0, 1.07, -0.076); g.add(painel);
  const X = i => -0.56 + i * 0.25, face = plano(tela(1040, 440, (x, w, h) => {
    const mx = v => (v + 0.76) / 1.52 * w, my = v => (0.32 - v) / 0.64 * h; x.fillStyle = '#2b2d2b'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${i % 2 ? '0,0,0' : '160,120,80'},.10)`; x.fillRect((i * 193) % w, (i * 71) % h, 3 + i % 9, 2); }
    x.strokeStyle = '#8b8470'; x.lineWidth = 3; x.strokeRect(mx(-0.7), my(0.3), mx(0.58) - mx(-0.7), my(0.02) - my(0.3)); x.strokeRect(mx(-0.7), my(-0.05), mx(0.58) - mx(-0.7), my(-0.3) - my(-0.05));
    x.fillStyle = '#e9e0c4'; x.strokeStyle = '#efe6ca'; x.textAlign = 'center'; x.textBaseline = 'middle';
    SIMBOLOS.forEach((s, i) => { simbolo(x, s, mx(X(i)), my(0.225), 34, 10); x.font = `800 74px ${SANS}`; x.fillText(String(i + 1), mx(X(i)), my(-0.235)); });
    x.font = `700 30px ${SANS}`; x.save(); x.translate(mx(-0.735), my(0.16)); x.rotate(-Math.PI / 2); x.fillText('ENTRADA', 0, 0); x.restore(); x.save(); x.translate(mx(-0.735), my(-0.17)); x.rotate(-Math.PI / 2); x.fillText('CANAL', 0, 0); x.restore();
    x.fillText('MESA', mx(0.67), my(-0.02));
  }), 1.52, 0.64); painel.add(face);
  const fixo = new pecas.Obra('bornes', { ao: false }); for (let i = 0; i < 5; i++) for (const y of [0.09, -0.12]) { fixo.cil('metal', '#a59c84', 0.036, 0.012, X(i), y, 0.006, { eixo: 'z', seg: 10 }); fixo.cil('fosco', '#060606', 0.02, 0.003, X(i), y, 0.0135, { eixo: 'z', seg: 10 }); }
  fixo.cil('metal', '#6d6a60', 0.066, 0.02, 0.67, 0.1, 0.01, { eixo: 'z', seg: 14 }); painel.add(fixo.fim());
  const lampada = plano(tela(96, 96, () => { }), 0.115, 0.115, { brilha: true, alfa: true }); lampada.position.set(0.67, 0.1, 0.0215); painel.add(lampada);
  const luz = e => repinta(lampada, (x) => { x.fillStyle = e === 'ok' ? '#e8f5c8' : e === 'erro' ? '#ff5a3a' : '#2a2724'; x.beginPath(); x.arc(48, 48, 46, 0, 7); x.fill(); x.fillStyle = e ? '#14100c' : '#5c564c'; x.font = `900 76px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e === 'ok' ? '✓' : e === 'erro' ? '!' : '–', 48, 52); }); luz(null);

  const plugues = {}, cabos = {}, canais = [], onde = {};
  SIMBOLOS.forEach((s, i) => {
    const p = new pecas.Obra('plugue', { ao: false }); p.cil('liso', '#b9b09a', 0.012, 0.05, 0, 0, 0.005, { eixo: 'z', seg: 8 }); p.cil('liso', '#191817', 0.024, 0.07, 0, 0, 0.055, { eixo: 'z', seg: 8, r1: 0.02 }); p.cil('liso', CORES[s], 0.025, 0.014, 0, 0, 0.045, { eixo: 'z', seg: 8 });
    const q = p.fim(); q.name = 'plugue_' + s; const ficha = plano(tela(64, 64, x => { x.fillStyle = '#e6dcc0'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#17130f'; simbolo(x, s, 32, 32, 20, 8); }), 0.05, 0.05); ficha.position.set(0, 0, 0.0925); q.add(ficha); A.alvo(q, 0.09, 0.09, 0.1, 0, 0, 0.05); painel.add(q); plugues[s] = q;
    const cabo = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: CORES[s], roughness: 0.9 })); cabo.castShadow = true; cabo.userData.semRaio = true; painel.add(cabo); cabos[s] = cabo;
    canais.push(A.alvo(painel, 0.16, 0.17, 0.03, X(i), -0.18, 0.01));
  });
  const estica = s => {
    const i = SIMBOLOS.indexOf(s), a = new THREE.Vector3(X(i), 0.09, 0.012), b = plugues[s].position.clone(); b.z += 0.085; const d = Math.abs(a.x - b.x), f = 0.075 + i * 0.013;
    const c = new THREE.CatmullRomCurve3([a, new THREE.Vector3(a.x, a.y - 0.012, f * 0.8), new THREE.Vector3((a.x * 2 + b.x) / 3, a.y * 0.6 + b.y * 0.4 - 0.03 - d * 0.05, f + 0.05), new THREE.Vector3((a.x + b.x * 2) / 3, Math.min(a.y, b.y) + 0.02 - d * 0.03, f + 0.07), b]);
    cabos[s].geometry.dispose(); cabos[s].geometry = new THREE.TubeGeometry(c, 14, 0.0085, 5);
  };
  const repouso = (s, canal) => { const i = SIMBOLOS.indexOf(s); return canal ? new THREE.Vector3(X(canal - 1), -0.12, 0.012) : new THREE.Vector3(X(i) + 0.075, 0.0, 0.02); };
  g.userData.partes = { painel, plugues, canais, lampada };
  return {
    g, painel, plugues, canais, luz, X,
    poe(s, canal, k = 1, de) { const f = repouso(s, canal); plugues[s].position.copy(de ? de.clone().lerp(f, k) : f); onde[s] = canal; estica(s); },
    leva(s, p) { plugues[s].position.set(Math.max(-0.74, Math.min(0.74, p.x)), Math.max(-0.33, Math.min(0.3, p.y)), 0.05); estica(s); },
    perto(p) { let m = null, d = 0.11; for (let i = 0; i < 5; i++) { const q = Math.hypot(p.x - X(i), p.y + 0.15); if (q < d) { d = q; m = i + 1; } } return m; },
    escolhe(s) { for (const k of SIMBOLOS) { plugues[k].scale.setScalar(k === s ? 1.35 : 1); } },
  };
}

export const LADO = 0.7;
/** Cofre de palavra e hora. Frente no plano z=0, centro em (0,0). */
export function cofre(pecas, A) {
  const g = new THREE.Group(); g.name = 'cofre'; const P = 0.34, h = LADO / 2, o = new pecas.Obra('corpoCofre', { ao: false });
  for (const s of [-1, 1]) { o.cx('metal', '#33393a', 0.05, LADO + 0.1, P, s * (h + 0.025), -h - 0.05, -P / 2); o.cx('metal', '#33393a', LADO, 0.05, P, 0, s > 0 ? h : -h - 0.05, -P / 2); }
  o.cx('metal', '#1d2122', LADO, LADO, 0.02, 0, -h, -P + 0.01); g.add(o.fim());
  const porta = new THREE.Group(); porta.name = 'cofre_porta'; porta.position.set(-h, 0, 0); g.add(porta); const f = new THREE.Group(); f.position.x = h; porta.add(f);
  const c = new pecas.Obra('portaCofre', { ao: false, semente: 3 }); c.cx('metal', '#4b5354', LADO - 0.01, LADO - 0.01, 0.06, 0, -h + 0.005, -0.03, { ch: 0.01 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) c.cil('metal', '#23282a', 0.014, 0.01, a * (h - 0.03), b * (h - 0.03), 0.003, { eixo: 'z', seg: 8 });
  const bt = (t, x, y, w = 0.075, hh = 0.045, tam = 0.05) => { c.cx('metal', '#1f2425', w, hh, 0.014, x, y - hh / 2, 0.006, { ch: 0.003 }); c.txt(t, tam, '#f0e6c8', x, y, 0.0142); };
  const DX = i => -0.2625 + i * 0.105, alvos = { sobe: [], desce: [], discos: [], hora: {} };
  c.txt('PALAVRA.', 0.045, '#e9dfc0', 0, 0.312, 0.002);
  for (let i = 0; i < 6; i++) { bt('▲', DX(i), 0.262, 0.085, 0.04, 0.045); c.cx('fosco', '#0b0c0c', 0.094, 0.124, 0.012, DX(i), 0.176 - 0.062, 0.004, { ch: 0 }); bt('▼', DX(i), 0.09, 0.085, 0.04, 0.045); }
  bt('–', -0.0, -0.105, 0.08, 0.06, 0.06); bt('+', 0.09, -0.105, 0.08, 0.06, 0.06); c.txt('HORAS', 0.034, '#e9dfc0', 0.22, -0.105, 0.002); bt('–5', -0.0, -0.18, 0.08, 0.06, 0.048); bt('–', 0.088, -0.18, 0.08, 0.06, 0.06); bt('+', 0.176, -0.18, 0.08, 0.06, 0.06); bt('+5', 0.264, -0.18, 0.08, 0.06, 0.048);
  c.cx('latao', '#8a6c34', 0.3, 0.055, 0.03, 0, -0.318, 0.014, { ch: 0.008 }); c.txt('ABRIR', 0.05, '#17110a', 0, -0.2905, 0.0295); f.add(c.fim());
  const discos = Array.from({ length: 6 }, (_, i) => { const m = plano(tela(84, 112, () => { }), 0.084, 0.112); m.position.set(DX(i), 0.176, 0.0112); f.add(m); alvos.sobe.push(A.alvo(f, 0.098, 0.05, 0.03, DX(i), 0.262, 0.01)); alvos.desce.push(A.alvo(f, 0.098, 0.05, 0.03, DX(i), 0.09, 0.01)); alvos.discos.push(A.alvo(f, 0.094, 0.11, 0.02, DX(i), 0.176, 0.006)); return m; });
  const vira = (i, v) => repinta(discos[i], (x, w, H) => { // v pode ser fração enquanto gira
    const q = x.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#5d5643'); q.addColorStop(0.3, '#e6dcbe'); q.addColorStop(0.7, '#e6dcbe'); q.addColorStop(1, '#5d5643'); x.fillStyle = q; x.fillRect(0, 0, w, H);
    x.fillStyle = '#15110c'; x.textAlign = 'center'; x.textBaseline = 'middle'; const n = Math.round(v); for (let k = -1; k <= 1; k++) { x.font = `800 ${k + n - v === 0 || Math.abs(n + k - v) < 0.5 ? 84 : 60}px ${SANS}`; x.globalAlpha = Math.abs(n + k - v) < 0.5 ? 1 : 0.35; x.fillText(String.fromCharCode(65 + (((n + k) % 26) + 26) % 26), w / 2, H / 2 + 4 + (n + k - v) * 78); } x.globalAlpha = 1;
  });
  // relógio pequeno
  const mostr = plano(tela(256, 256, x => { x.fillStyle = '#e4dabb'; x.beginPath(); x.arc(128, 128, 127, 0, 7); x.fill(); x.strokeStyle = '#1a140d'; x.lineWidth = 8; x.stroke(); x.fillStyle = '#1a140d'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 34px ${SANS}`; for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; x.fillText(String(i), 128 + Math.sin(a) * 98, 130 - Math.cos(a) * 98); } }), 0.25, 0.25, { alfa: true }); mostr.position.set(-0.195, -0.11, 0.003); f.add(mostr);
  const pont = (l, w) => { const e = new THREE.Group(), q = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.004), new THREE.MeshStandardMaterial({ color: 0x1a120c })); q.position.y = l / 2 - 0.012; e.add(q); e.position.set(-0.195, -0.11, 0.008); f.add(e); return e; }, ph = pont(0.075, 0.013), pm = pont(0.1, 0.008); pm.position.z = 0.013;
  const visor = plano(tela(240, 72, () => { }), 0.25, 0.075, {}); visor.position.set(0.13, -0.03, 0.004); f.add(visor);
  for (const [k, x, y] of [['h-1', 0, -0.105], ['h1', 0.09, -0.105], ['m-5', 0, -0.18], ['m-1', 0.088, -0.18], ['m1', 0.176, -0.18], ['m5', 0.264, -0.18]]) alvos.hora[k] = A.alvo(f, 0.082, 0.066, 0.03, x, y, 0.012);
  alvos.abrir = A.alvo(f, 0.32, 0.075, 0.05, 0, -0.29, 0.02);
  const tampa = new THREE.Group(), t = new pecas.Obra('tampaHora', { ao: false }); t.cx('metal', '#596162', 0.66, 0.255, 0.02, 0, -0.255, 0.01, { ch: 0.004 }); t.txt('HORA.', 0.075, '#e9dfc0', 0, -0.115, 0.0215); for (const s of [-1, 1]) t.cil('metal', '#22282a', 0.012, 0.01, s * 0.3, -0.127, 0.023, { eixo: 'z', seg: 6 }); tampa.add(t.fim()); tampa.position.set(0, 0.02, 0.016); f.add(tampa);
  const dentro = new THREE.Group(); dentro.position.set(0, -h, -P / 2); g.add(dentro);
  return { g, porta, f, vira, alvos, dentro, tampa, discos, hora(hh, mm) { ph.rotation.z = -(hh % 12 + mm / 60) * Math.PI / 6; pm.rotation.z = -mm * Math.PI / 30; repinta(visor, (x, w, H) => { x.fillStyle = '#12100d'; x.fillRect(0, 0, w, H); x.fillStyle = '#ffd98a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 60px ${SANS}`; x.fillText(`${hh}h${String(mm).padStart(2, '0')}`, w / 2, H / 2 + 3); }); }, abre(k) { porta.rotation.y = -1.9 * k; }, tampaAbre(k) { tampa.scale.y = Math.max(0.001, 1 - k); tampa.visible = k < 0.99; } };
}

export function carretel(pecas, cheio = 1, cor = '#b5ad9a') {
  const o = new pecas.Obra('carretel', { ao: false }); if (cheio) o.cil('liso', '#2a1a12', 0.045 + 0.075 * cheio, 0.012, 0, 0, 0, { eixo: 'z', seg: 18 });
  for (const z of [-0.009, 0.009]) { for (let i = 0; i < 3; i++) o.cx('metal', cor, 0.05, 0.115, 0.002, Math.sin(i * 2.094) * 0.07, Math.cos(i * 2.094) * 0.07 - 0.0575, z, { rz: -i * 2.094, ch: 0 }); o.anel('metal', cor, 0.13, 0.004, 0, 0, z, { seg: 18, st: 4 }); }
  o.cil('metal', cor, 0.032, 0.024, 0, 0, 0, { eixo: 'z', seg: 10 }); o.cil('fosco', '#0c0b0a', 0.01, 0.026, 0, 0, 0, { eixo: 'z', seg: 6 }); return o.fim();
}
/** Toca-fitas de rolo em móvel de chão. */
export function tocaRolo(pecas) {
  const o = new pecas.Obra('tocaRolo', { semente: 7 }); o.cx('madeira', '#4b3120', 0.66, 0.78, 0.5, 0, 0.03, 0); o.cx('fosco', '#141210', 0.6, 0.03, 0.44, 0, 0, 0); o.cx('metal', '#3a3d3b', 0.58, 0.6, 0.02, 0, 0.12, 0.25);
  for (let i = 0; i < 9; i++) o.cx('fosco', '#0c0c0c', 0.46, 0.012, 0.004, 0, 0.18 + i * 0.03, 0.261, { ch: 0 }); const g = o.fim(), deck = new THREE.Group(); deck.position.set(0, 0.81, 0.17); deck.rotation.x = -0.32; g.add(deck);
  const d = new pecas.Obra('deck', { ao: false }); d.cx('madeira', '#4b3120', 0.66, 0.56, 0.2, 0, 0, -0.1); d.cx('metal', '#8a877b', 0.6, 0.5, 0.012, 0, 0.03, 0.006, { ch: 0.003 }); d.cx('fosco', '#1b1a18', 0.16, 0.07, 0.05, 0, 0.13, 0.035); for (const s of [-1, 1]) d.cil('metal', '#d0cab8', 0.012, 0.04, s * 0.12, 0.17, 0.03, { eixo: 'z', seg: 8 });
  ['«', '▶', '■', '●'].forEach((t, i) => { d.cx('liso', i === 3 ? '#8a2a1e' : '#d6ceb8', 0.06, 0.035, 0.03, -0.115 + i * 0.075, 0.05, 0.025, { ch: 0.004 }); d.txt(['←', '→', '■', '●'][i], 0.03, '#17130f', -0.115 + i * 0.075, 0.0675, 0.0405); }); deck.add(d.fim());
  const eixos = [-1, 1].map(s => { const e = new THREE.Group(); e.name = 'eixo_que_gira'; e.position.set(s * 0.155, 0.365, 0.034); deck.add(e); return e; }); const vazio = carretel(pecas, 0.15); eixos[1].add(vazio); const cheio = carretel(pecas, 1); cheio.visible = false; eixos[0].add(cheio);
  const fita = new pecas.Obra('fita', { ao: false }); fita.haste('liso', '#2a1a12', [-0.27, 0.33, 0.034], [-0.12, 0.17, 0.034], 0.003); fita.haste('liso', '#2a1a12', [-0.12, 0.17, 0.034], [0.12, 0.17, 0.034], 0.003); fita.haste('liso', '#2a1a12', [0.12, 0.17, 0.034], [0.2, 0.34, 0.034], 0.003); const ft = fita.fim(); ft.visible = false; deck.add(ft);
  return { g, eixos, poe(v) { cheio.visible = ft.visible = v; } };
}

export const CX = { alt: 0.36, larg: 0.37, prof: 0.3 };
/** Estante de 24 caixas, 4 fileiras de 6; 01 no alto, à esquerda. moveis: números que ficam soltos para abrir */
export function estanteCaixas(pecas, A, moveis = [2, 13]) {
  const o = new pecas.Obra('estanteCaixas', { semente: 9 }), W = 2.62, H = 2.34, D = 0.42, k = '#4a4641'; for (const s of [-1, 0, 1]) o.cx('metal', k, 0.035, H, D, s * (W / 2 - 0.02), 0, 0);
  const Y = f => 0.14 + (3 - f) * 0.485, X = c => (c - 2.5) * 0.425 + (c < 3 ? -0.012 : 0.012); for (let f = 0; f < 4; f++) o.cx('metal', k, W, 0.03, D, 0, Y(f) - 0.03, 0); o.cx('metal', k, W, 0.03, D, 0, 2.07, 0); o.cx('metal', '#3a3733', W, 0.03, D, 0, H, 0); o.cx('metal', '#2c2a27', W, H - 0.1, 0.012, 0, 0.1, -D / 2 + 0.006);
  const caixa = (q, n, x, y, z, solta) => { const t = 0.9 + ((n * 37) % 10) / 40, cor = pecas.escurece('#8d7450', t); q.em(x, y, z, () => { if (!solta) q.cx('papel', cor, CX.larg, CX.alt, CX.prof, 0, 0, 0, { ch: 0.004 }); else { for (const s of [-1, 1]) q.cx('papel', cor, 0.008, CX.alt, CX.prof, s * (CX.larg / 2 - 0.004), 0, 0, { ch: 0 }); q.cx('papel', cor, CX.larg, 0.008, CX.prof, 0, 0, 0, { ch: 0 }); q.cx('papel', cor, CX.larg, 0.008, CX.prof, 0, CX.alt - 0.008, 0, { ch: 0 }); q.cx('papel', pecas.escurece(cor, 0.4), CX.larg, CX.alt, 0.008, 0, 0, -CX.prof / 2 + 0.004, { ch: 0 }); } }); };
  const frente = (q, n, y0, z) => { q.cx('papel', pecas.escurece('#8d7450', 0.9 + ((n * 37) % 10) / 40), CX.larg - 0.002, CX.alt, 0.008, 0, y0, z, { ch: 0 }); };
  const placa = (q, n, x, y, z) => { q.cx('papel', '#ded3b2', 0.25, 0.17, 0.003, x, y, z, { ch: 0 }); q.txt(String(n).padStart(2, '0'), 0.15, '#1a130d', x, y + 0.085, z + 0.0025); };
  const caixas = {}, soltas = {}, zf = 0.03;
  for (let n = 1; n <= 24; n++) { const f = Math.floor((n - 1) / 6), c = (n - 1) % 6, x = X(c), y = Y(f); if (!moveis.includes(n)) { caixa(o, n, x, y, zf); placa(o, n, x, y + 0.1, zf + CX.prof / 2 + 0.002); } caixas[n] = { x, y, z: zf }; }
  for (let i = 0; i < 9; i++) o.cil('metal', '#6e6a60', 0.13, 0.03, -1.05 + (i % 5) * 0.33, 2.1 + (i % 2 ? 0.03 : 0), 0.02 - (i % 3) * 0.02, { seg: 12 });
  const g = o.fim();
  for (const n of moveis) {
    const p = new THREE.Group(); p.name = 'caixa' + n; p.position.set(caixas[n].x, caixas[n].y, zf); g.add(p); const q = new pecas.Obra('caixa', { ao: false }); caixa(q, n, 0, 0, 0, true); p.add(q.fim());
    const aba = new THREE.Group(); aba.position.set(0, 0.004, CX.prof / 2); p.add(aba); const a = new pecas.Obra('aba', { ao: false }); frente(a, n, 0, 0); placa(a, n, 0, 0.1, 0.005); aba.add(a.fim()); p.userData.solto = true;
    soltas[n] = { p, aba, abre(k) { p.position.z = zf + 0.17 * k; aba.rotation.x = 1.75 * k; } };
  }
  for (let n = 1; n <= 24; n++) caixas[n].alvo = A.alvo(g, CX.larg, CX.alt, CX.prof + 0.02, caixas[n].x, caixas[n].y + CX.alt / 2, zf);
  return { g, caixas, soltas };
}

/** Disco de letras inclinado sobre um apoio; frente +Z. gira(n) põe o deslocamento. */
export function discoCifra(pecas, A) {
  const g = new THREE.Group(); g.name = 'disco_cifra'; const o = new pecas.Obra('apoioDisco', { ao: false }); o.cx('madeira', '#3c281a', 0.5, 0.52, 0.02, 0, -0.27, -0.014); o.cx('madeira', '#3c281a', 0.5, 0.03, 0.05, 0, -0.285, 0.01);
  const bt = (t, x) => { o.cx('liso', '#cfc4a4', 0.07, 0.05, 0.016, x, -0.262, 0.008, { ch: 0.003 }); o.txt(t, 0.045, '#17110b', x, -0.237, 0.0168); }; bt('←', -0.15); bt('→', 0.15); g.add(o.fim());
  const roda = (r, raio, corp, tinta, tam) => { const c = tela(1024, 1024, x => { x.fillStyle = corp; x.beginPath(); x.arc(512, 512, 511, 0, 7); x.fill(); x.strokeStyle = tinta; x.lineWidth = 6; x.stroke(); x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${tam}px ${SANS}`; for (let i = 0; i < 26; i++) { x.save(); x.translate(512, 512); x.rotate(i * Math.PI / 13); x.fillText(String.fromCharCode(65 + i), 0, -512 * raio); x.rotate(Math.PI / 26); x.fillRect(-2, -510, 4, 512 * (1 - raio) * 1.9); x.restore(); } }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); g.add(m); return m; };
  const fora = roda(0.225, 0.87, '#d9cda8', '#1a130c', 92), dentro = roda(0.172, 0.85, '#7d2a20', '#f6ecd0', 104); fora.position.set(0, 0.015, 0.001); dentro.position.set(0, 0.015, 0.006);
  const conta = plano(tela(160, 64, () => { }), 0.15, 0.058); conta.position.set(0, -0.232, 0.0175); g.add(conta); const e = A.alvo(g, 0.08, 0.06, 0.03, -0.15, -0.237, 0.01), d = A.alvo(g, 0.08, 0.06, 0.03, 0.15, -0.237, 0.01);
  return { g, dentro, menos: e, mais: d, gira(v) { dentro.rotation.z = -v * Math.PI / 13; const n = ((Math.round(v) % 26) + 26) % 26; repinta(conta, (x, w, h) => { x.fillStyle = '#1b140e'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe2a0'; x.font = `800 52px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), w / 2, h / 2 + 3); }); } };
}

export function microfone(pecas) { const o = new pecas.Obra('microfone', { ao: false }); o.cil('metal', '#2b2b2a', 0.075, 0.018, 0, 0, 0, { seg: 12 }); o.cil('metal', '#85827a', 0.009, 0.24, 0, 0.018, 0); o.cx('metal', '#5b5a55', 0.07, 0.13, 0.05, 0, 0.255, 0, { ch: 0.015 }); for (let i = 0; i < 5; i++) o.cx('fosco', '#141414', 0.055, 0.008, 0.054, 0, 0.275 + i * 0.02, 0, { ch: 0 }); o.txt('RSC', 0.03, '#e6d9b0', 0, 0.268, 0.0275); return o.fim(); }

/** letreiro de parede com texto que acende */
export function letreiro(pecas, texto, w = 0.72, h = 0.24) {
  const g = new THREE.Group(), o = new pecas.Obra('letreiro', { ao: false }); o.cx('metal', '#1d1c1c', w + 0.05, h + 0.05, 0.09, 0, -h / 2 - 0.025, 0.045); g.add(o.fim()); const f = plano(tela(360, 120, () => { }), w, h, { brilha: true }); f.position.z = 0.092; g.add(f);
  return { g, acende(k) { repinta(f, (x, a, b) => { x.fillStyle = k ? '#a3150c' : '#2a0c09'; x.fillRect(0, 0, a, b); x.fillStyle = k ? '#ffe9c4' : '#6d5148'; x.textAlign = 'center'; x.textBaseline = 'middle'; let t = 92; do { x.font = `900 ${t -= 4}px ${SANS}`; } while (x.measureText(texto).width > a - 30); x.fillText(texto, a / 2, b / 2 + 4); }); } };
}
