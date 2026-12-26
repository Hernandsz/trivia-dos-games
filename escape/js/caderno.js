/* caderno.js: caderno de anotações do grupo + câmera de fotos.
 *
 * API (é só isto que os outros módulos devem usar):
 *   import { caderno } from './caderno.js'
 *   await caderno.iniciar({motor, estado, rede, ui, audio, perfil?})
 *        chame UMA vez no carregamento, antes ou depois de existir sala; tudo é opcional
 *        (sem rede funciona sozinho). `perfil` separa o armazenamento (só testes usam).
 *        Carrega caderno.css sozinho. Não registra teclas de abrir: quem trata TAB/N/G é o jogo.
 *   caderno.abre(aba?)        'meu' (padrão: a última usada) | 'amigos' | 'mural'. Chama motor.trava('caderno').
 *   caderno.fecha()           grava, fecha e chama motor.solta('caderno').
 *   caderno.alterna()         abre ou fecha.
 *   caderno.foto()            liga o visor da câmera (o jogador continua andando). Dentro dele:
 *                             clique/Espaço/Enter fotografa, roda ou +/- dá zoom, L legenda, G ou Esc sai.
 *   caderno.saiDaCamera()
 *   caderno.anexaDocumento({id,titulo,texto})  -> bool (true se é novo). `texto` pode ser lista de páginas.
 *   caderno.novaPartida()     guarda o caderno atual, abre um em branco e, no anfitrião, um mural novo.
 *                             Todos podem chamar, uma vez por partida nova; nunca em "Continuar".
 *   await caderno.fotos(max=40) -> [{src,autor,legenda}]  fotos do mural e do meu rolo (tela final).
 *   caderno.aberto / .naCamera / .digitando     (bool, só leitura)
 *
 * Teclas: com o caderno aberto, keydown/keypress são retidos na fase de captura da window; os atalhos
 * do jogo não disparam. keyup de tecla apertada ANTES de abrir passa, para ninguém ficar andando sozinho.
 *
 * Armazenamento: IndexedDB `escape-caderno` (kv, itens, fotos). Segunda aba do mesmo navegador usa
 * um banco próprio (navigator.locks), para uma não escrever por cima da outra.
 *
 * Rede (rede.diz/dizA/rapido/on), prefixo `cad.`:
 *   oi     {u,r,v}        apresentação; quem recebe manda o que falta do seu caderno
 *   l      {ini,fim,v,it,p} itens/páginas do caderno de QUEM MANDOU (só o dono escreve no dele)
 *   quero  {v}            "tenho o seu caderno até a versão v, mande o resto" (0 = tudo)
 *   pulso  {v,n,mid,mh}   conferência a cada 15 s; divergiu, pede a diferença
 *   m      {mid,it}       itens do mural;  md {mid,t} resumo para o anfitrião;  mq {mid,ids} "mande estes"
 *   fq/f   {id} / {id,d|nao}  foto pedida / foto entregue (o id é o resumo do conteúdo, conferido ao chegar)
 *   sel, cur, risco       efêmeros: quem está mexendo em quê, cursor e traço em andamento no mural
 * Item: dois registros independentes, g (lugar) e d (conteúdo), cada um com relógio lógico + autor;
 * vence o maior. Assim um move enquanto outro escreve e nada se perde.
 * Do estado do jogo só usa a chave `caderno.mural` (id do mural da partida).
 */

const MAX = { fotos: 60, avisoFotos: 50, itens: 4000, pags: 40, texto: 4000, doc: 6000, docGuardado: 40000, pontos: 3000, foto: 200000, docs: 200 };
const FOLHA = { w: 1400, h: 900 }, MURAL = { w: 2400, h: 1500 };
const TINTAS = [['#26211c', 'Preto'], ['#1f4e9c', 'Azul'], ['#b3261e', 'Vermelho'], ['#2b6b3d', 'Verde'], ['#6b3fa0', 'Roxo'], ['#b85410', 'Laranja'], ['#ffffff', 'Branco']];
const MARCAS = [['#ffe14d', 'Amarelo'], ['#8be36b', 'Verde'], ['#ff9ecb', 'Rosa'], ['#86d3ff', 'Azul']];
const POSTS = [['#ffe98a', 'Amarelo'], ['#ffc2cf', 'Rosa'], ['#bfe6ff', 'Azul'], ['#cdeeb5', 'Verde']];
const ESP = { caneta: [2.5, 4.5, 8, 14], marca: [16, 26, 40], borracha: [12, 28, 60] };
const LETRAS = [22, 30, 42, 64];
const FMAO = '"Segoe Print","Bradley Hand","Chalkboard SE","Noteworthy","Comic Sans MS",cursive';
const FMAQ = '"Courier New",Courier,monospace';
const TIPOS = ['traco', 'texto', 'foto', 'doc', 'post', 'seta', 'linha'];
const LIGA = t => t === 'seta' || t === 'linha';

let motor, estado, rede, ui, audio;
let uid = novoId(), relogio = 1, mid = novoId();
let rolo = [], docs = [], temAnterior = false;
const agora = () => performance.now();

/* ---------- utilidades ---------- */
function novoId() { let s = ''; const a = crypto.getRandomValues(new Uint8Array(12)); for (const b of a) s += (b % 36).toString(36); return s; }
const limita = (v, a, b) => v < a ? a : v > b ? b : v;
const r1 = v => Math.round(v * 10) / 10;
const num = (v, a, b, p) => typeof v === 'number' && isFinite(v) ? limita(v, a, b) : p;
const str = (v, m) => typeof v === 'string' ? v.slice(0, m) : '';
const ehId = v => typeof v === 'string' && /^[a-z0-9]{5,24}$/.test(v);
const ehFoto = v => typeof v === 'string' && /^[0-9a-f]{28}$/.test(v);
const ehCor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const ehImagem = v => typeof v === 'string' && v.length <= MAX.foto && /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(v);
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function resumo53(s, sem) {
  let a = 0xdeadbeef ^ sem, b = 0x41c6ce57 ^ sem;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
  b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
  return (2097151 & b) * 4294967296 + (a >>> 0);
}
const idDaFoto = s => resumo53(s, 7).toString(16).padStart(14, '0') + resumo53(s, 91).toString(16).padStart(14, '0');
const maior = (v, b, v2, b2) => v > v2 || (v === v2 && b > b2);
const gira = (x, y, r) => { const c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c]; };

/* ---------- livros (meu, dos amigos, mural) ---------- */
class Livro {
  constructor(tipo, chave) {
    this.tipo = tipo; this.chave = chave; this.itens = new Map(); this.pags = new Map();
    this.feitos = []; this.desfeitos = []; this.v = 0; this.completo = false; this.listas = new Map();
  }
  vivos() { let n = 0; for (const i of this.itens.values()) if (!i.del) n++; for (const p of this.pags.values()) if (!p.del) n++; return n; }
  lista(pg) {
    let l = this.listas.get(pg);
    if (!l) { l = []; for (const i of this.itens.values()) if (!i.del && i.g.pg === pg) l.push(i); l.sort((a, b) => a.g.z - b.g.z || (a.id < b.id ? -1 : 1)); this.listas.set(pg, l); }
    return l;
  }
  paginas() { return [...this.pags.values()].filter(p => !p.del).sort((a, b) => a.ord - b.ord || (a.id < b.id ? -1 : 1)); }
  mudou() { this.listas.clear(); }
}
let meu = new Livro('meu', 'eu'), mural = new Livro('mural', 'm:' + mid);
const amigos = new Map(); // idDeRede -> {id,uid,nome,cor,livro,presente,sel,cur,risco}

function limpaG(g) {
  if (!Array.isArray(g) || !(g[0] === 'mural' || ehId(g[0]))) return null;
  const n = [g[1], g[2], g[3], g[4], g[5], g[6]].map(v => num(v, -1e5, 1e5, null));
  if (n.includes(null)) return null;
  return { pg: g[0], x: n[0], y: n[1], w: limita(n[2], -5000, 5000), h: limita(n[3], -5000, 5000), r: n[4], z: n[5] };
}
function limpaD(t, d) {
  if (!d || typeof d !== 'object') return null;
  const cor = ehCor(d.cor) ? d.cor : '#26211c';
  if (t === 'traco') {
    if (!Array.isArray(d.p) || d.p.length < 2 || d.p.length > MAX.pontos * 2 || d.p.length % 2) return null;
    for (const v of d.p) if (typeof v !== 'number' || !isFinite(v) || Math.abs(v) > 1e5) return null;
    return { p: d.p.slice(), w0: num(d.w0, .1, 5000, 1), h0: num(d.h0, .1, 5000, 1), cor, esp: num(d.esp, .5, 120, 4), m: d.m ? 1 : 0 };
  }
  if (t === 'texto') return { tx: str(d.tx, MAX.texto), cor, tam: num(d.tam, 8, 200, 30), f: d.f ? 1 : 0 };
  if (t === 'post') return { tx: str(d.tx, MAX.texto), cor, tam: num(d.tam, 8, 200, 30), fundo: ehCor(d.fundo) ? d.fundo : POSTS[0][0] };
  if (t === 'foto') return ehFoto(d.f) ? { f: d.f, leg: str(d.leg, 160), ar: num(d.ar, .2, 5, 1.78) } : null;
  if (t === 'doc') return { tit: str(d.tit, 160), tx: str(d.tx, MAX.doc) };
  if (LIGA(t)) return { cor, esp: num(d.esp, .5, 60, 4), de: ehId(d.de) ? d.de : null, para: ehId(d.para) ? d.para : null };
  return null;
}
const vOk = v => Number.isSafeInteger(v) && v >= 0 && v < relogio + 1e9 && v < 1e14;
function serial(i, parte) {
  const o = { i: i.id };
  if (parte !== 'c') { o.g = [i.g.pg, r1(i.g.x), r1(i.g.y), r1(i.g.w), r1(i.g.h), Math.round(i.g.r * 1e3) / 1e3, i.g.z]; o.vg = i.vg; o.bg = i.bg; }
  if (parte !== 'g') { o.t = i.t; o.a = i.a; o.n = i.an; o.vc = i.vc; o.bc = i.bc; if (i.del) o.k = 1; else o.d = i.d; }
  return o;
}
/** Aplica um item vindo do disco ou da rede. Nada passa sem validar. Devolve o item se algo mudou. */
function aplica(l, r) {
  if (!r || typeof r !== 'object' || !ehId(r.i)) return null;
  let it = l.itens.get(r.i), mexeu = false;
  const g = r.g && vOk(r.vg) && ehId(r.bg) ? limpaG(r.g) : null;
  if (g && (l.tipo === 'mural') !== (g.pg === 'mural')) return null;
  const temC = vOk(r.vc) && ehId(r.bc) && TIPOS.includes(r.t) && (!it || it.t === r.t);
  const del = !!r.k, d = temC && !del ? limpaD(r.t, r.d) : null;
  if (temC && !del && !d) return null;
  if (!it) {
    if (!temC || !g || l.itens.size >= MAX.itens * 2) return null;
    it = { id: r.i, t: r.t, a: ehId(r.a) ? r.a : r.bc, an: str(r.n, 24), g, vg: r.vg, bg: r.bg, d: d || {}, vc: r.vc, bc: r.bc, del };
    l.itens.set(it.id, it); mexeu = true;
  } else {
    if (g && maior(r.vg, r.bg, it.vg, it.bg)) { it.g = g; it.vg = r.vg; it.bg = r.bg; mexeu = true; }
    if (temC && maior(r.vc, r.bc, it.vc, it.bc)) { it.d = d || {}; it.del = del; it.vc = r.vc; it.bc = r.bc; mexeu = true; }
  }
  relogio = Math.max(relogio, it.vg, it.vc);
  if (mexeu) l.mudou();
  return mexeu ? it : null;
}
function aplicaPag(l, r) {
  if (!r || !ehId(r.id) || !vOk(r.v)) return false;
  const p = l.pags.get(r.id); if (p && p.v >= r.v) return false;
  if (!p && l.pags.size >= MAX.pags * 5) return false;
  l.pags.set(r.id, { id: r.id, nome: str(r.nome, 40) || 'Página', ord: num(r.ord, -1e6, 1e6, 0), papel: [0, 1, 2].includes(r.papel) ? r.papel : 0, v: r.v, del: !!r.del });
  relogio = Math.max(relogio, r.v); return true;
}

/* ---------- mudanças locais, desfazer ---------- */
const abreOp = l => ({ l, m: new Map(), p: new Map() });
function fechaOp(op) {
  for (const [id, a] of op.m) { const i = op.l.itens.get(id); if (a ? (a.g === i.g && a.d === i.d && a.del === i.del) : i.del) op.m.delete(id); }
  if (!op.m.size && !op.p.size) return false;
  op.l.feitos.push(op); if (op.l.feitos.length > 200) op.l.feitos.shift();
  op.l.desfeitos.length = 0; botoesDesfaz(); return true;
}
// guarda já arredondado: disco, rede e memória ficam idênticos
const arredonda = g => ({ ...g, x: r1(g.x), y: r1(g.y), w: r1(g.w), h: r1(g.h), r: Math.round(g.r * 1e3) / 1e3 });
function muda(l, id, o, op) {
  const i = l.itens.get(id); if (!i) return;
  if (op && !op.m.has(id)) op.m.set(id, { g: i.g, d: i.d, del: i.del });
  if (o.g) { i.g = arredonda({ ...i.g, ...o.g }); i.vg = ++relogio; i.bg = uid; }
  if (o.d || 'del' in o) { if (o.d) i.d = o.d; if ('del' in o) i.del = o.del; i.vc = ++relogio; i.bc = uid; }
  l.v = relogio; l.mudou(); suja(l, id, !!o.g, !!(o.d || 'del' in o));
}
function cria(l, t, g, d, op, id = novoId()) {
  let n = 0; for (const i of l.itens.values()) if (!i.del) n++;
  if (n >= MAX.itens) { aviso('Este caderno está cheio. Apague algo antes de continuar.'); return null; }
  const z = g.z ?? topoZ(l, g.pg) + 1;
  const i = { id, t, a: uid, an: meuNome(), g: arredonda({ r: 0, ...g, z }), vg: ++relogio, bg: uid, d, vc: relogio, bc: uid, del: false };
  l.itens.set(id, i); op?.m.set(id, null); l.v = relogio; l.mudou(); suja(l, id, true, true); return i;
}
const topoZ = (l, pg) => { const a = l.lista(pg); return a.length ? a[a.length - 1].g.z : 0; };
function mudaPag(id, o, op) {
  const p = meu.pags.get(id); op?.p.has(id) || op?.p.set(id, p ? { ...p } : null);
  meu.pags.set(id, { id, nome: 'Página', ord: 0, papel: 0, del: false, ...p, ...o, v: ++relogio });
  meu.v = relogio; pagsRede.add(id); sujoPags = true; agenda();
}
function inverte(op) {
  const l = op.l, inv = abreOp(l); let pulou = 0;
  for (const [id, a] of op.m) {
    const i = l.itens.get(id); if (!i) continue;
    // no mural, o que outra pessoa mexeu depois de mim não é desfeito por mim
    const meuG = l.tipo !== 'mural' || i.bg === uid, meuC = l.tipo !== 'mural' || i.bc === uid;
    if (!a) { if (meuC && meuG) muda(l, id, { del: true }, inv); else pulou++; continue; }
    const o = {};
    if (a.g !== i.g) { if (meuG) o.g = a.g; else pulou++; }
    if (a.del !== i.del || a.d !== i.d) { if (meuC) { o.d = a.d; o.del = a.del; } else pulou++; }
    if (o.g || o.d) muda(l, id, o, inv);
  }
  for (const [id, a] of op.p) { if (a) mudaPag(id, { nome: a.nome, ord: a.ord, papel: a.papel, del: a.del }, inv); else mudaPag(id, { del: true }, inv); }
  if (pulou) aviso('Parte disso já foi mudada por outra pessoa e ficou como está.');
  return inv;
}
function desfaz(volta) {
  if (T.aba === 'amigos') return; fimEdicao();
  const l = livro(), de = volta ? l.desfeitos : l.feitos, op = de.pop(); if (!op) return;
  const inv = inverte(op); (volta ? l.feitos : l.desfeitos).push(inv);
  if (T.aba === 'meu') { // mostra a página onde a mudança aconteceu
    const alvo = [...op.m.keys()].map(i => l.itens.get(i)?.g.pg)[0];
    if (alvo && meu.pags.get(alvo) && !meu.pags.get(alvo).del) T.pg = alvo;
    acertaPagina(); lado();
  }
  T.sel = T.sel.filter(id => vivo(l, id)); barra(); botoesDesfaz(); pinta();
}
const vivo = (l, id) => { const i = l.itens.get(id); return i && !i.del ? i : null; };

