// Capítulo 5. Regras em cap5_regras.js, modelos em cap5_pecas.js, textos em cap5_docs.js.
import textos from './cap5_docs.js';
import { regras } from './cap5_regras.js';
import { apoio, THREE, simbolo, tela, SANS } from './cap5_comum.js';
import { SIMBOLOS, mesaDeCabos, cofre, tocaRolo, estanteCaixas, discoCifra, microfone, letreiro, espuma, carretel, plano, CX } from './cap5_pecas.js';

let est = null; const G = (k, p) => est?.get(k, p);
const com02 = e => !!e.get('c5.caixa02');
export const documentos = textos.map(d => /\.(aviso|lista)$/.test(d.id) ? { ...d, quando: com02 } : d);

const T = { // frases curtas do jogo; os documentos ficam em cap5_docs.js
  caixa: 'Fita velha e letra caprichada. Não é esta.', silencio: 'Silêncio de estúdio. Mas não é este.', muitas: 'São vinte e quatro caixas. Melhor saber qual.',
  chia: 'A mesa chia. Tem cabo trocado.', faltaCabo: 'Ainda falta cabo.', cincoCabos: 'Cinco cabos ligados. Falta tocar o rolo.', faltaRolo: 'Falta um rolo.', painel: 'Uma placa um pouco mais nova que as outras.', mudo: 'Mudo.', trancada: 'Trancada.',
  palavra: 'Os discos voltam um dente. Não é essa palavra.', hora: 'O ferrolho não corre. A palavra está certa; a hora, não.', recolhe: 'Vocês recolhem os papéis.', calma: 'Calma. Esperem uns segundos.',
  mao: '"Está molhada. Puta merda, está molhada."', unha: '"Uma unha inteira. Quem perde uma unha e continua puxando?"', rastro: '"Sangue. Passa por baixo da porta. A pessoa ainda está aí."',
};
const falasDe = d => String(Array.isArray(d.texto) ? d.texto.join('\n') : d.texto).split('\n').filter(Boolean).map(l => { const m = /^([A-ZÀ-Ú][^:[\]]{1,30}): (.*)$/.exec(l); return m ? [m[1], m[2]] : [null, l]; });

