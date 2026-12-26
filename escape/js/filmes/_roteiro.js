// Atalhos dos roteiros: falas repartidas em frases, jogo de luzes por plano, gente do elenco.
import * as THREE from 'three';
import { TEXTOS } from './_textos.js';
import { mancha, ferida, reduz } from './_sangue.js';
/** reparte a fala em frases dentro de [t0, t0+dur], na proporção do tamanho: legenda curta e sem pressa */
export function falas(f, quem, t0, dur, frases, o = {}) {
  const p = o.pausa ?? .25, L = frases.map(s => s.length + 10), T = L.reduce((a, b) => a + b, 0), util = dur - p * (frases.length - 1); let t = t0;
  frases.forEach((s, i) => { const d = util * L[i] / T; f.em(t).legenda(quem, s, { ...o, dur: d }); t += d + p; }); return f;
}
/** põe na cena tudo o que _textos.js tem para ela */
export function diz(f, id, le) {
  for (const { quem, tela, t, dur, frases, se, senao, ...o } of TEXTOS[id] || []) {
    if ((se && !le(se, false)) || (senao && le(senao, false))) continue;
    if (tela) f.em(t).texto(tela, { dur, ...o }); else falas(f, quem, t, dur, frases, o);
  } return f;
}
export const LUZES = {
  geral: { tipo: 'geral', cor: '#7d8ca8', chao: '#2a2018', int: .4 },
  foco: { tipo: 'foco', cor: '#ffd9a0', int: 0, pos: [0, 2.6, 0], alvo: [0, 0, 0], angulo: 42, borda: .6, sombra: true },
  a: { int: 0, pos: [0, 2, 0] }, b: { int: 0, pos: [0, 2, 0] }, c: { int: 0, pos: [0, 2, 0] }
};
/** luz inteira de um plano: o que não for citado apaga. {geral:.3|{int,cor}, foco:{int,cor,pos,alvo}, a:{…}} */
export function luz(f, t, o = {}) { f.em(t); for (const n of ['geral', 'foco', 'a', 'b', 'c']) { const v = typeof o[n] === 'number' ? { int: o[n] } : o[n] || { int: 0 }; f.luz(n, v); } return f; }
/** névoa e fundo por trecho: [[t, cor, perto, longe], …] */
export function nevoa(f, l) { f.em(0).faz((k, t, c) => { let e = l[0]; for (const x of l) if (t >= x[0]) e = x; c.cena.fog.color.set(e[1]); c.cena.fog.near = e[2]; c.cena.fog.far = e[3]; c.cena.background.set(e[4] || e[1]); }); return f; }
/** imagem rápida: no modo reduzido vira tela preta, com o mesmo som */
export const rapida = (f, reduzido, t0, t1) => { if (reduzido) { f.em(t0).escurece(0); f.em(t1).clareia(0); } return f; };
export const NEVOA = ['#050506', 5, 17];
const CEL = { corpo: 'fem', idade: 'idoso', altura: 1.62, pele: 1, cabelo: { estilo: 'coque', cor: 'grisalho' }, semente: 6 };
const semCor = (nome, op, m) => ({ nome, cor: '#e8c9b0', imovel: false, ...op, modelo: m });
/** ela: casaco de lã, cabelo preso, a mão direita enrolada em pano */
export const celeste = (op = {}) => semCor('CELESTE', op, ({ pecas: P }) => {
  const g = P.pessoa({ ...CEL, roupa: op.semCasaco ? { estilo: 'vestido', cor: '#59606a' } : { estilo: 'casaco', cor: '#5c4a44', cor2: '#7a6a58', baixo: '#33302e' } }); if (!op.sa) ferida(P, g.userData.partes, op.prefixo || 'cel');
  if (!op.semCasaco && !op.sa) { const m = mancha(P, { w: .09, h: .13, cor: 'fresco', semente: 12 }); m.name = (op.prefixo || 'cel') + 'Manga'; m.position.set(0, -.12, .05); g.userData.partes.antebracoD.add(m); } return g; });
/** ele, em três idades: 'preso' (1988), 'fim' (2013), 'porta' (1988, de costas) */
export const elias = (quando, op = {}) => ({ nome: 'ELIAS (gravação)', ...op, modelo: ({ pecas: P }) => {
  const fim = quando === 'fim', g = P.pessoa({ altura: 1.76, pele: 1, cabelo: { estilo: 'curto', cor: fim ? 'grisalho' : 'preto', barba: fim }, roupa: fim ? { estilo: 'pijama', cor: '#8b8878' } : { estilo: 'camisa', cor: '#a8a08a', baixo: '#2b2a2a' }, semente: 4 }), p = g.userData.partes;
  const cola = (parte, m, x, y, z, nome, rz = 0) => { m.position.set(x, y, z); m.rotation.z = rz; if (nome) m.name = nome; p[parte].add(m); return m; };
  if (quando === 'preso') {
    const o = new P.Obra('rosto', { ao: false }); o.cx('fosco', '#4a1c2c', .05, .034, .022, -.036, .137, .088, { ch: .008 }); o.cx('fosco', reduz(P) ? '#5a3a34' : '#7a1016', .06, .026, .02, .003, .062, .094, { ch: .006 }); p.cabeca.add(o.fim());
    cola('cabeca', mancha(P, { w: .075, h: .085, cor: 'fresco', semente: 2 }), 0, .045, .108); cola('cabeca', mancha(P, { w: .03, h: .07, cor: 'fresco', forma: 'fio' }), .012, .11, .107); cola('tronco', mancha(P, { w: .2, h: .3, cor: 'fresco', semente: 5 }), .01, .36, .142); cola('tronco', mancha(P, { w: .06, h: .34, cor: 'fresco', forma: 'fio', semente: 8 }), .03, .32, .144);
    const c = new P.Obra('corda', { ao: false }); for (const y of [.2, .27]) c.cx('tecido', '#8a744c', .4, .024, .29, 0, y, 0, { ch: .008 }); p.tronco.add(c.fim());
  }
  if (fim) { cola('cabeca', mancha(P, { w: .1, h: .12, cor: 'seco', semente: 7 }), 0, .04, .112, 'sangueQueixo'); cola('tronco', mancha(P, { w: .26, h: .24, cor: 'seco', semente: 13 }), 0, .4, .145, 'sanguePeito'); }
  if (quando === 'porta') for (const q of ['maoE', 'maoD']) { const m = new THREE.Mesh(new THREE.BoxGeometry(.052, .1, .068), new THREE.MeshLambertMaterial({ color: reduz(P) ? '#5a3c32' : '#9c1c18' })); m.position.set(0, -.1, .004); p[q].add(m); }
  return g; } });
/** desenha de novo o ponto de um travelling, para voltar a ele depois de um corte */
export const meio = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
