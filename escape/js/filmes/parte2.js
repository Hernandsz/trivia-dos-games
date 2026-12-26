import * as THREE from 'three';
import { filme } from '../filme.js';
import * as C from './_cenarios.js';
import { queimado, mancha, portaQueimada, poe } from './_sangue.js';
import { diz, luz, nevoa, rapida, LUZES, NEVOA, elias } from './_roteiro.js';
const base = { luzes: LUZES, neblina: NEVOA, fundo: NEVOA[0], passo: 10, varia: true, exposicao: 1.9 };
const gira = (nome, vel = 2.2, ate = 1e9) => (k, t, c) => { for (const i of [0, 1]) c.obj(nome).userData.partes['rolo' + i].rotation.y = -Math.min(t, ate) * vel; };

// ---------------------------------------------------------------- c3_fim (o galpão fica em z + 80)
const Z = 80, corpo = (i, x, z, r, fem) => ({ ['q' + i]: { oculto: true, imovel: true, em: [x, z], vira: r, pose: 'senta', op: { alt: .45 }, modelo: ({ pecas: P }) => queimado(P, { altura: fem ? 1.6 : 1.74, corpo: fem ? 'fem' : 'masc' }, 5 + i * 3) } });
filme.registra('c3_fim', {
  ...base, titulo: 'Cena: A janela', dur: 40, aoFim: { acao: 'jogo.proximo', dados: { de: 'c3' } },
  cenario: c => { const g = new THREE.Group(), P = c.pecas; g.add(C.jantar(c), C.galpao(c, 0, Z));
    const r = C.grupo('reflexo', 0, 5.7); poe(r, P.mesa({ tipo: 'jantar', larg: 2.6, prof: .9, cor: '#442b26' }), 0, 0); for (const x of [-1.35, -.45, .45, 1.35]) poe(r, P.cadeira({ tipo: 'estofada', cor: '#3a2421', estofado: '#6b2a4a', semente: 2 }), x, .72, 180); P.junta(r); r.userData.solto = true; r.visible = false; g.add(r); return g; },
  atores: { ...corpo(1, -1.35, 6.36, 176), ...corpo(2, -.45, 6.36, 182, 1), ...corpo(3, .45, 6.36, 178), ...corpo(4, 1.35, 6.36, 185, 1) },
  arruma(c) { const p = c.obj('painel').children[0].material; p.transparent = true; },
  linha(f, le, { reduzido }) {
    nevoa(f, [[0, '#0a0608', 4, 15], [20, '#060507', 3, 13], [30, '#06080c', 9, 30]]);
    const S = { geral: { int: .3, cor: '#a07a8a' }, a: { int: 9, cor: '#e8a070', pos: [0, 2.3, .2] }, b: { int: 6, cor: '#a8c0e0', pos: [.4, 1.9, 3.3] } };
    luz(f, 0, S); f.em(0).ambiente('casa').clareia(.3).plano({ de: [0, 1.6, 1.8], ate: [0, 1.6, 2.5], olha: [0, 1.6, 4], fov: 56, dur: 7, curva: 'linear' }).som('manivela').ruido('[manivela]', 2.6);
    for (const p of ['panoE', 'panoD']) f.anima('cortina.' + p, { esc: [.24, 1, 1] }, 4.4, 'linear'); f.em(5.2).som('manivela', { vol: 0 });
    f.em(0).faz((k, t, c) => { c.obj('galpao').visible = t >= 30; c.obj('jantar').visible = t < 30; });
    // sete a nove: o que o vidro devolve
    f.em(0).faz((k, t, c) => { c.obj('painel').children[0].material.opacity = t >= 7 && t < 9 ? .16 : 1; c.obj('painel').children[1].visible = !(t >= 7 && t < 9); });
    f.em(0).some('muro'); f.em(7).ambiente(null).mostra('reflexo'); for (const i of [1, 2, 3, 4]) f.mostra('q' + i);
    luz(f, 7, { geral: { int: .16, cor: '#a07a8a' }, b: { int: 7, cor: '#ff9a7a', pos: [.3, 2.1, 4.9] }, a: { int: 3, cor: '#e8a070', pos: [0, 2.3, .2] } }); f.em(7).plano({ de: [0, 1.6, 2.5], olha: [.1, 1.25, 5.8], fov: 40 });
    f.em(8.3).som('susto', { vol: .85 }).gesto('q3', 'vira', .75, { y: -62, x: -8, z: 14 }).treme(.35, .4).plano({ de: [.3, 1.5, 3.1], olha: 'q3', fov: 30 });
    f.em(9).some('reflexo'); for (const i of [1, 2, 3, 4]) f.some('q' + i); rapida(f, reduzido, 7, 9);
    luz(f, 9, S); f.em(9).plano({ de: [0, 1.6, 2.5], olha: [0, .8, -.3], fov: 62, rola: 4 });
    luz(f, 10.6, S); f.em(10.6).ambiente('casa').musica('revelacao').plano({ de: [0, 1.6, 2.6], ate: [.3, 1.6, 3.4], olha: [.5, 2, 4.1], fov: 46, dur: 9.4, curva: 'linear' });
    f.em(14).luz('b', { int: 9, cor: '#f2c98a', pos: [.75, 2.35, 3.75] }).som('interruptor', { vol: .5 }); f.em(14).laco('lampada.zumbido', 6.4, { vol: .5 });
    // o painel cede
    luz(f, 20, { geral: { int: .22, cor: '#8090b0' }, a: { int: 11, cor: '#c4cce4', pos: [.6, 2.2, 2.6] }, b: { int: 9, cor: '#8fa8d0', pos: [0, 3.7, 5.6] } }); f.em(20).mostra('muro').ambiente(null).plano({ de: [0, 1.7, 3.3], olha: [0, 1.6, 5], fov: 58 });
    f.em(21).som('madeira.cai', { vol: 1.2 }).ruido('[madeira caindo, eco enorme]', 3.6).anima('painel', { maisRot: [7, 0, 0] }, .8, 'linear').mais(.8).anima('painel', { maisRot: [90, 0, 0] }, .75, 'entra'); f.em(22.55).treme(.5, .5);
    // a caixa
    luz(f, 30, { geral: { int: .42, cor: '#6f86a8' }, a: { int: 26, cor: '#ffb070', pos: [0, 2, Z - 6.4] }, b: { int: 60, cor: '#7f9cc8', pos: [-4, 6.2, Z - 1] }, c: { int: 30, cor: '#6f8cc0', pos: [6, 6.5, Z - 12] } });
    f.em(30).ambiente('oficina').laco('chuva', 10, { vol: .8 }).ruido('[chuva no zinco]', 3.4).plano({ de: [0, 1.7, Z - 4], ate: [0, 4.2, Z + 3.5], olha: [0, 1.5, Z - 5.5], fov: 60, dur: 8.4, curva: 'suave' }); f.em(39).escurece(1);
    diz(f, 'c3_fim', le);
  }
});

