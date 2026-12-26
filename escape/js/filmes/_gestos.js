// Poses e gestos do corpo: cada um devolve rotações [x,y,z] por junta, em função só do tempo.
// x negativo leva o membro para a frente; braço direito abre com z negativo, esquerdo com z positivo
// (o boneco olha para +Z, então a direita dele é -X).
import { ruido, prende, progresso, indice, curvas } from './_linha.js';
const s = Math.sin, PI = Math.PI, g = x => x * PI / 180;
const onda = (t, f, a = 1) => s(t * f * 2 * PI) * a;
// pernas dobradas: coxa a, joelho b; o quadril desce o necessário para o pé continuar no chão
const pernas = (M, a, b) => ({ pernaE: [a, 0, 0], pernaD: [a, 0, 0], canelaE: [b, 0, 0], canelaD: [b, 0, 0], peE: [-a - b, 0, 0], peD: [-a - b, 0, 0], y: M.coxa * Math.cos(a) + M.canela * Math.cos(a + b) - M.coxa - M.canela });

export const poses = {
  // (t desde o começo, opções, medidas do corpo) -> juntas
  parado: () => ({}),
  senta: (t, o, M) => ({ ...pernas(M, g(-88), g(86)), ...(o.alt ? { y: o.alt + .1 - M.quadril } : {}), bracoE: [g(-32), 0, g(4)], bracoD: [g(-32), 0, g(-4)], antebracoE: [g(-42), 0, 0], antebracoD: [g(-42), 0, 0], tronco: [g(3), 0, 0] }),
  agacha: (t, o, M) => ({ ...pernas(M, g(-105), g(128)), tronco: [g(22), 0, 0], bracoE: [g(-50), 0, 0], bracoD: [g(-50), 0, 0], antebracoE: [g(-40), 0, 0], antebracoD: [g(-40), 0, 0] }),
  ajoelha: (t, o, M) => ({ ...pernas(M, g(-4), g(94)), peE: [g(70), 0, 0], peD: [g(70), 0, 0], tronco: [g(6), 0, 0], y: .07 - M.canela }),
  encolhe: (t, o, M) => ({ ...pernas(M, g(-128), g(138)), y: .12 - M.quadril, tronco: [g(24), 0, 0], cabeca: [g(26), 0, 0], bracoE: [g(-68), 0, g(-8)], bracoD: [g(-68), 0, g(8)], antebracoE: [g(-62), 0, g(-35)], antebracoD: [g(-62), 0, g(35)] }),
  deita: () => ({ inclina: [g(-90), 0], y: .13, bracoE: [0, 0, g(10)], bracoD: [0, 0, g(-10)] }),
  brucos: () => ({ inclina: [g(90), 0], y: .13, bracoE: [g(-150), 0, g(18)], bracoD: [g(-30), 0, g(-14)], cabeca: [0, g(55), 0] }),
  cruza: () => ({ bracoE: [g(-38), 0, g(-12)], bracoD: [g(-42), 0, g(12)], antebracoE: [g(-72), 0, g(-62)], antebracoD: [g(-72), 0, g(62)] }),
  maosAtras: () => ({ bracoE: [g(30), 0, g(6)], bracoD: [g(30), 0, g(-6)], antebracoE: [g(-30), 0, g(-48)], antebracoD: [g(-30), 0, g(48)], tronco: [g(-3), 0, 0] }),
  cabisbaixo: () => ({ cabeca: [g(28), 0, 0], tronco: [g(9), 0, 0], bracoE: [g(-6), 0, 0], bracoD: [g(-6), 0, 0] }),
  pensa: () => ({ bracoD: [g(-48), 0, g(10)], antebracoD: [g(-108), 0, g(22)], bracoE: [g(-34), 0, g(-10)], antebracoE: [g(-74), 0, g(-58)], cabeca: [g(8), 0, 0] }),
  segura: () => ({ bracoE: [g(-42), 0, g(-6)], bracoD: [g(-42), 0, g(6)], antebracoE: [g(-52), 0, g(-12)], antebracoD: [g(-52), 0, g(12)] }),
  telefone: () => ({ bracoD: [g(-52), 0, g(-14)], antebracoD: [g(-124), 0, g(18)], cabeca: [g(4), 0, g(-7)] }),
  encosta: () => ({ inclina: [g(-7), 0], pernaE: [g(-10), 0, 0], pernaD: [g(4), 0, 0], bracoE: [g(10), 0, 0], bracoD: [g(10), 0, 0] }),
  fetal: () => ({ inclina: [0, g(90)], y: .17, pernaE: [g(-108), 0, 0], pernaD: [g(-94), 0, 0], canelaE: [g(118), 0, 0], canelaD: [g(104), 0, 0], tronco: [g(26), 0, 0], cabeca: [g(24), 0, 0], bracoE: [g(-86), 0, g(-10)], bracoD: [g(-74), 0, g(10)], antebracoE: [g(-112), 0, 0], antebracoD: [g(-96), 0, 0] }),
  amarrado: (t, o, M) => ({ ...poses.senta(t, o, M), tronco: [g(9), 0, 0], cabeca: [g(o.cab ?? 16), 0, g(4)], bracoE: [g(34), 0, g(2)], bracoD: [g(34), 0, g(-2)], antebracoE: [g(-24), 0, g(-44)], antebracoD: [g(-24), 0, g(44)] }),
  costura: () => ({ tronco: [g(15), 0, 0], cabeca: [g(20), 0, 0], bracoE: [g(-30), 0, g(-10)], bracoD: [g(-34), 0, g(10)], antebracoE: [g(-46), 0, g(-20)], antebracoD: [g(-42), 0, g(20)] }),
  naMesa: () => ({ tronco: [g(13), 0, 0], cabeca: [g(-8), 0, 0], bracoE: [g(-30), 0, g(6)], bracoD: [g(-30), 0, g(-6)], antebracoE: [g(-24), 0, 0], antebracoD: [g(-24), 0, 0] }),
  alcanca: (t, o) => ({ tronco: [g(o.tronco ?? 18), 0, 0], cabeca: [g(10), 0, 0], bracoD: [g(o.b ?? -48), 0, g(o.z ?? 0)], antebracoD: [g(o.a ?? -14), 0, 0] }),
  palma: () => ({ tronco: [g(10), 0, 0], cabeca: [g(-6), 0, 0], bracoD: [g(-86), 0, g(2)], antebracoD: [g(-10), 0, 0], maoD: [g(-74), 0, 0] }),
  carrega: () => ({ bracoE: [g(-28), 0, g(-4)], bracoD: [g(-28), 0, g(4)], antebracoE: [g(-70), 0, g(-10)], antebracoD: [g(-70), 0, g(10)] }),
  escreve: (t, o, M) => ({ ...poses.senta(t, o, M), tronco: [g(14), 0, 0], cabeca: [g(24), 0, 0], bracoE: [g(-44), 0, 0], bracoD: [g(-46) + onda(t, .35, .03), 0, g(4)], antebracoE: [g(-44), 0, g(-16)], antebracoD: [g(-42), onda(t, 2.1, .05), g(12) + onda(t, .9, .06)] })
};
export const gestos = {
  acena: t => ({ bracoD: [g(-20), 0, g(-138)], antebracoD: [0, 0, g(-14) + onda(t, 1.8, .42)] }),
  aponta: (t, o) => ({ [o.esq ? 'bracoE' : 'bracoD']: [g(-88 - (o.cima || 0)), 0, 0], [o.esq ? 'antebracoE' : 'antebracoD']: [g(-4), 0, 0] }),
  concorda: t => ({ cabeca: [g(6) + onda(t, 1.5, .16), 0, 0] }),
  nega: t => ({ cabeca: [0, onda(t, 1.3, .36), 0] }),
  explica: t => ({ bracoD: [g(-34) + onda(t, .55, .12), 0, g(-10)], antebracoD: [g(-68) + onda(t, .9, .2), 0, g(-14)], bracoE: [g(-28) - onda(t, .5, .1), 0, g(10)], antebracoE: [g(-60) + onda(t, .75, .18), 0, g(14)] }),
  desiste: () => ({ bracoE: [g(-22), 0, g(18)], bracoD: [g(-22), 0, g(-18)], antebracoE: [g(-72), 0, g(42)], antebracoD: [g(-72), 0, g(-42)], cabeca: [0, 0, g(9)] }),
  assusta: t => ({ tronco: [g(-13), 0, 0], cabeca: [g(-8), onda(t, 7, .02), 0], bracoE: [g(-58), 0, g(20)], bracoD: [g(-58), 0, g(-20)], antebracoE: [g(-78), 0, 0], antebracoD: [g(-78), 0, 0] }),
  pega: (t, o, M, k) => ({ bracoD: [g(-30 - 48 * s(k * PI)), 0, 0], antebracoD: [g(-18), 0, 0], tronco: [g(6 + (o.baixo ? 34 : 10) * s(k * PI)), 0, 0] }),
  entrega: () => ({ bracoD: [g(-66), 0, g(4)], antebracoD: [g(-22), 0, 0], tronco: [g(5), 0, 0] }),
  bate: t => ({ bracoD: [g(-78), 0, 0], antebracoD: [g(-52) + Math.max(0, onda(t, 2.6)) * g(38), 0, 0] }),
  gira: t => ({ bracoD: [g(-62), 0, 0], antebracoD: [g(-26), onda(t, .8, .5), 0] }),
  procura: t => ({ cabeca: [g(6), onda(t, .32, .85), 0], tronco: [0, onda(t, .32, .22), 0] }),
  ombros: (t, o, M, k) => ({ tronco: [g(-4) * s(k * PI), 0, 0], bracoE: [g(-8), 0, g(16)], bracoD: [g(-8), 0, g(-16)], antebracoE: [g(-34), 0, g(26)], antebracoD: [g(-34), 0, g(-26)] }),
  cobreRosto: () => ({ bracoE: [g(-72), 0, g(-22)], bracoD: [g(-72), 0, g(22)], antebracoE: [g(-128), 0, g(-30)], antebracoD: [g(-128), 0, g(30)], cabeca: [g(20), 0, 0] }),
  puxa: (t, o, M, k) => { const u = (t * .55) % 1, f = u < .7 ? u / .7 : 1 - (u - .7) / .3; return { tronco: [g(16 - 26 * f), 0, 0], bracoE: [g(-46 + 32 * f), 0, g(-10)], bracoD: [g(-46 + 32 * f), 0, g(10)], antebracoE: [g(-10 - 42 * f), 0, g(-20)], antebracoD: [g(-10 - 42 * f), 0, g(20)], cabeca: [g(12), 0, 0] }; },
  arranha: (t, o) => { const u = (t * (o.vel || .8) + (o.fase || 0)) % 1, v = (u + .5) % 1; return { bracoE: [g(-152 + 62 * u), 0, g(-6)], bracoD: [g(-152 + 62 * v), 0, g(6)], antebracoE: [g(-24), 0, 0], antebracoD: [g(-24), 0, 0], cabeca: [g(-10 + 20 * u), g(9), 0], tronco: [g(10), 0, 0] }; },
  tosse: t => { const u = t % 1.5, c = u < .5 ? Math.abs(s(u * 6 * PI)) : 0; return { tronco: [g(18 * c), 0, 0], cabeca: [g(20 * c), g(-8 * c), 0], bracoD: [g(-30 * c), 0, g(8)] }; },
  segredo: () => ({ bracoE: [g(-74), 0, g(-10)], antebracoE: [g(-130), 0, g(-36)], maoE: [0, 0, 0] }), // a mão esquerda sobe até a boca
  vira: (t, o) => ({ cabeca: [g(o.x || 0), g(o.y || 0), g(o.z || 0)] }),
  levanta: t => ({ bracoE: [g(-168), 0, g(10)], bracoD: [g(-168), 0, g(-10)] })
};