function monta(ctx) {
  const { motor, estado, pecas, ui, audio, sala, rede } = ctx, A = apoio(ctx, 'c5', documentos), g = sala.grupo, ac = (n, d) => estado.acao('c5.' + n, d || {}); est = estado;
  const e = (k, p) => estado.get('c5.' + k, p), fixo = new THREE.Group(), eu = () => rede?.eu; fixo.name = 'fixo'; g.add(fixo);
  sala.clima({ nevoa: 0.055, corNevoa: 0x0a0304, fundo: 0x040102, ambiente: 0.75, corCeu: 0x8a4a48, corChao: 0x1d0d0c, exposicao: 1.12 });
  sala.limites(-6.95, -3.45, 6.95, 3.45);

  // ---- salas
  const divisa = [{ x: -1, larg: 2, base: 0.9, alt: 1.2 }, { x: 2, larg: 1, alt: 2.1 }];
  const estudio = pecas.sala({ larg: 7.92, prof: 7, alt: 2.8, piso: { mat: 'tecido', cor: '#4a1f1f' }, parede: { mat: 'reboco', cor: '#4b3330' }, teto: { mat: 'reboco', cor: '#3c2c2a' }, lambri: 0.86, corLambri: '#43291b', aberturas: [{ parede: 'oeste', x: 2 }, { parede: 'sul', x: -0.96 }, { parede: 'norte', x: -1.46, larg: 0.8, base: 0.95, alt: 0.8 }, ...divisa.map(a => ({ ...a, parede: 'leste' }))] });
  estudio.position.x = -3.04; const arq = pecas.sala({ larg: 5.92, prof: 7, alt: 2.8, piso: 'taco', parede: { mat: 'reboco', cor: '#6c6b66' }, teto: { mat: 'reboco', cor: '#4f4e4a' }, aberturas: divisa.map(a => ({ ...a, parede: 'oeste' })), semente: 4 }); arq.position.x = 4.04;
  estudio.userData.piso = 'tapete'; sala.add(estudio, arq); sala.piso = 'tapete'; fixo.add(estudio, arq);
  const J = new pecas.Obra('divisoria', { ao: false }); for (const z of [-2, 0]) J.cx('madeira', '#33211a', 0.2, 1.26, 0.06, 1, 0.87, z); for (const y of [0.87, 2.08]) J.cx('madeira', '#33211a', 0.22, 0.05, 2.06, 1, y, -1); J.cx('madeira', '#33211a', 0.05, 1.2, 0.04, 1, 0.9, -1);
  for (const z of [1.5, 2.5]) J.cx('madeira', '#33211a', 0.2, 2.13, 0.06, 1, 0, z); J.cx('madeira', '#33211a', 0.2, 0.06, 1.06, 1, 2.1, 2); fixo.add(J.fim());
  const V = new pecas.Obra('vidro', { ao: false }); V.cx('vidro', '#8fa6a4', 0.012, 1.2, 1.96, 1, 0.9, -1, { ch: 0 }); const vid = V.fim(); vid.userData.solto = true; g.add(vid);

  // ---- espuma nas paredes do estúdio
  const M = espuma(pecas), esp = new pecas.Obra('espuma', { ao: false, semente: 12 }), foam = (x, y, cor = '#8d7672') => esp.cx(M, cor, 0.89, 0.89, 0.05, x, y, 0.025, { ch: 0 });
  esp.em(0, 0, -3.5, () => { for (let i = 0; i < 8; i++) for (const y of [0.905, 1.805]) if (!(i === 2 && y < 1)) foam(-6.3 + i * 0.9, y, i % 3 ? '#8d7672' : '#7b6562'); });
  esp.em(0, 0, 3.5, { ry: Math.PI }, () => { for (const x of [6.45, 5.55, 3, 2.1, 1.2, 0.3]) for (const y of [0.905, 1.805]) foam(x, y); });
  esp.em(-7, 0, 0, { ry: Math.PI / 2 }, () => { for (const z of [3, 2.1, 1.2, 0.3, -0.6]) for (const y of [0.905, 1.805]) foam(z, y); });
  esp.em(0.92, 0, 0, { ry: -Math.PI / 2 }, () => { for (const z of [-2.75, 0.75]) for (const y of [0.905, 1.805]) foam(z, y); }); fixo.add(esp.fim());

  // ---- portas
  const pEntrada = pecas.porta({ tipo: 'metal', cor: '#5b4a42' }); pecas.encaixa(pEntrada, estudio, 0); pEntrada.position.x += -3.04; pEntrada.name = 'porta_oficina'; g.add(pEntrada); sala.parede(-7.2, 1.5, -7, 2.5);
  const pSaida = pecas.porta({ tipo: 'metal', cor: '#6b2a22' }); pecas.encaixa(pSaida, estudio, 1); pSaida.position.x += -3.04; pSaida.name = 'porta_transmissor'; g.add(pSaida); sala.parede(-4.5, 3.5, -3.5, 3.7);
  const alem = new pecas.Obra('alem', { ao: false }); for (const x of [-5.3, -2.7]) alem.cx('fosco', '#0a0808', 0.05, 2.6, 4, x, 0, 5.6); alem.cx('fosco', '#0a0808', 2.6, 0.05, 4, -4, -0.05, 5.6); alem.cx('fosco', '#060505', 2.6, 0.05, 4, -4, 2.5, 5.6); alem.cx('fosco', '#070707', 2.6, 2.6, 0.05, -4, 0, 7.6);
  const alemG = alem.fim(); alemG.name = 'alem_da_porta'; const lz = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: 0xff5a30 }), 7), m4 = new THREE.Matrix4(); for (let i = 0; i < 7; i++) lz.setMatrixAt(i, m4.makeTranslation(-5.24, 1 + (i % 3) * 0.16, 5.2 + i * 0.22)); alemG.add(lz); g.add(alemG);
  motor.interage(pEntrada, { texto: 'Voltar para a oficina', usa() { A.som('porta.trancada', { pos: pEntrada }); ui.legenda(null, T.trancada); } });

  // ---- mesa do locutor e aparelhos
  const mesa = new pecas.Obra('mesaLocutor', { semente: 2 }); mesa.cx('verniz', '#5a3320', 1.8, 0.045, 0.72, 0, 0.715, 0); mesa.cx('madeira', '#43271a', 1.7, 0.6, 0.03, 0, 0.1, 0.3); for (const s of [-1, 1]) mesa.cx('madeira', '#43271a', 0.05, 0.715, 0.66, s * 0.84, 0, 0); mesa.cx('tecido', '#51231f', 1.0, 0.006, 0.5, 0, 0.76, 0.03, { ch: 0 });
  mesa.txt('RÁDIO SERRA CLARA', 0.1, '#c9a45a', 0, 0.47, 0.316); const mesaG = mesa.fim(); mesaG.name = 'mesa_locutor'; A.poe(mesaG, -3, 0, 0, 0, fixo); sala.caixa(mesaG);
  A.poe(microfone(pecas), -3.42, 0.766, -0.02, 10, fixo); const fones = new pecas.Obra('fones', { ao: false }); fones.anel('liso', '#1c1a19', 0.08, 0.008, 0, 0.03, 0, { arco: Math.PI, rx: -1.2 }); for (const s of [-1, 1]) fones.cil('liso', '#26211f', 0.035, 0.03, s * 0.08, 0.035, 0, { eixo: 'x', seg: 10 }); A.poe(fones.fim(), -2.35, 0.762, 0.1, 30, fixo);
  A.poe(pecas.xicara({}), -2.62, 0.766, -0.14, 40, fixo); const cad = A.poe(pecas.cadeira({ tipo: 'escritorio' }), -3.1, 0, -0.85, 12, fixo); sala.caixa(cad); const cad2 = A.poe(pecas.cadeira({ tipo: 'estofada' }), -1.65, 0, 0.95, 205, fixo); sala.caixa(cad2);
  const tel = A.poe(pecas.telefone({ cor: '#7a1c14' }), -3, 0.766, 0.04, 0); tel.name = 'telefone'; tel.scale.setScalar(1.15); const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3a0d08 })); led.position.set(0.085, 0.045, 0.085); tel.add(led);
  const pend = new pecas.Obra('pendente', { ao: false }); pend.cil('fosco', '#141212', 0.006, 0.5, 0, 0.28, 0); pend.torno('metal', '#6b1f16', [[0.24, 0], [0.2, 0.09], [0.07, 0.2], [0.03, 0.28]], 0, 0, 0, { seg: 14 }); pend.cil('luz', '#ffd59a', 0.06, 0.02, 0, 0.04, 0); const pendG = A.poe(pend.fim(), -3, 2.02, 0, 0); pendG.name = 'pendente'; pendG.traverse(o => { if (o.isMesh) o.castShadow = false; });
  const toca = tocaRolo(pecas); toca.g.name = 'toca_fitas'; A.poe(toca.g, -5.6, 0, 0, 90); sala.caixa(toca.g);
  const placa = letreiro(pecas, 'NO AR'); placa.g.name = 'placa_no_ar'; A.poe(placa.g, -6.94, 2.5, 0, 90); placa.acende(1);
  const mc = mesaDeCabos(pecas, A); mc.g.name = 'mesa_de_cabos'; A.poe(mc.g, -1, 0, -3.1, 0); sala.caixa(mc.g);
  const lum = new pecas.Obra('luminaria', { ao: false }); lum.cil('metal', '#2b2624', 0.06, 0.02, 0, 0, 0, { seg: 10 }); lum.tubo('metal', '#2b2624', [[0, 0.02, 0], [0, 0.24, -0.02], [0, 0.34, 0.08], [0, 0.32, 0.2]], 0.008, { seg: 10 }); lum.torno('metal', '#7a2a1c', [[0.075, 0], [0.05, 0.06], [0.02, 0.09]], 0, 0.25, 0.22, { seg: 10 }); lum.cil('luz', '#ffd59a', 0.035, 0.012, 0, 0.255, 0.22); A.poe(lum.fim(), -1.68, 1.405, -3.22, 0, fixo);
  const pElias = A.papel('regraselias', { parede: true, escala: 1.7 }); A.poe(pElias, 0.05, 1.5, -3.435, 0); pElias.rotation.z = 0.03;

  // ---- parede do cofre
  const cf = cofre(pecas, A); A.poe(cf.g, -4.5, 1.35, -3.53, 0); const folha = new THREE.Group(); folha.name = 'painel_espuma'; folha.position.set(-4.945, 0.905, -3.5); g.add(folha);
  const fo = new pecas.Obra('folhaEspuma', { ao: false, semente: 30 }); fo.cx(M, '#b3958f', 0.88, 0.88, 0.05, 0.445, 0.005, 0.03, { ch: 0 }); fo.cx('madeira', '#6b4a2e', 0.88, 0.88, 0.012, 0.445, 0.005, 0, { ch: 0 }); for (const a of [0.03, 0.86]) for (const b of [0.03, 0.85]) fo.cil('metal', '#b8ac90', 0.012, 0.012, a, b, 0.058, { eixo: 'z', seg: 6 }); folha.add(fo.fim());
  const b6 = A.papel('bilhete6', { parede: true, escala: 1.35 }); b6.position.set(0.46, 0.45, -0.01); b6.rotation.y = Math.PI; folha.add(b6);
  const dentro = new pecas.Obra('prateleiraCofre', { ao: false }); dentro.cx('metal', '#2a2f30', 0.66, 0.012, 0.26, 0, 0.3, 0); cf.dentro.add(dentro.fim());
  const carta = A.papel('carta', { parede: true, escala: 0.95 }); carta.position.set(-0.15, 0.48, -0.02); carta.rotation.x = -0.18; cf.dentro.add(carta);
  const fitaS = new THREE.Group(); fitaS.name = 'fita_seguranca'; const cr = carretel(pecas, 0.8, '#c8bfa8'); cr.position.y = 0.14; cr.rotation.x = -0.15; fitaS.add(cr); fitaS.position.set(0.0, 0.01, 0.03); cf.dentro.add(fitaS);
  const etiq = A.papel('etiqueta', { parede: true, escala: 1.4 }); etiq.position.set(0.18, 0.42, 0.02); etiq.rotation.x = -0.18; cf.dentro.add(etiq);
  // sangue fresco: a placa de aço à direita da porta e o chão junto da saída
  const lado = new THREE.Group(); lado.name = 'marca_cofre'; const chapa = new pecas.Obra('chapa', { ao: false }); chapa.cx('metal', '#59605f', 0.24, 0.5, 0.012, 0, -0.25, 0.006, { ch: 0.003 }); lado.add(chapa.fim()); const mao = pecas.marcaMao({ arrastada: true, larg: 0.2, semente: 3 }); mao.position.set(0.01, 0.03, 0.011); lado.add(mao);
  const unha = new pecas.Obra('unha', { ao: false }); unha.cx('liso', '#e8c9ae', 0.013, 0.018, 0.004, 0, 0, 0.004, { rz: 0.5, ch: 0.001 }); unha.cx('liso', '#8e0b0f', 0.012, 0.007, 0.005, 0.004, -0.004, 0.004, { rz: 0.5, ch: 0.001 }); const un = unha.fim(); un.name = 'unha'; un.position.set(-0.115, -0.19, 0.012); un.scale.setScalar(1.5); lado.add(un);
  A.poe(lado, -4.02, 1.35, -3.44, 0); const aMao = A.alvo(lado, 0.2, 0.22, 0.03, 0.01, 0.03, 0.02), aUnha = A.alvo(lado, 0.09, 0.09, 0.03, -0.1, -0.18, 0.02);
  const rastro = pecas.arrasto({ pontos: [[-4, 2.55], [-3.97, 2.95], [-4, 3.38]], larg: 0.16, semente: 5 }); rastro.position.y = 0.004; g.add(rastro); const aRastro = A.alvo(g, 0.3, 0.03, 0.75, -4, 0.02, 2.9);
  for (const [o, legenda, k, q] of [[aMao, 'Olhar a marca', 'mao', () => aberto()], [aUnha, 'Olhar a fresta', 'unha', () => aberto()], [aRastro, 'Olhar o chão', 'rastro']]) motor.interage(o, { texto: legenda, quando: q, usa: () => ui.legenda(null, T[k], 5000) });

  // ---- arquivo
  const es = estanteCaixas(pecas, A); es.g.name = 'estante_caixas'; A.poe(es.g, 6.72, 0, 0, -90); sala.parede(6.45, -1.36, 7, 1.36, 0, 2.4);
  const testa = plano(tela(720, 128, (x, w, h) => { x.fillStyle = '#e2d6b2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7d2a20'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#1a120b'; x.textAlign = 'center'; const l = String(A.doc('cifra').texto).split('\n'); x.font = `900 62px ${SANS}`; x.fillText(l[0], w / 2, 66, w - 40); x.font = `600 21px ${SANS}`; x.fillText(l[1], w / 2, 102, w - 30); }), 1.55, 0.276); testa.name = 'etiqueta_estante'; const apT = new THREE.Group(); apT.add(testa); A.poe(apT, 6.5, 2.215, 0, -90);
  const mCat = A.poe(pecas.mesa({ tipo: 'simples', larg: 1.2, prof: 0.7, alt: 0.76, cor: '#5b3a24' }), 3.6, 0, 0.4, 0, fixo); sala.caixa(mCat);
  const livro = new pecas.Obra('catalogo', { ao: false }); livro.cx('couro', '#4a1f1a', 0.5, 0.02, 0.34, 0, 0, 0); for (const s of [-1, 1]) livro.cx('papel', '#ddd2b0', 0.235, 0.02, 0.32, s * 0.12, 0.018, 0); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) livro.cx('fosco', '#4b4033', 0.17, 0.001, 0.008, s * 0.12, 0.038, -0.12 + i * 0.03, { ch: 0 }); const cat = A.poe(livro.fim(), 3.28, 0.76, 0.42, 6); cat.name = 'catalogo';
  const dc = discoCifra(pecas, A); A.poe(dc.g, 3.92, 0.98, 0.38, 0); dc.g.rotation.x = -0.62; const pe = new pecas.Obra('pe', { ao: false }); pe.cx('madeira', '#33210f', 0.3, 0.2, 0.02, 3.92, 0.76, 0.24, { rx: -0.1 }); pe.cx('madeira', '#33210f', 0.44, 0.02, 0.1, 3.92, 0.76, 0.56); fixo.add(pe.fim()); let giro = 0; dc.gira(0);
  const fich = pecas.arquivo({ etiquetas: ['PESSOAL', 'CONTAS', 'CARTAS', 'DIVERSOS'], cor: '#66635a' }); A.poe(fich, 2, 0, -3.1, 0); fich.name = 'arquivo_pessoal'; sala.caixa(fich);
  const nest = plano(tela(880, 640, (x, w, h) => {
    x.fillStyle = '#d9cda8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3a2a1a'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = x.strokeStyle = '#1c130b'; x.textBaseline = 'middle';
    [['triangulo', 'VINHETA'], ['quadrado', 'MICROFONE'], ['circulo', 'TOCA-FITAS'], ['cruz', 'TELEFONE'], ['onda', 'INTERFONE']].forEach(([s, t], i) => { const a = 80 + (i % 2) * 420, b = 78 + Math.floor(i / 2) * 118; simbolo(x, s, a, b, 34, 11); x.font = `800 48px ${SANS}`; x.fillText(t, a + 58, b + 4); });
    x.fillRect(40, 400, w - 80, 5); x.font = `700 40px ${SANS}`; String(A.doc('placas').texto).split('\n').slice(2).forEach((l, i) => { x.fillText(l, 44, 452 + i * 76, w - 88); });
  }), 1.32, 0.96); nest.name = 'placas'; const nestG = new THREE.Group(); nestG.add(nest); A.poe(nestG, 4, 1.62, 3.47, 180);

  // ---- arrumação
  const deco = [[pecas.caixaPapelao({ larg: 0.55, alt: 0.4, prof: 0.4, rotulo: 'JINGLES' }), 1.75, 0, 3.1, 175], [pecas.caixaPapelao({ larg: 0.5, alt: 0.36, prof: 0.4, rotulo: 'NOVELAS' }), 5.9, 0, 3, 150], [pecas.estante({ larg: 1.4, alt: 1.95, prof: 0.34, cor: '#46321f', cheia: 0.9 }), 4.4, 0, -3.3, 0], [pecas.caixaPapelao({ larg: 0.5, alt: 0.4, prof: 0.45, aberta: true }), 5.75, 0, -2.9, -20], [pecas.cadeira({ tipo: 'madeira' }), 3.45, 0, 1.15, 170]];
  for (const [o, x, y, z, r] of deco) { A.poe(o, x, y, z, r); sala.caixa(o); pecas.junta(o); }
  const dd = new pecas.Obra('miudezas', { ao: false, semente: 8 }); for (let i = 0; i < 6; i++) dd.cil('metal', i % 2 ? '#8b8574' : '#5b574c', 0.13, 0.025, 4.05 + (i % 3) * 0.03, 1.955 + i * 0.026, -3.3, { seg: 14 });
  dd.tubo('liso', '#141212', [[-0.4, 0.012, -2.9], [0.2, 0.012, -2.3], [-0.6, 0.012, -1.4], [-1.9, 0.012, -1.1], [-2.6, 0.012, -0.3]], 0.011, { seg: 26 }); dd.tubo('liso', '#141212', [[-5.4, 0.012, -0.3], [-4.9, 0.012, -1.3], [-3.6, 0.012, -1.6], [-2, 0.012, -2.4], [-1.5, 0.012, -2.9]], 0.011, { seg: 26 }); dd.cx('metal', '#7a1a12', 0.13, 0.36, 0.13, 6.92, 0.5, 2.6); dd.cil('metal', '#1a1918', 0.03, 0.1, 6.92, 0.86, 2.6); dd.cx('metal', '#2a2826', 0.7, 0.08, 0.12, 4, 2.72, 0); fixo.add(dd.fim());
  const cartaz = (w, h, l1, l2, x, y, z, r) => { const m = plano(tela(128, 170, (c, a, b) => { c.fillStyle = '#a5875a'; c.fillRect(0, 0, a, b); c.fillStyle = '#5b1a14'; c.fillRect(0, 0, a, 45); c.fillStyle = '#efdfb4'; c.textAlign = 'center'; c.font = `900 25px ${SANS}`; c.fillText(l1, a / 2, 31, a - 10); c.fillStyle = '#241610'; c.beginPath(); c.arc(a / 2, 90, 24, 0, 7); c.fill(); c.fillRect(a / 2 - 4, 110, 8, 25); c.fillStyle = '#a5875a'; for (let i = 0; i < 5; i++) c.fillRect(a / 2 - 20, 75 + i * 7, 40, 2); c.fillStyle = '#241610'; c.font = `700 13px ${SANS}`; c.fillText(l2, a / 2, 156, a - 10); }), w, h); const q = new THREE.Group(); q.add(m); A.poe(q, x, y, z, r); };
  cartaz(0.6, 0.8, 'NOITE ALTA', 'com Elias Navarro', 1.095, 1.6, 0.75, 90); cartaz(0.6, 0.8, 'O HÓSPEDE', 'da Meia-Noite', 3.05, 1.65, -3.49, 0);

  pecas.junta(fixo);
  A.enxuga(mc.g, mc.painel, ...Object.values(mc.plugues)); A.enxuga(cf.g, cf.f, cf.tampa, cf.dentro, fitaS); A.enxuga(es.g, ...Object.values(es.soltas).flatMap(s => [s.p, s.aba])); A.enxuga(toca.g, ...toca.eixos); for (const o of [tel, folha, lado, dc.g, fich, pEntrada, pSaida, placa.g, pendG]) pecas.junta(o);
  A.enigma(mc.g, cf.g, es.g, toca.g, tel, folha, dc.g, fich, pEntrada, pSaida, placa.g, mesaG); A.importante(apT, cat, dc.g, fich, nestG, pElias, b6, carta, etiq, fitaS);
  // ---- luzes
  const lMesa = A.luz(0xffa860, 60, 11, -3, 2.0, 0.02, { alvo: [-3, 0, 0.02], angulo: 1.22, borda: 0.75, sombra: true, nome: 'luz_mesa' }), lAr = A.luz(0xff2414, 16, 10, -6.3, 2.2, 0, { nome: 'luz_no_ar' }); A.luz(0xd6d2c4, 9, 8.5, 4, 2.5, 0, { nome: 'luz_arquivo' }); const lCofre = A.luz(0xffc98a, 0, 4, -4.35, 1.75, -2.75, { nome: 'luz_cofre' }); void lMesa;
  A.luz(0xffb878, 3.2, 3.6, -1.45, 1.75, -2.62, { nome: 'luz_cabos' });
  const zumbe = v => { A.laco('zumbe', 'lampada.zumbido', { vol: 0.12 * v, pos: [4, 2.6, 0] }); A.laco('fundo', 'gerador', { vol: 0.05 * v, tom: -14, pos: [-4, 1, 5.5] }); }; zumbe(1);

  cf.alvos.sobe.forEach((o, i) => { o.name = 'sobe' + i; }); cf.alvos.desce.forEach((o, i) => { o.name = 'desce' + i; }); for (const k in cf.alvos.hora) cf.alvos.hora[k].name = 'hora_' + k; cf.alvos.abrir.name = 'abrir'; mc.canais.forEach((o, i) => { o.name = 'canal' + (i + 1); }); dc.mais.name = 'disco_mais'; dc.menos.name = 'disco_menos'; for (const n in es.caixas) es.caixas[n].alvo.name = 'alvo_caixa' + n;
  // ════ enigma 1
  const abreCaixa = n => {
    if (e('caixa.pausa', 0) > estado.agora() && n !== 2) return ui.aviso(T.calma, 2500);
    ac('caixa', { n }).then(() => { if (!A.vivo) return; if (n === 13 && e('caixa13')) A.depois(700, () => A.le('bilhete5')); if (n === 2) A.depois(700, () => A.le('aviso', 'lista')); });
  };
  for (let n = 1; n <= 24; n++) motor.interage(es.caixas[n].alvo, { dist: 2.3, texto: () => (n === 13 && e('caixa13')) || (n === 2 && e('caixa02')) ? `Examinar os papéis da caixa ${String(n).padStart(2, '0')}` : `Abrir a caixa ${String(n).padStart(2, '0')}`, usa() { if (n === 13 && e('caixa13')) A.le('bilhete5'); else if (n === 2 && e('caixa02')) A.le('aviso', 'lista'); else abreCaixa(n); } });
  const rolo = carretel(pecas, 1); rolo.name = 'rolo13'; rolo.position.set(0.02, CX.alt / 2 - 0.03, 0.17); rolo.rotation.x = -0.12; es.soltas[13].p.add(rolo); rolo.visible = false; A.importante(rolo); motor.interage(rolo, { item: 'rolo13', texto: 'Examinar o rolo 13', dist: 2.4 });
  const papelNa = (n, id) => { const p = A.papel(id, { parede: true, escala: 0.75 }); p.position.set(-0.02, 0.18, -0.08); p.rotation.x = -0.1; es.soltas[n].p.add(p); p.visible = false; return p; }; const p13 = papelNa(13, 'bilhete5'), p02 = papelNa(2, 'aviso');
  for (const [k, n, p] of [['c5.caixa13', 13, p13], ['c5.caixa02', 2, p02]]) A.ve(k, ini => { if (!estado.get(k)) return; p.visible = true; if (!ini) A.som('gaveta.abre', { pos: es.soltas[n].p }); A.anima(ini, 650, v => es.soltas[n].abre(v)); });
  A.ve('item.rolo13', () => { const i = estado.get('item.rolo13'); rolo.visible = !!i && !i.usado && !i.dono && i.onde !== 'grupo'; });
  motor.interage(testa, { texto: 'Examinar a etiqueta', dist: 3, usa: () => A.le('cifra') }); motor.interage(cat, { texto: 'Examinar o catálogo', usa: () => A.le('catalogo') });
  motor.interage(dc.g, { texto: 'Girar o disco de letras', async usa() { if (!e('lido.disco')) await A.le('disco'); if (A.vivo) motor.foco({ objeto: dc.g, dist: 0.71, titulo: 'Disco de letras' }); } });
  const poeGiro = v => { giro = ((v % 26) + 26) % 26; dc.gira(giro); }; let base = 0;
  for (const [o, d] of [[dc.menos, -1], [dc.mais, 1]]) motor.clicavel(o, () => { poeGiro(Math.round(giro) + d); A.som('cadeado.gira'); });
  motor.arrastavel(dc.dentro, { aoPegar() { base = giro; }, aoMover(i) { const a = Math.round(giro); poeGiro(base + i.giro * 13 / Math.PI); if (Math.round(giro) !== a) A.som('cadeado.gira', { vol: 0.5 }); }, aoSoltar() { poeGiro(Math.round(giro)); } });
  motor.interage(fich, { texto: 'Examinar as fichas', usa: () => A.le('fichanestor', 'fichaelias', 'fichaceleste') }); A.ve('c5.lido.fichanestor', ini => { if (e('lido.fichanestor')) { if (!ini) A.som('gaveta.abre', { pos: fich }); A.anima(ini, 500, k => pecas.move(fich.userData.partes.gavetas[0], k * 0.55)); } });
  motor.interage(nestG, { texto: 'Examinar as placas', dist: 2.8, usa: () => A.le('placas') }); motor.interage(pElias, { texto: 'Examinar o papel', usa: () => A.le('regraselias') });

  // ════ enigma 2: mesa de cabos
  let escolhido = null, segura = null; const naMesa = () => motor.foco({ objeto: mc.painel, dist: 0.98, titulo: 'Mesa de cabos', enquanto: () => !e('mesa'), aoSair() { escolhido = null; mc.escolhe(null); } });
  motor.interage(mc.painel, { texto: () => e('mesa') ? null : 'Ligar os cabos', usa: naMesa });
  const cabo = s => e('cabo.' + s, null), escolhe = s => { escolhido = escolhido === s ? null : s; mc.escolhe(escolhido); A.som('ui.clique', { vol: 0.5 }); }, livreMesa = () => !e('mesa');
  for (const s of SIMBOLOS) motor.arrastavel(mc.plugues[s], { plano: 'z', quando: livreMesa, aoPegar() { segura = s; }, aoMover: i => mc.leva(s, i.local), aoSoltar(i) { segura = null;
    if (i.clique) { mc.poe(s, cabo(s)); return escolhe(s); } if (i.cancelado) return mc.poe(s, cabo(s));
    const c = mc.perto(mc.plugues[s].position); if (c === cabo(s)) mc.poe(s, c); else if (c || cabo(s)) ac('cabo', { simbolo: s, canal: c }).then(() => { if (segura !== s) mc.poe(s, cabo(s)); }); else mc.poe(s, null); escolhido = null; mc.escolhe(null); } });
  mc.canais.forEach((o, i) => motor.clicavel(o, () => { if (escolhido) { ac('cabo', { simbolo: escolhido, canal: i + 1 }); escolhido = null; mc.escolhe(null); } else { const s = SIMBOLOS.find(q => cabo(q) === i + 1); if (s) escolhe(s); else ui.aviso('Escolha primeiro um cabo.', 1800); } }, { quando: livreMesa }));
  A.ve(SIMBOLOS.map(s => 'c5.cabo.' + s), (ini, k) => { for (const s of SIMBOLOS) if (!k || k === 'c5.cabo.' + s) { const de = mc.plugues[s].position.clone(), c = cabo(s); if (ini) mc.poe(s, c); else { A.som(c ? 'botao' : 'cadeado.gira', { pos: mc.g }); motor.anima(180, v => { if (segura !== s) mc.poe(s, cabo(s), v, de); }); } } if (!ini && livreMesa() && SIMBOLOS.every(s => cabo(s))) ui.aviso(T.cincoCabos, 3500); });
  A.ve(['c5.mesa', 'c5.mesaErro'], () => mc.luz(e('mesa') ? 'ok' : e('mesaErro') ? 'erro' : null));
  const temRolo = () => { const i = estado.get('item.rolo13'); return !!e('rolo') || !!i && (!!i.dono || i.onde === 'grupo'); };
  motor.interage(toca.g, { texto: () => e('mesa') ? 'Ler o que o rolo 13 disse' : temRolo() ? 'Tocar o rolo 13' : T.faltaRolo, usa() { if (e('mesa')) A.le('programa'); else { A.som('fita.aperta', { pos: toca.g }); ac('toca'); } } });
  let tocando = false; const badala = (n, ms, o) => { for (let i = 0; i < n; i++) A.depois(i * ms, () => A.som('relogio.badala', o)); };
  A.ve('c5.rolo', ini => { toca.poe(!!e('rolo')); if (!ini && e('rolo')) A.som('fita.aperta', { pos: toca.g }); });
  A.ve('c5.mesa', ini => {
    if (!e('mesa') || ini) return; A.som('enigma.resolvido'); tocando = true; A.laco('fita', 'fita.chiado', { vol: 0.35, pos: toca.g }); try { audio?.musica?.(null); } catch { /* sem som */ }
    A.falas(falasDe(A.doc('programa')).map(([q, t]) => [q, t, /badaladas/.test(t) ? () => badala(11, 420, { vol: 0.35, pos: toca.g }) : null, /badaladas/.test(t) ? 5200 : /minuto de sil/.test(t) ? 4500 : 0]), () => { tocando = false; A.laco('fita'); A.som('fita.para', { pos: toca.g }); A.som('mecanismo', { pos: folha }); if (!e('painel')) ui.legenda(null, '[um trinco solta atrás da espuma]', 4000); musica(); });
  });

  // ════ enigma 3: painel e cofre
  const aberto = () => !!(e('painel') || e('palavra') || e('cofre'));
  A.ve(['c5.mesa', 'c5.painel'], ini => { if (aberto()) { if (folha.userData.p) return; folha.userData.p = true; if (!ini) A.som('madeira.range', { pos: folha }); const de = folha.rotation.y; A.anima(ini, 1200, v => { folha.rotation.y = de + (-1.95 - de) * v; lCofre.intensity = 5 * v; }); } else if (e('mesa')) A.anima(ini, 500, v => { folha.rotation.y = -0.07 * v; }); lado.visible = aberto(); });
  motor.interage(folha, { texto: () => aberto() ? null : e('mesa') ? 'Abrir' : T.painel, usa() { if (e('mesa')) ac('painel.abre'); else ui.legenda(null, T.painel); } }); motor.interage(b6, { texto: 'Examinar o bilhete', quando: aberto, usa: () => A.le('bilhete6') });
  motor.interage(cf.porta, { texto: 'Mexer no cofre', quando: () => aberto() && !e('cofre'), usa: () => motor.foco({ pos: [-4.45, 1.345, -2.52], alvo: [-4.45, 1.345, -3.53], titulo: 'Cofre', enquanto: () => !e('cofre') }) });
  const quer = [0, 0, 0, 0, 0, 0], ve = [0, 0, 0, 0, 0, 0], mexi = Array(6).fill(-1e9); let hq = { h: 12, m: 0 }, mexiH = -1e9; const letras = () => [...e('letras', 'AAAAAA')].map(c => c.charCodeAt(0) - 65), livre = () => !e('palavra');
  const manda = (i, v) => { quer[i] = v; mexi[i] = performance.now(); A.som('cofre.gira', { vol: 0.6 }); ac('letra', { i: i + 1, letra: String.fromCharCode(65 + ((v % 26) + 26) % 26) }); };
  for (let i = 0; i < 6; i++) { motor.clicavel(cf.alvos.sobe[i], () => manda(i, quer[i] + 1), { quando: livre }); motor.clicavel(cf.alvos.desce[i], () => manda(i, quer[i] - 1), { quando: livre }); let b = 0; motor.arrastavel(cf.alvos.discos[i], { quando: livre, aoPegar() { b = quer[i]; }, aoMover(d) { mexi[i] = performance.now(); quer[i] = b - d.dy / 34; }, aoSoltar(d) { const v = d.clique ? b : Math.round(quer[i]); quer[i] = v; if (v !== b) manda(i, v); } }); }
  const alinha = ini => { const l = letras(); for (let i = 0; i < 6; i++) { if (!ini && performance.now() - mexi[i] < 900) continue; const a = ((Math.round(quer[i]) % 26) + 26) % 26; let d = l[i] - a; if (d > 13) d -= 26; if (d < -13) d += 26; quer[i] = Math.round(quer[i]) + d; if (ini) { ve[i] = quer[i]; cf.vira(i, ve[i]); } } };
  A.ve('c5.letras', ini => { alinha(ini); if (!ini) A.depois(1000, () => alinha(false)); });
  const passoH = { 'h-1': [-1, 0], h1: [1, 0], 'm-5': [0, -5], 'm-1': [0, -1], m1: [0, 1], m5: [0, 5] }; for (const k in passoH) motor.clicavel(cf.alvos.hora[k], () => { const [a, b] = passoH[k]; hq = { h: ((hq.h - 1 + a + 12) % 12) + 1, m: (hq.m + b + 60) % 60 }; mexiH = performance.now(); cf.hora(hq.h, hq.m); A.som('cadeado.gira'); ac('cofreHora.poe', hq); }, { quando: () => !!e('palavra') && !e('cofre') });
  const alinhaH = ini => { if (!ini && performance.now() - mexiH < 900) return; hq = { ...e('cofreHora', { h: 12, m: 0 }) }; cf.hora(hq.h, hq.m); }; A.ve('c5.cofreHora', ini => { alinhaH(ini); if (!ini) A.depois(1000, () => alinhaH(false)); });
  motor.clicavel(cf.alvos.abrir, () => { A.som('porta.trancada', { vol: 0.5 }); if (e(e('palavra') ? 'cofre.pausa' : 'palavra.pausa', 0) > estado.agora()) return ui.aviso(T.calma, 2500); ac(e('palavra') ? 'cofre.tenta' : 'palavra.tenta'); }, { quando: () => !e('cofre') });
  A.ve('c5.palavra', ini => { if (!e('palavra')) return cf.tampaAbre(0); if (!ini) { A.som('mecanismo', { pos: cf.g }); ui.aviso('A tampa do relógio correu.', 3500, 'bom'); } A.anima(ini, 700, k => cf.tampaAbre(k)); });
  A.ve('c5.cofre', ini => { const c = !!e('cofre'); for (const o of [carta, etiq]) o.visible = c; if (!c) return; if (!ini) { A.som('enigma.resolvido'); A.som('porta.metal', { pos: cf.g }); } A.anima(ini, 1100, k => cf.abre(k)); });
  A.ve('item.fita_seguranca', () => { const i = estado.get('item.fita_seguranca'); fitaS.visible = !!i && !i.usado && !i.dono && i.onde === 'cofre'; });
  motor.interage(fitaS, { item: 'fita_seguranca', texto: 'Examinar a fita', usa() { estado.acao('item.pegar', { id: 'fita_seguranca' }); A.le('etiqueta'); } }); motor.interage(carta, { texto: 'Examinar a carta', quando: () => !!e('cofre'), usa: () => A.le('carta') }); motor.interage(etiq, { texto: 'Examinar a etiqueta da fita', quando: () => !!e('cofre'), usa: () => A.le('etiqueta') });

  // ════ telefone e saída
  const lig = falasDe(A.doc('ligacao')), corte = lig.findIndex(l => l[0]) + 1, atrasoFone = () => e('cofreEm', 0) + 6000 - estado.agora(), toca3 = () => !!e('cofre') && !e('atendeu') && !e('fone', null) && atrasoFone() <= 0; let tocava = false, relo = null, pergunto = false;
  const somFone = () => { relo?.(); relo = null; const t = toca3(); if (t !== tocava) { tocava = t; A.laco('fone', 'telefone.toca', t ? { pos: tel, vol: 1 } : null); if (t) ui.legenda(null, '[o telefone toca]', 4000); } if (!t && e('cofre') && !e('atendeu') && !e('fone', null)) relo = A.depois(Math.max(60, atrasoFone()), somFone); };
  A.ve(['c5.cofre', 'c5.fone', 'c5.atendeu'], somFone);
  A.ve('c5.fone', ini => {
    const f = e('fone', null); if (!f || e('atendeu')) return; if (!ini) { A.som('telefone.gancho', { pos: tel }); A.falas(lig.slice(0, corte)); } if (f.de !== eu() || pergunto) return; pergunto = true;
    const meu = () => e('fone', null)?.de === eu(); // a previsão pode ter perdido para outra pessoa nesse meio-tempo
    A.depois(ini ? 300 : 3800, async () => { if (!meu() || e('atendeu')) { pergunto = false; return; } const r = await ui.pergunta({ titulo: 'Ao telefone', texto: lig[corte - 1][1], opcoes: [{ texto: 'Achamos a fita.', valor: 'sim' }, { texto: 'Ainda não achamos nada.', valor: 'nao', tipo: 'calma' }] }); pergunto = false; if (!A.vivo || e('atendeu') || (e('fone', null) && !meu())) return; if (r) ac('atende', { contou: r === 'sim' }); else ac('fone.larga'); });
  });
  A.ve('c5.atendeu', ini => { if (!e('atendeu') || ini) return; A.falas(lig.slice(corte).map(([q, t]) => [q, t, /na liga/.test(t) ? () => A.som('relogio.badala', { vol: 0.25, pos: tel, tom: 1 }) : /atrás da parede/.test(t) ? () => A.som('relogio.badala', { vol: 0.9, pos: [-3, 1.6, 7] }) : null, q ? 0 : 3000]), () => { A.som('telefone.gancho', { pos: tel }); A.som('porta.destranca', { pos: pSaida }); }); });
  motor.interage(tel, { texto: () => toca3() ? 'Atender' : T.mudo, usa() { if (toca3()) ac('fone'); else { A.som('telefone.gancho', { pos: tel }); ui.legenda(null, T.mudo); } } });
  motor.interage(pSaida, { texto: () => e('saiu') ? null : e('atendeu') ? 'Passar para a sala do transmissor' : T.trancada, async usa() {
    if (!e('atendeu')) { A.som('porta.trancada', { pos: pSaida }); return ui.legenda(null, T.trancada); }
    if (!e('caixa02') && !e('avisou')) { const r = await ui.pergunta({ titulo: 'Antes de sair', texto: 'No catálogo, uma caixa diz NÃO ARQUIVAR. Ninguém abriu. Sair mesmo assim?', opcoes: [{ texto: 'Voltar e olhar', valor: 'volta' }, { texto: 'Sair', valor: 'sai' }] }); if (!A.vivo || !r) return; ac('avisa'); if (r !== 'sai') return; }
    ac('sai'); } });
  A.ve('c5.saiu', async ini => {
    alemG.visible = !!e('saiu'); if (!e('saiu')) return; if (!ini) { ui.fechaTudo?.(); motor.saiFoco?.(); motor.fechaInspecao?.(); ui.aviso(T.recolhe, 4500); A.som('porta.metal', { pos: pSaida }); } A.guardaTudo(); A.anima(ini, 1500, k => pecas.move(pSaida.userData.partes.folha, k * 0.85));
    await A.cena('c5_fim'); if (A.vivo) ac('fim');
  });

  // ---- recados de erro: quem mexeu lê; os outros só ouvem
  A.evento('c5.erro', d => {
    const meu = d.de === eu(), diz = (t, ms) => ui.aviso(t, ms || 3500, 'ruim');
    if (d.alvo === 'caixa') { A.som('gaveta.abre', { pos: es.caixas[d.n]?.alvo, vol: 0.7 }); if (meu) ui.legenda(null, d.n === 7 || d.n === 17 ? T.silencio : T.caixa); if (d.pausa) diz(T.muitas, 6000); }
    else if (d.alvo === 'pausa') { if (meu) diz(T.calma); } else if (d.alvo === 'rolo') { if (meu) diz(T.faltaRolo); }
    else { A.som(d.alvo === 'mesa' ? 'radio.chiado' : 'erro', { pos: d.alvo === 'mesa' || d.alvo === 'faltaCabo' ? mc.g : cf.g, vol: 0.8 }); diz(T[{ mesa: 'chia', faltaCabo: 'faltaCabo', palavra: 'palavra', hora: 'hora' }[d.alvo]] || T.calma, 4500); if (d.alvo === 'palavra') for (let i = 0; i < 6; i++) ve[i] = quer[i] - 0.8; }
  });
  const musica = () => { try { audio?.musica?.(cap.musica); audio?.tensao?.(e('cofre') ? 0.9 : e('palavra') ? 0.65 : e('mesa') ? 0.45 : 0.15); } catch { /* sem som */ } }; A.ve(['c5.palavra', 'c5.cofre'], ini => { if (!ini) musica(); });

  // ════ momentos de terror
  let t = 0, noEstudio = 0, mesaHa = 0; const porta = [-4, 1.1, 3.6];
  A.medo('surdo', () => noEstudio > 20, (l, v) => {
    zumbe(0); try { audio?.musica?.(null); audio?.ambiente?.(null); } catch { /* sem som */ } ui.legenda(null, '[silêncio]', 3500);
    A.depois(5000, () => { A.som('passo.madeira', { pos: porta, vol: v }); ui.legenda(null, '[um passo]', 2500); }); A.depois(6200, () => { zumbe(1); try { audio?.ambiente?.(cap.ambiente); } catch { /* sem som */ } musica(); });
  });
  A.medo('macaneta', () => mesaHa > 12 && !tocando, (l, v) => {
    A.som('porta.trancada', { pos: porta, vol: v }); A.som('metal.bate', { pos: porta, vol: v }); ui.legenda(null, '[a maçaneta sacode; uma pancada na porta]', 2600); A.depois(700, () => A.som('metal.bate', { pos: porta, vol: v * 0.8 }));
    const z = pSaida.position.z, r = pSaida.rotation.z; motor.anima(1500, k => { const f = k < 1 ? Math.sin(k * 62) * 0.012 : 0; pSaida.position.z = z + f; pSaida.rotation.z = r + f * 0.35; }, () => { pSaida.position.z = z; pSaida.rotation.z = r; });
    A.depois(3000, () => { A.som('madeira.range', { pos: porta, vol: v * 0.35 }); ui.legenda(null, '[três dedos raspam a porta, devagar]', 2600); });
  });

  return {
    quadro(dt) {
      t += dt; const x = motor.jogador.pos.x; sala.piso = x < 1 ? 'tapete' : 'madeira'; if (x < 1) noEstudio += dt; if (e('mesa')) mesaHa += dt; A.vigia();
      lAr.intensity = 16 + Math.sin(t * 1.7) * 0.8;
      if (tocando) { toca.eixos[0].rotation.z -= dt * 2.2; toca.eixos[1].rotation.z -= dt * 3; }
      for (let i = 0; i < 6; i++) if (Math.abs(ve[i] - quer[i]) > 0.002) { ve[i] += (quer[i] - ve[i]) * Math.min(1, dt * 14); if (Math.abs(ve[i] - quer[i]) < 0.01) ve[i] = quer[i]; cf.vira(i, ve[i]); }
      if (e('cofre')) { tel.rotation.z = tocava && t % 3 < 1.6 ? Math.sin(t * 50) * 0.012 : 0; led.material.color.setHex(tocava && t % 0.8 < 0.4 ? 0xff4a28 : 0x3a0d08); }
    },
    desmonta() { A.fecha(); },
    autoteste,
  };
}

const passos = [...[2, 13].map(n => ['c5.caixa', { n }]), ['item.pegar', { id: 'rolo13' }], ...[['triangulo', 1], ['quadrado', 2], ['circulo', 3], ['cruz', 4], ['onda', 5]].map(([simbolo, canal]) => ['c5.cabo', { simbolo, canal }]), ['c5.toca', {}], ...[...'ESCUTA'].map((letra, i) => ['c5.letra', { i: i + 1, letra }]), ['c5.palavra.tenta', {}], ['c5.cofreHora.poe', { h: 10, m: 48 }], ['c5.cofre.tenta', {}], ['item.pegar', { id: 'fita_seguranca' }], ['c5.atende', { contou: false }], ['c5.sai', {}]];
export const autoteste = passos;

const cap = {
  id: 'c5', nome: 'O estúdio', entrada: { x: -6.2, y: 0, z: 2, rotY: -Math.PI / 2 }, documentos, monta, autoteste,
  regras(estado) { est = estado; regras(estado, documentos); },
  ambiente: 'escritorio', get musica() { return G('c5.cofre') ? 'tensao' : G('c5.mesa') ? 'investigacao' : 'exploracao'; },
  objetivo: s => s.get('c5.atendeu') ? 'Levem a fita para a sala do transmissor.' : s.get('c5.cofre') ? 'Atendam o telefone.' : s.get('c5.mesa') ? 'Abram o cofre.' : s.get('c5.caixa13') ? 'Ouçam o rolo 13.' : 'Descubram qual caixa Elias queria que vocês abrissem.',
  itens: {
    rolo13: { nome: 'Rolo 13', descricao: 'Um rolo de fita, da caixa 13 do arquivo.', icone: 'fita' },
    fita_seguranca: { nome: 'Fita de segurança', descricao: 'Estava no cofre do estúdio. Tem uma etiqueta colada.', icone: 'fita', examina: c => { const d = documentos.find(x => x.id === 'c5.etiqueta'); return c.ui.le({ id: d.id, titulo: d.titulo, estilo: d.estilo, paginas: d.texto }); } },
  },
  dicas: [
    { id: 'e13', titulo: 'As caixas do arquivo', quando: s => !s.get('c5.caixa13'), niveis: ['A etiqueta da estante está em código, e o disco de letras serve para lê-la.', 'O relógio do hall anda 12 minutos adiantado. Voltem 12 letras em cada letra do recado.', 'O recado diz "silêncio de maio". No catálogo, é a caixa 13.'] },
    { id: 'e14', titulo: 'A mesa de cabos', quando: s => !!s.get('c5.caixa13') && !s.get('c5.mesa'), niveis: ['Elias escreveu metade das regras, num papel na mesa de cabos. A outra metade está nas placas de Nestor, no arquivo.', 'Toca-fitas no canal do meio, e o microfone logo antes. Depois encaixem o telefone.', 'Triângulo 1, quadrado 2, círculo 3, cruz 4, onda 5. Toquem o rolo.'] },
    { id: 'e15', titulo: 'O cofre', quando: s => !!s.get('c5.mesa') && !s.get('c5.cofre'), niveis: ['Abram o caderno e releiam os seis bilhetes de Elias. Olhem como foram escritos, letra por letra.', 'Em cada bilhete, uma letra maiúscula está no meio de uma palavra. Há dois bilhetes 4, e um deles é falso.', 'As letras formam ESCUTA. A hora é a do vulto no espelho: 10h48.'] },
  ],
};
export default cap;
