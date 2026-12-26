/* jogo.js: monta o jogo. Não exporta nada; é o único <script> da página.

ORDEM
  0. Na primeira vez, aviso de maiores de 18 (lembrado neste navegador; o #CODIGO do link é preservado).
  1. Mostra a tela inicial na hora e vai baixando os outros módulos por trás.
  2. Criar, entrar, sozinho ou continuar: espera os módulos, registra TODAS as `regras` dos capítulos e só então abre a rede.
  3. A partida é guiada por três chaves do estado; quem chega atrasado lê as mesmas chaves e cai no ponto certo:
       jogo.fase      'espera' | 'jogando'
       jogo.capitulo  id do capítulo atual, ou 'fim' (abre a tela final)
       jogo.tempo     segundos jogados (soma também entre sessões)
       jogo.partida   marca da partida: quando muda, cada um ganha um caderno em branco
       dica.<capitulo>.<id> = {n: nível aberto 0..3, em: hora do último}   |   dica.total
AÇÕES
  jogo.comecar {}            só quem é anfitrião
  jogo.proximo {de:id}       vai ao capítulo seguinte (ignora se `de` não é o atual); depois do último vira 'fim'
  (abre.js, itens/ e pistas.js entram depois de cada montagem, nessa ordem, e saem antes da próxima: veja poeExtras)
  dica.pedir {cap,id,nivel}  abre um nível; o anfitrião confere ordem, espera e se o enigma ainda está em aberto
EVENTO  'dica' {cap,id,nivel,de}
CAPÍTULOS  js/capitulos/index.js exporta `capitulos` (lista em ordem). Além do contrato, cada um pode ter:
  itens {id:{nome,descricao,icone,examina?(ctx)}},  objetivo(estado)->texto|null,  dicas[i].titulo,
  ambiente e musica (nomes de audio.js: tocam ao entrar e voltam depois de cada filme)
O ctx de monta quem entrega é o motor. Teclas e botões de toque também são do motor: aqui só se ouve motor.on('acao').
TESTE  window.__jogo = {estado, rede, motor, ui, capitulos, montado}  (só com ?teste em localhost)
*/
import { ui, NOME_DO_JOGO, ESPERA_DICA } from './ui.js';

const CHAVE_IDADE = 'escape.maior18';
const CHAVE_VOLTA = 'escape.volta';      // sessionStorage: volta sozinho para a sala depois de recarregar
const mod = {};                          // módulos carregados
let extras = [];                         // o que foi posto na sala depois do capítulo: {nome, libera}
let capitulos = [], montado = null, objetivoAtual = null, ctx = null;
let link = null, emPartida = false, trocando = false, acabou = false, travaTela = false;

/* ---------- módulos ---------- */
const LISTA = [
  ['rede', './rede.js', 'a conexão', true],
  ['estado', './estado.js', 'a partida', true],
  ['motor', './motor.js', 'o 3D', true],
  ['pecas', './pecas/index.js', 'os objetos', true],
  ['audio', './audio.js', 'o som', false],
  ['filme', './filme.js', 'as cenas', false],
  ['caderno', './caderno.js', 'o caderno', false],
  ['abre', './abre.js', 'os móveis', false],
  ['itens', './itens/base.js', 'os itens', false],
  ['pistas', './pistas.js', 'as pistas', false],
  ['capitulos', './capitulos/index.js', 'os capítulos', true],
];
const INTEIROS = ['abre', 'itens', 'pistas'];         // destes interessa o módulo todo, não um objeto
class ErroDeJogo extends Error { constructor(texto, causa) { super(texto); this.detalhe = String(causa?.message || causa || ''); } }

// Um módulo ES não aceita atribuição, então o jogo entrega aos capítulos uma cópia das peças com `sangue` sempre atual.
// Quem importa pecas direto recebe o mesmo valor por `defineSangue`, se a biblioteca exportar.
const nivelSangue = () => ui.ajustes.reduzSangue ? 'reduzido' : 'normal';
const comSangue = m => Object.defineProperty({ ...m }, 'sangue', { get: nivelSangue, set() {}, enumerable: true, configurable: true });

