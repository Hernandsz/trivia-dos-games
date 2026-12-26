// itens/base.js: pegar, carregar, usar, largar, arremessar e empilhar itens de brincadeira, iguais para todo o grupo.
//
// ═══ PARA QUEM MODELA UM ITEM ════════════════════════════════════════════════════════════
// { id:'l2_nome', nome, desc, lugares:[...], tam:{x,y,z}, peso:'leve'|'medio'|'pesado', verbo:'Apertar',
//   cria(pecas,THREE) -> Group      origem na BASE, no centro; frente +Z; metros; use pecas.Obra. Partes móveis: o.parte(...)
//   usa(ctx,item,{quem,eu,n})       roda em TODOS os computadores quando alguém clica com o item na mão. n = usos anteriores, igual em todos
//   quadro(dt,item,ctx)             todo quadro, mesmo antes do primeiro uso, com o item visível e a menos de 9 m
//   estado:{...}                    valores iniciais que o grupo compartilha (JSON pequeno); leia em item.estado, troque com ctx.muda
//   aoMudar(ctx,item,estado,inicial)  o estado mudou (ou acabou de carregar: inicial=true, mostre pronto, sem som nem animação)
//   aoLigar(ctx,item,ligado,inicial)  par de ctx.liga()
//   aoVestir(ctx,item,parte|null,inicial)  vestiu ou tirou. ctx.eu diz se é no seu corpo. Bom lugar para ctx.tela
//   aoPegar(ctx,item)   aoCair(ctx,item,forca)   também em todos os computadores
//   veste:{parte,pos,rot,esc}       como fica no corpo (ver ctx.veste)
//   mao:{pos:[x,y,z],rot:[x,y,z]}   posição na frente da câmera (x direita, y cima, z negativo = longe). O padrão costuma servir
//   maoAmigo:{pos,rot,esc}          posição na mão do amigo (raro precisar)
//   descanso:{rot:[x,y,z],alt}      como fica parado, se não for em pé; alt = altura nessa posição
//   quica:0..1  somBate:'nome'  tomBate:semitons  fragil:true  corCaco:'#hex'   fragil quebra em queda forte e volta inteiro ao lugar em 1 min
//   pausa:250                       ms mínimos entre dois usos
//   fixo:true                       não sai do lugar: E usa direto
//   risco:{pinta(g,n,sorte)}        desenho próprio para ctx.desenha: canvas g de n×n, fundo transparente
// }
// O `ctx` de usa/quadro/aoXxx tem tudo do ctx do capítulo (motor, estado, rede, pecas, audio, ui, sala, THREE) e mais:
//   ctx.eu                          true só no computador de quem usou (em quadro e aoXxx: de quem está com o item)
//   ctx.quem                        id de quem usou
//   ctx.sorte()                     0..1, IGUAL em todos os computadores para o mesmo uso. Não use Math.random em usa()
//   ctx.som(nome,{vol,tom,atraso,laco}) -> alça {para(seg),volume(v)}   sai do item. laco:true toca até ctx.calaSom() ou desligar.
//                                   Som que é pista no jogo (telefone, rádio, badalada, fita, cadeado, enigma...) é recusado.
//   ctx.calaSom(nome?)              para os laços deste item
//   ctx.particulas({quantas=12,cor='#ccc'|[...],vel=1,abre=.6,dura=.8,tam=.012,gravidade=6,dir=[0,1,0],pos=[0,0,0]})
//                                   dir e pos no espaço do item, a partir do CENTRO dele. gravidade negativa sobe (bolha, fumaça)
//   ctx.legenda(texto,{quem=item.nome,ms,soEu=false})   fala ou ruído em texto; só para quem está perto e livre. quem:null = pensamento.
//                                   Nunca cobre fala da história. ctx.ui.legenda passa pelo mesmo filtro
//   ctx.veste(parte?)               põe no corpo de quem usou, ou tira. parte: 'cabeca'|'rosto'|'pescoco'|'peito'|'costas'. A mão fica livre;
//                                   tecla X tira. Quem veste não vê o objeto (use ctx.tela); os amigos veem.
//                                   veste.pos parte do lugar natural da parte; veste.rot em radianos; frente do corpo = +Z
//   ctx.noCorpo(parte,objeto3D,ms)  gruda um enfeite no corpo de quem usou, visto pelos amigos (também 'maoE','maoD'). Some sozinho
//   ctx.tela({cor,forca=.7,fundo,filtro,mistura,desenha(g,w,h,t),ms,entra=200,sai=400}) -> {forca(v),tira()}
//                                   efeito na tela SÓ de quem usou. fundo = gradiente CSS; filtro = 'blur(2px)'...; desenha pinta um canvas
//                                   de 256×144 com pixel aparente. Some ao largar ou tirar o item, e durante leitura, painel e cena
//   ctx.desenha({forma='risco',cor='#222222',tam=.12}) -> bool   marca a superfície que a pessoa mira (até 2,2 m), para todos (24 por sala).
//                                   forma: ponto|risco|x|coracao|estrela|carimbo, ou a do item (def.risco). Recusa papel, pista, enigma e móvel
//   ctx.liga(bool?)                 liga, desliga ou alterna. Chama aoLigar em todos; quem entra depois recebe ligado
//   ctx.muda({chave:valor})         troca o estado do item; só o computador de quem usou envia
//   ctx.anima(ms,fn(k 0..1),fim?)   animação; para sozinha se o item sair de cena
//   ctx.espera(ms,fn)               idem, cronômetro
//   ctx.sacode(ms=300,forca=.01)    treme o objeto
//   ctx.parte(nome)                 userData.partes[nome]   (pecas.move(ctx.parte('tampa'),k))
//   ctx.distancia()                 metros entre você e o item
// O `item`: id, nome, def, obj (centro do item), modelo (o Group de cria), dono, comigo, ligado, vestido, estado, usos,
//   pega() larga() arremessa() usa() inspeciona() casa()
//
// ═══ PARA QUEM MONTA MÓVEL E CAPÍTULO ════════════════════════════════════════════════════
//   regras(estado)                  registre no CARREGAMENTO do jogo (junto das regras dos capítulos), em todos os jogadores
//   poe(ctx,item,{pos,rotY=0,pai}) -> alça    pos = base do item, no espaço de `pai` (gaveta, prateleira) ou da sala. Durante monta(), na
//                                   mesma ordem em todos. O item anda junto com o pai. alça.tira() remove só aqui. Item com defeito: avisa e devolve null
//   apoio(ctx,nome,obj)             parte móvel onde se pode largar coisas (gaveta sem item). O pai de poe já entra sozinho
//   evita(ctx,{x0,y0,z0,x1,y1,z1})  nada de brincadeira descansa ali. Imagem e o que tiver userData.pista, .enigma ou .importante já são evitados
//   calma(ms)                       segura arremesso, legenda e uso: chame num momento de terror ou de história
//   libera()                        ao desmontar. O que estiver na mão volta ao lugar
//   alcas()                         itens da sala
// Controles: E pega e larga (onde a mira aponta: serve para empilhar), Z larga mesmo mirando numa porta, clique usa, botão direito arremessa,
// roda gira, R vê de perto, X tira do corpo.
//
// REDE: a posse, o descanso e o voo moram em `estado` (chave it.<id>), então disputa, queda do dono, troca de anfitrião e entrada
// tardia saem de graça e quem age vê na hora. Usos vão por rede.diz; o giro na mão, por rede.rapido.
//   it.<id> = {d:dono|null, v:parte vestida, p:[x,y,z] centro, q:[x,y,z,w], a:apoio, f:voo, e:estado, b:quebrado, n:versão}. Sem p: no lugar.
// Não importa three: tudo vem do ctx.