// ---------------------------------------------------------------- oficina
const oficina = c => { const g = new THREE.Group(); g.add(C.galpao(c), C.mural(c)); const p = portaQueimada(c.pecas); poe(g, p, 6.3, 4.4); return g; };
const FRIO = { geral: { int: .34, cor: '#7f9cc8' }, b: { int: 34, cor: '#86a6d8', pos: [2, 4.6, 0] } };
filme.registra('c4_voz', {
  ...base, titulo: 'Cena: O rolo 7', dur: 42, cenario: oficina,
  atores: { velho: elias('fim', { em: [-5.72, .5, 4.4], vira: 90, pose: 'deita', oculto: true, imovel: 35.2 }) },
  objetos: { travesseiro: ({ pecas: P }) => { const m = mancha(P, { w: .5, h: .42, cor: 'seco', semente: 21 }); m.rotation.x = -Math.PI / 2; m.position.set(-7.32, .6, 4.55); m.visible = false; return m; } },
  linha(f, le, { reduzido }) {
    nevoa(f, [[0, '#05070b', 4, 18], [30, '#080504', 1.6, 7], [37, '#05070b', 4, 14]]);
    luz(f, 0, { ...FRIO, a: { int: 5, cor: '#ffc890', pos: [5.3, 1.9, -2.2] } }); f.em(0).ambiente('oficina').musica(null).clareia(.3).plano({ de: [5.6, 1.7, -1.6], ate: [5.45, 1.55, -1.85], olha: [5, 1, -2.8], fov: 42, dur: 8, curva: 'linear', rola: 3 }).som('fita.aperta').laco('fita.chiado', 24, { vol: .45 });
    f.em(0).faz(gira('rolo', 2.4, 24));
    luz(f, 8, { ...FRIO, a: { int: 6, cor: '#cfe0ff', pos: [5.4, 2.4, -1.6] } }); f.em(8).plano({ de: [6.2, 1.5, -1.8], ate: [6, 1.5, -1.75], olha: [4.5, 1.6, -.6], fov: 44, dur: 8, curva: 'linear' }).faz((k, t, c) => { for (let i = 0; i < 8; i++) c.obj('folha' + i).rotation.x = Math.sin(Math.floor(t * 10) / 10 * 2.1 + i) * (i === 1 ? .28 : .06); }); f.em(8.2).som('papel');
   
    f.em(16).plano({ de: [6, 1.5, -1.75], ate: [6.1, 1.5, -1.75], olha: [6.2, 1.66, -.6], fov: 34, dur: 6, curva: 'linear' }); f.em(19.9).som('riso.plateia', { vol: 1 }); f.em(20.8).ruido('[risada de auditório]', 3.1);
    luz(f, 22, { ...FRIO, a: { int: 5, cor: '#ffc890', pos: [6.1, 1.7, -2.3] } }); f.em(0).faz((k, t, c) => { c.obj('maleta').userData.partes.tampa.rotation.x = -1.8; }); f.em(22).plano({ de: [6.4, 1.42, -2.35], ate: [6.4, 1.24, -2.62], olha: [6.4, .94, -2.8], fov: 40, dur: 8, curva: 'linear', rola: -6 });
    f.em(24).som('tec', { vol: 1.3 }).ruido('[tec]', .7).ambiente(null);
    // dois de maio
    luz(f, 30, { geral: { int: .14, cor: '#a08060' }, a: { int: 5.5, cor: '#ff9a48', pos: [-7.1, 1.5, 3.75] } }); f.em(30).mostra('velho').mostra('travesseiro').plano({ de: [-5.75, 1.5, 3.1], olha: [-6.95, .68, 4.4], fov: 40, rola: 5 });
    f.em(30).laco('radio.chiado', 5, { vol: .2 }); f.em(30.3).som('tosse').gesto('velho', 'tosse', 1.8); f.em(32.3).som('tosse', { vol: .8 }).gesto('velho', 'tosse', 1.5); f.em(0).faz((k, t, c) => { const u = Math.min(1, Math.max(0, (Math.floor(t * 5) / 5 - 30.4) / 3.4)), e = .25 + .75 * u; c.obj('velho.sangueQueixo').scale.setScalar(e); c.obj('velho.sanguePeito').scale.setScalar(.1 + .9 * u); c.obj('travesseiro').scale.setScalar(e); });
    f.em(33.6).plano({ de: [-7.05, 1.32, 4.12], olha: { de: 'velho', mais: [0, 0, 0] }, fov: 34, rola: -12 }); f.em(33.8).laco('respiracao', 1.3, { vol: .8 }); f.em(35.2).ruido('[a respiração para]', 1.7); rapida(f, reduzido, 30, 37);
    luz(f, 37, { ...FRIO, a: { int: 5, cor: '#ffb070', pos: [-6.6, 2.1, 3.6] } }); f.em(37).some('velho').some('travesseiro').plano({ de: [-5.2, 1.6, 3], ate: [-6.2, 1.6, 3.2], olha: [-7.6, .95, 4.1], olhaAte: [-8, 1.2, 3.2], fov: 50, dur: 5, curva: 'suave' }).musica('triste').ambiente('oficina');
    f.em(41.8).escurece(.15);
    diz(f, 'c4_voz', le);
  }
});

