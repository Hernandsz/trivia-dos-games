// Cenário do capítulo 1: só monta e devolve as peças; quem liga enigma e estado é cap1.js.
import { THREE, P, G, poe, parado, semSombra, luzPonto, plano, novo } from './cap1_comum.js';
import * as K from './cap1_pecas.js';
import { documentos, t } from './cap1_textos.js';
const doc = id => documentos.find(d => d.id === id), HP = Math.PI / 2;

/** foto da perícia: dois vultos queimados junto à porta (canvas 4:3) */
export function periciaCanvas(reduzido) {
  const c = novo(640, 480), x = c.getContext('2d'); x.fillStyle = '#8d8a84'; x.fillRect(0, 0, 640, 480);
  let g = x.createLinearGradient(0, 0, 0, 480); g.addColorStop(0, '#4c4a47'); g.addColorStop(.55, '#716e69'); g.addColorStop(.56, '#5c5955'); g.addColorStop(1, '#2d2b29'); x.fillStyle = g; x.fillRect(0, 0, 640, 480);
  x.fillStyle = '#3a3734'; x.fillRect(205, 0, 235, 288); x.fillStyle = '#4a4642'; for (const [a, b, w, h] of [[228, 10, 86, 100], [330, 10, 86, 100], [228, 132, 86, 130], [330, 132, 86, 130]]) x.fillRect(a, b, w, h); x.fillStyle = '#a9a49a'; x.fillRect(408, 120, 26, 9); x.fillRect(420, 108, 14, 36); // porta e trinco
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(12,11,10,${.05 + (i % 6) * .03})`; x.beginPath(); x.ellipse((i * 97) % 640, 20 + (i * 53) % 300, 30 + (i * 13) % 60, 12 + (i * 7) % 40, i, 0, 7); x.fill(); }
  const corpo = (cx, cy, s, inv) => { x.save(); x.translate(cx, cy); x.scale(inv * s, s); x.lineCap = x.lineJoin = 'round'; const tr = (w, k, ...p) => { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) x.lineTo(...q); x.stroke(); };
    tr(52, '#0e0c0b', [-70, 20], [0, 6], [44, -14]); tr(26, '#0e0c0b', [-74, 24], [-20, 52], [-84, 62]); tr(24, '#131110', [-66, 10], [-6, 34], [-58, 48]); tr(15, '#0e0c0b', [36, -22], [84, 12], [62, -28]); x.fillStyle = '#0e0c0b'; x.beginPath(); x.ellipse(78, -36, 24, 28, .5, 0, 7); x.fill(); tr(6, '#4b4540', [-52, 4], [-6, -8]); tr(4, '#59524b', [-40, 26], [10, 12]); x.fillStyle = '#8f877c'; x.fillRect(84, -26, 11, 4); for (let i = 0; i < 9; i++) tr(2, '#3b3530', [-80 + i * 14, 4 - i], [-70 + i * 14, 22 - i]); x.restore(); };
  corpo(330, 360, 1.12, 1); corpo(300, 306, 1.04, -1);
  // o braço erguido, na altura do trinco
  x.strokeStyle = '#0d0b0a'; x.lineCap = 'round'; x.lineWidth = 17; x.beginPath(); x.moveTo(268, 300); x.lineTo(350, 236); x.lineTo(384, 168); x.stroke(); x.lineWidth = 5; for (const [a, b, d, e] of [[-14, -20, -4, -34], [-4, -27, 10, -38], [7, -24, 22, -28], [14, -12, 27, -12]]) { x.beginPath(); x.moveTo(384, 168); x.lineTo(384 + a, 168 + b); x.lineTo(384 + d, 168 + e); x.stroke(); }
  const d = x.getImageData(0, 0, 640, 480), a = d.data; let s = 7; for (let i = 0; i < a.length; i += 4) { s = (s * 16807) % 2147483647; const v = (a[i] - 90) * 1.25 + 92 + (s % 27) - 13; a[i] = a[i + 1] = a[i + 2] = v; } x.putImageData(d, 0, 0);
  g = x.createRadialGradient(320, 240, 150, 320, 240, 420); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); x.fillStyle = g; x.fillRect(0, 0, 640, 480);
  if (reduzido) { const m = novo(20, 15); m.getContext('2d').drawImage(c, 0, 0, 20, 15); x.imageSmoothingEnabled = true; x.drawImage(m, 0, 0, 640, 480); }
  x.fillStyle = '#e4dcc4'; x.fillRect(20, 424, 382, 38); x.fillStyle = '#1c1a17'; x.font = '700 21px "Courier New",monospace'; x.textBaseline = 'middle'; x.fillText(t.periciaEtiqueta, 32, 444); return c;
}

export function cenario(ctx, { pares }) {
  const { sala } = ctx, V = {}, g = V.g = new THREE.Group(); g.name = 'c1_quarto'; const solto = [];
  const s = P.sala({ larg: 6, prof: 5, alt: 2.8, piso: 'assoalho', teto: { mat: 'reboco', cor: '#7d6a4a' }, parede: { papel: { padrao: 'flores', fundo: '#9c7a42', desenho: '#74552a', desgaste: .5, semente: 3 } }, lambri: .85, corLambri: '#4a3019', corRodape: '#2e1d10', moldura: true, sombra: .9, aberturas: [{ parede: 'sul', x: .6, larg: .9, alt: 2.1 }, { parede: 'norte', x: 1.7, larg: 1.2, alt: 1.2, base: 1 }], semente: 5 });
  sala.add(s); const add = (o, nome, fixo) => { if (nome) o.name = nome; g.add(o); if (!fixo && nome) solto.push(o); return o; };
  // porta
  V.porta = add(P.encaixa(P.porta({ tipo: 'almofadada', cor: '#4d2f1a' }), s, 0), 'c1_porta'); V.folha = V.porta.userData.partes.folha;
  V.discos = K.discos(t.entalhe); V.discos.position.set(.447, 1.192, .024); V.folha.add(V.discos);
  // janela, vidro, noite e o vulto que passa
  add(P.encaixa(P.janela({ larg: 1.2, alt: 1.2, cor: '#4b3520' }), s, 1), 'c1_janela'); V.janela = g.children.at(-1);
  const pregos = new P.Obra('c1_peitoril', { ao: false });
  pregos.cx('madeira', '#4b3520', 1.42, .03, .27, 1.7, .97, -2.365); g.add(pregos.fim());
  V.noite = plano(K.noiteCanvas(), 1.9, 1.7, { basico: true, cor: 0x7fb0ff }); V.noite.position.set(1.7, 1.6, -3.15); g.add(V.noite);
  const vc = novo(64, 128), vx = vc.getContext('2d'); vx.fillStyle = '#02040a'; vx.beginPath(); vx.ellipse(32, 26, 11, 14, 0, 0, 7); vx.fill(); vx.beginPath(); vx.moveTo(4, 128); vx.lineTo(8, 62); vx.quadraticCurveTo(12, 42, 32, 40); vx.quadraticCurveTo(52, 42, 56, 62); vx.lineTo(60, 128); vx.fill();
  V.vulto = plano(vc, .62, 1.24, { basico: true, alfa: true }); V.vulto.position.set(.6, 1.5, -2.95); V.vulto.visible = false; g.add(V.vulto);
  V.cortina = add(P.cortina({ larg: 1.7, alt: 1.36, cor: '#5d4023', cor2: '#473018' }), 'c1_cortina'); V.cortina.position.set(1.7, 1.04, -2.49); P.move(V.cortina.userData.partes.panoE, .62); P.move(V.cortina.userData.partes.panoD, .62);
  // camas
  V.camaA = add(poe(P.cama({ tipo: 'ferro', cor: '#3d362c', coberta: '#6d5a3a', lencol: '#b7a67e', arrumada: true, semente: 2 }), -2.3, -1.4), 'c1_cama_a');
  V.camaB = add(poe(P.cama({ tipo: 'ferro', cor: '#3d362c', coberta: '#6d5a3a', lencol: '#b7a67e', arrumada: true, semente: 5 }), -.3, -1.4), 'c1_cama_b');
  V.colcha = K.colcha(K.colchaCanvas(t.assinatura)); V.colcha.position.set(-.3, .6, -1.12); g.add(V.colcha);
  V.bilhete = add(poe(P.papel({ estilo: 'datilografado', titulo: '', texto: doc('c1.bilhete1').texto, semente: 3 }), -2.3, -2.06, 6, .765), 'c1_bilhete1'); V.bilhete.rotation.x = .3;
  V.criado = add(poe(P.criadoMudo({ cor: '#4f3019' }), -1.3, -2.2), 'c1_criado');
  V.enfeites = add(new THREE.Group(), 'c1_camera_lanterna'); { const c = new P.Obra('c1_camera', { ao: false }); c.cx('couro', '#1d1a17', .12, .07, .05, 0, 0, 0); c.cx('metal', '#77726a', .122, .014, .052, 0, .066, 0); c.cil('fosco', '#0d0c0b', .026, .04, 0, .036, .04, { eixo: 'z', seg: 16 }); c.cx('metal', '#77726a', .035, .018, .03, 0, .08, 0); V.enfeites.add(poe(c.fim(), -.155, .1, 24)); V.enfeites.add(poe(P.lanterna({}), .165, .07, 12)); V.enfeites.position.set(-1.3, .58, -2.2); }
  // escrivaninha, cadeira, jornal
  V.mesa = add(poe(P.escrivaninha({ cor: '#523218' }), 2.66, -.9, -90), 'c1_escrivaninha'); V.cadeira = add(poe(P.cadeira({ cor: '#5f3d20' }), 1.98, -1.02, 78), 'c1_cadeira');
  V.jornal = add(poe(P.jornal({ titulo: doc('c1.jornal').texto[0].split('\n')[0], texto: doc('c1.jornal').texto[0].split('\n').slice(1).join(' '), cabecalho: 'Jornal da Serra', data: '25 de junho de 1988' }), 2.47, -.62, -84, .762), 'c1_jornal');
  V.estante = add(poe(P.estante({ larg: 1.05, alt: 1.1, prof: .3, prateleiras: 3, cor: '#4a2d17', cheia: .62, semente: 9 }), 2.835, .8, -90), 'c1_estante');
  // armário
  V.armario = add(poe(P.guardaRoupa({ cor: '#46290f', roupas: false, semente: 4 }), -2.2, 2.17, 180), 'c1_armario');
  const den = V.dentro = new THREE.Group(); den.name = 'c1_armario_dentro'; { const v = new P.Obra('c1_varao', { ao: false }); v.cil('metal', '#8a8c88', .012, 1.15, 0, 1.81, 0, { eixo: 'x' }); den.add(v.fim()); }
  V.casaco = K.casaquinho(); V.casaco.name = 'c1_casaco'; V.casaco.position.set(.26, 1.785, 0); V.casaco.rotation.y = .5; den.add(V.casaco); V.fita = P.tocaFitas({ cor: '#a08a62' }); V.fita.scale.setScalar(1.35); P.acende(V.fita.userData.partes.luz, 1, '#ff3a1c'); V.fita.name = 'c1_tocafitas'; V.fita.position.set(-.16, .321, .1); V.fita.userData.partes.fita.visible = true; den.add(V.fita); V.armario.add(den);
  // baú e cadeado
  V.bau = add(poe(K.bau(), -2.6, 1, 90), 'c1_bau'); V.cadeado = add(P.cadeado({ tipo: 'numeros', discos: 4, valor: [0, 0, 0, 0], escala: 1.35 }), 'c1_cadeado');
  V.papelBau = P.papel({ estilo: 'datilografado', texto: doc('c1.bilhete2').texto, semente: 8 }); V.papelBau.position.set(-.13, .1, .02); V.papelBau.rotation.y = .16; V.papelBau.name = 'c1_bilhete2'; V.bau.add(V.papelBau);
  V.retrato = new THREE.Group(); V.retrato.name = 'c1_retrato'; V.retrato.position.set(0, .004, .235); V.retrato.rotation.x = HP; V.bau.userData.partes.tampa.add(V.retrato);
  V.regua = add(poe(K.regua(), -2.955, .1, 90, .6), 'c1_regua');
  // tapete, sapatos
  V.tapete = add(poe(P.tapete({ larg: 1.7, prof: 1.15, cor: '#6a3a1c', cor2: '#8a6a3a', cor3: '#c09a54' }), -.9, .32), 'c1_tapete', true);
  V.sapatos = add(new THREE.Group(), 'c1_sapatos'); const cor = ['#6b4426', '#3a3430', '#54402a', '#6a5a45', '#2c2a33', '#4b1f1a'], tp = [0, 1, 2, 0, 1, 2]; for (let i = 0; i < pares; i++) V.sapatos.add(poe(K.sapatos(cor[i], tp[i]), (i - (pares - 1) / 2) * .27, 0)); V.sapatos.position.set(-.9, .012, .3);
  { const c = novo(32), x = c.getContext('2d'); x.fillStyle = '#4a1512'; for (const [a, b, r] of [[16, 15, 10], [20, 20, 7], [11, 19, 5], [25, 10, 2.4]]) { x.beginPath(); x.ellipse(a, b, r, r * .8, a, 0, 7); x.fill(); } const k = ctx.pecas?.sangue === 'reduzido' ? .012 : .034; V.mancha = plano(c, k, k, { alfa: true }); V.mancha.name = 'c1_mancha'; V.mancha.rotation.x = -HP + .25; V.mancha.position.set(-.9 + (0 - (pares - 1) / 2) * .27 + .058, .083, .3 - .085); g.add(V.mancha); }
  // brinquedos parados
  V.urso = add(poe(P.ursoPelucia({}), 2.7, 2.1, -140), 'c1_urso'); V.brinq = add(new THREE.Group(), 'c1_brinquedos'); V.brinq.add(poe(P.blocos({ letras: 'ACE' }), 2.25, -2.2, 0), poe(P.bola({}), 2.62, 1.62), poe(P.carrinho({}), 1.72, -2.24, 90)); V.brinq.children[1].position.y = 0;
  V.quadro = add(P.quadro(P.pintura({ tipo: 'casa', semente: 3 }), { larg: .62, moldura: 'madeira' }), 'c1_quadro'); V.quadro.position.set(-1.3, 1.45, -2.498); V.quadro.scale.z = 3; /* como em c3: a pintura longe do fundo, senão corta na diagonal */
  V.falante = add(K.falante(), 'c1_falante'); V.falante.position.set(2.86, 2.5, -2.36); V.falante.rotation.y = G(-45); V.falante.rotation.order = 'YXZ'; V.falante.rotation.x = .3;
  // envelope da perícia, no peitoril
  V.envelope = add(new THREE.Group(), 'c1_envelope'); { const e = P.envelope({ cor: '#a98c55', lacre: false }); P.move(e.userData.partes.aba, 1); e.scale.setScalar(.95); e.position.set(-.06, 0, 0); V.envelope.add(e); V.pericia = periciaCanvas(ctx.pecas?.sangue === 'reduzido'); const f = plano(V.pericia, .15, .1125); f.rotation.set(-HP, 0, -.35); f.position.set(.085, .008, .012); V.envelope.add(f); } V.envelope.position.set(1.72, 1.001, -2.32); V.envelope.rotation.y = .1;
  // objetos do enigma 2
  V.cavalo = poe(P.cavalinho({ cor: '#7a4c22' }), 1.2, .3); V.cavalo.name = 'c1_cavalo'; V.globo = K.globo(); V.relogio = K.relogioMesa(); poe(V.relogio, 2.68, -.9, -90, .76); V.abajur = P.lampada({ tipo: 'abajur', acesa: true, cor: '#c98f4a' }); V.abajur.name = 'c1_abajur'; semSombra(V.abajur); g.add(V.cavalo, V.globo, V.relogio, V.abajur);
  // luzes
  V.luzAbajur = luzPonto('#ffa44a', 9, 8, 0, .36, 0, true, 1.4); V.abajur.add(V.luzAbajur);
  V.luzJanela = luzPonto('#3f78ff', 6, 5, 1.7, 1.6, -2.18, false, 1.5); V.luzTeto = luzPonto('#d89040', 6, 8, 0, 2.5, .2, false, 1.2); g.add(V.luzJanela, V.luzTeto);
  const plaf = P.lampada({ tipo: 'plafon', acesa: true }); plaf.position.set(0, 2.8, 0); P.acende(plaf.userData.partes.luz, .3, '#c98a3c'); g.add(plaf);
  for (const o of [V.estante, V.quadro, V.falante, V.jornal, V.bilhete, V.envelope, V.brinq, V.cadeira]) parado(o);
  sala.add(g); P.junta(g, { exceto: [...solto, V.cavalo, V.globo, V.relogio, V.abajur] });
  g.updateMatrixWorld(true); V.camaA.userData.partes.colchao.attach(V.bilhete); // o papel sobe junto com o colchão
  // colisões
  V.cx = {}; for (const [k, o] of Object.entries({ camaA: V.camaA, camaB: V.camaB, criado: V.criado, mesa: V.mesa, cadeira: V.cadeira, estante: V.estante, armario: V.armario, bau: V.bau, urso: V.urso })) V.cx[k] = sala.caixa(o);
  V.cx.porta = sala.parede(.1, 2.46, 1.1, 2.62, 0, 2.2); sala.limites(-3, -2.5, 3, 2.9);
  sala.clima({ corDominante: '#b9782a', forcaCor: .3, escuro: .16, nevoa: .055, saturacao: .8, ambiente: .95, corCeu: '#d09a55', corChao: '#4a2c12', exposicao: 1.3 }); return V;
}