let carga = null, feitos = 0;
function modulos() {
  carga ??= (async () => {
    feitos = 0;
    const rs = await Promise.allSettled(LISTA.map(async ([nome, url]) => {
      const m = await import(url);
      mod[nome] = nome === 'pecas' ? comSangue(m) : INTEIROS.includes(nome) ? m : nome === 'capitulos' ? (m.capitulos || m.default) : (m[nome] || m.default);
      if (!mod[nome]) throw new Error(`${url} não exporta "${nome}"`);
      ui.progresso(++feitos / LISTA.length * .6);
    }));
    rs.forEach((r, i) => {
      if (r.status === 'fulfilled') return;
      const [nome, , rotulo, precisa] = LISTA[i];
      console.error('módulo', nome, r.reason);
      if (precisa) throw new ErroDeJogo(`Não deu para carregar ${rotulo}. Confira a internet e recarregue.`, r.reason);
    });
    capitulos = (Array.isArray(mod.capitulos) ? mod.capitulos : []).filter(c => c?.id && typeof c.monta === 'function');
    if (!capitulos.length) throw new ErroDeJogo('Os capítulos não chegaram. Recarregue para tentar de novo.', 'lista de capítulos vazia');
    registraRegras();
    await ligaModulos();
  })();
  carga.catch(() => {});
  return carga;
}

function registraRegras() {
  const { estado, rede } = mod;
  const muda = (E, id) => E.set('jogo.capitulo', id);
  estado.regra('jogo.comecar', (_, de, E) => {
    if (de !== rede.eu || E.get('jogo.fase') === 'jogando') return;
    if (!E.get('jogo.capitulo')) muda(E, capitulos[0].id);
    if (!E.get('jogo.partida')) E.set('jogo.partida', Math.floor(E.agora()).toString(36) + Math.random().toString(36).slice(2, 7));
    E.set('jogo.fase', 'jogando');
  });
  estado.regra('jogo.proximo', (d, _, E) => {
    const i = capitulos.findIndex(c => c.id === E.get('jogo.capitulo'));
    if (i < 0 || d?.de !== capitulos[i].id) return;
    muda(E, capitulos[i + 1]?.id || 'fim');
  });
  estado.regra('jogo.tique', (d, de, E) => {
    if (de !== rede.eu || E.get('jogo.fase') !== 'jogando' || E.get('jogo.capitulo') === 'fim') return;
    E.set('jogo.tempo', (E.get('jogo.tempo') || 0) + 5);
  });
  estado.regra('dica.pedir', (d, de, E) => {
    const cap = capitulos.find(c => c.id === d?.cap), dica = cap?.dicas?.find(x => x.id === d.id);
    if (!dica || E.get('jogo.capitulo') !== cap.id) return;
    const chave = `dica.${cap.id}.${dica.id}`, r = E.get(chave) || { n: 0, em: 0 };
    if (d.nivel !== r.n + 1 || d.nivel > Math.min(3, dica.niveis.length)) return;      // também resolve dois pedidos ao mesmo tempo
    if (E.agora() - r.em < (ESPERA_DICA[r.n] || 0) - 1500 || !dica.quando(estado)) return;
    E.set(chave, { n: d.nivel, em: E.agora() });
    E.set('dica.total', (E.get('dica.total') || 0) + 1);
    E.evento('dica', { cap: cap.id, id: dica.id, nivel: d.nivel, de });
  });
  // Complementos: qualquer função exportada `regras…(estado)`. Um que falhe não derruba o jogo.
  for (const nome of INTEIROS) for (const [k, f] of Object.entries(mod[nome] || {})) if (/^regras/.test(k) && typeof f === 'function') tentando(nome, () => f(estado));
  for (const c of capitulos) {
    try { c.regras?.(estado); }
    catch (e) { throw new ErroDeJogo(`O capítulo "${c.nome || c.id}" não carregou direito.`, e); }
  }
}

