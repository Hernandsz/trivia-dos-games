// Demonstração neutra de 30 s: serve de exemplo da linguagem e de teste. Não faz parte do jogo.
import { filme } from '../filme.js';
filme.registra('demo', {
  fundo: '#141a26', neblina: ['#141a26', 7, 20],
  cenario({ THREE }) {
    const g = new THREE.Group(), mat = (c, r = .9) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const cx = (w, h, p, m, x, y, z, pai = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
    const madeira = mat('#7a5233'), clara = mat('#a47848'), parede = mat('#5d6b72');
    cx(8, .1, 7, mat('#4c3a2c'), 0, -.05, 0); cx(8, 3, .1, parede, 0, 1.5, -3); cx(.1, 3, 7, parede, -4, 1.5, 0);
    for (const x of [-2.6, 0]) { cx(1.3, 1.2, .06, mat('#d8c9a4'), x, 1.75, -2.93); cx(1.14, 1.04, .07, mat(x ? '#33586e' : '#8a4b3a'), x, 1.75, -2.925); }
    const mesa = new THREE.Group(); mesa.name = 'mesa'; mesa.position.set(0, 0, -.6); g.add(mesa);
    cx(1.7, .07, .9, clara, 0, .75, 0, mesa); for (const x of [-.75, .75]) for (const z of [-.36, .36]) cx(.07, .72, .07, madeira, x, .36, z, mesa);
    const caixa = new THREE.Group(); caixa.name = 'caixa'; caixa.position.set(.35, .785, 0); mesa.add(caixa);
    const verde = mat('#2f7d6b', .5); cx(.36, .16, .26, verde, 0, .08, 0, caixa);
    const tampa = new THREE.Group(); tampa.name = 'tampa'; tampa.position.set(0, .16, -.13); caixa.add(tampa); cx(.38, .035, .28, verde, 0, .017, .13, tampa); cx(.05, .05, .02, mat('#d9b04c', .3), 0, .005, .28, tampa);
    const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 1), new THREE.MeshStandardMaterial({ color: '#ffd77a', emissive: '#ff9d2e', emissiveIntensity: .8, flatShading: true })); bola.name = 'bola'; bola.position.set(0, .09, 0); caixa.add(bola);
    const cadeira = new THREE.Group(); cadeira.position.set(-1.25, 0, -.6); g.add(cadeira); cx(.45, .05, .45, madeira, 0, .43, 0, cadeira); cx(.05, .5, .45, madeira, -.2, .7, 0, cadeira);
    for (const x of [-.19, .19]) for (const z of [-.19, .19]) cx(.05, .42, .05, madeira, x, .21, z, cadeira);
    return g;
  },
  atores: {
    bento: { nome: 'Bento', cor: '#9fd0ff', pessoa: { roupa: '#2f5d8a', cabelo: '#3a2a1c' }, em: [-1.2, -.6], vira: 90, pose: 'senta', op: { alt: .45 } },
    lia: { nome: 'Lia', cor: '#ffc58a', pessoa: { roupa: '#b4553d', cabelo: '#17120f', altura: 1.64 }, em: [3.4, 2.4], vira: -90 }
  },
  luzes: {
    ceu: { tipo: 'geral', cor: '#8fa8d8', chao: '#2a2018', int: .7 },
    lampada: { tipo: 'foco', cor: '#ffc27a', int: 42, pos: [.6, 3.6, 1], alvo: [0, .6, -.6], angulo: 58, borda: .7, sombra: true },
    caixa: { cor: '#ffb347', int: 0, pos: [.35, 1.12, -.6], alcance: 4 }
  },
  linha(f) {
    f.em(0).musica('demo').clareia(1.5);
    f.plano({ de: [3.4, 2.6, 5], ate: [1.6, 1.9, 4.2], olha: [0, 1, -.6], fov: 42 });
    f.em(.6).texto('Demonstração', { sub: 'Teste do sistema de cenas', dur: 3 });
    f.em(1).anda('lia', { por: [[2.2, 1.4]], ate: [1.45, -.35], vira: 'bento' });
    f.em(2.5).olha('bento', 'lia'); f.em(3).gesto('bento', 'acena', 1.8);
    f.em(4.5).plano({ de: [-.5, 1.45, 1.6], olha: 'lia', fov: 38, mao: .8 }); f.olha('lia', 'bento');
    f.em(5).fala('lia', 'Cheguei. O que tem na caixa?').fala('bento', 'Ainda não abri. Estava esperando você.');
    const t = f.agora;
    f.em(8.3).ombro('lia', 'bento', { lado: -1 });
    f.em(t).foca('caixa', { ang: 30, aproxima: .35, gira: -25 }); f.gesto('lia', 'pega', 2.4).olha('lia', 'caixa').olha('bento', 'caixa');
    f.mais(.9).som('gaveta').anima('caixa.tampa', { maisRot: [-105, 0, 0] }, 1.2, 'passa').luz('caixa', 5, 1);
    f.mais(.8).anima('caixa.bola', { maisPos: [0, .32, 0] }, 1.6).faz((k, s, c) => { c.obj('caixa.bola').rotation.y = s * 1.4 * k; });
    f.em(16).plano({ de: [-.2, 1.5, 2.4], ate: [-.1, 1.35, 1.5], olha: { de: 'mesa', mais: [0, .75, 0] }, fov: 50, passagem: 1 });
    f.pose('bento', 'parado', { dur: .9 }).anda('bento', { ate: [-1.2, .1], dur: .9, desliza: true, vira: 'caixa' }).gesto('lia', 'assusta', 1.5);
    f.em(16.3).fala('bento', 'Olha só. Ela flutua!').treme(.5, .8);
    f.em(18.5).luz('lampada', { int: 16, cor: '#7fa0ff' }, 1.5).pisca('lampada', 1.5, .7);
    f.em(20).foca('lia', { ang: -30, aproxima: .15 }); f.legenda('lia', 'Que bonito…', { dur: 2.4 }).gesto('lia', 'concorda', 2);
    f.em(22.5).plano({ de: [.5, 1.7, 2.6], por: [[2.4, 2, 2.8]], ate: [3.2, 2.7, 4.6], olha: [.1, 1, -.6], fov: 45 });
    f.gesto('bento', 'aponta', 2).olha('bento', 'caixa.bola'); f.em(24).texto('Fim do teste', { estilo: 'lugar', sub: 'Tudo em ordem', dur: 4 });
    f.em(28).escurece(2).musica(null);
  }
});
