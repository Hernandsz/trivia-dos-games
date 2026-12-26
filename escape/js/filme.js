/* FILMES (cutscenes) ─ como escrever um roteiro
═══════════════════════════════════════════════════════════════════════════════
import { filme } from '../filme.js';
filme.registra('id', {
  cenario: ctx => Group,        // cenário próprio. Sem isso (ou 'sala'), o filme acontece na sala atual
  fundo: '#0a0c12', neblina: ['#0a0c12', 4, 18],            // só com cenário próprio
  objetos: { porta: ctx => ctx.pecas.porta(), x: ctx => ctx.cena.getObjectByName('x') },  // apelidos para usar na linha
  atores: { ana: { nome:'Ana', cor:'#9fd0ff', pessoa:{…opções de pecas.pessoa}, em:[x,z] ou [x,y,z], vira:graus ou 'bia' ou [x,z],
                   pose:'senta', op:{alt:.45}, oculto:true, modelo: ctx => Group (no lugar de pecas.pessoa) } },
  luzes: { abajur: { tipo:'ponto|foco|sol|geral', cor, int, pos:[x,y,z], alvo:[x,y,z] ou 'ana', alcance, angulo:graus, borda:0..1, sombra:true, chao:cor (geral) },
           teto: { usa: ctx => luzQueJaExiste } },          // no máximo 4 pontuais e 1 com sombra
  dur: 30,                      // opcional; sem isso termina junto com o último comando
  barras: false,                // barras de cinema já começam na tela, a menos que seja false
  mantemMusica: true,           // não silencia a música do filme no fim
  aoFim: 'nome.da.acao' ou { acao:'nome', dados:{…} },   // o anfitrião chama uma vez só, vendo até o fim ou pulando
  exposicao: 1.1,               // só com cenário próprio
  titulo: 'Cena: …',            // com título, as falas vão para o caderno de todos quando a cena acaba
  passo: 10,                    // corpos em 10 quadros por segundo: gesto duro, sem maciez
  arruma(ctx) { … },            // depois de montar: ctx.ator('ana').partes.maoD.add(objeto)
  varia: true,                  // reconstrói a linha ao abrir, para ler o estado: linha(f, le) com le('chave', padrao). Fixe `dur`!
                                 // falas e textos das cenas do jogo ficam em filmes/_textos.js; a cena chama diz(f, id, le) no fim da linha
  linha(f, le, { reduzido }) { … }   // reduzido: a pessoa pediu menos sangue (só com `varia`)
                                //            // a linha do tempo, abaixo
});
filme.toca('id') → Promise (true ao acabar; false se já foi visto). Qualquer jogador chama; todos veem. { repete:true } para rever (não repete aoFim).

TEMPO  em segundos. O cursor diz quando o próximo comando começa. Nenhum comando move o cursor, exceto fala().
  f.em(4)   vai para 4 s        f.mais(1.5)  avança        f.apos(.5)  vai para o fim do último comando + 0,5        f.agora  lê o cursor
  Comandos do mesmo alvo e tipo precisam vir em ordem de tempo. De alvos diferentes, tanto faz.

PONTOS  onde se pede um ponto (de, ate, olha, alvo):
  [x,y,z] · 'ana' (olhos) · 'ana.pes' · 'ana.maoD' (junta) · 'mesa' (centro) · 'mesa.gaveta' (parte móvel ou nome) · t => [x,y,z]
  { de:'ana', frente:1.5, lado:.4, cima:1.6 }  relativo a quem está virado (cima conta do chão para atores)   { de:'mesa', mais:[0,1,0] }  soma no mundo

CÂMERA  cada plano é um corte e vale até o próximo.
  f.plano({ de, olha, fov:45 })                                    parado, seguindo o alvo se ele se mover
  f.plano({ de, ate, por:[p,…], olha, olhaAte, fov, fovAte, dur, curva })   travelling e aproximação (dur padrão: até o próximo plano)
    + mao:0..1 câmera na mão · rola, rolaAte: graus · passagem:1.2 desliza do plano anterior em vez de cortar
  f.foca('chave', { ang:25, cima:18, dist, aproxima:.3, gira:20, fov, dur })   enquadra objeto ou rosto pelo tamanho; ang 0 = de frente
  f.ombro('ana','bia', { lado:1 ou -1, dist })                       por cima do ombro de ana, olhando bia
  f.treme(forca, dur)

ATORES
  f.anda('ana', [x,z])  ou  f.anda('ana', { ate:[x,z], por:[[x,z],…], dur | vel | corre:true, vira:alvo ou graus ao chegar, desliza:true })
  f.vira('ana', graus | ponto | 'bia', dur)      f.olha('ana', ponto | null, dur)  só a cabeça, segue o alvo
  f.pose('ana', nome, { dur, alt })  fica até a próxima:  parado senta agacha ajoelha encolhe deita brucos cruza maosAtras cabisbaixo pensa segura telefone encosta escreve
  f.gesto('ana', nome, dur, op)      passa sozinho:       acena aponta{esq,cima} concorda nega explica desiste assusta pega{baixo} entrega bate gira procura ombros cobreRosto levanta
  f.mostra('ana')  f.some('ana')     também para objetos

OBJETOS   f.anima('porta.folha', { maisRot:[0,-95,0] }, dur, curva)   pos, rot (graus), esc: valor final · maisPos, maisRot: somado à posição original
LUZ       f.luz('abajur', 3 | { int, cor, pos, alvo }, dur)    f.pisca('abajur', dur, forca 0..1)
TEXTO     f.fala('ana','…', { dur, pausa:.3, nome:'???', off:true, pensa:true })  legenda e move o cursor até o fim dela
          f.legenda(…)  igual, sem mover o cursor      f.texto('…', { sub, estilo:'titulo'|'centro'|'lugar', dur, funde })
TELA      f.clareia(dur)  f.escurece(dur, cor)  f.barras(true|false, dur)     (se o primeiro comando for clareia, o filme abre escuro)
RUÍDO     f.ruido('[porta]', dur)   legenda de som, em itálico; convive com a fala
SOM       f.laco(nome, dur, { vol, tom })  som contínuo (vale também para quem entra no meio)
          f.som(nome, { vol, tom })  f.musica(nome|null)  f.ambiente(nome)     sons não tocam ao buscar um instante, só ao passar por ele
LIVRE     f.faz((k, t, ctx) => {…}, dur, curva)   roda em TODO quadro, com k preso em 0 antes e 1 depois. Escreva valores absolutos,
          calculados só de k e t (nada de somar, Math.random ou Date). ctx: { THREE, pecas, cena, obj(nome), ruido(t, semente) }
CURVAS    linear suave(padrão) entra sai forte quica passa, ou função k => k

REGRA DE OURO: a imagem é função só do instante. Por isso qualquer pessoa pode entrar no meio e ver o mesmo quadro que as outras.
Na sala atual, o filme devolve posição, giro, escala e luz do que mexeu ao acabar; mudança que fica é trabalho de aoFim.
Exemplo completo: filmes/demo.js. Conferir sem jogo: escape/test/filme/ (LEIA no topo de testa.mjs).

MONTAGEM (jogo.js)  filme.iniciar({motor,estado,rede,ui,audio}) uma vez (registra filmes/index.js sozinho) · filme.tocando → id|null · filme.on('inicio'|'fim', fn)
  filme.prepara(id) monta antes para não engasgar (só cenário próprio) · filme.vota() · filme.para() desliga tudo · filme.ajusta({reduzTremor})
═══════════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { compila, indice } from './filmes/_linha.js';
import { Palco } from './filmes/_palco.js';
import { Tela } from './filmes/_tela.js';
import { Sinc } from './filmes/_sinc.js';

const roteiros = new Map(), prontos = new Map(), ouve = { inicio: new Set(), fim: new Set() };
let d = null, sinc = null, passando = null, tremorOff = false, desenho = null, carga = Promise.resolve(), desliga = [];

const avisa = (ev, id) => { for (const f of [...ouve[ev]]) try { f({ id }); } catch (e) { console.error(e); } };
const desenha = m => typeof m?.mostraCena === 'function' || typeof m?.palco === 'function';
const daSala = id => { const c = roteiros.get(id)?.rot.cenario; return !c || c === 'sala'; };
const tremor = () => tremorOff || d?.motor?.ajustes?.reduzTremor || document.documentElement.classList.contains('calmo') || matchMedia('(prefers-reduced-motion: reduce)').matches ? .15 : 1;

/** Exibição de um roteiro: palco + tela + som. Também serve para conferir quadros sem jogo (ver exibe). */
class Exibicao {
  constructor(L, deps, aoVotar) {
    if (L.rot.varia) L = compila(L.id, L.rot, (k, p) => deps.estado?.get(k, p) ?? p, { reduzido: deps.pecas?.sangue === 'reduzido' });
    this.L = L; this.deps = deps; this.voltas = new Map(); const m = deps.motor;
    this.palco = prontos.get(L.id) || new Palco(L, { motor: m, pecas: deps.pecas, ctx: { estado: deps.estado } }); prontos.delete(L.id);
    // o motor desenha a cena do filme no lugar da dele; sem isso, uso canvas meu por cima
    this.noMotor = desenha(m); this.t = null; this.mus = this.amb = undefined;
    this.tela = new Tela(!this.noMotor, aoVotar);
    try { deps.audio?.prepara?.([...new Set([...L.sons, ...L.lacos].map(s => s.nome))])?.catch?.(() => {}); } catch { /* som é opcional */ }
    if (this.noMotor) this.poeNoMotor();
    else {
      const r = this.r = new THREE.WebGLRenderer({ canvas: this.tela.canvas, antialias: true, powerPreference: 'high-performance' });
      r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
    }
    const rd = this.noMotor ? m.renderer : this.r; if (rd && !this.palco.naSala) { this.rd = rd; this.expo = rd.toneMappingExposure; rd.toneMappingExposure = L.rot.exposicao ?? 1.1; }
  }
  poeNoMotor(tira) {
    const m = this.deps.motor, { cena, camera } = this.palco;
    if (m.mostraCena) m.mostraCena(tira ? null : cena, camera); else m.palco(tira ? null : { cena, camera });
  }
  quadro(t, som = true) {
    const w = innerWidth || 1, h = innerHeight || 1;
    this.palco.poe(t, w / h, tremor()); this.tela.poe(this.L, t);
    if (this.r) { if (this.w !== w || this.h !== h) { this.r.setSize(this.w = w, this.h = h, false); } this.r.render(this.palco.cena, this.palco.camera); }
    if (som) this.soa(t); this.t = t;
  }
  soa(t) {
    const a = this.deps.audio, L = this.L; if (!a) return; const de = this.t;
    // só o que o relógio atravessou agora; um salto (busca, aba que voltou) não despeja sons atrasados
    if (de == null ? t < .5 : t > de && t - de < .6) {
      const cruza = s => (de == null || s.t0 > de) && s.t0 <= t;
      try { for (const s of L.sons) if (cruza(s)) a.toca(s.nome, { ...s.op }); } catch (e) { console.warn(e); }
    }
    if (!document.hidden) for (const s of L.lacos) {
      const v = this.voltas.get(s), dentro = t >= s.t0 && t < s.t0 + s.dur;
      if (dentro && !v) this.voltas.set(s, a.toca(s.nome, { ...s.op, laco: true }) || {}); else if (!dentro && v) { v.para?.(.4); this.voltas.delete(s); }
    }
    const i = indice(L.musica, t), j = indice(L.ambiente, t);
    if (i >= 0 && L.musica[i].nome !== this.mus) a.musica?.(this.mus = L.musica[i].nome);
    if (j >= 0 && L.ambiente[j].nome !== this.amb) a.ambiente?.(this.amb = L.ambiente[j].nome);
  }
  fecha() {
    for (const v of this.voltas.values()) v.para?.(.3); if (this.rd) this.rd.toneMappingExposure = this.expo;
    if (this.noMotor) this.poeNoMotor(true);
    this.palco.desmonta(); this.tela.tira(); if (this.r) { this.r.dispose(); this.r.forceContextLoss(); }
    if (this.mus && !this.L.rot.mantemMusica) this.deps.audio?.musica?.(null);
  }
}