async function ligaModulos() {
  const { rede, estado, motor, audio, caderno, filme } = mod;
  ctx = { motor, estado, rede, pecas: mod.pecas, audio, ui, filme, caderno, cena3d: filme, THREE: motor.THREE };
  let pronto;
  try { pronto = motor.iniciar(document.getElementById('cena'), { estado, rede, pecas: mod.pecas, audio, ui, caderno, filme, cena3d: filme }); }
  catch (e) { throw new ErroDeJogo('Este navegador não conseguiu abrir o 3D. Ligue a aceleração por hardware ou use outro navegador.', e); }
  ui.iniciar({ rede, estado, motor, audio, caderno });
  await pronto;
  await tentando('filme', () => filme?.iniciar?.({ motor, estado, rede, ui, audio, pecas: mod.pecas }));
  await tentando('caderno', () => caderno?.iniciar?.({ motor, estado, rede, ui, audio }));

  ui.aoAjustar(a => {
    Object.assign(motor, { sensibilidade: a.sensibilidade, inverteY: a.inverterY, balanco: !a.reduzTremor });
    motor.ajusta?.({ retro: a.retro });
    if (motor.qualidade !== a.qualidade) motor.qualidade = a.qualidade;
    filme?.ajusta?.({ reduzTremor: a.reduzTremor });
    document.getElementById('cena').style.filter = a.brilho === 1 ? '' : `brightness(${a.brilho})`;
    if (audio?.volumes) Object.assign(audio.volumes, { geral: a.geral, musica: a.musica, efeitos: a.efeitos, ambiente: a.ambiente });
  });

  for (const k of ['jogo.fase', 'jogo.capitulo']) estado.on(k, () => sincroniza());
  let marcado = false;
  estado.on('*', () => { if (marcado) return; marcado = true; queueMicrotask(() => { marcado = false; atualizaObjetivo(); }); });
  estado.aoEvento('dica', d => {
    const cap = capitulos.find(c => c.id === d?.cap), dica = cap?.dicas?.find(x => x.id === d.id), texto = dica?.niveis?.[d.nivel - 1];
    if (texto && montado?.cap === cap) ui.dica.chegou({ titulo: ui.dica.titulo(dica), texto, nivel: d.nivel, de: d.de });
  });
  let caiu = false, espera;
  rede.on('@conexao', c => {
    if (!montado) return;
    clearTimeout(espera);
    if (c?.estado === 'reconectando' && !caiu) espera = setTimeout(() => { caiu = true; ui.aviso('A conexão caiu. Tentando voltar…', 6000, 'ruim'); }, 2500);   // soluço curto não vira aviso
    else if (c?.estado === 'ligado' && caiu) { caiu = false; ui.aviso('Conectado de novo.', 2500, 'bom'); }
    else if (c?.estado === 'fora' && emPartida) ui.falha(c.motivo && c.texto ? c.texto : 'Você saiu da sala. Recarregue para voltar.');
  });
  rede.on('@entrou', j => { if (montado && j?.id !== rede.eu) ui.aviso(`${j.nome} entrou.`, 3000); });
  rede.on('@saiu', j => { if (montado) ui.aviso(`${j.nome} saiu.`, 3000); });
  setInterval(() => { if (emPartida && montado && rede.anfitriao) estado.acao('jogo.tique', {}); }, 5000);
  motor.on('acao', atalho);
  motor.on('trava', b => document.documentElement.classList.toggle('ocupado', !!b));
  filme?.on?.('fim', () => somDoCapitulo());
  motor.on('quadro', () => {
    audio?.ouvinte?.(motor.camera);
    const m = motor.mirando;                 // lápis na legenda (que é do motor) quando o alvo é da história
    let o = m && !/^\s*✎/.test(m.texto || '') ? m.objeto : null;
    while (o && typeof o.userData?.importante !== 'boolean') o = o.parent;      // o marcado mais próximo decide
    ui.lapis(!!o?.userData.importante);
  });
  estado.aoDesfazer?.(d => { if (d?.nome === 'item.pegar') ui.aviso('Alguém pegou primeiro.', 2500); });
  if (!montado) tentando('som', () => audio?.musica?.('menu'));
}
async function tentando(nome, fn) { try { return await fn(); } catch (e) { console.error(nome, e); ui.aviso(`Uma parte do jogo não ligou: ${nome}.`, 6000, 'ruim'); } }

