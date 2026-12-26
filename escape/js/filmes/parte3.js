import * as THREE from 'three';
import { filme } from '../filme.js';
import * as C from './_cenarios.js';
import { queimado, mancha, fogo, portaQueimada, poe, reduz } from './_sangue.js';
import { diz, luz, nevoa, rapida, LUZES, NEVOA, celeste, elias } from './_roteiro.js';
export const base = { luzes: LUZES, neblina: NEVOA, fundo: NEVOA[0], passo: 10, varia: true, exposicao: 1.9 };
export const PE = [4.5, 0];
/** luz da sala dela: amarelo ácido contra o preto; k apaga por igual */
export const SALA = (k = 1) => ({ geral: { int: .22 * k, cor: '#8f9266' }, foco: { int: 26 * k, cor: '#e6dc86', pos: [3.6, 3.05, .3], alvo: [4.5, 1, 0] }, a: { int: 2.2 * k, cor: '#d8cf70', pos: [2.4, 1.5, .5] }, b: { int: 3, cor: '#c0672c', pos: [-4.2, 1.7, -1] } });
export const liga = (f, t0 = 0) => f.em(0).faz((k, t, c) => { const on = t >= t0; c.obj('valvulas').material.emissiveIntensity = on ? 1.1 + Math.sin(Math.floor(t * 8) * 1.7) * .12 : 0; const n = c.obj('noar').userData.partes; n.acesa.visible = on; });
export const rola = (nome, a, b, vel = 2.2) => (k, t, c) => { const u = Math.min(Math.max(t, a), b) - a; for (const i of [0, 1]) c.obj(nome).userData.partes['rolo' + i].rotation.y = -u * vel; };
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
/** estica um fio (cilindro de altura 1) entre dois pontos do mundo */
export function estica(o, a, b) { o.position.copy(a).add(b).multiplyScalar(.5); V2.copy(b).sub(a); o.scale.set(1, Math.max(.001, V2.length()), 1); o.quaternion.setFromUnitVectors(V1.set(0, 1, 0), V2.normalize()); }
/** ponto do mundo preso a uma parte de um ator */
export const ponto = (c, ref, x, y, z) => { const o = c.obj(ref); o.updateWorldMatrix(true, false); return o.localToWorld(new THREE.Vector3(x, y, z)); };