// falas da cena no caderno de cada um, com o id da cena; repetido não faz mal
function guarda(id) {
  let L = roteiros.get(id); if (!L?.rot.titulo || !d?.caderno) return;
  try { if (L.rot.varia) L = compila(id, L.rot, (k, p) => d.estado.get(k, p) ?? p); d.caderno.anexaDocumento({ id, titulo: L.rot.titulo, texto: L.falas.reduce((l, f) => { const u = l[l.length - 1]; if (u && u[0] === f.quem) u[1] += ' ' + f.texto; else l.push([f.quem, f.texto]); return l; }, []).map(([q, t]) => (q ? q + ': ' : '') + t).join('\n') }); } catch (e) { console.warn(e); }
}

function abre(a) {
  try { passando = { n: a.n, id: a.id, x: new Exibicao(roteiros.get(a.id), d, () => sinc.vota()) }; }
  catch (e) { console.error(`filme "${a.id}" não abriu`, e); passando = { n: a.n, id: a.id, x: null }; }
  if (passando.x) { d.motor?.trava?.('filme'); avisa('inicio', a.id); }
}
function fecha() {
  const p = passando; passando = null; if (!p?.x) return;
  try { p.x.fecha(); } catch (e) { console.error(e); } d.motor?.solta?.('filme'); avisa('fim', p.id);
}
function muda() {
  const a = sinc?.atual();
  if (passando && (!a || a.n !== passando.n)) fecha();
  // filme na sala espera o capítulo estar montado; o relógio segue, e quem abre depois cai no ponto certo
  if (a && !passando && sinc.tempo() != null && !(daSala(a.id) && 'capitulo' in (d.motor || {}) && !d.motor.capitulo)) abre(a);
  if (passando?.x) passando.x.tela.votos(sinc.placar());
}
function trocouCapitulo() { // a sala mudou por baixo: remonta sem avisar fim
  if (passando?.x) { try { passando.x.fecha(); } catch (e) { console.error(e); } d.motor.solta?.('filme'); passando = null; }
  muda();
}
function quadro() {
  const p = passando; if (!p?.x) return; const t = sinc.tempo(); if (t == null) return;
  try { p.x.quadro(t); p.erros = 0; } catch (e) { if (!p.erros) console.error(e); if ((p.erros = (p.erros || 0) + 1) > 30) { p.x.fecha(); p.x = null; d.motor?.solta?.('filme'); } }
}
function tecla(e) {
  if (!passando?.x || e.key === 'Escape' || /^F\d/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target?.closest?.('input,textarea,[contenteditable]')) return;
  if (e.code === 'KeyP' && !e.repeat) sinc.vota();
  if (e.target?.closest?.('#filme button') && ['Enter', ' ', 'Tab'].includes(e.key)) return;
  e.preventDefault(); e.stopImmediatePropagation();
}

