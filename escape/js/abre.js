// abre.js: tudo que abre e não é enigma: gavetas, armários, caixas, malas, baús, forno, cestos.
//
// USO (jogo.js já chama, depois de motor.carregar; contrato em escape/doc/itens.md)
//   regras(estado)                registra a ação 'abre.move'. Em TODOS os jogadores.
//   mobilia(ctx, grupo, cap?)     liga o que abre dentro do grupo -> [abertura] com .libera(). Com o grupo da sala inteira,
//                                 põe antes os móveis extras do capítulo. Limpa sozinho quando a sala sai.
//   vagas(movel)                  -> [{id, abre, pai, x, y, z, larg, alt, prof}]: espaços livres, em metros, no espaço de `pai`; y é o fundo
//   distribui(ctx, cap)           põe os itens de TABELA (igual para todos). Item ausente ou que não cabe é pulado.
// MARCAS em userData
//   enigma: true      o objeto e tudo dentro dele é do capítulo: aqui ninguém mexe
//   livre: true       porta, janela ou cortina que PODE ser aberta por este módulo (sem isto elas são ignoradas)
//   importante: true  a legenda ganha o lápis (quem desenha é o motor); o texto do capítulo começa com "Examinar"
//
// REDE: estado 'abre.<cap>.<movel>.<parte>' = 1 | 0. A ação leva o valor QUERIDO, nunca "inverte": dois apertando juntos dão no mesmo.
// A previsão do estado.js mostra na hora para quem age. O movimento é uma mola que parte de onde está, então mudar de ideia no meio
// não dá salto. Quem entra depois vê pronto, sem som. Porta aberta não tem colisão: não prende nem empurra ninguém.
import * as THREE from 'three';
import { TABELA, VAZIO, MOVEIS, planeja, cabe } from './abre_dados.js';

const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const protege = (onde, f) => { try { return f(); } catch (e) { console.warn('[abre] ' + onde, e); } };
const calmo = () => typeof document !== 'undefined' && document.documentElement.classList.contains('calmo');

// ─── movimento ───────────────────────────────────────────────────────────────────────────
// k = força, c = freio, preso = segundos emperrado antes de ceder, quica = quanto volta ao bater, pesa = força extra ao fechar
const JEITO = {
  gaveta: { k: 60, c: 10, preso: .07, quica: .2, pesa: 1.25 },
  porta: { k: 17, c: 5.2, preso: .05, quica: .16, pesa: 1.2 },
  tampa: { k: 15, c: 5.4, preso: .1, quica: .14, pesa: 2.1 },
  aba: { k: 34, c: 6, preso: .03, quica: .1, pesa: 1 },
  pano: { k: 22, c: 7, preso: 0, quica: 0, pesa: 1 },
};
export class Mola {
  constructor(jeito, x = 0) { Object.assign(this, { j: JEITO[jeito], x, v: 0, alvo: x, preso: 0, parada: true, bateu: 0 }); }
  poe(x) { this.x = this.alvo = x; this.v = 0; this.parada = true; }
  vai(alvo) { if (alvo === this.alvo) return; if (this.parada) this.preso = this.j.preso; this.alvo = alvo; this.parada = false; }
  passo(dt) { // this.bateu: força da batida neste passo (0 = nenhuma)
    this.bateu = 0; if (this.parada) return; let r = lim(dt, 0, .1);
    while (r > 1e-6) {
      const h = Math.min(r, 1 / 120); r -= h; const j = this.j, fecha = this.alvo < this.x;
      const k = j.k * (this.preso > 0 ? .12 : 1) * (fecha ? j.pesa : 1); this.preso -= h;
      this.v += (k * (this.alvo - this.x) - j.c * this.v) * h; this.x += this.v * h;
      if (this.x < 0 || this.x > 1) { this.x = this.x < 0 ? 0 : 1; const f = Math.abs(this.v); if (f > .35) this.bateu = Math.max(this.bateu, f); this.v *= -j.quica; }
      if (Math.abs(this.alvo - this.x) < .002 && Math.abs(this.v) < .02) { this.x = this.alvo; this.v = 0; this.parada = true; break; }
    }
  }
}