// ---------------------------------------------------------------- c6_vidro
filme.registra('c6_vidro', {
  ...base, titulo: 'Cena: Atrás do vidro', dur: 70, cenario: C.transmissor,
  atores: { cel: celeste({ em: PE, vira: -90, pose: 'parado' }) },
  linha(f, le) {
    nevoa(f, [[0, '#050503', 4, 15]]); liga(f);
    const L = SALA(), esc = { geral: { int: .07, cor: '#8f9266' }, a: { int: 2.2, cor: '#c0b860', pos: [3.4, 1.5, -.7] }, b: L.b };
    luz(f, 0, esc); f.em(0).ambiente('escritorio').laco('lampada.zumbido', 70, { vol: .35 }).clareia(.2).plano({ de: [.5, 1.6, 2], olha: [3.8, 1.04, -.5], fov: 28, dur: 8 });
    f.em(1).som('telefone.toca').ruido('[telefone]', 2.2); f.em(0).salta('cel', [4.3, -.35], { vira: -90 }); f.em(7.95).salta('cel', PE, { vira: -90 }); f.em(3.4).pose('cel', 'alcanca', { b: -56, a: -16, z: 0, dur: 1 }); f.em(4.8).som('telefone.gancho').anima('telefone.gancho', { maisPos: [0, .17, .08], maisRot: [0, 0, 12] }, .5, 'linear'); f.em(6).anima('telefone.gancho', { pos: [0, 0, 0], rot: [0, 0, 0] }, .5, 'linear'); f.em(6.5).som('telefone.gancho', { vol: .6 }).pose('cel', 'costura', { dur: .6 });
    luz(f, 8, L); f.em(8).som('interruptor').plano({ de: [.8, 1.6, 0], ate: [1.8, 1.6, 0], olha: [4.6, 1.38, 0], fov: 38, dur: 10, curva: 'linear' }).gesto('cel', 'vira', 2.4, { x: 14, y: 34 }); f.em(8.3).anima('termica', { maisRot: [0, 40, 0] }, .5, 'linear').mais(.9).anima('termica', { maisRot: [0, 6, 0] }, .3, 'linear'); f.em(10.5).pose('cel', 'naMesa', { dur: .5 }); f.em(9.6).musica('triste');
   
   
    f.em(18).plano({ de: [1.9, 1.5, .3], ate: [2.15, 1.5, .3], olha: { de: 'cel', mais: [0, -.05, 0] }, fov: 27, dur: 12, curva: 'linear' });
    f.em(0).faz((k, t, c) => { const u = Math.min(1, Math.max(0, (Math.floor(t * 4) / 4 - 18) / 11)); c.obj('celFio').scale.set(1, .02 + u, 1); c.obj('celFio').visible = t > 18; c.obj('celManga').scale.setScalar(.15 + .85 * u); const nu = t >= 32.6 && t < 37.4; c.obj('celCurativo').visible = !nu; c.obj('celDedo').visible = nu; });
    f.em(27).plano({ de: [2.3, 1.35, -.75], olha: [4.05, .9, -.12], fov: 24, rola: -4 });
    f.em(30).pose('cel', 'costura', { dur: .4 }).plano({ de: [2.2, 1.4, -.6], ate: [2.32, 1.36, -.55], olha: [4.05, .97, -.04], fov: 15, dur: 9, curva: 'linear' }); f.em(31.4).som('papel', { vol: .5 }); f.em(37.2).som('papel', { vol: .5 });
    f.em(39).plano({ de: [2.5, 1.35, -.3], olha: [3.72, .8, .2], fov: 28, rola: 3 }).pose('cel', 'naMesa', { dur: .4 }); f.em(40).som('metal.bate', { vol: .12 }).anima('tesoura', { rot: [0, 0, 0] }, .5, 'linear');
   
    f.em(42).plano({ de: [1.8, 1.6, 0], ate: [2.2, 1.56, 0], olha: { de: 'cel', mais: [0, -.03, 0] }, fov: 25, dur: 14, curva: 'linear', rola: 2 });
    luz(f, 56, { ...L, foco: { ...L.foco, int: 18 } }); f.em(56).musica(null).plano({ de: [.6, 1.7, 1.2], olha: [4.6, 1.25, 0], fov: 46, dur: 14 }); f.em(69.6).escurece(.15);
    diz(f, 'c6_vidro', le);
  }
});