const lim = (v, a, b) => Math.min(b, Math.max(a, v)), agora = () => performance.now();
const VEL = { leve: 7, medio: 5.4, pesado: 3.6 }, QUICA = { leve: .36, medio: .2, pesado: .06 }, G = 9.8, H = .045, ALCANCE = 2.1;
const PARTES = ['cabeca', 'rosto', 'pescoco', 'peito', 'costas'], PISTA = /^(enigma|descoberta|dica|susto|erro|relogio\.|telefone|porta\.(bate|destranca)|alarme|radio|fita|tec$|cofre|cadeado|chave|caderno|passo|camera|coracao|nota\.piano|sirene)/;
const idOk = x => typeof x === 'string' && /^[a-z0-9_]{2,40}$/i.test(x), nums = (a, n, m = 500) => Array.isArray(a) && a.length === n && a.every(x => Number.isFinite(x) && Math.abs(x) <= m);
const arr = (v, c = 1000) => v.map(x => Math.round(x * c) / c), sorteio = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const erros = new Set(); function protege(onde, fn, ...a) { try { return fn?.(...a); } catch (e) { const c = onde + e?.message; if (!erros.has(c)) { erros.add(c); console.error('[itens] ' + onde, e); } } }

// ─── regras do estado ────────────────────────────────────────────────────────────────────
const comRegras = new WeakSet();
export function regras(estado) {
  if (!estado?.regra || comRegras.has(estado)) return; comRegras.add(estado);
  const K = id => 'it.' + id, vivo = (E, j) => E.jogadores().some(x => x.id === j && x.vivo !== false);
  const maos = (E, j) => E.get('itm.' + j) || {}, limpa = (E, j, id) => { if (!j) return; const m = maos(E, j); if (m.m === id) m.m = null; if (m.v === id) m.v = null; if (m.m || m.v) E.set('itm.' + j, m); else E.apaga('itm.' + j); };
  const grava = (E, id, c) => { c.n = (c.n || 0) + 1; E.set(K(id), c); };
  const parado = (c, d) => { delete c.f; c.d = null; c.v = null; if (nums(d.p, 3) && nums(d.q, 4, 1.01)) { c.p = arr(d.p); c.q = arr(d.q); c.a = typeof d.a === 'string' && d.a.length < 50 ? d.a : null; } else { delete c.p; delete c.q; delete c.a; } };
  const r = (nome, f) => estado.regra('it.' + nome, (d, de, E) => { if (d && idOk(d.id)) f(d, de, E, E.get(K(d.id)) || {}); });
  r('pega', (d, de, E, c) => {
    if (!de || c.b || (c.d && c.d !== de && vivo(E, c.d)) || (c.d === de && !c.v && !c.f)) return; const m = maos(E, de);
    if (m.m && m.m !== d.id && E.get(K(m.m))?.d === de) return; if (c.d && c.d !== de) limpa(E, c.d, d.id);
    m.m = d.id; if (m.v === d.id) m.v = null; E.set('itm.' + de, m); c.d = de; c.v = null; delete c.f; delete c.p; delete c.q; delete c.a; grava(E, d.id, c);
  });
  r('veste', (d, de, E, c) => {
    if (c.d !== de || c.f || !PARTES.includes(d.v)) return; const m = maos(E, de);
    if (m.v && m.v !== d.id) { const o = E.get(K(m.v)); if (o?.d === de) { parado(o, d); grava(E, m.v, o); } }
    if (m.m === d.id) m.m = null; m.v = d.id; E.set('itm.' + de, m); c.v = d.v; grava(E, d.id, c);
  });
  r('voa', (d, de, E, c) => {
    if (!de || c.b || (c.d && c.d !== de) || !nums(d.p, 3) || !nums(d.v, 3, 14) || !nums(d.q, 4, 1.01) || !nums(d.w, 3, 20)) return;
    limpa(E, de, d.id); c.d = de; c.v = null; delete c.p; delete c.q; delete c.a; c.f = { p: arr(d.p), v: arr(d.v), q: arr(d.q), w: arr(d.w) }; grava(E, d.id, c);
  });
  r('poe', (d, de, E, c) => { if (c.b || !de || c.d !== de) return; limpa(E, de, d.id); parado(c, d); grava(E, d.id, c); });
  r('solta', (d, de, E, c) => { if (!c.d || c.d !== d.de || vivo(E, c.d)) return; limpa(E, c.d, d.id); parado(c, d); grava(E, d.id, c); }); // quem segurava caiu
  r('casa', (d, de, E, c) => { if (c.d && c.d !== de && vivo(E, c.d)) return; limpa(E, c.d, d.id); E.apaga(K(d.id)); });
  r('muda', (d, de, E, c) => { if ((c.d && c.d !== de) || c.b || !d.e || typeof d.e !== 'object' || Array.isArray(d.e)) return; const e = { ...c.e, ...d.e }; if (JSON.stringify(e).length > 800) return; c.e = e; grava(E, d.id, c); });
  r('quebra', (d, de, E, c) => { if (c.b || (c.d && c.d !== de)) return; limpa(E, c.d, d.id); grava(E, d.id, { b: 1, n: c.n }); E.depois('itb.' + d.id, 60000, 'it.casa', { id: d.id }); });
  r('risca', (d, de, E) => {
    if (typeof d.cap !== 'string' || d.cap.length > 24 || !nums(d.p, 3) || !nums(d.r, 3, 1.01) || !Number.isFinite(d.g) || !(d.t > .01 && d.t < .6) || !/^#[0-9a-f]{6}$/i.test(d.c) || !/^[a-z]{1,12}$/.test(d.o) || !Number.isInteger(d.s)) return;
    const k = 'itr.' + d.cap, l = E.get(k) || []; l.push({ i: d.id, p: arr(d.p), r: arr(d.r), g: Math.round(d.g * 100) / 100, t: Math.round(d.t * 1000) / 1000, c: d.c, o: d.o, s: d.s }); E.set(k, l.slice(-24));
  });
}

// ─── sala ────────────────────────────────────────────────────────────────────────────────
let S = null, calmaAte = 0;
export const alcas = () => S ? [...S.itens.values()] : [];
export function calma(ms = 4000) { calmaAte = Math.max(calmaAte, agora() + ms); }
const eu = () => S.ctx.rede?.eu ?? 'eu', acao = (n, d) => protege('ação', () => S.ctx.estado.acao('it.' + n, d)), le = id => S.ctx.estado.get('it.' + id) || {};
const livre = () => !!S && !S.motor.jogador.travado && !S.ctx.ui?.aberta && !S.ctx.filme?.tocando && !S.ctx.caderno?.aberto && S.motor.sala === S.sala;
const naCamera = () => S.motor.jogador.pose === 'camera';
const amigo = id => S.motor.amigos?.get?.(id) || S.motor._teste?.amigos?.get(id), ocupado = a => { const u = a?.r?.ult ?? a?.buf?.at(-1); return !!u && !!(u.f & 64); };

function abreSala(ctx) {
  const motor = ctx.motor, T = ctx.THREE || motor.THREE, sala = ctx.sala || motor.sala; if (S && S.sala === sala) return S; if (S) libera(); regras(ctx.estado);
  const V = () => new T.Vector3(), s = S = { ctx, motor, T, sala, grupo: sala.grupo, itens: new Map(), apoios: new Map(), nomeApoio: new Map(), evita: [], fins: [], raio: new T.Raycaster(), a: V(), b: V(), c: V(), d: V(), q: new T.Quaternion(), eul: new T.Euler(0, 0, 0, 'YXZ'), telas: new Set(), riscos: new Map(), corpos: new Set(), mao: null, vestido: null, tempo: 0, ritmo: new Map(), mostrouEm: 0 };
  s.raio.camera = motor.camera; const on = (o, n, f, op) => { o.addEventListener(n, f, op); s.fins.push(() => o.removeEventListener(n, f, op)); };
  s.fins.push(motor.on('quadro', quadro), ctx.rede?.on?.('itn.usa', chegaUso), ctx.rede?.on?.('itn.g', (d, de) => { const it = S?.itens.get(d?.id); if (it && it.st.d === de && Number.isFinite(d.g) && Math.abs(d.g) < 1e4) it.giro = d.g; }));
  const vigia = setInterval(() => { if (S !== s) return clearInterval(vigia); if (motor.capitulo && motor.sala !== s.sala) return libera(); protege('vigia', varre); }, 1500); s.fins.push(() => clearInterval(vigia));
  s.fins.push(ctx.rede?.on?.('@jogadores', () => setTimeout(() => { if (S === s) protege('vigia', varre); }, 50)));
  on(window, 'pointerdown', desce, true); on(window, 'pointerup', sobe, true); on(window, 'keydown', tecla); on(document, 'pointerlockerror', () => { s.semPreso = true; }); on(motor.canvas || window, 'wheel', roda, { passive: false });
  criaHud(); return s;
}
export function libera() {
  const s = S; if (!s) return;
  for (const it of s.itens.values()) { it.fins.forEach(f => f?.()); it.fins = []; }
  for (const it of s.itens.values()) if (it.st.d && it.st.d === eu()) acao('casa', { id: it.id });
  for (const it of s.itens.values()) limpaItem(it, true); for (const f of s.fins) protege('fim', f); for (const c of [...s.corpos]) c.tira(); for (const t of [...s.telas]) t.tira(true); s.hud?.raiz.remove(); S = null;
}
export function apoio(ctx, nome, obj) { const s = abreSala(ctx); if (!s.nomeApoio.has(obj)) { s.nomeApoio.set(obj, nome); s.apoios.set(nome, obj); } return s.nomeApoio.get(obj); }
export function evita(ctx, c) { abreSala(ctx).evita.push({ x0: Math.min(c.x0, c.x1), x1: Math.max(c.x0, c.x1), y0: c.y0 ?? -1, y1: c.y1 ?? 3, z0: Math.min(c.z0, c.z1), z1: Math.max(c.z0, c.z1) }); }

export function poe(ctx, def, { pos = [0, 0, 0], rotY = 0, pai = null } = {}) {
  const s = abreSala(ctx), T = s.T; if (s.itens.has(def.id)) return s.itens.get(def.id);
  const modelo = protege('cria de ' + def.id, def.cria, ctx.pecas, T); if (!modelo?.isObject3D) return null; const t = def.tam || modelo.userData.tam || { x: .1, y: .1, z: .1 }, raiz = new T.Group(); raiz.name = 'item:' + def.id; raiz.userData.itemId = def.id; raiz.userData.solto = true; raiz.add(modelo); modelo.position.y = -t.y / 2;
  raiz.traverse(o => { o.userData.itemId = def.id; if (o.isMesh) { o.userData.semRaio = true; o.castShadow = o.castShadow && Math.max(t.x, t.y, t.z) > .12; } }); // semRaio: não tapa a mira de pista nenhuma
  const p = Array.isArray(pos) ? pos : [pos.x, pos.y, pos.z], par = pai || s.grupo;
  const it = {
    id: def.id, nome: def.nome, def, obj: raiz, modelo, t, meia: t.y / 2, raio: Math.max(.008, Math.min(t.x, t.y, t.z) / 2), st: {}, e: { ...def.estado }, giro: 0, usos: 0, usou: -1e9, lacos: new Map(), tempos: new Set(), anims: new Set(), telas: new Set(),
    casaP: new T.Vector3(p[0], p[1] + t.y / 2, p[2]), casaQ: new T.Quaternion().setFromEuler(new T.Euler(0, rotY, 0)), casaPai: par,
    get dono() { return it.st.d || null; }, get comigo() { return !!it.st.d && it.st.d === eu() && !it.st.f; }, get vestido() { return it.st.v || null; }, get ligado() { return !!it.e._l; }, get estado() { return it.e; },
    pega: () => pega(it), larga: () => largaItem(it), arremessa: () => arremessa(it), usa: () => usaItem(it), inspeciona: () => inspeciona(it), casa: () => acao('casa', { id: it.id }),
    muda(o) { if (!it.emUso || it.emUso.eu) acao('muda', { id: it.id, e: o }); },
    tira() { limpaItem(it); raiz.removeFromParent(); s.itens.delete(it.id); },
  };
  if (def.descanso) { it.deitado = new T.Quaternion().setFromEuler(new T.Euler(...(def.descanso.rot || [0, 0, 0]))); it.meia2 = (def.descanso.alt ?? t.y) / 2; }
  par.add(raiz); raiz.position.copy(it.casaP); raiz.quaternion.copy(it.casaQ); s.itens.set(it.id, it); if (pai) apoio(ctx, 'p.' + it.id, pai);
  it.ctx = ajuda(it); it.interage = s.motor.interage(raiz, { dist: ALCANCE, texto: () => S !== s || s.mao || it.st.d || it.voo || it.st.b ? null : def.fixo ? `${def.verbo || 'Usar'}: ${def.nome}` : `${def.nome}: pegar (${(def.verbo || 'usar').toLowerCase()})`, usa: () => def.fixo ? usaItem(it) : pega(it) });
  it.fins = [ctx.estado.on('it.' + it.id, (v, a, k, inicial) => protege('estado de ' + it.id, reflete, it, v || {}, !!inicial))]; protege('estado de ' + it.id, reflete, it, le(it.id), true, true); return it;
}
function limpaItem(it, total) {
  it.fins?.forEach(f => f?.()); it.fins = []; it.interage?.tira?.(); calaSom(it); for (const t of it.tempos) clearTimeout(t); it.tempos.clear(); it.anims.clear(); for (const t of [...it.telas]) t.tira(true);
  if (S?.mao === it) S.mao = null; if (S?.vestido === it) S.vestido = null; if (total && it.obj.parent && !desceDe(it.obj, S.grupo)) it.obj.removeFromParent(); // na mão de um amigo: não pode ficar lá depois da sala
}
const desceDe = (o, topo) => { for (; o; o = o.parent) if (o === topo) return true; return false; };

// ─── o estado manda; aqui só se mostra ───────────────────────────────────────────────────
function reflete(it, st, inicial, novo) {
  const antes = it.st, s = S, meu = eu(), era = antes.d === meu && !antes.f, e0 = JSON.stringify(it.e); it.st = st; it.e = { ...it.def.estado, ...st.e };
  const lig = !!it.e._l; if (lig !== !!it.lig) { it.lig = lig; if (!lig) calaSom(it); chamaDef(it, 'aoLigar', lig, inicial); } if (novo || JSON.stringify(it.e) !== e0) chamaDef(it, 'aoMudar', it.e, inicial);
  const vA = antes.v && antes.d ? antes.v : null, vB = st.v && st.d ? st.v : null; if (vA !== vB || (vB && antes.d !== st.d)) { tiraTelas(it); chamaDef(it, 'aoVestir', vB, inicial, vB ? st.d : antes.d); }
  if (st.b) { it.voo = it.tw = null; if (!inicial && !antes.b) cacos(it); it.obj.visible = false; prende(it, s.grupo); calaSom(it); tiraTelas(it); }
  else if (st.d && st.f) { if (it.voo?.chave !== JSON.stringify(st.f)) comecaVoo(it, st); }
  else if (st.d) { if (it.voo || antes.f || antes.d !== st.d || antes.v !== st.v || novo) { it.de = it.obj.getWorldPosition(new s.T.Vector3()); it.voo = it.tw = null; it.vi = false; it.obj.visible = false; it.chegou = inicial ? 1 : 0; if (antes.d !== st.d || antes.f) { it.giro = 0; if (!inicial) { som(it, 'item.pega', { vol: .5 }, true); chamaDef(it, 'aoPegar'); } } } }
  else if (it.voo && !it.voo.meu && !it.voo.fim && st.p) { /* o amigo já viu cair; termino de mostrar o meu voo e acerto no fim */ }
  else { it.voo = null; descansa(it, inicial); }
  if (era && !(st.d === meu && !st.f)) tiraTelas(it);
  const L = [...s.itens.values()]; s.mao = L.find(x => x.st.d === meu && !x.st.f && !x.st.v && !x.st.b) || null; s.vestido = L.find(x => x.st.d === meu && x.st.v) || null;
  const m = (s.mao?.id || '') + '|' + (s.vestido?.id || ''); if (m !== s.maoAntes) { s.maoAntes = m; s.mostrouEm = agora(); }
}
function chamaDef(it, nome, a, b, quem) { if (it.def[nome]) { const c = ajuda(it, quem ?? it.st.d ?? null); protege(nome + ' de ' + it.id, () => it.def[nome](c, it, a, b)); } }
function prende(it, pai) { if (it.obj.parent !== pai) { if (it.obj.parent) pai.attach(it.obj); else pai.add(it.obj); it.obj.scale.set(1, 1, 1); } it.obj.userData.semFoto = false; }
function descansa(it, inicial) {
  const s = S, st = it.st, some = st.p && st.a && !s.apoios.has(st.a), aqui = st.p && !some, p1 = aqui ? new s.T.Vector3(...st.p) : it.casaP.clone(), q1 = aqui ? new s.T.Quaternion(...st.q) : it.casaQ.clone();
  prende(it, aqui ? (st.a && s.apoios.get(st.a)) || s.grupo : it.casaPai); it.obj.visible = true;
  const longe = it.obj.position.distanceTo(p1); if (inicial || !aqui || longe > 4 || longe < .002) { it.obj.position.copy(p1); it.obj.quaternion.copy(q1); it.tw = null; } else it.tw = { t: 0, ms: 90 + longe * 130, p0: it.obj.position.clone(), q0: it.obj.quaternion.clone(), p1, q1, sobe: Math.min(.06, longe * .12) };
}

// ─── ações da pessoa ─────────────────────────────────────────────────────────────────────
function pega(it) {
  if (!livre() || S.mao || it.st.d || it.st.b || it.def.fixo) return false; const cima = empilhados(it); acao('pega', { id: it.id });
  if (it.st.d === eu()) for (const c of cima) { const p = c.obj.getWorldPosition(new S.T.Vector3()), q = c.obj.getWorldQuaternion(new S.T.Quaternion()); acao('voa', { id: c.id, p: p.toArray(), q: q.toArray(), v: [0, 0, 0], w: [0, 0, 0] }); } // tirou o de baixo
  return true;
}
function empilhados(it, achou = new Set([it])) {
  const p = it.obj.getWorldPosition(new S.T.Vector3()), topo = p.y + (it.st.p && it.meia2 || it.meia), r = Math.max(it.t.x, it.t.z) / 2;
  for (const o of S.itens.values()) { if (achou.has(o) || o.st.d || o.st.b || o.voo || o.def.fixo) continue; const q = o.obj.getWorldPosition(S.a); if (Math.abs(q.y - (o.st.p && o.meia2 || o.meia) - topo) < .03 && Math.hypot(q.x - p.x, q.z - p.z) < r + Math.max(o.t.x, o.t.z) * .3) { achou.add(o); empilhados(o, achou); } }
  return [...achou].filter(o => o !== it);
}
const guinada = q => S.eul.setFromQuaternion(q, 'YXZ').y, guinadaCam = () => guinada(S.motor.camera.getWorldQuaternion(new S.T.Quaternion()));
function repouso(it, yaw) { const q = new S.T.Quaternion().setFromAxisAngle(S.d.set(0, 1, 0), yaw); if (it.deitado) q.multiply(it.deitado); return q; }
function mira(longe) { const c = S.motor.camera; return bate(c.getWorldPosition(S.a), c.getWorldDirection(S.b), longe); }
function largaItem(it) {
  if (!it.comigo || !livre()) return false; const cam = S.motor.camera, yaw = guinadaCam() + it.giro, h = mira(ALCANCE);
  if (h && h.n.y > .65) { const l = lugarBom(it, h, yaw); if (l) { acao('poe', { id: it.id, ...l }); som(it, it.def.somBate || 'item.larga', { vol: .5, tom: it.def.tomBate }, true); return true; } }
  const dir = cam.getWorldDirection(new S.T.Vector3()), p = cam.getWorldPosition(new S.T.Vector3()).addScaledVector(dir, h ? Math.max(0, h.d - it.raio - .06) : .5); solta(it, p, h ? [0, 0, 0] : [dir.x * .7, 0, dir.z * .7], [0, 0, 0], yaw); return true;
}
function solta(it, p, v, w, yaw) { acao('voa', { id: it.id, p: p.toArray(), v, w, q: repouso(it, yaw).toArray() }); }
function arremessa(it) {
  if (!it.comigo || it.st.v || !livre() || naCamera()) return false; if (agora() < calmaAte) return largaItem(it);
  const cam = S.motor.camera, dir = cam.getWorldDirection(new S.T.Vector3()), o = cam.getWorldPosition(new S.T.Vector3());
  for (const [id, a] of amigosPerto()) { if (!ocupado(a)) continue; const c = S.c.set(a.e.x, a.e.y + 1.2, a.e.z).sub(o), d = c.length(); if (d < 7 && (d < .9 || c.normalize().angleTo(dir) < .4)) { avisa(`${String(S.ctx.rede?.jogadores?.().find(j => j.id === id)?.nome || 'Seu amigo').slice(0, 16)} está lendo. Deixa a pessoa em paz.`); return largaItem(it); } }
  const h = bate(o, dir, .55), p = o.clone().addScaledVector(dir, h ? Math.max(0, h.d - it.raio - .05) : .5), f = VEL[it.def.peso] || VEL.leve, r = Math.random; if (!h) p.y -= .06;
  solta(it, p, [dir.x * f, dir.y * f + 1.3, dir.z * f], [(r() - .5) * 14, (r() - .5) * 8, (r() - .5) * 14], guinadaCam() + it.giro); return true;
}
function inspeciona(it) { if (livre()) S.motor.inspeciona({ titulo: it.nome, texto: it.def.desc, objeto: it.modelo }); }
function usaItem(it) {
  if (!livre() || naCamera() || agora() < calmaAte || agora() - it.usou < (it.def.pausa ?? 250) || !it.def.usa || (!it.def.fixo && !it.comigo)) return false; it.usou = agora();
  const s = Math.floor(Math.random() * 1e9); protege('rede', () => S.ctx.rede?.diz?.('itn.usa', { id: it.id, s, n: it.usos })); aplicaUso(it, eu(), s, it.usos); return true;
}
function chegaUso(d, de) {
  const it = S?.itens.get(d?.id); if (!it || !Number.isInteger(d.s) || !Number.isInteger(d.n) || d.n < 0 || (it.st.d && it.st.d !== de) || it.st.b) return; const t = agora(), r = (S.ritmo.get(de) || []).filter(x => t - x < 1000); if (r.length > 7) return; r.push(t); S.ritmo.set(de, r); aplicaUso(it, de, d.s, d.n);
}
function aplicaUso(it, quem, s, n) { it.usos = n + 1; const c = ajuda(it, quem, s); it.emUso = c; try { protege('usa de ' + it.id, () => it.def.usa(c, it, { quem, eu: c.eu, n })); } finally { it.emUso = null; } }
function tiraDoCorpo() { const it = S?.vestido; if (!it || !livre()) return; if (!S.mao) return acao('pega', { id: it.id }); const j = S.motor.jogador, dir = S.motor.camera.getWorldDirection(new S.T.Vector3()); solta(it, new S.T.Vector3(j.pos.x + dir.x * .2, j.pos.y + 1.2, j.pos.z + dir.z * .2), [dir.x * .4, 0, dir.z * .4], [0, 0, 0], j.rotY); }

// ─── ajudas entregues aos itens ──────────────────────────────────────────────────────────
const MUDO = { para() {}, volume() {}, move() {} };
function som(it, nome, o = {}, interno) {
  if (!interno && PISTA.test(nome)) { const k = 'som' + nome; if (!erros.has(k)) { erros.add(k); console.warn(`[itens] ${it.id}: o som "${nome}" é de pista e foi recusado`); } return MUDO; }
  if (o.laco && it.lacos.has(nome)) return it.lacos.get(nome); const v = S?.ctx.audio?.toca?.(nome, { vol: .8, ...o, pos: it.obj.getWorldPosition(new S.T.Vector3()) }) || MUDO; if (o.laco) it.lacos.set(nome, v); return v;
}
function calaSom(it, nome) { for (const [k, l] of [...it.lacos]) if (!nome || k === nome) { l.para?.(.15); it.lacos.delete(k); } }
function tiraTelas(it) { for (const t of [...it.telas]) t.tira(); }
function legenda(it, quem, texto, ms) { // nunca por cima de uma fala da história
  const nada = () => {}; if (!livre() || agora() < calmaAte || it.obj.getWorldPosition(S.a).distanceTo(S.motor.camera.position) > 6.5) return nada;
  const f = document.getElementById('falas'); if (f && [...f.children].some(x => x !== S.falaMinha)) return nada; S.fala?.(); S.fala = S.ctx.ui?.legenda?.(quem, String(texto).slice(0, 160), ms); S.falaMinha = f?.lastElementChild; return S.fala || nada;
}
function ajuda(it, quem, semente = 1) {
  const fixo = quem !== undefined, c = Object.create(S.ctx), s = S, vivo = () => S === s && s.itens.has(it.id), so = f => (...a) => vivo() ? f(...a) : undefined;
  Object.defineProperties(c, { eu: { get: () => S === s && (fixo ? quem : it.st.d) === eu() }, quem: { get: () => fixo ? quem : it.st.d || null }, THREE: { value: S.T }, ui: { value: Object.assign(Object.create(S.ctx.ui || null), { legenda: (q, t, ms) => vivo() ? legenda(it, q, t, ms) : () => {} }) } });
  const m = {
    sorte: sorteio(semente), som: (n, o) => vivo() ? som(it, n, o) : MUDO, calaSom: so(n => calaSom(it, n)), particulas: so(o => particulas(it, o)), parte: n => it.modelo.userData.partes?.[n], distancia: () => it.obj.getWorldPosition(new s.T.Vector3()).distanceTo(s.motor.camera.position),
    legenda: so((t, { quem: q = it.nome, ms, soEu } = {}) => { if (!soEu || c.eu) legenda(it, q, t, ms); }),
    veste: so((parte = it.def.veste?.parte || 'cabeca') => { if (!c.eu) return; if (it.st.v) return tiraDoCorpo(); const j = S.motor.jogador, o = S.vestido, h = bate(S.a.set(j.pos.x, j.pos.y + 1, j.pos.z), S.b.set(0, -1, 0), 3); acao('veste', { id: it.id, v: parte, p: [j.pos.x, (h ? h.p.y : j.pos.y) + (o ? o.meia2 || o.meia : .05), j.pos.z], q: o ? repouso(o, j.rotY).toArray() : [0, 0, 0, 1] }); }),
    noCorpo: so((parte, obj, ms = 5000) => { if (c.eu) return; const x = { obj, parte, quem: c.quem, tira() { obj.removeFromParent(); s.corpos.delete(x); } }; obj.traverse(o => { o.userData.itemId = it.id; o.raycast = () => {}; }); s.corpos.add(x); espera(it, ms, x.tira); return x; }),
    tela: so(o => c.eu ? tela(it, o) : { forca() {}, tira() {} }), desenha: so(o => !!c.eu && desenha(it, o)), muda: so(o => { if (c.eu) acao('muda', { id: it.id, e: o }); }), liga: so(v => { if (c.eu) acao('muda', { id: it.id, e: { _l: v ?? !it.ligado } }); }),
    anima: so((ms, fn, fim) => { it.anims.add({ t: 0, ms: Math.max(1, ms), fn, fim }); }), espera: so((ms, fn) => espera(it, ms, fn)), sacode: so((ms = 300, f = .01) => { it.sac = { t: 0, ms, f }; }),
  };
  for (const k in m) Object.defineProperty(c, k, { value: m[k], enumerable: true }); return c;
}
function espera(it, ms, fn) { const s = S, t = setTimeout(() => { it.tempos.delete(t); if (S === s) protege('espera de ' + it.id, fn); }, ms); it.tempos.add(t); return t; }
function tela(it, { cor = '#000', forca = .7, fundo, filtro, mistura, desenha: d, ms, entra = 200, sai = 400 } = {}) {
  const n = document.createElement('div'), s = S; Object.assign(n.style, { position: 'absolute', inset: 0, opacity: 0, transition: `opacity ${entra}ms`, background: d || (filtro && !fundo) ? 'none' : fundo || cor, mixBlendMode: mistura || 'normal' }); if (filtro) n.style.backdropFilter = n.style.webkitBackdropFilter = filtro;
  let g, foi = false; if (d) { const c = document.createElement('canvas'); c.width = 256; c.height = 144; Object.assign(c.style, { width: '100%', height: '100%', imageRendering: 'pixelated' }); n.append(c); g = c.getContext('2d'); }
  s.hud.telas.append(n); void n.offsetWidth; n.style.opacity = lim(forca, 0, 1);
  const x = { t: 0, pinta: 9, quadro(dt) { if (!d) return; x.t += dt; x.pinta += dt; if (x.pinta < .08) return; x.pinta = 0; g.clearRect(0, 0, 256, 144); protege('tela de ' + it.id, d, g, 256, 144, x.t); }, forca(v) { if (!foi) n.style.opacity = lim(v, 0, 1); }, tira(ja) { if (foi) return; foi = true; it.telas.delete(x); s.telas.delete(x); if (ja) return n.remove(); n.style.transition = `opacity ${sai}ms`; n.style.opacity = 0; setTimeout(() => n.remove(), sai + 50); } };
  it.telas.add(x); s.telas.add(x); if (ms) espera(it, ms, () => x.tira()); return x;
}
function particulas(it, { quantas = 12, cor = '#cccccc', vel = 1, abre = .6, dura = .8, tam = .012, gravidade = 6, dir = [0, 1, 0], pos = [0, 0, 0] } = {}) {
  const s = S, T = s.T, N = 160; if (!s.pts) { const m = s.pts = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ emissive: 0x222222 }), N); m.frustumCulled = false; m.userData.semRaio = true; m.raycast = () => {}; s.parts = Array.from({ length: N }, () => ({ v: null, t: 1, d: 0 })); s.pi = 0; const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) { m.setMatrixAt(i, z); m.setColorAt(i, new T.Color(1, 1, 1)); } s.grupo.add(m); }
  it.obj.updateWorldMatrix(true, false); const o = it.obj.localToWorld(new T.Vector3(...pos)), d = new T.Vector3(...dir).transformDirection(it.obj.matrixWorld), k = new T.Color(), cs = [].concat(cor), R = Math.random; if (o.distanceTo(s.motor.camera.position) > 12) return;
  for (let i = 0; i < Math.min(quantas, 60); i++) { const j = s.pi = (s.pi + 1) % N, p = s.parts[j]; p.p = o.clone(); p.v = d.clone().multiplyScalar(vel * (.6 + R() * .7)).add(new T.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(abre * 2 * vel)); p.t = 0; p.d = dura * (.7 + R() * .6); p.g = gravidade; p.s = tam * (.6 + R() * .8); s.pts.setColorAt(j, k.set(cs[i % cs.length])); } s.pts.instanceColor.needsUpdate = true; s.vivas = true;
}
function cacos(it) { som(it, it.def.somQuebra || 'vidro.quebra', { vol: .8 }, true); particulas(it, { quantas: 22, cor: it.def.corCaco || '#cfc8b8', vel: 1.5, dura: .9, tam: .014, gravidade: 9 }); }