/* ---------- disco ---------- */
let bd = null, discoTimer = 0, redeTimer = 0, sujoMeta = false, sujoPags = false;
const discoItens = new Map(), redeItens = new Map(), pagsRede = new Set(), fotosLocais = new Set(), fotosMem = new Map();
const pr = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const pt = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });
function suja(l, id, g, c) {
  discoItens.set(l.chave + '/' + id, [l, id]);
  let m = redeItens.get(l); if (!m) redeItens.set(l, m = new Map());
  const a = m.get(id) || { g: false, c: false }; m.set(id, { g: a.g || g, c: a.c || c }); agenda();
}
function agenda() {
  if (!discoTimer) discoTimer = setTimeout(grava, 250);
  if (!redeTimer) redeTimer = setTimeout(manda, 180);
}
function meta() { sujoMeta = true; agenda(); }
async function grava() {
  clearTimeout(discoTimer); discoTimer = 0; if (!bd) { discoItens.clear(); return; }
  if (!discoItens.size && !sujoMeta && !sujoPags) return;
  const t = bd.transaction(['kv', 'itens'], 'readwrite'), si = t.objectStore('itens'), kv = t.objectStore('kv');
  for (const [k, [l, id]] of discoItens) { const i = l.itens.get(id); if (i) si.put(serial(i), k); }
  kv.put({ uid, relogio, mid, rolo, docs, temAnterior }, 'meta');
  if (sujoPags) kv.put([...meu.pags.values()], 'pags');
  discoItens.clear(); sujoMeta = sujoPags = false;
  try { await pt(t); } catch { avisaDisco(); }
}
let avisouDisco = false;
function avisaDisco() { if (!avisouDisco) { avisouDisco = true; aviso('O navegador não está deixando salvar o caderno. Ele vale só até fechar a página.', 7000); } }
const faixa = k => IDBKeyRange.bound(k + '/', k + '/\uffff');
async function abreBanco(perfil) {
  let nome = 'escape-caderno' + (perfil ? '-' + perfil : '');
  if (!perfil && navigator.locks) { // cada aba do mesmo navegador com o seu banco
    for (let n = 1; n < 8; n++) {
      const alvo = n > 1 ? nome + '-aba' + n : nome;
      const ok = await new Promise(res => {
        const c = new AbortController(), tm = n === 1 ? setTimeout(() => c.abort(), 600) : 0;
        navigator.locks.request(alvo, n === 1 ? { signal: c.signal } : { ifAvailable: true }, k => {
          clearTimeout(tm); if (!k) return res(false); res(true); return new Promise(() => { });
        }).catch(() => res(false));
      });
      if (ok) { nome = alvo; break; }
    }
  }
  const q = indexedDB.open(nome, 1);
  q.onupgradeneeded = () => { for (const s of ['kv', 'itens', 'fotos']) q.result.createObjectStore(s); };
  return pr(q);
}
async function leLivro(l) { if (!bd) return; for (const r of await pr(bd.transaction('itens').objectStore('itens').getAll(faixa(l.chave)))) aplica(l, r); }
async function carrega(perfil) {
  try {
    bd = await abreBanco(perfil); bd.onversionchange = () => bd.close();
    const kv = bd.transaction('kv').objectStore('kv'), [m, ps] = await Promise.all([pr(kv.get('meta')), pr(kv.get('pags'))]);
    if (m) {
      if (ehId(m.uid)) uid = m.uid; relogio = Math.max(relogio, m.relogio || 1); if (ehId(m.mid)) mid = m.mid;
      if (Array.isArray(m.rolo)) rolo = [...m.rolo, ...rolo];
      if (Array.isArray(m.docs)) docs = [...m.docs, ...docs.filter(d => !m.docs.some(x => x.id === d.id))];
      temAnterior = !!m.temAnterior;
    }
    mural.chave = 'm:' + mid; for (const p of ps || []) aplicaPag(meu, p);
    await leLivro(meu); await leLivro(mural);
    for (const k of await pr(bd.transaction('fotos').objectStore('fotos').getAllKeys())) fotosLocais.add(k);
    varreFotos();
  } catch (e) { bd = null; console.warn('caderno: sem armazenamento', e); }
  for (const l of [meu, mural]) for (const i of l.itens.values()) l.v = Math.max(l.v, i.vg, i.vc);
  for (const p of meu.pags.values()) meu.v = Math.max(meu.v, p.v);
}
/** Joga fora fotos que nada mais usa (cópias antigas dos cadernos dos amigos). */
async function varreFotos() {
  const usa = new Set(rolo.map(f => f.id));
  const t = await pr(bd.transaction('itens').objectStore('itens').getAll()); for (const r of t) if (r.t === 'foto' && r.d) usa.add(r.d.f);
  const velhas = await pr(bd.transaction('kv').objectStore('kv').get('anterior')); for (const f of velhas?.rolo || []) usa.add(f.id);
  const s = bd.transaction('fotos', 'readwrite').objectStore('fotos'), lim = Date.now() - 2 * 864e5;
  const c = s.openCursor(); c.onsuccess = () => { const k = c.result; if (!k) return; if (!usa.has(k.key) && (k.value.ts || 0) < lim && !rolo.some(f => f.id === k.key)) { k.delete(); fotosLocais.delete(k.key); } k.continue(); };
}
async function guardaFoto(id, d) {
  fotosMem.set(id, d); if (!bd) return true;
  try { const t = bd.transaction('fotos', 'readwrite'); t.objectStore('fotos').put({ d, ts: Date.now() }, id); await pt(t); fotosLocais.add(id); fotosMem.delete(id); return true; }
  catch { avisaDisco(); return false; }
}
async function leFoto(id) {
  if (fotosMem.has(id)) return fotosMem.get(id); if (!bd || !fotosLocais.has(id)) return null;
  try { return (await pr(bd.transaction('fotos').objectStore('fotos').get(id)))?.d || null; } catch { return null; }
}
const temFoto = id => fotosLocais.has(id) || fotosMem.has(id);
const imgs = new Map(); // id -> {img,ok,carregando,em}
function imagem(id) {
  let r = imgs.get(id); if (r) { r.em = agora(); if (r.ok) return r.img; }
  if (!r) imgs.set(id, r = { em: agora() });
  if (!r.carregando && temFoto(id)) {
    r.carregando = true;
    leFoto(id).then(d => {
      if (!d) { r.carregando = false; return; } const im = new Image();
      im.onload = () => { if (im.naturalWidth > 2100 || im.naturalHeight > 2100) return; r.img = im; r.ok = true; T.sujoBase = true; pinta(); podaImgs(); };
      im.src = d;
    });
  }
  return null;
}
function podaImgs() { if (imgs.size > 90) { const v = [...imgs].sort((a, b) => a[1].em - b[1].em).slice(0, 25); for (const [k] of v) imgs.delete(k); } }

/* ---------- rede ---------- */
const outros = () => { try { return (rede?.jogadores?.() || []).filter(j => j.id !== rede.eu); } catch { return []; } };
const meuNome = () => { try { return str(rede?.jogadores?.().find(j => j.id === rede.eu)?.nome, 24) || 'Eu'; } catch { return 'Eu'; } };
const minhaCor = () => { try { const c = rede.jogadores().find(j => j.id === rede.eu)?.cor; return ehCor(c) ? c : '#c9a25f'; } catch { return '#c9a25f'; } };
const para = (id, t, d) => { try { rede.dizA(id, 'cad.' + t, d); } catch (e) { console.warn('caderno', e); } };
const todos = (t, d) => { try { rede.diz('cad.' + t, d); } catch (e) { console.warn('caderno', e); } };
const voa = (t, d) => { try { rede.rapido('cad.' + t, d); } catch { /* efêmero */ } };
function emLotes(lista) { // abaixo de 12 mil caracteres: acima disso a rede fatia e pode trocar a ordem
  const r = []; let a = [], n = 0;
  for (const o of lista) { const t = JSON.stringify(o).length; if (n + t > 9500 && a.length) { r.push(a); a = []; n = 0; } a.push(o); n += t; }
  if (a.length) r.push(a); return r;
}
function manda() {
  clearTimeout(redeTimer); redeTimer = 0;
  const ha = outros().length;
  if (ha) for (const [l, m] of redeItens) {
    const it = []; for (const [id, q] of m) { const i = l.itens.get(id); if (i) it.push(serial(i, q.g && q.c ? '' : q.g ? 'g' : 'c')); }
    if (l === mural) for (const lote of emLotes(it)) todos('m', { mid, it: lote });
    else if (l === meu) for (const lote of emLotes(it)) todos('l', { it: lote, v: meu.v });
  }
  if (ha && pagsRede.size) todos('l', { p: [...pagsRede].map(i => meu.pags.get(i)).filter(Boolean), v: meu.v });
  redeItens.clear(); pagsRede.clear();
}
function presenca() {
  const js = outros(), ids = new Set(js.map(j => j.id));
  for (const j of js) {
    let a = amigos.get(j.id);
    if (!a) { a = { id: j.id, livro: new Livro('amigo', ''), pedido: 0, oi: 0 }; amigos.set(j.id, a); }
    a.nome = str(j.nome, 24) || 'Alguém'; a.cor = ehCor(j.cor) ? j.cor : '#c9a25f'; a.presente = j.vivo !== false;
    if (!a.oi) { a.oi = agora(); diOi(j.id, true); }
  }
  for (const a of amigos.values()) if (!ids.has(a.id)) { a.presente = false; a.oi = 0; a.sel = a.cur = a.risco = null; }
  acertaMural(); if (T.aberto) { lado(); T.sujoBase = true; pinta(); }
}
const diOi = (id, r) => para(id, 'oi', { u: uid, r: r ? 1 : 0, v: amigos.get(id)?.livro.completo ? amigos.get(id).livro.v : 0 });
const enviando = new Map();
function mandaLivro(id, desde) {
  if (enviando.has(id)) return; manda();
  const v = meu.v, zero = !desde || desde > v;
  const tudo = [...meu.pags.values()].filter(p => zero ? !p.del : p.v > desde).map(p => ({ p, v: p.v }))
    .concat([...meu.itens.values()].filter(i => zero ? !i.del : Math.max(i.vg, i.vc) > desde).map(i => ({ i, v: Math.max(i.vg, i.vc) })));
  tudo.sort((a, b) => (b.p ? 1 : 0) - (a.p ? 1 : 0) || a.v - b.v);
  const lotes = emLotes(tudo.map(o => o.p ? { pag: o.p } : serial(o.i))); if (!lotes.length) lotes.push([]);
  let k = 0;
  const passo = () => {
    if (!outros().some(j => j.id === id)) { enviando.delete(id); return; }
    const a = lotes[k];
    para(id, 'l', { ini: k === 0 && zero ? 1 : 0, fim: k === lotes.length - 1 ? 1 : 0, v, p: a.filter(o => o.pag).map(o => o.pag), it: a.filter(o => !o.pag) });
    if (++k < lotes.length) enviando.set(id, setTimeout(passo, 90)); else enviando.delete(id);
  };
  enviando.set(id, 1); passo();
}
function chegouItem(l, i, a) {
  if (!i) return;
  if (i.t === 'foto' && !i.del) querFoto(i.d.f, l === mural ? i.a : a.uid, false);
  if (a?.risco?.id === i.id) a.risco = null;
  if (l === mural) discoItens.set(l.chave + '/' + i.id, [l, i.id]);
}
function resumoMural() { let h = 0; for (const i of mural.itens.values()) h ^= resumo53(i.id + i.vg + i.bg + i.vc + i.bc, 3) | 0; return h; }
let muralFalhas = 0, muralPedido = -1e9;
function pedeMural() {
  const anf = outros().find(j => j.anf); if (!anf || rede.anfitriao || agora() - muralPedido < 5000) return;
  muralPedido = agora(); manda(); para(anf.id, 'md', { mid, t: [...mural.itens.values()].map(i => [i.id, i.vg, i.bg, i.vc, i.bc]) });
}
function acertaMural() {
  if (!rede) return; const m = estado?.get?.('caderno.mural');
  if (ehId(m)) { if (m !== mid) trocaMural(m); else if (muralPedido < 0) pedeMural(); }
  else if (rede.anfitriao) try { estado?.acao?.('caderno.mural', { mid }); } catch { /* sem sala */ }
}
async function trocaMural(novo) {
  manda(); await grava(); if (mid === novo) return;
  mid = novo; mural = new Livro('mural', 'm:' + mid); meta(); await leLivro(mural);
  for (const i of mural.itens.values()) mural.v = Math.max(mural.v, i.vg, i.vc);
  muralPedido = -1e9; pedeMural(); if (T.aba === 'mural') { T.sel = []; barra(); } T.sujoBase = true; pinta();
}
const quando = new Map(); // limite simples de pedidos por pessoa
function folga(id, t, ms) { const k = id + t, a = agora(); if (a - (quando.get(k) ?? -1e9) < ms) return false; quando.set(k, a); return true; }

function ligaRede() {
  const on = (t, f) => rede.on('cad.' + t, (d, de) => {
    if (!d || typeof d !== 'object' || de === rede.eu) return;
    let a = amigos.get(de); if (!a) { presenca(); a = amigos.get(de); } if (a) try { f(d, a, de); } catch (e) { console.warn('caderno: mensagem ignorada', e); }
  });
  on('oi', (d, a, de) => {
    if (ehId(d.u)) { a.uid = d.u; for (const b of amigos.values()) if (b !== a && !b.presente && b.uid === a.uid) amigos.delete(b.id); }
    if (d.r) { diOi(de, false); clearTimeout(enviando.get(de)); enviando.delete(de); for (const k of mandadas.keys()) if (k.startsWith(de + ':')) mandadas.delete(k); } // chegou agora ou recarregou: recomeça o envio
    if (vOk(d.v) && d.v && d.v === meu.v) return; mandaLivro(de, vOk(d.v) ? d.v : 0);
  });
  on('quero', (d, a, de) => { if (folga(de, 'q', 3000)) mandaLivro(de, vOk(d.v) ? d.v : 0); });
  on('l', (d, a) => {
    if (d.ini) { const v = a.livro; a.livro = new Livro('amigo', ''); a.livro.itens = new Map(); a.antigo = v; }
    const l = a.livro; a.chegou = agora();
    if (Array.isArray(d.p)) for (const p of d.p.slice(0, 300)) aplicaPag(l, p);
    if (Array.isArray(d.it)) for (const r of d.it.slice(0, 2000)) chegouItem(l, aplica(l, r), a);
    if (d.fim) l.completo = true; if (l.completo && vOk(d.v)) l.v = Math.max(l.v, d.v);
    if (T.aba !== 'amigos') marca('amigos'); if (T.aberto && T.aba === 'amigos') { if (d.p?.length || d.ini) lado(); if (T.amigo === a.id) { T.sujoBase = true; pinta(); } }
  });
  on('pulso', (d, a, de) => {
    const l = a.livro;
    if (vOk(d.v) && agora() - (a.chegou || -1e9) > 1500 && agora() - a.pedido > 8000) {
      const falta = !l.completo || l.v < d.v || l.v > d.v, torto = !falta && l.vivos() !== d.n;
      if (falta || torto) { a.pedido = agora(); para(de, 'quero', { v: l.completo && !torto && l.v < d.v ? l.v : 0 }); }
    }
    if (outros().find(j => j.id === de)?.anf && d.mid === mid) { if (d.mh !== resumoMural()) { if (++muralFalhas >= 2) { muralFalhas = 0; pedeMural(); } } else muralFalhas = 0; }
  });
  on('m', (d, a) => {
    if (d.mid !== mid || !Array.isArray(d.it)) return; let n = 0;
    for (const r of d.it.slice(0, 2000)) { const i = aplica(mural, r); if (i) { n++; chegouItem(mural, i, a); } }
    if (!n) return; agenda(); if (T.aba !== 'mural') marca('mural');
    else { const antes = T.sel.length; T.sel = T.sel.filter(id => vivo(mural, id)); if (antes !== T.sel.length) barra(); if (E.item && !vivo(mural, E.item)) { E.perdeu = true; fimEdicao(); } }
    T.sujoBase = true; pinta();
  });
  on('md', (d, a, de) => {
    if (d.mid !== mid || !Array.isArray(d.t) || !folga(de, 'md', 3000)) return; manda();
    const dele = new Map(); for (const r of d.t.slice(0, MAX.itens * 2)) if (Array.isArray(r) && ehId(r[0]) && vOk(r[1]) && vOk(r[3])) dele.set(r[0], r);
    const envia = [], quer = [];
    for (const i of mural.itens.values()) { const r = dele.get(i.id); if (!r || maior(i.vg, i.bg, r[1], str(r[2], 24)) || maior(i.vc, i.bc, r[3], str(r[4], 24))) envia.push(serial(i)); }
    for (const [id, r] of dele) { const i = mural.itens.get(id); if (!i || maior(r[1], str(r[2], 24), i.vg, i.bg) || maior(r[3], str(r[4], 24), i.vc, i.bc)) quer.push(id); }
    emLotes(envia).forEach((it, k) => setTimeout(() => para(de, 'm', { mid, it }), k * 90));
    if (quer.length) para(de, 'mq', { mid, ids: quer });
  });
  on('mq', (d) => {
    if (d.mid !== mid || !Array.isArray(d.ids)) return;
    emLotes(d.ids.slice(0, MAX.itens * 2).map(i => mural.itens.get(i)).filter(Boolean).map(i => serial(i))).forEach((it, k) => setTimeout(() => todos('m', { mid, it }), k * 90));
  });
  on('fq', (d, a, de) => { const k = de + ':' + d.id; if (ehFoto(d.id) && saida.length < 400 && agora() - (mandadas.get(k) ?? -1e9) > 40000) { mandadas.set(k, agora()); saida.push([de, d.id]); entrega(); } });
  on('f', (d, a) => {
    const f = faltam.get(d.id); if (!f) return; if (voo?.id === d.id) voo = null;
    if (ehImagem(d.d) && idDaFoto(d.d) === d.id) { faltam.delete(d.id); guardaFoto(d.id, d.d).then(() => { imgs.delete(d.id); T.sujoBase = true; pinta(); }); }
    else { f.nega.add(a.id); f.quando = agora() + 1000; }
    bomba();
  });
  on('sel', (d, a) => { a.sel = Array.isArray(d.ids) ? { ids: new Set(d.ids.slice(0, 500).filter(ehId)), t: agora() } : null; pinta(); });
  on('cur', (d, a) => { a.cur = { x: num(d.x, -500, 5000, 0), y: num(d.y, -500, 5000, 0), t: agora() }; if (T.aba === 'mural') pinta(); });
  on('risco', (d, a) => {
    if (!ehId(d.id) || !Array.isArray(d.p) || d.p.length > 600 || d.p.some(v => typeof v !== 'number' || !isFinite(v)) || !(d.pg === 'mural' || ehId(d.pg))) return;
    if ((d.pg === 'mural' ? mural : a.livro).itens.has(d.id)) return;
    if (a.risco?.id !== d.id) a.risco = { id: d.id, pg: d.pg, cor: ehCor(d.c) ? d.c : '#26211c', esp: num(d.e, .5, 120, 4), m: !!d.m, p: [] };
    const o = num(d.o, 0, 5000, 0) & ~1, q = a.risco.p; a.risco.p = [...q.slice(0, o), ...d.p.slice(0, d.p.length & ~1)]; a.risco.t = agora(); pinta();
  });
  rede.on('@jogadores', presenca); rede.on('@conexao', presenca);
  rede.on('@anfitriao', () => { muralPedido = -1e9; presenca(); pedeMural(); });
  setInterval(() => { if (!outros().length) return; acertaMural(); manda(); todos('pulso', { v: meu.v, n: meu.vivos(), mid, mh: resumoMural() }); }, 15000);
  setInterval(() => { bomba(); avisaSel(); }, 700);
  presenca();
}
/* fotos: pedidas uma a uma, primeiro as que estão na tela; cada uma viaja uma vez só */
const faltam = new Map(), saida = [], mandadas = new Map(); let voo = null, entregando = false;
function querFoto(id, donoUid, ja) {
  if (temFoto(id)) return; let f = faltam.get(id);
  if (!f) { if (faltam.size > 600) return; faltam.set(id, f = { donos: new Set(), nega: new Set(), quando: 0, em: 0 }); }
  if (donoUid) f.donos.add(donoUid); if (ja) f.em = agora();
}
function bomba() {
  if (!rede || !faltam.size) return; const t = agora(); if (voo) { if (t - voo.t < 45000) return; faltam.get(voo.id)?.nega.add(voo.de); voo = null; }
  const on = [...amigos.values()].filter(a => a.presente); if (!on.length) return;
  const [id, f] = [...faltam].filter(([, f]) => f.quando <= t).sort((a, b) => b[1].em - a[1].em)[0] || []; if (!id) return;
  const fontes = on.filter(a => !f.nega.has(a.id)).sort((a, b) => f.donos.has(b.uid) - f.donos.has(a.uid));
  if (!fontes.length) { f.nega.clear(); f.quando = t + 20000; return; }
  voo = { id, de: fontes[0].id, t }; para(fontes[0].id, 'fq', { id });
}
async function entrega() {
  if (entregando) return; entregando = true;
  while (saida.length) { const [de, id] = saida.shift(); const d = await leFoto(id); para(de, 'f', d ? { id, d } : { id, nao: 1 }); await new Promise(r => setTimeout(r, d ? 250 : 20)); }
  entregando = false;
}
/* no mural: quem está segurando o quê (solta sozinho se a pessoa parar de mexer) */
let ultSel = '', ultSelT = 0, ultUso = 0;
function avisaSel(ja) {
  if (!rede || !outros().length) return;
  const ids = T.aberto && T.aba === 'mural' && agora() - ultUso < 20000 ? (E.item ? [E.item] : T.sel) : [], k = ids.join();
  if (k === ultSel && (!ids.length || (!ja && agora() - ultSelT < 2000))) return;
  ultSel = k; ultSelT = agora(); todos('sel', { ids });
}
function preso(id) { if (T.aba !== 'mural') return null; for (const a of amigos.values()) if (a.presente && a.sel && agora() - a.sel.t < 5000 && a.sel.ids.has(id)) return a; return null; }

