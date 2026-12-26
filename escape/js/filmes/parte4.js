import * as THREE from 'three';
import { filme } from '../filme.js';
import * as C from './_cenarios.js';
import { mancha, reduz } from './_sangue.js';
import { diz, luz, nevoa, celeste } from './_roteiro.js';
import { base, PE, SALA, liga, rola, estica, ponto } from './parte3.js';
const fim = { acao: 'jogo.proximo', dados: { de: 'c6' } };
const CZ = 200, RZ = 400, MX = 300; // onde ficam a cidade, a rua e o mostrador
const mundo = (op, ...mais) => c => { const g = new THREE.Group(); g.add(C.transmissor(c, 0, 0, op), C.rua(c, 0, RZ), C.mostrador(c, MX), ...mais.map(m => m(c))); const d = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.8), new THREE.MeshBasicMaterial({ color: '#d99a5c', fog: false })); d.name = 'aurora'; d.rotation.y = Math.PI; d.position.set(-4.6, 1.3, 6.4); d.visible = false; g.add(d); return g; };
const cidade = c => C.cidade(c, 0, CZ);
const ceu = (f, extra = []) => nevoa(f, [[0, '#050503', 4, 15], ...extra].sort((a, b) => a[0] - b[0]));
const AMANHA = { geral: { int: .75, cor: '#c8a890' }, foco: { int: 0 }, a: { int: 60, cor: '#ffb870', pos: [5, 5, RZ + 12] }, b: { int: 9, cor: '#8a9ab8', pos: [-2, 3, RZ + 3] } };
const PORTA = { geral: { int: .5, cor: '#a89a78' }, a: { int: 7, cor: '#ffb070', pos: [-4.6, 1.8, 5] }, b: { int: 5, cor: '#c98a50', pos: [-3.6, 2, 1.8] } };
/** a trava solta e a porta da rua abre para o amanhecer */
const abre = (f, t) => { f.em(t).som('porta.destranca', { vol: 1.1 }).ruido('[trava]', 1.3).anima('trava', { maisRot: [0, 0, -12] }, .1).mais(.8).som('porta.metal', { vol: .8 }).anima('portaRua.folha', { maisRot: [0, 96, 0] }, 3, 'linear'); f.em(t).faz((k, s, c) => { c.obj('aurora').visible = s >= t; }); };
/** o mostrador parado em 1180 */
const dial = (f, t0, t1, brilho = () => 1) => { f.em(0).anima('ponteiro', { pos: [C.mostrador.x(1180), .213, .006] }, 0).faz((k, t, c) => { c.obj('mostrador').getObjectByName('visor').material.emissiveIntensity = t >= t0 ? brilho(t) : 0; }); luz(f, t0, { geral: .12, a: { int: .7, cor: '#ff9a3c', pos: [MX + .15, .5, .5] } }); f.em(t0).plano({ de: [MX, .19, .46], ate: [MX, .18, .39], olha: [MX, .135, 0], fov: 42, dur: t1 - t0, curva: 'linear' }); };
const sirene = (f, t) => f.em(t).som('sirene.longe', { vol: .6 }).ruido('[sirene, longe]', 3);
const antena = (f, t, d) => { luz(f, t, AMANHA); f.em(t).plano({ de: [.4, 1.6, RZ + .7], ate: [.4, 1.6, RZ + 1.2], olha: [-3.2, 6.2, RZ + 20], fov: 58, dur: d, curva: 'linear' }).ambiente('jardim'); };
const curativo = f => f.em(0).faz((k, t, c) => { c.obj('celDedo').visible = false; c.obj('celCurativo').visible = true; });