filme.registra('c4_fim', {
  ...base, titulo: 'Cena: O portão', dur: 24, aoFim: { acao: 'jogo.proximo', dados: { de: 'c4' } }, cenario: oficina,
  linha(f, le) {
    nevoa(f, [[0, '#05070b', 4, 20]]); luz(f, 0, { geral: { int: .2, cor: '#7f9cc8' }, b: { int: 9, cor: '#86a6d8', pos: [-1, 3.8, 2.6] } });
    f.em(0).ambiente('oficina').musica('investigacao').clareia(.2).plano({ de: [-1, 1.6, 2.6], ate: [-1, 1.6, 3.2], olha: [-1, 1.6, 5.4], fov: 52, dur: 8, curva: 'linear' });
    f.em(0).faz((k, t, c) => { for (let i = 0; i < 6; i++) c.obj('cartao' + i).material.emissiveIntensity = t >= .8 + i * .75 ? .85 : 0; c.obj('cartaoFalta').material.emissiveIntensity = t > 6 ? .35 : 0; }); for (let i = 0; i < 6; i++) f.em(.8 + i * .75).som('disjuntor', { vol: .6 }); f.em(5.9).musica(null);
    luz(f, 8, { ...FRIO, a: { int: 7, cor: '#a8c0e8', pos: [6.4, 3, 2.2] } }); f.em(8).plano({ de: [6, 1.7, 2.5], olha: [8, 1.4, 2.5], fov: 60, rola: 2 }); f.em(8.8).som('porta.metal').som('metal.range', { atraso: .5 }).ruido('[ferro, eco]', 2.6).anima('portao.folha', { maisPos: [1.6, 0, 0] }, 5, 'linear'); f.em(13.8).som('metal.bate').treme(.3, .4);
    const V = { geral: { int: .24, cor: '#7f9cc8' }, b: { int: 16, cor: '#86a6d8', pos: [2, 4.6, 0] } }, G = { int: 6, cor: '#d8f0ff', pos: [-6.7, 1.7, 1.2] };
    luz(f, 16, { ...V, c: G }); f.em(16).ambiente(null).plano({ de: [7, 1.7, 2.5], olha: [-4, 1.5, 0], fov: 46, rola: -4 }).laco('lampada.zumbido', 3.4, { vol: .6 }).pisca('c', 3.4, .85); f.em(0).faz((k, t, c) => { const q = t > 16 && t < 19.4 ? Math.sin(Math.floor(t * 14) * 2.4) * .012 : 0; c.obj('geladeira').rotation.z = q; });
    luz(f, 19.4, { geral: { int: .12, cor: '#7f9cc8' }, a: { int: 0, cor: '#dcecff', pos: [5.2, 1.5, 5.3] } }); f.em(19.4).plano({ de: [5.75, 1.15, 5.35], olha: [6.35, .95, 4.44], fov: 46 }).luz('a', { int: 5, pos: [5.6, 1.6, 5.3] }, .1).mais(.1).luz('a', { pos: [7.2, 1.2, 5.3] }, 1.7, 'linear'); f.em(0).faz((k, t, c) => { const q = t - 19.4; c.obj('sulcos').material.emissiveIntensity = q > 0 && q < 2 ? Math.sin(q / 2 * Math.PI) * .35 : 0; });
    luz(f, 21.4, V); f.em(21.4).plano({ de: [7, 1.7, 2.5], olha: [-4, 1.5, 0], fov: 46, rola: -4 }); for (const [i, t] of [21.5, 21.8, 22.05, 22.3, 22.52].entries()) f.em(t).som('passo.madeira', { vol: .7 - i * .06 }); f.em(21.5).ruido('[passos curtos, em outro lugar do prédio; param]', 2.4); f.em(23.9).escurece(.1);
    diz(f, 'c4_fim', le);
  }
});

