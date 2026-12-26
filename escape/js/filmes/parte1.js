import * as THREE from 'three';
import { filme } from '../filme.js';
import * as C from './_cenarios.js';
import { queimado, lencol, mancha, fogo, reduz } from './_sangue.js';
import { diz, luz, nevoa, rapida, LUZES, NEVOA, elias, meio } from './_roteiro.js';
const base = { luzes: LUZES, neblina: NEVOA, fundo: NEVOA[0], passo: 10, varia: true, exposicao: 1.9 };
const giraDisco = (f, i, t, de = 0) => { f.em(t); for (let k = 1; k <= 3; k++) f.em(t + (k - 1) * .16).anima('disco' + i, { rot: [0, 0, de - k * 120] }, .1, 'sai'); };

// ---------------------------------------------------------------- abertura
filme.registra('abertura', {
  ...base, titulo: 'Cena: O rádio', dur: 70,
  cenario: c => { const g = new THREE.Group(); g.add(C.quarto(c), C.mostrador(c, 100), lencol(c.pecas, 130)); return g; },
  linha(f, le, { reduzido }) {
    nevoa(f, [[0, '#050403', 2, 8], [30, '#0b0a08', 3, 11], [55.4, '#060404', 1.5, 5], [55.9, '#0b0a08', 3, 11]]);
    // o mostrador
    luz(f, 0, { geral: .12, a: { int: .7, cor: '#ff9a3c', pos: [100.15, .5, .5] } });
    f.em(0).ambiente(null).clareia(1.2).plano({ de: [100, .24, .42], ate: [100, .22, .32], olha: [100, .205, 0], fov: 40, dur: 10, curva: 'linear' }).laco('radio.chiado', 4.2, { vol: .5 }).ruido('[chiado]', 3.4);
    f.em(0).anima('ponteiro', { pos: [C.mostrador.x(560), .213, .006] }, 0); f.em(.7).som('radio.sintoniza', { vol: .7 }).anima('ponteiro', { pos: [C.mostrador.x(1310), .213, .006] }, 2, 'suave').mais(2.2).anima('ponteiro', { pos: [C.mostrador.x(1180), .213, .006] }, .8, 'suave');
    f.em(0).faz((k, t, c) => { const l = t < 3.6 ? .22 : t < 11.5 ? 1 : t < 14.6 ? [.9, .35, .8, .2, .75, .3, .55, .12][Math.floor((t - 11.5) * 2.55)] ?? .1 : t >= 60 ? 0 : 0; c.obj('visor').material.emissiveIntensity = l; });
    f.em(3.6).som('botao', { vol: .5 }).laco('fita.chiado', 11, { vol: .25 });
   
    f.em(11.5).luz('a', { int: .3 }); f.em(14.6).luz('a', { int: 0 }).luz('geral', { int: 0 }).som('disjuntor').ruido('[estalo]', 1.4); f.em(16.2).ruido('[silêncio]', 2.2);
    // vinte e cinco anos
    f.em(19).escurece(0); f.em(20).laco('carro.motor', 9.4, { vol: .35 }).laco('chuva', 30, { vol: .3 }).ruido('[motor de van, chuva]', 3);
   
    // o quarto
    const noite = { geral: { int: .16, cor: '#6f7ea0' }, b: { int: 1.6, cor: '#4a78c8', pos: [1.7, 1.7, -2.1] } }, aceso = { geral: { int: .28, cor: '#8a7a60' }, b: noite.b, a: { int: 7.5, cor: '#ffa448', pos: [-1.3, 1.02, -2.05] } };
    luz(f, 29.9, noite); f.em(30).ambiente('quarto').plano({ de: [-.9, .3, .9], ate: [-.9, .34, .9], olha: [-.3, .55, -1.4], fov: 52, dur: 5, rola: 24, rolaAte: 17, mao: .5 }); f.em(30.4).clareia(3);
    f.em(0).faz((k, t, c) => c.pecas.acende(c.obj('abajur').userData.partes.luz, t < 33.4 ? 0 : 1)); luz(f, 33.4, aceso); f.em(33.4).som('interruptor');
    f.em(35).plano({ de: [-.9, .34, .9], ate: [-.9, 1.5, .9], olha: [-.3, .55, -1.4], olhaAte: [-.3, .9, -1.4], fov: 52, dur: 6.5, rola: 17, rolaAte: 0, mao: .8, curva: 'forte' });
    f.em(42).plano({ de: [-.4, .5, 1.2], ate: [-.7, .4, .9], olha: [-.9, .05, .3], fov: 46, dur: 8, rola: -5, curva: 'linear' }).luz('c', { int: 1.6, cor: '#ffc07a', pos: [-.2, 1.1, 1.3] }).ruido('[chuva abafada]', 3); f.em(47.6).musica('tensao');
    // o alto-falante
    const A = [.2, 1.4, .6], B = [1.2, 1.7, -.6], O = [2.8, 2.5, -2.3], P = k => meio(A, B, k);
    f.em(50).plano({ de: A, ate: P(.34), olha: O, fov: 42, dur: 5.4, curva: 'linear', rola: 3 }).luz('c', { int: 1.1, cor: '#ffb060', pos: [1.9, 1.9, -1.3] }).som('radio.sintoniza', { vol: .35 }).ruido('[estalo]', .9); f.em(0).faz((k, t, c) => {});
    f.em(53.8).som('tec').ruido('[tec]', .5);
    luz(f, 55.4, { geral: .1, a: { int: 5, cor: '#dfe6e0', pos: [130.3, 1.3, 1.5] } }); f.em(55.4).plano({ de: [129.95, .62, 1.55], olha: [129.88, .1, .55], fov: 40, rola: -9 }).som('camera.foto', { vol: .7 });
    rapida(f, reduzido, 55.4, 55.9); luz(f, 55.9, { ...aceso, c: { int: 1.1, cor: '#ffb060', pos: [1.9, 1.9, -1.3] } });
    f.em(55.9).plano({ de: P(.37), ate: B, olha: O, fov: 42, fovAte: 30, dur: 10.1, curva: 'linear', rola: 3 });
    f.em(57.7).som('tec').ruido('[tec]', .5); f.em(61.6).som('tec').ruido('[tec]', .5); f.em(65.5).som('tec');
    f.em(66).musica(null).ambiente(null).plano({ de: [-.35, 1.35, -.3], ate: [-.25, 1.35, -.05], olha: [.6, 1.62, 2.5], fov: 44, dur: 4, curva: 'linear' }).luz('c', { int: 1.4, cor: '#ffb060', pos: [.2, 1.5, 1.2] }).som('porta.trancada', { vol: .8 }); f.em(69.8).escurece(.15);
    diz(f, 'abertura', le);
  }
});