// altura do eixo da parte no espaço do móvel (a parte pode ter um pivô no meio do caminho)
const alturaEm = (p, o) => { let y = 0; for (let n = p; n && n !== o; n = n.parent) y += n.position.y; return y; };
// ─── que partes abrem em cada peça e o que cabe atrás delas ──────────────────────────────
const temMalha = o => { let t = false; o?.traverse(m => { t ||= m.isMesh; }); return t; };
function caixaDe(p) { const b = new THREE.Box3(); for (const m of p.children) if (m.isMesh) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); } return b; }
const fechada = p => { const m = p.userData.mov; if (!m) return false; const v = m.eixo[0] === 'r' ? p.rotation[m.eixo[1]] : m.eixo[0] === 's' ? p.scale[m.eixo[1]] : p.position[m.eixo]; return Math.abs(v - (m.de || 0)) < .01; };
const ate = (p, max) => { const m = p.userData.mov, a = Math.abs((m.ate ?? 1) - (m.de || 0)); return a > max ? max / a : 1; }; // limita o giro: tampa encostada na parede
const V = (id, x, y, z, larg, alt, prof, frente = false) => ({ id, x, y, z, larg, alt, prof, frente });
const duas = (d, y = d.y) => d.larg > .3 ? [-1, 1].map((s, i) => V('ab'[i], d.x + s * d.larg / 4, y, d.z, d.larg / 2 - .01, d.alt, d.prof)) : [V('a', d.x, y, d.z, d.larg, d.alt, d.prof)];