/* ---------- geometria e pintura ---------- */
const medida = document.createElement('canvas').getContext('2d');
const fonte = (d, tam) => `${tam}px ${d.f ? FMAQ : FMAO}`;
function quebra(tx, larg, f) {
  medida.font = f; const r = [];
  for (const par of tx.split('\n')) {
    let lin = '';
    for (let p of par.split(/(?<=\s)/)) {
      if (medida.measureText(lin + p.trimEnd()).width <= larg) { lin += p; continue; }
      if (lin) { r.push(lin); lin = ''; }
      while (p.length > 1 && medida.measureText(p.trimEnd()).width > larg) { let n = p.length - 1; while (n > 1 && medida.measureText(p.slice(0, n)).width > larg) n--; r.push(p.slice(0, n)); p = p.slice(n); }
      lin = p;
    }
    r.push(lin);
  }
  return r;
}
const altTexto = (d, w) => Math.max(1, quebra(d.tx || ' ', w, fonte(d, d.tam)).length) * d.tam * 1.35;
/** Curva que passa pelos pontos, com quinas preservadas. */
function curva(p, sx = 1, sy = 1) {
  const c = new Path2D(), n = p.length / 2, X = i => p[i * 2] * sx, Y = i => p[i * 2 + 1] * sy;
  c.moveTo(X(0), Y(0)); if (n < 2) { c.lineTo(X(0) + .01, Y(0)); return c; }
  const tan = i => {
    const k = Math.max(0, i - 1), m = Math.min(n - 1, i + 1); let ax = X(i) - X(k), ay = Y(i) - Y(k), bx = X(m) - X(i), by = Y(m) - Y(i);
    const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb;
    if (k !== i && m !== i && ax * bx + ay * by < .35) return null; const x = ax + bx, y = ay + by, l = Math.hypot(x, y) || 1; return [x / l, y / l];
  };
  let t0 = tan(0);
  for (let i = 1; i < n; i++) {
    const t1 = tan(i), x0 = X(i - 1), y0 = Y(i - 1), x1 = X(i), y1 = Y(i), l = Math.hypot(x1 - x0, y1 - y0) / 3;
    c.bezierCurveTo(t0 ? x0 + t0[0] * l : x0 + (x1 - x0) / 3, t0 ? y0 + t0[1] * l : y0 + (y1 - y0) / 3, t1 ? x1 - t1[0] * l : x1 - (x1 - x0) / 3, t1 ? y1 - t1[1] * l : y1 - (y1 - y0) / 3, x1, y1); t0 = t1;
  }
  return c;
}
function simplifica(p, eps) {
  const n = p.length / 2; if (n < 3) return p; const fica = new Uint8Array(n); fica[0] = fica[n - 1] = 1; const pilha = [[0, n - 1]];
  while (pilha.length) {
    const [a, b] = pilha.pop(); const ax = p[a * 2], ay = p[a * 2 + 1], dx = p[b * 2] - ax, dy = p[b * 2 + 1] - ay, l = dx * dx + dy * dy; let m = 0, k = -1;
    for (let i = a + 1; i < b; i++) { const px = p[i * 2] - ax, py = p[i * 2 + 1] - ay, t = l ? limita((px * dx + py * dy) / l, 0, 1) : 0, d = (px - t * dx) ** 2 + (py - t * dy) ** 2; if (d > m) { m = d; k = i; } }
    if (m > eps * eps) { fica[k] = 1; pilha.push([a, k], [k, b]); }
  }
  const r = []; for (let i = 0; i < n; i++) if (fica[i]) r.push(p[i * 2], p[i * 2 + 1]); return r;
}
const centro = g => [g.x + g.w / 2, g.y + g.h / 2];
const paraLocal = (g, x, y) => { const [cx, cy] = centro(g), [a, b] = gira(x - cx, y - cy, -g.r); return [a + g.w / 2, b + g.h / 2]; };
const paraFora = (g, x, y) => { const [cx, cy] = centro(g), [a, b] = gira(x - g.w / 2, y - g.h / 2, g.r); return [a + cx, b + cy]; };
function caixa(l, i) {
  if (LIGA(i.t)) { const [a, b, c, d] = pontas(l, i); return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]; }
  const q = [[0, 0], [i.g.w, 0], [i.g.w, i.g.h], [0, i.g.h]].map(([x, y]) => paraFora(i.g, x, y));
  return [Math.min(...q.map(p => p[0])), Math.min(...q.map(p => p[1])), Math.max(...q.map(p => p[0])), Math.max(...q.map(p => p[1]))];
}
function pontas(l, i) {
  const A = i.d.de && vivo(l, i.d.de), B = i.d.para && vivo(l, i.d.para), g = i.g;
  const ok = o => o && o.g.pg === g.pg && !LIGA(o.t);
  let p1 = ok(A) ? centro(A.g) : [g.x, g.y], p2 = ok(B) ? centro(B.g) : [g.x + g.w, g.y + g.h];
  const borda = (o, c, alvo) => { const [dx, dy] = gira(alvo[0] - c[0], alvo[1] - c[1], -o.g.r), l = Math.hypot(dx, dy) || 1, t = Math.min((o.g.w / 2 + 7) / Math.max(1e-6, Math.abs(dx)), (o.g.h / 2 + 7) / Math.max(1e-6, Math.abs(dy))); return t >= 1 || l < 1 ? c : [c[0] + (alvo[0] - c[0]) * t, c[1] + (alvo[1] - c[1]) * t]; };
  const q1 = ok(A) ? borda(A, p1, p2) : p1, q2 = ok(B) ? borda(B, p2, p1) : p2; return [q1[0], q1[1], q2[0], q2[1]];
}
function pintaLiga(c, x1, y1, x2, y2, cor, esp, seta) {
  c.save(); c.strokeStyle = c.fillStyle = cor; c.lineWidth = esp; c.lineCap = 'round';
  const l = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1), t = seta ? Math.min(l * .5, 10 + esp * 2.6) : 0;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - Math.cos(a) * t * .8, y2 - Math.sin(a) * t * .8); c.stroke();
  if (seta) { c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - Math.cos(a - .42) * t, y2 - Math.sin(a - .42) * t); c.lineTo(x2 - Math.cos(a + .42) * t, y2 - Math.sin(a + .42) * t); c.closePath(); c.fill(); }
  c.restore();
}
function linhasDe(i, larg, f, tx) { const k = larg.toFixed(1) + f; if (i._k !== k || i._d !== i.d) { i._k = k; i._d = i.d; i._l = quebra(tx, larg, f); } return i._l; }
function pintaItem(c, l, i) {
  const { g, d } = i;
  if (LIGA(i.t)) { const [a, b, x, y] = pontas(l, i); pintaLiga(c, a, b, x, y, d.cor, d.esp, i.t === 'seta'); return; }
  c.save(); const [cx, cy] = centro(g); c.translate(cx, cy); if (g.r) c.rotate(g.r); c.translate(-g.w / 2, -g.h / 2);
  if (i.t === 'traco') {
    const k = g.w + 'x' + g.h; if (i._pk !== k || i._pd !== d) { i._pk = k; i._pd = d; i._p = curva(d.p, g.w / d.w0, g.h / d.h0); }
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = d.cor; c.lineWidth = d.esp * Math.min(3, Math.max(.3, (g.w / d.w0 + g.h / d.h0) / 2));
    if (d.m) { c.globalAlpha = .55; c.globalCompositeOperation = 'multiply'; } c.stroke(i._p);
  } else if (i.t === 'texto') {
    c.fillStyle = d.cor; c.textBaseline = 'middle'; const f = fonte(d, d.tam), ls = linhasDe(i, g.w, f, d.tx); c.font = f;
    ls.forEach((s, k) => c.fillText(s, 0, (k + .5) * d.tam * 1.35));
  } else if (i.t === 'post') {
    sombra(c); c.fillStyle = d.fundo; c.fillRect(0, 0, g.w, g.h); semSombra(c);
    c.fillStyle = 'rgba(0,0,0,.06)'; c.fillRect(0, 0, g.w, Math.min(26, g.h * .14));
    const [tam, ls] = ajustaPost(i); c.fillStyle = d.cor; c.textBaseline = 'middle'; c.font = fonte({}, tam);
    ls.forEach((s, k) => c.fillText(s, 14, 26 + (k + .5) * tam * 1.3));
  } else if (i.t === 'foto') {
    const m = g.w * .035, ah = (g.w - 2 * m) / d.ar; sombra(c); c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, g.w, g.h); semSombra(c);
    const im = imagem(d.f); if (im) c.drawImage(im, m, m, g.w - 2 * m, ah);
    else { c.fillStyle = '#3a342d'; c.fillRect(m, m, g.w - 2 * m, ah); c.fillStyle = '#d9cbb0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${g.w * .05}px Georgia,serif`; c.fillText('Revelando a foto…', g.w / 2, m + ah / 2); c.textAlign = 'left'; if (!temFoto(d.f)) querFoto(d.f, i.a, true); }
    if (d.leg) { const b = g.h - m - ah; let t = b * .55; const f = s => fonte({}, s); medida.font = f(t); const w = medida.measureText(d.leg).width, max = g.w - 2 * m; if (w > max) t = Math.max(t * .5, t * max / w); let ls = quebra(d.leg, max, f(t)); if (ls.length > 2) { ls = ls.slice(0, 2); ls[1] = ls[1].trimEnd().slice(0, -1) + '…'; } c.font = f(t); c.fillStyle = '#26211c'; c.textAlign = 'center'; c.textBaseline = 'middle'; ls.forEach((s, k) => c.fillText(s.trimEnd(), g.w / 2, m + ah + b / 2 + (k - (ls.length - 1) / 2) * t * 1.15)); }
  } else if (i.t === 'doc') {
    sombra(c); c.fillStyle = '#efe3c4'; c.fillRect(0, 0, g.w, g.h); semSombra(c); c.strokeStyle = 'rgba(90,60,20,.35)'; c.lineWidth = 1; c.strokeRect(6, 6, g.w - 12, g.h - 12);
    c.beginPath(); c.rect(8, 8, g.w - 16, g.h - 16); c.clip(); c.fillStyle = '#2b2118'; c.textBaseline = 'middle';
    const f1 = 'bold 21px Georgia,serif', f2 = `17px ${FMAQ}`; let y = 32; c.font = f1; for (const s of quebra(d.tit, g.w - 40, f1).slice(0, 3)) { c.font = f1; c.fillText(s, 20, y); y += 26; }
    c.fillRect(20, y - 6, g.w - 40, 1); y += 12; const ls = linhasDe(i, g.w - 40, f2, d.tx), max = Math.max(1, Math.floor((g.h - y - 8) / 22)); c.font = f2;
    ls.slice(0, max).forEach((s, k) => c.fillText(k === max - 1 && ls.length > max ? '… (dois cliques para ler)' : s, 20, y + k * 22));
  }
  c.restore();
}
function ajustaPost(i) {
  const { g, d } = i, k = g.w + '|' + g.h; if (i._k === k && i._d === d) return i._l; let t = d.tam, ls;
  for (; ; t *= .9) { ls = quebra(d.tx, g.w - 28, fonte({}, t)); if (t < 11 || ls.length * t * 1.3 <= g.h - 34) break; }
  i._k = k; i._d = d; return i._l = [t, ls];
}
const sombra = c => { c.shadowColor = 'rgba(30,18,5,.38)'; c.shadowBlur = 9 * T.vis.e * T.dpr; c.shadowOffsetY = 4 * T.vis.e * T.dpr; };
const semSombra = c => { c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetY = 0; };
let cortica = null;
function pintaFolha(c, papel) {
  const { w, h } = folha(); c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 26 * T.dpr; c.shadowOffsetY = 8 * T.dpr;
  if (T.aba === 'mural') {
    if (!cortica) { const t = document.createElement('canvas'); t.width = t.height = 256; const x = t.getContext('2d'); x.fillStyle = '#d3b083'; x.fillRect(0, 0, 256, 256); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 1500; k++) { x.fillStyle = rnd() < .5 ? 'rgba(110,72,34,.16)' : 'rgba(255,232,196,.2)'; x.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 2.4); } cortica = t; }
    c.fillStyle = '#5a3a20'; c.fillRect(-22, -22, w + 44, h + 44); semSombra(c); c.fillStyle = c.createPattern(cortica, 'repeat'); c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(40,22,8,.5)'; c.lineWidth = 5; c.strokeRect(2, 2, w - 4, h - 4); c.restore(); return;
  }
  c.fillStyle = '#e3d6b8'; c.fillRect(7, 7, w, h); semSombra(c); c.fillStyle = '#f5edd9'; c.fillRect(0, 0, w, h);
  c.lineWidth = 1; c.strokeStyle = 'rgba(70,105,150,.24)'; c.beginPath();
  if (papel !== 2) for (let y = papel ? 40 : 88; y < h - 10; y += 40) { c.moveTo(papel ? 60 : 0, y); c.lineTo(w, y); }
  if (papel === 1) for (let x = 60; x < w; x += 40) { c.moveTo(x, 0); c.lineTo(x, h); } c.stroke();
  if (papel === 0) { c.strokeStyle = 'rgba(180,60,50,.4)'; c.beginPath(); c.moveTo(96, 0); c.lineTo(96, h); c.stroke(); }
  for (let y = 34; y < h - 20; y += 52) { c.fillStyle = '#2a201a'; c.beginPath(); c.arc(24, y, 8, 0, 7); c.fill(); c.strokeStyle = '#9b938a'; c.lineWidth = 5; c.beginPath(); c.ellipse(5, y - 3, 20, 8, -.18, .5, 5.9); c.stroke(); c.strokeStyle = '#d8d2c8'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(5, y - 4.5, 20, 8, -.18, .5, 5.9); c.stroke(); }
  c.restore();
}