// ---------------------------------------------------------------- c1_fim
filme.registra('c1_fim', {
  ...base, titulo: 'Cena: A porta do quarto', dur: 24, aoFim: { acao: 'jogo.proximo', dados: { de: 'c1' } }, cenario: C.quarto,
  atores: {
    q1: { oculto: true, imovel: true, em: [-.95, 0, .05], vira: 12, pose: 'fetal', modelo: ({ pecas: P }) => queimado(P, { altura: 1.72 }, 5) },
    q2: { oculto: true, imovel: true, em: [-.8, .13, -.12], vira: -14, pose: 'fetal', modelo: ({ pecas: P }) => queimado(P, { altura: 1.58, corpo: 'fem' }, 9) }
  },
  linha(f, le, { reduzido }) {
    nevoa(f, [[0, '#0b0a08', 3, 10]]); const L = { geral: { int: .24, cor: '#8a7a60' }, a: { int: 7.5, cor: '#ffa448', pos: [-1.3, 1.02, -2.05] }, b: { int: 1.6, cor: '#4a78c8', pos: [1.7, 1.7, -2.1] } };
    luz(f, 0, { ...L, c: { int: 1.5, cor: '#ffb060', pos: [.2, 1.7, 1.2] } }); f.em(0).ambiente('quarto').clareia(.1).plano({ de: [.6, 1.2, 1.4], olha: [.6, 1.2, 2.45], fov: 48 });
    [1, 2.5, 4, 5.5].forEach((t, i) => { giraDisco(f, i, t); f.em(t).som('cadeado.gira'); f.em(t + .42).som('disjuntor', { vol: .6 }); }); f.em(5.6).ruido('[quatro cliques]', 1.9);
    f.em(8).plano({ de: [0, 1.6, .6], ate: [.6, 1.6, 1.8], olha: [.6, 1.4, 3.5], fov: 50, dur: 8, curva: 'linear', rola: -2 }).laco('relogio.pendulo', 8.2, { vol: .8 }); f.em(8.7).som('porta.destranca'); f.em(9.4).som('porta.range').anima('porta.folha', { maisRot: [0, -97, 0] }, 4.6, 'linear').musica('tensao'); f.em(10).ruido('[tique-taque]', 3);
    f.em(16).plano({ de: [.6, 1.6, 1.9], olha: [-.3, .6, -1.4], fov: 46 });
    f.em(0).faz((k, t, c) => c.pecas.acende(c.obj('abajur').userData.partes.luz, t < 18.6 ? 1 : 0)); luz(f, 18.6, { geral: { int: .2, cor: '#5a6a90' }, b: { int: 2.4, cor: '#4a78c8', pos: [1.7, 1.7, -2.1] } }); f.em(18.6).som('interruptor').musica(null).ambiente(null);
    f.em(19.4).luz('c', { int: 7, cor: '#8fa4c4', pos: [.9, 1.3, 1.2] }).mostra('q1').mostra('q2'); f.em(19.5).som('arranha', { vol: 1.2 }).ruido('[um arranhão na madeira]', 1.9); f.em(20.4).luz('c', { int: 0 }).some('q1').some('q2'); rapida(f, reduzido, 19.4, 20.4);
    f.em(21.4).som('tec').ruido('[tec]', .4); f.em(23.6).escurece(.05);
    diz(f, 'c1_fim', le);
  }
});

