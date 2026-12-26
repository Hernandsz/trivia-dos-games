// Cenário do capítulo 6: monta tudo, liga colisão e luzes e devolve as peças que as regras de tela usam.
import { THREE } from './cap5_comum.js';
import { microfone } from './cap5_pecas.js';
import { transmissor, colunaAlavanca, gravador, quadroCaso, figura, vulto, halito } from './cap6_pecas.js';

export function cenario({ sala, pecas }, A) {
  const g = sala.grupo, fixo = new THREE.Group(); g.add(fixo);
  sala.clima({ nevoa: 0.05, corNevoa: 0x060603, fundo: 0x030302, ambiente: 1.15, corCeu: 0x7d7a44, corChao: 0x14130a, exposicao: 1.12 }); sala.limites(-5.95, -4.45, 2.95, 4.45);

  // ---- salas
  const princ = pecas.sala({ larg: 8.92, prof: 9, alt: 3.2, piso: { mat: 'concreto', cor: '#4b4a40' }, parede: { mat: 'reboco', cor: '#4d4e3c' }, teto: { mat: 'concreto', cor: '#33332a' }, aberturas: [{ parede: 'norte', x: -0.46 }, { parede: 'sul', x: -3.06 }, { parede: 'leste', x: 0, larg: 4, base: 0.9, alt: 1.3 }], semente: 6 }); princ.position.x = -1.54;
  const tec = pecas.sala({ larg: 2.92, prof: 9, alt: 3.2, piso: { mat: 'concreto', cor: '#3c3b34' }, parede: { mat: 'reboco', cor: '#46463a' }, teto: { mat: 'concreto', cor: '#2a2a22' }, aberturas: [{ parede: 'oeste', x: 0, larg: 4, base: 0.9, alt: 1.3 }], semente: 9 }); tec.position.x = 4.54;
  sala.add(princ, tec); fixo.add(princ, tec); sala.parede(2.9, -4.5, 3.1, 4.5); sala.piso = 'concreto';
  const J = new pecas.Obra('divisoria', { ao: false }); for (const z of [-2, 0, 2]) J.cx('metal', '#2a2b22', z ? 0.2 : 0.06, 1.34, 0.06, 3, 0.88, z); for (const y of [0.87, 2.18]) J.cx('metal', '#2a2b22', 0.22, 0.05, 4.06, 3, y, 0); fixo.add(J.fim());
  const V = new pecas.Obra('vidro', { ao: false }); V.cx('vidro', '#8f9a78', 0.012, 1.3, 3.96, 3, 0.9, 0, { ch: 0 }); const vid = V.fim(); vid.name = 'vidro'; g.add(vid);
  const pE = pecas.porta({ tipo: 'metal', cor: '#6b2a22' }); pecas.encaixa(pE, princ, 0); pE.position.x += -1.54; pE.name = 'porta_estudio'; g.add(pE); sala.parede(-2.5, -4.7, -1.5, -4.5);
  const pR = pecas.porta({ tipo: 'metal', cor: '#4a4c3c' }); pecas.encaixa(pR, princ, 1); pR.position.x += -1.54; pR.name = 'porta_rua'; g.add(pR); sala.parede(-5.1, 4.5, -4.1, 4.7);
  const tr = new pecas.Obra('trava', { ao: false }); tr.cx('metal', '#23241c', 0.18, 0.22, 0.09, 0, 0, 0.045); tr.txt('TRAVA', 0.045, '#d8d2a0', 0, 0.19, 0.0915); const trG = A.poe(tr.fim(), -3.86, 1.2, 4.49, 180); const luzT = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0xb3221a })); luzT.position.set(0, 0.07, 0.095); trG.add(luzT);

  // ---- máquinas
  const tx = transmissor(pecas, A); tx.g.name = 'transmissor'; A.poe(tx.g, -5.65, 0, -1, 90); sala.caixa(tx.g);
  const al = { 1: colunaAlavanca(pecas, 1, 'ALAVANCA 1'), 2: colunaAlavanca(pecas, 2, 'ALAVANCA 2') }; A.poe(al[1].g, -5.83, 0, -2.6, 90); A.poe(al[2].g, 2.74, 0, 3.6, -90); sala.parede(-6, -2.86, -5.6, -2.34, 0, 1.9); sala.parede(2.5, 3.34, 3, 3.86, 0, 1.9);
  const plc = A.papel('placa', { parede: true, escala: 3 }); plc.name = 'placa_fabricante'; A.poe(plc, -5.985, 1.6, 0.95, 90);
  const nes = A.papel('nestor', { parede: true, escala: 1.6 }); nes.name = 'papel_nestor'; A.poe(nes, 2.905, 1.5, 2.85, -90);
  const mesa = A.poe(pecas.mesa({ tipo: 'metal', larg: 1.7, prof: 0.85, alt: 0.78, cor: '#4c4d3e' }), 0, 0, 0, 0, fixo); sala.caixa(mesa);
  const gr = gravador(pecas, A); A.poe(gr.g, -0.1, 0.785, 0.02, 0); const mic = microfone(pecas); mic.name = 'microfone'; A.poe(mic, 0.62, 0.785, 0.05, -8);
  const banco = A.poe(pecas.cadeira({ tipo: 'metal' }), 0.75, 0, -0.95, 20, fixo); sala.caixa(banco);
  const qd = quadroCaso(pecas, A); A.poe(qd.g, -1, 1.62, 4.49, 180);

  // ---- sala técnica
  const mt = new pecas.Obra('mesaTecnica', { semente: 3 }); mt.cx('madeira', '#4a3826', 1.1, 0.04, 2.0, 3.63, 0.74, -0.1); for (const z of [-1.05, 0.85]) mt.cx('madeira', '#3a2b1c', 1.0, 0.74, 0.05, 3.63, 0, z);
  mt.torno('metal', '#8f8f7a', [[0.05, 0], [0.055, 0.03], [0.055, 0.2], [0.035, 0.25], [0.035, 0.29]], 3.62, 0.78, -0.2, { seg: 12 }); mt.cil('tecido', '#c4b48a', 0.06, 0.13, 3.62, 0.8, -0.2, { seg: 12 }); for (let i = 0; i < 8; i++) mt.esf('tecido', '#a3483c', 0.013, 3.62 + Math.cos(i * 0.785) * 0.059, 0.93, -0.2 + Math.sin(i * 0.785) * 0.059);
  mt.em(3.8, 0.782, 0.2, { ry: 0.5 }, () => { for (const s of [-1, 1]) { mt.cx('metal', '#c3c4b4', 0.02, 0.006, 0.17, s * 0.011, 0, -0.09, { ry: s * 0.1, ch: 0 }); for (let i = 0; i < 6; i++) mt.cx('metal', '#c3c4b4', 0.012, 0.006, 0.012, s * 0.006, 0.001, -0.03 - i * 0.024, { ry: 0.785, ch: 0 }); mt.anel('liso', '#151512', 0.028, 0.006, s * 0.032, 0.006, 0.05, { rx: Math.PI / 2, seg: 12, st: 5 }); } });
  mt.cx('metal', '#3a3c33', 0.7, 1.9, 1.5, 5.6, 0, -2.6); for (let i = 0; i < 6; i++) mt.cx('fosco', '#14150f', 0.02, 0.2, 1.3, 5.25, 0.2 + i * 0.28, -2.6); mt.cx('madeira', '#3a2b1c', 0.35, 0.04, 2.4, 5.8, 1.5, 1.2); for (let i = 0; i < 9; i++) mt.cx('papel', i % 2 ? '#8d7450' : '#7a6343', 0.26, 0.26 + (i % 3) * 0.03, 0.08, 5.8, 1.54, 0.25 + i * 0.2); fixo.add(mt.fim());
  const tl = A.poe(pecas.telefone({ cor: '#1d1d18' }), 3.8, 0.78, -0.5, 90); tl.name = 'telefone_tecnico'; const gt = tl.userData.partes?.gancho; const g2 = gravador(pecas, A).g; g2.name = 'gravador_tecnico'; g2.scale.setScalar(0.72); A.poe(g2, 3.78, 0.78, 0.6, 90);
  A.poe(pecas.panoSujo({ larg: 0.2, semente: 2 }), 3.72, 0.782, -0.9, 20, g).name = 'pano'; A.poe(pecas.poca({ larg: 0.25, semente: 3 }), 3.72, 0.004, -1.2, 0);
  const gota = new THREE.Mesh(new THREE.SphereGeometry(0.012, 5, 4), new THREE.MeshBasicMaterial({ color: pecas.sangue === 'reduzido' ? 0x1a0c0a : 0x7a0a0d })); gota.position.set(3.72, 0.7, -1.115); g.add(gota);
  const cadT = A.poe(pecas.cadeira({ tipo: 'escritorio' }), 5.0, 0, 0.75, 60); cadT.name = 'cadeira_tecnica'; const maoV = pecas.marcaMao({ arrastada: true, seco: true, larg: 0.3, semente: 6 }); A.poe(maoV, 2.99, 1.32, 1.5, -90).name = 'mancha_vidro';
  const ela = figura(pecas); A.poe(ela, 4.6, 0, 0, -90); ela.visible = false; const vt = vulto(); A.poe(vt, 3.3, 0, 1.15, 0); vt.visible = false; const hl = halito(); A.poe(hl, 2.985, 1.5, 1.15, -90); hl.visible = false;
  const vA = [['alvo_vidro', 1.2, 1.55, 1.55, 0.35], ['alvo_pano', 0.8, 0.7, 1.4, -0.9], ['alvo_mancha', 0.5, 0.45, 1.32, 1.5]].map(([n, h, w, y, z]) => { const a = A.alvoMudo(g, 0.03, h, w, 2.95, y, z); a.name = n; return a; }), aMesa = A.alvo(g, 1.7, 0.7, 0.8, 0, 0.42, 0);

  // ---- arrumação
  const D = new pecas.Obra('canos', { semente: 11 }); for (const [x, r] of [[-5.75, 0.05], [-5.6, 0.035]]) D.cil('metal', '#45463a', r, 8.9, x, 2.95, 0, { eixo: 'z', seg: 8 }); D.cil('metal', '#3a3b30', 0.09, 8.8, -1.5, 2.98, -3.9, { eixo: 'x', seg: 10 });
  D.tubo('liso', '#12120e', [[-5.4, 0.015, -2.2], [-3.6, 0.015, -2.6], [-1.4, 0.015, -1.6], [-0.3, 0.015, -0.2]], 0.014, { seg: 24 }); D.tubo('liso', '#12120e', [[0.4, 0.015, 0.1], [1.4, 0.015, 1.4], [2.0, 0.015, 3.0], [2.55, 0.015, 3.5]], 0.014, { seg: 24 });
  D.cil('fosco', '#141210', 0.006, 0.55, 0, 2.65, 0); D.torno('metal', '#4e5038', [[0.26, 0], [0.22, 0.09], [0.07, 0.2], [0.03, 0.27]], 0, 2.38, 0, { seg: 14 }); D.cil('luz', '#ffe9a0', 0.06, 0.02, 0, 2.42, 0); for (const x of [-2.1, 0.1]) { D.cx('metal', '#2a2b22', 0.05, 0.05, 0.45, x, 2.62, 4.27); D.cx('metal', '#4e5038', 0.3, 0.07, 0.12, x, 2.57, 4.04); } fixo.add(D.fim());
  for (const [o, x, z, r] of [[pecas.arquivo({ etiquetas: ['LICENÇA', 'VÁLVULAS', 'MANUAIS', ''], cor: '#55574a' }), 0.9, -4.12, 0], [pecas.caixaPapelao({ larg: 0.55, alt: 0.42, prof: 0.42, rotulo: 'VÁLVULAS' }), 1.75, -4.05, 12], [pecas.estante({ larg: 1.5, alt: 1.95, prof: 0.36, cor: '#3b3524', cheia: 0.7 }), -4.3, -4.25, 0], [pecas.caixaPapelao({ larg: 0.5, alt: 0.36, prof: 0.4, aberta: true }), 1.5, 4.1, 170], [pecas.cadeira({ tipo: 'madeira' }), 2.35, -3.1, -70]]) { A.poe(o, x, 0, z, r); sala.caixa(o); pecas.junta(o); }
  for (const [x, y, z, r, s] of [[-3.2, 2.4, -4.485, 0, 1], [2.905, 2.7, -3, -90, 2], [1.9, 2.6, 4.485, 180, 3]]) A.poe(pecas.sujeira({ tipo: 'escorrido', larg: 1.1, semente: s }), x, y, z, r, fixo);
  pecas.junta(fixo);
  A.enxuga(tx.g, tx.painel, ...Object.values(tx.chaves)); for (const n of [1, 2]) A.enxuga(al[n].g, al[n].braco, ...al[n].correntes); A.enxuga(gr.g, gr.f, ...gr.eixos); A.enxuga(g2); A.enxuga(tl, ...(gt ? [gt] : [])); for (const o of [mic, pE, pR, trG, cadT, qd.g]) pecas.junta(o);
  A.enigma(tx.g, al[1].g, al[2].g, gr.g, mic, qd.g, pE, pR, tl, g2, cadT); A.importante(plc, nes, gr.g);

  const lTx = A.luz(0xd8cf4a, 0, 9, -4.7, 2.0, -1, { nome: 'luz_transmissor' }), lM = A.luz(0xffe2a0, 30, 12, 0, 2.36, 0.02, { alvo: [0, 0, 0.02], angulo: 1.3, borda: 0.8, sombra: true, nome: 'luz_mesa' }), lQ = A.luz(0xe6de90, 0, 6, -1, 2.35, 3.1, { nome: 'luz_quadro' }), lTc = A.luz(0xe9dfa0, 0, 8, 3.75, 2.55, 0.1, { nome: 'luz_tecnica' });
  return { g, tx, al, gr, mic, qd, pE, pR, plc, nes, ela, vt, hl, vA, aMesa, cadT, gt, gota, lTx, lM, lQ, lTc };
}