/* ---------- tela ---------- */
const T = {
  pronto: false, aberto: false, aba: 'meu', pg: null, amigo: null, amigoPg: null, sel: [], ferr: 'caneta', gaveta: null, vis: { e: 1, x: 0, y: 0 }, dpr: 1, W: 0, H: 0,
  cor: TINTAS[0][0], corM: MARCAS[0][0], corP: POSTS[0][0], ie: { caneta: 1, marca: 1, borracha: 1 }, tam: 30, letra: 0, gesto: null, escondidos: null, area: null, sujoBase: true, busca: '', em: 0,
};
const E = { item: null, op: null, ta: null, novo: false, perdeu: false };
let R = {}; // elementos
const livro = () => T.aba === 'meu' ? meu : T.aba === 'mural' ? mural : amigos.get(T.amigo)?.livro || new Livro('amigo', '');
const pagina = () => T.aba === 'meu' ? T.pg : T.aba === 'mural' ? 'mural' : T.amigoPg;
const folha = () => T.aba === 'mural' ? MURAL : FOLHA;
const edita = () => T.aba !== 'amigos';
function el(tag, p, ...f) {
  const e = document.createElement(tag);
  for (const k in p || {}) { const v = p[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'cls') e.className = v; else if (k === 'txt') e.textContent = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...f.flat().filter(x => x != null && x !== false)); return e;
}
const DES = {
  mover: 'M5 3l14 8-6 1.6L10 19z', caneta: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', marca: 'M8 14l8-10 5 4-8 10zM8 14l5 4-2 2H5zM3 22h10', borracha: 'M9 20L3 14 13 4l7 7-9 9zM8 9l7 7M9 20h12', texto: 'M5 6V4h14v2M12 4v16M9 20h6',
  post: 'M4 4h16v11l-5 5H4zM15 20v-5h5', seta: 'M4 20L19 5M10 5h9v9', linha: 'M4 20L20 4', mao: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  foto: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 100-8 4 4 0 000 8z', doc: 'M6 2h9l4 4v16H6zM15 2v4h4M9 11h7M9 15h7', desfaz: 'M8 5L3 10l5 5M3 10h11a6 6 0 010 12h-3', refaz: 'M16 5l5 5-5 5M21 10H10a6 6 0 000 12h3', fecha: 'M5 5l14 14M19 5L5 19',
  lixo: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6', frente: 'M8 8h12v12H8zM4 14V4h10', tras: 'M4 4h12v12H4zM18 10h2v10H10v-2', dupla: 'M8 8h12v12H8zM4 16V4h12M14 11v6M11 14h6', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', lapis: 'M4 20l1-5L16 4l4 4L9 19z', cima: 'M6 15l6-6 6 6', baixo: 'M6 9l6 6 6-6',
  menu: 'M4 6h16M4 12h16M4 18h16', copia: 'M4 4h11v11H4zM9 19h11V8M12 9v0', le: 'M2 5c4-2 7-1 10 1 3-2 6-3 10-1v14c-4-2-7-1-10 1-3-2-6-3-10-1zM12 6v14', mural: 'M3 4h18v14H3zM8 22l4-4 4 4M8 9h4M8 13h8', ajusta: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
};
function icone(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', DES[n]); s.append(p); return s; }
function bt(ic, tit, fn, o = {}) { return el('button', { type: 'button', cls: 'cad-b ' + (o.cls || ''), title: tit, 'aria-label': tit, 'data-a': o.a, 'aria-pressed': o.on == null ? null : String(!!o.on), onclick: e => { if (e.detail) e.currentTarget.blur(); fn(e); } }, ic && icone(ic), o.txt && el('span', { txt: o.txt })); }

function monta() {
  const css = new URL('./caderno.css', import.meta.url).href;
  if (![...document.querySelectorAll('link')].some(l => l.href === css)) document.head.append(el('link', { rel: 'stylesheet', href: css }));
  const aba = (id, t, curto) => el('button', { type: 'button', cls: 'cad-aba', role: 'tab', 'data-aba': id, onclick: () => { vaiAba(id); R.abas[id].blur(); } }, el('span', { cls: 'longo', txt: t }), el('span', { cls: 'curto', txt: curto }), el('i', { title: 'Tem novidade' }));
  R = { abas: { meu: aba('meu', 'Meu caderno', 'Meu'), amigos: aba('amigos', 'Cadernos dos amigos', 'Amigos'), mural: aba('mural', 'Mural do grupo', 'Mural') } };
  R.desf = bt('desfaz', 'Desfazer (Ctrl+Z)', () => desfaz(false), { a: 'desfazer' }); R.ref = bt('refaz', 'Refazer (Ctrl+Y)', () => desfaz(true), { a: 'refazer' });
  R.bFotos = bt('foto', 'Rolo de fotos', () => abreGaveta('fotos'), { txt: 'Fotos', cls: 'rot', a: 'fotos' }); R.bDocs = bt('doc', 'Documentos encontrados', () => abreGaveta('docs'), { txt: 'Documentos', cls: 'rot', a: 'docs' });
  R.pct = el('button', { type: 'button', cls: 'cad-pct', title: 'Ver a folha inteira', onclick: () => { ajusta(true); R.pct.blur(); } });
  R.bLado = bt('menu', 'Páginas', () => R.raiz.classList.toggle('lado'), { cls: 'so-cel', a: 'lado' });
  const topo = el('header', { cls: 'cad-topo' }, R.bLado, el('div', { cls: 'cad-abas', role: 'tablist' }, Object.values(R.abas)), el('div', { cls: 'cad-acoes' }, R.desf, R.ref, el('div', { cls: 'cad-zoom' }, bt('menos', 'Afastar', () => zoom(1 / 1.25)), R.pct, bt('mais', 'Aproximar', () => zoom(1.25))), R.bFotos, R.bDocs, bt('fecha', 'Fechar o caderno (Esc)', () => caderno.fecha(), { a: 'fechar', cls: 'fechar' })));
  R.ferr = el('nav', { cls: 'cad-ferr', 'aria-label': 'Ferramentas' });
  for (const [f, t] of [['mover', 'Selecionar e mover (V)'], ['caneta', 'Caneta (P)'], ['marca', 'Marca-texto (M)'], ['borracha', 'Borracha (E)'], ['texto', 'Texto (T)'], ['post', 'Post-it (B)'], ['seta', 'Seta (S)'], ['linha', 'Linha (L)'], ['mao', 'Arrastar a folha (H ou Espaço)']]) R.ferr.append(bt(f, t, () => pegaFerr(f), { a: f, on: false }));
  R.lado = el('aside', { cls: 'cad-lado' });
  R.base = el('canvas', { cls: 'cad-base' }); R.topo = el('canvas', { cls: 'cad-cima' }); R.barra = el('div', { cls: 'cad-barra' }); R.vazio = el('p', { cls: 'cad-vazio' });
  R.mesa = el('div', { cls: 'cad-mesa' }, R.base, R.topo, R.vazio, R.barra);
  R.gaveta = el('aside', { cls: 'cad-gaveta' }); R.modal = el('div', { cls: 'cad-modal' });
  R.raiz = el('div', { cls: 'cad', role: 'dialog', 'aria-label': 'Caderno' }, topo, el('div', { cls: 'cad-corpo' }, R.ferr, R.lado, R.mesa, R.gaveta), R.modal);
  R.raiz.hidden = true; R.aviso = el('div', { cls: 'cad-aviso', role: 'status' }); document.body.append(R.raiz, R.aviso);
  R.cb = R.base.getContext('2d'); R.ct = R.topo.getContext('2d'); gestos();
  new ResizeObserver(() => { if (T.aberto) mede(); }).observe(R.mesa);
  for (const ev of ['mousedown', 'mouseup', 'click', 'pointerdown', 'pointerup', 'pointermove', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'contextmenu']) R.raiz.addEventListener(ev, e => e.stopPropagation());
  R.raiz.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
}
let avisoT = 0;
function aviso(t, ms = 3600) { if (!R.aviso) return; R.aviso.textContent = t; R.aviso.classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => R.aviso.classList.remove('on'), ms); }
const marca = aba => R.abas?.[aba]?.classList.add('novo');
function mede() {
  const b = R.mesa.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), mudou = Math.abs(b.width - T.W) > 1 || Math.abs(b.height - T.H) > 1;
  if (!mudou && d === T.dpr) return; T.W = b.width; T.H = b.height; T.dpr = d;
  for (const c of [R.base, R.topo]) { c.width = Math.round(b.width * d); c.height = Math.round(b.height * d); }
  if (!E.ta) ajusta(); else poeTextarea(); T.sujoBase = true; pintaJa();
}
function ajusta(inteira) {
  const { w, h } = folha(), cel = T.W < 480, mx = cel ? 12 : 34, cima = 16, baixo = 74, cabe = Math.min((T.W - 2 * mx) / w, (T.H - cima - baixo) / h);
  const e = inteira ? cabe : Math.max(cabe, cel ? .42 : .2), v = T.vis; v.e = e;
  v.x = w * e <= T.W - 2 * mx + 1 ? (T.W - w * e) / 2 : mx; v.y = h * e <= T.H - cima - baixo + 1 ? cima + (T.H - cima - baixo - h * e) / 2 : cima; vistaMudou();
}
function zoom(f, x = T.W / 2, y = T.H / 2) { const v = T.vis, n = limita(v.e * f, .12, 5); f = n / v.e; v.x = x - (x - v.x) * f; v.y = y - (y - v.y) * f; v.e = n; vistaMudou(); }
function vistaMudou() { const { w, h } = folha(), v = T.vis, m = 80; v.x = limita(v.x, m - w * v.e, T.W - m); v.y = limita(v.y, m - h * v.e, T.H - m); R.pct.textContent = Math.round(v.e * 100) + '%'; T.sujoBase = true; if (E.ta) poeTextarea(); pinta(); }
const daTela = e => { const b = R.topo.getBoundingClientRect(), v = T.vis; return [(e.clientX - b.left - v.x) / v.e, (e.clientY - b.top - v.y) / v.e]; };

let quadroPedido = 0;
function pinta() { if (T.aberto && !quadroPedido) quadroPedido = requestAnimationFrame(pintaJa); }
function pintaJa() { cancelAnimationFrame(quadroPedido); quadroPedido = 0; if (!T.aberto || !T.W) return; if (T.sujoBase) pintaBase(); pintaTopo(); }
const pagina2ctx = c => { const v = T.vis, d = T.dpr; c.setTransform(d * v.e, 0, 0, d * v.e, d * v.x, d * v.y); };
function pintaBase() {
  T.sujoBase = false; const c = R.cb, l = livro(), pg = pagina(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, R.base.width, R.base.height);
  const amigoSem = T.aba === 'amigos' && !l.pags.get(pg), lista = l.lista(pg);
  R.vazio.textContent = amigoSem ? (outros().length || amigos.size ? 'Escolha um amigo na lista. O caderno aparece assim que chegar.' : 'Quando seus amigos entrarem na sala, os cadernos deles aparecem aqui, ao vivo.') : !lista.length && !E.ta && !T.gesto && edita() ? (T.aba === 'mural' ? 'O mural é de todos: o que um coloca, todos veem na hora.' : 'Folha em branco. Desenhe, escreva ou cole uma foto.') : '';
  if (amigoSem) return; pagina2ctx(c); pintaFolha(c, l.pags.get(pg)?.papel || 0);
  c.save(); c.beginPath(); const f = folha(); c.rect(0, 0, f.w, f.h); c.clip();
  const ap = T.gesto?.frag, v = T.vis, ax = -v.x / v.e, ay = -v.y / v.e, bx = ax + T.W / v.e, by = ay + T.H / v.e;
  for (const i of lista) {
    if (T.escondidos?.has(i.id) || i.id === E.item || ap?.has(i.id)) { if (ap?.has(i.id)) for (const p of ap.get(i.id)) pintaRisco(c, p, i.d.cor, i.d.esp, i.d.m); continue; }
    if (!LIGA(i.t)) { const m = Math.hypot(i.g.w, i.g.h) / 2 + 30, [x, y] = centro(i.g); if (x + m < ax || x - m > bx || y + m < ay || y - m > by) continue; }
    pintaItem(c, l, i);
  }
  c.restore();
}
function pintaRisco(c, p, cor, esp, m) { if (p.length < 2) return; c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = cor; c.lineWidth = esp; if (m) { c.globalAlpha = .55; c.globalCompositeOperation = 'multiply'; } c.beginPath(); c.moveTo(p[0], p[1]); if (p.length === 2) c.lineTo(p[0] + .01, p[1]); for (let i = 2; i < p.length - 2; i += 2) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); if (p.length > 2) c.lineTo(p[p.length - 2], p[p.length - 1]); c.stroke(); c.restore(); }
function pintaTopo() {
  const c = R.ct, l = livro(), pg = pagina(), e = T.vis.e, G = T.gesto; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, R.topo.width, R.topo.height); pagina2ctx(c);
  if (T.escondidos) for (const i of l.lista(pg)) if (T.escondidos.has(i.id)) pintaItem(c, l, i);
  if (G?.t === 'risco') pintaRisco(c, G.p, G.cor, G.esp, G.m);
  if (G?.t === 'liga') pintaLiga(c, G.x0, G.y0, G.x, G.y, T.cor, ESP.caneta[T.ie.caneta], T.ferr === 'seta');
  const t = agora(); let anda = false;
  for (const a of amigos.values()) {
    if (a.risco && t - a.risco.t < 5000 && (a.risco.pg === 'mural' ? T.aba === 'mural' : T.aba === 'amigos' && T.amigo === a.id && a.risco.pg === pg)) { pintaRisco(c, a.risco.p, a.risco.cor, a.risco.esp, a.risco.m); anda = true; }
    if (T.aba !== 'mural' || !a.presente) continue;
    if (a.sel && t - a.sel.t < 5000) for (const id of a.sel.ids) { const i = vivo(mural, id); if (i) { moldura(c, l, i, a.cor, false); const b = caixa(l, i); etiqueta(c, a.nome, a.cor, b[0], b[1] - 8 / e, e); anda = true; } }
    if (a.cur && t - a.cur.t < 6000) { const { x, y } = a.cur, s = 1 / e; c.fillStyle = a.cor; c.strokeStyle = '#1b130d'; c.lineWidth = s; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5 * s, y + 17 * s); c.lineTo(x + 14 * s, y + 10 * s); c.closePath(); c.fill(); c.stroke(); etiqueta(c, a.nome, a.cor, x + 12 * s, y + 36 * s, e); anda = true; }
  }
  if (anda && !T.relogioTopo) T.relogioTopo = setTimeout(() => { T.relogioTopo = 0; pinta(); }, 1000);
  for (const id of T.sel) { const i = vivo(l, id); if (i && id !== E.item) moldura(c, l, i, '#1769c2', T.sel.length === 1 && edita()); }
  if (G?.t === 'laco') { c.fillStyle = 'rgba(23,105,194,.12)'; c.strokeStyle = '#1769c2'; c.lineWidth = 1 / e; const a = [Math.min(G.x0, G.x), Math.min(G.y0, G.y), Math.abs(G.x - G.x0), Math.abs(G.y - G.y0)]; c.fillRect(...a); c.strokeRect(...a); }
  if (T.ferr === 'borracha' && T.mouse && edita()) { c.strokeStyle = '#1b130d'; c.lineWidth = 1.5 / e; c.beginPath(); c.arc(T.mouse[0], T.mouse[1], raio(), 0, 7); c.stroke(); }
}
const raio = () => ESP.borracha[T.ie.borracha] / Math.max(.5, T.vis.e) * .8;
function etiqueta(c, tx, cor, x, y, e) { c.save(); c.font = `600 ${13 / e}px system-ui,sans-serif`; const w = c.measureText(tx).width + 12 / e; c.fillStyle = '#1b130d'; c.fillRect(x, y - 19 / e, w, 19 / e); c.fillStyle = cor; c.fillRect(x, y - 19 / e, 4 / e, 19 / e); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(tx, x + 8 / e, y - 9 / e); c.restore(); }
function alcas(l, i) {
  if (LIGA(i.t)) { const [a, b, x, y] = pontas(l, i); return [['p1', a, b], ['p2', x, y]]; }
  const g = i.g, e = T.vis.e, r = [['nw', 0, 0], ['ne', g.w, 0], ['se', g.w, g.h], ['sw', 0, g.h]]; if (i.t === 'texto') r.push(['e', g.w, g.h / 2]); r.push(['gira', g.w / 2, -34 / e]);
  return r.map(([n, x, y]) => [n, ...paraFora(g, x, y)]);
}
function moldura(c, l, i, cor, com) {
  const e = T.vis.e; c.save(); c.strokeStyle = cor; c.lineWidth = 2 / e;
  if (LIGA(i.t)) { const [a, b, x, y] = pontas(l, i); c.setLineDash([6 / e, 5 / e]); c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); c.setLineDash([]); }
  else { const q = [[0, 0], [i.g.w, 0], [i.g.w, i.g.h], [0, i.g.h]].map(([x, y]) => paraFora(i.g, x, y)); c.beginPath(); q.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.stroke(); }
  if (com) for (const [n, x, y] of alcas(l, i)) { if (n === 'gira') { const [a, b] = paraFora(i.g, i.g.w / 2, 0); c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); } c.fillStyle = n === 'gira' ? cor : '#fff'; c.beginPath(); c.arc(x, y, 7 / e, 0, 7); c.fill(); c.stroke(); }
  c.restore();
}