// ---------------------------------------------------------------- final_ar
filme.registra('final_ar', {
  ...base, titulo: 'Cena: No ar', dur: 72, aoFim: fim, cenario: mundo({}, cidade),
  atores: { cel: celeste({ em: PE, vira: -90, pose: 'naMesa' }), sem: celeste({ em: PE, vira: -90, oculto: true, semCasaco: true, prefixo: 'sem' }) },
  objetos: {
    casaco: ({ pecas: P }) => { const o = new P.Obra('casaco', { ao: false }); o.cx('tecido', '#5c4a44', .42, .09, .36, 0, 0, 0, { ch: .03 }); o.cx('tecido', '#6a5850', .36, .05, .3, .01, .09, 0, { ch: .02 }); const g = o.fim(), m = mancha(P, { w: .2, h: .2, cor: 'fresco', semente: 12 }); m.rotation.x = -Math.PI / 2; m.position.set(-.06, .145, .03); g.add(m); g.position.set(4.86, .47, 0); g.visible = false; return g; },
    palma: ({ pecas: P }) => { const m = mancha(P, { w: .2, h: .26, cor: 'fresco', forma: 'mao', semente: 6 }); m.rotation.y = -Math.PI / 2; m.position.set(2.985, 1.22, -.17); m.visible = false; return m; }
  },
  linha(f, le) {
    ceu(f, [[10, '#030509', 14, 46], [24, '#050503', 4, 15], [50, '#4a4148', 16, 70], [64, '#050403', 2, 8]]); liga(f, 1.2); curativo(f); f.em(0).faz(rola('gravador', 0, 72, 2));
    luz(f, 0, { geral: { int: .14, cor: '#8f9266' }, a: { int: 3, cor: '#d8cf70', pos: [-3, 2.2, .6] } }); f.em(1.2).luz('b', { int: 7, cor: '#ff5a28', pos: [-4.3, 2, -1] }, .1);
    f.em(0).clareia(.1).ambiente(null).plano({ de: [0, 1.4, 1], ate: [-1.6, 1.45, .5], olha: [-5.6, 1.5, -1], fov: 46, dur: 10, curva: 'linear' }).som('botao').laco('radio.chiado', 5, { vol: .5 }); f.em(1.2).som('valvulas', { vol: 1 }); f.em(5).som('radio.sintoniza', { vol: .5 }); f.em(8.4).musica('final');
    luz(f, 10, { geral: { int: .3, cor: '#6f86b8' } }); f.em(10).plano({ de: [0, 4, CZ + 14], ate: [0, 4.3, CZ + 12.5], olha: [0, 2.4, CZ - 8], fov: 56, dur: 14, curva: 'linear' }).faz((k, t, c) => c.obj('janelas').userData.acende(k), 13, 'linear'); for (const t of [11, 13.4, 16, 18.6]) f.em(t).som('radio.sintoniza', { vol: .22 });
    // ela ouve
    const L = SALA(); luz(f, 24, L); f.em(24).plano({ de: [1.8, 1.6, 0], ate: [2, 1.58, 0], olha: [4.4, 1.36, 0], fov: 36, dur: 5.6, curva: 'linear' });
    f.em(28.6).gesto('cel', 'ombros', 1.4).som('papel', { vol: .5 }); f.em(29.8).escurece(0).some('cel').mostra('sem').mostra('casaco'); f.em(30.1).clareia(0).plano({ de: [2.05, 1.6, .5], olha: [4.75, .75, 0], fov: 34, rola: 3 });
    f.em(32).plano({ de: [1.75, 1.55, .35], olha: [3.3, 1.45, -.05], fov: 40 }); f.em(31.9).salta('sem', [3.46, 0], { vira: -90 });
    f.em(32.4).pose('sem', 'palma', { dur: .7 }); f.em(33.1).som('vidro.toca', { vol: .5 }); f.em(33.3).mostra('palma'); f.em(33.4).gesto('sem', 'segredo', 2.5); f.em(35.8).pose('sem', 'cabisbaixo', { dur: .7 });
    luz(f, 38, PORTA); f.em(38).plano({ de: [-3.6, 1.6, 2.6], olha: [-4.6, 1.2, 4.5], fov: 52, dur: 6 }); f.em(37.9).salta('sem', PE, { vira: -90 }); abre(f, 38.8);
   
   
    luz(f, 44, SALA(.8)); f.em(44).plano({ de: [1.4, 1.6, .4], olha: [4.4, 1.35, 0], fov: 32 });
    antena(f, 50, 14); sirene(f, 51);
    dial(f, 64, 72); f.em(64).ambiente(null).som('radio.sintoniza', { vol: .3 }); f.em(71.85).escurece(.1);
    diz(f, 'final_ar', le);
  }
});