// ─── riscos em superfícies ───────────────────────────────────────────────────────────────
const FORMAS = {
  ponto(g, n) { g.beginPath(); g.arc(n / 2, n / 2, n * .3, 0, 7); g.fill(); }, risco(g, n, r) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(n * (.12 + i * .15), n * (.35 + r() * .3)); g.stroke(); }, x(g, n) { g.beginPath(); g.moveTo(n * .2, n * .2); g.lineTo(n * .8, n * .8); g.moveTo(n * .8, n * .2); g.lineTo(n * .2, n * .8); g.stroke(); },
  coracao(g, n) { g.beginPath(); g.moveTo(n * .5, n * .85); g.bezierCurveTo(-n * .1, n * .4, n * .25, 0, n * .5, n * .32); g.bezierCurveTo(n * .75, 0, n * 1.1, n * .4, n * .5, n * .85); g.stroke(); }, estrela(g, n) { g.beginPath(); for (let i = 0; i < 11; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? .17 : .4; g.lineTo(n * (.5 + Math.cos(a) * q), n * (.5 + Math.sin(a) * q)); } g.stroke(); }, carimbo(g, n) { g.strokeRect(n * .15, n * .3, n * .7, n * .4); g.fillRect(n * .25, n * .45, n * .5, n * .1); },
};
function desenha(it, { forma, cor = '#222222', tam = .12 } = {}) {
  const h = !S.motor.mirando && livre() && S.motor.capitulo && mira(2.2); if (!h) return false; for (let o = h.o; o; o = o.parent) if (o.userData.itemId || o.userData.movel || marcado(o)) return false; if (/letras|vidro|espelho|sangue/.test(h.o.material?.name || '') || pertoDePista(h.p, tam + .06)) return false;
  acao('risca', { id: it.id, cap: String(S.motor.capitulo.id).slice(0, 24), p: h.p.toArray(), r: h.n.toArray(), g: guinadaCam(), t: tam, c: cor, o: forma || (it.def.risco ? 'item' : 'risco'), s: Math.floor(Math.random() * 1e6) }); return true;
}
function poeRiscos(l) {
  const s = S, T = s.T, tem = new Set(); for (const d of Array.isArray(l) ? l.slice(-24) : []) {
    const k = JSON.stringify(d); tem.add(k); if (s.riscos.has(k) || !nums(d.p, 3) || !nums(d.r, 3, 1.01)) continue; const c = document.createElement('canvas'), n = c.width = c.height = 48, g = c.getContext('2d'); g.strokeStyle = g.fillStyle = d.c; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; const def = s.itens.get(d.i)?.def; protege('risco', (d.o === 'item' && def?.risco?.pinta) || (Object.hasOwn(FORMAS, d.o) ? FORMAS[d.o] : FORMAS.risco), g, n, sorteio(d.s));
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; const m = new T.Mesh(new T.PlaneGeometry(d.t, d.t), new T.MeshLambertMaterial({ map: t, alphaTest: .35, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), nn = new T.Vector3(...d.r).normalize(); m.userData.semRaio = true; m.raycast = () => {}; m.position.set(...d.p).addScaledVector(nn, .0025);
    m.up.copy(Math.abs(nn.y) > .9 ? new T.Vector3(-Math.sin(d.g), 0, -Math.cos(d.g)) : new T.Vector3(0, 1, 0)); m.lookAt(m.position.clone().add(nn)); s.grupo.add(m); s.riscos.set(k, m);
  }
  for (const [k, m] of s.riscos) if (!tem.has(k)) { m.removeFromParent(); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); s.riscos.delete(k); }
}

// ─── física: um raio por passo, com a sala que já está desenhada ─────────────────────────
function bate(o, dir, longe, pula) {
  const s = S; s.raio.set(o, dir); s.raio.near = .0005; s.raio.far = longe;
  for (const h of s.raio.intersectObjects(s.motor.cena.children.filter(x => !x.userData.motor), true)) {
    const m = h.object, id = m.userData.itemId, mt = Array.isArray(m.material) ? m.material[0] : m.material; if (!m.isMesh || !h.face || (!id && m.userData.semRaio) || (mt?.transparent && mt.opacity < .15)) continue;
    if (id) { const i = s.itens.get(id); if (!i || i === pula || i.st.d || i.voo || i.st.b) continue; } let v = true; for (let x = m; x; x = x.parent) if (!x.visible) { v = false; break; } if (!v) continue;
    const n = h.face.normal.clone().transformDirection(m.matrixWorld); if (n.dot(dir) > 0) n.negate(); return { p: h.point.clone(), n, d: h.distance, o: m };
  }
  return null;
}
const marcado = o => o.userData.pista || o.userData.enigma === true || o.userData.importante || o.name === 'imagem';
function pistas() { const s = S; if (s.marcas && agora() - s.marcasEm < 4000) return s.marcas; s.marcasEm = agora(); const l = [], anda = o => { if (o.userData.itemId || !o.visible) return; if (marcado(o)) { const b = new s.T.Box3().setFromObject(o); if (!b.isEmpty() && !(o.name === 'imagem' && (b.max.x - b.min.x) * (b.max.z - b.min.z) > 1.2)) l.push(b); return; } for (const c of o.children) anda(c); }; anda(s.grupo); return s.marcas = l; }
function pertoDePista(p, folga) { return pistas().some(b => b.distanceToPoint(p) < folga); }
function proibido(it, p) { // p = ponto de apoio
  const x = it.t.x / 2, z = it.t.z / 2, y = it.t.y, b = S.cx ||= new S.T.Box3(); b.min.set(p.x - x - .03, p.y - .02, p.z - z - .03); b.max.set(p.x + x + .03, p.y + y + .02, p.z + z + .03);
  return S.evita.some(e => p.x > e.x0 - x && p.x < e.x1 + x && p.z > e.z0 - z && p.z < e.z1 + z && p.y + y > e.y0 && p.y < e.y1) || pistas().some(m => m.intersectsBox(b));
}
function lugarBom(it, h, yaw) { // do ponto de apoio à posição guardada; null se ali não pode
  if (proibido(it, h.p)) { let ok = null; for (let i = 0; i < 16 && !ok; i++) { const r = .16 + (i >> 3) * .2, a = i * Math.PI / 4, g = bate(new S.T.Vector3(h.p.x + Math.cos(a) * r, h.p.y + .12, h.p.z + Math.sin(a) * r), new S.T.Vector3(0, -1, 0), .2, it); if (g && g.n.y > .65 && Math.abs(g.p.y - h.p.y) < .02 && !proibido(it, g.p)) ok = g; } if (!ok) return null; h = ok; }
  const p = h.p.clone(), q = repouso(it, yaw); p.y += it.meia2 || it.meia; let a = null; const mundo = p.clone();
  for (let o = h.o; o; o = o.parent) if (S.nomeApoio.has(o)) { a = S.nomeApoio.get(o); o.updateWorldMatrix(true, false); o.worldToLocal(p); q.premultiply(o.getWorldQuaternion(new S.T.Quaternion()).invert()); break; }
  const l = { p: p.toArray(), q: q.toArray(), a }; Object.defineProperty(l, 'mundo', { value: mundo }); return l;
}
function comecaVoo(it, st) {
  const T = S.T, f = st.f; prende(it, S.grupo); it.tw = null; it.obj.visible = true; it.obj.position.set(...f.p); it.obj.quaternion.set(...f.q); const e = new T.Euler().setFromQuaternion(it.deitado ? it.obj.quaternion.clone().multiply(it.deitado.clone().invert()) : it.obj.quaternion, 'YXZ');
  it.voo = { chave: JSON.stringify(f), meu: st.d === eu(), p0: new T.Vector3(...f.p), p: new T.Vector3(...f.p), v: new T.Vector3(...f.v), w: new T.Vector3(...f.w), yaw: e.y, k: 1, t: 0, quiques: 0, fim: null, espera: 0 };
}
function passoVoo(it, V) { // calcula os próximos 45 ms; entre um passo e outro só interpola
  const s = S, v = V.v; V.p0.copy(V.p); V.k = 0; V.t += H; v.y -= G * H; const vai = (x, z, r) => Math.hypot(V.p.x + v.x * H - x, V.p.z + v.z * H - z) < r && (V.p.x - x) * v.x + (V.p.z - z) * v.z < 0;
  for (const [, a] of amigosPerto()) { const oc = ocupado(a); if (V.p.y < a.e.y || V.p.y > a.e.y + 1.8 || !vai(a.e.x, a.e.z, oc ? .75 : .3)) continue; v.x *= oc ? 0 : -.25; v.z *= oc ? 0 : -.25; if (oc) v.y = Math.min(v.y, 0); else som(it, 'item.larga', { vol: .4, tom: -6 }, true); break; }
  const c = s.motor.camera.position; if (!V.meu && s.motor.jogador.travado && vai(c.x, c.z, .75)) v.x = v.z = 0; // estou lendo: nada voa na minha cara
  const L = v.length() * H; if (L < 1e-5) return; const dir = v.clone().normalize(), h = bate(V.p, dir, L + it.raio, it); if (!h) { V.p.addScaledVector(v, H); return; }
  const vn = -v.dot(h.n), q = it.def.quica ?? QUICA[it.def.peso] ?? .3; V.p.addScaledVector(dir, Math.max(0, h.d - it.raio)); V.quiques++;
  if (vn > .5 && agora() - (it.bateu || 0) > 70) { it.bateu = agora(); som(it, it.def.somBate || 'item.larga', { vol: lim(vn / 5, .15, .9), tom: it.def.tomBate }, true); chamaDef(it, 'aoCair', vn); if (it.def.fragil && vn > 3.4 && V.meu) { V.fim = 'quebra'; acao('quebra', { id: it.id }); return; } }
  v.addScaledVector(h.n, vn * (1 + q)); const at = h.n.y > .65 ? .62 : .8; v.x *= at; v.z *= at; V.w.multiplyScalar(.55); if (h.n.y > .65 && (v.y < .75 || V.quiques > 8)) V.fim = h; else if (V.quiques > 14) v.set(0, -.5, 0);
}
function voa(it, dt) {
  const V = it.voo, o = it.obj; if (V.fim) { V.espera += dt; if (V.meu) return; if (!it.st.d) { it.voo = null; descansa(it, false); } return; } // espera a posição oficial
  V.k += dt / H; let g = 0; while (V.k >= 1 && !V.fim && g++ < 5) { const r = V.k - 1; passoVoo(it, V); if (it.voo !== V) return; V.k = r; } if (V.k > 1) V.k = 1;
  o.position.lerpVectors(V.p0, V.p, V.k); const w = V.w.length(); if (w > .01) o.quaternion.premultiply(S.q.setFromAxisAngle(S.a.copy(V.w).divideScalar(w), w * dt));
  o.visible = V.meu || !S.motor.jogador.travado || o.position.distanceTo(S.motor.camera.position) > 1.4;
  if (!V.fim && (V.p.y < -4 || V.t > 7 || fora(V.p))) V.fim = 'casa'; if (!V.fim || V.fim === 'quebra') return;
  const l = V.fim === 'casa' ? null : lugarBom(it, V.fim, V.yaw); if (V.meu) acao(l ? 'poe' : 'casa', { id: it.id, ...(l || {}) }); else if (l) it.tw = { t: 0, ms: 130, p0: o.position.clone(), q0: o.quaternion.clone(), p1: l.mundo, q1: repouso(it, V.yaw), sobe: 0 };
}
function fora(p) { if (!S.caixa) { if (!S.motor.capitulo) return false; S.caixa = new S.T.Box3(); for (const o of S.grupo.children) if (o !== S.pts && !o.userData.itemId) S.caixa.expandByObject(o); S.caixa.expandByScalar(.6); } return !S.caixa.isEmpty() && !S.caixa.containsPoint(p); }

// ─── a cada quadro ───────────────────────────────────────────────────────────────────────
const OSSO = { cabeca: 2, rosto: 2, pescoco: 1, peito: 1, costas: 1, maoE: 4, maoD: 6 }, BASE = { cabeca: [0, .27, 0], rosto: [0, .165, .125], pescoco: [0, .5, .01], peito: [0, .3, .15], costas: [0, .3, -.16], maoE: [0, -.3, .05], maoD: [0, -.3, .05] };
const osso = (a, parte) => a?.av?.grupo.children.find(o => o.isSkinnedMesh)?.skeleton.bones[OSSO[parte]];
function* amigosPerto() { for (const j of S.ctx.rede?.jogadores?.() || []) { if (j.id === eu()) continue; const a = amigo(j.id); if (a?.vis && a.e) yield [j.id, a]; } }
function gruda(obj, a, parte, o = {}) { const b = osso(a, parte); if (!b) return false; const p = BASE[parte], d = o.pos || [0, 0, 0]; if (obj.parent !== b) b.add(obj); obj.position.set(p[0] + d[0], p[1] + d[1], p[2] + d[2]); obj.rotation.set(...(o.rot || [0, 0, 0])); obj.scale.setScalar(o.esc || 1); obj.visible = true; return true; }
function naMinhaMao(it, dt) {
  const s = S, o = it.obj, cam = s.motor.camera, m = it.def.mao || {}, g = Math.max(it.t.x, it.t.y, it.t.z), p = m.pos || [.17 + it.t.x * .25, -.15 - it.t.y * .22, -(.36 + g * .75)], r = m.rot || [.1, .35, 0]; prende(it, s.grupo); o.userData.semFoto = true; o.visible = livre() && !naCamera();
  it.bal = (it.bal || 0) + ((s.motor.jogador.andando ? 1 : 0) - (it.bal || 0)) * Math.min(1, dt * 8); it.chegou = Math.min(1, (it.chegou ?? 1) + dt / .16);
  s.c.set(p[0] + Math.cos(s.tempo * 5) * .006 * it.bal, p[1] + Math.abs(Math.sin(s.tempo * 5)) * .009 * it.bal + Math.sin(s.tempo * 1.3) * .002, p[2]).applyQuaternion(cam.quaternion).add(cam.position);
  if (it.chegou < 1 && it.de) o.position.lerpVectors(it.de, s.c, it.chegou); else o.position.copy(s.c); o.quaternion.copy(cam.quaternion).multiply(s.q.setFromEuler(s.eul.set(r[0], r[1] + it.giro, r[2], 'YXZ')));
}
function comAmigo(it) {
  const s = S, st = it.st, a = amigo(st.d); let ok = false; if (a?.vis) { if (st.v) ok = gruda(it.obj, a, st.v, it.def.veste); else { const m = it.def.maoAmigo || {}, r = m.rot || [1.5, 0, 0]; ok = gruda(it.obj, a, 'maoE', { pos: m.pos || [0, -it.t.y * .15, .03], rot: [r[0], r[1] + it.giro, r[2]], esc: m.esc }); const u = osso(a, 'maoE'); if (u) { u.rotation.x = -1.25; u.parent.rotation.x = -.5; } } } // o motor puxa o braço de volta um pouco a cada quadro
  if (ok) it.vi = true; else { prende(it, s.grupo); it.obj.visible = false; }
}
function quadro(dt) {
  const s = S; if (!s || s.motor.sala !== s.sala) return; s.tempo += dt; if (!s.pronto && s.motor.capitulo) { s.pronto = true; const k = 'itr.' + String(s.motor.capitulo.id).slice(0, 24); poeRiscos(s.ctx.estado.get(k)); s.fins.push(s.ctx.estado.on(k, v => { if (S === s) protege('riscos', poeRiscos, v); })); }
  for (const it of [...s.itens.values()]) { const st = it.st, o = it.obj;
    if (it.voo) protege('voo', voa, it, dt); if (it.tw) { const w = it.tw; w.t += dt * 1000; const k = lim(w.t / w.ms, 0, 1), m = k * k * (3 - 2 * k); o.position.lerpVectors(w.p0, w.p1, m); o.position.y += Math.sin(k * Math.PI) * w.sobe; o.quaternion.slerpQuaternions(w.q0, w.q1, m); if (k >= 1) it.tw = null; }
    else if (st.d && !st.f && !it.voo && !st.b) { if (st.d !== eu()) comAmigo(it); else if (!st.v) naMinhaMao(it, dt); else { prende(it, s.grupo); o.visible = false; o.position.copy(s.motor.camera.position); } }
    if (it.sac) { const q = it.sac; q.t += dt * 1000; const k = 1 - q.t / q.ms; if (k <= 0) { it.sac = null; it.modelo.position.set(0, -it.t.y / 2, 0); } else it.modelo.position.set(Math.sin(q.t * .11) * q.f * k, -it.t.y / 2 + Math.sin(q.t * .17) * q.f * k * .6, Math.sin(q.t * .13 + 2) * q.f * k); }
    for (const a of [...it.anims]) { a.t += dt * 1000; const k = Math.min(1, a.t / a.ms); protege('anima de ' + it.id, a.fn, k); if (k >= 1) { it.anims.delete(a); protege('anima de ' + it.id, a.fim); } }
    const d = o.getWorldPosition(s.a).distanceTo(s.motor.camera.position); for (const l of it.lacos.values()) l.move?.(s.a); if (it.def.quadro && d < 9 && !st.b && (o.visible || st.v)) protege('quadro de ' + it.id, () => it.def.quadro(dt, it, it.ctx));
  }
  for (const c of s.corpos) { const a = amigo(c.quem); if (a?.vis) gruda(c.obj, a, c.parte); }
  if (s.vivas) { const m = s.mt ||= new s.T.Matrix4(); let v = false; s.parts.forEach((p, i) => { if (!p.v || p.t >= p.d) return; p.t += dt; p.v.y -= p.g * dt; p.p.addScaledVector(p.v, dt); const k = p.t >= p.d ? 0 : p.s * Math.min(1, (p.d - p.t) / p.d * 2); m.makeScale(k, k, k).setPosition(p.p); s.pts.setMatrixAt(i, m); v = true; }); s.pts.instanceMatrix.needsUpdate = true; s.vivas = v; }
  const l = livre(); s.hud.telas.style.visibility = l && !naCamera() ? 'visible' : 'hidden'; if (l) for (const t of s.telas) t.quadro(dt); pintaHud(l);
}
function varre() { // só o anfitrião: item de quem caiu ou saiu vai para o chão, perto de onde estava
  const s = S; if (!s.ctx.rede?.anfitriao || !s.motor.capitulo || s.ctx.estado.pronto === false) return; const L = s.ctx.rede.jogadores();
  for (const it of s.itens.values()) { const d = it.st.d; if (!d || L.some(j => j.id === d && j.vivo !== false)) continue; let l = null; if (it.voo || it.vi) { const h = bate(it.obj.getWorldPosition(new s.T.Vector3()), new s.T.Vector3(0, -1, 0), 4, it); if (h && h.n.y > .65) l = lugarBom(it, h, 0); } acao('solta', { id: it.id, de: d, ...(l || {}) }); }
}

// ─── entrada e legenda de controles ──────────────────────────────────────────────────────
function desce(e) {
  if (!S?.mao || e.target !== S.motor.canvas || e.pointerType !== 'mouse' || !livre() || naCamera()) return; const preso = document.pointerLockElement === S.motor.canvas; if (preso) S.semPreso = false;
  if (e.button === 2) { e.preventDefault(); e.stopImmediatePropagation(); arremessa(S.mao); } else if (e.button === 0 && preso) { e.preventDefault(); e.stopImmediatePropagation(); usaItem(S.mao); } else if (e.button === 0) S.tapa = { x: e.clientX, y: e.clientY, t: agora() };
}
function sobe(e) { const t = S?.tapa; if (!t) return; S.tapa = null; if (e.button === 0 && (S.semPreso || S.motor.prendePonteiro === false) && S.mao && !S.motor.mirando && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 6 && agora() - t.t < 450) usaItem(S.mao); }
function tecla(e) {
  if (!S || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || !livre() || naCamera()) return;
  if ((e.code === 'KeyZ' || (e.code === 'KeyE' && !S.motor.mirando)) && S.mao && agora() - S.mostrouEm > 180) largaItem(S.mao); else if (e.code === 'KeyR' && S.mao) inspeciona(S.mao); else if (e.code === 'KeyX') tiraDoCorpo();
}
function giraMao(d) { const it = S.mao; it.giro += d; const t = agora(); if (t - (S.girou || 0) > 90) { S.girou = t; S.ctx.rede?.rapido?.('itn.g', { id: it.id, g: Math.round(it.giro * 100) / 100 }); } }
function roda(e) { if (!S?.mao || !livre() || naCamera()) return; e.preventDefault(); giraMao(lim(e.deltaY, -120, 120) * .004); }
function criaHud() {
  const s = S, el = (t, p, c) => { const n = document.createElement(t); if (c) n.className = c; p?.append(n); return n; }; if (!document.getElementById('itens-css')) { const c = el('style', document.head); c.id = 'itens-css'; c.textContent = `
.itens-telas{position:fixed;inset:0;z-index:4;pointer-events:none;overflow:hidden}.itens-hud{position:fixed;inset:0;z-index:5;pointer-events:none;color:#f4ecdc;font:17px/1.35 "Atkinson Hyperlegible",system-ui,sans-serif}.itens-hud [hidden]{display:none!important}
.itens-hud p{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);margin:0;padding:7px 16px;border-radius:10px;background:rgba(12,11,14,.74);width:max-content;max-width:92vw;text-align:center;white-space:pre-wrap}.itens-hud p.recado{bottom:148px}
.itens-hud button{position:absolute;bottom:206px;width:62px;height:62px;border-radius:50%;padding:0;pointer-events:auto;touch-action:none;font:600 14px system-ui,sans-serif;color:#f4ecdc;background:rgba(24,22,28,.72);border:1px solid rgba(255,225,170,.35)}.itens-hud button.usa{background:rgba(255,207,125,.88);color:#1b140a}`; }
  const raiz = el('div', document.body, 'itens-raiz'), telas = el('div', raiz, 'itens-telas'), hud = el('div', raiz, 'itens-hud'), dica = el('p', hud), recado = el('p', hud, 'recado'), bs = {}; recado.hidden = dica.hidden = true;
  [['usa', 'Usar', 28, () => usaItem(S.mao)], ['joga', 'Jogar', 98, () => arremessa(S.mao)], ['larga', 'Largar', 168, () => largaItem(S.mao)], ['gira', 'Girar', 238, () => giraMao(.5)], ['ve', 'Ver', 308, () => inspeciona(S.mao)], ['tira', 'Tirar', 378, () => tiraDoCorpo()]].forEach(([k, t, x, f]) => { const b = bs[k] = el('button', hud, k); b.type = 'button'; b.textContent = t; b.style.right = x + 'px'; b.hidden = true; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (S === s && (k === 'tira' || S.mao)) f(); }); });
  s.hud = { raiz, telas, hud, dica, recado, bs };
}
function avisa(t) { const s = S; s.hud.recado.textContent = t; s.hud.recado.hidden = false; clearTimeout(s.recadoT); s.recadoT = setTimeout(() => { s.hud.recado.hidden = true; }, 2400); }
function pintaHud(l) {
  const s = S, U = s.hud, m = l && !naCamera() ? s.mao : null, dedo = !!document.querySelector('#motor-hud.dedo'), v = l && s.vestido; for (const k in U.bs) { const q = !(dedo && (k === 'tira' ? v : m)); if (U.bs[k].hidden !== q) U.bs[k].hidden = q; }
  let t = ''; if (!dedo && agora() - s.mostrouEm < 7000) t = m ? `Clique: ${(m.def.verbo || 'usar').toLowerCase()}   Z: largar   Botão direito: arremessar   Roda: girar   R: ver` : v ? `X: tirar (${v.nome})` : ''; if (U.dica.hidden === !!t) U.dica.hidden = !t; if (t && U.dica.textContent !== t) U.dica.textContent = t;
}
