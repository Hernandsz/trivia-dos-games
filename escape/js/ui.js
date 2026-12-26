/* ui.js: interface do jogo (telas, HUD, leitor, inventário, dicas, menu).

import { ui, NOME_DO_JOGO } from './ui.js'

LIGAÇÃO
  ui.iniciar({motor,estado,rede,audio,caderno})   pode ser chamada mais de uma vez; o que faltar é tolerado
  ui.aberta          bool: há janela por cima do jogo (leitor, menu, inventário...)
  ui.fechaTudo()
  ui.icone(nome)     -> <svg>. Nomes: chave papel foto ferramenta fita frasco lanterna pilha disco
                        cartao corda livro peca caixa | caderno dica bolsa menu fechar copiar volta avanca certo

HUD
  ui.lapis(bool)     lápis antes da legenda do motor: o que está na mira é importante
  ui.aviso(texto, ms=4000, tipo?)  tipo: 'bom' | 'ruim'                      -> função que retira
  ui.legenda(quem|null, texto, ms?) fala na tela; ms padrão pelo tamanho     -> função que retira
  ui.objetivo(texto|null)
  ui.interacao({texto, tecla='E', segura?, progresso?}|texto|null)           legenda no centro. A mira e a legenda
                     normais são do motor (#motor-hud); isto serve a quem precisar de uma legenda própria
  ui.hud(bool)       esconde ou mostra o HUD inteiro (legendas de fala continuam)

JANELAS (chamam motor.trava('ui') ao abrir e motor.solta('ui') quando a última fecha)
  ui.le({titulo, paginas, estilo, id?}) -> Promise ao fechar
     paginas: texto | [texto | {titulo?, texto?, imagem?(canvas|dataURL), legenda?}]
     estilo: datilografado | manuscrito | carta | jornal | formulario | bilhete | etiqueta | tela
  ui.pergunta({titulo, texto?, opcoes:[texto|{texto,valor,tipo?}]}) -> valor (ou o texto); null se fechar
  ui.campo({titulo, max=40, texto?, numero?, valor?, confirma?}) -> texto; null se fechar
  ui.inventario.abre() / fecha() / alterna() / define({id:{nome,descricao,icone,examina?}})
  ui.dica.abre() / fecha() / alterna() / define({capitulo, dicas}) / chegou({titulo,texto,nivel,de})
  ui.menu.abre() / fecha() / alterna();  ui.menu.acoes = {sair, recarregar}
  ui.controles()

TELAS CHEIAS
  ui.mostra(tela, dados)   tela: idade | inicio | espera | carregando | final | erro | jogo (nenhuma tela, só HUD)
     idade      {sim(), sair()}     aviso de maiores de 18
     inicio     {codigo?, salvo?:{texto}, criar(nome), entrar(codigo,nome), solo(nome), continuar(nome)}
     espera     {codigo, link, comecar(), sair()}     a lista de jogadores vem da rede e se atualiza só
     carregando {titulo?, texto?, cancelar?()};  ui.progresso(0..1, texto?)
     final      {segundos, dicas, jogadores:[{nome,cor}], fotos:[{src,autor,legenda}], voltar()}
     erro       {titulo?, texto, detalhe?, voltar?()}
  ui.falha(texto, detalhe)  faixa de erro que não interrompe a partida (Recarregar / Continuar assim)

AJUSTES
  ui.ajustes  {geral,musica,efeitos,ambiente: 0..1, sensibilidade: .2..3, inverterY, qualidade: auto|baixa|media|alta,
               letra: .9|1|1.2|1.4, brilho: .6..1.6, reduzTremor, reduzSangue,
               retro: forte|suave|desligado}
  ui.aoTrocarSangue = fn   chamada só quando a pessoa mexe em "Reduzir sangue"
  ui.aoAjustar(fn) -> desliga;  fn(ajustes) roda já na hora e a cada mudança
*/

/** Nome do jogo. Ao trocar, mude também o <title> e os textos de reserva do index.html. */
export const NOME_DO_JOGO = 'Fora do Ar';

/* ---------- utilidades ---------- */
const TOQUE = matchMedia('(pointer: coarse)').matches;
const CALMO = matchMedia('(prefers-reduced-motion: reduce)');
const SVG = 'http://www.w3.org/2000/svg';

/** Cria elemento. Texto entra sempre como nó de texto, nunca como HTML. */
function h(tag, props, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'cor') el.style.setProperty('--cor', corSegura(v));
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  poe(el, filhos);
  return el;
}
function poe(el, filhos) {
  for (const f of filhos.flat(3)) if (f != null && f !== false) el.append(f instanceof Node ? f : String(f));
  return el;
}
const troca = (el, ...filhos) => { el.replaceChildren(); return poe(el, filhos); };
const corSegura = c => (typeof c === 'string' && /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([\d\s.,%/deg-]+\))$/i.test(c)) ? c : '#9fb4b8';
const corta = (t, n) => String(t ?? '').slice(0, n);
const limpaCodigo = t => String(t ?? '').normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const fotoSegura = s => typeof s === 'string' && s.length < 3e6 && /^data:image\/(jpeg|webp|png);base64,[a-z0-9+/=]+$/i.test(s);
export function relogio(seg) {
  seg = Math.max(0, Math.round(+seg || 0));
  const H = Math.floor(seg / 3600), M = Math.floor(seg % 3600 / 60), S = seg % 60;
  return H ? `${H} h ${String(M).padStart(2, '0')} min` : M ? `${M} min ${String(S).padStart(2, '0')} s` : `${S} s`;
}

