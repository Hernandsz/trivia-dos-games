// Partes comuns aos capítulos 1 e 2: documentos do grupo, cadeado com pausa, falas no tempo da sala, desenhos dos símbolos.
import * as THREE from 'three';
import * as P from '../pecas/index.js';

/** estado.on só avisa mudanças: aqui o valor que já existe chega na hora, como inicial (remontar no meio, entrar depois) */
export function escuta(estado, k, f) { const off = estado.on(k, f), v = estado.get(k); if (v !== undefined && v !== null) f(v, undefined, k, true); return off; }

/* ───────── documentos ───────── */
const curto = id => id.split('.')[1];
const lidas = (E, cap, doc) => !!E.get(`${cap}.lido.${curto(doc.id)}`);
/** regra cN.lido {id}: vale para o grupo inteiro */
export function regraDocs(estado, cap, docs) {
  estado.regra(`${cap}.lido`, (d, _, E) => { const x = docs.find(q => q.id === d?.id || curto(q.id) === d?.id); if (x) E.set(`${cap}.lido.${curto(x.id)}`, true); });
}
/** marca todos como do grupo (fim do capítulo) */
export const recolhe = (E, cap, docs) => { for (const d of docs) E.set(`${cap}.lido.${curto(d.id)}`, true); };
export const anexa = (ctx, d) => { try { ctx.caderno?.anexaDocumento?.({ id: d.id, titulo: d.titulo, texto: d.texto }); } catch (e) { console.warn(e); } };
/** no monta: guarda no caderno de cada um o que o grupo já leu e o que for lendo; anteriores = documentos dos capítulos já passados */
export function ligaDocs(ctx, cap, docs, anteriores = []) {
  for (const d of anteriores) anexa(ctx, d);
  for (const d of docs) if (lidas(ctx.estado, cap, d)) anexa(ctx, d);
  const pre = `${cap}.lido.`;
  return ctx.estado.on('*', (v, _, k) => { if (v && typeof k === 'string' && k.startsWith(pre)) { const d = docs.find(q => curto(q.id) === k.slice(pre.length)); if (d) anexa(ctx, d); } });
}
/** abre o documento na tela; imagens = canvases antes do texto */
export function leDoc(ctx, cap, docs, id, { imagens = [] } = {}) {
  const d = docs.find(q => q.id === id); if (!d) return Promise.resolve();
  ctx.estado.acao(`${cap}.lido`, { id }); ctx.audio?.toca?.('papel');
  return ctx.ui.le({ id, titulo: d.titulo, estilo: d.estilo, paginas: [...imagens, ...[].concat(d.texto)] });
}

/* ───────── cadeados ───────── */
export function regraTenta(estado, cap, alvo, certo, { pode, abre } = {}) {
  const k = `${cap}.${alvo}`;
  estado.regra(`${k}.tenta`, (d, _, E) => {
    if (E.get(k) || (pode && !pode(E))) return;
    if ((E.get(k + '.pausa') || 0) > E.agora()) return E.evento(`${cap}.erro`, { alvo, pausa: true });
    if (String(d?.valor).slice(0, 40) === certo) { E.set(k, true); abre?.(E); return; }
    const n = (E.get(k + '.erros') || 0) + 1; E.set(k + '.erros', n); if (n % 3 === 0) E.set(k + '.pausa', E.agora() + 10000);
    E.evento(`${cap}.erro`, { alvo });
  });
}

/* ───────── falas gravadas, no mesmo ponto para todos ───────── */
export const duraFala = s => Math.max(1700, s.replace(/\[[^\]]*\]/g, '').trim().length * 62 + 900);
/** {quem, linhas, chave}: toca as linhas a partir da hora guardada em `chave` */
export function falas(ctx, { quem, linhas, chave, som, fita = false, aoAcabar }) {
  const { estado, ui, audio } = ctx, ini = []; let t = 600; for (const l of linhas) { ini.push(t); t += duraFala(l); }
  let feito = -1, tira = null, para = null, de = null;
  const parou = () => { tira?.(); tira = null; para?.para?.(); para = null; };
  return {
    total: t,
    get tocando() { const e = estado.get(chave); return !!e && estado.agora() - e < t; },
    quadro() {
      const em = estado.get(chave); if (!em) return; if (em !== de) { parou(); de = em; feito = -1; }
      const q = estado.agora() - em; if (q >= t) { if (para) { parou(); if (fita) audio?.toca?.('fita.para', { pos: som }); aoAcabar?.(); } return; }
      if (!para && q > -500) { if (fita) audio?.toca?.('fita.aperta', { pos: som }); para = (fita && audio?.toca?.('fita.chiado', { laco: true, pos: som, vol: .5 })) || { para() {} }; }
      let i = -1; while (i + 1 < ini.length && ini[i + 1] <= q) i++;
      if (i === feito || i < 0) return; const pulou = i - feito > 1 && feito >= 0; feito = i; tira?.();
      const resta = duraFala(linhas[i]) - (q - ini[i]); if (resta < 500 && pulou) return;
      tira = ui.legenda(quem, linhas[i], resta);
      if (/\[tec\]/.test(linhas[i])) setTimeout(() => audio?.toca?.('interruptor', { vol: .9, pos: som }), Math.max(0, resta - 500));
    },
    para: parou,
  };
}