/* ---------- mouse, toque e caneta ---------- */
function distSeg(px, py, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? limita(((px - x1) * dx + (py - y1) * dy) / l, 0, 1) : 0; return Math.hypot(px - x1 - t * dx, py - y1 - t * dy); }
function toca(l, i, x, y, tol) {
  if (LIGA(i.t)) { const p = pontas(l, i); return distSeg(x, y, ...p) < tol + i.d.esp / 2; }
  const [a, b] = paraLocal(i.g, x, y); if (a < -tol || b < -tol || a > i.g.w + tol || b > i.g.h + tol) return false; if (i.t !== 'traco') return true;
  const p = i.d.p, sx = i.g.w / i.d.w0, sy = i.g.h / i.d.h0, m = tol + i.d.esp / 2; if (p.length === 2) return true;
  for (let k = 0; k < p.length - 2; k += 2) if (distSeg(a, b, p[k] * sx, p[k + 1] * sy, p[k + 2] * sx, p[k + 3] * sy) < m) return true; return false;
}
function sob(x, y, tol = 8 / T.vis.e, semLiga, menos) { const l = livro(), a = l.lista(pagina()); for (let k = a.length - 1; k >= 0; k--) if (a[k].id !== menos && !(semLiga && (LIGA(a[k].t) || a[k].t === 'traco')) && toca(l, a[k], x, y, tol)) return a[k]; return null; }
const dedos = new Map(); let espaco = false, canetaEm = -1e9, ultCur = 0, ultClique = null;
function gestos() {
  const c = R.topo;
  c.addEventListener('pointerdown', e => {
    ultUso = agora(); e.preventDefault(); if (document.activeElement && document.activeElement !== document.body && document.activeElement !== E.ta) document.activeElement.blur?.();
    R.raiz.classList.remove('lado'); try { c.setPointerCapture(e.pointerId); } catch { /* ponteiro sintético */ }
    if (e.pointerType === 'pen') canetaEm = agora();
    if (e.pointerType === 'touch') { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { cancelaGesto(); fimEdicao(); const [a, b] = [...dedos.values()]; T.gesto = { t: 'pinca', d: Math.hypot(a[0] - b[0], a[1] - b[1]), cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2 }; return; } if (dedos.size > 2) return; }
    if (T.gesto) return; comeca(e);
  });
  c.addEventListener('pointermove', e => {
    if (dedos.has(e.pointerId)) dedos.set(e.pointerId, [e.clientX, e.clientY]); ultUso = agora(); T.mouse = daTela(e);
    if (T.aba === 'mural' && outros().length && agora() - ultCur > 120) { ultCur = agora(); voa('cur', { x: Math.round(T.mouse[0]), y: Math.round(T.mouse[1]) }); }
    if (T.gesto) continua(e); else { if (T.ferr === 'borracha') pinta(); if (T.ferr === 'mover' || !edita()) c.style.cursor = cursorEm(...T.mouse); }
  });
  const fim = e => { dedos.delete(e.pointerId); if (T.gesto?.t === 'pinca') { if (!dedos.size) T.gesto = null; return; } if (T.gesto && T.gesto.id === e.pointerId) { if (e.type === 'pointercancel') cancelaGesto(); else termina(e); } };
  c.addEventListener('pointerup', fim); c.addEventListener('pointercancel', fim); c.addEventListener('pointerleave', () => { if (!T.gesto) { T.mouse = null; pinta(); } });
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('wheel', e => { e.preventDefault(); const b = c.getBoundingClientRect(); if (e.shiftKey) { T.vis.x -= e.deltaY || e.deltaX; vistaMudou(); } else zoom(Math.exp(-limita(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * (e.ctrlKey ? .008 : .0016)), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
  c.addEventListener('dragover', e => { if (edita()) e.preventDefault(); });
  c.addEventListener('drop', e => { e.preventDefault(); const [t, id] = (e.dataTransfer.getData('text/plain') || '').split(':'), p = daTela(e); if (t === 'cadfoto') colaFoto(id, p); else if (t === 'caddoc') { const d = docs.find(x => x.id === id); if (d) colaDoc(d, d.texto, p); } });
}
function cursorEm(x, y) { if (edita() && T.sel.length === 1) { const i = vivo(livro(), T.sel[0]); if (i) for (const [n, a, b] of alcas(livro(), i)) if (Math.hypot(a - x, b - y) < 12 / T.vis.e) return n === 'gira' ? 'grab' : 'pointer'; } return sob(x, y) ? (edita() ? 'move' : 'pointer') : 'default'; }
function comeca(e) {
  const [x, y] = daTela(e), l = livro(), pg = pagina(), toque = e.pointerType === 'touch', base = { id: e.pointerId, x0: x, y0: y, x, y, cx: e.clientX, cy: e.clientY };
  const move = e.button === 1 || e.button === 2 || espaco || T.ferr === 'mao' || (toque && agora() - canetaEm < 60000 && ['caneta', 'marca', 'borracha'].includes(T.ferr));
  if (E.ta) { fimEdicao(); if (T.ferr === 'texto' || T.ferr === 'post') { ferr('mover'); return; } }
  if (move) { T.gesto = { ...base, t: 'pan', vx: T.vis.x, vy: T.vis.y }; return; }
  if (!pg || (T.aba === 'amigos' && !l.pags.get(pg))) return;
  const f = edita() ? T.ferr : 'mover';
  if (f === 'caneta' || f === 'marca') { T.gesto = { ...base, t: 'risco', p: [x, y], idItem: novoId(), cor: f === 'marca' ? T.corM : T.cor, esp: ESP[f][T.ie[f]], m: f === 'marca' ? 1 : 0, mt: 0, pg }; R.vazio.textContent = ''; pintaTopo(); return; }
  if (f === 'borracha') { T.gesto = { ...base, t: 'borracha', frag: new Map(), some: new Set(), alheio: null }; apagaEm(x, y, x, y); return; }
  if (f === 'texto' || f === 'post') {
    const op = abreOp(l), em = sob(x, y, 2, true); if (em && em.t === f && !preso(em.id)) { ferr('mover'); editaTexto(em.id); return; }
    const i = f === 'texto' ? cria(l, 'texto', { pg, x, y: y - T.tam * .68, w: limita(folha().w - x - 24, 180, 620), h: T.tam * 1.35 }, { tx: '', cor: T.cor, tam: T.tam, f: T.letra }, op) : cria(l, 'post', { pg, x: x - 120, y: y - 30, w: 240, h: 240 }, { tx: '', cor: '#26211c', tam: 28, fundo: T.corP }, op);
    if (i) { T.criou = agora(); editaTexto(i.id, op); } return;
  }
  if (f === 'seta' || f === 'linha') { T.gesto = { ...base, t: 'liga', de: sob(x, y, 4, true)?.id || null }; return; }
  // mover/selecionar
  if (edita() && T.sel.length === 1) { const i = vivo(l, T.sel[0]), tol = (toque ? 22 : 12) / T.vis.e; if (i) for (const [n, a, b] of alcas(l, i)) if (Math.hypot(a - x, b - y) < tol) { T.gesto = { ...base, t: 'alca', n, i, g0: i.g, d0: i.d, op: abreOp(l) }; esconde([i.id]); return; } }
  const alvo = T.sel.map(id => vivo(l, id)).find(i => i && !LIGA(i.t) && (() => { const [a, b] = paraLocal(i.g, x, y); return a >= 0 && b >= 0 && a <= i.g.w && b <= i.g.h; })()) && !e.shiftKey ? 'sel' : sob(x, y, (toque ? 14 : 8) / T.vis.e);
  const duplo = ultClique && agora() - ultClique.t < 400 && Math.hypot(e.clientX - ultClique.x, e.clientY - ultClique.y) < 12; ultClique = { t: agora(), x: e.clientX, y: e.clientY };
  if (duplo && alvo) { ultClique = null; const i = sob(x, y) || vivo(l, T.sel[0]); if (i) { abreItem(i); return; } }
  if (!alvo) { if (!e.shiftKey) T.sel = []; barra(); T.gesto = toque ? { ...base, t: 'pan', vx: T.vis.x, vy: T.vis.y } : { ...base, t: 'laco' }; pinta(); return; }
  if (alvo !== 'sel') { const p = preso(alvo.id); if (p) { aviso(`${p.nome} está mexendo nisso agora.`); return; } if (e.shiftKey) T.sel = T.sel.includes(alvo.id) ? T.sel.filter(k => k !== alvo.id) : [...T.sel, alvo.id]; else if (!T.sel.includes(alvo.id)) T.sel = [alvo.id]; barra(); avisaSel(); }
  if (edita() && T.sel.length) T.gesto = { ...base, t: 'mover', gs: T.sel.map(id => [id, l.itens.get(id).g]), op: null }; else T.gesto = { ...base, t: 'pan', vx: T.vis.x, vy: T.vis.y };
  pinta();
}
function esconde(ids) { const s = new Set(ids), l = livro(); for (const i of l.lista(pagina())) if (LIGA(i.t) && (s.has(i.d.de) || s.has(i.d.para))) s.add(i.id); T.escondidos = s; T.sujoBase = true; pinta(); }
function continua(e) {
  const G = T.gesto;
  if (G.t === 'pinca') { if (dedos.size < 2) return; const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, r = R.topo.getBoundingClientRect(); T.vis.x += cx - G.cx; T.vis.y += cy - G.cy; zoom(d / G.d, cx - r.left, cy - r.top); G.d = d; G.cx = cx; G.cy = cy; return; }
  if (G.id !== e.pointerId) return; const [x, y] = daTela(e), l = livro(); G.x = x; G.y = y;
  if (G.t === 'pan') { T.vis.x = G.vx + e.clientX - G.cx; T.vis.y = G.vy + e.clientY - G.cy; vistaMudou(); return; }
  if (G.t === 'risco') {
    const ev = e.getCoalescedEvents?.() || []; for (const c of ev.length ? ev : [e]) { const [a, b] = daTela(c), n = G.p.length, m = .7 / T.vis.e; if (Math.abs(a - G.p[n - 2]) > m || Math.abs(b - G.p[n - 1]) > m) G.p.push(r1(a), r1(b)); }
    if (e.shiftKey && G.p.length > 4) G.p = [G.x0, G.y0, r1(x), r1(y)];
    pintaTopo(); // direto no evento: sem esperar o próximo quadro
    if (outros().length && !e.shiftKey && agora() - G.mt > 100) { G.mt = agora(); const o = Math.max(0, G.p.length - 400); voa('risco', { id: G.idItem, pg: G.pg, c: G.cor, e: G.esp, m: G.m, o, p: G.p.slice(o) }); } // o rabo inteiro: perder um envio não abre buraco
    if (G.p.length >= 1300) { const n = G.p.slice(-2); fimRisco(G); T.gesto = { ...G, p: n, x0: n[0], y0: n[1], idItem: novoId() }; } return;
  }
  if (G.t === 'borracha') { apagaEm(G.ux ?? x, G.uy ?? y, x, y); G.ux = x; G.uy = y; return; }
  if (G.t === 'laco' || G.t === 'liga') { pinta(); return; }
  if (G.t === 'mover') {
    const dx = x - G.x0, dy = y - G.y0; if (!G.op) { if (Math.hypot(dx, dy) * T.vis.e < 4) return; G.op = abreOp(l); esconde(T.sel); }
    const f = folha(); for (const [id, g] of G.gs) if (vivo(l, id)) muda(l, id, { g: { x: limita(g.x + dx, -Math.abs(g.w) + 30, f.w - 30), y: limita(g.y + dy, -Math.abs(g.h) + 30, f.h - 30) } }, G.op); pinta(); return;
  }
  if (G.t === 'alca') alca(G, x, y, e.shiftKey);
}
function alca(G, x, y, shift) {
  const l = livro(), i = G.i, g = G.g0; if (!vivo(l, i.id)) return;
  if (LIGA(i.t)) { const p = pontas(l, { ...i, g, d: G.d0 }), [a, b, c, d] = G.n === 'p1' ? [x, y, p[2], p[3]] : [p[0], p[1], x, y], q = sob(x, y, 4, true, i.id)?.id || null; const o = G.n === 'p1' ? { de: q } : { para: q }; muda(l, i.id, { g: { x: a, y: b, w: c - a, h: d - b }, d: { ...i.d, ...o } }, G.op); pinta(); return; }
  if (G.n === 'gira') { const [cx, cy] = centro(g); let r = Math.atan2(y - cy, x - cx) + Math.PI / 2; const q = Math.PI / 12, k = Math.round(r / q) * q; if (shift || Math.abs(r - Math.round(r / (Math.PI / 2)) * Math.PI / 2) < .05) r = shift ? k : Math.round(r / (Math.PI / 2)) * Math.PI / 2; muda(l, i.id, { g: { r } }, G.op); pinta(); return; }
  const sx = G.n.includes('w') ? -1 : 1, sy = G.n.includes('n') ? -1 : 1, F = paraFora(g, sx < 0 ? g.w : 0, sy < 0 ? g.h : 0), [dx, dy] = gira(x - F[0], y - F[1], -g.r); let w = Math.max(30, dx * sx), h = Math.max(20, dy * sy), d = null;
  if (G.n === 'e') { w = Math.max(80, dx); h = altTexto(i.d, w); }
  else if (i.t === 'foto' || i.t === 'texto' || (i.t === 'traco' && !shift) || shift) {
    let k = Math.max(w / Math.max(1, g.w), h / Math.max(1, g.h)); if (i.t === 'foto') k = Math.max(k, 80 / g.w); if (i.t === 'texto') { k = limita(k, 10 / G.d0.tam, 160 / G.d0.tam); d = { ...G.d0, tam: r1(G.d0.tam * k) }; } w = g.w * k; h = g.h * k; if (d) h = altTexto(d, w);
  } else if (i.t !== 'traco') { w = Math.max(90, w); h = Math.max(70, h); }
  w = Math.min(w, 3000); h = Math.min(h, 3000); const [ox, oy] = gira(sx * w / 2, sy * h / 2, g.r); muda(l, i.id, { g: { w, h, x: F[0] + ox - w / 2, y: F[1] + oy - h / 2 }, ...(d ? { d } : {}) }, G.op); pinta();
}
function termina(e) {
  const G = T.gesto, l = livro(); T.gesto = null; T.escondidos = null; T.sujoBase = true;
  if (G.t === 'risco') fimRisco(G);
  else if (G.t === 'borracha') {
    const op = abreOp(l); for (const [id, fr] of G.frag) { const i = l.itens.get(id); if (!i) continue; muda(l, id, { del: true }, op); for (const p of fr) if (p.length > 3 || (p.length === 2 && i.d.p.length === 2)) novoRisco(l, i.g.pg, p, i.d, op, i.g.z); } for (const id of G.some) muda(l, id, { del: true }, op); fechaOp(op);
    if (G.alheio) aviso(`A borracha só apaga o que é seu. Isso é de ${G.alheio}: selecione e use a lixeira se for mesmo para apagar.`, 5000);
  } else if (G.t === 'liga') {
    if (Math.hypot(G.x - G.x0, G.y - G.y0) * T.vis.e > 10) { const op = abreOp(l), pa = sob(G.x, G.y, 4, true)?.id || null; const i = cria(l, T.ferr, { pg: pagina(), x: G.x0, y: G.y0, w: G.x - G.x0, h: G.y - G.y0 }, { cor: T.cor, esp: ESP.caneta[T.ie.caneta], de: G.de, para: pa === G.de ? null : pa }, op); fechaOp(op); if (i) T.sel = [i.id]; barra(); }
  } else if (G.t === 'laco') { const x1 = Math.min(G.x0, G.x), x2 = Math.max(G.x0, G.x), y1 = Math.min(G.y0, G.y), y2 = Math.max(G.y0, G.y); if ((x2 - x1 + y2 - y1) * T.vis.e > 8) { const n = l.lista(pagina()).filter(i => { const b = caixa(l, i); return b[0] < x2 && b[2] > x1 && b[1] < y2 && b[3] > y1 && !preso(i.id); }).map(i => i.id); T.sel = e.shiftKey ? [...new Set([...T.sel, ...n])] : n; barra(); } }
  else if (G.op) { fechaOp(G.op); barra(); }
  avisaSel(); pinta();
}
function cancelaGesto() { const G = T.gesto; T.gesto = null; T.escondidos = null; T.sujoBase = true; if (G?.op) inverte(G.op); pinta(); }
function fimRisco(G) { const l = livro(), op = abreOp(l); novoRisco(l, G.pg, simplifica(G.p, .35 / Math.max(.6, T.vis.e)), G, op, undefined, G.idItem); fechaOp(op); T.sujoBase = true; }
function novoRisco(l, pg, p, e, op, z, id) {
  p = simplifica(p, .3); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); }
  const w = Math.max(1, r1(c - a)), h = Math.max(1, r1(d - b)); return cria(l, 'traco', { pg, x: a, y: b, w, h, z }, { p: p.map((v, i) => r1(v - (i % 2 ? b : a))), w0: w, h0: h, cor: e.cor, esp: e.esp, m: e.m }, op, id);
}
function apagaEm(x1, y1, x2, y2) {
  const G = T.gesto, l = livro(), r = raio();
  for (const i of l.lista(pagina())) {
    if (i.t !== 'traco' && !LIGA(i.t)) continue; const b = caixa(l, i), m = r + 10; if (Math.max(x1, x2) < b[0] - m || Math.min(x1, x2) > b[2] + m || Math.max(y1, y2) < b[1] - m || Math.min(y1, y2) > b[3] + m) continue;
    if (LIGA(i.t)) { if (toca(l, i, x2, y2, r)) { if (T.aba === 'mural' && i.a !== uid) G.alheio = i.an || 'outra pessoa'; else { G.some.add(i.id); (T.escondidos ??= new Set()).add(i.id); T.sujoBase = true; } } continue; }
    let fr = G.frag.get(i.id);
    if (!fr) { const p = i.d.p, sx = i.g.w / i.d.w0, sy = i.g.h / i.d.h0, q = []; for (let k = 0; k < p.length; k += 2) { const [a, c] = paraFora(i.g, p[k] * sx, p[k + 1] * sy); if (k) { const u = q[q.length - 2], v = q[q.length - 1], n = Math.floor(Math.hypot(a - u, c - v) / 4); for (let j = 1; j <= n; j++) q.push(u + (a - u) * j / (n + 1), v + (c - v) * j / (n + 1)); } q.push(a, c); } fr = [q]; }
    const m2 = r + i.d.esp / 2 * .6, novo = []; let bateu = false;
    for (const p of fr) { let at = []; for (let k = 0; k < p.length; k += 2) { if (distSeg(p[k], p[k + 1], x1, y1, x2, y2) < m2) { bateu = true; if (at.length) novo.push(at); at = []; } else at.push(p[k], p[k + 1]); } if (at.length) novo.push(at); }
    if (!bateu) continue; if (T.aba === 'mural' && i.a !== uid) { G.alheio = i.an || 'outra pessoa'; continue; } G.frag.set(i.id, novo); T.sujoBase = true;
  }
  pinta();
}

/* ---------- texto ---------- */
function editaTexto(id, op) {
  fimEdicao(); const l = livro(), i = vivo(l, id); if (!i) return; const p = preso(id); if (p) { aviso(`${p.nome} está mexendo nisso agora.`); return; }
  Object.assign(E, { item: id, op: op || abreOp(l), novo: !!op, perdeu: false, l }); T.sel = [id];
  const ta = E.ta = el('textarea', { cls: 'cad-ta', maxLength: MAX.texto, spellcheck: false, 'aria-label': 'Texto da anotação' }); ta.value = i.d.tx;
  ta.addEventListener('input', () => { const j = vivo(l, id); if (!j) return; const d = { ...j.d, tx: ta.value }; muda(l, id, { d, ...(j.t === 'texto' ? { g: { h: altTexto(d, j.g.w) } } : {}) }, E.op); ultUso = agora(); poeTextarea(); });
  ta.addEventListener('blur', () => { if (E.ta === ta && agora() - (T.criou || 0) > 350) setTimeout(() => { if (E.ta === ta && document.activeElement !== ta && !R.barra.contains(document.activeElement) && document.hasFocus()) fimEdicao(); }, 120); });
  R.mesa.insertBefore(ta, R.barra); poeTextarea(); ta.focus(); requestAnimationFrame(() => { if (E.ta === ta && document.activeElement !== ta) ta.focus(); }); ta.setSelectionRange(ta.value.length, ta.value.length); T.sujoBase = true; barra(); avisaSel(); pinta();
}
function poeTextarea() {
  const i = vivo(E.l, E.item); if (!i || !E.ta) return; const { g, d } = i, v = T.vis, post = i.t === 'post', tam = post ? ajustaPost(i)[0] : d.tam, s = E.ta.style;
  s.width = g.w + 'px'; s.height = (post ? g.h : g.h + 4) + 'px'; s.font = fonte(d, tam); s.lineHeight = post ? 1.3 : 1.35; s.color = d.cor; s.background = post ? d.fundo : 'rgba(255,255,255,.35)'; s.padding = post ? '26px 14px 8px' : 0;
  s.transform = `translate(${v.x + g.x * v.e}px,${v.y + g.y * v.e}px) scale(${v.e}) translate(${g.w / 2}px,${g.h / 2}px) rotate(${g.r}rad) translate(${-g.w / 2}px,${-g.h / 2}px)`;
}
function fimEdicao() {
  if (!E.ta) return; const { ta, item, op, l } = E, i = l.itens.get(item); E.ta = E.item = null; ta.remove();
  if (i && !i.del && !E.perdeu) { if (i.t === 'texto' && !i.d.tx.trim()) { muda(l, item, { del: true }, op); T.sel = []; } fechaOp(op); }
  if (E.novo && ['texto', 'post'].includes(T.ferr)) ferr('mover'); T.sujoBase = true; barra(); pinta();
}
const pegaFerr = f => { fimEdicao(); ferr(f); };
function ferr(f) { T.ferr = f; if (f !== 'mover') T.sel = []; for (const b of R.ferr.children) b.setAttribute('aria-pressed', String(b.dataset.a === f)); R.topo.style.cursor = { mover: 'default', mao: 'grab', texto: 'text', borracha: 'none' }[f] || 'crosshair'; barra(); pinta(); }

/* ---------- ações sobre itens ---------- */
const centroVista = () => { const f = folha(), v = T.vis; return [limita((T.W / 2 - v.x) / v.e, 150, f.w - 150), limita(((T.H - 60) / 2 - v.y) / v.e, 120, f.h - 120)]; };
function destino() { if (T.aba === 'amigos') vaiAba('meu'); return livro(); }
let desloca = 0;
function colaFoto(id, p) {
  const f = rolo.find(x => x.id === id); if (!f) return; const l = destino(), op = abreOp(l); if (!p) { p = centroVista(); desloca = (desloca + 1) % 6; p = [p[0] + desloca * 24, p[1] + desloca * 18]; }
  const w = 400, m = w * .035, h = (w - 2 * m) / f.ar + m + 46, i = cria(l, 'foto', { pg: pagina(), x: p[0] - w / 2, y: p[1] - h / 2, w, h, r: (Math.random() - .5) * .07 }, { f: id, leg: f.leg || '', ar: f.ar }, op); fechaOp(op); mostraNovo(i);
}
function colaDoc(d, tx, p) { const l = destino(), op = abreOp(l); p ||= centroVista(); const w = 420, h = limita(90 + quebra(tx, w - 40, `17px ${FMAQ}`).length * 22, 130, 540); const i = cria(l, 'doc', { pg: pagina(), x: p[0] - w / 2, y: p[1] - h / 2, w, h, r: (Math.random() - .5) * .04 }, { tit: d.titulo.slice(0, 160), tx: tx.slice(0, MAX.doc) }, op); fechaOp(op); mostraNovo(i); }
function mostraNovo(i) { if (!i) return; ferr('mover'); T.sel = [i.id]; if (T.W < 700 || innerWidth < 760) fechaGaveta(); T.sujoBase = true; barra(); pinta(); }
/** Copia itens entre livros/páginas, com ids novos e ligações refeitas. */
function copiaPara(lo, itens, l, pg, desl, op) {
  const mapa = new Map(itens.map(i => [i.id, novoId()])), f = pg === 'mural' ? MURAL : FOLHA; let z = topoZ(l, pg); const novos = [];
  for (const i of [...itens].sort((a, b) => a.g.z - b.g.z)) {
    const g = { ...i.g, pg, z: ++z }; let d = { ...i.d };
    if (LIGA(i.t)) { const [a, b, c, e] = pontas(lo, i); Object.assign(g, { x: a, y: b, w: c - a, h: e - b }); d.de = mapa.get(d.de) || null; d.para = mapa.get(d.para) || null; }
    g.x = limita(g.x + desl[0], -Math.abs(g.w) + 40, f.w - 40); g.y = limita(g.y + desl[1], -Math.abs(g.h) + 40, f.h - 40); const n = cria(l, i.t, g, d, op, mapa.get(i.id)); if (n) novos.push(n.id); else break;
    if (i.t === 'foto' && !temFoto(i.d.f)) querFoto(i.d.f, i.a, true);
  }
  return novos;
}
const escolhidos = () => T.sel.map(id => vivo(livro(), id)).filter(Boolean);
function duplica() { const l = livro(), op = abreOp(l), n = copiaPara(l, escolhidos(), l, pagina(), [26, 26], op); fechaOp(op); T.sel = n; T.sujoBase = true; barra(); pinta(); }
function mandaPara(qual, itens = escolhidos()) {
  if (!itens.length) return; const lo = livro(), l = qual === 'mural' ? mural : meu, pg = qual === 'mural' ? 'mural' : T.pg, op = abreOp(l), n = copiaPara(lo, itens, l, pg, qual === 'mural' ? [300, 200] : [20, 20], op); fechaOp(op);
  if (n.length) aviso(qual === 'mural' ? 'Copiado para o mural do grupo.' : `Copiado para o seu caderno, em “${meu.pags.get(T.pg)?.nome}”.`);
}
async function apaga() {
  const l = livro(), it = escolhidos(); if (!it.length || !edita()) return; const alheio = T.aba === 'mural' ? it.filter(i => i.a !== uid) : [];
  if (alheio.length) { const nomes = [...new Set(alheio.map(i => i.an || 'outra pessoa'))].join(' e '), r = await modal('Apagar do mural?', `Tem coisa aqui que é de ${nomes}. Vai sumir para todo mundo.`, [['nao', 'Deixar como está'], ['sim', 'Apagar mesmo']]); if (r !== 'sim') return; }
  const op = abreOp(l); for (const i of it) if (vivo(l, i.id) && !preso(i.id)) muda(l, i.id, { del: true }, op); fechaOp(op); T.sel = []; T.sujoBase = true; barra(); pinta();
}
function camada(frente) { const l = livro(), it = escolhidos().sort((a, b) => a.g.z - b.g.z), op = abreOp(l), li = l.lista(pagina()); let z = frente ? topoZ(l, pagina()) + 1 : (li[0]?.g.z || 0) - it.length; for (const i of it) muda(l, i.id, { g: { z: z++ } }, op); fechaOp(op); T.sujoBase = true; pinta(); }
function pintaSel(o) { const l = livro(), op = E.ta ? E.op : abreOp(l); for (const i of E.ta ? [vivo(l, E.item)] : escolhidos()) { if (!i) continue; const d = { ...i.d }; let g; if (o.cor && 'cor' in d) d.cor = o.cor; if (o.fundo && i.t === 'post') d.fundo = o.fundo; if (o.k && d.tam) d.tam = limita(r1(d.tam * o.k), 10, 160); if ('f' in o && i.t === 'texto') d.f = o.f; if (i.t === 'texto') g = { h: altTexto(d, i.g.w) }; muda(l, i.id, g ? { d, g } : { d }, op); } if (!E.ta) fechaOp(op); else { poeTextarea(); E.ta.focus(); } T.sujoBase = true; barra(); pinta(); }
async function abreItem(i) {
  if ((i.t === 'texto' || i.t === 'post') && edita()) return editaTexto(i.id); if (i.t === 'foto') return verFoto(i.d.f, i.d.leg, edita() ? tx => { const l = livro(), op = abreOp(l); muda(l, i.id, { d: { ...i.d, leg: tx } }, op); fechaOp(op); T.sujoBase = true; pinta(); } : null);
  if (i.t === 'doc') return verDoc({ titulo: i.d.tit, texto: i.d.tx }); if (i.t === 'texto' || i.t === 'post') verDoc({ titulo: 'Anotação', texto: i.d.tx });
}

/* ---------- barra de baixo ---------- */
function paleta(cs, at, fn) { return el('div', { cls: 'cad-cores' }, cs.map(([c, n]) => el('button', { type: 'button', cls: 'cad-cor', title: n, 'aria-label': n, 'data-cor': c, 'aria-pressed': String(c === at), style: `--c:${c}`, onpointerdown: e => e.preventDefault(), onclick: () => fn(c) }))); }
function grossuras(k) { return el('div', { cls: 'cad-esp' }, ESP[k].map((v, n) => el('button', { type: 'button', title: ['Fina', 'Média', 'Grossa', 'Bem grossa'][n], 'aria-label': ['Fina', 'Média', 'Grossa', 'Bem grossa'][n], 'aria-pressed': String(T.ie[k] === n), onclick: () => { T.ie[k] = n; barra(); } }, el('i', { style: `width:${6 + n * 5}px;height:${6 + n * 5}px` })))); }
const segura = b => { b.addEventListener('pointerdown', e => e.preventDefault()); return b; };
function barra() {
  if (!R.barra) return; const it = escolhidos(), k = []; const editando = E.ta && vivo(E.l, E.item);
  if (editando || it.length) {
    const um = editando || (it.length === 1 ? it[0] : null), al = editando ? [editando] : it;
    if (!edita()) { k.push(bt('copia', 'Copiar para o meu caderno', () => mandaPara('meu'), { txt: 'Copiar para o meu', cls: 'rot forte', a: 'copiar-meu' })); if (um && !LIGA(um.t) && um.t !== 'traco') k.push(bt('le', 'Ver de perto', () => abreItem(um), { txt: 'Ver de perto', cls: 'rot' })); }
    else {
      if (um && !editando) { if (um.t === 'texto' || um.t === 'post') k.push(bt('lapis', 'Editar texto', () => abreItem(um), { txt: 'Editar', cls: 'rot', a: 'editar' })); if (um.t === 'foto') k.push(bt('lapis', 'Ver de perto e legendar', () => abreItem(um), { txt: 'Ver e legendar', cls: 'rot' })); if (um.t === 'doc') k.push(bt('le', 'Ler', () => abreItem(um), { txt: 'Ler', cls: 'rot' })); }
      if (al.some(i => i.t === 'post')) k.push(paleta(POSTS, um?.d.fundo, c => { T.corP = c; pintaSel({ fundo: c }); })); else if (al.some(i => 'cor' in i.d)) k.push(paleta(al.some(i => i.d.m) ? MARCAS : TINTAS, um?.d.cor, c => { if (!al.some(i => i.d.m)) T.cor = c; pintaSel({ cor: c }); }));
      if (al.some(i => i.d.tam)) { k.push(segura(el('button', { type: 'button', cls: 'cad-b letra', title: 'Letra menor', txt: 'A−', onclick: () => pintaSel({ k: 1 / 1.2 }) })), segura(el('button', { type: 'button', cls: 'cad-b letra', title: 'Letra maior', txt: 'A+', onclick: () => pintaSel({ k: 1.2 }) }))); if (um?.t === 'texto') k.push(segura(el('button', { type: 'button', cls: 'cad-b letra', title: 'Trocar o tipo de letra', txt: um.d.f ? 'À mão' : 'Máquina', onclick: () => pintaSel({ f: um.d.f ? 0 : 1 }) }))); }
      if (!editando) k.push(bt('frente', 'Trazer para a frente', () => camada(true), { a: 'frente' }), bt('tras', 'Mandar para trás', () => camada(false), { a: 'tras' }), bt('dupla', 'Duplicar (Ctrl+D)', duplica, { a: 'duplicar' }), T.aba === 'meu' ? bt('mural', 'Copiar para o mural do grupo', () => mandaPara('mural'), { txt: 'Pôr no mural', cls: 'rot', a: 'por-mural' }) : bt('copia', 'Copiar para o meu caderno', () => mandaPara('meu'), { txt: 'Copiar para o meu', cls: 'rot', a: 'copiar-meu' }), bt('lixo', 'Apagar (Delete)', apaga, { a: 'apagar', cls: 'perigo' }));
      else k.push(segura(bt(null, 'Terminar de escrever (Esc)', fimEdicao, { txt: 'Pronto', cls: 'rot forte', a: 'pronto' })));
    }
  } else if (edita()) {
    const f = T.ferr;
    if (f === 'caneta' || f === 'seta' || f === 'linha') k.push(paleta(TINTAS, T.cor, c => { T.cor = c; barra(); }), grossuras('caneta')); if (f === 'marca') k.push(paleta(MARCAS, T.corM, c => { T.corM = c; barra(); }), grossuras('marca')); if (f === 'borracha') k.push(grossuras('borracha'), el('span', { cls: 'dica', txt: 'Apaga traços, setas e linhas' }));
    if (f === 'texto') k.push(paleta(TINTAS, T.cor, c => { T.cor = c; barra(); }), el('div', { cls: 'cad-esp' }, LETRAS.map((t, n) => el('button', { type: 'button', title: ['Letra pequena', 'Letra média', 'Letra grande', 'Letra enorme'][n], 'aria-pressed': String(T.tam === t), onclick: () => { T.tam = t; barra(); } }, el('b', { txt: 'A', style: `font-size:${13 + n * 4}px` })))), el('button', { type: 'button', cls: 'cad-b letra', title: 'Trocar o tipo de letra', txt: T.letra ? 'Máquina' : 'À mão', onclick: () => { T.letra ^= 1; barra(); } }));
    if (f === 'post') k.push(paleta(POSTS, T.corP, c => { T.corP = c; barra(); }), el('span', { cls: 'dica', txt: 'Clique onde quer colar' })); if (f === 'seta' || f === 'linha') k.push(el('span', { cls: 'dica', txt: 'Arraste de uma coisa até a outra' }));
    if (f === 'mover') k.push(el('span', { cls: 'dica', txt: 'Clique para escolher. Arraste no vazio para escolher vários.' }));
  } else if (livro().pags.get(T.amigoPg)) k.push(el('span', { cls: 'dica', txt: 'Clique em algo para copiar' }), bt('copia', 'Copiar a página inteira', () => mandaPara('meu', livro().lista(T.amigoPg)), { txt: 'Copiar a página toda', cls: 'rot', a: 'copiar-pagina' }));
  R.barra.replaceChildren(...k); R.barra.hidden = !k.length;
}
function botoesDesfaz() { if (!R.desf) return; const l = livro(), e = edita(); R.desf.disabled = !e || (!l.feitos.length && !E.ta); R.ref.disabled = !e || !l.desfeitos.length; }

/* ---------- lateral: páginas, amigos, mural ---------- */
function acertaPagina() { const p = meu.paginas(); if (!p.length) { const id = novoId(); mudaPag(id, { nome: 'Página 1', ord: 1 }); T.pg = id; } else if (!p.some(x => x.id === T.pg)) T.pg = p[0].id; }
function vaiPagina(id) { fimEdicao(); if (T.aba === 'meu') T.pg = id; else T.amigoPg = id; T.sel = []; R.raiz.classList.remove('lado'); lado(); barra(); ajusta(); }
function lado() {
  if (!R.lado) return; const k = [];
  if (T.aba === 'meu') {
    const ps = meu.paginas(); k.push(el('h3', { txt: 'Páginas' })); const ul = el('ol', { cls: 'cad-pags' });
    ps.forEach((p, n) => {
      const li = el('li', { 'aria-current': p.id === T.pg ? 'page' : null, 'data-pg': p.id, draggable: true, ondragstart: e => e.dataTransfer.setData('text/plain', 'cadpag:' + p.id), ondragover: e => e.preventDefault(), ondrop: e => { e.preventDefault(); const [t, id] = e.dataTransfer.getData('text/plain').split(':'); if (t === 'cadpag' && id !== p.id) movePag(id, n); } }, el('button', { type: 'button', cls: 'nome', onclick: () => vaiPagina(p.id), ondblclick: () => renomeia(p) }, el('b', { txt: n + 1 }), el('span', { txt: p.nome })));
      if (p.id === T.pg) li.append(el('div', { cls: 'acoes' }, bt('lapis', 'Renomear', () => renomeia(p), { a: 'renomear' }), bt('cima', 'Subir', () => movePag(p.id, n - 1), { a: 'subir' }), bt('baixo', 'Descer', () => movePag(p.id, n + 1), { a: 'descer' }), bt('lixo', 'Apagar página', () => apagaPag(p), { a: 'apagar-pagina', cls: 'perigo' })), el('div', { cls: 'papel' }, ['Pautada', 'Quadriculada', 'Lisa'].map((t, v) => el('button', { type: 'button', 'aria-pressed': String(p.papel === v), txt: t, onclick: () => { const op = abreOp(meu); mudaPag(p.id, { papel: v }, op); fechaOp(op); lado(); T.sujoBase = true; pinta(); } }))));
      ul.append(li);
    });
    k.push(ul, bt('mais', 'Nova página', novaPag, { txt: 'Nova página', cls: 'rot larga', a: 'nova-pagina' }), el('div', { cls: 'fim' }, bt(null, 'Guarda este caderno e abre um em branco', recomeca, { txt: 'Começar caderno novo', cls: 'rot discreto', a: 'recomecar' }), temAnterior && bt(null, 'Troca pelo caderno guardado', volta, { txt: 'Voltar ao caderno guardado', cls: 'rot discreto', a: 'voltar-anterior' })));
  } else if (T.aba === 'amigos') {
    const as = [...amigos.values()].filter(a => a.presente || a.livro.pags.size).sort((a, b) => b.presente - a.presente); if (!amigos.has(T.amigo)) T.amigo = as[0]?.id || null; const l = amigos.get(T.amigo)?.livro, ps = l?.paginas() || []; if (!ps.some(p => p.id === T.amigoPg)) T.amigoPg = ps[0]?.id || null;
    k.push(el('h3', { txt: 'De quem?' })); if (!as.length) k.push(el('p', { cls: 'nada', txt: 'Ninguém mais na sala ainda.' }));
    for (const a of as) { const eu = a.id === T.amigo; k.push(el('button', { type: 'button', cls: 'amigo', 'data-amigo': a.id, 'aria-pressed': String(eu), style: `--c:${a.cor}`, onclick: () => { T.amigo = a.id; T.amigoPg = null; T.sel = []; lado(); barra(); ajusta(); } }, el('i'), el('span', { txt: a.nome + (a.presente ? '' : ' (saiu)') }))); if (eu) { if (!a.livro.completo) k.push(el('p', { cls: 'nada', txt: 'Recebendo o caderno…' })); k.push(el('ol', { cls: 'cad-pags' }, ps.map((p, n) => el('li', { 'aria-current': p.id === T.amigoPg ? 'page' : null }, el('button', { type: 'button', cls: 'nome', onclick: () => vaiPagina(p.id) }, el('b', { txt: n + 1 }), el('span', { txt: p.nome })))))); } }
  } else {
    k.push(el('h3', { txt: 'Quem está na sala' }), el('div', { cls: 'amigo fixo', style: '--c:' + minhaCor() }, el('i'), el('span', { txt: meuNome() + ' (você)' }))); for (const a of amigos.values()) if (a.presente) k.push(el('div', { cls: 'amigo fixo', style: `--c:${a.cor}` }, el('i'), el('span', { txt: a.nome })));
    k.push(el('p', { cls: 'nada', txt: 'Todos mexem juntos. O que alguém está segurando aparece com o nome da pessoa. A borracha e o desfazer só valem para o que é seu.' }));
  }
  R.lado.replaceChildren(...k);
}
function novaPag() { const ps = meu.paginas(); if (ps.length >= MAX.pags) { aviso(`O caderno tem no máximo ${MAX.pags} páginas.`); return; } const id = novoId(), op = abreOp(meu); let n = ps.length + 1; while (ps.some(p => p.nome === 'Página ' + n)) n++; mudaPag(id, { nome: 'Página ' + n, ord: (ps.at(-1)?.ord || 0) + 1 }, op); fechaOp(op); vaiPagina(id); }
async function renomeia(p) { const n = await modal('Nome da página', '', [['nao', 'Cancelar'], ['sim', 'Salvar']], p.nome, 40); if (n == null || !n.trim()) return; const op = abreOp(meu); mudaPag(p.id, { nome: n.trim() }, op); fechaOp(op); lado(); }
function movePag(id, para) { const ps = meu.paginas(), de = ps.findIndex(p => p.id === id); para = limita(para, 0, ps.length - 1); if (de < 0 || de === para) return; const [p] = ps.splice(de, 1); ps.splice(para, 0, p); const op = abreOp(meu); ps.forEach((q, n) => { if (q.ord !== n + 1) mudaPag(q.id, { ord: n + 1 }, op); }); fechaOp(op); lado(); }
async function apagaPag(p) { if (meu.lista(p.id).length && await modal('Apagar página?', `“${p.nome}” tem anotações. Dá para trazer de volta com Desfazer.`, [['nao', 'Deixar'], ['sim', 'Apagar']]) !== 'sim') return; const op = abreOp(meu); mudaPag(p.id, { del: true }, op); acertaPagina(); fechaOp(op); vaiPagina(T.pg); aviso('Página apagada. Ctrl+Z traz de volta.'); }
async function recomeca() { if (await modal('Começar um caderno novo?', 'O caderno atual, com fotos e documentos, fica guardado e pode voltar. Só um caderno fica guardado por vez.', [['nao', 'Cancelar'], ['sim', 'Começar novo']]) === 'sim') await troca(false); }
async function volta() { if (await modal('Voltar ao caderno guardado?', 'O caderno atual fica guardado no lugar dele.', [['nao', 'Cancelar'], ['sim', 'Trocar']]) === 'sim') await troca(true); }
/** Troca o caderno atual pelo guardado (ou por um em branco). */
async function troca(puxa) {
  fimEdicao(); manda(); await grava(); let velho = null, itens = [];
  if (bd) { const t = bd.transaction(['kv', 'itens'], 'readwrite'), kv = t.objectStore('kv'), s = t.objectStore('itens'); if (puxa) { velho = await pr(kv.get('anterior')); itens = await pr(s.getAll(faixa('ant'))); } s.delete(faixa('ant')); s.delete(faixa('eu')); for (const i of meu.itens.values()) if (!i.del) s.put(serial(i), 'ant/' + i.id); kv.put({ pags: [...meu.pags.values()].filter(p => !p.del), rolo, docs }, 'anterior'); await pt(t); temAnterior = true; }
  meu = new Livro('meu', 'eu'); rolo = velho?.rolo || []; docs = velho?.docs || []; T.sel = []; for (const p of velho?.pags || []) aplicaPag(meu, p); for (const r of itens) if (aplica(meu, r)) discoItens.set('eu/' + r.i, [meu, r.i]);
  meu.v = ++relogio; T.pg = null; acertaPagina(); sujoPags = true; meta(); redeItens.clear(); pagsRede.clear(); await grava(); for (const j of outros()) mandaLivro(j.id, 0); if (T.aberto) { lado(); gaveta(); barra(); botoesDesfaz(); ajusta(); }
}

/* ---------- gaveta: fotos e documentos ---------- */
function abreGaveta(q) { if (T.gaveta === q) return fechaGaveta(); T.gaveta = q; gaveta(); }
function fechaGaveta() { T.gaveta = null; gaveta(); }
function miniatura(id) { const im = el('img', { alt: '', draggable: false }); leFoto(id).then(d => { if (d) im.src = d; }); return im; }
function gaveta() {
  if (!R.gaveta) return; R.raiz.classList.toggle('gav', !!T.gaveta); R.bFotos.setAttribute('aria-pressed', String(T.gaveta === 'fotos')); R.bDocs.setAttribute('aria-pressed', String(T.gaveta === 'docs')); if (!T.gaveta) { R.gaveta.replaceChildren(); return; }
  const cab = t => el('div', { cls: 'cab' }, el('h3', { txt: t }), bt('fecha', 'Fechar', fechaGaveta, { a: 'fechar-gaveta' }));
  if (T.gaveta === 'fotos') {
    const perto = rolo.length >= MAX.avisoFotos;
    R.gaveta.replaceChildren(cab('Rolo de fotos'), el('p', { cls: 'conta' + (perto ? ' perto' : ''), txt: `${rolo.length} de ${MAX.fotos} fotos` + (rolo.length >= MAX.fotos ? '. Rolo cheio: apague alguma para tirar mais.' : perto ? '. O rolo está quase cheio.' : '') }), rolo.length ? el('div', { cls: 'fotos' }, [...rolo].reverse().map(f => el('figure', { 'data-foto': f.id }, el('button', { type: 'button', cls: 'img', title: 'Colar na página', draggable: true, ondragstart: e => e.dataTransfer.setData('text/plain', 'cadfoto:' + f.id), onclick: () => colaFoto(f.id) }, miniatura(f.id)), el('figcaption', { txt: f.leg || 'Sem legenda' }), el('div', { cls: 'acoes' }, bt('mais', 'Colar na página', () => colaFoto(f.id), { a: 'colar' }), bt('lapis', 'Ver de perto e legendar', () => verFoto(f.id, f.leg, tx => legenda(f.id, tx)), { a: 'legendar' }), bt('lixo', 'Apagar do rolo', () => apagaFoto(f), { a: 'apagar-foto', cls: 'perigo' }))))) : el('p', { cls: 'nada', txt: 'Nenhuma foto ainda. No jogo, aperte G para usar a câmera.' }));
    return;
  }
  const lista = el('div', { cls: 'docs' }), preenche = () => {
    const q = semAcento(T.busca.trim()), ac = docs.filter(d => !q || semAcento(d.titulo + '\n' + d.texto).includes(q));
    lista.replaceChildren(...ac.slice().reverse().map(d => { const n = semAcento(d.texto), k = q ? n.indexOf(q) : -1, de = Math.max(0, k - 40); const tr = k >= 0 && n.length === d.texto.length ? el('p', null, (de ? '…' : '') + d.texto.slice(de, k), el('mark', { txt: d.texto.slice(k, k + q.length) }), d.texto.slice(k + q.length, k + q.length + 90)) : el('p', { txt: d.texto.slice(0, 120) }); return el('article', { 'data-doc': d.id, draggable: true, ondragstart: e => e.dataTransfer.setData('text/plain', 'caddoc:' + d.id) }, el('h4', { txt: d.titulo }), tr, el('div', { cls: 'acoes' }, bt('le', 'Ler', () => verDoc(d, true), { txt: 'Ler', cls: 'rot', a: 'ler' }), bt('mais', 'Colar na página', () => colaDoc(d, d.texto), { txt: 'Colar', cls: 'rot', a: 'colar-doc' }))); }));
    if (!ac.length) lista.append(el('p', { cls: 'nada', txt: docs.length ? 'Nada encontrado com essas palavras.' : 'Os papéis que você ler no jogo ficam guardados aqui.' }));
  };
  R.gaveta.replaceChildren(cab('Documentos encontrados'), docs.length ? el('input', { type: 'search', cls: 'busca', placeholder: 'Procurar nos documentos', value: T.busca, maxLength: 60, 'aria-label': 'Procurar nos documentos', oninput: e => { T.busca = e.target.value; preenche(); } }) : '', lista); preenche();
}
function legenda(id, tx) { const f = rolo.find(x => x.id === id); if (f) { f.leg = tx.slice(0, 160); meta(); gaveta(); } }
async function apagaFoto(f) { if (await modal('Apagar do rolo?', 'As cópias já coladas nas páginas continuam lá. Esta ação não tem volta.', [['nao', 'Deixar'], ['sim', 'Apagar']]) !== 'sim') return; rolo = rolo.filter(x => x !== f); meta(); gaveta(); }

/* ---------- janelinhas ---------- */
let fechaModal = null;
function abreModal(cls, ...k) { fechaModal?.(); fimEdicao(); return new Promise(ok => { const cx = el('div', { cls: 'cx ' + cls }, ...k); fechaModal = v => { fechaModal = null; R.modal.classList.remove('on'); R.modal.replaceChildren(); ok(v); }; R.modal.replaceChildren(cx); R.modal.onpointerdown = e => { if (e.target === R.modal) fechaModal?.(null); }; R.modal.classList.add('on'); }); }
function modal(tit, tx, bts, valor, max) {
  const inp = valor != null && el('input', { type: 'text', value: valor, maxLength: max, 'aria-label': tit }), fim = v => fechaModal?.(inp ? (v === 'sim' ? inp.value : null) : v); if (inp) inp._enter = () => fim('sim');
  const p = abreModal('pq', el('h2', { txt: tit }), tx && el('p', { txt: tx }), inp, el('div', { cls: 'bts' }, bts.map(([v, t]) => bt(null, t, () => fim(v), { txt: t, cls: 'rot' + (v === 'sim' ? ' forte' : ''), a: 'modal-' + v })))); if (inp) { inp.focus(); inp.select(); } else R.modal.querySelector('button')?.focus(); return p;
}
async function verFoto(id, leg, salva) {
  const im = el('img', { alt: leg || 'Foto', cls: 'grande' }); leFoto(id).then(d => { if (d) im.src = d; }); const inp = salva ? el('input', { type: 'text', value: leg || '', maxLength: 160, placeholder: 'Escreva uma legenda', 'aria-label': 'Legenda' }) : null; if (inp) inp._enter = () => fechaModal?.(inp.value);
  const v = await abreModal('ft', im, inp || (leg && el('p', { txt: leg })), el('div', { cls: 'bts' }, bt(null, 'Fechar', () => fechaModal?.(null), { txt: 'Fechar', cls: 'rot' }), inp && bt(null, 'Salvar legenda', () => fechaModal?.(inp.value), { txt: 'Salvar legenda', cls: 'rot forte', a: 'salvar-legenda' }))); if (salva && v != null) salva(v.trim());
}
function verDoc(d, cola) {
  const tx = el('div', { cls: 'txt', txt: d.texto }); return abreModal('dc', el('h2', { txt: d.titulo }), tx, el('div', { cls: 'bts' }, cola && el('span', { cls: 'dica', txt: 'Marque um trecho para colar só ele' }), bt(null, 'Fechar', () => fechaModal?.(null), { txt: 'Fechar', cls: 'rot' }), cola && segura(bt(null, 'Colar na página', () => { const s = getSelection(), t = s && !s.isCollapsed && tx.contains(s.anchorNode) ? s.toString().trim() : ''; fechaModal?.(null); colaDoc(d, t || d.texto); }, { txt: 'Colar na página', cls: 'rot forte', a: 'colar-trecho' }))));
}

/* ---------- teclado ---------- */
const minhas = new Set();
const digitavel = e => { const t = e.composedPath?.()[0] || e.target; return t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !['checkbox', 'button'].includes(t.type)) || t.isContentEditable) ? t : null; };
function tecla(e) {
  if (e.timeStamp <= T.em) return; if (C.ativa) return teclaCamera(e); if (!T.aberto) return;
  e.stopImmediatePropagation(); minhas.add(e.code); ultUso = agora(); const k = e.key, ct = e.ctrlKey || e.metaKey, inp = digitavel(e), ok = f => { e.preventDefault(); f(); };
  if (e.isComposing) return; if (k === 'Escape') return ok(() => { if (fechaModal) fechaModal(null); else if (E.ta) fimEdicao(); else if (inp) inp.blur(); else if (T.gesto) cancelaGesto(); else if (T.sel.length) { T.sel = []; barra(); pinta(); } else caderno.fecha(); });
  if (inp) { if (k === 'Enter' && inp._enter) ok(inp._enter); if (k === 'Tab') ok(() => { if (E.ta) { const a = E.ta; a.setRangeText('    ', a.selectionStart, a.selectionEnd, 'end'); a.dispatchEvent(new Event('input')); } }); return; }
  if (fechaModal) return; const b = k.toLowerCase();
  if (ct) {
    if (b === 'z') ok(() => desfaz(e.shiftKey)); else if (b === 'y') ok(() => desfaz(true)); else if (b === 'd') ok(() => edita() && duplica()); else if (b === 'a') ok(() => { ferr('mover'); T.sel = livro().lista(pagina()).filter(i => !preso(i.id)).map(i => i.id); barra(); pinta(); });
    else if (b === 'c' || b === 'x') { if (T.sel.length) ok(() => { T.area = { l: livro(), it: escolhidos().map(i => ({ ...i })) }; if (b === 'x' && edita()) apaga(); }); } else if (b === 'v' && T.area && edita()) ok(() => { const l = livro(), op = abreOp(l); ferr('mover'); T.sel = copiaPara(T.area.l, T.area.it, l, pagina(), [30, 30], op); fechaOp(op); T.sujoBase = true; barra(); pinta(); }); return;
  }
  if (k === 'Tab' || b === 'n') { if (!e.repeat) ok(() => caderno.fecha()); else e.preventDefault(); return; }
  if (k === ' ') { if (e.target.tagName !== 'BUTTON') ok(() => { espaco = true; R.topo.style.cursor = 'grab'; }); return; } if (k === 'Delete' || k === 'Backspace') return ok(apaga);
  if (k === '+' || k === '=') return ok(() => zoom(1.25)); if (k === '-') return ok(() => zoom(.8)); if (k === '0') return ok(() => ajusta(true));
  if (k.startsWith('Arrow') && T.sel.length && edita()) return ok(() => { const l = livro(), op = abreOp(l), n = e.shiftKey ? 20 : 3, d = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[k]; for (const i of escolhidos()) muda(l, i.id, { g: { x: i.g.x + d[0], y: i.g.y + d[1] } }, op); fechaOp(op); T.sujoBase = true; pinta(); });
  const f = { v: 'mover', p: 'caneta', m: 'marca', e: 'borracha', t: 'texto', b: 'post', s: 'seta', l: 'linha', h: 'mao' }[b]; if (f && edita() && !e.repeat) ok(() => ferr(f));
}
function teclaSolta(e) { if (e.key === ' ' && espaco) { espaco = false; if (R.topo) ferrCursor(); } if (minhas.delete(e.code)) e.stopImmediatePropagation(); }
const ferrCursor = () => { R.topo.style.cursor = { mover: 'default', mao: 'grab', texto: 'text', borracha: 'none' }[T.ferr] || 'crosshair'; };