const somDoCapitulo = () => tentando('som', () => {
  const { cap } = montado || {}; if (!cap || filmando()) return;
  if ('ambiente' in cap) mod.audio?.ambiente?.(cap.ambiente);
  mod.audio?.musica?.(cap.musica ?? null);
});

/* ---------- entrada na partida ---------- */
const guardaVolta = v => { try { v ? sessionStorage.setItem(CHAVE_VOLTA, JSON.stringify(v)) : sessionStorage.removeItem(CHAVE_VOLTA); } catch { /* sem armazenamento */ } };
const leVolta = () => { try { return JSON.parse(sessionStorage.getItem(CHAVE_VOLTA)); } catch { return null; } };
const codigoDoLink = () => { const m = /^#([a-z0-9]{5})$/i.exec(location.hash); return m ? m[1].toUpperCase() : ''; };
const linkDa = codigo => `${location.origin}${location.pathname}#${codigo}`;

async function comeca(titulo, abre) {
  ui.mostra('carregando', { titulo, texto: 'Carregando o jogo…', cancelar: () => { guardaVolta(null); location.replace(location.pathname + location.search); } });
  try { mod.audio?.libera?.(); } catch { /* som é opcional */ }
  try {
    await modulos();
    try { mod.audio?.libera?.(); } catch { /* idem */ }
    ui.progresso(.7, 'Abrindo a sala…');
    await abre();
  } catch (e) {
    console.error(e);
    if (e instanceof ErroDeJogo) return ui.mostra('erro', { texto: e.message, detalhe: e.detalhe });
    guardaVolta(null);
    try { await mod.rede?.sair?.(); } catch { /* já estava fora */ }
    inicio();
    ui.pergunta({ titulo: 'Não deu para entrar', texto: e?.message && /[a-zà-ú] [a-zà-ú]/i.test(e.message) ? e.message : 'A sala não respondeu. Confira o código e a internet.', opcoes: ['Certo'] });
  }
}
function naSala(codigo, nome, { solo = false, espera = false } = {}) {
  acabou = false;
  link = codigo && !solo ? linkDa(codigo) : null;
  ui.link = link;
  if (link) history.replaceState(null, '', '#' + codigo);
  guardaVolta({ codigo: solo ? null : codigo, nome, solo });
  const { estado } = mod;
  const vai = () => { emPartida = true; if (estado.get('jogo.fase') !== 'jogando') estado.acao('jogo.comecar', {}); sincroniza(); };
  if (solo) return vai();
  // convidado que chega com a partida andando entra direto; quem retoma para o grupo espera os amigos antes de abrir
  if (espera || estado.get('jogo.fase') !== 'jogando') ui.mostra('espera', { codigo, link, sair, comecar: vai });
  if (!espera) { emPartida = true; sincroniza(); }
}
const criar = nome => comeca('Criando a sala', async () => naSala(await mod.rede.criar(nome), nome));
const entrar = (codigo, nome) => comeca(`Entrando na sala ${codigo}`, async () => { await mod.rede.entrar(codigo, nome); naSala(codigo, nome); });
const solo = nome => comeca('Preparando a partida', async () => { await mod.rede.solo(nome); naSala(null, nome, { solo: true }); });

/** Partida guardada neste navegador, se houver: {texto} para o botão. */
function salvo() {
  try {
    const s = (mod.estado?.salvos?.() || []).find(x => x.chaves['jogo.fase'] === 'jogando' && x.chaves['jogo.capitulo'] !== 'fim');
    if (!s) return null;
    const outros = s.nomes.slice(0, 6), min = Math.max(1, Math.round((s.chaves['jogo.tempo'] || 0) / 60));
    return { id: s.id, texto: `${min} min${outros.length > 1 ? `, ${outros.length} pessoas` : ''}` };
  } catch (e) { console.error(e); return null; }
}
async function continuar(nome) {
  const como = await ui.pergunta({ titulo: 'Continuar partida', texto: 'Vai jogar com os amigos ou sem companhia desta vez?', opcoes: [{ texto: 'Abrir sala para o grupo', valor: 'grupo' }, { texto: 'Continuar sozinho', valor: 'so' }] });
  if (!como) return;
  return comeca('Retomando a partida', async () => {
    const id = salvo()?.id, so = como === 'so';
    const codigo = so ? (await mod.rede.solo(nome), null) : await mod.rede.criar(nome);
    if (!id || !await mod.estado.continua(id)) throw new Error('A partida guardada não abriu.');
    naSala(codigo, nome, { solo: so, espera: !so });
  });
}
async function sair() {
  emPartida = false; guardaVolta(null);
  try { await mod.rede.sair(); } catch (e) { console.error(e); }
  history.replaceState(null, '', location.pathname + location.search);
  location.reload();                       // página limpa: nada da partida anterior fica na memória
}
function inicio() {
  ui.mostra('inicio', { codigo: codigoDoLink(), salvo: salvo(), criar, entrar, solo, continuar });
}

/* ---------- capítulos ---------- */
const desejado = () => !emPartida ? null : mod.estado.get('jogo.fase') === 'jogando' ? mod.estado.get('jogo.capitulo') || null : null;

/** Último capítulo lançado. Os seguintes já estão na pasta, mas a partida para na tela "Continua", guardada no ponto em que está. Em localhost abre tudo (?ate=3 imita o lançamento). */
const LANCADO = 3;
const abertos = () => { const q = new URLSearchParams(location.search); return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? +q.get('ate') || Infinity : LANCADO; };

async function sincroniza() {
  if (trocando || !emPartida) return;
  trocando = true;
  try {
    for (let id; (id = desejado()) && id !== montado?.cap.id;) {
      if (id === 'fim') { if (!acabou) await fim(); break; }
      const cap = capitulos.find(c => c.id === id);
      if (!cap) throw new ErroDeJogo('A partida está em um capítulo que esta versão não conhece. Recarregue para atualizar.', id);
      if (capitulos.indexOf(cap) >= abertos()) { if (!acabou) await fim(true); break; }
      await monta(cap);
    }
  } catch (e) {
    console.error(e); montado = null;
    ui.mostra('erro', { texto: e instanceof ErroDeJogo ? e.message : 'Este capítulo não abriu direito. Recarregue: a partida continua do mesmo ponto.', detalhe: e.detalhe || String(e?.message || e) });
  } finally { trocando = false; }
}
async function monta(cap) {
  const { motor } = mod;
  prende(true);
  ui.mostra('carregando', { titulo: cap.nome || NOME_DO_JOGO, texto: 'Arrumando o lugar…' });
  ui.progresso(.75);
  await respira();
  await cadernoDaPartida();
  tentando('sangue', () => mod.pecas.defineSangue?.(nivelSangue()));
  liberaExtras();
  const vivo = await motor.carregar(cap);
  await poeExtras(cap);
  await motor.prepara?.();
  ui.progresso(1); await respira();
  montado = { cap, vivo };
  const itens = {};
  for (const [id, d] of Object.entries(cap.itens || {})) itens[id] = { ...d, examina: d.examina && (() => d.examina({ ...ctx, sala: motor.sala })) };
  ui.inventario.define(itens);
  ui.dica.define({ capitulo: cap.id, dicas: cap.dicas });
  ui.mostra('jogo');
  prende(false);
  somDoCapitulo();
  atualizaObjetivo();
}
/** Móveis que abrem, depois os itens dentro deles, por último as pistas (que encostam no que já está lá). */
async function poeExtras(cap) {
  const c = { ...ctx, sala: mod.motor.sala }, grupo = c.sala?.grupo;
  const passo = async (nome, modulo, fn) => {
    if (typeof modulo?.[fn] !== 'function') return;
    await tentando(nome, async () => {
      const r = await (fn === 'mobilia' ? modulo[fn](c, grupo) : modulo[fn](c, cap.id));
      const libera = typeof r?.libera === 'function' ? () => r.libera() : typeof r === 'function' ? r : null;
      if (libera) extras.push({ nome, libera });
    });
  };
  if (typeof mod.abre?.liga === 'function') {              // faz tudo de uma vez: móveis extras, mobilia e distribui
    await tentando('os móveis', () => mod.abre.liga(c, cap.id));
    extras.push({ nome: 'os móveis', libera: () => { mod.itens?.libera?.(); mod.abre.abre?.limpa?.(); } });      // mesmo se falhou no meio
  } else {
    await passo('os móveis', mod.abre, 'mobilia');
    await passo('os itens', mod.abre, 'distribui');
  }
  await passo('as pistas', mod.pistas, 'montaPistas');
}
/** Na ordem inversa, e sempre antes de o motor descarregar a sala. */
function liberaExtras() {
  for (const x of extras.splice(0).reverse()) try { x.libera(); } catch (e) { console.error(x.nome, e); }
}
async function cadernoDaPartida() {
  const p = mod.estado.get('jogo.partida');
  if (!p) return;
  try {
    if (localStorage.getItem('escape.partida') === p) return;
    localStorage.setItem('escape.partida', p);
  } catch { return; }
  // espera o caderno esvaziar (até 5 s): o que entrasse no meio se perderia. Depois devolve as cenas que a partida já passou.
  await tentando('caderno', () => Promise.race([mod.caderno?.novaPartida?.(), new Promise(r => setTimeout(r, 5000))]));
  tentando('cenas no caderno', () => mod.filme?.guardaVistos?.());
}
// Trocar o sangue no meio do jogo: o 3D só reflete o estado, então remontar é seguro; a pessoa volta para onde estava.
ui.aoTrocarSangue = async () => {
  const cap = montado?.cap;
  if (!cap) return;
  if (filmando() || trocando || mod.motor.focado || mod.motor.inspecionando) return void ui.aviso('Vale a partir da próxima sala.');
  if (await ui.pergunta({ titulo: 'Mudar o sangue agora?', texto: 'A sala é remontada em instantes, só para você. Ninguém perde nada. Se preferir, vale a partir da próxima.', opcoes: [{ texto: 'Mudar agora', valor: 'sim' }, { texto: 'Na próxima sala', valor: 'nao' }] }) !== 'sim') return;
  if (montado?.cap !== cap || trocando || filmando()) return void ui.aviso('Vale a partir da próxima sala.');
  const j = mod.motor.jogador, onde = j.pos && { x: j.pos.x, y: j.pos.y, z: j.pos.z, r: j.rotY, o: j.olhar };
  trocando = true;
  try { await monta(cap); if (onde) { j.teleporta(onde.x, onde.y, onde.z, onde.r); j.olhar = onde.o; } }
  catch (e) { console.error(e); montado = null; ui.mostra('erro', { texto: 'A sala não remontou direito. Recarregue: a partida continua do mesmo ponto.', detalhe: String(e?.message || e) }); return; }
  finally { trocando = false; }
  sincroniza();                            // se o grupo mudou de capítulo nesse meio-tempo
};
const respira = () => new Promise(r => setTimeout(r, 30));      // deixa o navegador desenhar; funciona em aba escondida
function prende(b) { if (b === travaTela) return; travaTela = b; b ? mod.motor.trava('tela') : mod.motor.solta('tela'); }

function atualizaObjetivo() {
  if (!montado) return;
  let t = objetivoAtual;
  if (typeof montado.cap.objetivo === 'function') try { t = montado.cap.objetivo(mod.estado); } catch (e) { console.error(e); }
  else return;
  if (t !== objetivoAtual) ui.objetivo(objetivoAtual = t);
}
async function fim(continua = false) {
  const { estado, rede, caderno, audio } = mod;
  acabou = true;
  prende(true);
  document.exitPointerLock?.();
  let fotos = [];
  try { fotos = await caderno?.fotos?.() || []; } catch (e) { console.error(e); }
  montado = null;
  liberaExtras();
  await mod.motor.descarregar?.();
  tentando('som', () => audio?.musica?.('final'));
  ui.mostra('final', { ...(continua && { titulo: 'Continua', texto: 'O próximo capítulo ainda não está no ar. Esta partida fica guardada neste navegador, e vocês seguem daqui quando ele sair.' }), segundos: estado.get('jogo.tempo', 0), dicas: estado.get('dica.total', 0), jogadores: rede.jogadores(), fotos, voltar: sair });
}

/* ---------- atalhos ---------- */
const filmando = () => !!mod.filme?.tocando;
function atalho(nome) {
  if (!montado || ui.tela !== 'jogo' || ui.aberta || mod.caderno?.aberto) return;
  if (nome === 'menu') return ui.menu.abre();
  if (filmando()) return;
  if (nome === 'caderno') mod.caderno?.abre?.();
  else if (nome === 'foto') mod.caderno?.foto?.();
  else if (nome === 'dica') ui.dica.abre();
  else if (nome === 'inventario') ui.inventario.abre();
}
ui.aoAtalho(atalho);
// Durante um filme o motor não lê teclas: o Esc do menu passa por aqui.
addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat && !e.defaultPrevented && filmando()) atalho('menu'); });