/* ───────── momentos de medo (10-tom18.md) ───────── */
/** regra cN.medo {nome}: só com o gatilho verdadeiro, uma vez, e com 60 s entre dois momentos */
export function regraMedo(estado, cap, gatilhos) {
  estado.regra(`${cap}.medo`, (d, _, E) => {
    const n = d?.nome; if (typeof n !== 'string' || !Object.hasOwn(gatilhos, n) || E.get(`${cap}.medo.${n}`) || !gatilhos[n](E)) return;
    for (const o of Object.keys(gatilhos)) if (E.agora() - (E.get(`${cap}.medo.${o}`) || -1e9) < 60000) return;
    E.set(`${cap}.medo.${n}`, E.agora());
  });
}
export const livre = ctx => { const m = ctx.motor; return !m.focado && !m.inspecionando && !m.jogador.travado && !ctx.filme?.tocando && !ctx.caderno?.aberto && !document.querySelector('.folha,.leitor'); };
/**
 * lista: [{nome, pronto():bool, espera (ms de pronto), faz({tarde, ocupado, vol})}]. Devolve {quadro(dt), para()}.
 * tarde = já passou: mostre só o resultado, sem som. ocupado = só som baixo e legenda.
 */
export function medos(ctx, cap, lista) {
  const { estado } = ctx, tempo = new Map(); let r = 0;
  const desl = lista.map(m => escuta(estado, `${cap}.medo.${m.nome}`, (v, antes, k, inicial) => { if (!v || (antes && !inicial)) return; const tarde = !!inicial || estado.agora() - v > 10000, ocupado = !livre(ctx); m.faz({ tarde, ocupado, vol: ocupado ? .4 : 1 }); }));
  return {
    quadro(dt) {
      if ((r += dt) < .25) return; const p = r; r = 0;
      for (const m of lista) { if (estado.get(`${cap}.medo.${m.nome}`)) continue; if (!m.pronto()) { tempo.set(m.nome, 0); continue; } const t = (tempo.get(m.nome) || 0) + p * 1000; tempo.set(m.nome, t); if (t >= m.espera && livre(ctx)) { tempo.set(m.nome, m.espera - 2000); estado.acao(`${cap}.medo`, { nome: m.nome }); } }
    },
    para() { desl.forEach(f => f?.()); },
  };
}
/** fala do próprio jogador: legenda sem nome */
export const comenta = (ctx, s, ms) => ctx.ui.legenda('', s, ms || Math.max(2600, s.length * 65));

/* ───────── fim do capítulo ───────── */
/** toca a cena e segue. A cena também pode chamar jogo.proximo em aoFim: repetido não faz mal. */
export async function encerra(ctx, cap, cena, textoRecolhe) {
  await null; const t = performance.now(); if (textoRecolhe) ctx.ui.aviso(textoRecolhe, 4000);
  try { await ctx.filme?.toca?.(cena); } catch (e) { console.warn(e); }
  if (performance.now() - t < 1500) await new Promise(r => setTimeout(r, 3000)); // cena ainda não existe: dá tempo de ver a porta
  ctx.estado.acao('jogo.proximo', { de: cap });
}
/** lugares de entrada do roteiro para o 2º jogador em diante */
export function entradas(ctx, cap, lugares) {
  ctx.motor.on('capitulo', id => { if (id !== cap) return; const l = ctx.rede?.jogadores?.() || [], i = l.findIndex(j => j.id === ctx.rede.eu), p = lugares[i - 1]; if (i > 0 && p) ctx.motor.jogador.teleporta(p[0], 0, p[1], 0); });
}