// ---------------------------------------------------------------- c2_fim
const silhueta = () => C.tela(96, 128, x => { x.lineCap = 'round'; for (const [c, w] of [['rgba(240,232,200,.25)', 5], ['#d8cfae', 2]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(33, 122); x.quadraticCurveTo(28, 70, 36, 38); x.quadraticCurveTo(37, 8, 48, 6); x.quadraticCurveTo(59, 8, 60, 38); x.quadraticCurveTo(68, 70, 63, 122); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(40, 26); x.quadraticCurveTo(48, 34, 56, 26); x.moveTo(48, 42); x.lineTo(47, 120); x.stroke(); } });
const capa = o => ({ modelo: ({ pecas: P }) => P.pessoa({ altura: 1.75, semRosto: true, cabelo: { estilo: 'capuz' }, roupa: { estilo: 'casaco', cor: '#17191a', cor2: '#0f1011', baixo: '#141414', luvas: '#0c0c0c' } }), ...o });
filme.registra('c2_fim', {
  ...base, titulo: 'Cena: O reflexo', dur: 34, aoFim: { acao: 'jogo.proximo', dados: { de: 'c2' } },
  cenario: c => { const g = new THREE.Group(); g.add(C.hall(c), C.salaVazia(c, 60)); const d = C.placa(silhueta(), .105, .14, { clara: true, transp: true }); d.name = 'desenho'; d.position.set(-3.1, 1.09, 2.3); d.rotation.y = -.41; g.add(d); return g; },
  atores: {
    boneco: capa({ em: [2.42, -10.6], vira: -24, imovel: true }), vulto: capa({ em: [2.6, -6.6], vira: -90, oculto: true }),
    preso: elias('preso', { em: [60, .06], vira: 0, pose: 'amarrado', op: { alt: .47, cab: 24 } }),
    punho: { em: [60.75, .95], vira: 215, oculto: true, imovel: true, pose: 'parado', pessoa: { altura: 1.82, roupa: { estilo: 'social', cor: '#6d705e', baixo: '#23241f' }, cabelo: { estilo: 'curto', cor: 'preto' }, semRosto: true } }
  },
  linha(f, le, { reduzido }) {
    nevoa(f, [[0, '#070b08', 6, 30], [20, '#040504', 1.6, 5], [24, '#070b08', 4, 15]]);
    const V = { geral: { int: .3, cor: '#7f9a7a' }, a: { int: 7, cor: '#c9d08a', pos: [1.2, 2.4, -1.2] }, b: { int: 34, cor: '#c7dfaa', pos: [.9, 2.4, -10.4] }, c: { int: 2, cor: '#c9b27a', pos: [-3.6, 2.2, 1.6] } };
    luz(f, 0, V); f.em(0).ambiente('corredor').clareia(.4).plano({ de: [-3.82, 1.24, 3.32], ate: [-3.5, 1.1, 3.2], olha: [-.7, 1.02, -3.95], fov: 24, dur: 6.5, curva: 'suave' }).musica('investigacao'); f.em(6.5).plano({ de: [-3.5, 1.1, 3.2], olha: [-.7, 1.02, -3.95], fov: 24 });
    f.em(1).som('caderno.escreve').ruido('[lápis no papel]', 2.6); f.em(3.6).som('caderno.escreve'); f.em(6.5).som('disjuntor', { vol: .5 });
    for (let i = 0; i < 11; i++) f.em(10 + i * .7).som('relogio.badala', { vol: .5 }); f.em(10.2).ruido('[onze badaladas ao longe]', 3.4).musica(null);
    f.em(11.4).mostra('vulto').anda('vulto', { ate: [-1.7, -6.6], dur: 5.6 }); f.em(17.1).some('vulto').some('boneco').luz('b', { int: 1.6 }).som('interruptor', { vol: .5 });
    const D = [1, 1.7, -1.5], E = [2, 1.7, -2], O = [5, 1.35, -2.5];
    luz(f, 18, { ...V, b: { int: 0 }, c: { int: 0 } }); f.em(18).plano({ de: D, ate: meio(D, E, .3), olha: O, fov: 46, dur: 2, curva: 'linear' }); f.em(18.7).mostra('acesa').luz('c', { int: 4.5, cor: '#ff3018', pos: [4.4, 2.3, -2.5] }).som('disjuntor').laco('lampada.zumbido', 15, { vol: .4 });
    // 1988
    luz(f, 20, { geral: { int: .1, cor: '#8a9a80' }, foco: { int: 14, cor: '#e6e2a8', pos: [60, 2.1, .35], alvo: [60, .6, .1], angulo: 50 }, b: { int: 1.1, cor: '#c0c8a0', pos: [60.2, 1.35, 1.5] } });
    f.em(20).plano({ de: [60.12, 1.3, 1.9], olha: { de: 'preso', mais: [0, -.2, 0] }, fov: 36, rola: 4 }).laco('fita.chiado', 4, { vol: .4 }); f.em(20.95).mostra('punho').pose('punho', 'alcanca', { b: -88, a: -2, z: -4, tronco: 4, dur: .4 });
    rapida(f, reduzido, 20, 24); if (!reduzido) { f.em(21.4).escurece(0); f.em(21.85).clareia(0); }
    f.em(21.4).som('pancada', { vol: 1.3 }).ruido('[pancada abafada]', 1.3); f.em(21.85).some('punho').plano({ de: [60.05, 1.36, 1.15], olha: { de: 'preso', mais: [0, -.06, 0] }, fov: 32, rola: -3 }).pose('preso', 'amarrado', { alt: .47, cab: -4, dur: 0 });
   
    luz(f, 24, { ...V, b: { int: 0 }, c: { int: 4.5, cor: '#ff3018', pos: [4.4, 2.3, -2.5] } }); f.em(24).plano({ de: meio(D, E, .7), ate: E, olha: O, fov: 46, dur: 2, curva: 'linear' });
    luz(f, 26, { geral: { int: .4, cor: '#7f9a7a' }, a: { int: 11, cor: '#c9d08a', pos: [1.6, 2.4, 0] }, c: { int: 1.6, cor: '#ff3018', pos: [4.4, 2.3, -2.2] } }); f.em(26).plano({ de: [2, 1.6, 1.2], olha: [5, 1.2, 1.2], fov: 44 }); f.em(28.2).som('porta.destranca').ruido('[trava]', 1.4); f.em(29.6).som('porta.range').anima('portaSala.folha', { maisRot: [0, -34, 0] }, 3, 'linear');
    f.em(33.7).escurece(.1);
    diz(f, 'c2_fim', le);
  }
});