function gaveta(o, p, i, op = {}) {
  const b = caixaDe(p), w = b.max.x - b.min.x, h = b.max.y - b.min.y, prof = -b.min.z - .03, y = op.pastas ? .256 : .021;
  return { id: 'gaveta' + i, nome: 'a gaveta', jeito: 'gaveta', som: op.metal ? 'metal' : 'gaveta', partes: [{ p, max: 1 }], pai: p, vagas: w - .06 > .6 ? [-1, 1].map((s, k) => V('ab'[k], s * (w - .06) / 4, y, -.02 - prof / 2, (w - .06) / 2 - .01, h - .05, prof - .02, true)) : [V('a', 0, y, -.02 - prof / 2, w - .06, op.pastas ? .045 : h - .05, prof - .02, true)] };
}
const PECAS = {
  gavetas: (o, P, op) => (P.gavetas || []).map((p, i) => gaveta(o, p, i, op)),
  criadoMudo: (o, P) => PECAS.gavetas(o, P), comoda: (o, P) => PECAS.gavetas(o, P), escrivaninha: (o, P) => PECAS.gavetas(o, P),
  arquivo: (o, P) => PECAS.gavetas(o, P, { metal: true, pastas: true }),
  guardaRoupa: (o, P) => { const t = o.userData.tam; return [...PECAS.gavetas(o, P), { id: 'portas', nome: 'o armário', jeito: 'porta', som: 'porta', partes: [{ p: P.portaD, max: 1 }, { p: P.portaE, max: 1, atraso: .12 }], pai: o, vagas: duas({ x: 0, y: .322, z: .02, larg: t.x - .15, alt: o.userData.abreAlt || Math.max(.08, t.y - 1.62), prof: t.z - .14 }) }]; },
  armarioCozinha: (o, P) => { const t = o.userData.tam, n = P.portas?.length || 0, w = (t.x - .06) / Math.max(1, n), alto = !P.gavetas?.length; return [...PECAS.gavetas(o, P), ...(P.portas || []).map((p, i) => ({ id: 'porta' + i, nome: 'a portinha', jeito: 'porta', som: 'porta', partes: [{ p, max: 1 }], pai: o, vagas: [V('a', (i - (n - 1) / 2) * w, alto ? .022 : .102, 0, w - .05, alto ? t.y * .5 - .05 : t.y - .33, t.z - .12)] }))]; },
  geladeira: (o, P) => [{ id: 'porta', nome: 'a geladeira', jeito: 'porta', som: 'metal', partes: [{ p: P.porta, max: 1 }], pai: o, luz: P.luz, vagas: [V('a', 0, .426, -.04, .54, .27, .33), V('b', 0, .726, -.04, .54, .23, .33)] }],
  fogao: (o, P) => [{ id: 'forno', nome: 'o forno', jeito: 'tampa', som: 'metal', partes: [{ p: P.forno, max: 1 }], pai: o, vagas: duas({ x: 0, y: .41, z: 0, larg: .5, alt: .24, prof: .42 }) }],
  mala: (o, P) => { const t = o.userData.tam; if (t.y > t.z) return []; return [{ id: 'tampa', nome: 'a mala', jeito: 'tampa', som: 'couro', corpo: true, partes: [{ p: P.tampa, max: ate(P.tampa, 1.52) }], pai: o, vagas: duas({ x: 0, y: .015, z: -.02, larg: t.x - .05, alt: t.y - .03, prof: t.z - .09 }) }]; },
  caixaPapelao: (o, P) => { const b = caixaDe(P.abaFrente), larg = b.max.x - b.min.x, prof = 2 * (b.max.z - b.min.z), alt = alturaEm(P.abaFrente, o); return [{ id: 'abas', nome: 'a caixa', jeito: 'aba', som: 'papel', corpo: true, fita: P.fita, partes: [{ p: P.abaFrente, max: 1 }, { p: P.abaTras, max: ate(P.abaTras, 1.9), atraso: .22 }], pai: o, vagas: duas({ x: 0, y: .008, z: 0, larg: larg - .03, alt: alt - .02, prof: prof - .03 }) }]; },
  caixaFerramentas: (o, P) => [{ id: 'tampa', nome: 'a caixa de ferramentas', jeito: 'tampa', som: 'metal', corpo: true, partes: [{ p: P.tampa, max: ate(P.tampa, 1.5) }], pai: o, vagas: duas({ ...o.userData.dentro, alt: o.userData.dentro.alt - .01 }) }],
  abreCaixa: (o, P) => [{ id: 'tampa', nome: o.userData.oQue, jeito: 'tampa', som: o.userData.somAbre || 'porta', corpo: true, partes: [{ p: P.tampa, max: 1 }], pai: o, vagas: duas(o.userData.dentro) }],
  // só com userData.livre: normalmente são do capítulo
  porta: (o, P) => o.userData.livre ? [{ id: 'folha', nome: 'a porta', jeito: 'porta', som: 'porta', partes: [{ p: P.folha, max: .9 }], pai: o, vagas: [] }] : [],
  janela: (o, P) => o.userData.livre ? [{ id: 'folhas', nome: 'a janela', jeito: 'porta', som: 'porta', partes: [{ p: P.folhaE, max: 1 }, { p: P.folhaD, max: 1, atraso: .1 }], pai: o, vagas: [] }] : [],
  cortina: (o, P) => o.userData.livre ? [{ id: 'pano', nome: 'a cortina', jeito: 'pano', som: 'papel', partes: [{ p: P.panoE, max: 1 }, { p: P.panoD, max: 1 }], pai: o, vagas: [] }] : [],
};
const aberturas = o => { const f = PECAS[o.userData.peca]; if (!f || !o.userData.partes) return []; return (protege('peça ' + o.userData.peca, () => f(o, o.userData.partes)) || []).filter(a => a.partes.every(q => q.p?.userData.mov && temMalha(q.p))); };
export function vagas(movel) { const ab = movel?.userData?.abre || aberturas(movel); return ab.flatMap(a => a.vagas.map(v => ({ ...v, abre: a.id, id: a.id + '.' + v.id, pai: a.ninho || a.pai }))); }