/* ───────── cena ───────── */
export const G = g => g * Math.PI / 180;
export const novo = P.novoCanvas;
/** posiciona (x, z, graus, y) e devolve a peça */
export const poe = (o, x, z, rot = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = G(rot); return o; };
/** móvel que não abre: vira geometria parada, para poder juntar */
export const parado = o => { o.traverse(q => { delete q.userData.movel; }); return o; };
export const some = (o, v) => { o.traverse(q => { if (q.isMesh) { q.castShadow = v && q.castShadow; } }); return o; };
export const semSombra = o => { o.traverse(q => { if (q.isMesh) q.castShadow = false; }); return o; };
export function luzPonto(cor, forca, alcance, x, y, z, sombra = false, queda = 1.7) {
  const l = new THREE.PointLight(cor, forca, alcance, queda); l.position.set(x, y, z);
  if (sombra) { l.castShadow = true; l.shadow.bias = -.003; l.shadow.normalBias = .03; l.shadow.radius = 3; l.shadow.camera.near = .12; l.shadow.camera.far = alcance; l.shadow.mapSize.set(1024, 1024); }
  return l;
}
export function plano(canvas, w, h, { basico = false, alfa = false, cor = 0xffffff, dupla = false, nitido = true } = {}) {
  const t = P.texturaDe(canvas); if (!nitido) t.magFilter = THREE.NearestFilter; const o = { map: t, color: cor, side: dupla ? THREE.DoubleSide : THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }; if (alfa) { o.transparent = true; o.depthWrite = false; }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basico ? new THREE.MeshBasicMaterial(o) : new THREE.MeshStandardMaterial({ ...o, roughness: .9 })); m.receiveShadow = !basico; m.userData.solto = true; return m;
}
/** esconde os avatares enquanto uma imagem própria é feita */
export function semAmigos(motor, fn) {
  const s = []; for (const o of motor.cena.children) if (o.userData.motor) for (const q of o.children) if (!q.isLight && q.visible && q.type !== 'Object3D') { s.push(q); q.visible = false; }
  try { return fn(); } finally { for (const q of s) q.visible = true; }
}
/** desenha a sala num alvo próprio sem mexer no que o motor deixou */
export function desenhaEm(motor, alvo, camera, cena = motor.cena) {
  const r = motor.renderer; if (!r || r.getContext().isContextLost()) return false;
  const antes = r.getRenderTarget(), ac = r.autoClear; cena.updateMatrixWorld(true); r.shadowMap.needsUpdate = true; r.autoClear = true;
  try { r.setRenderTarget(alvo); r.render(cena, camera); } finally { r.setRenderTarget(antes); r.autoClear = ac; r.shadowMap.needsUpdate = true; } return true;
}