// ---------------------------------------------------------------- c6_fita (o corredor fica em x + 100)
const X = 100, PZ = -2.5;
filme.registra('c6_fita', {
  ...base, titulo: 'Cena: O rolo que faltava', dur: 68,
  cenario: c => { const g = new THREE.Group(), P = c.pecas; g.add(C.transmissor(c), C.corredor(c, X, 0)); const p = portaQueimada(P, { cavalete: false }); p.rotation.y = Math.PI; p.position.set(X, 0, PZ); g.add(p);
    const fg = fogo(P, [[X - .9, 0, -1.2, 1.7, .5], [X + .88, 0, -1.9, 2, -.4], [X + .9, 0, -.3, 1.3, -.7], [X + .3, 2.5, -1.2, -.8], [X - 1.9, 0, -4.4, 1.9, .6], [X + 1.9, 0, -5, 2.2, -.5], [X - .7, 0, -6.2, 1.6], [X + .8, 0, -6.3, 1.9], [X + 1.6, 0, -3.1, 1.1, -.6]]); g.add(fg);
    const br = new P.Obra('brasa', { ao: false }); br.haste('luz', '#ff5a1a', [X - .37, 1.06, PZ + .065], [X - .25, 1.06, PZ + .075], .0135); const b = br.fim(); b.name = 'brasa'; b.traverse(o => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: '#ff6a24' }); }); g.add(b); return g; },
  atores: {
    cel: celeste({ em: PE, vira: -90, pose: 'naMesa' }),
    eli: elias('porta', { em: [X - .3, -1.93], vira: 180, oculto: true }),
    ota: { oculto: true, em: [X - .24, -2.99], vira: 4, modelo: ({ pecas: P }) => queimado(P, { altura: 1.74 }, 5) },
    mar: { oculto: true, em: [X + .3, -2.97], vira: -8, modelo: ({ pecas: P }) => queimado(P, { altura: 1.6, corpo: 'fem' }, 9) }
  },
  objetos: {
    tiras: ({ pecas: P }) => { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: reduz(P) ? '#3a2a24' : '#b04a3c' }); for (let i = 0; i < 6; i++) g.add(new THREE.Mesh(new THREE.CylinderGeometry(.0045 + (i % 3) * .0016, .003, 1, 4), m)); g.visible = false; return g; },
    rastro: ({ pecas: P }) => { const m = mancha(P, { w: .24, h: .3, cor: 'fresco', forma: 'mao', semente: 6 }), f = mancha(P, { w: .2, h: .62, cor: 'fresco', forma: 'fio', semente: 5 }), g = new THREE.Group(); f.name = 'rastroFio'; f.position.y = -.04; f.position.z = -.001; g.add(m, f); g.position.set(X + .24, 1.52, PZ - .056); g.rotation.y = Math.PI; g.visible = false; return g; },
    gota: ({ pecas: P }) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.009, 6, 5), new THREE.MeshLambertMaterial({ color: reduz(P) ? '#24110d' : '#8e0b0f' })); m.scale.y = 1.6; m.visible = false; return m; }
  },
  linha(f, le, { reduzido }) {
    nevoa(f, [[0, '#050503', 4, 15], [44, '#2a0d05', 1.2, 7], [53, '#050503', 4, 15]]); liga(f); f.em(0).faz(rola('gravador', 0, 44, 2.1));
    const L = SALA(), G = { geral: { int: .16, cor: '#8f9266' }, a: { int: 5, cor: '#e8d488', pos: [.5, 1.8, .7] }, b: L.b };
    luz(f, 0, G); f.em(0).ambiente(null).musica(null).clareia(.1).som('fita.aperta').laco('fita.chiado', 44, { vol: .4 }).laco('chuva', 20, { vol: .35 }).ruido('[chuva, ruído de linha]', 1.8).plano({ de: [.3, 1.3, .8], ate: [.24, 1.24, .66], olha: [0, .92, 0], fov: 40, dur: 14, curva: 'linear', rola: -3 });
   
    luz(f, 14, L); f.em(0).gesto('cel', 'vira', 0); f.em(14).plano({ de: [1.8, 1.5, .2], olha: { de: 'cel', mais: [0, -.05, 0] }, fov: 33 });
    f.em(20).plano({ de: [1.8, 1.5, .2], ate: [2.4, 1.5, 0], olha: { de: 'cel', mais: [0, -.05, 0] }, fov: 33, fovAte: 25, dur: 11, curva: 'linear' });
    luz(f, 31, G); f.em(31).plano({ de: [.3, 1.2, .6], ate: [.2, 1.14, .46], olha: [0, .98, -.05], fov: 34, dur: 13, curva: 'linear', rola: 5 }); f.em(43.4).som('fita.para', { vol: .8 });
    // 1988
    f.em(0).faz((k, t, c) => { c.obj('fogo').userData.arde(t); c.obj('fogo').visible = c.obj('brasa').visible = t > 43 && t < 54; });
    const Q = { geral: { int: .34, cor: '#c0502a' }, a: { int: 2.6, cor: '#ff7a2a', pos: [X + .8, 1.5, -.7] }, b: { int: 4, cor: '#ff5a1c', pos: [X - .8, 2.1, -.6] }, c: { int: 1.4, cor: '#ffb04a', pos: [X - .3, 1.1, -2.2] } };
    luz(f, 44, Q); f.em(44).mostra('eli').laco('fogo', 9, { vol: 1.1 }).gesto('eli', 'puxa', 4.6).plano({ de: [X + .5, 1.62, -.75], olha: [X - .28, 1.2, -2.35], fov: 46, rola: 6, mao: .7 }).som('porta.trancada', { vol: 1.2 }); f.em(45.6).som('porta.trancada', { vol: 1.2 });
    f.em(46).plano({ de: [X - .8, 1.72, -1.95], olha: [X - .3, 1.03, -2.36], fov: 36, rola: -7, mao: .5 }).som('fogo', { vol: .5 }); f.em(47.3).som('porta.trancada', { vol: 1.3 });
    f.em(44).faz((k, t, c) => { const g = c.obj('tiras'), u = ((t - 44) * .55) % 1, on = t > 44 && t < 48.6 && u > .08; g.visible = on; if (!on) return; g.children.forEach((o, i) => { const q = i < 3 ? 'maoE' : 'maoD'; estica(o, ponto(c, 'eli.' + q, (i % 3 - 1) * .016, -.13 - (i % 2) * .02, .03), new THREE.Vector3(X - .35 + i * .017, 1.05 + (i % 2) * .012, PZ + .075)); o.visible = u < .5 + (i % 3) * .12; }); }, 9);
    luz(f, 48.6, { geral: { int: .3, cor: '#b0442a' }, a: { int: 16, cor: '#ff9a58', pos: [X + 1.1, 1.9, -4.1] }, b: { int: 4, cor: '#ff5a1c', pos: [X - 1.4, 1.9, -4.3] } }); f.em(48.6).some('eli').mostra('ota').mostra('mar').plano({ de: [X + 1.35, 1.6, -3.75], olha: [X + .02, 1.36, -2.78], fov: 46, rola: -5, mao: .5 }).ruido('[batidas, cada vez mais fracas; param]', 4.2);
    f.em(48.6).gesto('ota', 'arranha', 2.3, { vel: .85 }).gesto('mar', 'arranha', 1.9, { vel: .95, fase: .4 }); f.em(50.5).pose('mar', 'cabisbaixo', { dur: .5 }); f.em(51.2).pose('ota', 'cabisbaixo', { dur: .7 }); [[48.7, 1.1], [49.2, 1], [49.8, .75], [50.6, .5], [51.6, .28]].forEach(([t, v]) => f.em(t).som('pancada', { vol: v }).som('arranha', { vol: v * .7, atraso: .1 }));
    f.em(51).mostra('rastro').plano({ de: [X + .66, 1.78, -3.25], olha: [X + .24, 1.42, -2.56], fov: 40, rola: 4 }).faz((k, t, c) => { c.obj('rastroFio').scale.y = .02 + Math.min(1, Math.max(0, (Math.floor(t * 8) / 8 - 51) / 1.3)); }, 2); rapida(f, reduzido, 44, 53);
    // ela
    f.em(53).some('ota').some('mar').some('rastro'); luz(f, 53, L); f.em(53).pose('cel', 'senta', { alt: .45, dur: 1 }).anda('cel', { ate: [4.74, 0], dur: .6, vira: -90 }).plano({ de: [1.8, 1.6, 0], ate: [2.2, 1.5, 0], olha: { de: 'cel', mais: [0, -.12, 0] }, fov: 30, dur: 15, curva: 'linear' }).som('cadeira.range', { vol: .5 });
    f.em(0).faz((k, t, c) => { const b = c.obj('gota'); c.obj('celCurativo').visible = true; c.obj('celDedo').visible = false; if (t < 55) { b.visible = false; return; } const u = ((t - 55) % 2.6) / .34; b.visible = u < 1; if (u < 1) { const p = ponto(c, 'cel.maoD', 0, -.17, 0); b.position.set(p.x, p.y - u * u * .22, p.z); } });
   
   
    f.em(67.85).escurece(.1);
    diz(f, 'c6_fita', le);
  }
});