// Uma parte com quatro materiais custa quatro chamadas de desenho por quadro. A cor mora nos vértices, então o puxador pode ir no material da frente.
const ID = new THREE.Matrix4();
function funde(p) {
  const ms = p.children.filter(m => m.isMesh && m.material?.userData?.comum && !m.material.transparent && !/letras|vidro|espelho|luz|sangue|dupla|folha/.test(m.material.name) && m.geometry.attributes.color && !m.geometry.index && m.matrix.equals(ID) && !m.position.lengthSq()); if (ms.length < 2) return;
  const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const L = ms.map(m => m.geometry.attributes[n].array), r = new Float32Array(L.reduce((s, a) => s + a.length, 0)); let i = 0; for (const a of L) { r.set(a, i); i += a.length; } g.setAttribute(n, new THREE.BufferAttribute(r, k)); }
  g.computeBoundingBox(); g.computeBoundingSphere(); for (const m of ms.slice(1)) { m.removeFromParent(); m.geometry.dispose(); } ms[0].geometry.dispose(); ms[0].geometry = g;
}

// ─── sala viva ───────────────────────────────────────────────────────────────────────────
let sala = null; // {cap, ctx, abs:Map chave->abertura, moveis:Map apelido->{o, abs}, mexe:Set, desl:[]}
const move = (d, _, E) => { // uma função só: registrar de novo não conta como troca
    if (typeof d?.id !== 'string' || !/^c\d\.[\w-]{1,50}\.[\w-]{1,20}$/.test(d.id) || (d.v !== 0 && d.v !== 1)) return;
    const k = 'abre.' + d.id; if ((E.get(k) || 0) !== d.v) E.set(k, d.v);
};
export function regras(estado) { estado?.regra?.('abre.move', move); }
function limpa() {
  const s = sala; sala = null; if (!s) return; for (const f of s.desl) protege('desliga', f);
  for (const a of s.abs.values()) for (const m of a.mira || []) protege('mira', () => m.tira?.());
}
function comeca(ctx, cap) {
  limpa(); const s = sala = { cap, ctx, abs: new Map(), moveis: new Map(), mexe: new Set(), observa: [], desl: [], vez: 0, mudo: false, mira: null }, { motor, estado } = ctx;
  s.desl.push(motor.on('quadro', dt => { for (const a of s.mexe) anda(s, a, dt); for (const f of s.observa) f(); if (performance.now() > s.vez) olhaMira(s, MEIO, 1); }));
  const toque = e => { const c = motor.canvas; if (!c || e.target !== c || document.pointerLockElement) return; const r = c.getBoundingClientRect(); olhaMira(s, new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), e.pointerType === 'mouse' ? 1 : 1.5); };
  globalThis.addEventListener?.('pointerup', toque, true); s.desl.push(() => globalThis.removeEventListener?.('pointerup', toque, true)); // tocar direto no móvel: a mira é o dedo, não o centro
  s.desl.push(motor.on('capitulo', id => { if (id === null && sala === s) limpa(); }));
  s.desl.push(estado.on('*', (v, _, k, inicial) => { const a = s.abs.get(k); if (!a || a.fixa) return; if (inicial) { a.mola.poe(v ? 1 : 0); a.fechou = !v; if (v) a.aberto1 = true; s.mexe.delete(a); mostra(a); return; } segue(s, a, v ? 1 : 0); }));
  regras(estado); return s;
}

// ─── mira do que está aberto ─────────────────────────────────────────────────────────────
// O motor mira pela caixa que envolve o objeto, e a caixa de uma porta aberta é quase toda ar. Aberto, só responde quem aponta
// de fato para a peça, sem nada na frente; e se a história também está na mira, a vez é dela.
const MEIO = new THREE.Vector2(0, 0), raio = new THREE.Raycaster(), ptoM = new THREE.Vector3(), sob = (o, topo) => { for (; o; o = o.parent) if (o === topo) return true; return false; };
const solida = h => { if (!h.object.isMesh || h.object.userData.semRaio) return false; const m = [].concat(h.object.material)[0]; if (m?.transparent && m.opacity < .6) return false; for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; };
const deItem = o => { for (; o; o = o.parent) if (o.userData.itemId) return true; return false; };
export function olhaMira(s, ponto, folga) {
  s.vez = performance.now() + 60; s.mira = null; const { motor } = s.ctx, c = motor.camera, de = c.getWorldPosition(ptoM), P = [];
  for (const M of s.moveis.values()) if (M.abs.some(a => !a.fixa && a.mola.alvo) && Math.hypot(M.o.matrixWorld.elements[12] - de.x, M.o.matrixWorld.elements[14] - de.z) < 4) P.push(M); if (!P.length) return;
  raio.setFromCamera(ponto, c); raio.near = .02; raio.far = 3; const h = raio.intersectObjects(P.map(M => M.o), true).find(solida); if (!h || deItem(h.object)) return;
  raio.far = h.distance - .002; if (raio.far > .02 && raio.intersectObject(s.ctx.sala.grupo, true).some(solida)) return;
  s.mudo = true; let outro = null; try { outro = motor._teste?.procura?.(ponto, folga)?.reg.obj; } finally { s.mudo = false; } const M = P.find(M => sob(h.object, M.o)); if (outro && !deItem(outro) && !sob(M.o, outro)) return; // o 'Olhar' do próprio móvel não conta
  s.mira = { M, a: M.abs.find(a => a.partes.some(q => sob(h.object, q.p))) || null };
}
function naMira(s, a) { if (s.mudo) return false; if (a.fixa || !a.mola.alvo) return true; const m = s.mira; return !!m && m.M === a.movel && (!m.a || m.a === a); }