// ---------------------------------------------------------------- c5_fim
filme.registra('c5_fim', {
  ...base, titulo: 'Cena: O fone', dur: 28, aoFim: { acao: 'jogo.proximo', dados: { de: 'c5' } }, cenario: C.estudio,
  arruma(c) { const P = c.pecas, folha = c.obj('porta').userData.partes.folha, m = mancha(P, { w: .045, h: .5, cor: 'fresco', forma: 'fio', semente: 3 }); m.name = 'fioPorta'; m.position.set(.8, .97, .075); folha.add(m); const n = mancha(P, { w: .13, h: .07, cor: 'fresco', semente: 15 }); n.position.set(.79, 1, .074); n.name = 'manchaPorta'; folha.add(n); },
  linha(f, le) {
    nevoa(f, [[0, '#080404', 3, 12], [18, '#040303', 3, 14]]); const V = { geral: { int: .22, cor: '#a07a70' }, a: { int: 4.5, cor: '#ff3a20', pos: [-3.8, 2.3, 1.4] }, b: { int: 3.5, cor: '#d8c8a8', pos: [-2.6, 1.9, .5] } };
    luz(f, 0, V); f.em(0).ambiente('escritorio').clareia(.1).plano({ de: [-3, 1.3, .9], ate: [-3, 1.22, .72], olha: [-3, .9, 0], fov: 44, dur: 8, curva: 'linear', rola: -4 }); f.em(0).anima('telefone.gancho', { maisPos: [.06, .24, .05], maisRot: [0, 0, 14] }, 0).laco('telefone.ocupado', 1.9, { vol: .35 }); f.em(1.9).anima('telefone.gancho', { pos: [0, 0, 0], rot: [0, 0, 0] }, .5, 'entra'); f.em(2.36).som('telefone.gancho', { vol: 1.2 }).ruido('[clique]', 1.4).ambiente(null);
    luz(f, 8, { geral: V.geral, a: { int: 5, cor: '#ff3a20', pos: [-3.3, 2.2, 1.9] }, b: { int: 2.2, cor: '#d8c8a8', pos: [-4.6, 1.4, 2.4] } }); f.em(8).plano({ de: [-3.8, 1.6, 1.8], olha: [-4, 1.25, 3.5], fov: 50, dur: 4 });
    f.em(0).faz((k, t, c) => { const u = Math.min(1, Math.max(0, (Math.floor(t * 6) / 6 - 11.6) / 5)); c.obj('porta.fioPorta').scale.set(1, .02 + u, 1); c.obj('porta.fioPorta').visible = t > 11.6; c.obj('porta.manchaPorta').visible = t > 11.2; });
    f.em(9.6).som('porta.destranca', { vol: 1.2 }).som('metal.range', { vol: .4, atraso: .2 }).ruido('[ferrolho]', 1.6); f.em(12).plano({ de: [-4.12, 1.3, 2.65], ate: [-4.2, .82, 2.72], olha: [-4.36, 1.06, 3.4], olhaAte: [-4.36, .66, 3.4], fov: 40, dur: 4.6, curva: 'linear' });
    for (const t of [16.5, 17.5]) f.em(t).som('agua.pinga', { vol: .9, tom: -7 }); f.em(16.5).ruido('[pingo]', 1.3).musica('tensao');
    luz(f, 18, { geral: { int: .16, cor: '#8a9a80' }, a: { int: 1.3, cor: '#ff3a20', pos: [-3.3, 2.2, 1.9] }, b: { int: 8, cor: '#7f9a60', pos: [-5.6, 2.4, 7.5] }, c: { int: 9, cor: '#a8b8a0', pos: [-2.9, 2.3, 12.3] } }); f.em(18).plano({ de: [-4, 1.6, 2.6], olha: [-3.95, 1.4, 11], fov: 46, fovAte: 30, dur: 10, curva: 'linear' }).anima('porta.folha', { maisRot: [0, -98, 0] }, 0).laco('lampada.zumbido', 10, { vol: 1, tom: -12 }).ruido('[zumbido grave]', 2.6);
    f.em(23.4).som('cadeira.range', { vol: 1 }).anima('cadeira', { maisRot: [0, 34, 0] }, 1.2, 'linear').musica(null).ruido('[uma cadeira range atrás do vidro]', 3); f.em(27.8).escurece(.05);
    diz(f, 'c5_fim', le);
  }
});