function vaiAba(a) {
  if (!R.abas[a]) return; fimEdicao(); cancelaGesto(); T.aba = a; T.sel = []; for (const k in R.abas) { R.abas[k].setAttribute('aria-selected', String(k === a)); } R.abas[a].classList.remove('novo'); R.raiz.dataset.aba = a; R.raiz.classList.remove('lado'); acertaPagina(); lado(); barra(); botoesDesfaz(); if (a === 'amigos') R.topo.style.cursor = 'default'; else ferrCursor(); mede(); ajusta(); avisaSel();
}

/* ---------- câmera ---------- */
const C = { ativa: false, zoom: 1, fov: 60, el: null, ocup: false, ult: null };
function montaCamera() {
  const b = (t, tit, f, c) => el('button', { type: 'button', cls: c || '', txt: t, title: tit, 'aria-label': tit, onclick: e => { e.currentTarget.blur(); f(); } });
  C.conta = el('span', { cls: 'conta' }); C.zm = el('span', { cls: 'zm' }); C.quadro = el('div', { cls: 'quadro' }, el('i'), el('i'), el('i'), el('i'), el('b')); C.clarao = el('div', { cls: 'clarao' }); C.polar = el('button', { type: 'button', cls: 'polar', hidden: true, onclick: legendaCamera });
  C.el = el('div', { cls: 'cam' }, C.quadro, el('div', { cls: 'info' }, C.conta, C.zm), el('div', { cls: 'botoes' }, b('−', 'Afastar', () => zoomCam(1 / 1.3)), b('', 'Tirar foto', dispara, 'obt'), b('+', 'Aproximar', () => zoomCam(1.3)), b('Sair', 'Guardar a câmera', () => caderno.saiDaCamera(), 'sair')), el('p', { cls: 'ajuda', txt: 'Clique ou Espaço: foto   ·   Roda: zoom   ·   L: legenda   ·   G: guardar a câmera' }), C.polar, C.clarao); C.el.hidden = true; document.body.append(C.el);
  for (const ev of ['pointerdown', 'mousedown', 'click', 'touchstart']) C.el.addEventListener(ev, e => { if (e.target !== C.el && e.target !== C.quadro) e.stopPropagation(); });
  motor?.on?.('quadro', () => { if (C.ativa) poeFov(); });
  const cap = e => { // ponteiro preso: o clique é o disparo, não ação do jogo
    if (!C.ativa || C.campo || !document.pointerLockElement) return; e.stopImmediatePropagation(); if (e.type === 'mousedown') { e.preventDefault(); if (e.button === 0) dispara(); }
  };
  for (const ev of ['pointerdown', 'mousedown', 'click']) window.addEventListener(ev, cap, true);
  window.addEventListener('wheel', e => { if (!C.ativa) return; e.preventDefault(); e.stopImmediatePropagation(); zoomCam(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { capture: true, passive: false });
  window.addEventListener('resize', () => C.ativa && medeCam());
}
function proporcao() { return limita(innerWidth / innerHeight, .6, 16 / 9); }
function medeCam() { const a = proporcao(), w = Math.min(innerWidth, innerHeight * a), h = w / a; Object.assign(C.quadro.style, { width: w + 'px', height: h + 'px' }); C.conta.textContent = `${rolo.length}/${MAX.fotos} fotos`; C.conta.classList.toggle('perto', rolo.length >= MAX.avisoFotos); C.zm.textContent = 'zoom ' + C.zoom.toFixed(1).replace('.', ',') + '×'; }
function poeFov() { const c = motor?.camera; if (!c || !('fov' in c)) return; const f = 2 * Math.atan(Math.tan(C.fov * Math.PI / 360) / C.zoom) * 180 / Math.PI; if (Math.abs(c.fov - f) > .01) { c.fov = f; c.updateProjectionMatrix?.(); } }
function zoomCam(f) { C.zoom = limita(C.zoom * f, 1, 5); poeFov(); medeCam(); }
function teclaCamera(e) {
  const k = e.key.toLowerCase(), meu = f => { e.preventDefault(); e.stopImmediatePropagation(); minhas.add(e.code); if (!e.repeat) f?.(); };
  if (C.campo) { e.stopImmediatePropagation(); minhas.add(e.code); if (k === 'enter') { e.preventDefault(); fimLegenda(true); } if (k === 'escape') { e.preventDefault(); fimLegenda(false); } return; }
  if (k === 'g' || k === 'escape') meu(() => caderno.saiDaCamera()); else if (k === ' ' || k === 'enter') meu(dispara); else if (k === '+' || k === '=') { meu(); zoomCam(1.15); } else if (k === '-') { meu(); zoomCam(1 / 1.15); } else if (k === 'l') meu(legendaCamera); else if (k === 'e') meu();
}
const carregaImg = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
/** Garante JPEG com no máximo 960 px e perto de 100 KB. */
async function enxuga(d) {
  const im = await carregaImg(d), alvo = 137000; let e = Math.min(1, 960 / Math.max(im.naturalWidth, im.naturalHeight)); if (e === 1 && d.length <= alvo && /^data:image\/jpeg/.test(d)) return { d, ar: im.naturalWidth / im.naturalHeight };
  const c = document.createElement('canvas'), x = c.getContext('2d');
  for (let q = .8; ; q -= .12) { if (q < .4) { q = .68; e *= .8; } c.width = Math.max(1, Math.round(im.naturalWidth * e)); c.height = Math.max(1, Math.round(im.naturalHeight * e)); x.drawImage(im, 0, 0, c.width, c.height); const s = c.toDataURL('image/jpeg', q); if (s.length <= alvo || e < .3) return { d: s, ar: c.width / c.height }; }
}
async function dispara() {
  if (C.ocup || !C.ativa) return; if (rolo.length >= MAX.fotos) { aviso('Rolo cheio: 60 fotos. Abra o caderno e apague alguma para tirar mais.', 5000); return; }
  C.ocup = true; try {
    poeFov(); const a = proporcao(), larg = a >= 1 ? 960 : Math.round(960 * a), bruto = await motor.fotografa({ largura: larg, altura: Math.round(larg / a), qualidade: .78 });
    try { audio?.toca?.('camera'); } catch { /* som é opcional */ } C.clarao.classList.remove('on'); void C.clarao.offsetWidth; C.clarao.classList.add('on');
    const { d, ar } = await enxuga(bruto), id = idDaFoto(d); if (!ehImagem(d)) throw new Error('imagem inválida'); if (!rolo.some(f => f.id === id)) { await guardaFoto(id, d); rolo.push({ id, leg: '', ts: Date.now(), ar: Math.round(ar * 1e3) / 1e3 }); meta(); }
    C.ult = id; medeCam(); C.polar.replaceChildren(el('img', { src: d, alt: '' }), el('span', { txt: 'L: escrever legenda' })); C.polar.hidden = false; clearTimeout(C.pt); C.pt = setTimeout(() => { if (!C.campo) C.polar.hidden = true; }, 6000);
    const r = MAX.fotos - rolo.length; if (r <= MAX.fotos - MAX.avisoFotos) aviso(r ? `Restam ${r} ${r === 1 ? 'foto' : 'fotos'} no rolo.` : 'Essa foi a última: o rolo encheu.');
  } catch (e) { console.warn('caderno: foto', e); aviso('A foto não saiu. Tente de novo.'); } C.ocup = false;
}
function legendaCamera() { if (!C.ult || C.campo) return; motor?.trava?.('legenda'); C.polar.hidden = false; const img = C.polar.querySelector('img'); C.campo = el('input', { type: 'text', maxLength: 160, placeholder: 'Legenda e Enter', value: rolo.find(f => f.id === C.ult)?.leg || '', onblur: () => fimLegenda(true), onclick: e => e.stopPropagation() }); C.polar.replaceChildren(img, C.campo); C.campo.focus(); }
function fimLegenda(ok) { const i = C.campo; if (!i) return; C.campo = null; if (ok) legenda(C.ult, i.value.trim()); C.polar.hidden = true; motor?.solta?.('legenda'); }

/* ---------- API ---------- */
let inicio = null; const filaDocs = [];
export const caderno = {
  get aberto() { return T.aberto; }, get naCamera() { return C.ativa; }, get digitando() { return !!(E.ta || C.campo || (T.aberto && document.activeElement?.tagName === 'INPUT')); },
  iniciar(o = {}) {
    if (inicio) return inicio; ({ motor, estado, rede, ui, audio } = o); T.em = -1; monta(); montaCamera(); window.addEventListener('keydown', tecla, true); window.addEventListener('keypress', e => { if (T.aberto || C.campo) e.stopImmediatePropagation(); }, true); window.addEventListener('keyup', teclaSolta, true);
    const salva = () => { if (document.hidden || !T.aberto) { manda(); grava(); } }; document.addEventListener('visibilitychange', salva); window.addEventListener('pagehide', () => { manda(); grava(); });
    try { estado?.regra?.('caderno.mural', (d, de, Es) => { if (ehId(d?.mid) && (!ehId(Es.get('caderno.mural')) || (d.novo && de === rede?.eu))) Es.set('caderno.mural', d.mid); }); estado?.on?.('caderno.mural', () => { if (T.pronto) acertaMural(); }); } catch (e) { console.warn('caderno', e); }
    return inicio = carrega(o.perfil).then(() => { T.pronto = true; acertaPagina(); for (const d of filaDocs.splice(0)) caderno.anexaDocumento(d); if (rede?.on) ligaRede(); if (T.aberto) vaiAba(T.aba); return caderno; });
  },
  abre(aba) { if (!inicio || T.aberto) { if (T.aberto && aba) vaiAba(aba); return; } caderno.saiDaCamera(); T.aberto = true; T.em = agora(); motor?.trava?.('caderno'); if (document.pointerLockElement) document.exitPointerLock?.(); R.raiz.hidden = false; ultUso = agora(); if (T.pronto) { ferr(T.ferr); vaiAba(aba || T.aba); gaveta(); pintaJa(); } },
  fecha() { if (!T.aberto) return; fechaModal?.(null); fimEdicao(); cancelaGesto(); T.sel = []; T.aberto = false; espaco = false; dedos.clear(); R.raiz.hidden = true; R.aviso.classList.remove('on'); avisaSel(); manda(); grava(); motor?.solta?.('caderno'); },
  alterna() { T.aberto ? caderno.fecha() : caderno.abre(); },
  foto() { if (!inicio || C.ativa || !motor?.fotografa) return; caderno.fecha(); C.ativa = true; T.em = agora(); C.zoom = 1; C.fov = motor.camera?.fov || 60; C.el.hidden = false; C.polar.hidden = true; medeCam(); if (rolo.length >= MAX.fotos) aviso('Rolo cheio: 60 fotos. Apague alguma no caderno para tirar mais.', 5000); },
  saiDaCamera() { if (!C.ativa) return; fimLegenda(true); C.zoom = 1; C.ativa = false; const c = motor?.camera; if (c && 'fov' in c) { c.fov = C.fov; c.updateProjectionMatrix?.(); } C.el.hidden = true; },
  anexaDocumento(d) {
    if (!d || d.id == null) return false; if (!T.pronto) { filaDocs.push(d); return !docs.some(x => x.id === String(d.id)); }
    const id = String(d.id).slice(0, 80), n = { id, titulo: String(d.titulo || 'Documento').slice(0, 160), texto: (Array.isArray(d.texto) ? d.texto.map(p => typeof p === 'string' ? p : p?.texto || '').join('\n\n') : String(d.texto || '')).slice(0, MAX.docGuardado) }, v = docs.find(x => x.id === id);
    if (v) { if (v.texto !== n.texto || v.titulo !== n.titulo) { Object.assign(v, n); meta(); } return false; } docs.push(n); if (docs.length > MAX.docs) docs.shift(); meta(); if (T.gaveta === 'docs') gaveta(); return true;
  },
  async novaPartida() { if (!inicio) return; await inicio; if (meu.itens.size || rolo.length || docs.length) await troca(false); if (!rede || rede.anfitriao || !outros().length) { const n = novoId(); await trocaMural(n); try { estado?.acao?.('caderno.mural', { mid: n, novo: true }); } catch { /* sem sala: vale ao criar */ } } },
  async fotos(max = 40) {
    if (!inicio) return []; await inicio; const eu = meuNome(), v = new Set(), r = [];
    const pega = async (id, autor, legenda) => { if (v.has(id) || r.length >= max) return; v.add(id); const src = await leFoto(id); if (src) r.push({ src, autor, legenda }); };
    for (const i of mural.lista('mural')) if (i.t === 'foto') await pega(i.d.f, i.a === uid ? eu : i.an, i.d.leg);
    for (const f of rolo) await pega(f.id, eu, f.leg || ''); return r;
  },
  /** Só para os testes automáticos. */
  _teste: { T, E, amigos, faltam, get meu() { return meu; }, get mural() { return mural; }, get rolo() { return rolo; }, get docs() { return docs; }, get uid() { return uid; }, get mid() { return mid; }, MAX, aplica: r => aplica(mural, r), grava },
};