// ---------------------------------------------------------------- final_silencio
filme.registra('final_silencio', {
  ...base, titulo: 'Cena: Fora do ar', dur: 68, aoFim: fim, cenario: mundo({ contador: '000' }),
  arruma(c) { const P = c.pecas, m = mancha(P, { w: .05, h: .12, cor: 'fresco', semente: 19 }); m.name = 'corte'; m.rotation.x = -Math.PI / 2; m.position.set(.004, .017, .07); c.obj('tesoura').add(m); },
  atores: {
    cel: celeste({ em: PE, vira: -90, pose: 'parado' }),
    jog: { oculto: true, em: [.5, RZ + 2.5], vira: 8, op: { altura: 1.72, cabelo: { estilo: 'curto', cor: 'castanho' }, roupa: { estilo: 'camisa', cor: '#4b5a63' } }, modelo: ({ pecas: P }) => { const g = P.pessoa({ altura: 1.72, cabelo: { estilo: 'curto', cor: 'castanho' }, roupa: { estilo: 'camisa', cor: '#4b5a63' }, semente: 11 }), o = new P.Obra('coberta', { ao: false }); o.cx('tecido', '#c9bf9f', .6, .62, .4, 0, -.1, -.02, { topo: [.82, .8], ch: .05 }); g.userData.partes.tronco.add(o.fim()); const m = mancha(P, { w: .16, h: .2, cor: 'fresco', forma: 'mao', semente: 9 }); m.name = 'marcaPano'; m.rotation.y = Math.PI; m.rotation.x = .12; m.position.set(-.13, .34, -.212); g.userData.partes.tronco.add(m); return g; } }
  },
  objetos: {
    rolinho: ({ pecas: P }) => { const o = new P.Obra('rolinho', { ao: false }); o.cil('metal', '#b8b3a0', .085, .012, 0, 0, 0, { seg: 12 }); o.cil('fosco', '#3a2016', .06, .016, 0, .004, 0, { seg: 12 }); const g = o.fim(); g.position.set(2.8, 1.035, .8); return g; },
    pontas: ({ pecas: P }) => { const g = new THREE.Group(), r = P.aleat(5), m = new THREE.MeshLambertMaterial({ color: '#4a2817', side: THREE.DoubleSide }), v = new THREE.MeshLambertMaterial({ color: reduz(P) ? '#24110d' : '#7d0c10', side: THREE.DoubleSide }); for (let i = 0; i < 26; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(.014, .1 + r() * .12), i % 3 ? m : v); o.rotation.set(-Math.PI / 2, 0, r() * 6.3); o.position.set(3.62 + r() * .24, .784 + i * .0008, -.02 + r() * .34); g.add(o); } return g; },
    pocaFita: ({ pecas: P }) => { const m = mancha(P, { w: .3, h: .3, cor: 'fresco', semente: 17 }); m.rotation.x = -Math.PI / 2; m.position.set(3.76, .783, .15); return m; },
    fitaMao: () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 4), new THREE.MeshLambertMaterial({ color: '#5a3220' })); m.visible = false; return m; },
    cobertas: ({ pecas: P }) => { const o = new P.Obra('cobertas', { ao: false }); for (let i = 0; i < 3; i++) o.cx('tecido', ['#c9bf9f', '#8a6a5a', '#b5ab8c'][i], .4, .062, .3, 0, i * .064, 0, { ch: .016 }); const g = o.fim(); g.visible = false; return g; }
  },
  linha(f, le, { reduzido }) {
    ceu(f, [[40, '#4a4148', 16, 70], [54, '#050403', 2, 8]]); curativo(f); f.em(0).faz((k, t, c) => { c.obj('valvulas').material.emissiveIntensity = 0; });
    const L = SALA(); L.b = { int: .8, cor: '#8a7a50', pos: [-4.2, 1.7, -1] }; luz(f, 0, { ...L, c: { int: 1.4, cor: '#e0d890', pos: [2.4, 1.7, 1.2] } });
    f.em(0).clareia(.1).ambiente('escritorio').plano({ de: [2, 1.3, .4], ate: [2.12, 1.28, .46], olha: [3, 1, .8], fov: 44, dur: 6, curva: 'linear' }).laco('chuva', 27, { vol: .25 }); f.em(2).som('gaveta.abre').anima('gaveta', { maisPos: [.42, 0, 0] }, 1.6, 'linear').anima('rolinho', { maisPos: [.42, 0, 0] }, 1.6, 'linear');
    f.em(6).plano({ de: [1.9, 1.55, .3], olha: [4.4, 1.35, .1], fov: 34 }).pose('cel', 'alcanca', { b: -50, a: -16, z: 0, dur: .8 }); f.em(6.6).some('rolinho'); f.em(10.4).pose('cel', 'costura', { dur: .6 }); f.em(0).some('pontas').some('pocaFita');
    // a tesoura
    f.em(12).ambiente(null).plano({ de: [2.2, 1.4, -.4], olha: [4, .93, -.02], fov: 26, dur: 5, rola: -3 }); f.em(17).plano({ de: [2.6, 1.45, .35], olha: [3.86, .86, .08], fov: 28, rola: 5 }); f.em(21).plano({ de: [2, 1.55, 0], olha: { de: 'cel', mais: [0, -.12, 0] }, fov: 26 }); f.em(24).plano({ de: [2.6, 1.45, .35], olha: [3.84, .85, .1], fov: 24, rola: 5 });
    f.em(12).ruido('[tesoura, repetida]', 4); for (let t = 12.8; t < 27.6; t += t < 20 ? 1.1 : .8) f.em(t).som('tesoura', { vol: .9 }); f.em(17).mostra('pontas').mostra('pocaFita');
    f.em(0).faz((k, t, c) => {
      const g = c.obj('pontas'), u = Math.min(1, Math.max(0, (t - 12.8) / 14)); g.children.forEach((o, i) => { o.visible = t < 40 && i / 26 < u; }); c.obj('pocaFita').scale.setScalar(.12 + .88 * Math.floor(u * 12) / 12);
      const s = c.obj('tesoura'), on = t >= 12 && t < 28; if (on) { const p = ponto(c, 'cel.maoD', 0, -.15, .03), q = Math.floor(t * 5) % 4 < 2; s.position.copy(p); s.rotation.set(.25, -1.35, 0); const w = s.userData.partes; w.laminaA.rotation.y = q ? .3 : .02; w.laminaB.rotation.y = q ? -.3 : -.02; } else { s.position.set(3.72, .78, .2); s.rotation.set(0, Math.PI / 2, 0); }
      const m = c.obj('fitaMao'); m.visible = on; if (on) estica(m, ponto(c, 'cel.maoE', 0, -.13, .02), ponto(c, 'cel.maoD', 0, -.16, .1 + .04 * Math.sin(Math.floor(t * 5)))); c.obj('celDedo').visible = on; c.obj('celCurativo').visible = !on; c.obj('corte').visible = t > 20;
    });
    // do lado de fora
    luz(f, 28, PORTA); f.em(27.9).salta('cel', [-4.6, 5.15], { vira: 180 }).pose('cel', 'carrega', { dur: 0 }).mostra('cobertas'); f.em(28).plano({ de: [-3.6, 1.6, 2.6], olha: [-4.6, 1.25, 4.5], fov: 50 }); abre(f, 28.6); f.em(28).ambiente('jardim'); f.em(32.4).plano({ de: [-4.35, 1.55, 3.1], olha: { de: 'cel', mais: [0, -.18, 0] }, fov: 40 });
    f.em(0).faz((k, t, c) => { if (t < 27.9 || t >= 40) { c.obj('cobertas').visible = false; return; } c.obj('cobertas').visible = true; const a = ponto(c, 'cel.maoE', 0, -.1, .02), b = ponto(c, 'cel.maoD', 0, -.1, .02); c.obj('cobertas').position.copy(a.add(b).multiplyScalar(.5)); });
    // o pano claro
    luz(f, 40, { ...AMANHA, c: { int: 5, cor: '#ffc890', pos: [-.8, 2.2, RZ + .9] } }); f.em(39.95).mostra('jog').salta('cel', [.28, RZ + 1.98], { vira: 12 }).pose('cel', 'alcanca', { b: -78, a: -14, z: 0, tronco: 4, dur: 0 });
    f.em(40).plano({ de: [-1.5, 1.75, RZ + .5], ate: [-1.35, 1.7, RZ + .7], olha: [.42, 1.35, RZ + 2.3], fov: 40, dur: 6, curva: 'linear' }); f.em(0).some('marcaPano'); f.em(42).mostra('marcaPano').som('papel', { vol: .3 }); f.em(42.6).pose('cel', 'pensa', { dur: .5 });
    f.em(46).plano({ de: [-.35, 1.85, RZ + 1.35], olha: [.6, 1.36, RZ + 2.3], fov: 32, rola: 4 }).pose('cel', 'alcanca', { b: -78, a: -14, z: 0, tronco: 4, dur: .5 }); f.em(46.8).gesto('cel', 'vira', 3, { x: 14, y: -6 });
    f.em(49).plano({ de: [.4, 1.6, RZ + 1], olha: [-3.2, 6.2, RZ + 20], fov: 58 });
    dial(f, 54, 68, t => t < 57 ? .8 : .45); f.em(54).ambiente(null).laco('radio.chiado', 3, { vol: .5 }); f.em(67.85).escurece(.1);
    diz(f, 'final_silencio', le);
  }
});