const Z = [0, 0, 0];
const mescla = (a, b, k, soB) => { // soB: só as juntas citadas em b
  const r = { ...a };
  for (const p of new Set([...(soB ? [] : Object.keys(a)), ...Object.keys(b)])) {
    if (p === 'y') { r.y = (a.y || 0) + ((b.y || 0) - (a.y || 0)) * k; continue; }
    const u = a[p] || Z, v = b[p] || Z; r[p] = v.map((x, i) => u[i] + (x - u[i]) * k);
  }
  return r;
};
const soma = (r, p, v) => { const u = r[p] || Z; r[p] = [u[0] + v[0], u[1] + v[1], u[2] + v[2]]; };

/** Juntas do ator no instante t. `pe` vem de andar(); M são as medidas do corpo. */
export function corpo(at, t, pe, M, semente) {
  const pose = i => {
    if (i < 0) return {}; const e = at.poses[i], d = (poses[e.nome] || poses.parado)(t - e.t0, e.op, M), k = progresso(t, e.t0, e.dur);
    return k >= 1 ? d : mescla(pose(i - 1), d, curvas.suave(k));
  };
  let r = pose(indice(at.poses, t));
  if (pe.anda > 0) {
    const passada = pe.corre ? 2.1 : 1.35, f = pe.metros / passada * 2 * PI, A = pe.corre ? .85 : .5, B = pe.corre ? .8 : .36;
    const c = x => A * .25 + Math.max(0, s(x + 1.9)) * (pe.corre ? 1.5 : .85), dobra = pe.corre ? -1.25 : -.22;
    r = mescla(r, { pernaE: [-s(f) * A, 0, 0], pernaD: [s(f) * A, 0, 0], canelaE: [c(f + PI), 0, 0], canelaD: [c(f), 0, 0], bracoE: [s(f) * B, 0, g(3)], bracoD: [-s(f) * B, 0, g(-3)], antebracoE: [dobra, 0, 0], antebracoD: [dobra, 0, 0], tronco: [pe.corre ? .2 : .04, s(f) * .06, 0], y: -.035 * (1 - Math.abs(Math.cos(f))) * (pe.corre ? 1.8 : 1) }, pe.anda, false);
  }
  for (const e of at.gestos) {
    if (t < e.t0 || t >= e.t0 + e.dur || !gestos[e.nome]) continue;
    const u = t - e.t0, ent = Math.min(.35, e.dur / 3), k = curvas.suave(prende(Math.min(u / ent, (e.dur - u) / ent)));
    r = mescla(r, gestos[e.nome](u, e.op, M, u / e.dur), k, true);
  }
  r = { ...r };
  for (const e of at.falas) if (t >= e.t0 && t < e.t0 + e.dur) { // quem fala mexe um pouco a cabeça
    const u = t - e.t0, k = prende(Math.min(u, e.dur - u) / .3); soma(r, 'cabeca', [ruido(t * 3.2, semente) * .07 * k, ruido(t * 1.7, semente + 3) * .08 * k, 0]);
  }
  if (at.base.imovel === true || t >= at.base.imovel) return r; // corpo sem vida não respira nem balança
  const ar = s(t * 1.5 + semente * 2);
  soma(r, 'tronco', [ar * .009, 0, 0]); soma(r, 'cabeca', [ruido(t * .5, semente) * .022, ruido(t * .4, semente + 7) * .035, 0]);
  soma(r, 'bracoE', [ar * .012, 0, g(4)]); soma(r, 'bracoD', [ar * .012, 0, g(-4)]);
  return r;
}
