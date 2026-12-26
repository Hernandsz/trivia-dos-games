// Cenário do capítulo 2: só monta e devolve as peças; quem liga enigma e estado é cap2.js.
import { THREE, P, G, poe, parado, luzPonto, plano, novo } from './cap1_comum.js';
import * as Q from './cap2_pecas.js';
import { retratoCanvas, desenhoCanvas, NOMES } from './cap2_retratos.js';
import { documentos, t } from './cap2_textos.js';
const HP = Math.PI / 2, doc = id => [].concat(documentos.find(d => d.id === id).texto)[0];
/** marca: [x, z, para onde o manequim olha] */
export const MARCAS = { A: [4.2, -2.5, -90], B: [.4, -1, 0], C: [2.5, 2.6, 180], D: [3.9, 1.2, -90] };
/** x dos retratos */
export const XR = [1, 1.8, 2.6, 3.4, 4.2];

function folhaManchada(reduzido) {
  const c = novo(210, 297), x = c.getContext('2d'); x.fillStyle = '#c3b48c'; x.fillRect(0, 0, 210, 297); x.fillStyle = '#3a3226'; for (let i = 0; i < 13; i++) x.fillRect(22, 28 + i * 14, 90 + (i * 47) % 76, 3);
  // mancha seca só no rodapé, abaixo do texto
  x.fillStyle = '#24110d'; const k = reduzido ? .3 : 1; for (const [a, b, r, s] of [[128, 256, 40, 24], [98, 264, 24, 16], [160, 246, 18, 18], [84, 246, 7, 6], [172, 270, 9, 7], [70, 264, 4, 4]]) { x.beginPath(); x.ellipse(128 + (a - 128) * k, 256 + (b - 256) * k, r * k, s * k, a, 0, 7); x.fill(); }
  return P.desgasta(c, .25, 4);
}
export function cenario(ctx) {
  const { sala } = ctx, V = {}, g = V.g = new THREE.Group(), solto = [], papel = { padrao: 'damasco', fundo: '#64785a', desenho: '#4c5f46', desgaste: .4, semente: 7 }; g.name = 'c2_hall';
  const s = P.sala({ larg: 10, prof: 8, alt: 2.8, piso: 'taco', teto: { mat: 'reboco', cor: '#4d5a45' }, parede: { papel }, lambri: 1, corLambri: '#54371f', corRodape: '#352113', moldura: true, sombra: .9, semente: 8,
    aberturas: [{ parede: 'sul', x: -3.5, larg: .9, alt: 2.1 }, { parede: 'sul', x: 2.5, larg: .9, alt: 2.1 }, { parede: 'leste', x: -2.5, larg: .9, alt: 2.1 }, { parede: 'leste', x: 1.2, larg: .9, alt: 2.1 }] });
  sala.add(s);
  const add = (o, nome, fixo) => { if (nome) o.name = nome; g.add(o); if (!fixo) solto.push(o); return o; }, porta = (i, nome, op) => add(P.encaixa(P.porta({ tipo: 'almofadada', cor: '#573519', ...op }), s, i), nome);
  V.portaQ = porta(0, 'c2_porta_quarto', { lado: 'dir' }); V.portaServ = porta(1, 'c2_porta_servico', { tipo: 'madeira', cor: '#5a6448' }); V.portaEst = porta(2, 'c2_porta_estudio', { cor: '#4a2a18' }); V.portaSala = porta(3, 'c2_porta_sala', {});
  // o quarto, do outro lado da porta aberta: só uma claridade âmbar
  { const c = novo(32, 64), x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#2a1808'); q.addColorStop(.5, '#4a2c10'); q.addColorStop(1, '#0d0703'); x.fillStyle = q; x.fillRect(0, 0, 32, 64); const f = plano(c, 1.4, 2.3, { basico: true }); f.position.set(-3.5, 1.1, 4.22); f.rotation.y = Math.PI; g.add(f); }
  // meia-parede, forrada como a sala
  { const o = new P.Obra('c2_meia_parede', { semente: 9, ao: false }); o.cx(P.matPapelParede(papel), 0xffffff, .15, 2.8, 3.5, -1.5, 0, 2.25, { ch: 0 }); for (const q of [-1, 1]) { o.cx('madeira', '#54371f', .02, 1, 3.5, -1.5 + q * .083, 0, 2.25, { ch: 0 }); o.cx('madeira', '#5a3b20', .035, .045, 3.5, -1.5 + q * .088, 1, 2.25, { ch: .004 }); o.cx('madeira', '#352113', .03, .12, 3.5, -1.5 + q * .09, 0, 2.25, { ch: 0 }); } o.cx('madeira', '#54371f', .2, 2.8, .05, -1.5, 0, .485, { ch: .006 }); add(o.fim(), 'c2_meia_parede', true); }
  // espelho
  V.moldura = add(Q.espelhoGrande(), 'c2_espelho_moldura'); V.espelho = Q.criaEspelho(ctx.motor, () => [V.rosto]); g.add(V.espelho.malha);
  // retratos e plaquinhas
  V.retratos = XR.map((x, i) => { const q = add(P.quadro(retratoCanvas(i), { larg: .56, moldura: i % 2 ? 'dourada' : 'madeira', semente: i + 1 }), 'c2_retrato_' + (i + 1)), b = new THREE.Box3().setFromObject(q); q.position.set(x, 1.68 - (b.max.y + b.min.y) / 2, -3.995); return q; });
  V.placas = Object.fromEntries(NOMES.map(n => [n, add(Q.plaquinha(n), 'c2_plaquinha_' + n)]));
  // aparador: a gaveta do meio é a do enigma
  V.aparador = add(poe(P.comoda({ larg: 1.7, alt: .84, prof: .42, linhas: 4, colunas: 3, cor: '#5a371f' }), 2.6, -3.75), 'c2_aparador'); V.gaveta = V.aparador.userData.partes.gavetas[1]; V.gaveta.name = 'c2_gaveta';
  V.nota = P.papel({ estilo: 'formulario', texto: doc('c2.relojoeiro'), escala: .6, semente: 4 }); V.nota.name = 'c2_nota'; V.nota.position.set(-.1, .023, -.17);
  V.chave = P.chave({ cabeca: 'trevo', cor: '#c19a4c' }); V.chave.name = 'c2_chave_relogio'; V.chave.position.set(.13, .026, -.07); V.chave.rotation.y = .5; V.chave.scale.setScalar(1.7);
  { const a = new THREE.Mesh(new THREE.BoxGeometry(.1, .035, .1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); a.name = 'c2_chave_alvo'; a.position.y = .012; V.chave.add(a); } // área de mira maior que a peça
  V.gaveta.add(V.nota, V.chave);
  V.ficha = add(poe(P.papel({ estilo: 'carta', texto: doc('c2.retratos'), escala: 1.05, semente: 6 }), 3.2, -3.7, 8, .843), 'c2_ficha');
  // relógio, com a placa de teclas que aparece quando o vidro abre
  V.relogio = add(poe(P.relogio({ cor: '#6e4423', hora: 11, minuto: 0 }), -4.82, -1.5, 90), 'c2_relogio');
  V.teclas = Q.teclasRelogio(t.soltar); V.teclas.scale.setScalar(.85); V.teclas.position.set(0, 1.285, .111); V.teclas.visible = false; V.relogio.add(V.teclas);
  V.desenhoRel = plano(desenhoCanvas(true), .16, .22); V.desenhoRel.name = 'c2_desenho_relogio'; V.desenhoRel.position.set(.02, .487, .035); V.desenhoRel.rotation.set(-.28, 0, .06); V.desenhoRel.visible = false; V.relogio.add(V.desenhoRel);
  // mesa redonda e papéis: a pasta e o bilhete de um lado, a folha manchada e o vidro na beira leste
  V.mesa = add(poe(P.mesa({ tipo: 'redonda', larg: .84, alt: .76, cor: '#5c3a20' }), 1.4, -1.4), 'c2_mesa');
  const M = (o, nome, x, z, r) => add(poe(o, 1.4 + x, -1.4 + z, r, .762), nome);
  V.pasta = M(P.prontuario({ titulo: 'PROCESSO', texto: doc('c2.depoimento'), cor: '#a07b45' }), 'c2_processo', -.24, 0, 8); V.pasta.scale.setScalar(.82);
  V.bilhete = M(P.papel({ estilo: 'datilografado', texto: doc('c2.bilhete3'), escala: .72, semente: 9 }), 'c2_bilhete3', -.03, .12, -6);
  V.folha = add(plano(folhaManchada(ctx.pecas?.sangue === 'reduzido'), .16, .226), 'c2_folha'); V.folha.rotation.set(-HP, 0, .16); V.folha.position.set(1.58, .767, -1.46); V.vidro = M(Q.vidroDentes(), 'c2_dentes', .3, .1, 60);
  // chapeleira com a placa pendurada
  V.chapeleira = add(poe(Q.chapeleira(), 4.6, -.6, -90), 'c2_chapeleira'); V.placaCapa = P.papel({ estilo: 'etiqueta', texto: doc('c2.capa'), parede: true, larg: .2 }); V.placaCapa.position.set(0, 1.3, .045); V.placaCapa.name = 'c2_placa_capa'; V.chapeleira.add(V.placaCapa);
  // manequim, marcas, cavalete
  V.manequim = add(Q.manequim(), 'c2_manequim'); V.cabeca = V.manequim.userData.partes.cabeca; V.cabeca.name = 'c2_capuz'; V.rosto = V.cabeca.userData.imagem;
  V.marcas = Object.entries(MARCAS).map(([l, [x, z]]) => { const m = add(Q.marca(l), 'c2_marca_' + l); m.position.x = x; m.position.z = z; if (l === 'B') m.position.y += .024; /* fica em cima do tapete */ return m; }); V.marcaK = add(Q.marcaK(t.chao), 'c2_marca_K');
  V.cavalete = add(poe(Q.cavalete(), -3.1, 2.3, -24), 'c2_cavalete');
  V.folhaVidro = plano(desenhoCanvas(false), .21, .29, { basico: true, alfa: true, dupla: true }); V.folhaVidro.name = 'c2_desenho_vidro'; V.folhaVidro.position.set(0, 1.55, .006); V.folhaVidro.visible = false; V.folhaVidro.userData.semRaio = true;
  V.papelVidro = P.papel({ estilo: 'carta', texto: doc('c2.conclusao'), parede: true, escala: .95 }); V.papelVidro.name = 'c2_conclusao'; V.papelVidro.position.set(.09, 1.4, -.008); V.papelVidro.rotation.set(0, Math.PI, .08); V.papelVidro.visible = false; V.cavalete.add(V.folhaVidro, V.papelVidro);
  // samambaia em coluna: a única planta do hall
  { const o = new P.Obra('c2_coluna', { semente: 3 }); o.torno('madeira', '#2f1c10', [[.17, 0], [.17, .05], [.1, .1], [.075, .3], [.085, .6], [.075, .88], [.14, .96], [.15, 1], [0, 1]], 0, 0, 0, { seg: 12 }); V.planta = add(new THREE.Group(), 'c2_samambaia'); const f = P.planta({ tipo: 'samambaia', alt: .6, corVaso: '#7a4a32', semente: 2 }); f.position.y = 1; V.planta.add(o.fim(), f); V.planta.position.set(3.3, 0, 3.1); }
  V.noAr = add(Q.placaNoAr(t.noAr), 'c2_placa_no_ar'); V.noAr.position.set(4.995, 2.38, -2.5); V.noAr.rotation.y = -HP;
  // canto de leitura atrás da meia-parede, fora do que o espelho mostra
  V.estante = add(poe(P.estante({ larg: 1.1, alt: 2, prof: .3, cor: '#54351d', cheia: .85, semente: 5 }), -.4, 3.82, 180), 'c2_estante'); V.poltrona = add(poe(P.poltrona({ cor: '#59684f' }), -.92, 2, 90), 'c2_poltrona');
  add(poe(P.tapete({ larg: 2.5, prof: 2, cor: '#3f4a34', cor2: '#1f2a20', cor3: '#8a8350' }), 1.4, -1.4), 'c2_tapete', true);
  V.quadro = add(P.quadro(P.pintura({ tipo: 'navio', semente: 6 }), { larg: .7, moldura: 'madeira' }), 'c2_quadro'); V.quadro.rotation.y = HP; V.quadro.position.set(-4.995, 1.35, .9); V.quadro.scale.z = 3; /* como em c3: a pintura longe do fundo, senão corta na diagonal */
  // luzes com a sua luminária: retratos, lustre (sombra), espelho, porta do quarto
  for (const [x, y, z, r, cor] of [[-1.75, 1.95, -3.995, 0, '#8fa36a'], [.62, 1.95, -3.995, 0, '#8fa36a'], [1.4, 2.28, -3.995, 0, '#8fa36a'], [3.8, 2.28, -3.995, 0, '#8fa36a'], [-2.75, 1.95, 3.995, Math.PI, '#b98a4a']]) { const a = P.lampada({ tipo: 'arandela', acesa: true, cor }); a.position.set(x, y, z); a.rotation.y = r; g.add(a); }
  add(Q.lustre(), 'c2_lustre', true).position.set(1, 2.8, 0);
  g.add(luzPonto('#d9dc9a', 6.5, 5.5, 2.6, 2.25, -3.05, false, 1.4), luzPonto('#b9cf8a', 11, 10, 1, 2.02, 0, true, 1.3), luzPonto('#b4cf90', 8, 6.5, -1.9, 2.1, -2.9, false, 1.3), luzPonto('#d8953f', 4, 5, -3.5, 2.2, 3.45, false, 1.4));
  for (const o of [V.estante, V.quadro]) parado(o);
  sala.add(g); P.junta(g, { exceto: solto });
  // colisão
  for (const o of [V.relogio, V.aparador, V.chapeleira, V.planta, V.estante, V.poltrona]) sala.caixa(o);
  sala.parede(1.05, -1.75, 1.75, -1.05, 0, .8); sala.parede(-1.6, .46, -1.4, 4, 0, 2.8); sala.parede(-3.35, 2.15, -2.85, 2.45, 0, 1.9); sala.parede(-1.4, -4, .4, -3.9, 0, 2.5);
  sala.parede(-4, 3.96, -3, 4.2, 0, 2.3); sala.parede(2, 3.96, 3, 4.2, 0, 2.3); sala.parede(4.96, -3, 5.2, -2, 0, 2.3); V.cxSala = sala.parede(4.96, .7, 5.2, 1.7, 0, 2.3);
  sala.clima({ corDominante: '#5f8a5a', forcaCor: .34, escuro: .18, nevoa: .045, saturacao: .85, ambiente: 1.05, corCeu: '#93a878', corChao: '#2c3320', exposicao: 1.3 }); return V;
}