const TRACOS = {
  chave: 'M14.5 9.5a4.5 4.5 0 1 0-3.2 4.3L13 15.500h2V18h2.500v2.500H21V17l-6.7-6.200M9 9.200h.01',
  papel: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 15.500h6',
  foto: 'M4 5h16v14H4zM4 15l4.5-4 4 3.5 3-2.500L20 15.500M15.5 9h.01',
  ferramenta: 'M14 6.500a4 4 0 0 1 5.5-3.200L17 6l1 1.5 2.7-1.300A4 4 0 0 1 15 10.500L7 19.5 4.5 17z',
  fita: 'M3 6h18v12H3zM8.5 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15.5 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7.5 18l1.5-2h6l1.5 2',
  frasco: 'M9 3h6M10 3v5l-3 3.500V21h10v-9.500L14 8V3M7 14.500h10',
  lanterna: 'M3 9h9l4-2.500h3v11h-3L12 15H3zM7 9v6M21.5 9.500v5',
  pilha: 'M3 8h16v8H3zM19 10.500h2v3h-2M7 12h3M8.5 10.500v3M14 12h2',
  disco: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 14.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 6a6 6 0 0 1 6 6',
  cartao: 'M3 6h18v12H3zM3 10h18M6 14.500h5',
  corda: 'M8 4a4 4 0 0 0 0 8h8a4 4 0 0 1 0 8H5M8 4h9M8 8h9',
  livro: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6',
  peca: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.600l2.2 2.200M16.2 16.200l2.2 2.200M18.4 5.600l-2.2 2.200M7.8 16.200l-2.2 2.2',
  caixa: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  caderno: 'M7 3h11v18H7zM4.5 7H9M4.5 12H9M4.5 17H9M12 8h3.5',
  camera: 'M3 7h4l2-2.500h6L17 7h4v12H3zM12 16.500a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  dica: 'M9 17h6M10 20.500h4M8.5 14.500C7 13.3 6 11.7 6 9.700a6 6 0 0 1 12 0c0 2-1 3.6-2.5 4.800V17h-7z',
  bolsa: 'M5 8h14l1 13H4zM8.5 8V6.500a3.5 3.5 0 0 1 7 0V8M8.5 12h7',
  menu: 'M4 7h16M4 12h16M4 17h16',
  fechar: 'M6 6l12 12M18 6L6 18',
  copiar: 'M9 8h11v13H9zM15 8V3H4v13h5',
  volta: 'M15 5l-7 7 7 7', avanca: 'M9 5l7 7-7 7', certo: 'M5 12.500l4.5 4.500L19 7',
  cadeado: 'M5 11h14v10H5zM8 11V7.500a4 4 0 0 1 8 0V11M12 15v2.5',
  relogio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
};
function icone(nome) {
  const s = document.createElementNS(SVG, 'svg'), p = document.createElementNS(SVG, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', TRACOS[nome] || TRACOS.caixa); s.append(p);
  return s;
}

/* ---------- ligação com os outros módulos ---------- */
let M = {};                       // {motor, estado, rede, audio, caderno}
const raiz = document.getElementById('ui') || document.body.appendChild(h('div', { id: 'ui' }));
const camadaHud = h('div', { id: 'hud', hidden: true });
const camadaTela = h('div', { id: 'tela' });
const camadaJanelas = h('div', { id: 'janelas' });
const camadaFalas = h('div', { id: 'falas', 'aria-live': 'polite' });
const camadaAvisos = h('div', { id: 'avisos', role: 'status', 'aria-live': 'polite' });
const camadaFalha = h('div', { id: 'faixa-falha' });
raiz.append(camadaHud, camadaTela, camadaFalas, camadaJanelas, camadaAvisos, camadaFalha);
document.title = NOME_DO_JOGO;
document.documentElement.classList.toggle('toque', TOQUE);
window.__uiPronta = true;

const som = nome => { try { M.audio?.toca?.(nome); } catch { /* som nunca derruba a interface */ } };
const jogadores = () => { try { return M.rede?.jogadores?.() || []; } catch { return []; } };
const eu = () => M.rede?.eu;
const nomeDe = id => corta(jogadores().find(j => j.id === id)?.nome || 'Alguém', 24);
const agora = () => { try { return M.estado?.agora?.() ?? Date.now(); } catch { return Date.now(); } };

/* ---------- ajustes ---------- */
const CHAVE_AJUSTES = 'escape.ajustes';
const PADRAO = { geral: .8, musica: .7, efeitos: .9, ambiente: .8, sensibilidade: 1, inverterY: false, qualidade: 'auto', letra: 1, brilho: 1, reduzTremor: CALMO.matches, reduzSangue: false, retro: 'forte' };
const FAIXA = { geral: [0, 1], musica: [0, 1], efeitos: [0, 1], ambiente: [0, 1], sensibilidade: [.2, 3], letra: [.9, 1.4], brilho: [.6, 1.6] };
const OPCOES = { qualidade: ['auto', 'baixa', 'media', 'alta'], retro: ['forte', 'suave', 'desligado'] };
const ajustes = { ...PADRAO };
try {
  const g = JSON.parse(localStorage.getItem(CHAVE_AJUSTES) || '{}');
  for (const k in PADRAO) {
    if (typeof g[k] !== typeof PADRAO[k]) continue;
    if (FAIXA[k]) { if (Number.isFinite(g[k])) ajustes[k] = Math.min(FAIXA[k][1], Math.max(FAIXA[k][0], g[k])); }
    else if (!OPCOES[k] || OPCOES[k].includes(g[k])) ajustes[k] = g[k];
  }
} catch { /* ajustes estragados: fica o padrão */ }
const ouvintesAjuste = new Set();
function aplicaAjustes() {
  document.documentElement.style.setProperty('--letra', ajustes.letra);
  document.documentElement.classList.toggle('calmo', ajustes.reduzTremor);
  document.documentElement.classList.toggle('retro', ajustes.retro !== 'desligado');
  for (const f of ouvintesAjuste) try { f(ajustes); } catch (e) { console.error(e); }
}
function ajusta(k, v) {
  ajustes[k] = v;
  try { localStorage.setItem(CHAVE_AJUSTES, JSON.stringify(ajustes)); } catch { /* sem espaço: vale só agora */ }
  aplicaAjustes();
}

/* ---------- janelas ---------- */
const pilha = [];
const FOCAVEIS = 'button:not([disabled]),input:not([disabled]),select,a[href],[tabindex="0"]';
let contaIds = 0;

function janela({ nome, titulo, classe = '', corpo, tecla, aoFechar, fechavel = true, foco }) {
  const id = 'j' + (++contaIds), antes = document.activeElement;
  const cab = h('h2', { id }, titulo);
  const el = h('section', { class: `janela ${classe}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id, tabindex: '-1' },
    h('header', {}, cab, fechavel && h('button', { class: 'x', type: 'button', 'aria-label': 'Fechar', onclick: () => j.fecha() }, icone('fechar'))),
    corpo);
  const fundo = h('div', { class: 'fundo', onpointerdown: e => { if (e.target === fundo && fechavel) j.fecha(); } }, el);
  let feita = false;
  const j = {
    nome, el, tecla, fechavel,
    fecha(valor) {
      if (feita) return; feita = true;
      pilha.splice(pilha.indexOf(j), 1); fundo.remove();
      const topo = pilha.at(-1);
      if (topo) topo.fundo.inert = false;
      else { camadaTela.inert = false; camadaHud.inert = false; try { M.motor?.solta?.('ui'); } catch (e) { console.error(e); } }
      if (antes?.isConnected && antes !== document.body) antes.focus?.({ preventScroll: true });
      aoFechar?.(valor);
    },
  };
  j.fundo = fundo;
  if (!pilha.length) { try { M.motor?.trava?.('ui'); } catch (e) { console.error(e); } }
  else pilha.at(-1).fundo.inert = true;
  camadaTela.inert = true; camadaHud.inert = true;
  pilha.push(j); camadaJanelas.append(fundo);
  (foco ? el.querySelector(foco) : el)?.focus({ preventScroll: true });
  return j;
}
const janelaDe = nome => pilha.find(j => j.nome === nome);

// Com janela aberta, nenhuma tecla vaza para o jogo.
window.addEventListener('keydown', e => {
  const j = pilha.at(-1);
  if (!j) return;
  e.stopImmediatePropagation();
  const digitando = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range' && document.activeElement.type !== 'checkbox';
  if (e.key === 'Escape') { e.preventDefault(); if (j.fechavel && !e.repeat) j.fecha(); return; }
  if (e.key === 'Tab') {
    const f = [...j.el.querySelectorAll(FOCAVEIS)].filter(x => x.offsetParent !== null);
    if (!f.length) return e.preventDefault();
    const i = f.indexOf(document.activeElement);
    if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus(); }
    return;
  }
  if (!digitando && !e.repeat) j.tecla?.(e, j);
}, true);

/* ---------- HUD ---------- */
const hud = {
  objetivo: h('p', { class: 'objetivo', 'aria-live': 'polite', hidden: true }),
  mira: h('div', { class: 'mira', 'aria-hidden': 'true', hidden: true }),
  interacao: h('div', { class: 'interacao', hidden: true }),
  itens: h('ul', { class: 'meus-itens', 'aria-label': 'Itens com você' }),
};
let aoAtalho = () => {}, timerObjetivo;
const atalho = (nome, ico, tecla, rotulo) => h('button', { type: 'button', class: 'atalho', tabindex: '-1', title: rotulo, 'aria-label': rotulo, onclick: () => aoAtalho(nome) },
  icone(ico), h('kbd', { 'aria-hidden': 'true' }, tecla));
camadaHud.append(hud.objetivo, hud.mira, hud.interacao, hud.itens,
  h('nav', { class: 'atalhos', 'aria-label': 'Atalhos' },
    atalho('caderno', 'caderno', 'Tab', 'Caderno'), atalho('foto', 'camera', 'G', 'Câmera'), atalho('inventario', 'bolsa', 'I', 'Itens'),
    atalho('dica', 'dica', 'H', 'Dicas'), atalho('menu', 'menu', 'Esc', 'Menu')));

function aviso(texto, ms = 4000, tipo = '') {
  const el = h('div', { class: `aviso ${tipo === 'bom' || tipo === 'ruim' ? tipo : ''}` }, corta(texto, 240));
  camadaAvisos.append(el);
  while (camadaAvisos.children.length > 4) camadaAvisos.firstChild.remove();
  const tira = () => el.remove();
  setTimeout(tira, Math.max(1200, +ms || 4000));
  return tira;
}
function legenda(quem, texto, ms) {
  texto = corta(texto, 400);
  const el = h('p', { class: quem ? 'fala' : 'fala narra' }, quem && h('b', {}, corta(quem, 40)), h('span', {}, texto));
  camadaFalas.append(el);
  while (camadaFalas.children.length > 2) camadaFalas.firstChild.remove();
  const tira = () => el.remove();
  setTimeout(tira, +ms > 0 ? +ms : 1600 + texto.length * 62);
  return tira;
}
function interacao(info) {
  if (typeof info === 'string') info = { texto: info };
  const el = hud.interacao, ativo = !!info?.texto;
  hud.mira.hidden = !ativo; hud.mira.classList.toggle('ativa', ativo);
  el.hidden = !ativo;
  if (!ativo) return;
  const assinatura = `${info.texto}|${info.tecla ?? 'E'}|${!!info.segura}`;
  if (el.dataset.a !== assinatura) {
    el.dataset.a = assinatura;
    troca(el, h('kbd', {}, TOQUE ? 'Toque' : corta(info.tecla ?? 'E', 8)), h('span', {}, corta(info.texto, 90)), info.segura ? h('small', {}, 'segure') : null);
  }
  el.style.setProperty('--p', Math.min(1, Math.max(0, +info.progresso || 0)));
}
function objetivo(texto) {
  const t = corta(texto, 160);
  if ((hud.objetivo.dataset.t || '') === t) return;
  hud.objetivo.dataset.t = t; hud.objetivo.hidden = !t;
  hud.objetivo.textContent = t;
  hud.objetivo.classList.add('novo');
  clearTimeout(timerObjetivo);
  timerObjetivo = setTimeout(() => hud.objetivo.classList.remove('novo'), 9000);
}

/* ---------- leitor ---------- */
const ESTILOS = ['datilografado', 'manuscrito', 'carta', 'jornal', 'formulario', 'bilhete', 'etiqueta', 'tela'];
function le({ titulo = 'Documento', paginas = '', estilo = 'datilografado', id } = {}) {
  return new Promise(ok => {
    const lista = (Array.isArray(paginas) ? paginas : [paginas]).map(p => p && typeof p === 'object' && !(p instanceof HTMLCanvasElement) ? p : p instanceof HTMLCanvasElement ? { imagem: p } : { texto: String(p ?? '') });
    if (!lista.length) lista.push({ texto: '' });
    const est = ESTILOS.includes(estilo) ? estilo : 'datilografado';
    let n = 0;
    const folha = h('article', { class: `folha ${est}`, tabindex: '0' });
    const conta = h('span', { class: 'conta', 'aria-live': 'polite' });
    const ant = h('button', { type: 'button', class: 'seta', 'aria-label': 'Página anterior', onclick: () => vai(-1) }, icone('volta'));
    const pro = h('button', { type: 'button', class: 'seta', 'aria-label': 'Próxima página', onclick: () => vai(1) }, icone('avanca'));
    const simples = h('button', { type: 'button', class: 'etq', 'aria-pressed': 'false', onclick: () => {
      const s = folha.classList.toggle('simples'); simples.setAttribute('aria-pressed', String(s));
    } }, 'Letra simples');
    const guarda = M.caderno?.anexaDocumento && h('button', { type: 'button', class: 'etq', onclick: async () => {
      guarda.disabled = true;
      const texto = lista.map(p => [p.titulo, p.texto, p.legenda].filter(Boolean).join('\n')).join('\n\n');
      try { await M.caderno.anexaDocumento({ id: id || titulo, titulo, texto }); troca(guarda, icone('certo'), 'No caderno'); som('papel'); }
      catch (e) { console.error(e); guarda.disabled = false; aviso('Não deu para guardar no caderno. Tente de novo.', 4000, 'ruim'); }
    } }, icone('caderno'), 'Guardar no caderno');
    function imagem(p) {
      if (p.imagem instanceof HTMLCanvasElement) {           // cópia: o canvas original pode ser textura em uso
        const c = h('canvas', { role: 'img', 'aria-label': p.legenda || p.titulo || 'Imagem do documento' });
        c.width = p.imagem.width; c.height = p.imagem.height; c.getContext('2d').drawImage(p.imagem, 0, 0);
        return c;
      }
      return fotoSegura(p.imagem) ? h('img', { src: p.imagem, alt: p.legenda || p.titulo || 'Imagem do documento' }) : null;
    }
    function pinta() {
      const p = lista[n], img = p.imagem && imagem(p);
      troca(folha,
        n === 0 && !p.titulo && est !== 'bilhete' && est !== 'etiqueta' ? h('h3', {}, titulo) : p.titulo ? h('h3', {}, p.titulo) : null,
        img && h('figure', {}, img, p.legenda && h('figcaption', {}, p.legenda)),
        String(p.texto ?? '').split(/\n{2,}/).filter(t => t.trim()).map(t => h('p', {}, t)));
      folha.scrollTop = 0;
      conta.textContent = lista.length > 1 ? `Página ${n + 1} de ${lista.length}` : '';
      ant.hidden = pro.hidden = lista.length < 2; ant.disabled = n === 0; pro.disabled = n === lista.length - 1;
    }
    function vai(d) { const m = n + d; if (m < 0 || m >= lista.length) return; n = m; pinta(); som('papel'); }
    pinta();
    janela({
      nome: 'leitor', titulo, classe: 'leitor', aoFechar: () => ok(),
      corpo: [h('div', { class: 'mesa' }, ant, folha, pro), h('footer', {}, conta, simples, guarda)],
      tecla: (e, j) => {
        if (e.key === 'ArrowRight') vai(1); else if (e.key === 'ArrowLeft') vai(-1);
        else if (e.key === 'ArrowDown') folha.scrollBy(0, 80); else if (e.key === 'ArrowUp') folha.scrollBy(0, -80);
        else if (e.code === 'KeyE') j.fecha();
      },
    });
    som('papel');
  });
}

/* ---------- pergunta e campo ---------- */
function pergunta({ titulo = '', texto, opcoes = ['Certo'] } = {}) {
  return new Promise(ok => {
    const j = janela({
      nome: 'pergunta', titulo, classe: 'curta', foco: '.escolhas button', aoFechar: v => ok(v === undefined ? null : v),
      corpo: [texto && h('p', {}, texto), h('div', { class: 'escolhas' }, opcoes.map((o, i) => {
        const obj = typeof o === 'object' && o ? o : { texto: String(o), valor: String(o) };
        return h('button', { type: 'button', class: `etq ${i === 0 && obj.tipo !== 'calma' ? 'acesa' : ''}`, onclick: () => j.fecha(obj.valor ?? obj.texto) }, obj.texto);
      }))],
    });
  });
}
function campo({ titulo = '', max = 40, texto, numero, valor = '', confirma = 'Confirmar' } = {}) {
  return new Promise(ok => {
    const inp = h('input', { type: 'text', maxlength: String(max), autocomplete: 'off', spellcheck: 'false', 'aria-label': titulo, inputmode: numero ? 'numeric' : null });
    inp.value = corta(valor, max);
    if (numero) inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); });
    const j = janela({
      nome: 'campo', titulo, classe: 'curta', foco: 'input', aoFechar: v => ok(v === undefined ? null : v),
      corpo: [texto && h('p', {}, texto), h('form', { class: 'linha', onsubmit: e => { e.preventDefault(); const t = inp.value.trim(); if (t) j.fecha(t); else inp.focus(); } },
        inp, h('button', { class: 'etq acesa' }, confirma))],
    });
  });
}

/* ---------- inventário ---------- */
let catalogo = {}, escolhido = null;
const defItem = id => {
  const d = Object.hasOwn(catalogo, id) ? catalogo[id] : null;
  return { nome: corta(d?.nome || id.replace(/^.*\./, '').replace(/[_-]+/g, ' ').replace(/^./, c => c.toUpperCase()), 48), descricao: d?.descricao || '', icone: d?.icone || 'caixa', examina: d?.examina };
};
function itens() {
  let t = {}; try { t = M.estado?.tudo?.() || {}; } catch { /* sem partida */ }
  return Object.entries(t).filter(([k, v]) => k.startsWith('item.') && v && typeof v === 'object' && !v.usado)
    .map(([k, v]) => ({ id: k.slice(5), dono: v.dono ?? null, onde: v.onde ?? null }));
}
const doGrupo = i => !i.dono && (i.onde === 'grupo');
function pintaMeusItens() {
  troca(hud.itens, itens().filter(i => i.dono && i.dono === eu()).slice(0, 8).map(i => { const d = defItem(i.id); return h('li', {}, icone(d.icone), h('span', {}, d.nome)); }));
}
function corpoInventario(caixa) {
  const lista = itens(), js = jogadores();
  if (!lista.some(i => i.id === escolhido && (i.dono || doGrupo(i)))) escolhido = null;
  const botao = i => { const d = defItem(i.id); return h('li', {}, h('button', { type: 'button', class: 'chaveiro', 'data-id': i.id, 'aria-pressed': String(i.id === escolhido), onclick: () => { escolhido = i.id; corpoInventario(caixa); } }, icone(d.icone), h('span', {}, d.nome))); };
  const bloco = (nome, cor, seus, vazio) => h('section', { class: 'dono', cor }, h('h3', {}, h('i', { class: 'argola' }), nome), seus.length ? h('ul', {}, seus.map(botao)) : h('p', { class: 'fraco' }, vazio));
  const ordem = [...js].sort((a, b) => (b.id === eu()) - (a.id === eu()));
  const grupo = lista.filter(doGrupo);
  const it = lista.find(i => i.id === escolhido), d = it && defItem(it.id);
  const acao = (rot, fn, cls = '') => h('button', { type: 'button', class: `etq ${cls}`, onclick: fn }, rot);
  const focado = document.activeElement?.dataset?.id;
  troca(caixa,
    h('div', { class: 'donos' }, ordem.map(j => bloco(j.id === eu() ? `${corta(j.nome, 24)} (você)` : corta(j.nome, 24), j.cor, lista.filter(i => i.dono === j.id), 'Nada nas mãos.')),
      grupo.length ? bloco('Com o grupo', '#e9d9b4', grupo, '') : null),
    h('aside', { class: 'detalhe', 'aria-live': 'polite' }, it ? [
      h('div', { class: 'vitrine' }, icone(d.icone)), h('h3', {}, d.nome), d.descricao && h('p', {}, d.descricao),
      it.dono === eu() ? [
        d.examina && acao('Examinar', () => { ui.inventario.fecha(); d.examina(); }, 'acesa'),
        js.filter(j => j.id !== eu() && j.vivo !== false).length ? h('div', { class: 'entrega' }, h('h4', {}, 'Entregar para'),
          js.filter(j => j.id !== eu() && j.vivo !== false).map(j => h('button', { type: 'button', class: 'etq', cor: j.cor, onclick: () => { M.estado.acao('item.dar', { id: it.id, para: j.id }); aviso(`${d.nome}: entregue para ${corta(j.nome, 24)}.`); } }, h('i', { class: 'argola' }), corta(j.nome, 24)))) : null,
      ] : it.dono ? h('p', { class: 'fraco' }, `Está com ${nomeDe(it.dono)}. Peça para entregar a você.`) : acao('Pegar', () => M.estado.acao('item.pegar', { id: it.id }), 'acesa'),
    ] : h('p', { class: 'fraco' }, lista.length ? 'Escolha um item para ver de perto ou entregar a alguém.' : 'Ninguém pegou nada ainda. O que vocês encontrarem aparece aqui para todos.')));
  if (focado) caixa.querySelector(`[data-id="${CSS.escape(focado)}"]`)?.focus();
}
let caixaInv = null;
const inventario = {
  abre() { if (janelaDe('inventario')) return; caixaInv = h('div', { class: 'inv' }); corpoInventario(caixaInv);
    janela({ nome: 'inventario', titulo: 'Itens do grupo', classe: 'larga', corpo: caixaInv, aoFechar: () => { caixaInv = null; }, tecla: (e, j) => { if (e.code === 'KeyI' || e.code === 'KeyQ') j.fecha(); } }); },
  fecha() { janelaDe('inventario')?.fecha(); },
  alterna() { janelaDe('inventario') ? this.fecha() : this.abre(); },
  define(mapa) { catalogo = { ...catalogo, ...(mapa || {}) }; pintaMeusItens(); },
};

/* ---------- dicas ---------- */
/** Espera mínima (ms) antes de liberar os níveis 1, 2 e 3, contada a partir do nível anterior. */
export const ESPERA_DICA = [0, 60000, 120000];
let dicasCap = { capitulo: null, dicas: [] }, caixaDica = null, relogioDica = null;
export function dicasAtivas() {
  return (dicasCap.dicas || []).filter(d => { try { return !!d.quando?.(M.estado); } catch (e) { console.error('dica', d.id, e); return false; } });
}
const tituloDica = d => d.titulo ? corta(d.titulo, 70) : `Enigma ${dicasCap.dicas.indexOf(d) + 1}`;
let dicaAberta = null, assinaturaDica = '';
function pintaDicas(forca) {
  if (!caixaDica) return;
  const ativas = dicasAtivas(), d = ativas.find(x => x.id === dicaAberta) || ativas[0];
  dicaAberta = d?.id ?? null;
  const reg = d && (M.estado.get(`dica.${dicasCap.capitulo}.${d.id}`) || { n: 0, em: 0 });
  const falta = d ? Math.max(0, Math.ceil((reg.em + (ESPERA_DICA[reg.n] || 0) - agora()) / 1000)) : 0;
  const cron = caixaDica.querySelector('.cronometro');
  const ass = JSON.stringify([ativas.map(x => x.id), dicaAberta, reg?.n, falta > 0]);
  if (!forca && ass === assinaturaDica) { if (cron) cron.textContent = relogio(falta); return; }
  assinaturaDica = ass;
  if (!d) return troca(caixaDica, h('p', { class: 'fraco' }, 'Nenhum enigma em aberto agora. Continuem explorando: olhem de perto o que ainda não mexeram.'));
  const niveis = (d.niveis || []).slice(0, 3), varios = jogadores().length > 1;
  const nomes = ['Um empurrão', 'O caminho', 'O passo'];
  const tinhaFoco = caixaDica.contains(document.activeElement);
  troca(caixaDica,
    h('ul', { class: 'enigmas' }, ativas.map(x => h('li', {}, h('button', { type: 'button', class: 'chaveiro', 'aria-pressed': String(x === d), onclick: () => { dicaAberta = x.id; pintaDicas(true); } }, icone('cadeado'), h('span', {}, tituloDica(x)))))),
    h('div', { class: 'niveis' }, h('h3', {}, tituloDica(d)),
      h('ol', {}, niveis.map((t, i) => h('li', { class: i < reg.n ? 'vista' : 'fechada' }, h('h4', {}, nomes[i]),
        i < reg.n ? h('p', {}, t)
          : i > reg.n ? h('p', { class: 'fraco' }, 'Abre depois da dica anterior.')
          : falta > 0 ? h('p', { class: 'fraco' }, 'Libera em ', h('span', { class: 'cronometro' }, relogio(falta)), '.')
          : h('button', { type: 'button', class: 'etq acesa', onclick: ev => { ev.currentTarget.disabled = true; M.estado.acao('dica.pedir', { cap: dicasCap.capitulo, id: d.id, nivel: i + 1 }); } }, i === 2 ? 'Mostrar a solução deste passo' : 'Ver esta dica')))),
      varios && h('p', { class: 'fraco' }, 'A dica aparece para todo o grupo. Combinem antes de abrir.')));
  if (tinhaFoco) (caixaDica.querySelector('.niveis .etq') || caixaDica.querySelector('[aria-pressed="true"]'))?.focus();
}
const dica = {
  abre() { if (janelaDe('dica')) return; caixaDica = h('div', { class: 'dicas' }); pintaDicas(true);
    relogioDica = setInterval(pintaDicas, 500);
    janela({ nome: 'dica', titulo: 'Dicas', classe: 'larga', corpo: caixaDica, aoFechar: () => { clearInterval(relogioDica); caixaDica = null; }, tecla: (e, j) => { if (e.code === 'KeyH') j.fecha(); } }); },
  fecha() { janelaDe('dica')?.fecha(); },
  alterna() { janelaDe('dica') ? this.fecha() : this.abre(); },
  define({ capitulo, dicas }) { dicasCap = { capitulo, dicas: Array.isArray(dicas) ? dicas : [] }; pintaDicas(true); },
  /** Cartão para todos quando alguém abre uma dica. */
  chegou({ titulo, texto, nivel, de }) {
    pintaDicas(true);
    if (caixaDica) return;
    const el = h('div', { class: 'aviso cartao-dica' }, icone('dica'), h('div', {}, h('b', {}, `${corta(titulo, 70)} · dica ${nivel}`), h('p', {}, texto), h('small', {}, de === eu() ? 'Aberta por você. Aperte H para reler.' : `Aberta por ${nomeDe(de)}. Aperte H para reler.`)));
    camadaAvisos.append(el); setTimeout(() => el.remove(), 9000 + texto.length * 60);
  },
  titulo: tituloDica,
};

/* ---------- controles, ajustes e menu ---------- */
const CONTROLES = TOQUE ? [
  ['Andar', ['Lado esquerdo'], 'Arraste o dedo'], ['Olhar', ['Lado direito'], 'Arraste o dedo'], ['Mexer nas coisas', ['Usar'], 'mire e toque no botão'],
  ['Notas, foto, itens, dica e menu', ['No alto'], 'botões à direita'], ['Mostrar algo aos amigos', ['Marcar']],
] : [
  ['Andar', ['W', 'A', 'S', 'D'], 'ou as setas'], ['Olhar', ['Mouse']], ['Mexer, pegar, abrir', ['E'], 'mire e aperte'], ['Correr', ['Shift']], ['Agachar', ['C'], 'olhe embaixo das coisas'], ['Lanterna', ['F']],
  ['Caderno do grupo', ['Tab', 'N']], ['Tirar foto', ['G'], 'vai para o caderno'], ['Itens', ['I', 'Q']], ['Pedir dica', ['H']], ['Apontar para os amigos', ['V', 'Botão do meio']], ['Menu e soltar o mouse', ['Esc']],
];
const listaControles = () => h('dl', { class: 'controles' }, CONTROLES.map(([o, ks, obs]) => h('div', {}, h('dt', {}, o), h('dd', {}, ks.map(k => h('kbd', {}, k)), obs && h('small', {}, obs)))));
function controles() {
  const j = janela({ nome: 'controles', titulo: 'Como jogar', classe: 'larga', foco: '.etq', corpo: [
    listaControles(),
    h('p', { class: 'nota' }, 'Olhe tudo de perto, fotografe o que parecer importante e conte aos outros o que você viu: nem todo mundo está olhando para a mesma pista.'),
    h('button', { type: 'button', class: 'etq acesa', onclick: () => j.fecha() }, 'Entendi')] });
}
function formAjustes() {
  const faixa = (k, rot, min, max, passo, fmt) => {
    const s = h('output', {}, fmt(ajustes[k]));
    const i = h('input', { type: 'range', min: String(min), max: String(max), step: String(passo), 'aria-label': rot, oninput: () => { ajusta(k, +i.value); s.textContent = fmt(+i.value); i.setAttribute('aria-valuetext', fmt(+i.value)); } });
    i.value = ajustes[k]; i.setAttribute('aria-valuetext', fmt(ajustes[k]));
    return h('label', { class: 'aj' }, h('span', {}, rot), i, s);
  };
  const liga = (k, rot, depois) => { const i = h('input', { type: 'checkbox', role: 'switch', onchange: () => { ajusta(k, i.checked); depois?.(); } }); i.checked = ajustes[k]; return h('label', { class: 'aj' }, h('span', {}, rot), i); };
  const escolhe = (k, rot, ops) => h('fieldset', { class: 'aj' }, h('legend', {}, rot), h('div', { class: 'grupo' }, ops.map(([v, t]) => {
    const i = h('input', { type: 'radio', name: 'aj-' + k, onchange: () => ajusta(k, v) }); i.checked = ajustes[k] === v; return h('label', {}, i, h('span', {}, t)); })));
  const pc = v => Math.round(v * 100) + '%';
  return h('div', { class: 'ajustes' },
    h('section', {}, h('h3', {}, 'Som'), faixa('geral', 'Volume geral', 0, 1, .05, pc), faixa('musica', 'Música', 0, 1, .05, pc), faixa('efeitos', 'Efeitos', 0, 1, .05, pc), faixa('ambiente', 'Ambiente', 0, 1, .05, pc)),
    h('div', { class: 'coluna' }, h('section', {}, h('h3', {}, 'Controle'), faixa('sensibilidade', TOQUE ? 'Sensibilidade do toque' : 'Sensibilidade do mouse', .2, 3, .1, v => v.toFixed(1).replace('.', ',')), liga('inverterY', 'Inverter eixo vertical'), liga('reduzTremor', 'Reduzir tremor e movimento')),
    h('section', {}, h('h3', {}, 'Imagem'), faixa('brilho', 'Brilho', .6, 1.6, .05, pc), liga('reduzSangue', 'Reduzir sangue (só para você)', () => ui.aoTrocarSangue?.()), escolhe('retro', 'Visual retrô', [['forte', 'Forte'], ['suave', 'Suave'], ['desligado', 'Desligado']]), escolhe('qualidade', 'Qualidade', [['auto', 'Auto'], ['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']]), escolhe('letra', 'Tamanho da letra', [[.9, 'Menor'], [1, 'Normal'], [1.2, 'Grande'], [1.4, 'Maior']]))));
}
function abreAjustes() { janela({ nome: 'ajustes', titulo: 'Ajustes', classe: 'larga', corpo: formAjustes() }); }
const menu = {
  acoes: {},
  abre() {
    if (janelaDe('menu')) return;
    const cod = M.rede?.codigo;
    const j = janela({ nome: 'menu', titulo: 'Pausa', classe: 'larga menu', foco: '.lado .etq', corpo: h('div', { class: 'duas' },
      h('div', { class: 'lado' },
        h('button', { type: 'button', class: 'etq acesa', onclick: () => j.fecha() }, 'Voltar ao jogo'),
        h('button', { type: 'button', class: 'etq', onclick: controles }, 'Como jogar'),
        ui.link && h('button', { type: 'button', class: 'etq', onclick: e => copia(ui.link, e.currentTarget) }, icone('copiar'), 'Copiar link da sala'),
        h('button', { type: 'button', class: 'etq', onclick: async () => {
          if (await pergunta({ titulo: 'Sair da partida?', texto: 'O progresso fica guardado neste navegador e aparece em "Continuar partida".', opcoes: [{ texto: 'Sair', valor: 'sim' }, { texto: 'Ficar', valor: 'nao' }] }) === 'sim') { j.fecha(); menu.acoes.sair?.(); }
        } }, 'Sair da partida'),
        typeof cod === 'string' && ui.link && h('p', { class: 'fraco' }, `Sala ${corta(cod, 5)}. Para os outros, o jogo continua enquanto este menu está aberto.`),
        ui.link && painelLigacao()),
      formAjustes()) });
    pintaLigacoes();
  },
  fecha() { janelaDe('menu')?.fecha(); },
  alterna() { janelaDe('menu') ? this.fecha() : this.abre(); },
};
async function copia(texto, botao, pronto = 'Link copiado. É só colar no Discord.') {
  let certo = false;
  try { await navigator.clipboard.writeText(texto); certo = true; }
  catch {
    const t = h('textarea', { class: 'oculto' }); t.value = texto; (botao?.parentNode || document.body).append(t); t.select();
    try { certo = document.execCommand('copy'); } catch { /* cai no campo abaixo */ } t.remove(); botao?.focus();
  }
  if (certo) return void aviso(pronto, 3500, 'bom');
  const t = h('textarea', { readonly: true, rows: '8', 'aria-label': 'Texto para copiar' }); t.value = texto;
  janela({ nome: 'copia', titulo: 'Copie este texto', foco: 'textarea', corpo: [h('p', {}, 'O navegador não deixou copiar sozinho. Selecione tudo e copie.'), t] }); t.select();
}

/* ---------- qualidade da ligação ---------- */
const NOTAS = { boa: [3, 'boa'], media: [2, 'média'], ruim: [1, 'ruim'], sem: [0, 'sem ligação'] };
const ligacoes = () => { try { return M.rede?.qualidade?.() || []; } catch { return []; } };
/** Marca um lugar que mostra a ligação com um jogador; o relógio abaixo preenche e atualiza sem redesenhar a tela. */
const vagaLigacao = id => h('small', { class: 'ligacao', 'data-lig': id });
function pintaLigacoes() {
  const vagas = document.querySelectorAll('[data-lig]');
  if (!vagas.length) return;
  const Q = new Map(ligacoes().map(q => [q.id, q]));
  for (const v of vagas) {
    const q = Q.get(v.dataset.lig), [n, nota] = NOTAS[q?.nota] || [];
    const rota = q && { direta: 'direta', colega: `por ${corta(q.via, 24) || 'um amigo'}`, servidor: 'pelo servidor' }[q.rota];
    const texto = !q ? '' : q.nota === 'sem' || !nota ? 'conectando…' : `ligação ${nota}${rota ? ', ' + rota : ''}`;
    if (v.dataset.t === texto) continue;
    v.dataset.t = texto; troca(v, texto && h('i', { class: 'barras', 'data-n': String(n ?? 0), 'aria-hidden': 'true' }, h('b'), h('b'), h('b')), texto);
  }
}
setInterval(pintaLigacoes, 2000);
const DICA_REDE = 'Se travar para alguém, quem tem a melhor internet deve criar a sala.';
const botaoDiagnostico = classe => h('button', { type: 'button', class: classe, onclick: e => {
  let t = ''; try { t = M.rede.diagnostico(); } catch (x) { console.error(x); }
  t ? copia(String(t), e.currentTarget, 'Diagnóstico copiado. Não leva nomes nem o código da sala.') : aviso('Ainda não há o que copiar.', 3000);
} }, 'Copiar diagnóstico');
function painelLigacao() {
  const outros = jogadores().filter(j => j.id !== eu());
  return h('section', { class: 'rede' }, h('h3', {}, 'Ligação'),
    outros.length ? h('ul', {}, outros.map(j => h('li', { cor: j.cor }, h('i', { class: 'argola' }), h('span', {}, corta(j.nome, 24)), vagaLigacao(j.id)))) : h('p', { class: 'fraco' }, 'Só você na sala.'),
    h('p', { class: 'fraco' }, DICA_REDE), botaoDiagnostico('etq'));
}

/* ---------- abertura: o nome do jogo são as grades de uma janela iluminada ---------- */
// Cada letra é um traçado em grade 0..1; hastes verticais compridas viram barras. Funciona com qualquer nome A-Z.
const GLIFOS = {
  A: ['0,1 0,0 1,0 1,1', '0,.56 1,.56'], B: ['0,0 .82,0 .82,.46 0,.46', '0,.46 1,.46 1,1 0,1 0,0'], C: ['1,0 0,0 0,1 1,1'], D: ['0,0 .5,0 1,.1 1,.9 .5,1 0,1 0,0 .5,0'],
  E: ['1,0 0,0 0,1 1,1', '0,.48 .8,.48'], F: ['1,0 0,0 0,1', '0,.48 .8,.48'], G: ['1,0 0,0 0,1 1,1 1,.52 .5,.52'], H: ['0,0 0,1', '1,0 1,1', '0,.48 1,.48'], I: ['.5,0 .5,1'],
  J: ['1,0 1,1 0,1 0,.75'], K: ['0,0 0,1', '1,0 0,.52 1,1'], L: ['0,0 0,1 1,1'], M: ['0,1 0,0 .5,.4 1,0 1,1'], N: ['0,1 0,0 1,1 1,0'], O: ['0,0 1,0 1,1 0,1 0,0 1,0'],
  P: ['0,1 0,0 1,0 1,.54 0,.54'], Q: ['0,0 1,0 1,.92 0,.92 0,0 1,0', '.55,.8 1,1'], R: ['0,1 0,0 1,0 1,.5 0,.5', '.35,.5 1,1'], S: ['1,0 0,0 0,.48 1,.48 1,1 0,1'], T: ['0,0 1,0', '.5,0 .5,1'],
  U: ['0,0 0,1 1,1 1,0'], V: ['0,0 0,.62 .5,1 1,.62 1,0'], W: ['0,0 0,1 .5,.6 1,1 1,0'], X: ['0,0 1,1', '1,0 0,1'], Y: ['0,0 0,.45 1,.45 1,0', '.5,.45 .5,1'], Z: ['0,0 1,0 0,1 1,1'],
};
const largura = c => c === 'I' ? .34 : c === ' ' ? .85 : c === 'M' || c === 'W' ? 1.3 : 1;
const papel2d = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
function vitral(W, H) {
  const fundo = papel2d(W, H), c = papel2d(W, H), f = fundo.getContext('2d'), g = c.getContext('2d');
  const luz = f.createRadialGradient(W * .52, H * .34, 0, W * .52, H * .4, W * .7);
  luz.addColorStop(0, '#fbeab4'); luz.addColorStop(.35, '#e9bd58'); luz.addColorStop(.8, '#b57f28'); luz.addColorStop(1, '#6f4a17');
  f.fillStyle = luz; f.fillRect(0, 0, W, H);
  const nome = NOME_DO_JOGO.normalize('NFD').toUpperCase().replace(/[^A-Z ]/g, '');
  const total = [...nome].reduce((s, l) => s + largura(l), 0), vao = W * .026;
  const u = (W - vao * (nome.length + 1)) / total, t = Math.min(W * .027, u * .34);
  g.strokeStyle = '#080d0f'; g.lineWidth = t; g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'butt';
  let x = vao;
  for (const l of nome) {
    const w = u * largura(l), m = t / 2, topo = m, alt = H - t;
    for (const tr of GLIFOS[l] || []) {
      g.beginPath();
      const ps = tr.split(' ').map(p => p.split(',').map(Number));
      ps.forEach(([a, b], i) => {
        const viz = i === 0 ? ps[1] : i === ps.length - 1 ? ps[i - 1] : null;      // ponta de haste vertical encosta na moldura
        const px = x + m + a * (w - t), py = topo + b * alt + (viz && viz[0] === a ? (b === 0 ? -m : b === 1 ? m : 0) : 0);
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      });
      g.stroke();
    }
    x += w + vao;
  }
  return { fundo, letras: c };
}
let abertura = null;
function criaAbertura() {
  const tela = h('canvas', { class: 'abertura', 'aria-hidden': 'true' }), g = tela.getContext('2d');
  let partes, arte, projetada, W, H, q, viva = true, alvo = 0, desvio = 0, ultimo = -9, brilhoAnt = -1, vultoAnt = -9, quadroAnt = 0, estilo = '';
  const nasceu = performance.now();
  function mede() {
    estilo = ajustes.retro;
    const linhas = { forte: 300, suave: 480 }[estilo], d = linhas ? linhas / Math.min(innerWidth, innerHeight) : Math.min(devicePixelRatio || 1, 1.5);
    tela.classList.toggle('grossa', !!linhas);
    W = Math.max(2, Math.round(innerWidth * d)); H = Math.max(2, Math.round(innerHeight * d));
    tela.width = W; tela.height = H;
    const empe = W < H;                                       // tela em pé: janela no alto
    q = empe ? { x: W * .08, y: H * .06, w: W * .84, h: H * .22 } : { x: W * .06, y: H * .11, w: W * .5, h: H * .5 };
    for (const k in q) q[k] = Math.round(q[k]);
    partes = vitral(q.w, q.h); arte = papel2d(q.w, q.h); projetada = papel2d(q.w, q.h);
    ultimo = -9; brilhoAnt = -1; vultoAnt = -9;
  }
  /** Junta luz, vulto e letras; a projetada é a mesma imagem desfocada, para o chão. vulto: posição 0..1 ou -1 (ninguém). */
  function compoe(vulto) {
    const a = arte.getContext('2d'), w = q.w, h = q.h;
    a.globalAlpha = 1; a.drawImage(partes.fundo, 0, 0);
    if (vulto >= 0) {
      const r = h * .13, x = w * vulto, y = h * .36;
      a.fillStyle = '#1a1206'; a.globalAlpha = .62; a.beginPath(); a.ellipse(x, y, r * .8, r, 0, 0, 7);
      a.moveTo(x - r * 2.1, h); a.bezierCurveTo(x - r * 2.1, y + r * 1.5, x - r, y + r * 1.4, x - r * .4, y + r * .8); a.lineTo(x + r * .4, y + r * .8); a.bezierCurveTo(x + r, y + r * 1.4, x + r * 2.1, y + r * 1.5, x + r * 2.1, h); a.fill();
    }
    a.globalAlpha = 1; a.drawImage(partes.letras, 0, 0);
    const p = projetada.getContext('2d'); p.filter = `blur(${Math.max(1, w * .006)}px)`; p.drawImage(arte, 0, 0);
  }
  /** Poucas cores com pontilhado ordenado, como nos consoles antigos. */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
  function pontilha() {
    const im = g.getImageData(0, 0, W, H), d = im.data, passo = 255 / (estilo === 'forte' ? 17 : 26);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const b = BAYER[(y & 3) * 4 + (x & 3)]; for (let k = 0; k < 3; k++) d[i + k] = Math.round(d[i + k] / passo + b) * passo; }
    g.putImageData(im, 0, 0);
  }
  function pinta(ms) {
    if (!viva) return;
    if (tela.isConnected) requestAnimationFrame(pinta);
    if (estilo !== ajustes.retro) mede();
    if (estilo !== 'desligado' && ms - quadroAnt < 60) return;         // poucos quadros por segundo, de propósito
    quadroAnt = ms;
    desvio += (alvo - desvio) * .05;
    const quieto = CALMO.matches || ajustes.reduzTremor;
    const brilho = quieto ? 1 : 1 - .05 * Math.max(0, Math.sin(ms / 2300)) - (ms % 9000 < 90 ? .22 : 0);
    // de vez em quando alguém atravessa a luz devagar, para no meio e segue
    const t = (ms - nasceu) % 34000 / 1000 - 14, vulto = quieto || t < 0 || t > 11 ? -1 : t < 4 ? t / 4 * .66 - .12 : t < 7 ? .54 : .54 + (t - 7) / 4 * .6;
    if (Math.abs(desvio - ultimo) < .002 && Math.abs(brilho - brilhoAnt) < .004 && Math.abs(vulto - vultoAnt) < .002) return;
    if (vulto !== vultoAnt) compoe(vulto);
    ultimo = desvio; brilhoAnt = brilho; vultoAnt = vulto;
    const chao = Math.round(q.y + q.h + H * .1);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const p = g.createLinearGradient(0, 0, 0, chao); p.addColorStop(0, '#0c110e'); p.addColorStop(1, '#1c2620'); g.fillStyle = p; g.fillRect(0, 0, W, chao);
    const c = g.createLinearGradient(0, chao, 0, H); c.addColorStop(0, '#141b17'); c.addColorStop(1, '#080b09'); g.fillStyle = c; g.fillRect(0, chao, W, H - chao);
    g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(q.x + q.w / 2, q.y + q.h / 2, q.h * .2, q.x + q.w / 2, q.y + q.h / 2, q.w * .95);
    halo.addColorStop(0, `rgba(214,160,60,${.2 * brilho})`); halo.addColorStop(1, 'rgba(200,140,40,0)'); g.fillStyle = halo; g.fillRect(0, 0, W, H);
    // luz no chão: a janela projetada linha a linha, alargando e apagando com a distância
    const fio = estilo === 'desligado' ? 2 : 1, n = Math.round((H - chao) / fio), sx = q.w * (.14 + desvio * .35);
    for (let i = 0; i < n; i++) {
      const k = i / n, larg = q.w * (1.02 + k * .75), cx = q.x + q.w / 2 + sx * k * 1.6;
      g.globalAlpha = .62 * brilho * Math.pow(1 - k, 1.5);
      g.drawImage(projetada, 0, Math.min(projetada.height - 2, (1 - k) * projetada.height), projetada.width, 1.5, cx - larg / 2, chao + i * fio, larg, fio);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = '#070c0e'; const b = q.w * .012; g.fillRect(q.x - b, q.y - b, q.w + 2 * b, q.h + 2 * b);
    g.globalAlpha = brilho; g.drawImage(arte, q.x, q.y); g.globalAlpha = 1;
    g.fillStyle = '#2b382f'; g.fillRect(q.x - b * 2, q.y + q.h + b, q.w + 4 * b, b * 1.3);
    if (estilo !== 'desligado') pontilha();
  }
  const mexe = e => { alvo = e.clientX / innerWidth - .5; };
  addEventListener('resize', mede); addEventListener('pointermove', mexe);
  mede(); requestAnimationFrame(pinta);
  return { tela, para() { viva = false; removeEventListener('resize', mede); removeEventListener('pointermove', mexe); tela.remove(); } };
}

/* ---------- telas cheias ---------- */
let telaAtual = null, telaDados = {}, listaEspera = null, barra = null;
const etq = (rot, fn, cls = '', ico) => h('button', { type: 'button', class: `etq ${cls}`, onclick: fn }, ico && icone(ico), rot);
const CHAVE_NOME = 'escape.apelido';

const TELAS = {
  idade(d) {
    return h('main', { class: 'idade' }, h('p', { class: 'selo', 'aria-hidden': 'true' }, '18+'),
      h('div', {}, h('h1', {}, 'Para maiores de 18 anos'),
        h('p', {}, `${NOME_DO_JOGO} tem violência, sangue, sequestro, morte de familiares e palavrões.`),
        h('p', { class: 'fraco' }, 'Dá para reduzir o sangue nos ajustes.'),
        h('div', { class: 'escolhas' }, etq('Tenho 18 anos ou mais', () => d.sim?.(), 'acesa'), etq('Sair', () => d.sair?.()))));
  },
  inicio(d) {
    const nome = h('input', { id: 'apelido', type: 'text', maxlength: '16', autocomplete: 'nickname', spellcheck: 'false', placeholder: 'Como te chamam?' });
    try { nome.value = corta(localStorage.getItem(CHAVE_NOME), 16); } catch { /* sem armazenamento */ }
    const erro = h('p', { class: 'erro-campo', role: 'alert', id: 'erro-inicio' });
    const comNome = fn => () => {
      const n = nome.value.replace(/\s+/g, ' ').trim();
      if (!n) { erro.textContent = 'Escreva um apelido primeiro.'; nome.setAttribute('aria-describedby', 'erro-inicio'); return nome.focus(); }
      try { localStorage.setItem(CHAVE_NOME, n); } catch { /* sem armazenamento */ }
      fn(n);
    };
    const cod = h('input', { id: 'codigo', type: 'text', maxlength: '5', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABCDE', oninput: () => { cod.value = limpaCodigo(cod.value); } });
    cod.value = limpaCodigo(d.codigo);
    const entra = comNome(n => { if (cod.value.length !== 5) { erro.textContent = 'O código da sala tem 5 letras.'; return cod.focus(); } d.entrar?.(cod.value, n); });
    const convite = cod.value.length === 5;
    nome.addEventListener('keydown', e => { if (e.key === 'Enter') (convite ? entra : comNome(n => d.criar?.(n)))(); });
    const porCodigo = h('form', { class: 'por-codigo', onsubmit: e => { e.preventDefault(); entra(); } },
      h('label', { for: 'codigo' }, convite ? 'Você foi chamado para a sala' : 'Tem um código?'), h('div', { class: 'linha' }, cod, h('button', { class: `etq ${convite ? 'acesa' : ''}` }, 'Entrar')));
    return h('main', { class: 'inicio' }, h('h1', { class: 'oculto' }, NOME_DO_JOGO),
      h('div', { class: 'painel' },
        h('p', { class: 'chamada' }, 'Fuga e mistério para 1 a 6 pessoas.'),
        h('div', { class: 'campo' }, h('label', { for: 'apelido' }, 'Seu apelido'), nome), erro,
        convite && porCodigo,
        d.salvo && etq([h('span', {}, 'Continuar partida'), d.salvo.texto && h('small', {}, corta(d.salvo.texto, 60))], comNome(n => d.continuar?.(n)), convite ? '' : 'acesa'),
        etq('Criar sala', comNome(n => d.criar?.(n)), convite || d.salvo ? '' : 'acesa'),
        !convite && porCodigo,
        etq('Jogar sozinho', comNome(n => d.solo?.(n))),
        h('div', { class: 'rodape' }, h('button', { type: 'button', class: 'elo', onclick: controles }, 'Como jogar'), h('button', { type: 'button', class: 'elo', onclick: abreAjustes }, 'Ajustes'))));
  },
  espera(d) {
    listaEspera = h('div', { class: 'lista-espera' });
    const r = h('main', { class: 'espera' },
      h('div', { class: 'convide' }, h('h1', {}, 'Sala de espera'),
        h('p', { class: 'codigo', 'aria-label': 'Código da sala: ' + [...String(d.codigo || '')].join(' ') }, [...corta(d.codigo, 5)].map(c => h('span', { 'aria-hidden': 'true' }, c))),
        etq('Copiar link da sala', e => copia(d.link, e.currentTarget), '', 'copiar'),
        h('p', { class: 'fraco' }, 'Cole o link no Discord. Quem chegar depois do começo entra direto na partida.'),
        h('p', { class: 'fraco' }, DICA_REDE)),
      h('div', { class: 'presentes' }, listaEspera, h('div', { class: 'rodape' },
        h('button', { type: 'button', class: 'elo', onclick: controles }, 'Como jogar'), h('button', { type: 'button', class: 'elo', onclick: abreAjustes }, 'Ajustes'), h('button', { type: 'button', class: 'elo', onclick: () => d.sair?.() }, 'Sair da sala'), botaoDiagnostico('elo'))));
    pintaEspera(); return r;
  },
  carregando(d) {
    barra = { fio: h('div', { class: 'fio', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0', 'aria-label': 'Carregando' }), texto: h('p', { 'aria-live': 'polite' }, d.texto || 'Preparando…') };
    return h('main', { class: 'carregando' }, h('h1', {}, d.titulo || 'Carregando'), barra.fio, barra.texto, d.cancelar && h('button', { type: 'button', class: 'elo', onclick: d.cancelar }, 'Cancelar'), listaControles());
  },
  final(d) {
    const fotos = (Array.isArray(d.fotos) ? d.fotos : []).filter(f => fotoSegura(f?.src)).slice(0, 12), n = +d.dicas || 0;
    return h('main', { class: 'final' },
      h('div', { class: 'resumo' }, h('h1', {}, d.titulo || 'Fim'), d.texto && h('p', {}, d.texto),
        h('dl', { class: 'placar' }, h('div', {}, h('dt', {}, 'Tempo de jogo'), h('dd', {}, relogio(d.segundos))), h('div', {}, h('dt', {}, 'Dicas abertas'), h('dd', {}, n ? String(n) : 'Nenhuma'))),
        h('ul', { class: 'quem' }, (d.jogadores || []).map(j => h('li', { cor: j.cor }, h('i', { class: 'argola' }), corta(j.nome, 24)))),
        etq('Voltar ao início', () => d.voltar?.(), 'acesa')),
      h('div', { class: 'album' }, fotos.length ? fotos.map(f => h('figure', {}, h('img', { src: f.src, alt: f.legenda ? corta(f.legenda, 80) : `Foto de ${corta(f.autor || 'alguém', 24)}` }), h('figcaption', {}, corta(f.legenda || f.autor || '', 60))))
        : h('p', { class: 'fraco' }, TOQUE ? 'Ninguém tirou foto desta vez. Na próxima, a câmera fica no botão Foto.' : 'Ninguém tirou foto desta vez. Na próxima, a câmera fica na tecla G.')));
  },
  erro(d) {
    return h('main', { class: 'erro', role: 'alert' }, h('h1', {}, d.titulo || 'O jogo tropeçou'), h('p', {}, d.texto || 'Algo não carregou direito.'),
      h('p', {}, 'Sua partida continua guardada.'),
      h('div', { class: 'escolhas' }, etq('Recarregar', () => (menu.acoes.recarregar || (() => location.reload()))(), 'acesa'), d.voltar && etq('Voltar ao início', d.voltar)),
      d.detalhe && h('details', {}, h('summary', {}, 'Detalhe técnico'), h('code', {}, corta(d.detalhe, 400))));
  },
};
function pintaEspera() {
  if (telaAtual !== 'espera' || !listaEspera) return;
  const js = jogadores(), sou = M.rede?.anfitriao, anf = js.find(j => j.anf);
  const tinhaFoco = listaEspera.contains(document.activeElement);
  troca(listaEspera, h('h2', {}, `${js.length} de 6 na sala`),
    h('ul', { class: 'quem' }, js.map(j => h('li', { cor: j.cor, class: j.vivo === false ? 'longe' : '' }, h('i', { class: 'argola' }), h('span', {}, corta(j.nome, 24), j.id !== eu() && j.vivo !== false && vagaLigacao(j.id)), h('small', {}, [j.id === eu() && 'você', j.anf && 'criou a sala', j.vivo === false && 'reconectando'].filter(Boolean).join(', '))))),
    sou ? etq(js.length > 1 ? 'Começar com todos' : 'Começar assim mesmo', () => telaDados.comecar?.(), 'acesa') : h('p', { class: 'fraco' }, `Esperando ${corta(anf?.nome || 'quem criou a sala', 24)} começar.`));
  pintaLigacoes();
  if (tinhaFoco) listaEspera.querySelector('button')?.focus();
}
function mostra(tela, dados = {}) {
  const nova = tela === 'jogo' ? null : TELAS[tela] ? tela : 'erro';
  while (pilha.length) { const j = pilha.at(-1); j.fecha(); }
  telaAtual = nova; telaDados = dados; listaEspera = barra = null;
  camadaHud.hidden = !!nova; camadaTela.hidden = !nova;
  if (!nova) { abertura?.para(); abertura = null; camadaTela.replaceChildren(); pintaMeusItens(); return; }
  if (nova === 'inicio') abertura ??= criaAbertura(); else { abertura?.para(); abertura = null; }
  camadaTela.scrollTop = 0;
  const conteudo = TELAS[nova](dados);
  conteudo.tabIndex = -1; conteudo.querySelectorAll('h1').forEach(x => { x.tabIndex = -1; });
  troca(camadaTela, abertura?.tela, conteudo);
  if (nova !== 'carregando') (camadaTela.querySelector(nova === 'inicio' && !TOQUE ? '#apelido' : 'h1:not(.oculto),.acesa') || conteudo).focus?.();
}
function progresso(f, texto) {
  if (!barra) return;
  const v = Math.min(1, Math.max(0, +f || 0));
  barra.fio.style.setProperty('--p', v); barra.fio.setAttribute('aria-valuenow', String(Math.round(v * 100)));
  if (texto) barra.texto.textContent = texto;
}
function falha(texto, detalhe) {
  if (camadaFalha.childElementCount) return;
  troca(camadaFalha, h('div', { role: 'alert' }, h('p', {}, texto || 'Algo deu errado nesta parte do jogo. Recarregar costuma resolver, e a partida continua de onde está.'),
    etq('Recarregar', () => (menu.acoes.recarregar || (() => location.reload()))(), 'acesa'), etq('Continuar assim', () => camadaFalha.replaceChildren()),
    detalhe && h('small', {}, corta(detalhe, 160))));
}

/* ---------- objeto público ---------- */
let desligaveis = [];
export const ui = {
  iniciar(mods = {}) {
    M = { ...M, ...mods };
    for (const f of desligaveis) try { f?.(); } catch { /* já desligado */ }
    desligaveis = [];
    const liga = (alvo, nome, fn) => { try { desligaveis.push(alvo?.on?.(nome, fn)); } catch (e) { console.error(e); } };
    liga(M.rede, '@jogadores', () => { pintaEspera(); if (caixaInv) corpoInventario(caixaInv); });
    liga(M.rede, '@anfitriao', pintaEspera);
    let marcado = false;
    liga(M.estado, '*', (v, a, k) => {
      if (k && !String(k).startsWith('item.') || marcado) return;
      marcado = true; queueMicrotask(() => { marcado = false; pintaMeusItens(); if (caixaInv) corpoInventario(caixaInv); });
    });
    return ui;
  },
  get aberta() { return pilha.length > 0; },
  get tela() { return telaAtual || 'jogo'; },
  fechaTudo() { while (pilha.length) pilha.at(-1).fecha(); },
  icone, aviso, legenda, objetivo, interacao, le, pergunta, campo, inventario, dica, menu, controles, mostra, progresso, falha,
  lapis(b) { document.getElementById('motor-hud')?.classList.toggle('importante', !!b); },
  hud(b) { camadaHud.hidden = !b || !!telaAtual; },
  aoAtalho(fn) { aoAtalho = fn; },
  link: null, aoTrocarSangue: null,
  ajustes,
  aoAjustar(fn) { ouvintesAjuste.add(fn); try { fn(ajustes); } catch (e) { console.error(e); } return () => ouvintesAjuste.delete(fn); },
};
aplicaAjustes();