/* ---------- erros ---------- */
let ultimoErro = 0;
function pegaErro(e) {
  const err = e.reason || e.error;
  if (!err || !montado || Date.now() - ultimoErro < 15000) return;
  if (err.name === 'AbortError' || err.name === 'NotAllowedError' || /pointer ?lock|ResizeObserver/i.test(err.message || '')) return;
  ultimoErro = Date.now();
  ui.falha('', String(err.message || err));
}
addEventListener('error', pegaErro);
addEventListener('unhandledrejection', pegaErro);
ui.menu.acoes.sair = sair;
ui.menu.acoes.recarregar = () => location.reload();
addEventListener('pointerdown', () => { try { mod.audio?.libera?.(); } catch { /* opcional */ } }, { once: true });
addEventListener('hashchange', () => { if (!emPartida && ui.tela === 'inicio') inicio(); });

/* ---------- partida ---------- */
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('teste'))
  window.__jogo = { get estado() { return mod.estado; }, get rede() { return mod.rede; }, get motor() { return mod.motor; }, get capitulos() { return capitulos; }, get montado() { return montado; }, extras: () => extras.map(x => x.nome), ui, mod };

const volta = leVolta();
const segue = () => { if (volta && typeof volta.nome === 'string' && (volta.solo || volta.codigo)) retoma(volta); else inicio(); };
let maior = false;
try { maior = localStorage.getItem(CHAVE_IDADE) === 'sim'; } catch { /* sem armazenamento: pergunta sempre */ }
if (maior) segue();
else ui.mostra('idade', {                  // o código da sala fica no endereço (#CODIGO) e é lido depois do aviso
  sim() { try { localStorage.setItem(CHAVE_IDADE, 'sim'); } catch { /* vale só agora */ } segue(); },
  sair() { location.replace('about:blank'); },
});
// O botão "Continuar partida" depende do módulo de estado: quando ele chega, a tela se atualiza sem apagar o que foi digitado.
modulos().then(() => { if (ui.tela === 'inicio' && !ui.aberta && salvo()) { const d = document.getElementById('apelido')?.value; const c = document.getElementById('codigo')?.value; inicio(); if (d) document.getElementById('apelido').value = d; if (c) document.getElementById('codigo').value = c; } }, () => {});

/** Depois de recarregar no meio da partida: volta para a mesma sala (a rede guarda id e reabre a sala, se for o caso). */
function retoma(v) {
  return comeca('Voltando para a partida', async () => {
    if (!v.solo) { await mod.rede.entrar(v.codigo, v.nome); return naSala(v.codigo, v.nome); }
    const id = salvo()?.id;
    await mod.rede.solo(v.nome);
    if (id) await mod.estado.continua(id);
    naSala(null, v.nome, { solo: true });
  });
}