const SONS = { gaveta: ['gaveta.abre', 'gaveta.fecha', .7], porta: ['porta.abre', 'porta.fecha', .5], metal: ['metal.range', 'porta.metal', .4], papel: ['papel', 'papel', .7], couro: ['item.usa', 'item.larga', .6] };
const toca = (s, a, n, vol, tom = 0) => protege('som', () => s.ctx.audio?.toca?.(n, { pos: a.partes[0].p.getWorldPosition(new THREE.Vector3()), vol, tom: a.tom + tom }));
function segue(s, a, v) {
  if (a.mola.alvo === v) return; a.mola.vai(v); s.mexe.add(a); const S = SONS[a.som]; if (v) { toca(s, a, S[0], S[2]); if (a.jeito === 'porta' && a.som === 'porta') toca(s, a, 'madeira.range', .22, 3); } else if (a.jeito !== 'aba') toca(s, a, 'madeira.range', .1, 2);
  if (!v) a.fechou = false;
}
function mover(p, t) { const m = p.userData.mov, v = (m.de || 0) + ((m.ate ?? 1) - (m.de || 0)) * t, e = m.eixo; if (e[0] === 'r') p.rotation[e[1]] = v; else if (e[0] === 's') p.scale[e[1]] = v; else p.position[e] = v; }
function mostra(a) {
  const x = a.mola.x, v = a.mola.v, treme = a.mola.parada || calmo() ? 0 : Math.min(Math.abs(v), 2);
  for (const q of a.partes) {
    const t = q.atraso ? lim((x - q.atraso) / (1 - q.atraso), 0, 1) : x, m = q.p.userData.mov; q.x0 ??= q.p.position.x; mover(q.p, t * q.max);
    if (a.jeito === 'gaveta') { q.p.rotation.y = Math.sin(x * 31 + a.tom) * treme * .006; q.p.position.x = q.x0 + Math.sin(x * 47) * treme * .0009; }
    else if (a.jeito === 'porta' && m.eixo === 'ry') q.p.rotation.z = Math.sin(x * 38 + a.tom) * treme * .003;
  }
  a.ninho.visible = x > .06; if (a.fita) a.fita.visible = !a.aberto1; if (a.luz) protege('luz', () => sala?.ctx.pecas.acende?.(a.luz, x > .1 ? .8 : 0));
}
function anda(s, a, dt) {
  a.mola.passo(dt); if (a.mola.x > .02) a.aberto1 = true;
  if (a.mola.bateu && !a.mola.alvo && !a.fechou) { a.fechou = true; toca(s, a, SONS[a.som][1], lim(a.mola.bateu * .45, .2, .8)); }
  if (a.mola.parada) { if (!a.mola.alvo && !a.fechou) { a.fechou = true; toca(s, a, SONS[a.som][1], .3); } s.mexe.delete(a); }
  mostra(a);
}