// ---------------------------------------------------------------- final_voz
const BT = [3.72, .845, -.09];
filme.registra('final_voz', {
  ...base, titulo: 'Cena: Com a própria voz', dur: 75, aoFim: fim, cenario: mundo({}, cidade),
  atores: { cel: celeste({ em: PE, vira: -90, pose: 'naMesa' }) },
  objetos: { fioDedo: ({ pecas: P }) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.0032, .0032, 1, 5), new THREE.MeshLambertMaterial({ color: reduz(P) ? '#24110d' : '#9c0d12' })); m.visible = false; return m; }, marcaBotao: ({ pecas: P }) => { const m = mancha(P, { w: .05, h: .05, cor: 'fresco', semente: 14 }); m.rotation.x = -Math.PI / 2; m.position.set(BT[0], BT[1] + .006, BT[2]); return m; } },
  linha(f, le) {
    ceu(f, [[34, '#030509', 14, 46], [50, '#050503', 4, 15], [60, '#4a4148', 16, 70], [69, '#050403', 2, 8]]); liga(f); curativo(f);
    f.em(0).faz((k, t, c) => { const p = c.obj('caixinha').userData.partes; c.pecas.acende(p.luz, t >= 1 ? 1 : 0); });
    const L = SALA(), M = { ...L, c: { int: .45, cor: '#ff3a20', pos: [3.55, 1.05, -.16] } }; luz(f, 0, L); luz(f, 1, M);
    f.em(0).clareia(.1).ambiente(null).plano({ de: [1.8, 1.6, 0], olha: [4.4, 1.3, 0], fov: 38, dur: 10 }); f.em(1).som('interruptor'); f.em(2.4).gesto('cel', 'vira', 5.4, { x: 24, y: -10 }); f.em(3.4).pose('cel', 'alcanca', { b: -40, a: -30, z: 4, dur: .8 });
    // o fio
    f.em(10).plano({ de: [2.3, 1.5, 0], olha: [3.86, .95, -.1], fov: 24, dur: 8, rola: -4 }); f.em(12.2).pose('cel', 'alcanca', { b: -44, a: -62, z: 6, tronco: 8, dur: 3.4 });
    f.em(0).faz((k, t, c) => { const m = c.obj('fioDedo'), on = t >= 12.2 && t < 15.1; m.visible = on; if (on) estica(m, new THREE.Vector3(...BT), ponto(c, 'cel.maoD', 0, -.185, -.018)); c.obj('marcaBotao').visible = t >= 12.2; }); f.em(15.1).som('agua.pinga', { vol: .6, tom: -5 });
    f.em(18).pose('cel', 'naMesa', { dur: .5 }).plano({ de: [2.3, 1.5, .2], ate: [2.5, 1.48, .16], olha: { de: 'cel', mais: [0, -.04, 0] }, fov: 27, dur: 16, curva: 'linear' }).musica('final');
    luz(f, 34, { geral: { int: .3, cor: '#6f86b8' } }); f.em(34).plano({ de: [0, 4, CZ + 14], ate: [0, 4.4, CZ + 11.5], olha: [0, 2.4, CZ - 8], fov: 56, dur: 16, curva: 'linear' }).faz((k, t, c) => c.obj('janelas').userData.acende(k), 15, 'linear');
   
    luz(f, 50, M); f.em(50).plano({ de: [1.8, 1.6, 0], ate: [1.95, 1.6, 0], olha: [4.4, 1.36, 0], fov: 30, dur: 5.6, curva: 'linear' }); f.em(54.4).pose('cel', 'alcanca', { b: -40, a: -30, z: 4, dur: .6 }); f.em(55.1).som('botao');
    luz(f, 55.8, PORTA); f.em(55.8).plano({ de: [-3.6, 1.6, 2.6], olha: [-4.6, 1.2, 4.5], fov: 50 }); abre(f, 56);
    antena(f, 60, 9); for (let i = 0; i < 6; i++) f.em(60.6 + i * 1.4).som('relogio.badala', { vol: .6 }); f.em(60.4).ruido('[o relógio do hall bate; é a hora certa]', 3.4);
    dial(f, 69, 75); f.em(69).ambiente(null); f.em(74.85).escurece(.1);
    diz(f, 'final_voz', le);
  }
});