/* ───────── desenhos: símbolos e bichos, na caixa -1..1 ───────── */
export const SIMBOLOS = ['estrela', 'sino', 'lua', 'folha', 'sol', 'chave'];
const FIG = {
  estrela: x => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .4 : .98; x.lineTo(Math.cos(a) * r, Math.sin(a) * r + .06); } x.closePath(); x.fill(); },
  sino: x => { x.beginPath(); x.moveTo(-.8, .56); x.quadraticCurveTo(-.5, .3, -.5, -.2); x.bezierCurveTo(-.5, -.95, .5, -.95, .5, -.2); x.quadraticCurveTo(.5, .3, .8, .56); x.closePath(); x.fill(); x.beginPath(); x.arc(0, .72, .2, 0, 7); x.fill(); x.beginPath(); x.arc(0, -.8, .14, 0, 7); x.fill(); },
  lua: x => { x.beginPath(); x.arc(-.05, 0, .9, Math.PI * .32, Math.PI * 1.68); x.arc(.36, 0, .72, Math.PI * 1.6, Math.PI * .4, true); x.closePath(); x.fill(); },
  folha: (x, f) => { x.save(); x.rotate(.6); x.beginPath(); x.moveTo(0, -1); x.bezierCurveTo(.85, -.45, .7, .5, 0, .75); x.bezierCurveTo(-.7, .5, -.85, -.45, 0, -1); x.fill(); x.lineWidth = .14; x.beginPath(); x.moveTo(0, .6); x.lineTo(0, 1.05); x.stroke(); x.strokeStyle = f; x.lineWidth = .09; x.beginPath(); x.moveTo(0, .7); x.lineTo(0, -.7); for (const y of [-.25, .1, .42]) { x.moveTo(-.38, y - .22); x.lineTo(0, y); x.lineTo(.38, y - .22); } x.stroke(); x.restore(); },
  sol: x => { x.beginPath(); x.arc(0, 0, .46, 0, 7); x.fill(); for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.beginPath(); x.moveTo(-.16, -.58); x.lineTo(0, -1); x.lineTo(.16, -.58); x.fill(); x.restore(); } },
  chave: x => { x.lineWidth = .2; x.beginPath(); x.arc(0, -.55, .33, 0, 7); x.stroke(); x.fillRect(-.1, -.25, .2, 1.2); x.fillRect(.05, .42, .38, .17); x.fillRect(.05, .74, .3, .17); },
  // bichos: silhueta com olho e poucos traços
  coruja: (x, f) => { x.beginPath(); x.moveTo(-.55, -.55); x.lineTo(-.62, -.98); x.lineTo(-.2, -.76); x.lineTo(.2, -.76); x.lineTo(.62, -.98); x.lineTo(.55, -.55); x.bezierCurveTo(.85, .2, .6, .85, 0, .85); x.bezierCurveTo(-.6, .85, -.85, .2, -.55, -.55); x.fill(); x.fillRect(-.35, .8, .12, .2); x.fillRect(.23, .8, .12, .2); const k = x.fillStyle; for (const s of [-1, 1]) { x.fillStyle = f; x.beginPath(); x.arc(s * .27, -.38, .23, 0, 7); x.fill(); x.fillStyle = k; x.beginPath(); x.arc(s * .27, -.38, .1, 0, 7); x.fill(); } x.fillStyle = f; x.beginPath(); x.moveTo(-.09, -.2); x.lineTo(.09, -.2); x.lineTo(0, .02); x.fill(); x.strokeStyle = f; x.lineWidth = .07; for (const y of [.25, .48]) { x.beginPath(); for (let i = -2; i < 3; i++) { x.moveTo(i * .16 - .08, y); x.lineTo(i * .16, y + .1); x.lineTo(i * .16 + .08, y); } x.stroke(); } x.fillStyle = k; },
  galo: (x, f) => { x.beginPath(); x.moveTo(.35, -.5); x.bezierCurveTo(.5, 0, .4, .5, -.05, .55); x.bezierCurveTo(-.5, .55, -.6, .2, -.55, -.05); x.bezierCurveTo(-.2, .15, .05, -.1, .1, -.5); x.fill(); for (const [a, b] of [[-.95, -.6], [-1, -.2], [-.75, -.85]]) { x.beginPath(); x.moveTo(-.3, .25); x.quadraticCurveTo(a, b + .2, a, b); x.quadraticCurveTo(a + .35, b, -.35, -.02); x.fill(); } x.beginPath(); x.arc(.24, -.55, .2, 0, 7); x.fill(); for (const [a, b] of [[.1, -.8], [.25, -.86], [.4, -.77]]) { x.beginPath(); x.arc(a, b, .1, 0, 7); x.fill(); } x.beginPath(); x.moveTo(.42, -.62); x.lineTo(.7, -.5); x.lineTo(.42, -.44); x.fill(); x.beginPath(); x.ellipse(.42, -.3, .07, .13, 0, 0, 7); x.fill(); x.lineWidth = .07; x.beginPath(); for (const a of [-.12, .1]) { x.moveTo(a, .5); x.lineTo(a, .92); x.lineTo(a + .2, .92); } x.stroke(); const k = x.fillStyle; x.fillStyle = f; x.beginPath(); x.arc(.27, -.58, .055, 0, 7); x.fill(); x.fillStyle = k; },
  baleia: (x, f) => { x.beginPath(); x.moveTo(-.95, .1); x.bezierCurveTo(-.9, -.55, .1, -.55, .4, .05); x.quadraticCurveTo(.6, .25, .72, -.1); x.quadraticCurveTo(.5, -.35, .55, -.5); x.quadraticCurveTo(.75, -.5, .82, -.28); x.quadraticCurveTo(.92, -.5, 1.05, -.42); x.quadraticCurveTo(1.05, -.2, .88, -.08); x.bezierCurveTo(.85, .5, .4, .65, -.2, .62); x.bezierCurveTo(-.7, .6, -.95, .45, -.95, .1); x.fill(); x.lineWidth = .08; x.beginPath(); x.moveTo(-.4, -.45); x.lineTo(-.4, -.68); x.quadraticCurveTo(-.45, -.92, -.68, -.82); x.moveTo(-.4, -.68); x.quadraticCurveTo(-.35, -.92, -.12, -.82); x.stroke(); x.strokeStyle = f; x.beginPath(); x.moveTo(-.9, .28); x.quadraticCurveTo(-.5, .42, -.2, .2); x.stroke(); const k = x.fillStyle; x.fillStyle = f; x.beginPath(); x.arc(-.45, -.02, .07, 0, 7); x.fill(); x.fillStyle = k; },
  gato: (x, f) => { x.beginPath(); x.moveTo(-.38, -.35); x.lineTo(-.4, -.95); x.lineTo(-.1, -.7); x.lineTo(.12, -.7); x.lineTo(.4, -.95); x.lineTo(.38, -.35); x.quadraticCurveTo(.3, -.12, .2, -.08); x.bezierCurveTo(.55, .2, .5, .9, .45, .92); x.lineTo(-.45, .92); x.bezierCurveTo(-.5, .9, -.55, .2, -.2, -.08); x.quadraticCurveTo(-.3, -.12, -.38, -.35); x.fill(); x.lineWidth = .15; x.beginPath(); x.moveTo(.4, .85); x.bezierCurveTo(1, .85, .95, .3, .7, .1); x.stroke(); const k = x.fillStyle; x.fillStyle = f; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * .16, -.45, .07, .09, 0, 0, 7); x.fill(); } x.strokeStyle = f; x.lineWidth = .04; x.beginPath(); for (const s of [-1, 1]) for (const y of [-.3, -.22]) { x.moveTo(s * .08, -.27); x.lineTo(s * .36, y); } x.moveTo(0, .4); x.lineTo(0, .9); x.stroke(); x.fillStyle = k; },
  cachorro: (x, f) => { x.beginPath(); x.moveTo(-.6, -.15); x.lineTo(.3, -.15); x.lineTo(.3, -.45); x.quadraticCurveTo(.4, -.7, .65, -.62); x.lineTo(.98, -.4); x.lineTo(.95, -.2); x.lineTo(.6, -.16); x.lineTo(.55, .35); x.lineTo(.55, .85); x.lineTo(.35, .85); x.lineTo(.32, .35); x.lineTo(-.4, .35); x.lineTo(-.42, .85); x.lineTo(-.62, .85); x.lineTo(-.65, .2); x.closePath(); x.fill(); x.beginPath(); x.ellipse(.38, -.35, .13, .26, .25, 0, 7); x.fill(); x.lineWidth = .13; x.beginPath(); x.moveTo(-.6, -.05); x.quadraticCurveTo(-.92, -.2, -.85, -.6); x.stroke(); const k = x.fillStyle; x.strokeStyle = f; x.lineWidth = .05; x.beginPath(); x.ellipse(.38, -.35, .13, .26, .25, -.8, 2.6); x.stroke(); x.fillStyle = f; x.beginPath(); x.arc(.66, -.45, .055, 0, 7); x.fill(); x.fillStyle = k; },
  peixe: (x, f) => { x.beginPath(); x.moveTo(-.9, 0); x.bezierCurveTo(-.5, -.7, .3, -.6, .55, -.05); x.lineTo(.98, -.45); x.lineTo(.88, 0); x.lineTo(.98, .45); x.lineTo(.55, .05); x.bezierCurveTo(.3, .6, -.5, .7, -.9, 0); x.fill(); x.beginPath(); x.moveTo(-.3, -.4); x.lineTo(.1, -.8); x.lineTo(.25, -.35); x.fill(); const k = x.fillStyle; x.strokeStyle = f; x.lineWidth = .07; x.beginPath(); x.arc(-.75, 0, .38, -.8, .8); x.stroke(); for (const a of [-.1, .15]) { x.beginPath(); x.arc(a - .2, 0, .25, -.9, .9); x.stroke(); } x.fillStyle = f; x.beginPath(); x.arc(-.6, -.12, .07, 0, 7); x.fill(); x.fillStyle = k; },
};
/** desenha a figura centrada em (cx,cy) com meia-altura r; cor da tinta e do fundo (para os vazados) */
export function figura(x, nome, cx, cy, r, tinta, fundo) { x.save(); x.translate(cx, cy); x.scale(r, r); x.fillStyle = x.strokeStyle = tinta; x.lineCap = x.lineJoin = 'round'; FIG[nome](x, fundo); x.restore(); }
export { THREE, P };
