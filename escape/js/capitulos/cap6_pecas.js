// Peças próprias do capítulo 6. Origem no chão (ou no centro das costas, quando de parede), frente para +Z, metros.
import { THREE, tela, SANS } from './cap5_comum.js';
import { plano, repinta, carretel } from './cap5_pecas.js';
import { BLOCOS } from './cap6_regras.js';

export const CHAVES = [['alta', 'ALTA TENSÃO'], ['antena', 'ANTENA'], ['filamento', 'FILAMENTO'], ['grade', 'GRADE'], ['ventilador', 'VENTILADOR']];
const texto = (x, t, cx, cy, tam, cor, larg) => { x.fillStyle = cor; x.font = `800 ${tam}px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, cx, cy, larg); };

/** Gabinete de 2,2 m com válvulas atrás de grade, 5 chaves de faca, mostrador e botões de sintonia. */
export function transmissor(pecas, A) {
  const o = new pecas.Obra('transmissor', { semente: 6 }), cor = '#39403c'; o.cx('fosco', '#0c0c0b', 2.1, 0.08, 0.6, 0, 0, 0); o.cx('metal', cor, 2.2, 0.72, 0.66, 0, 0.08, 0, { ch: 0.012 });
  for (const s of [-1, 0, 1]) o.cx('metal', cor, s ? 0.06 : 0.05, 0.78, 0.66, s * 1.07, 1.62, 0); o.cx('metal', cor, 2.2, 0.06, 0.66, 0, 2.38, 0); o.cx('metal', '#1a1d1b', 2.1, 0.78, 0.03, 0, 1.62, -0.31); o.cx('metal', '#22261f', 2.1, 0.03, 0.6, 0, 1.6, 0);
  o.cx('metal', cor, 2.2, 0.82, 0.6, 0, 0.8, -0.03, { ch: 0.012 }); for (let i = 0; i < 10; i++) o.cx('fosco', '#0a0a09', 0.8, 0.014, 0.006, -0.6, 0.2 + i * 0.045, 0.331, { ch: 0 }); o.cx('metal', '#2c322e', 0.9, 0.5, 0.012, 0.58, 0.16, 0.332);
  for (const x of [-0.78, -0.42, 0.28, 0.62, 0.9]) { o.cil('metal', '#6a5a38', 0.07, 0.07, x, 1.63, 0, { seg: 10 }); }
  for (let i = 0; i < 22; i++) o.cx('metal', '#171a18', 0.008, 0.76, 0.008, -1.03 + i * 0.0982, 1.63, 0.315, { ch: 0 }); for (let i = 0; i < 5; i++) o.cx('metal', '#171a18', 2.08, 0.008, 0.008, 0, 1.72 + i * 0.14, 0.315, { ch: 0 });
  const g = o.fim(), vidroMat = new THREE.MeshBasicMaterial({ color: 0x15130a }), fio = new THREE.MeshBasicMaterial({ color: 0x2a1c08 }), im = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.062, 0.24, 2, 9), vidroMat, 5), ifi = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), fio, 5), m = new THREE.Matrix4();
  [-0.78, -0.42, 0.28, 0.62, 0.9].forEach((x, i) => { im.setMatrixAt(i, m.makeTranslation(x, 1.88, 0)); ifi.setMatrixAt(i, m.makeTranslation(x, 1.86, 0.06)); }); g.add(im, ifi); im.userData.semRaio = ifi.userData.semRaio = true;
  // painel: chaves à esquerda, sintonia à direita
  const painel = new THREE.Group(); painel.name = 'painel_transmissor'; painel.position.set(0, 1.21, 0.275); g.add(painel); const X = i => -0.9 + i * 0.25;
  const face = plano(tela(1056, 384, (x, w, h) => {
    const px = v => (v + 1.07) / 2.14 * w, py = v => (0.39 - v) / 0.78 * h; x.fillStyle = '#23271f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${i % 2 ? '0,0,0' : '180,150,70'},.09)`; x.fillRect((i * 193) % w, (i * 71) % h, 3 + i % 9, 2); }
    x.strokeStyle = '#8f8a5c'; x.lineWidth = 3; x.strokeRect(px(-1.03), py(0.35), px(0.23) - px(-1.03), py(-0.35) - py(0.35)); x.strokeRect(px(0.27), py(0.35), px(1.03) - px(0.27), py(-0.35) - py(0.35));
    CHAVES.forEach(([, n], i) => { const p = n.split(' '); p.forEach((t, k) => texto(x, t, px(X(i)), py(-0.27) + (k - (p.length - 1) / 2) * 22, 22, '#efe7b8', 116)); }); texto(x, 'FREQUÊNCIA', px(0.65), py(0.3), 26, '#efe7b8');
  }), 2.14, 0.78); face.position.z = 0.002; painel.add(face);
  const c = new pecas.Obra('contatos', { ao: false }); for (let i = 0; i < 5; i++) { c.cx('fosco', '#15110e', 0.13, 0.36, 0.015, X(i), -0.19, 0.008); for (const y of [0.12, -0.13]) for (const s of [-1, 1]) c.cx('latao', '#a8842f', 0.012, 0.05, 0.04, X(i) + s * 0.022, y, 0.03, { ch: 0 }); }
  for (const [x, t] of [[0.36, '–100'], [0.52, '–20'], [0.78, '+20'], [0.94, '+100']]) { c.cx('metal', '#171916', 0.125, 0.09, 0.022, x, -0.29, 0.012, { ch: 0.004 }); c.txt(t, 0.046, '#f2eaba', x, -0.245, 0.0238); } painel.add(c.fim());
  const chaves = {}, acesas = {}, faixa = plano(tela(800, 56, () => { }), 1.25, 0.0875, { brilha: true, alfa: true }); faixa.position.set(-0.4, 0.265, 0.006); painel.add(faixa); CHAVES.forEach(([id], i) => {
    const e = new THREE.Group(); e.name = 'chave_' + id; e.position.set(X(i), -0.105, 0.03); const k = new pecas.Obra('faca', { ao: false }); for (const s of [-1, 1]) k.cx('liso', '#c09a3c', 0.008, 0.25, 0.014, s * 0.022, 0, 0, { ch: 0 }); k.cx('liso', '#8a1f16', 0.075, 0.05, 0.03, 0, 0.235, 0, { ch: 0.006 }); k.cil('liso', '#8a1f16', 0.017, 0.07, 0, 0.26, 0.04, { eixo: 'z', seg: 8 }); e.add(k.fim()); painel.add(e); A.alvo(e, 0.15, 0.32, 0.07, 0, 0.13, 0.03); chaves[id] = e;
  });
  const visor = plano(tela(512, 224, () => { }), 0.7, 0.306, { brilha: true }); visor.position.set(0.65, 0.09, 0.005); painel.add(visor); const botoes = {}; for (const [x, v] of [[0.36, -100], [0.52, -20], [0.78, 20], [0.94, 100]]) { const a = A.alvo(painel, 0.135, 0.1, 0.03, x, -0.245, 0.015); a.name = 'freq' + v; botoes[v] = a; }
  return {
    g, painel, chaves, botoes, gira(id, k) { chaves[id].rotation.x = 1.15 * (1 - k); },
    lampada(id, on) { acesas[id] = on; repinta(faixa, x => CHAVES.forEach(([c], i) => { const cx = 80 + i * 160; x.strokeStyle = '#8f8a5c'; x.lineWidth = 5; x.beginPath(); x.arc(cx, 28, 21, 0, 7); x.fillStyle = acesas[c] ? '#fff2a0' : '#0d0d0a'; x.fill(); x.stroke(); if (acesas[c]) texto(x, '✓', cx, 31, 34, '#1a1608'); })); },
    freq(v) { repinta(visor, (x, w, h) => { x.fillStyle = '#d9cf86'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b170a'; for (let f = 540; f <= 1600; f += 20) { const a = 26 + (f - 540) / 1060 * (w - 52), g = (f - 600) % 200 === 0; x.fillRect(a - 1.5, 12, 3, g ? 34 : 18); if (g) texto(x, String(f), a, 64, 28, '#1b170a'); } x.fillStyle = '#b3221a'; x.fillRect(26 + (v - 540) / 1060 * (w - 52) - 4, 4, 8, 78); texto(x, v + ' kHz', w / 2, 158, 96, '#1b170a', w - 30); }); },
    valvulas(k) { vidroMat.color.setRGB(0.03 + 0.62 * k, 0.028 + 0.5 * k, 0.015 + 0.07 * k); fio.color.setRGB(0.1 + 0.9 * k, 0.05 + 0.8 * k, 0.02 + 0.32 * k); },
  };
}
/** coluna com alavanca grande e rótulo; corrente presa ao lado */
export function colunaAlavanca(pecas, n, rotulo) {
  const o = new pecas.Obra('colunaAlavanca', { semente: n }); o.cx('metal', '#39403c', 0.5, 1.9, 0.3, 0, 0, 0, { ch: 0.012 }); o.cx('fosco', '#15140f', 0.3, 0.62, 0.02, 0, 0.88, 0.155); o.cx('metal', '#b89b2e', 0.42, 0.16, 0.012, 0, 1.6, 0.152); o.txt(rotulo, 0.058, '#17130a', 0, 1.68, 0.16); for (const s of [-1, 1]) o.cx('metal', '#57584d', 0.03, 0.56, 0.05, s * 0.07, 0.91, 0.18);
  o.cil('metal', '#8a8468', 0.03, 0.2, 0, 1.19, 0.2, { eixo: 'x', seg: 10 }); o.cil('metal', '#6d6a5c', 0.014, 0.05, 0.2, 0.82, 0.17, { eixo: 'z', seg: 6 }); const g = o.fim(); g.name = 'alavanca_' + n;
  const e = new THREE.Group(); e.position.set(0, 1.19, 0.2); const b = new pecas.Obra('braco', { ao: false }); b.cx('metal', '#8d8a78', 0.04, 0.36, 0.03, 0, 0, 0); b.cil('liso', '#9a2118', 0.032, 0.18, 0, 0.36, 0, { eixo: 'x', seg: 10 }); e.add(b.fim()); g.add(e); const solta = pecas.corrente({ de: [0.2, 0.84, 0.19], ate: [0.21, 0.5, 0.19], folga: 0.01 }), presa = pecas.corrente({ de: [0.2, 0.84, 0.19], ate: [0.09, 0.97, 0.47], folga: 0.08 }); presa.visible = false; g.add(solta, presa);
  return { g, braco: e, correntes: [solta, presa], poe(k) { e.rotation.x = 0.35 + 1.75 * k; }, prende(v) { presa.visible = v; solta.visible = !v; } };
}

/** gravador de rolo de mesa, com contador de três rodas. Origem no tampo. */
export function gravador(pecas, A) {
  const g = new THREE.Group(); g.name = 'gravador'; const o = new pecas.Obra('gravador', { semente: 5, ao: false }); o.cx('madeira', '#4b3120', 0.78, 0.16, 0.46, 0, 0, 0); for (let i = 0; i < 7; i++) o.cx('madeira', '#3d281a', 0.76, 0.02 + i * 0.048, 0.06, 0, 0.15, 0.09 - i * 0.05, { ch: 0 }); g.add(o.fim()); const f = new THREE.Group(); f.position.set(0, 0.16, 0.16); f.rotation.x = -0.75; g.add(f);
  const d = new pecas.Obra('deck', { ao: false }); d.cx('madeira', '#4b3120', 0.78, 0.5, 0.1, 0, 0, -0.055); d.cx('metal', '#4c4a3c', 0.74, 0.46, 0.012, 0, 0.02, 0); d.cx('fosco', '#15140f', 0.34, 0.2, 0.02, 0, 0.03, 0.012, { ch: 0 }); d.txt('CONTADOR', 0.03, '#eee4b4', 0, 0.243, 0.0235);
  const X = i => -0.095 + i * 0.095; for (let i = 0; i < 3; i++) { d.cx('metal', '#55564a', 0.075, 0.032, 0.012, X(i), 0.183, 0.026, { ch: 0 }); d.txt('▲', 0.03, '#f5ecbe', X(i), 0.2, 0.0335); d.cx('metal', '#55564a', 0.075, 0.032, 0.012, X(i), 0.036, 0.026, { ch: 0 }); d.txt('▼', 0.03, '#f5ecbe', X(i), 0.052, 0.0335); } d.cx('liso', '#8a1f16', 0.14, 0.075, 0.03, 0.27, 0.05, 0.02, { ch: 0.005 }); d.txt('OUVIR', 0.036, '#fff2cc', 0.27, 0.088, 0.0355); d.cx('fosco', '#15140f', 0.12, 0.04, 0.03, 0, 0.29, 0.02); f.add(d.fim());
  const eixos = [-1, 1].map(s => { const e = new THREE.Group(); e.name = 'eixo_que_gira'; e.position.set(s * 0.225, 0.33, 0.03); e.scale.setScalar(0.92); f.add(e); return e; }), cheio = carretel(pecas, 0.8, '#7d775f'); eixos[0].add(cheio); eixos[1].add(carretel(pecas, 0.15, '#7d775f')); cheio.visible = false;
  const rodas = [], sobe = [], desce = []; for (let i = 0; i < 3; i++) { const m = plano(tela(76, 88, () => { }), 0.08, 0.094); m.position.set(X(i), 0.127, 0.0235); f.add(m); rodas.push(m); const a = A.alvo(f, 0.09, 0.044, 0.03, X(i), 0.202, 0.025), b = A.alvo(f, 0.09, 0.044, 0.03, X(i), 0.05, 0.025); a.name = 'cont_sobe' + i; b.name = 'cont_desce' + i; sobe.push(a); desce.push(b); }
  const ouvir = A.alvo(f, 0.16, 0.09, 0.04, 0.27, 0.088, 0.025); ouvir.name = 'ouvir';
  return { g, f, eixos, sobe, desce, ouvir, fita(v) { cheio.visible = v; }, conta(t) { rodas.forEach((m, i) => repinta(m, (x, w, h) => { x.fillStyle = '#b9b088'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, w, 9); x.fillRect(0, h - 9, w, 9); texto(x, t[i], w / 2, h / 2 + 4, 80, '#15110a'); })); } };
}

/** Quadro de dedução. Origem no centro das costas. pinta({bloco, termos, estado, apagado}) redesenha; lacunas[letra] = alvo clicável da vez. */
export function quadroCaso(pecas, A, L = 3.2, H = 1.6) {
  const g = new THREE.Group(); g.name = 'quadro_caso'; const o = new pecas.Obra('quadro', { semente: 8 }); o.cx('madeira', '#3a2a18', L + 0.02, H + 0.02, 0.016, 0, -H / 2 - 0.01, 0.008); for (const s of [-1, 1]) { o.cx('madeira', '#3a2a18', 0.06, H + 0.12, 0.06, s * (L / 2 + 0.03), -H / 2 - 0.06, 0.03); o.cx('madeira', '#3a2a18', L, 0.06, 0.06, 0, s * (H / 2 + 0.03) - 0.03, 0.03); } g.add(o.fim()); // moldura em volta e fundo recuado: com o fundo colado na folha, de longe um passava na frente do outro
  const W = 1920, P = 960, m = plano(tela(W, P, () => { }), L, H); m.position.z = 0.052; m.material.polygonOffset = true; m.material.polygonOffsetFactor = m.material.polygonOffsetUnits = -4; g.add(m); const zonas = Array.from({ length: 6 }, (_, i) => { const a = A.alvo(g, 1, 1, 0.02, 0, 0, 0.058); a.name = 'lacuna' + i; return a; }), abas = [1, 2, 3].map(n => { const a = A.alvo(g, 0.98, 0.17, 0.02, (n - 2) * 1.04, H / 2 - 0.13, 0.058); a.name = 'aba' + n; return a; }), confere = A.alvo(g, 0.95, 0.18, 0.02, 0, -H / 2 + 0.14, 0.058); confere.name = 'conferir';
  const poe = (a, x, y, w, h) => { a.position.set((x + w / 2) / W * L - L / 2, H / 2 - (y + h / 2) / P * H, 0.058); a.scale.set(w / W * L, h / P * H, 1); };
  return { g, zonas, abas, confere, letra: [], pinta({ bloco, termos, feitos, travado, apagado, aviso }) {
    this.letra = []; for (const z of zonas) z.scale.setScalar(0.0001); repinta(m, x => {
      x.fillStyle = apagado ? '#17170f' : '#26281c'; x.fillRect(0, 0, W, P); for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${i % 2 ? '0,0,0' : '200,190,90'},.05)`; x.fillRect((i * 193) % W, (i * 389) % P, 30 + i % 60, 3); } if (apagado) return;
      [1, 2, 3].forEach(n => { const a = W / 2 + (n - 2) * 624, on = n === bloco; x.fillStyle = on ? '#c9c24a' : '#3c3d2a'; x.fillRect(a - 294, 24, 588, 104); if (on) { x.fillStyle = '#c9c24a'; x.beginPath(); x.moveTo(a - 24, 128); x.lineTo(a + 24, 128); x.lineTo(a, 152); x.fill(); } texto(x, `${n}. ${BLOCOS[n].titulo}${feitos[n] ? ' ✓' : travado[n] ? ' (fechado)' : ''}`, a, 78, 50, on ? '#17150a' : '#d8d2a0', 560); });
      if (aviso) { texto(x, aviso, W / 2, P / 2, 66, '#efe7b8', W - 160); return; }
      const T = BLOCOS[bloco].longo || 58, alt = 104, partes = BLOCOS[bloco].texto.split(/(\[[a-p]\][.,]?)/), linhas = [[]]; let cx = 0; const max = W - 150; x.font = `700 ${T}px ${SANS}`; const esp = x.measureText(' ').width;
      const bota = (w, d) => { if (cx + w > max && cx) { linhas.push([]); cx = 0; } linhas.at(-1).push({ x: cx, w, ...d }); cx += w + esp; };
      for (const p of partes) { const q = /^\[([a-p])\]([.,]?)$/.exec(p); if (q) { const t = termos[q[1]] || 'escolher'; x.font = `800 ${T - 4}px ${SANS}`; bota(Math.max(230, x.measureText(t).width + 50), { l: q[1], t, vazio: !termos[q[1]] }); if (q[2]) { x.font = `700 ${T}px ${SANS}`; const u = linhas.at(-1).at(-1); u.pont = q[2]; cx += x.measureText(q[2]).width; } } else for (const w of p.split(' ').filter(Boolean)) { x.font = `700 ${T}px ${SANS}`; bota(x.measureText(w).width, { t: w }); } }
      const y0 = 185 + Math.max(0, (6 - linhas.length) * alt / 2); let z = 0;
      linhas.forEach((l, i) => { const y = y0 + i * alt; for (const p of l) { const X = 75 + p.x; if (p.l) { x.fillStyle = p.vazio ? '#14150d' : '#ece3b4'; x.fillRect(X, y, p.w, 84); x.strokeStyle = '#c9c24a'; x.lineWidth = 5; x.setLineDash(p.vazio ? [16, 10] : []); x.strokeRect(X, y, p.w, 84); x.setLineDash([]); texto(x, p.t, X + p.w / 2, y + 45, T - 4, p.vazio ? '#a9a468' : '#17130a', p.w - 14); if (p.pont) { x.textAlign = 'left'; x.fillStyle = '#efe7b8'; x.font = `700 ${T}px ${SANS}`; x.fillText(p.pont, X + p.w + 5, y + 45); } if (!feitos[bloco] && zonas[z]) { poe(zonas[z], X, y, p.w, 84); this.letra[z++] = p.l; } } else { x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#efe7b8'; x.font = `700 ${T}px ${SANS}`; x.fillText(p.t, X, y + 45); } } });
      x.fillStyle = feitos[bloco] ? '#3c3d2a' : '#8a1f16'; x.fillRect(W / 2 - 285, P - 138, 570, 108); texto(x, feitos[bloco] ? '✓ PROVADO' : 'CONFERIR', W / 2, P - 82, 60, '#fff2cc');
    });
  } };
}
/** ela, igual à das cenas: casaco de lã, coque, mão direita enrolada em pano */
export function figura(pecas) {
  const p = pecas.pessoa({ corpo: 'fem', idade: 'idoso', altura: 1.62, pele: 1, cabelo: { estilo: 'coque', cor: 'grisalho' }, semente: 6, roupa: { estilo: 'casaco', cor: '#5c4a44', cor2: '#7a6a58', baixo: '#33302e' } }); p.name = 'celeste';
  const o = new pecas.Obra('curativo', { ao: false }); for (let i = 0; i < 4; i++) o.cx('tecido', i % 2 ? '#c9bea2' : '#b8a98a', 0.062, 0.024, 0.078, 0, -0.03 - i * 0.022, 0, { ry: i * 0.12, ch: 0.004 }); for (let i = 0; i < 5; i++) o.cx('tecido', '#7a3d3a', 0.012, 0.012, 0.004, -0.024 + i * 0.012, -0.108, 0.04, { rz: 0.785, ch: 0 }); const c = o.fim(), m = pecas.respingo({ larg: 0.05, parede: true, semente: 4 }); m.position.set(0, -0.07, 0.041); c.add(m); p.userData.partes.maoD.add(c); const cab = p.userData.partes.cabeca; p.traverse(q => { if (q !== cab) delete q.userData.movel; }); p.updateMatrixWorld(true); pecas.junta(p, { exceto: [cab] }); pecas.junta(cab); return p; // só a cabeça se mexe
}
/** só contorno: cabeça e ombros, sem rosto */
export function vulto() { const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x020202 }), c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.125, 1), mat), t = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.5, 2, 8), mat); c.scale.set(0.85, 1.15, 1); c.position.y = 1.5; t.position.y = 1.02; g.add(c, t); g.name = 'vulto'; return g; }
export function halito() { const m = plano(tela(64, 64, x => { const q = x.createRadialGradient(32, 32, 2, 32, 32, 30); q.addColorStop(0, 'rgba(176,182,156,.62)'); q.addColorStop(0.45, 'rgba(176,182,156,.5)'); q.addColorStop(0.8, 'rgba(176,182,156,.16)'); q.addColorStop(1, 'rgba(214,218,190,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }), 0.34, 0.3, { brilha: true, alfa: true }); m.userData.semRaio = true; m.material.depthWrite = false; m.name = 'halito'; return m; }