export const filme = {
  registra(id, roteiro) {
    if (!/^[\w.-]{1,40}$/.test(id)) throw new Error('id de filme inválido');
    roteiros.set(id, compila(id, roteiro)); return filme;
  },
  iniciar(deps) {
    filme.para(); d = { ...deps }; const eu = d;
    carga = Promise.all([d.pecas || import('./pecas/index.js').then(m => { eu.pecas = m; }).catch(() => console.warn('filme: sem peças, uso boneco reserva')), import('./filmes/index.js').catch(e => console.error(e)), d.caderno || import('./caderno.js').then(m => { eu.caderno = m.caderno; }).catch(() => {})]).then(() => { if (d !== eu) return; sinc?.passo(); for (const id of roteiros.keys()) if (d.estado.get('filme.visto.' + id)) guarda(id); });
    sinc = new Sinc({
      estado: d.estado, rede: d.rede, perf: () => performance.now(), hora: () => Date.now(), oculto: () => document.hidden, muda,
      info: id => { const L = roteiros.get(id); return L ? { dur: L.dur, aoFim: L.rot.aoFim } : null; }
    });
    const ov = d.estado.on('*', (v, _, k) => { if (v === true && typeof k === 'string' && k.startsWith('filme.visto.')) guarda(k.slice(12)); });
    const rel = setInterval(() => sinc.passo(), 250); addEventListener('keydown', tecla, true);
    const vis = () => sinc.passo(); document.addEventListener('visibilitychange', vis);
    desliga = [() => ov?.(), () => clearInterval(rel), () => removeEventListener('keydown', tecla, true), () => document.removeEventListener('visibilitychange', vis)];
    if (desenha(d.motor)) for (const [ev, fn] of [['quadro', quadro], ['capitulo', trocouCapitulo]]) { const f = d.motor.on(ev, fn); if (typeof f === 'function') desliga.push(f); }
    else { const volta = () => { desenho = requestAnimationFrame(volta); quadro(); }; volta(); desliga.push(() => cancelAnimationFrame(desenho)); }
    sinc.passo(); return filme;
  },
  toca(id, op) { if (!sinc) { console.warn('filme.iniciar ainda não foi chamado'); return Promise.resolve(false); } return carga.then(() => sinc ? sinc.toca(id, op) : false); },
  prepara(id) { const L = roteiros.get(id); if (L?.rot.cenario && L.rot.cenario !== 'sala' && !prontos.has(id) && passando?.id !== id) prontos.set(id, new Palco(L, { motor: d?.motor, pecas: d?.pecas, ctx: { estado: d?.estado } })); },
  /** Põe no caderno as falas de todas as cenas que a partida já passou. */
  guardaVistos() { const eu = d; return carga?.then(() => { if (d === eu && d) for (const id of roteiros.keys()) if (d.estado.get('filme.visto.' + id)) guarda(id); }); },
  vota() { sinc?.vota(); },
  on(ev, fn) { ouve[ev].add(fn); return () => ouve[ev].delete(fn); },
  ajusta({ reduzTremor }) { tremorOff = !!reduzTremor; },
  para() { if (passando) fecha(); desliga.forEach(f => f()); desliga = []; sinc?.para(); sinc = null; for (const p of prontos.values()) p.desmonta(); prontos.clear(); },
  get tocando() { return passando?.x ? passando.id : null; },
  get tempo() { return passando ? sinc.tempo() : null; },
  duracao: id => roteiros.get(id)?.dur ?? null,
  lista: () => [...roteiros.keys()],
  /** Conferência sem jogo nem rede: devolve { quadro(t), fecha(), dur, r, palco }. */
  exibe(id, deps = {}) { const L = roteiros.get(id), x = new Exibicao(L, deps, () => {}); return { quadro: t => x.quadro(t, false), fecha: () => x.fecha(), dur: L.dur, r: x.r, palco: x.palco, L: x.L }; }
};