function apelido(o) {
  if (o.userData.abreId) return o.userData.abreId; if (/^c\d_/.test(o.name)) return o.name.slice(3).replace(/[^\w-]/g, '');
  const p = o.getWorldPosition(new THREE.Vector3()), n = v => Math.round(v * 10); return `${o.userData.peca}_${n(p.x)}_${n(p.z)}`;
}
// Segunda trava, caso um capítulo esqueça a marca: móveis de enigma do roteiro, pelo nome e pela peça.
const ENIGMA = /cofre|cadeado|quadro_?luz|(^|_)bau$|c1_armario|c1_porta|c1_janela|c1_cortina|c2_aparador|c2_relogio|cristaleira|c3_gaveta|c3_cortina|maleta|portao|arquivo_pessoal|painel_espuma|estante_caixas/i;
// O capítulo abre e fecha; aqui só se guarda coisa dentro.
const ALHEIOS = { c4_geladeira: 'porta' };

/** Liga gavetas, portas e tampas do grupo. Pode ser chamada mais de uma vez: o que já está ligado é pulado. */
export function mobilia(ctx, grupo, cap = ctx.motor?.capitulo?.id) {
  const nova = sala?.cap !== cap || sala.ctx.sala !== ctx.sala, s = nova ? comeca(ctx, cap) : sala, { motor, estado } = ctx, novas = []; novas.libera = () => { if (sala === s) limpa(); }; if (!grupo) return novas;
  if (!s.extras && grupo === ctx.sala?.grupo) { s.extras = true; extras(ctx, cap); } grupo.updateMatrixWorld?.(true);
  const liga1 = (o, alheio) => {
    let nome = apelido(o); while (s.moveis.has(nome)) nome += 'x'; const L = aberturas(o); if (!L.length) return;
    const M = { o, nome, abs: [] };
    for (const a of L) {
      a.movel = M; a.chave = `abre.${cap}.${nome}.${a.id}`; a.tom = hash(a.chave) % 7 - 3; a.mira = []; a.itens = 0;
      const caixaAberta = o.userData.peca === 'caixaPapelao' && !fechada(a.partes[0].p);
      if (!alheio && !caixaAberta && !a.partes.every(q => fechada(q.p) && q.p.userData.movel)) continue; // o capítulo já mexe nesta parte
      a.ninho = new THREE.Group(); a.ninho.name = 'dentro'; a.pai.add(a.ninho);
      if (alheio) { a.fixa = true; const p = a.partes[0].p, m = p.userData.mov, ve = () => { a.ninho.visible = Math.abs(p.rotation[m.eixo[1]] - (m.de || 0)) > .15; }; ve(); s.observa.push(ve); }
      else if (caixaAberta) a.fixa = true;
      else {
        for (const q of a.partes) funde(q.p); const v0 = estado.get(a.chave); a.aberto1 = v0 !== undefined; a.mola = new Mola(a.jeito, v0 ? 1 : 0); a.fechou = !v0; mostra(a);
        const op = { dist: 2.1, quando: () => naMira(s, a), texto: () => (estado.get(a.chave) ? 'Fechar ' : 'Abrir ') + a.nome, usa: () => usa(s, a) };
        for (const q of a.partes) a.mira.push(motor.interage(q.p, op)); if (a.corpo) a.mira.push(motor.interage(o, op));
      }
      M.abs.push(a); s.abs.set(a.chave, a); novas.push(a);
    }
    if (M.abs.length) { s.moveis.set(nome, M); o.userData.abre = M.abs; }
  };
  const achados = [], olha = o => {
    if (o.userData.abre || o.userData.motor) return; if (ALHEIOS[o.name]) { achados.push([o, true]); return; }
    if (o.userData.enigma === true || ENIGMA.test(o.name)) return; if (PECAS[o.userData.peca] && o.userData.partes) achados.push([o, false]); for (const f of o.children) olha(f);
  }; olha(grupo); for (const [o, x] of achados) protege('móvel ' + o.name, () => liga1(o, x)); return novas;
}
function usa(s, a) {
  const { estado, ui } = s.ctx, v = estado.get(a.chave) ? 0 : 1; estado.acao('abre.move', { id: a.chave.slice(5), v });
  if (v && a.vazio && !a.disse) { a.disse = true; setTimeout(() => { if (sala === s && a.mola.alvo) ui?.legenda?.(null, a.vazio, 1400 + a.vazio.length * 55); }, 650); }
}

/** Itens do capítulo, cada um na sua vaga, na mesma ordem e no mesmo lugar em todos os computadores. */
export async function distribui(ctx, cap) {
  const s = sala; if (!s || s.cap !== cap) return { postos: [], faltam: [] }; const r = { postos: [], faltam: [] };
  let lista = [], poe = null, soltaItens = null;
  try { const m = await import('./itens/index.js'); let l = m.itens ?? m.default ?? []; if (typeof l === 'function') l = l(); l = await l; lista = (Array.isArray(l) ? l : Object.values(l || {})).filter(i => i?.id && typeof i.cria === 'function'); poe = m.poe; soltaItens = m.libera; }
  catch (e) { console.warn('[abre] sem itens', e?.message); }
  if (!poe) try { const b = await import('./itens/base.js'); poe = b.poe || b.base?.poe || b.default?.poe; soltaItens ??= b.libera || b.base?.libera || b.default?.libera; } catch { /* os móveis abrem mesmo sem itens */ }
  if (sala !== s) return r; r.libera = () => soltaItens?.(); s.relatorio = r;
  const porId = new Map(lista.map(i => [i.id, i])), livres = []; for (const n of [...s.moveis.keys()].sort()) for (const a of s.moveis.get(n).abs) for (const v of a.vagas) livres.push({ movel: n, abre: a.id, vaga: v.id, a, v, larg: v.larg, alt: v.alt, prof: v.prof });
  const plano = planeja(cap, lista, livres); if (typeof poe !== 'function') { r.faltam = plano.postos.map(p => p.id).concat(plano.faltam); plano.postos = []; plano.faltam = []; }
  for (const { id, lugar } of plano.postos) {
    const item = porId.get(id), { a, v } = lugar, giro = cabe(item.tam, v);
    const lx = giro ? item.tam.z : item.tam.x, dz = giro ? item.tam.x : item.tam.z, torto = (hash(id) % 100 / 100 - .5) * lim(Math.min(v.larg - lx, v.prof - dz) * 1.5, 0, .3);
    const pos = { x: v.x, y: v.y, z: v.frente ? v.z + v.prof / 2 - dz / 2 - .02 : v.z };
    a.itens++; try { await poe(ctx, item, { pos, rotY: (giro ? Math.PI / 2 : 0) + torto, pai: a.ninho }); if (sala !== s) return r; r.postos.push(id); } catch (e) { console.warn('[abre] item ' + id, e); a.itens--; r.faltam.push(id); }
  }
  r.faltam.push(...plano.faltam);
  // o que sobrou vazio ganha a sua reação; texto que acabar não se repete, fica calado
  const T = { gaveta: [...(VAZIO[cap]?.gaveta || [])], resto: [...(VAZIO[cap]?.resto || [])] };
  for (const n of [...s.moveis.keys()].sort()) for (const a of s.moveis.get(n).abs) if (!a.itens && !a.fixa) a.vazio = VAZIO.proprio[`${cap}.${n}.${a.id}`] || T[a.jeito === 'gaveta' ? 'gaveta' : 'resto'].shift() || null;
  return r;
}

/** Móveis que o capítulo não tem e que dão lugar aos itens. Posição conferida com a planta do roteiro. */
function extras(ctx, cap) {
  for (const [id, faz, x, z, rot, op = {}] of MOVEIS[cap] || []) protege('extra ' + id, () => {
    const o = faz(ctx.pecas); o.userData.abreId = id; o.name = 'abre_' + id; Object.assign(o.userData, op.dados); o.position.set(x, 0, z); o.rotation.y = rot * Math.PI / 180;
    ctx.sala.add(o); o.updateMatrixWorld(true); if (o.userData.tam.y > .3) ctx.sala.caixa(o); // baixo como uma mala: não vira obstáculo
  });
}
export const abre = { regras, mobilia, vagas, distribui, limpa, get sala() { return sala; }, TABELA };
export default abre;
