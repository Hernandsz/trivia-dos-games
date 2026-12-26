// motor.js: o motor 3D em primeira pessoa.
//
// ═══ API ═══════════════════════════════════════════════════════════════════════════════
// Medidas em metros, ângulos em radianos. `pos` é sempre o ponto dos PÉS. rotY 0 olha para -Z; olhar > 0 é para cima.
// Vetores podem vir como THREE.Vector3, {x,y,z} ou [x,y,z].
//
// INÍCIO
//   motor.iniciar(canvas, deps?) -> Promise<motor>
//       deps = {estado, rede, pecas, audio, ui, caderno, filme, cena3d}. O que faltar é importado sozinho dos
//       arquivos vizinhos. cena, camera e controles já existem assim que a função retorna; o await só espera os módulos.
//   motor.carregar(capitulo) -> Promise<montagem>   descarrega o anterior, chama capitulo.monta(ctx) e põe o jogador na entrada
//   await motor.prepara()                           deixa prontos os materiais postos na sala depois de carregar, sem travar a página
//   motor.descarregar()                             tira tudo do capítulo e libera a memória da placa de vídeo
//   motor.capitulo, motor.montagem                  o que está carregado agora (montagem.autoteste fica aqui)
//   motor.cena, motor.camera, motor.THREE, motor.renderer, motor.tempo (segundos)
//
// SALA (chega em ctx.sala e fica em motor.sala)
//   sala.add(obj, ...)            põe na sala. motor.cena.add também serve: na troca de capítulo os dois são limpos.
//                                 As caixas de obj.userData.paredes (pecas.sala) ou .colisores entram junto, já na posição do
//                                 objeto (posicione ANTES do add): não precisa repetir com sala.parede. As caixas criadas ficam
//                                 em obj.userData.caixas, na mesma ordem, para desligar uma. O piso de pecas.sala define o som do passo.
//   sala.parede(x0,z0,x1,z1,y0=0,y1=3) -> caixa     caixa de colisão. y0 alto passa por baixo; y1 até 0,32 vira degrau.
//       caixa.ativa = false       desliga (porta aberta); caixa.poe(x0,z0,x1,z1,y0?,y1?) move; caixa.tira() remove
//   sala.caixa(obj, folga=0) -> caixa               colisão com o tamanho atual do objeto; caixa.refaz() mede de novo
//   sala.limites(x0,z0,x1,z1)     cerca de segurança: ninguém passa dela, aconteça o que acontecer
//   sala.clima({...}, ms=0)       igual a motor.clima, mas o que não vier volta ao padrão
//   sala.piso = 'madeira'         nome do som do passo
//
// JOGADOR
//   motor.jogador.pos (Vector3), .rotY, .olhar, .travado (leitura), .agachado, .correndo, .andando
//   motor.jogador.teleporta(x,y,z,rotY)             cai no lugar livre mais perto
//   motor.jogador.pose = null|'camera'|'caderno'|'mexendo'   o que os amigos veem você fazendo
//       (trava('caderno') já mostra o caderno, foco mostra 'mexendo', modoFoto mostra a câmera)
//   motor.trava(motivo) / motor.solta(motivo)       param movimento e olhar e soltam o ponteiro; só volta quando
//                                                   todos os motivos saírem. Repetir o mesmo motivo não acumula.
//   motor.lanterna = true|false; motor.temLanterna = false tira a lanterna da mão (começa true)
//
// INTERAGIR
//   motor.interage(obj, {texto:()=>string|null, quando?:()=>bool, usa(info), item?:id, dist?:2.2, segura?:ms}) -> {tira()}
//       texto pode ser string ou função; null = não dá para usar agora. info = {objeto, ponto, dist, item}.
//       `item` sem `usa`: pega o item (estado.acao('item.pegar')) e some da mira quando já tem dono.
//       Com `usa`, `item` só é repassado em info. Objeto invisível, fora da cena ou atrás de parede não é mirado.
//   motor.clicavel(obj, fn(info), {quando?, dica?}) -> {tira()}          peça que responde ao clique no foco e no inspecionar
//   motor.arrastavel(obj, {aoPegar?, aoMover, aoSoltar, plano?, quando?}) -> {tira()}
//       info = {objeto, ponto, local, delta, dx, dy, giro, clique, cancelado}. ponto no mundo, local no espaço do pai,
//       delta (local) desde que pegou, dx/dy em pixels desde que pegou, giro = radianos rodados em volta do centro
//       (horário positivo, acumula voltas), clique = true no aoSoltar se quase não mexeu, cancelado = foco fechou no meio.
//       plano: 'x'|'y'|'z' (normal no espaço do pai) ou Vector3 do mundo; sem ele, o plano de frente para a câmera.
//       Um objeto pode ser clicável e arrastável: o clique só dispara se não houve arraste.
//   motor.pecaViva(id, {inicial:number|number[], mostra(valor, minha), volta?, folga=900, rapidez=12}) -> p
//       valor contínuo que todos veem mexer, suave, sem a rede brigar com a mão. mostra() desenha a peça e nada mais.
//       aoPegar: p.pega(); aoMover: p.move(v) (na hora aqui, até 15/s para os outros); aoSoltar: p.solta(vFinal) e estado.acao(...)
//       (se cancelado: p.larga()); se a regra negar a ação, p.recebe(valor de antes). No estado.on da chave: p.recebe(valor, inicial). O valor confirmado só vale na minha tela
//       `folga` ms depois que eu soltei. volta: tamanho do giro completo (26 letras, 2*PI), para ir pelo caminho curto (o valor pode passar de uma volta). p.valor, p.naMao.
//   motor.foco({pos, alvo, aoSair?, enquanto?:()=>bool, titulo?, fov?, luz?}) -> {sai()}
//       também aceita {objeto, dist?}: para na frente (+Z) do objeto. Sai com Esc, botão na tela, motor.saiFoco(),
//       ou sozinho quando enquanto() vira false (use isso para o painel que outro jogador resolveu).
//       O painel ganha uma luz fraca para ficar legível; luz:false tira.
//   motor.inspeciona({titulo, texto?, objeto|desenha, aoFechar?, proporcao?, rotY?}) -> {fecha()}
//       objeto é clonado (o da sala não muda). desenha(ctx2d, largura, altura) pinta uma folha; se devolver um Object3D, usa ele.
//   motor.focado, motor.inspecionando               true enquanto abertos
//
// FOTO E MARCADOR
//   motor.fotografa({largura=640, altura=480, qualidade=0.8, exposicao=1.15}) -> Promise<dataURL jpeg>
//       objetos com userData.semFoto = true não saem.
//   motor.modoFoto({aoDisparar(), aoSair()}) -> {sai()}   segura a câmera: anda normal, clique ou toque em Usar dispara,
//       roda do mouse dá zoom, Esc ou G sai. Quem chama desenha o visor e chama fotografa().
//   motor.marca(ponto?)           marcador para todos (botão do meio ou V); sem ponto, onde a pessoa mira
//
// CLIMA DO CAPÍTULO
//   motor.clima({corDominante:'#c9841f'|null, forcaCor:0..1 (0.5), nevoa (0.08; 0.05 rala, 0.2 fechada), escuro:0..1 (0.2),
//                saturacao:0..1.6 (0.72), ambiente (0.55), exposicao (1.1), corNevoa, fundo, corCeu, corChao}, ms=1500)
//       muda só o que vier, com transição; dentro de monta() vale na hora. Sem corNevoa/fundo, eles seguem a cor dominante.
//       Cutscene em cenário próprio recebe a cor e a saturação, nunca o escuro nem a névoa.
//
// VISUAL RETRÔ (sempre ligado, inclusive em mostraCena; ninguém precisa fazer nada)
//   motor.ajusta({retro:'forte'|'suave'|'desligado', reduzTremor:bool, sensibilidade, inverterY, qualidade, fov, balanco})
//   Cerca de 360 linhas; 480 em foco, inspeciona e câmera, sem tremor de vértice. Foto: um ponto por pixel, sem grão.
//   Nome dos amigos e marcadores saem em resolução cheia. A luz da cena é linear: brilho aditivo aparece mais forte que antes.
//   NÃO sobrescreva material.onBeforeCompile (é dali que vem o tremor); se precisar, chame o do protótipo dentro do seu.
//
// TERROR   motor.medo (só imagem, só neste computador: dispare num estado.aoEvento para o grupo viver junto; repetir não acumula)
//   medo.apaga({resto:0..1=0, lanternas:false, ms:250}) / medo.volta({ms:600})   luzes e materiais emissivos da sala.
//       Não mexe em light.intensity: o capítulo continua dono dela. Para quem entra depois, chame em monta com ms:0.
//   medo.falha({vezes:3, ms:1600, fundo:0.08})      luz que falha; nunca passa de 3 piscadas por segundo, por mais que chamem
//   medo.treme(forca 0..1 =0.4, ms=700)             tremor de câmera; não age em painel, inspeção ou tela aberta
//   medo.distorce(forca 0..1 =0.5, ms=2500, {entra,sai})   ondula e separa as cores; idem
//   medo.campo(graus=-12, ms=3000, {entra,sai})     negativo aproxima, positivo alonga o corredor; volta sozinho
//   medo.vulto(obj, {id, quando:'olhar'|'luz'|'ambos', visto:300, angulo:0.2, perto:1.4, dura, aoSumir}) -> {tira(), some(), presente}
//       mostra obj e some com ele quando alguém do grupo olha, ilumina ou chega perto. Com id igual em todos, some em todos.
//   medo.quandoNinguemVe(obj, fn, {id, destino?, espera:600, repete:false, todos:false, quando?}) -> {para()}
//       fn roda SÓ no anfitrião, quando ninguém vê obj (nem destino: Object3D, ponto ou lista) há espera ms.
//       Dentro de fn chame estado.acao(...) e mova o objeto ao refletir o estado, em todos.
//   medo.quandoGrupoLivre(fn, {id, espera:1200, limite, quando?})   só no anfitrião, quando ninguém está em painel, leitura, caderno ou filme
//   medo.alguemVe(objOuPonto) -> bool, medo.grupoLivre -> bool, medo.para() (a troca de capítulo já chama)
//   apaga/volta/falha aceitam `em` nas opções; treme, distorce e campo no terceiro argumento ({em}): hora no relógio da sala.
//       No anfitrião: E.evento('susto', {em: E.agora() + 500}); em todos: aoEvento -> medo.treme(.5, 900, {em: d.em}).
//       Quem recebe tarde entra no meio e termina junto; se já acabou, não vê nada fora de hora.
//   motor.noInstante(em, fn(atrasoMs)) -> {para()}   a mesma coisa para som, objeto ou cena
//   Com "reduzir tremor": sem tremor, falha vira uma queda só, distorção e campo quase somem.
//
// EVENTOS   motor.on(nome, fn) -> desliga
//   'quadro' (dt)                 todo quadro, depois do movimento e antes do desenho. Registrado durante monta(), sai com o capítulo.
//   'acao' (nome)                 'caderno' (TAB/N), 'foto' (G), 'dica' (H), 'inventario' (I/Q), 'menu' (Esc), 'lanterna' (F)
//                                 e também um evento por nome: 'acao:menu', 'acao:dica'... Sem ninguém ouvindo, o motor
//                                 tenta caderno.abre/foto e ui.dica/inventario/menu (função, .abre() ou .mostra()).
//   'usa' (info), 'marca' ({ponto,de}), 'foco' (bool), 'trava' (bool), 'capitulo' (id|null), 'qualidade' (nível), 'passo' (piso)
//
// AJUSTES (guardados neste navegador)
//   motor.sensibilidade 0.2 a 3, motor.inverteY, motor.fov 55 a 95, motor.balanco (cabeça ao andar)
//   motor.qualidade = 'auto'|'alta'|'media'|'baixa'; motor.nivelQualidade (0 melhor a 5 mais leve); motor.fps
//
// CUTSCENE
//   motor.tomaCamera(quem) / motor.devolveCamera(quem)   enquanto tomada, o motor não mexe em motor.camera
//   motor.mostraCena(cena, camera) / motor.mostraCena(null)   desenha outra cena no lugar da sala
//
// AJUDAS
//   motor.anima(ms, fn(k 0..1 suavizado), aoFim?) -> {para()}; para sozinho quando o capítulo sai, sem chamar aoFim
//   motor.livre(x, z, y=0) -> bool                  cabe uma pessoa em pé ali?
//
// REDE: usa rede.rapido('pos', [...]) umas 12 vezes por segundo e rede.diz('marca', {p}). Interface do motor: #motor-hud, z-index 5;
// telas de outros módulos ficam acima disso. Orçamento de luzes: o motor já usa de 1 a 3 focos (lanternas) sem sombra.
// ═══════════════════════════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { criaAvatar, corSegura } from './avatar.js';
import { Rastro, Emissor } from './rastro.js';
import { Colisor, RAIO, ALTO, BAIXO } from './colisao.js';
import { criaLotes } from './lotes.js';

const OLHO = 1.6, OLHO_BAIXO = 0.98;
const lim = THREE.MathUtils.clamp, V = (x, y, z) => new THREE.Vector3(x, y, z);
const vetor = p => p?.isVector3 ? p.clone() : Array.isArray(p) ? V(...p) : V(p?.x || 0, p?.y || 0, p?.z || 0);
const suave = (v, alvo, k, dt) => v + (alvo - v) * (1 - Math.exp(-k * dt));
const macio = k => k * k * (3 - 2 * k);
const agora = () => performance.now();
const erros = new Set();
function protege(onde, fn, ...a) { // um capítulo com defeito não pode parar o jogo inteiro
  try { return fn(...a); } catch (e) { const c = onde + e?.message; if (!erros.has(c)) { erros.add(c); console.error('[motor] ' + onde, e); } }
}

// ─── estado interno ──────────────────────────────────────────────────────────────────────
const D = { estado: null, rede: null, pecas: null, audio: null, ui: null, caderno: null, filme: null, cena3d: null };
const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 1, 0.04, 120), raio = new THREE.Raycaster();
camera.rotation.order = 'YXZ'; raio.camera = camera;
const meu = new THREE.Group(); meu.name = 'motor'; meu.userData.motor = true; cena.add(meu);
const lotes = criaLotes(cena, meu); let novasEm = 0, novasN = 0; // malhas do mesmo material saem juntas numa chamada; os originais seguem intactos para mira, destaque e clique
const ceu = new THREE.HemisphereLight(0x8fa3c4, 0x2a2018, 0.35); meu.add(ceu);
let canvas, renderer, hud, colisor = new Colisor(), grupo = null, ouvintes = {}, montando = false, doCapitulo = [];
let interativos = [], pecinhas = [], animacoes = [], fila = Promise.resolve();
const jog = { pos: V(0, 0, 0), vel: V(0, 0, 0), vy: 0, rotY: 0, olhar: 0, agachado: false, correndo: false, andando: false, pose: null, olho: OLHO, passo: 0, ciclo: 0, balanco: 0, yCam: 0 };
const travas = new Set(); let soltouEm = -1e9;
const teclas = new Set(); let foco = null, inspec = null, foto = null, alvo = null, uso = null, tomada = null, outra = null, saindo = null;

const AJUSTE = 'escape.motor', ajustes = { sensibilidade: 1, inverteY: false, fov: 72, balanco: true, qualidade: 'auto', retro: 'forte', reduzTremor: false };
try { const s = JSON.parse(localStorage.getItem(AJUSTE) || '{}'); for (const k in ajustes) if (typeof s?.[k] === typeof ajustes[k]) ajustes[k] = s[k]; } catch { /* sem armazenamento */ }
if (!['forte', 'suave', 'desligado'].includes(ajustes.retro)) ajustes.retro = 'forte';
const climaVivo = { nevoa: 0.08, escuro: 0, saturacao: 1, ambiente: 0.5, exposicao: 1.1, forcaCor: 0, cor: new THREE.Color(1, 1, 1), corNevoa: new THREE.Color(0), fundo: new THREE.Color(0), corCeu: new THREE.Color(1, 1, 1), corChao: new THREE.Color(0) }, medoVivo = { luz: 1, lant: 1, tremor: 0, onda: 0, campo: 0 };
const guarda = () => { try { localStorage.setItem(AJUSTE, JSON.stringify(ajustes)); } catch { /* idem */ } };

function emite(nome, ...a) { for (const f of [...(ouvintes[nome] || [])]) protege('evento ' + nome, f, ...a); return !!ouvintes[nome]?.length; }
const comCamera = () => !!foto || !!D.caderno?.naCamera; // a do motor (modoFoto) ou a do caderno
const travado = () => travas.size > 0 || !!foco || !!inspec || !!saindo;
const naCena = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === cena) return true; } return false; };
const visivel = (o, topo) => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === topo) return true; } return true; };
const dono = (o, mapa) => { for (; o; o = o.parent) if (mapa.has(o)) return o; return null; };
const digitando = e => { const t = e.composedPath?.()[0] || e.target, q = n => n && (n.isContentEditable || (n.tagName === 'INPUT' && !/^(range|checkbox|radio|button|submit)$/.test(n.type)) || /^(TEXTAREA|SELECT)$/.test(n.tagName)); return q(t) || q(document.activeElement); };

// ─── interface do próprio motor ──────────────────────────────────────────────────────────
const CSS = `
#motor-hud{position:fixed;inset:0;z-index:5;pointer-events:none;font-family:system-ui,"Segoe UI",sans-serif;color:#f4ecdc;user-select:none;-webkit-user-select:none;touch-action:none}
#motor-hud *{box-sizing:border-box}
#motor-hud .mt-mira{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff;opacity:.55;box-shadow:0 0 4px #000;transition:transform .12s,opacity .12s,background .12s}
#motor-hud .mt-mira.tem{transform:scale(2.3);background:#ffcf7d;opacity:.95}
#motor-hud .mt-rot{position:absolute;left:50%;top:calc(50% + 46px);transform:translateX(-50%);display:flex;gap:10px;align-items:center;padding:8px 16px 8px 10px;border-radius:10px;background:rgba(12,11,14,.78);font-size:20px;line-height:1.25;max-width:min(86vw,560px);text-shadow:0 1px 2px #000}
#motor-hud .mt-rot b{flex:none;min-width:32px;height:32px;padding:0 8px;border-radius:7px;background:#ffcf7d;color:#1b140a;font-size:19px;display:grid;place-items:center;text-shadow:none}
#motor-hud .mt-rot i{position:absolute;left:0;bottom:0;height:4px;border-radius:0 0 10px 10px;background:#ffcf7d;width:0}
#motor-hud .mt-olha{position:absolute;left:50%;bottom:168px;transform:translateX(-50%);padding:9px 18px;border-radius:10px;background:rgba(12,11,14,.72);font-size:18px;text-align:center}
#motor-hud button{pointer-events:auto;touch-action:none;font:600 18px system-ui,"Segoe UI",sans-serif;color:#f4ecdc;background:rgba(24,22,28,.82);border:1px solid rgba(255,225,170,.35);border-radius:12px;min-width:52px;min-height:52px;padding:0 16px;cursor:pointer}
#motor-hud button:hover{background:rgba(58,48,38,.92)}#motor-hud button:focus-visible{outline:3px solid #ffcf7d}
#motor-hud .mt-sai{position:absolute;right:20px;top:20px}
#motor-hud .mt-topo{position:absolute;left:50%;top:22px;transform:translateX(-50%);font-size:22px;padding:8px 18px;border-radius:10px;background:rgba(12,11,14,.72);max-width:calc(100vw - 260px);text-align:center}
#motor-hud .mt-texto{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);font-size:20px;line-height:1.4;padding:12px 20px;border-radius:12px;background:rgba(12,11,14,.84);width:max-content;max-width:min(92vw,720px);max-height:32vh;overflow:auto;pointer-events:auto;white-space:pre-wrap}
#motor-hud .mt-toque{position:absolute;inset:0}
#motor-hud .mt-toque button{position:absolute;width:62px;height:62px;padding:0;font-size:13px;border-radius:50%;background:rgba(24,22,28,.6)}
#motor-hud .mt-toque button.lig{background:rgba(255,207,125,.85);color:#1b140a}
#motor-hud .mt-toque button.mt-usa{width:88px;height:88px;font-size:18px;background:rgba(255,207,125,.88);color:#1b140a}
#motor-hud .mt-toque .mt-menor{width:54px;height:54px}
#motor-hud .mt-alav{position:absolute;width:124px;height:124px;margin:-62px;border-radius:50%;border:2px solid rgba(255,235,200,.4);background:rgba(20,18,24,.28)}
#motor-hud .mt-alav i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:rgba(255,225,170,.6)}
#motor-hud.dedo .mt-sai{right:auto;left:14px;top:14px}#motor-hud.dedo .mt-topo{top:80px;max-width:92vw}@media(min-width:700px){#motor-hud.dedo .mt-topo{top:16px;left:118px;transform:none;max-width:calc(100vw - 460px);font-size:18px}}
#motor-hud .soTopo button:not(.mt-menor){display:none}
#motor-hud [hidden]{display:none!important}`;
const el = (tag, cls, pai, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; pai?.append(e); return e; };
function criaHud() {
  const st = el('style', '', document.head); st.textContent = CSS;
  const r = el('div'); r.id = 'motor-hud'; document.body.append(r);
  hud = { raiz: r, mira: el('div', 'mt-mira', r), rot: el('div', 'mt-rot', r), olha: el('div', 'mt-olha', r), topo: el('div', 'mt-topo', r), texto: el('div', 'mt-texto', r), sai: el('button', 'mt-sai', r, 'Voltar (Esc)'), toque: el('div', 'mt-toque', r) };
  hud.tecla = el('b', '', hud.rot, 'E'); hud.frase = el('span', '', hud.rot); hud.barra = el('i', '', hud.rot);
  hud.sai.type = 'button'; hud.sai.onclick = () => { hud.sai.blur(); volta(); };
  for (const k of ['rot', 'olha', 'topo', 'texto', 'sai', 'toque']) hud[k].hidden = true;
  criaToque();
}
const txt = (n, t) => { if (n.textContent !== t) n.textContent = t; }, mostra = (n, s) => { if (n.hidden === s) n.hidden = !s; };
function atualizaHud() {
  const solto = !travado(), t = solto && !comCamera() ? alvo : null;
  const cam = !!D.caderno?.naCamera; mostra(hud.mira, solto && !outra && !tomada && !cam); hud.mira.classList.toggle('tem', !!t);
  mostra(hud.rot, !!t && !outra && !tomada);
  if (t) { txt(hud.frase, (t.reg.segura ? 'Segure: ' : '') + t.frase); mostra(hud.tecla, !toque.ligado); }
  const pr = uso?.reg.segura ? lim((agora() - uso.ini) / uso.reg.segura, 0, 1) : 0; hud.barra.style.width = pr * 100 + '%';
  mostra(hud.olha, solto && !preso && !toque.ligado && !outra && !tomada && !!motor.capitulo && !mexeuOlhar && !cam);
  txt(hud.olha, arrasta ? 'Arraste com o mouse para olhar em volta' : 'Clique para olhar em volta');
  const f = inspec || foco; const livreUi = travas.size === 0;
  mostra(hud.sai, !!(f || (foto && toque.ligado)) && livreUi); txt(hud.sai, toque.ligado ? 'Voltar' : 'Voltar (Esc)');
  mostra(hud.topo, !!f?.titulo && livreUi); if (f?.titulo) txt(hud.topo, f.titulo);
  mostra(hud.texto, !!inspec?.texto && livreUi); if (inspec?.texto) txt(hud.texto, inspec.texto);
  mostra(hud.toque, toque.ligado && (solto || (!!foco && livreUi)) && !outra && !tomada); hud.raiz.classList.toggle('dedo', toque.ligado); hud.toque.classList.toggle('soTopo', !!foco);
  if (toque.ligado) { mostra(toque.usa, !!t || !!foto); txt(toque.usa, foto ? 'Foto' : 'Usar'); toque.agacha.classList.toggle('lig', jog.agachado); toque.luz.classList.toggle('lig', lanternaLigada); }
}

// ─── toque ───────────────────────────────────────────────────────────────────────────────
const toque = { ligado: false, eixo: { x: 0, y: 0 }, id: null };
function criaToque() {
  const bt = (rot, cls, est, fn, solta) => {
    const b = el('button', cls, hud.toque, rot); b.type = 'button'; Object.assign(b.style, est);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
    if (solta) for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, solta);
    return b;
  };
  toque.usa = bt('Usar', 'mt-usa', { right: '28px', bottom: '104px' }, () => { if (foto) dispara(); else comecaUso(); }, () => paraUso());
  toque.agacha = bt('Agachar', '', { right: '130px', bottom: '28px' }, () => { jog.querAgachar = !jog.querAgachar; });
  toque.luz = bt('Luz', '', { right: '28px', bottom: '28px' }, () => acao('lanterna'));
  bt('Marcar', '', { right: '130px', bottom: '104px' }, () => motor.marca());
  [['Menu', 'menu'], ['Dica', 'dica'], ['Itens', 'inventario'], ['Foto', 'foto'], ['Notas', 'caderno']].forEach(([r, n], i) =>
    bt(r, 'mt-menor', { right: 16 + i * 62 + 'px', top: '14px' }, () => { if (n === 'foto' && foto) saiFoto(); else acao(n); }));
  toque.alav = el('div', 'mt-alav', hud.toque); toque.bola = el('i', '', toque.alav); toque.alav.hidden = true;
}
function alavanca(e) {
  let dx = e.clientX - toque.ox, dy = e.clientY - toque.oy; const d = Math.hypot(dx, dy), m = 56;
  if (d > m) { dx *= m / d; dy *= m / d; }
  toque.bola.style.transform = `translate(${dx}px,${dy}px)`;
  const f = d < 9 ? 0 : 1; toque.eixo.x = dx / m * f; toque.eixo.y = dy / m * f; toque.corre = d > m * 1.35;
}

// ─── entrada: teclado e ponteiro ─────────────────────────────────────────────────────────
let preso = false, nosSoltamos = false, queriaPreso = false, arrasta = false, mexeuOlhar = false, ultimoMenu = 0, cDesde = 0;
const dedos = new Map(); let peca = null, cursor = { x: 0, y: 0, dentro: false }, pairando = null;

function soltaTudo() { teclas.clear(); paraUso(); toque.eixo.x = toque.eixo.y = 0; toque.corre = false; toque.id = null; if (toque.alav) toque.alav.hidden = true; if (cDesde > 1) jog.querAgachar = false; cDesde = 0; dedos.clear(); soltaPeca(true); }
function prende() {
  if (preso || toque.ligado || travado() || !canvas.requestPointerLock || motor.prendePonteiro === false) { if (!canvas.requestPointerLock || motor.prendePonteiro === false) arrasta = true; return; }
  try { const p = canvas.requestPointerLock(); p?.catch?.(e => { motor.erroPonteiro = e?.name + ': ' + e?.message; if (!preso) arrasta = true; }); } catch { arrasta = true; }
}
function liberaPonteiro() { if (preso) { queriaPreso = true; nosSoltamos = true; document.exitPointerLock?.(); } }
function retoma() { if (!travado() && queriaPreso) { queriaPreso = false; prende(); } }
function aoTrocarPreso() {
  const antes = preso; preso = document.pointerLockElement === canvas;
  if (preso) { arrasta = false; mexeuOlhar = true; nosSoltamos = false; if (travado()) liberaPonteiro(); return; }
  if (!antes) return;
  soltaTudo();
  if (nosSoltamos) { nosSoltamos = false; return; }
  mexeuOlhar = false;
  // o navegador soltou: foi o Esc (abre o menu) ou a pessoa trocou de janela (só mostra o convite para clicar)
  setTimeout(() => { if (!document.hasFocus() || document.hidden || travado()) return; if (foto) saiFoto(); else if (D.caderno?.naCamera) D.caderno.saiDaCamera?.(); else acao('menu'); }, 60);
}
function acao(nome) {
  if (nome === 'menu') { if (agora() - ultimoMenu < 350) return; ultimoMenu = agora(); }
  if (nome === 'lanterna') { if (!motor.temLanterna) return; motor.lanterna = !lanternaLigada; protege('audio', () => D.audio?.toca?.('lanterna', { vol: 0.6 })); }
  // fora do evento da tecla: assim a tela que abrir não recebe a mesma tecla e se fecha
  setTimeout(() => {
    const a = emite('acao', nome), b = emite('acao:' + nome); if (a || b || nome === 'lanterna') return;
    const f = { caderno: D.caderno, foto: D.caderno, dica: D.ui, inventario: D.ui, menu: D.ui }[nome]; if (!f) return;
    protege('ação ' + nome, () => {
      if (nome === 'caderno') return f.abre?.(); if (nome === 'foto') return f.foto?.();
      const g = f[nome]; if (typeof g === 'function') g.call(f); else if (g) (g.abre || g.mostra)?.call(g);
    });
  }, 0);
}
function volta() { if (foto) saiFoto(); else if (inspec) inspec.fecha(); else if (foco) foco.sai(); }
const ANDA = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, ShiftLeft: 1, ShiftRight: 1 };
const ATALHO = { Tab: 'caderno', KeyN: 'caderno', KeyG: 'foto', KeyH: 'dica', KeyI: 'inventario', KeyQ: 'inventario', KeyF: 'lanterna' };
function teclaDesce(e) {
  if (e.defaultPrevented || e.isComposing || digitando(e) || !motor.capitulo) return;
  if (e.ctrlKey || e.metaKey || e.altKey) { teclas.clear(); return; }
  if (travas.size || tomada) return;
  const c = e.code, recem = agora() - soltouEm < 140;
  if (c === 'Escape') { if (e.repeat || recem) return; e.preventDefault(); if (foto || inspec || foco) volta(); else acao('menu'); return; }
  if (ANDA[c]) { if (!c.startsWith('Shift')) e.preventDefault(); teclas.add(c); return; }
  if (c === 'Tab' && e.target?.closest?.('#motor-hud') && (foco || inspec)) return;
  if (e.repeat) { if (ATALHO[c] || c === 'KeyE') e.preventDefault(); return; }
  if (ATALHO[c]) { e.preventDefault(); if (recem) return; if (c === 'KeyG' && foto) saiFoto(); else acao(ATALHO[c]); return; }
  if (c === 'KeyE') { if (!recem) { if (foto) dispara(); else comecaUso(); } return; }
  if (c === 'KeyC') { cDesde = agora(); jog.querAgachar = !jog.querAgachar; return; }
  if (c === 'KeyV' && !travado()) motor.marca();
}
function teclaSobe(e) {
  teclas.delete(e.code);
  if (e.code === 'KeyE') paraUso();
  if (e.code === 'KeyC' && cDesde) { if (agora() - cDesde > 380) jog.querAgachar = false; cDesde = 0; } // segurou: levanta ao soltar
}
function gira(dx, dy, k = 1) {
  if (Math.abs(dx) > 500 || Math.abs(dy) > 500) return; // salto falso que alguns navegadores mandam
  const s = 0.0021 * ajustes.sensibilidade * k * (camera.fov / 72);
  jog.rotY = (jog.rotY - dx * s) % (Math.PI * 2); jog.olhar = lim(jog.olhar - dy * s * (ajustes.inverteY ? -1 : 1), -1.5, 1.5);
}
const ndc = (x, y) => { const r = canvas.getBoundingClientRect(); return new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); };
function desce(e) {
  const dedo = e.pointerType !== 'mouse';
  if (dedo && !toque.ligado) toque.ligado = true; else if (!dedo && toque.ligado) toque.ligado = false;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur?.();
  if (travas.size || tomada || outra || !motor.capitulo) return;
  if (e.button === 1) { e.preventDefault(); if (!travado()) motor.marca(preso ? undefined : miraEm(e.clientX, e.clientY)); return; }
  if (e.button !== 0) return;
  e.preventDefault(); cursor = { x: e.clientX, y: e.clientY, dentro: true };
  if (foto && (preso || travado())) { dispara(); return; }
  if (D.caderno?.naCamera && (preso || foco)) return; // quem dispara é o caderno
  if (preso) { comecaUso(); return; }
  try { canvas.setPointerCapture(e.pointerId); } catch { /* ponteiro sintético */ }
  const d = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: agora(), dedo, andou: 0, papel: 'olhar' };
  dedos.set(e.pointerId, d);
  if (inspec) { d.papel = 'gira'; d.reg = pega(e.clientX, e.clientY, dedo); return; }
  if (foco) { d.papel = 'peca'; const reg = pega(e.clientX, e.clientY, dedo); if (reg && !peca) comecaPeca(reg, d); return; }
  if (saindo) return;
  if (dedo && toque.id === null && e.clientX < innerWidth * 0.42) {
    d.papel = 'anda'; toque.id = e.pointerId; toque.ox = lim(e.clientX, 74, innerWidth); toque.oy = lim(e.clientY, 74, innerHeight - 74);
    toque.alav.style.left = toque.ox + 'px'; toque.alav.style.top = toque.oy + 'px'; toque.alav.hidden = false; alavanca(e);
  }
}
function move(e) {
  cursor = { x: e.clientX, y: e.clientY, dentro: e.pointerType === 'mouse' };
  const d = dedos.get(e.pointerId); if (!d) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.andou = Math.max(d.andou, Math.hypot(d.x - d.x0, d.y - d.y0));
  if (d.papel === 'anda') alavanca(e);
  else if (d.papel === 'peca') movePeca(d);
  else if (d.papel === 'gira' && inspec) {
    const g = [...dedos.values()].filter(q => q.papel === 'gira');
    if (g.length >= 2) { const o = g.find(q => q !== d), antes = Math.hypot(d.x - dx - o.x, d.y - dy - o.y), dep = Math.hypot(d.x - o.x, d.y - o.y); if (antes > 5) inspec.zoom(antes / dep); }
    else if (d.andou > 4) inspec.gira(dx, dy);
  } else if (d.papel === 'olhar' && !travado()) { if (d.andou > 6) mexeuOlhar = true; gira(dx, dy, d.dedo ? 2.3 : 1.7); }
}
function sobe(e) {
  const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId);
  const tapa = e.type === 'pointerup' && d.andou < (d.dedo ? 12 : 6) && agora() - d.t < 450;
  if (d.papel === 'anda') { toque.id = null; toque.eixo.x = toque.eixo.y = 0; toque.corre = false; toque.alav.hidden = true; if (tapa) toqueMundo(d); return; }
  if (d.papel === 'peca') { if (peca?.d === d) soltaPeca(e.type !== 'pointerup'); return; }
  if (d.papel === 'gira') { if (tapa && d.reg && inspec) { const o = pega(d.x, d.y, d.dedo); if (o?.reg === d.reg.reg) clica(o); } return; }
  if (tapa && !travado()) {
    if (d.dedo) { toqueMundo(d); return; }
    if (arrasta) { if (foto) { dispara(); return; } if (toqueMundo(d)) return; }
    prende();
  }
}
function toqueMundo(d) { // tocar ou clicar direto no objeto, sem precisar centralizar
  const t = procura(ndc(d.x, d.y), d.dedo ? 1.5 : 1); if (!t || comCamera()) return false;
  if (!t.reg.segura) usa(t); return true;
}
function miraEm(x, y) { raio.setFromCamera(ndc(x, y), camera); return primeiro(30)?.point; }

// ─── raios e mira ────────────────────────────────────────────────────────────────────────
const vidro = m => (Array.isArray(m) ? m[0] : m)?.transparent && (Array.isArray(m) ? m[0] : m).opacity < 0.6;
function primeiro(longe, pula) {
  raio.near = 0.02; raio.far = longe;
  for (const h of raio.intersectObjects(cena.children.filter(o => !o.userData.motor), true)) if (h.object.isMesh && naCena(h.object) && !h.object.userData.semRaio && !vidro(h.object.material) && !pula?.(h.object)) return h;
  return null;
}
const cx = new THREE.Box3(), perto = V(), meio = V(), tmp = V(), tmp2 = V();
const desce1 = (o, topo) => { for (; o; o = o.parent) if (o === topo) return true; return false; };
function mede(o, alvoCx) { // caixa no mundo, sem contar peças invisíveis
  alvoCx.makeEmpty();
  o.traverseVisible(m => { if ((m.isMesh || m.isSprite) && m.geometry) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); if (!m.geometry.boundingBox.isEmpty()) alvoCx.union(cxt.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); } });
  return alvoCx;
}
const cxt = new THREE.Box3();
function fraseDe(r) {
  if (r.quando && !protege('quando', r.quando)) return null;
  if (r.item && !r.usa) { const i = D.estado?.get?.('item.' + r.item); if (i && (i.dono || i.usado)) return null; }
  const f = typeof r.texto === 'function' ? protege('texto', r.texto) : r.texto; return typeof f === 'string' && f ? f : null;
}
// Mira generosa: vale o objeto mais perto do centro da vista, com folga em graus, e o pequeno ganha do grande que está atrás dele.
function procura(ponto, folga = 1) {
  raio.setFromCamera(ponto, camera); const o = raio.ray.origin.clone(), dir = raio.ray.direction.clone(), cands = [];
  for (const r of interativos) {
    r.obj.getWorldPosition(tmp); if (tmp.distanceTo(o) > r.dist + 6 || !naCena(r.obj)) continue;
    if (mede(r.obj, cx).isEmpty()) continue;
    let t = Math.max(0.05, cx.getCenter(meio).sub(o).dot(dir));
    for (let i = 0; i < 4; i++) { tmp.copy(dir).multiplyScalar(t).add(o); cx.clampPoint(tmp, perto); t = Math.max(0.05, tmp2.copy(perto).sub(o).dot(dir)); }
    const d = tmp2.copy(perto).sub(o).length(); if (cx.distanceToPoint(o) > r.dist) continue;
    const ang = d < 0.05 ? 0 : tmp2.normalize().angleTo(dir), tam = cx.getSize(tmp).length();
    if (ang > (0.085 + 0.035 * Math.max(0, 1 - tam)) * folga) continue;
    const f = fraseDe(r); if (!f) continue;
    cands.push({ reg: r, frase: f, ponto: perto.clone(), centro: cx.getCenter(V()), dist: d, nota: ang * 5 + Math.min(tam, 3) * 0.16 + d * 0.05 - (alvo?.reg === r ? 0.03 : 0) });
  }
  cands.sort((a, b) => a.nota - b.nota);
  for (const c of cands.slice(0, 5)) for (const p of [c.ponto, c.centro]) { // tem algo na frente?
    raio.set(o, tmp.copy(p).sub(o).normalize()); const d = p.distanceTo(o), h = primeiro(d);
    if (!h || h.distance >= d - 0.07 || desce1(h.object, c.reg.obj)) return c;
  }
  return null;
}
let proxMira = 0, pertoLuz = 4;
function atualizaMira() {
  if (travado() || comCamera() || outra || tomada) { alvo = null; realca(null); return; }
  if (agora() > proxMira) { proxMira = agora() + 70; alvo = procura(new THREE.Vector2(0, 0), toque.ligado ? 1.4 : 1); if (lanternaLigada) { raio.setFromCamera(new THREE.Vector2(0, 0), camera); pertoLuz = primeiro(4)?.distance ?? 4; } }
  if (alvo && !naCena(alvo.reg.obj)) alvo = null;
  if (uso && uso.reg !== alvo?.reg) paraUso();
  if (uso?.reg.segura && agora() - uso.ini >= uso.reg.segura) { const u = uso; uso = null; usa(u); }
  realca(alvo?.reg.obj || null);
}
let ultimoUso = 0;
function comecaUso() { if (!alvo || travado() || uso || agora() - ultimoUso < 200) return; if (alvo.reg.segura) uso = { ...alvo, ini: agora() }; else usa(alvo); }
function paraUso() { uso = null; }
function usa(t) {
  if (agora() - ultimoUso < 200) return; const r = t.reg; if (!fraseDe(r)) return; ultimoUso = agora(); proxMira = 0;
  const info = { objeto: r.obj, ponto: t.ponto, dist: t.dist, item: r.item };
  if (r.usa) protege('usa', r.usa, info); else if (r.item) protege('item', () => D.estado.acao('item.pegar', { id: r.item }));
  emite('usa', info);
}

// ─── destaque: brilho leve e contorno por cima do objeto ─────────────────────────────────
const brilho = new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
const linha = new THREE.LineBasicMaterial({ color: 0xffcf7d, transparent: true, opacity: 0.8, depthWrite: false, fog: false });
let bordas = new Map(), realce = { obj: null, copias: [] };
function realca(obj, topo = meu) {
  if (realce.obj !== obj) {
    for (const [c] of realce.copias) c.removeFromParent(); realce = { obj, copias: [] };
    const donos = obj && new Set((interativos.some(r => r.obj === obj) ? interativos : pecinhas).map(r => r.obj));
    obj?.traverse(m => {
      if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || realce.copias.length > 60 || !visivel(m, obj) || (dono(m, donos) ?? obj) !== obj || vidro(m.material) || [].concat(m.material).every(q => q?.colorWrite === false)) return; // alvo sem cor (só para mirar) não brilha
      const c = new THREE.Mesh(m.geometry, brilho); realce.copias.push([c, m]);
      const n = (m.geometry.index || m.geometry.attributes.position)?.count || 0;
      if (n && n < 9000) { let b = bordas.get(m.geometry); if (!b) bordas.set(m.geometry, b = new THREE.EdgesGeometry(m.geometry, 32)); realce.copias.push([new THREE.LineSegments(b, linha), m]); }
    });
    for (const [c] of realce.copias) { c.matrixAutoUpdate = false; c.raycast = () => {}; c.renderOrder = 4; c.userData.semFoto = true; topo.add(c); }
  }
  if (!obj) return;
  const p = 0.5 + 0.5 * Math.sin(motor.tempo * 4); brilho.opacity = 0.05 + p * 0.05; linha.opacity = 0.45 + p * 0.35;
  for (const [c, m] of realce.copias) { c.visible = visivel(m, null); m.updateWorldMatrix(true, false); c.matrix.copy(m.matrixWorld); c.matrixWorldNeedsUpdate = true; }
}

// ─── peças de painel: clique e arraste ───────────────────────────────────────────────────
function pega(x, y, dedo) {
  const p = ndc(x, y), cam = inspec ? inspec.camera : camera, mapa = new Map();
  for (const r of pecinhas) { const o = inspec ? inspec.par.get(r.obj) : r.obj; if (o && !mapa.has(o) && (inspec || naCena(o))) mapa.set(o, r); }
  // o mesmo objeto pode ter clicável e arrastável: junta os dois
  const junto = o => { const orig = mapa.get(o).obj, rs = pecinhas.filter(r => r.obj === orig && (!r.quando || protege('quando', r.quando))); return rs.length ? { reg: orig, obj: o, clique: rs.find(r => r.fn), arrasto: !inspec && rs.find(r => r.aoMover || r.aoSoltar || r.aoPegar) } : null; };
  raio.setFromCamera(p, cam); raio.near = 0.01; raio.far = 30; const raiz = inspec ? [inspec.objeto] : null;
  const bate = () => { if (!raiz) return primeiro(30); return raio.intersectObjects(raiz, true).find(h => h.object.isMesh && visivel(h.object, null)); };
  const h = bate();
  if (h) { const o = dono(h.object, mapa), j = o && junto(o); if (j) return { ...j, ponto: h.point.clone() }; }
  const r = canvas.getBoundingClientRect(), folga = dedo ? 26 : 12; let melhor = null, nota = Infinity;
  for (const o of mapa.keys()) {
    if (mede(o, cx).isEmpty()) continue; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, atras = false;
    for (let i = 0; i < 8; i++) { tmp.set(i & 1 ? cx.max.x : cx.min.x, i & 2 ? cx.max.y : cx.min.y, i & 4 ? cx.max.z : cx.min.z).project(cam); if (tmp.z > 1) atras = true; const a = r.left + (tmp.x + 1) / 2 * r.width, b = r.top + (1 - tmp.y) / 2 * r.height; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    if (atras) continue;
    const fx = Math.max(x0 - x, 0, x - x1), fy = Math.max(y0 - y, 0, y - y1), f = Math.hypot(fx, fy); if (f > folga) continue;
    const n = f * 4 + Math.hypot((x0 + x1) / 2 - x, (y0 + y1) / 2 - y); if (n >= nota) continue;
    const c = cx.getCenter(V()), ori = cam.getWorldPosition(V()); raio.set(ori, c.clone().sub(ori).normalize()); raio.far = c.distanceTo(ori) + 0.01;
    const q = bate(); if (q && !desce1(q.object, o) && q.distance < c.distanceTo(ori) - cx.getSize(tmp).length() / 2 - 0.02) continue;
    const j = junto(o); if (j) { nota = n; melhor = { ...j, ponto: c }; }
  }
  return melhor;
}
function clica(a) { if (a.clique) protege('clicável', a.clique.fn, { objeto: a.obj, ponto: a.ponto, dist: 0, inspecionando: !!inspec }); }
function comecaPeca(a, d) {
  const o = a.obj, pl = a.arrasto?.plano; let n = V();
  if (typeof pl === 'string') { n[pl] = 1; n.transformDirection(o.parent.matrixWorld); } else if (pl) n = vetor(pl).normalize(); else camera.getWorldDirection(n);
  peca = { ...a, d, plano: new THREE.Plane().setFromNormalAndCoplanarPoint(n, a.ponto), ini: o.parent.worldToLocal(a.ponto.clone()), giro: 0 };
  const c = mede(o, cx).getCenter(V()).project(camera), r = canvas.getBoundingClientRect(); peca.cx = r.left + (c.x + 1) / 2 * r.width; peca.cy = r.top + (1 - c.y) / 2 * r.height;
  peca.ang = Math.atan2(d.y - peca.cy, d.x - peca.cx); peca.ult = a.ponto.clone();
  canvas.style.cursor = a.arrasto ? 'grabbing' : 'pointer';
  if (a.arrasto?.aoPegar) protege('aoPegar', a.arrasto.aoPegar, infoPeca());
}
function infoPeca(extra) {
  const { d } = peca, local = peca.obj.parent ? peca.obj.parent.worldToLocal(peca.ult.clone()) : peca.ini.clone();
  return { objeto: peca.obj, ponto: peca.ult.clone(), local, delta: local.clone().sub(peca.ini), dx: d.x - d.x0, dy: d.y - d.y0, giro: peca.giro, clique: false, cancelado: false, ...extra };
}
function movePeca(d) {
  if (peca?.d !== d) return;
  raio.setFromCamera(ndc(d.x, d.y), camera); const p = raio.ray.intersectPlane(peca.plano, tmp); if (p && p.distanceTo(camera.position) < 20) peca.ult.copy(p);
  if (Math.hypot(d.x - peca.cx, d.y - peca.cy) > 6) { const a = Math.atan2(d.y - peca.cy, d.x - peca.cx); peca.giro += Math.atan2(Math.sin(a - peca.ang), Math.cos(a - peca.ang)); peca.ang = a; }
  if (d.andou > (d.dedo ? 8 : 3) && peca.arrasto?.aoMover) protege('aoMover', peca.arrasto.aoMover, infoPeca());
}
function soltaPeca(cancelado = false) {
  if (!peca) return; const p = peca, clique = !cancelado && p.d.andou < (p.d.dedo ? 12 : 6);
  if (p.arrasto?.aoSoltar) protege('aoSoltar', p.arrasto.aoSoltar, infoPeca({ clique, cancelado }));
  peca = null; canvas.style.cursor = ''; if (clique) clica(p);
}
// ─── peça que várias pessoas veem mexer ──────────────────────────────────────────────────
const pecasVivas = new Map(); let pecaEm = 0;
function mandaPeca(p, fim) { // enquanto arrasta, no máximo 15 (ou 5) por segundo; ao soltar, sempre
  if (!fim && agora() - pecaEm < (ligacao() === 'direta' ? 66 : 200)) return; pecaEm = agora();
  protege('rede', () => D.rede?.rapido?.('peca', [p.id, idCap(), ++p.seq, fim ? 1 : 0, ...p.v.map(n => Math.round(n * 1000) / 1000)]));
}
function pecaViva(id, { inicial = 0, mostra, volta = 0, folga = 900, rapidez = 12 } = {}) {
  id = String(id).slice(0, 40); const so = !Array.isArray(inicial), lista = q => (so ? [q] : [...q]).map(Number), sai = q => so ? q[0] : [...q];
  const p = { id, v: lista(inicial), quer: null, certo: lista(inicial), mao: false, minha: -1e9, dele: -1e9, de: null, seqs: new Map(), seq: Math.round(Date.now() / 100) % 1e9 };
  const perto = (de, para) => volta ? de + (((para - de) % volta) + volta * 1.5) % volta - volta / 2 : para, pinta = q => protege('peça', mostra, sai(p.v), q);
  p.quadro = dt => {
    if (p.mao || (agora() - p.minha < folga && !(p.quer && p.dele > p.minha + 250))) return;                                   // na minha mão, ou acabei de soltar: a rede não manda
    if (p.quer && agora() - p.dele > 1500) p.quer = null;                              // quem mexia sumiu: vale o que está confirmado
    const alvo = p.quer || p.certo; let mexe = false; const k = 1 - Math.exp(-rapidez * dt);
    for (let i = 0; i < p.v.length; i++) { const a = perto(p.v[i], alvo[i]), d = a - p.v[i]; if (Math.abs(d) < 1e-6) continue; mexe = true; p.v[i] = Math.abs(d) < 1e-3 ? a : p.v[i] + d * k; } if (mexe) pinta(false);
  };
  p.chega = (de, seq, fim, v) => { if (p.mao || v.length !== p.v.length || seq <= (p.seqs.get(de) || 0)) return; p.seqs.set(de, seq); if (p.de !== de && p.quer && agora() - p.dele < 400) return; p.de = fim ? null : de; p.quer = v; p.dele = agora(); };
  pecasVivas.set(id, p); const tira = () => { if (pecasVivas.get(id) === p) pecasVivas.delete(id); }; if (montando) doCapitulo.push(tira);
  return { get valor() { return sai(p.v); }, get naMao() { return p.mao; }, tira,
    pega() { p.mao = true; p.quer = null; }, move(q) { p.mao = true; p.v = lista(q); pinta(true); mandaPeca(p, false); },
    solta(q = sai(p.v)) { p.mao = false; p.quer = p.de = null; p.minha = agora(); p.v = lista(q); p.certo = [...p.v]; pinta(true); mandaPeca(p, true); },
    larga() { p.mao = false; p.minha = -1e9; },
    recebe(q, ja = false) { p.certo = lista(q); if (!p.mao && p.quer && !p.de) p.quer = null; if (ja) { p.v = [...p.certo]; p.quer = null; pinta(false); } } };
}
function chegaPeca(d, de) {
  if (de === meuId() || !Array.isArray(d) || d.length < 5 || d.length > 12 || typeof d[0] !== 'string' || d[1] !== idCap() || !d.slice(2).every(n => Number.isFinite(n) && Math.abs(n) < 1e10)) return;
  pecasVivas.get(d[0])?.chega(de, d[2], !!d[3], d.slice(4));
}
function andaPecas(dt) { for (const p of pecasVivas.values()) p.quadro(dt); }
let proxPaira = 0;
function atualizaPaira() {
  if (!(foco || inspec) || travas.size || comCamera()) { if (pairando) { pairando = null; canvas.style.cursor = ''; } if (inspec || foco) realca(null); return; }
  if (peca) return realca(peca.obj, meu);
  if (agora() > proxPaira) { proxPaira = agora() + 60; pairando = cursor.dentro && !foco?.indo && !dedos.size ? pega(cursor.x, cursor.y, false) : null; canvas.style.cursor = pairando ? (pairando.arrasto ? 'grab' : 'pointer') : inspec ? 'move' : ''; }
  realca(pairando?.obj || null, inspec ? inspec.cena : meu);
}

// ─── foco no painel e objeto na mão ──────────────────────────────────────────────────────
function mudaTrava() { const t = travado(); if (t) { soltaTudo(); jog.vel.set(0, 0, 0); jog.andando = false; liberaPonteiro(); } else { soltouEm = agora(); retoma(); } emite('trava', t); }
const quatPara = (p, a) => { const m = new THREE.Matrix4().lookAt(p, a, Math.abs(a.x - p.x) + Math.abs(a.z - p.z) < 1e-3 ? V(-Math.sin(jog.rotY), 0, -Math.cos(jog.rotY)) : V(0, 1, 0)); return new THREE.Quaternion().setFromRotationMatrix(m); };
function abreFoco(o = {}) {
  if (inspec) inspec.fecha(); if (foto) saiFoto(); if (foco) foco.sai(true);
  let pos = o.pos && vetor(o.pos), al = o.alvo && vetor(o.alvo);
  if (o.objeto) {
    o.objeto.updateWorldMatrix(true, true); const c = mede(o.objeto, cx).getCenter(V()), t = cx.getSize(V()).length();
    al ??= c; pos ??= c.clone().add(V(0, 0, 1).transformDirection(o.objeto.matrixWorld).multiplyScalar(o.dist || Math.max(0.35, t * 0.95)));
  }
  if (!pos || !al) throw new Error('foco precisa de pos e alvo, ou de objeto');
  saindo = null;
  const eu = foco = {
    titulo: o.titulo, objeto: o.objeto, enquanto: o.enquanto, indo: true, k: 0, fov: o.fov || 50, p0: camera.position.clone(), q0: camera.quaternion.clone(), f0: camera.fov, p1: pos, alvo: al, luz: o.luz, q1: quatPara(pos, al),
    sai(troca) { if (foco !== eu) return; soltaPeca(true); foco = null; realca(null); if (troca !== true) saindo = { k: 0, p0: camera.position.clone(), q0: camera.quaternion.clone(), f0: camera.fov }; canvas.style.cursor = ''; if (o.aoSair) protege('aoSair', o.aoSair); if (troca !== true && !foco) emite('foco', false); },
  };
  mudaTrava(); emite('foco', true); return { sai: () => eu.sai() };
}
function abreInspecao(o = {}) {
  if (inspec) inspec.fecha(); if (foto) saiFoto(); soltaPeca(true); realca(null);
  const c2 = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, camera.aspect, 0.01, 50), eixo = new THREE.Group(), lixo = [], par = new Map(); let obj = o.objeto;
  if (!obj && o.desenha) {
    const pr = o.proporcao || 0.75, l = pr < 1 ? Math.round(1400 * pr) : 1400, a = Math.round(l / pr), cv = document.createElement('canvas'); cv.width = l; cv.height = a;
    const r = protege('desenha', o.desenha, cv.getContext('2d'), l, a);
    if (r?.isObject3D) obj = r; else {
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const g = new THREE.BoxGeometry(pr, 1, 0.004), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), lado = new THREE.MeshStandardMaterial({ color: 0xd8cbb0, roughness: 0.9 });
      obj = new THREE.Mesh(g, [lado, lado, lado, lado, m, lado]); lixo.push(t, g, m, lado);
    }
  }
  if (!obj) throw new Error('inspeciona precisa de objeto ou desenha');
  const copia = obj.clone(true); (function casa(a, b) { par.set(a, b); a.children.forEach((f, i) => b.children[i] && casa(f, b.children[i])); })(obj, copia);
  copia.visible = true; copia.position.set(0, 0, 0); copia.rotation.set(0, 0, 0); obj.updateWorldMatrix(true, false); obj.getWorldScale(copia.scale);
  copia.traverse(m => { if (m.isLight) m.visible = false; }); copia.updateMatrixWorld(true);
  const b = mede(copia, new THREE.Box3()), raioObj = Math.max(b.getSize(V()).length() / 2, 0.01), centro = b.getCenter(V()); copia.position.sub(centro);
  eixo.add(copia); eixo.scale.setScalar(1 / raioObj); eixo.rotation.set(0.12, (o.rotY || 0) - 0.25, 0); c2.add(eixo);
  if (!o.objeto && o.desenha) eixo.rotation.set(0, 0, 0);
  const luz = new THREE.DirectionalLight(0xffe2b8, 2.6); luz.position.set(1.5, 2, 3); const contra = new THREE.DirectionalLight(0x86a0d0, 1.1); contra.position.set(-3, 1, -1.5);
  const pano = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0x020203, transparent: true, opacity: 0.94, depthWrite: false, fog: false, toneMapped: false })); pano.position.z = -20; pano.renderOrder = -10; lixo.push(pano.geometry, pano.material);
  pano.raycast = () => {}; cam.add(pano); c2.add(luz, contra, new THREE.HemisphereLight(0xcfd6e6, 0x5a4a3a, 1.1), cam);
  let dist = 3.3, quer = 3.3; const q = new THREE.Quaternion(), giro = V();
  const eu = inspec = {
    cena: c2, camera: cam, objeto: eixo, par, titulo: o.titulo, texto: o.texto,
    zoom(f) { quer = lim(quer * f, 1.25, 5); },
    gira(dx, dy) { const s = 0.008 * dist / 3.3; giro.set(dy * s, dx * s, 0); eixo.quaternion.premultiply(q.setFromEuler(new THREE.Euler(giro.x, giro.y, 0))); },
    quadro(dt) { dist = suave(dist, quer, 12, dt); cam.aspect = camera.aspect; cam.position.z = dist * Math.max(1, 0.95 / cam.aspect); cam.updateProjectionMatrix(); if (!dedos.size && giro.lengthSq() > 1e-7) { giro.multiplyScalar(Math.exp(-5 * dt)); eixo.quaternion.premultiply(q.setFromEuler(new THREE.Euler(giro.x, giro.y, 0))); } },
    fecha() { if (inspec !== eu) return; realca(null); inspec = null; canvas.style.cursor = ''; for (const x of lixo) x.dispose(); if (o.aoFechar) protege('aoFechar', o.aoFechar); if (!inspec) mudaTrava(); },
  };
  mudaTrava(); return { fecha: () => eu.fecha() };
}

// ─── fotos ───────────────────────────────────────────────────────────────────────────────
function saiFoto() { if (!foto) return; const f = foto; foto = null; if (f.aoSair) protege('aoSair foto', f.aoSair); }
let ultimaFoto = 0;
function dispara() { if (!foto || agora() - ultimaFoto < 500) return; ultimaFoto = agora(); if (foto.aoDisparar) protege('aoDisparar', foto.aoDisparar); }
async function fotografa({ largura = 640, altura = 480, qualidade = 0.8, exposicao = 1.15 } = {}) {
  largura = lim(Math.round(largura), 16, 2048); altura = lim(Math.round(altura), 16, 2048);
  if (!renderer || renderer.getContext().isContextLost()) throw new Error('A câmera não está pronta');
  const some = []; cena.traverse(o => { if (o.visible && (o.userData.semFoto)) { some.push(o); o.visible = false; } });
  const pr = renderer.getPixelRatio(), ex = renderer.toneMappingExposure, lx = lar, ax = alt, W = canvas.width, H = canvas.height, cv = document.createElement('canvas'); cv.width = largura; cv.height = altura;
  try {
    const corte = Math.min(W / largura, H / altura); renderer.setPixelRatio(1); renderer.setSize(Math.max(largura, Math.round(W / corte)), Math.max(altura, Math.round(H / corte)), false); // um ponto da foto = um ponto da cena
    renderer.toneMappingExposure = ex * exposicao; desenha(true);
    const w = canvas.width, h = canvas.height, k = Math.min(w / largura, h / altura), lw = largura * k, lh = altura * k, g = cv.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(canvas, (w - lw) / 2, (h - lh) / 2, lw, lh, 0, 0, largura, altura);
  } finally { for (const o of some) o.visible = true; renderer.toneMappingExposure = ex; renderer.setPixelRatio(pr); renderer.setSize(lx, ax, false); desenha(); }
  return cv.toDataURL('image/jpeg', lim(qualidade, 0.1, 1));
}

// ─── lanternas ───────────────────────────────────────────────────────────────────────────
let lanternaLigada = false; const luzes = [];
function criaLuz() { const l = new THREE.SpotLight(0xffe9c2, 0, 15, 0.5, 0.65, 1.35); l.castShadow = false; meu.add(l, l.target); luzes.push(l); return l; }
criaLuz(); criaLuz(); criaLuz();
function atualizaLuzes(dt) {
  const l = luzes[0]; tmp.set(0.16, -0.17, 0.05).applyQuaternion(camera.quaternion).add(camera.position); l.position.lerp(tmp, 1);
  camera.getWorldDirection(tmp2); l.target.position.lerp(foco ? foco.alvo : tmp.add(tmp2.multiplyScalar(4)), 1 - Math.exp(-22 * dt));
  let forca = lanternaLigada && motor.temLanterna ? 12 * lim(Math.pow(pertoLuz / 2.6, 1.3), 0.22, 1) : 0; // parede colada não vira um clarão branco
  if (foco && foco.luz !== false) forca = (forca ? 5 : 2.2) * Math.pow(lim(foco.p1.distanceTo(foco.alvo), 0.3, 2), 1.35); // de perto a lanterna estouraria; sem lanterna, uma luz fraca para o painel ficar legível
  l.intensity = suave(l.intensity, tomada || outra ? 0 : forca, foco || forca ? 9 : 25, dt); if (l.intensity < 0.02) l.intensity = 0;
  const com = [...amigos.values()].filter(a => a.vis && a.e.lanterna).sort((a, b) => a.av.grupo.position.distanceToSquared(camera.position) - b.av.grupo.position.distanceToSquared(camera.position));
  for (let i = 1; i < 3; i++) {
    const s = luzes[i], a = com[i - 1]; if (!s.visible || !a) { s.intensity = 0; continue; }
    a.av.maoLuz(s.position); const c = Math.cos(a.e.olhar); s.target.position.set(s.position.x - Math.sin(a.e.rotY) * c * 4, s.position.y + Math.sin(a.e.olhar) * 4, s.position.z - Math.cos(a.e.rotY) * c * 4); s.intensity = 9;
  }
}

// ─── amigos ──────────────────────────────────────────────────────────────────────────────
const amigos = new Map(), POSES = [null, 'camera', 'caderno', 'mexendo']; const emissor = new Emissor(); let via = 'direta', viaEm = -1e9, enviouEm = 0;
const idCap = () => String(motor.capitulo?.id ?? '').slice(0, 24), meuId = () => D.rede?.eu;
const poseAtual = () => comCamera() ? 'camera' : jog.pose || ([...travas].some(t => /caderno|nota/i.test(String(t))) ? 'caderno' : foco || inspec ? 'mexendo' : null);
function ligacao() { // por onde a minha posição vai; o servidor aguenta bem menos
  if (agora() - viaEm < 700) return via; viaEm = agora();
  protege('qualidade', () => {
    const q = typeof D.rede.qualidade === 'function' ? D.rede.qualidade() : D.rede.qualidade, r = Array.isArray(q) ? q.map(x => x?.rota).filter(x => x && x !== 'sem') : null;
    if (r) via = r.includes('direta') || !r.length ? 'direta' : r.includes('colega') ? 'mista' : 'servidor';
    else { const c = D.rede.conexao?.(); via = !c || !c.total || c.diretos > 0 ? 'direta' : 'servidor'; }
  }); return via;
}
function envia(t = agora()) { // a cada quadro, logo depois de andar; com a aba escondida, por relógio
  if (!D.rede?.rapido || !motor.capitulo) return; enviouEm = agora();
  const p = jog.pos, f = (jog.agachado ? 1 : 0) | (jog.correndo ? 2 : 0) | (lanternaLigada && motor.temLanterna ? 4 : 0) | POSES.indexOf(poseAtual()) * 8 | (document.hidden ? 32 : 0) | (travado() || tomada || outra ? 64 : 0);
  const d = emissor.passo(t, { x: p.x, y: p.y, z: p.z, vx: document.hidden ? 0 : jog.vel.x, vz: document.hidden ? 0 : jog.vel.z, rotY: jog.rotY, olhar: jog.olhar, f, cap: idCap() }, ligacao());
  if (d) protege('rede', () => D.rede.rapido('pos', d));
}
function chegaPos(d, de) { if (de === meuId()) return; if (!amigos.has(de)) sincroniza(); amigos.get(de)?.r.recebe(d, agora()); }
const mundo = { anda: (p, dx, dz, ag) => colisor.andaOutro(p, dx, dz, ag ? BAIXO : ALTO), reto: (a, b, ag) => colisor.reto(a, b, ag ? BAIXO : ALTO) };
function sincroniza() {
  const lista = protege('jogadores', () => D.rede?.jogadores?.()) || [], tem = new Set();
  for (const j of lista) {
    if (!j || j.id === meuId() || tem.size >= 8) continue; tem.add(j.id);
    let a = amigos.get(j.id); if (!a) { a = { av: criaAvatar(j, { rotulos }), r: new Rastro(), vis: false, vel: 0, e: { x: 0, y: 0, z: 0, rotY: 0, olhar: 0 } }; a.av.grupo.visible = false; meu.add(a.av.grupo); amigos.set(j.id, a); }
    a.av.muda(j); a.vivo = j.vivo !== false;
  }
  for (const [id, a] of amigos) if (!tem.has(id)) { a.av.dispoe(); amigos.delete(id); }
}
function atualizaAmigos(dt, real) {
  for (const a of amigos.values()) {
    const u = a.r.ult; let c = null; if (u && a.vivo && u.cap === idCap() && motor.capitulo) c = a.r.passo(real, ultimo || agora(), mundo);
    a.vis = !!c && c.cap === idCap(); a.av.grupo.visible = a.vis && c.presenca > 0.02; if (!a.vis) { a.av.letreiro.visible = false; continue; }
    const e = a.e; e.x = c.x; e.y = c.y; e.z = c.z; e.rotY = c.rotY; e.olhar = c.olhar; a.vel = e.vel = c.vel; e.agachado = !!(c.f & 1); e.lanterna = !!(c.f & 4) && c.presenca > 0.6; e.pose = POSES[c.f >> 3 & 3]; a.av.presenca(c.presenca); a.av.atualiza(dt, e, camera);
    a.passo = (a.passo || 0) + a.vel * dt; if (a.passo > (a.vel > 3.4 ? 1.15 : 0.8)) { a.passo = 0; if (a.vel > 0.6) protege('audio', () => D.audio?.passo?.(motor.sala?.piso || 'madeira', { pos: { x: e.x, y: e.y, z: e.z }, vol: 0.6, correndo: a.vel > 3.4, agachado: e.agachado })); }
    if (foco) { // amigo no meio do caminho não tapa o painel nem faz sombra nele
      const c = foco.p1, l = foco.alvo, vx = l.x - c.x, vz = l.z - c.z, q2 = lim(((e.x - c.x) * vx + (e.z - c.z) * vz) / (vx * vx + vz * vz || 1), 0, 1);
      if (Math.hypot(e.x - c.x - vx * q2, e.z - c.z - vz * q2) < 0.55) a.av.grupo.visible = false;
    }
    if (agora() > (a.verNome || 0)) { a.verNome = agora() + 220; const o = camera.position, c = tmp.set(e.x, e.y + (e.agachado ? 1.1 : 1.6), e.z), d = c.distanceTo(o); raio.set(o, tmp2.copy(c).sub(o).normalize()); a.nomeLivre = !primeiro(Math.max(0.1, d - 0.25)); }
    a.av.letreiro.visible = a.nomeLivre && a.av.grupo.visible;
    a.av.sombra(!foco || Math.hypot(e.x - foco.alvo.x, e.z - foco.alvo.z) > 2.2);
  }
}

// ─── marcadores ──────────────────────────────────────────────────────────────────────────
const marcas = new Map(); let ultimaMarca = 0;
function poeMarca(p, de) {
  marcas.get(de)?.fim(); const j = (D.rede?.jogadores?.() || []).find(q => q.id === de), cor = '#' + corSegura(j?.cor).getHexString(), nome = String(j?.nome ?? '').slice(0, 20);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const g = cv.getContext('2d');
  g.translate(128, 0); g.font = '600 32px system-ui,"Segoe UI",sans-serif'; g.textAlign = 'center'; const l = Math.min(g.measureText(nome).width + 28, 250);
  if (nome) { g.fillStyle = 'rgba(12,12,16,.75)'; g.beginPath(); g.roundRect(-l / 2, 4, l, 46, 23); g.fill(); g.fillStyle = '#f4efe4'; g.fillText(nome, 0, 38, 226); }
  g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.6)'; g.fillStyle = cor; g.beginPath(); g.moveTo(0, 182); g.lineTo(-32, 122); g.arc(0, 104, 36, Math.PI * 0.85, Math.PI * 2.15); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#15120e'; g.beginPath(); g.arc(0, 104, 13, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false }), s = new THREE.Sprite(m);
  s.center.set(0.5, 0.05); s.position.copy(p); s.renderOrder = 20; s.raycast = () => {}; s.userData.semFoto = true; rotulos.add(s);
  const o = { s, ini: agora(), fim() { s.removeFromParent(); t.dispose(); m.dispose(); marcas.delete(de); } }; marcas.set(de, o); emite('marca', { ponto: p.clone(), de }); protege('audio', () => D.audio?.toca?.('ui.clique', { pos: p, vol: 0.8 }));
}
function atualizaMarcas() { for (const m of [...marcas.values()]) { const t = (agora() - m.ini) / 1000; if (t > 7) { m.fim(); continue; } const k = lim(m.s.position.distanceTo(camera.position) * 0.13, 0.12, 1.2) * (1 + Math.max(0, 0.35 - t) * 1.6 + Math.sin(t * 5) * 0.03); m.s.scale.set(k, k * 0.75, 1); m.s.material.opacity = lim((7 - t) * 1.5, 0, 1); } }

// ─── apoio ao terror ─────────────────────────────────────────────────────────────────────
// Tudo aqui é visual e local. Quem decide a hora é o capítulo, por evento do anfitrião; repetir a chamada nunca acumula.
const pedido = { luz: 1, lant: 1, passo: 0.18, falha: null, falhouEm: -1e9, treme: null, onda: null, campo: null }, vultos = new Set(), esperas = new Set(); let lampadas = [], brilhos = [], listouEm = -1e9;
const arco = (e, t) => { const a = lim((t - e.ini) / e.entra, 0, 1), b = e.ms === Infinity ? 1 : lim((e.ini + e.ms - t) / e.sai, 0, 1); return macio(Math.min(a, b)); }; // sobe, fica e desce
const quedas = { luz: { subiu: true, em: -1e9 }, lant: { subiu: true, em: -1e9 } };
function freia(k, alvo, t) { // uma queda nova só começa 0,38 s depois da anterior: nem oscilação pequena passa de 3 por segundo
  const q = quedas[k], v = medoVivo[k]; if (alvo > v + 1e-4) q.subiu = true; else if (alvo < v - 1e-4 && q.subiu) { if (t - q.em < 380) return v; q.subiu = false; q.em = t; } return alvo;
}
function medoQuadro(dt) {
  const t = agora(), P = pedido, calmo = semTremor(); let luz = P.luz;
  if (P.falha) { const f = P.falha, k = t - f.ini; if (k > f.ms) P.falha = null; else if (k % f.ciclo < f.ciclo * 0.45) luz = Math.min(luz, f.fundo); }
  // a luz nunca vai e volta em menos de 0,36 s: por mais que chamem, fica abaixo de 3 piscadas por segundo
  const d = dt / Math.max(0.18, P.falha ? 0.18 : P.passo); medoVivo.luz += lim(freia('luz', luz, t) - medoVivo.luz, -d, d); medoVivo.lant += lim(freia('lant', P.lant, t) - medoVivo.lant, -d, d);
  const vale = (e, zera) => { if (!e) return 0; if (t > e.ini + e.ms) { zera(); return 0; } return e.f * arco(e, t); };
  medoVivo.tremor = vale(P.treme, () => { P.treme = null; }) * (calmo ? 0 : 1); medoVivo.onda = vale(P.onda, () => { P.onda = null; }) * (calmo ? 0.15 : 1); medoVivo.campo = vale(P.campo, () => { P.campo = null; }) * (calmo ? 0.3 : 1);
  if (t > medoOlhouEm + 100) { const passou = Math.min(t - medoOlhouEm, 200); medoOlhouEm = t; for (const v of [...vultos]) olhaVulto(v, passou, t); }
}
let medoOlhouEm = 0;
function escureceLuzes() { // vale só durante o desenho: as intensidades do capítulo nunca são alteradas de verdade
  const f = medoVivo.luz, fl = medoVivo.lant; if (f > 0.999 && fl > 0.999) return null;
  if (agora() - listouEm > 400) { listouEm = agora(); lampadas = []; const m = new Set(); cena.traverse(o => { if (o.isLight && !luzes.includes(o)) lampadas.push(o); else if (o.isMesh && !o.userData.motor) for (const q of [].concat(o.material || [])) if (q.emissive && q.emissiveIntensity > 0 && (q.emissive.r || q.emissive.g || q.emissive.b)) m.add(q); }); brilhos = [...m]; }
  const v = []; for (const l of lampadas) { v.push([l, 'intensity', l.intensity]); l.intensity *= l === ceu ? 0.12 + 0.88 * f : f; } for (const q of brilhos) { v.push([q, 'emissiveIntensity', q.emissiveIntensity]); q.emissiveIntensity *= f; } for (const l of luzes) { v.push([l, 'intensity', l.intensity]); l.intensity *= fl; }
  return () => { for (const [o, k, x] of v) o[k] = x; };
}
function olhos(id) { // de onde e para onde cada pessoa olha; null se não está vendo nada
  if (id === undefined) { if (document.hidden || tomada || outra || !motor.capitulo || [...travas].some(q => /caderno/i.test(String(q)))) return null; return { eu: true, o: camera.position.clone(), d: camera.getWorldDirection(V()), luz: lanternaLigada && motor.temLanterna }; }
  const a = amigos.get(id), u = a?.r.ult; if (!u || !a.vivo || u.cap !== idCap() || agora() - a.r.visto > 7000 || u.f & 32 || POSES[u.f >> 3 & 3] === 'caderno') return null;
  const c = Math.cos(u.olhar); return { o: V(u.x, u.y + (u.f & 1 ? OLHO_BAIXO : OLHO), u.z), d: V(-Math.sin(u.rotY) * c, Math.sin(u.olhar), -Math.cos(u.rotY) * c), luz: !!(u.f & 4) };
}
const todosOlhos = () => [olhos(), ...[...amigos.keys()].map(olhos)].filter(Boolean);
const cxm = new THREE.Box3();
function pontosDe(q) { if (!q?.isObject3D) return [vetor(q)]; q.updateWorldMatrix(true, true); const b = cxm; mede(q, b); if (b.isEmpty()) return [q.getWorldPosition(V())]; const c = b.getCenter(V()), a = b.min, z = b.max; return [c, V(c.x, z.y - 0.03, c.z), V(c.x, a.y + 0.05, c.z), V(a.x, c.y, a.z), V(z.x, c.y, z.z), V(a.x, c.y, z.z), V(z.x, c.y, a.z)]; }
function avista(v, pts, obj, ang, longe) { for (const p of pts) { const s = p.clone().sub(v.o), d = s.length(); if (d < 0.6) return true; if (d > longe || s.angleTo(v.d) > ang) continue; raio.set(v.o, s.divideScalar(d)); if (!primeiro(d - 0.05, o => obj?.isObject3D && desce1(o, obj))) return true; } return false; }
function olhaVulto(v, passou, t) {
  if (!naCena(v.obj)) { v.desde = 0; return; } if (t - v.ini > v.dura) { v.some(null, false); return; }
  const pts = pontosDe(v.obj); let por = false; for (const q of todosOlhos()) if ((v.quando !== 'luz' && avista(q, pts, v.obj, v.angulo, 40)) || (v.quando !== 'olhar' && q.luz && avista(q, pts, v.obj, 0.42, 12)) || pts[0].distanceTo(q.o) < v.perto) { por = true; break; }
  v.desde = por ? v.desde + passou : Math.max(0, v.desde - passou * 0.5); if (v.desde >= v.visto) v.some(null, true);
}
const souAnfitriao = () => !D.rede || D.rede.anfitriao !== false;
const grupoLivre = () => !travado() && !tomada && !outra && ![...amigos.values()].some(a => { const u = a.r.ult; return a.vivo && u && agora() - a.r.visto < 7000 && u.cap === idCap() && u.f & 64; });
function vigia() { // roda por relógio: funciona mesmo com a aba do anfitrião escondida
  if (!motor.capitulo) return;
  for (const e of [...esperas]) {
    if (!e.todos && !souAnfitriao()) { e.desde = 0; continue; }
    if (e.quando && !protege('medo quando', e.quando)) { e.desde = 0; continue; }
    const ok = e.livre ? grupoLivre() || agora() - e.ini > e.limite : !todosOlhos().some(v => e.alvos.some(q => avista(v, pontosDe(q), q, 1.02, 40)));
    if (!ok) { e.desde = 0; continue; } if (!e.desde) e.desde = agora(); if (agora() - e.desde < e.espera) continue;
    e.desde = 0; if (!e.repete) esperas.delete(e); protege('medo', e.fn);
  }
}
const espera = e => { e = { desde: 0, ini: agora(), espera: 600, limite: Infinity, ...e }; if (e.id) for (const x of esperas) if (x.id === e.id) esperas.delete(x); esperas.add(e); return { para() { esperas.delete(e); } }; };
// Hora marcada pelo relógio da sala: todos começam juntos. Quem recebe tarde entra no meio, para terminar junto; quem recebe cedo espera.
const horas = new Set(), salaAgora = () => protege('relógio', () => D.estado?.agora?.()) ?? agora();
function noInstante(em, fn) {
  const falta = Number.isFinite(em) ? em - salaAgora() : 0; let r = null; if (falta < 4) { protege('instante', fn, lim(-falta, 0, 6e5)); return { para() {} }; }
  r = setTimeout(() => { horas.delete(r); protege('instante', fn, 0); }, Math.min(falta, 2e9)); horas.add(r); return { para() { clearTimeout(r); horas.delete(r); } };
}
const dose = (f, ms, entra, sai, tarde = 0) => tarde >= ms ? null : ({ f, ini: agora() - tarde, ms, entra: Math.max(60, entra), sai: Math.max(60, sai) });
const medo = {
  apaga({ resto = 0, lanternas = false, ms = 250, em } = {}) { if (em) return void noInstante(em, () => medo.apaga({ resto, lanternas, ms })); pedido.luz = lim(resto, 0, 1); pedido.lant = lanternas ? 0 : 1; pedido.passo = ms / 1000; pedido.falha = null; if (ms === 0 && (montando || !motor.capitulo)) { medoVivo.luz = pedido.luz; medoVivo.lant = pedido.lant; } },
  volta({ ms = 600, em } = {}) { if (em) return void noInstante(em, () => medo.volta({ ms })); pedido.luz = pedido.lant = 1; pedido.passo = ms / 1000; },
  falha({ vezes = 3, ms = 1600, fundo = 0.08, em, tarde = 0 } = {}) { if (em) return void noInstante(em, q => medo.falha({ vezes, ms, fundo, tarde: q })); if (tarde > ms * 0.7) return; const t = agora() - tarde; if (pedido.falha || t - pedido.falhouEm < 1000) return; if (semTremor()) { vezes = 1; fundo = Math.max(fundo, 0.45); } vezes = lim(Math.round(vezes), 1, 12); const ciclo = Math.max(430, ms / vezes); pedido.falha = { ini: t, ciclo, ms: ciclo * vezes, fundo: lim(fundo, 0, 1) }; pedido.falhouEm = t + ciclo * vezes; },
  treme(forca = 0.4, ms = 700, { em, tarde = 0 } = {}) { if (em) return void noInstante(em, q => medo.treme(forca, ms, { tarde: q })); if (tarde >= ms) return; const f = lim(+forca || 0, 0, 1); if (pedido.treme && pedido.treme.f > f && agora() < pedido.treme.ini + pedido.treme.ms * 0.6) return; pedido.treme = dose(f, lim(ms, 100, 6000), 80, ms * 0.6, tarde); },
  distorce(forca = 0.5, ms = 2500, { entra = ms * 0.3, sai = ms * 0.4, em, tarde = 0 } = {}) { if (em) return void noInstante(em, q => medo.distorce(forca, ms, { entra, sai, tarde: q })); if (tarde >= ms) return; pedido.onda = forca > 0 ? dose(lim(forca, 0, 1), lim(ms, 200, 30000), entra, sai, tarde) : null; },
  campo(graus = -12, ms = 3000, { entra = ms * 0.45, sai = ms * 0.35, em, tarde = 0 } = {}) { if (em) return void noInstante(em, q => medo.campo(graus, ms, { entra, sai, tarde: q })); if (tarde >= ms) return; pedido.campo = graus ? dose(lim(graus, -30, 25), lim(ms, 200, 30000), entra, sai, tarde) : null; },
  vulto(obj, { id, quando = 'ambos', visto = 300, angulo = 0.2, perto = 1.4, dura = Infinity, aoSumir } = {}) {
    for (const v of vultos) if (v.obj === obj || (id && v.id === id)) vultos.delete(v);
    const v = { obj, id: id && String(id).slice(0, 60), quando, visto, angulo, perto, dura, desde: 0, ini: agora(), some(de, avisa) { if (!vultos.delete(v)) return; obj.visible = false; if (avisa && v.id) protege('rede', () => D.rede?.diz?.('medo', { k: 'sumiu', id: v.id, c: idCap() })); if (aoSumir) protege('aoSumir', aoSumir); } };
    obj.visible = true; vultos.add(v); return { tira() { vultos.delete(v); }, some() { v.some(null, false); }, get presente() { return vultos.has(v); } };
  },
  quandoNinguemVe(obj, fn, { id, destino, espera: ms = 600, repete = false, todos = false, quando } = {}) { return espera({ id, fn, alvos: [obj, ...[].concat(destino ?? [])], espera: ms, repete, todos, quando }); },
  quandoGrupoLivre(fn, { id, espera: ms = 1200, limite = Infinity, quando } = {}) { return espera({ id: id || undefined, fn, livre: true, espera: ms, limite, quando }); },
  alguemVe(q) { const p = pontosDe(q); return todosOlhos().some(v => avista(v, p, q, 1.02, 40)); }, get grupoLivre() { return grupoLivre(); },
  para() { for (const r of horas) clearTimeout(r); horas.clear(); Object.assign(pedido, { luz: 1, lant: 1, passo: 0.18, falha: null, treme: null, onda: null, campo: null }); Object.assign(medoVivo, { luz: 1, lant: 1, tremor: 0, onda: 0, campo: 0 }); vultos.clear(); esperas.clear(); lampadas = []; brilhos = []; listouEm = -1e9; },
};

// ─── movimento ───────────────────────────────────────────────────────────────────────────
function andaJogador(dt) {
  const T = (a, b) => (teclas.has(a) || teclas.has(b) ? 1 : 0), livre = !travado() && !tomada && !outra; let x = 0, z = 0;
  if (livre) { x = T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft') + toque.eixo.x; z = T('KeyS', 'ArrowDown') - T('KeyW', 'ArrowUp') + toque.eixo.y; }
  const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; }
  if (jog.querAgachar) jog.agachado = true; else if (jog.agachado && colisor.livre(jog.pos.x, jog.pos.z, jog.pos.y, ALTO)) jog.agachado = false;
  const alt = jog.agachado ? BAIXO : ALTO; jog.correndo = m > 0.1 && !jog.agachado && (T('ShiftLeft', 'ShiftRight') > 0 || !!toque.corre);
  const v = jog.agachado ? 1.35 : jog.correndo ? 4.5 : 2.6, s = Math.sin(jog.rotY), c = Math.cos(jog.rotY), k = 1 - Math.exp(-(m > 0.1 ? 13 : 16) * dt);
  jog.vel.x += ((x * c + z * s) * v - jog.vel.x) * k; jog.vel.z += ((z * c - x * s) * v - jog.vel.z) * k; if (jog.vel.lengthSq() < 1e-4) jog.vel.set(0, 0, 0);
  const ax = jog.pos.x, az = jog.pos.z; if (motor.capitulo) colisor.anda(jog.pos, jog.vel.x * dt, jog.vel.z * dt, alt);
  const dx = jog.pos.x - ax, dz = jog.pos.z - az, real = Math.hypot(dx, dz);
  if (dt > 0 && real < 1) { jog.vel.x = dx / dt; jog.vel.z = dz / dt; } // encostou: perde o que a parede segurou
  const chao = colisor.chao(jog.pos.x, jog.pos.z, jog.pos.y); if (jog.pos.y > chao + 1e-3) { jog.vy -= 14 * dt; jog.pos.y = Math.max(chao, jog.pos.y + jog.vy * dt); } else { jog.vy = 0; jog.pos.y = chao; }
  jog.andando = real / Math.max(dt, 1e-3) > 0.3; jog.passo += real; jog.balanco = suave(jog.balanco, jog.andando ? 1 : 0, 8, dt); jog.ciclo += real * (jog.correndo ? 3.4 : 4.2);
  if (jog.passo > (jog.correndo ? 1.15 : jog.agachado ? 0.8 : 0.78)) { jog.passo = 0; const p = motor.sala?.piso || 'madeira'; protege('audio', () => D.audio?.passo?.(p, { correndo: jog.correndo, agachado: jog.agachado })); emite('passo', p); }
  jog.olho = suave(jog.olho, jog.agachado ? OLHO_BAIXO : OLHO, 11, dt); jog.yCam = Math.abs(jog.pos.y - jog.yCam) > 1.2 ? jog.pos.y : suave(jog.yCam, jog.pos.y, 14, dt);
}
const eul = new THREE.Euler(0, 0, 0, 'YXZ'), qv = new THREE.Quaternion();
function fovBase() { const f = ajustes.fov / (foto?.zoom || 1); return camera.aspect >= 1 ? f : lim(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / Math.max(camera.aspect, 0.55)) * 57.2958, f, 92); }
function poeCamera(dt) {
  if (tomada) return;
  const b = ajustes.balanco && !comCamera() ? jog.balanco * (jog.agachado ? 0.5 : 1) : 0, by = Math.sin(jog.ciclo * 2) * 0.016 * b, bx = Math.cos(jog.ciclo) * 0.011 * b;
  const p = tmp.set(jog.pos.x + Math.cos(jog.rotY) * bx, jog.yCam + jog.olho + by, jog.pos.z - Math.sin(jog.rotY) * bx), q = qv.setFromEuler(eul.set(jog.olhar, jog.rotY, 0));
  let fov = lim(fovBase() + (comCamera() ? 0 : medoVivo.campo), 25, 115);
  if (foco) {
    foco.k = Math.min(1, foco.k + dt / 0.5); foco.indo = foco.k < 0.9; const k = macio(foco.k), f1 = camera.aspect >= 1 ? foco.fov : Math.min(95, foco.fov / Math.max(camera.aspect, 0.5));
    camera.position.lerpVectors(foco.p0, foco.p1, k); camera.quaternion.slerpQuaternions(foco.q0, foco.q1, k); fov = foco.f0 + (f1 - foco.f0) * k; if (foto) fov /= foto.zoom;
  } else if (saindo) {
    saindo.k = Math.min(1, saindo.k + dt / 0.35); const k = macio(saindo.k); camera.position.lerpVectors(saindo.p0, p, k); camera.quaternion.slerpQuaternions(saindo.q0, q, k); fov = saindo.f0 + (fov - saindo.f0) * k;
    if (saindo.k >= 1) { saindo = null; mudaTrava(); }
  } else { camera.position.copy(p); camera.quaternion.copy(q); fov = Math.abs(fov - camera.fov) < 0.05 ? fov : suave(camera.fov, fov, 14, dt); }
  if (medoVivo.tremor > 0 && !foco && !saindo && !travado() && !comCamera()) { const t = motor.tempo, f = medoVivo.tremor * 0.016; camera.rotation.x += (Math.sin(t * 47) + Math.sin(t * 71 + 1)) * f * 0.5; camera.rotation.y += (Math.sin(t * 53 + 2) + Math.sin(t * 37)) * f * 0.4; camera.rotation.z += Math.sin(t * 41 + 4) * f * 0.6; }
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
}

// ─── qualidade automática ────────────────────────────────────────────────────────────────
const NIVEIS = [[2, 1024, 1, 3], [2, 1024, 1, 3], [1.5, 512, 2, 2], [1, 512, 2, 2], [1, 512, 3, 1], [1, 0, 3, 1]]; // [pixels da tela (a cena usa a resolução do visual retrô), sombra, intervalo da sombra, lanternas]
const medidor = { soma: 0, n: 0, bom: 0, teto: 0, espera: 0, caiu: 0, fps: 60 }; let nivel = 1, quadros = 0;
function aplicaNivel(n) {
  nivel = lim(n, 0, 5); if (!renderer) return; const [pr, som, , lz] = NIVEIS[nivel];
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pr)); trocaLuzes(som, lz);
  medidor.soma = medidor.n = medidor.bom = 0; medidor.espera = agora() + 1500; emite('qualidade', nivel);
}
// Mudar a quantidade de luzes ou de sombras obriga a placa a refazer TODOS os materiais (segundos com a página parada).
// Por isso os novos são preparados em segundo plano, com o jogo seguindo nos antigos, e a troca só acontece quando estão prontos.
let trocaN = 0;
function trocaLuzes(som, lz) {
  const eu = ++trocaN, faz = () => { luzes.forEach((l, i) => { l.visible = i < lz; }); ajustaSombras(som); };
  if (!motor.capitulo || abrindo || outra) return faz();
  const L = []; cena.traverse(l => { if (l.isLight) L.push([l, l.visible, l.castShadow]); }); let ja = false;
  luzes.forEach((l, i) => { l.visible = i < lz; }); for (const [l] of L) if (l.shadow) { const q = l.userData.sombra ?? l.castShadow; l.castShadow = q && som > 0 && !ja; if (q && som > 0) ja = true; }
  protege('compila', () => { renderer.compile(cena, camera); viuLuz(cena); }); for (const [l, v, s] of L) { l.visible = v; l.castShadow = s; }
  const cap = motor.capitulo, ate = agora() + 20000, olha = () => { if (eu !== trocaN || cap !== motor.capitulo) return; if (!prontos() && agora() < ate) return void setTimeout(olha, 16); faz(); medidor.soma = medidor.n = 0; medidor.espera = agora() + 1500; }; olha();
}
// ─── materiais prontos antes de desenhar ───
// Desenhar com material ainda em preparo trava a página inteira, inclusive a rede. Aqui a imagem espera (no máximo 5 s) e a página segue viva.
let abrindo = false, esperaAte = 0, vistas = new WeakMap();
const quentes = new WeakSet();
function prontos() { // o primeiro uso de cada material também custa: um pouco por vez, com a página respirando no meio
  const L = renderer.info.programs, t = performance.now(); if (!L.every(p => p.isReady?.() !== false)) return false;
  for (const p of L) if (!quentes.has(p)) { if (performance.now() - t > (document.hidden ? 150 : 12)) return false; quentes.add(p); p.getUniforms(); p.getAttributes(); } return true;
}
function viuLuz(c) { let s = ''; c.traverseVisible(l => { if (l.isLight) s += l.type[0] + l.type[1] + (l.castShadow ? '*' : '') + (l.map ? 'm' : ''); }); let v = vistas.get(c); if (!v) vistas.set(c, v = new Set()); if (v.has(s)) return true; v.add(s); return false; }
function segura(c, cam) { // true = ainda não dá para desenhar sem travar
  if (montando || abrindo) return true;
  if (!viuLuz(c)) { protege('compila', () => renderer.compile(c, cam)); esperaAte = agora() + 5000; }
  if (esperaAte) { if (agora() < esperaAte && !prontos()) return true; esperaAte = 0; } return false;
}
async function prepara(ms = 10000) { protege('compila', () => { renderer.compile(cena, camera); viuLuz(cena); }); const ate = agora() + ms; while (!prontos() && agora() < ate) await new Promise(r => setTimeout(r, 16)); }
function abriu() { if (!abrindo) return; abrindo = false; D.rede?.ocupa?.(0); if (!motor.capitulo) return; protege('compila', () => renderer.compile(cena, camera)); esperaAte = agora() + 5000; }
function ajustaSombras(som = NIVEIS[nivel][1]) {
  let ja = false; luzSombra = null; sombraSuja = true;
  cena.traverse(l => {
    if (!l.isLight || !l.shadow) return; l.userData.sombra ??= l.castShadow; const sim = l.userData.sombra && som > 0 && !ja; if (l.userData.sombra && som > 0) ja = true; l.castShadow = sim; if (sim) luzSombra = l; // só uma luz com sombra
    if (sim && l.shadow.mapSize.x !== som) { l.shadow.mapSize.set(som, som); l.shadow.map?.dispose(); l.shadow.map = null; l.shadow.mapPass?.dispose(); l.shadow.mapPass = null; }
    if (!sim && l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; l.shadow.mapPass?.dispose(); l.shadow.mapPass = null; }
  });
}
function medeQualidade(ms) {
  medidor.fps = suave(medidor.fps, 1000 / Math.max(ms, 1), 2, ms / 1000);
  if (ajustes.qualidade !== 'auto' || document.hidden || !motor.capitulo || agora() < medidor.espera || ms > 1000) return;
  medidor.soma += ms; if (++medidor.n < 40 && medidor.soma < 1500) return;
  const md = medidor.soma / medidor.n; medidor.soma = medidor.n = 0;
  if (md > 22.5 && nivel < 5) { if (agora() - medidor.subiu < 25000) medidor.teto = nivel + 1; medidor.caiu = agora(); aplicaNivel(nivel + (md > 45 ? 2 : 1)); }
  else if (md < 17.6) { if (++medidor.bom >= 18 && nivel > Math.max(1, medidor.teto)) { medidor.subiu = agora(); aplicaNivel(nivel - 1); } } else medidor.bom = 0;
}

// ─── tratamento da imagem ────────────────────────────────────────────────────────────────
// A cena é desenhada numa imagem pequena (luz linear) e ampliada em blocos iguais, já com clima, grão, vinheta e poucas cores.
const RETRO = { forte: { linhas: 360, perto: 480, niveis: 22, ponto: 1, grao: 0.05, celula: 1.3 }, suave: { linhas: 540, perto: 720, niveis: 40, ponto: 0.8, grao: 0.03, celula: 1 }, desligado: { niveis: 255, ponto: 1, grao: 0.012 } };
const gradeTremor = { value: new THREE.Vector3(320, 180, 0) }; // um valor só, dividido por todos os materiais: ligar ou desligar não recompila nada
THREE.Material.prototype.onBeforeCompile = function (s) {
  if (this.isMeshDepthMaterial || this.isMeshDistanceMaterial || !s.vertexShader.includes('#include <project_vertex>')) return;
  s.uniforms.uGradeTremor = gradeTremor;
  s.vertexShader = 'uniform vec3 uGradeTremor;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tif (uGradeTremor.z > .5 && gl_Position.w > .05) gl_Position.xy = floor(gl_Position.xy / gl_Position.w * uGradeTremor.xy + .5) / uGradeTremor.xy * gl_Position.w;');
};
const U = Object.fromEntries(Object.entries({ tCena: null, uBloco: 1, uRes: new THREE.Vector2(1, 1), uTela: new THREE.Vector2(1, 1), uLiso: 0, uNiveis: 22, uPonto: 1, uGrao: 0, uTempo: 0, uVinheta: 0, uSat: 1, uCor: new THREE.Vector3(1, 1, 1), uForca: 0, uEscuro: 0, uOnda: 0, uFase: 0 }).map(([k, value]) => [k, { value }]));
const posMat = new THREE.ShaderMaterial({
  uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
uniform sampler2D tCena; uniform vec2 uRes, uTela; uniform vec3 uCor; uniform float uBloco, uLiso, uNiveis, uPonto, uGrao, uTempo, uVinheta, uSat, uForca, uEscuro, uOnda, uFase;
vec3 le(vec2 uv) { uv = clamp(uv, vec2(0.), vec2(.9999)); return uLiso > .5 ? texture(tCena, uv).rgb : texelFetch(tCena, ivec2(uv * uRes), 0).rgb; }
float acaso(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 px = floor(gl_FragCoord.xy / uBloco), uv = uLiso > .5 ? gl_FragCoord.xy / uTela : (px + .5) / uRes, tela = gl_FragCoord.xy / uTela;
  vec3 c;
  if (uOnda > .001) {
    vec2 d = uv + vec2(sin(uv.y * 17. + uFase * 2.3) + .5 * sin(uv.y * 41. - uFase * 3.1), .7 * cos(uv.x * 13. + uFase * 1.9)) * uOnda * .014, a = (uv - .5) * uOnda * .03;
    c = vec3(le(d + a).r, le(d).g, le(d - a).b);
  } else c = le(uv);
  float r = length((tela - .5) * vec2(1.12, 1.)) * 1.42;
  c *= mix(1., .42, uEscuro) * (1. - uVinheta * smoothstep(.38, 1.12, r));
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  c = clamp(gl_FragColor.rgb, 0., 1.); float l = dot(c, vec3(.299, .587, .114));
  c = mix(vec3(l), c, uSat); vec3 t = mix(2. * l * uCor, 1. - 2. * (1. - l) * (1. - uCor), step(.5, l)); c = mix(c, t, uForca);
  c += (acaso(px + mod(floor(uTempo * 12.), 97.) * 7.) - .5) * uGrao * (1. - .6 * l);
  ivec2 b = ivec2(mod(px, 4.)); int i = b.x + b.y * 4;
  float m = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.)[i] / 16. + .03125;
  gl_FragColor = vec4(floor(clamp(c, 0., 1.) * uNiveis + .5 + (m - .5) * uPonto) / uNiveis, 1.);
}` });
const posCena = new THREE.Scene(), posCam = new THREE.Camera(), rotulos = new THREE.Scene(); // rotulos: nomes e marcadores, sempre em resolução cheia
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.Mesh(g, posMat); m.frustumCulled = false; posCena.add(m); }
let quadroRT = null;
const semTremor = () => ajustes.reduzTremor || document.documentElement.classList.contains('calmo');
const dePerto = () => !!inspec || !!foco && foco.k > 0.3 || comCamera();
function preparaRT(foto) {
  const liso = ajustes.retro === 'desligado', R = RETRO[ajustes.retro], W = canvas.width, H = canvas.height, f = [1, 1, 1, 1, 0.85, 0.7][nivel]; let w, h, bloco = 1;
  if (foto) { w = W; h = H; }
  else if (liso) { const e = [1, 1, 0.9, 0.8, 0.7, 0.55][nivel]; w = Math.round(W * e); h = Math.round(H * e); }
  else { bloco = Math.max(1, Math.floor(Math.min(H, W) / (0.9 * (dePerto() ? R.perto : R.linhas * f)))); w = Math.ceil(W / bloco); h = Math.ceil(H / bloco); }
  const amostras = liso && nivel < 3 ? 4 : 0;
  if (!quadroRT || quadroRT.samples !== amostras) { quadroRT?.dispose(); const e = renderer.extensions; quadroRT = new THREE.WebGLRenderTarget(w, h, { type: e.has('EXT_color_buffer_float') || e.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: amostras, stencilBuffer: false }); }
  if (quadroRT.width !== w || quadroRT.height !== h) quadroRT.setSize(w, h);
  const filtro = liso && !foto ? THREE.LinearFilter : THREE.NearestFilter; if (quadroRT.texture.minFilter !== filtro) { quadroRT.texture.minFilter = quadroRT.texture.magFilter = filtro; quadroRT.dispose(); }
  const nitido = foto || dePerto(), proprio = outra && outra.cena !== cena, c = climaVivo; // cutscene em cenário próprio só leva a cor do capítulo, não o escuro
  gradeTremor.value.set(w / 2 / (R.celula || 1), h / 2 / (R.celula || 1), !liso && !nitido && !semTremor() ? 1 : 0);
  U.tCena.value = quadroRT.texture; U.uBloco.value = bloco; U.uRes.value.set(w, h); U.uTela.value.set(W, H); U.uLiso.value = liso && !foto ? 1 : 0;
  U.uNiveis.value = nitido && !liso ? Math.max(R.niveis, 40) : R.niveis; U.uPonto.value = foto ? 0.5 : R.ponto; U.uGrao.value = foto ? 0 : R.grao * (nitido ? 0.4 : 1); U.uTempo.value = semTremor() ? 0 : motor.tempo % 1000;
  const esc = proprio ? 0 : c.escuro * (nitido ? 0.25 : 1); U.uEscuro.value = esc; U.uVinheta.value = (nitido ? 0.25 : 0.55) + esc * 0.4; U.uSat.value = c.saturacao; U.uForca.value = c.forcaCor * (proprio ? 0.5 : nitido ? 0.6 : 1);
  _cor.copy(c.cor).convertLinearToSRGB(); U.uCor.value.set(_cor.r, _cor.g, _cor.b); U.uOnda.value = nitido ? 0 : medoVivo.onda; U.uFase.value = motor.tempo % 600;
}
const _cor = new THREE.Color();

// ─── laço ────────────────────────────────────────────────────────────────────────────────
let ultimo = 0, lar = 0, alt = 0;
function ajustaTela() {
  const pr = Math.min(devicePixelRatio || 1, NIVEIS[nivel][0]); if (Math.abs(renderer.getPixelRatio() - pr) > 0.01) renderer.setPixelRatio(pr); // zoom do navegador ou troca de monitor
  const r = canvas.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)); if (w === lar && h === alt) return; lar = w; alt = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
function juntaMalhas() { // antes do desenho: quem se mexeu sai do lote, o que apareceu depois entra
  const t = agora(); cena.updateMatrixWorld(); cena.matrixWorldAutoUpdate = false;
  if (t > novasEm && motor.capitulo) { novasEm = t + 2000; const n = lotes.novas(); if (n !== novasN) { lotes.limpaMortos(); lotes.monta(); novasN = lotes.novas(); } }
  lotes.luz = luzSombra && naCena(luzSombra) ? luzSombra : null; lotes.confere(t); lotes.esconde(); if (lotes.mudou) { lotes.mudou = false; sombraSuja = true; }
  // a sombra só é refeita quando algo se mexeu (peça, amigo ou a própria luz); 1 vez por segundo de garantia
  const l = luzSombra, p = l ? [naCena(l), l.distance, l.angle, ...l.matrixWorld.elements.slice(12, 15), ...(l.target ? l.target.matrixWorld.elements.slice(12, 15) : [])].join() : ''; if (p !== sombraDe) { sombraDe = p; sombraSuja = true; }
  if (outra || [...amigos.values()].some(a => a.av.grupo.visible)) sombraSuja = true;
  if (renderer.shadowMap.needsUpdate) { if (sombraSuja || t - sombraEm > 1000) { sombraSuja = false; sombraEm = t; } else renderer.shadowMap.needsUpdate = false; }
}
let sombraSuja = true, sombraEm = 0, sombraDe = '', luzSombra = null;
function desenha(foto = false) {
  if (!foto && segura(outra ? outra.cena : cena, outra ? outra.camera : camera)) return;
  const expo = renderer.toneMappingExposure; renderer.info.reset(); preparaRT(foto); renderer.setRenderTarget(quadroRT);
  const daSala = !outra || outra.cena === cena, devolve = daSala ? escureceLuzes() : null;
  if (daSala && lotes.ligado) protege('lotes', juntaMalhas);
  try {
    renderer.render(outra ? outra.cena : cena, outra ? outra.camera : camera);
    if (inspec && !outra) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(inspec.cena, inspec.camera); renderer.toneMappingExposure = 1; }
  } finally { lotes.mostra(); cena.matrixWorldAutoUpdate = true; devolve?.(); renderer.setRenderTarget(null); renderer.autoClear = true; }
  renderer.render(posCena, posCam); renderer.toneMappingExposure = expo;
  if (!foto && !outra && !inspec && !tomada && rotulos.children.length) { renderer.autoClear = false; renderer.render(rotulos, camera); renderer.autoClear = true; }
}
function quadro(t) {
  requestAnimationFrame(quadro); if (!ultimo) ultimo = t;
  const ms = t - ultimo; ultimo = t; if (ms <= 0) return; const dt = Math.min(ms / 1000, 0.1); motor.tempo += dt; medeQualidade(ms); passa(dt, Math.min(ms, 1000) / 1000);
}
function passa(dt, real = dt) {
  protege('quadro', () => {
    ajustaTela();
    if (foco && ((foco.enquanto && protege('enquanto', foco.enquanto) === false) || (foco.objeto && !naCena(foco.objeto)))) foco.sai();
    andaClima(); medoQuadro(dt); andaJogador(dt); envia(ultimo || agora()); poeCamera(dt); andaPecas(dt);
    for (const a of [...animacoes]) { a.k = Math.min(1, a.k + dt * 1000 / a.ms); protege('anima', a.fn, macio(a.k)); if (a.k >= 1) { a.para(); if (a.aoFim) protege('anima fim', a.aoFim); } }
    emite('quadro', dt); if (motor.montagem?.quadro) protege('capítulo quadro', () => motor.montagem.quadro(dt));
    atualizaAmigos(dt, real); atualizaLuzes(dt); atualizaMarcas(); if (inspec) inspec.quadro(dt);
    if (foco || inspec) { alvo = null; atualizaPaira(); } else atualizaMira(); atualizaHud();
    renderer.shadowMap.needsUpdate = !!outra || quadros++ % NIVEIS[nivel][2] === 0; desenha();
  });
}

// ─── capítulos ───────────────────────────────────────────────────────────────────────────
const CLIMA = { corDominante: null, forcaCor: null, saturacao: 0.72, escuro: 0.2, nevoa: 0.08, corNevoa: 0x0b0c12, fundo: 0x050609, ambiente: 0.55, corCeu: 0x8fa3c4, corChao: 0x2a2018, exposicao: 1.1 };
cena.fog = new THREE.FogExp2(CLIMA.corNevoa, CLIMA.nevoa); cena.background = new THREE.Color(CLIMA.fundo);
let climaQuer = { ...CLIMA }, climaVai = null;
function alvoClima(q) { // números e cores prontos a partir do pedido
  const n = (k, a, b) => lim(Number.isFinite(+q[k]) && q[k] !== null ? +q[k] : CLIMA[k] ?? 0, a, b), dom = q.corDominante == null ? null : new THREE.Color(q.corDominante);
  return { nevoa: n('nevoa', 0, 1), escuro: n('escuro', 0, 1), saturacao: n('saturacao', 0, 1.6), ambiente: n('ambiente', 0, 6), exposicao: n('exposicao', 0.1, 4), forcaCor: dom ? lim(q.forcaCor ?? 0.5, 0, 1) : 0,
    cor: dom || climaVivo.cor.clone(), corNevoa: q.corNevoa === CLIMA.corNevoa && dom ? dom.clone().multiplyScalar(0.035) : new THREE.Color(q.corNevoa), fundo: q.fundo === CLIMA.fundo && dom ? dom.clone().multiplyScalar(0.012) : new THREE.Color(q.fundo), corCeu: new THREE.Color(q.corCeu), corChao: new THREE.Color(q.corChao) };
}
/** zera = parte do padrão (sala.clima); sem zera, muda só o que veio (motor.clima) */
function clima(o = {}, ms = 0, zera = true) {
  const p = {}; for (const k in o || {}) if (k in CLIMA && o[k] !== undefined) p[k] = o[k]; climaQuer = { ...(zera ? CLIMA : climaQuer), ...p };
  const fim = alvoClima(climaQuer); if (climaVivo.forcaCor < 0.01) climaVivo.cor.copy(fim.cor);
  climaVai = { ini: agora(), ms: Math.max(0, +ms || 0), de: Object.fromEntries(Object.entries(climaVivo).map(([k, v]) => [k, v.isColor ? v.clone() : v])), fim }; andaClima();
}
function andaClima() {
  const c = climaVivo; if (renderer && !(outra && outra.cena !== cena)) renderer.toneMappingExposure = c.exposicao;
  if (!climaVai) return; // parado: não escreve por cima de quem mexer na névoa ou no fundo
  { const v = climaVai, k = v.ms ? lim((agora() - v.ini) / v.ms, 0, 1) : 1, s = macio(k); for (const q in v.fim) if (v.fim[q].isColor) climaVivo[q].lerpColors(v.de[q], v.fim[q], s); else climaVivo[q] = v.de[q] + (v.fim[q] - v.de[q]) * s; if (k >= 1) climaVai = null; }
  if (!cena.fog?.isFogExp2) cena.fog = new THREE.FogExp2(0, 0); if (!cena.background?.isColor) cena.background = new THREE.Color();
  cena.fog.density = c.nevoa; cena.fog.color.copy(c.corNevoa); cena.background.copy(c.fundo); ceu.intensity = c.ambiente; ceu.color.copy(c.corCeu); ceu.groundColor.copy(c.corChao); if (renderer && !(outra && outra.cena !== cena)) renderer.toneMappingExposure = c.exposicao;
}
const PASSO = { assoalho: 'madeira', taco: 'madeira', ladrilho: 'concreto', azulejo: 'concreto', tijolo: 'concreto', tecido: 'tapete' };
function novaSala() {
  colisor = new Colisor(); grupo = new THREE.Group(); grupo.name = 'sala'; cena.add(grupo); const col = colisor, g = grupo;
  return {
    grupo: g, piso: null, clima: (o, ms) => clima(o, ms),
    add(...os) { for (const o of os) { g.add(o); this.solida(o); } return os[0]; },
    solida(o) { // paredes que vieram prontas com a peça
      const l = o.userData?.paredes || o.userData?.colisores; if (!Array.isArray(l) || o.userData.caixas) return; o.updateWorldMatrix(true, false);
      o.userData.caixas = l.map(c => { cx.min.set(Math.min(c.x0, c.x1), c.y0 ?? 0, Math.min(c.z0, c.z1)); cx.max.set(Math.max(c.x0, c.x1), c.y1 ?? 3, Math.max(c.z0, c.z1)); cx.applyMatrix4(o.matrixWorld); const n = col.parede(cx.min.x, cx.min.z, cx.max.x, cx.max.z, cx.min.y, cx.max.y); n.pronta = true; return n; });
      if (typeof o.userData.piso === 'string') this.piso ??= PASSO[o.userData.piso] || o.userData.piso;
    },
    parede(x0, z0, x1, z1, y0 = 0, y1 = 3) { // repetiu uma que já veio com a peça: devolve a mesma, para nunca sobrar parede invisível
      const ig = (a, b) => Math.abs(a - b) < 1e-3; return col.caixas.find(c => c.pronta && ig(c.x0, Math.min(x0, x1)) && ig(c.x1, Math.max(x0, x1)) && ig(c.z0, Math.min(z0, z1)) && ig(c.z1, Math.max(z0, z1)) && ig(c.y0, Math.min(y0, y1))) || col.parede(x0, z0, x1, z1, y0, y1);
    },
    caixa(o, folga = 0) { const m = () => { o.updateWorldMatrix(true, true); mede(o, cx); return [cx.min.x - folga, cx.min.z - folga, cx.max.x + folga, cx.max.z + folga, cx.min.y, cx.max.y]; }; const c = col.parede(...m()); c.refaz = () => c.poe(...m()); return c; },
    limites(x0, z0, x1, z1) { col.cerca = [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]; },
  };
}
function libera(raiz) {
  const vistos = new Set(), solta = x => { if (x?.dispose && !vistos.has(x)) { vistos.add(x); x.dispose(); } };
  raiz.traverse(o => {
    solta(o.geometry); solta(o.skeleton); if (o.isInstancedMesh || o.isBatchedMesh) solta(o); if (o.isLight) o.dispose?.();
    for (const m of [].concat(o.material || [], o.customDepthMaterial || [], o.customDistanceMaterial || [])) { for (const k in m) if (m[k]?.isTexture) solta(m[k]); if (m.uniforms) for (const k in m.uniforms) if (m.uniforms[k]?.value?.isTexture) solta(m.uniforms[k].value); solta(m); }
  });
}
function descarrega() {
  abrindo = false; esperaAte = 0; vistas = new WeakMap();
  const tv = travado();
  if (inspec) inspec.fecha(); if (foto) saiFoto(); if (foco) foco.sai(true); saindo = null; if (tv) mudaTrava(); paraUso(); realca(null); alvo = null; pairando = null;
  const havia = motor.capitulo; if (motor.montagem?.desmonta) protege('desmonta', () => motor.montagem.desmonta());
  motor.montagem = null; motor.capitulo = null; for (const d of doCapitulo) d(); doCapitulo = []; animacoes = []; interativos = []; pecinhas = []; for (const m of [...marcas.values()]) m.fim();
  for (const b of bordas.values()) b.dispose(); bordas.clear();
  lotes.desfaz(); novasN = 0; for (const o of [...cena.children]) if (o !== meu) { cena.remove(o); libera(o); }
  grupo = null; motor.sala = null; colisor = new Colisor(); outra = null; medo.para(); renderer?.renderLists.dispose(); clima(); if (havia) emite('capitulo', null);
}
async function carrega(cap) {
  descarrega(); if (!cap) return null;
  if (D.rede?.dentro && D.rede.ocupa) { D.rede.ocupa(15000); await new Promise(r => setTimeout(r, 60)); } // montar ocupa a página: avisa antes, para ninguém achar que caí
  const sala = motor.sala = novaSala(); clima();
  const ctx = { motor, estado: D.estado, rede: D.rede, pecas: D.pecas, audio: D.audio, ui: D.ui, caderno: D.caderno, filme: D.filme, cena3d: D.cena3d, sala, THREE };
  montando = true; let m; try { m = await cap.monta(ctx); } catch (e) { montando = false; D.rede?.ocupa?.(0); descarrega(); throw e; } montando = false;
  motor.capitulo = cap; motor.montagem = m || {}; cena.updateMatrixWorld(true);
  if (!colisor.caixas.length) cena.traverse(o => { if (!o.userData.motor) sala.solida(o); }); // capítulo que pôs a sala direto na cena
  const e = cap.entrada || { x: 0, y: 0, z: 0, rotY: 0 }; motor.jogador.teleporta(e.x, e.y || 0, e.z, e.rotY || 0);
  const lista = D.rede?.jogadores?.() || [], i = lista.findIndex(j => j.id === meuId()); if (i > 0) { const a = i * 1.257; colisor.anda(jog.pos, Math.cos(a) * 0.55, Math.sin(a) * 0.55, ALTO); } // grupo não nasce empilhado
  jog.olhar = 0; ajustaSombras(); luzes[0].target.position.copy(jog.pos); medidor.soma = medidor.n = 0; medidor.espera = agora() + 2500; renderer.shadowMap.needsUpdate = true;
  poeCamera(0); protege('lotes', () => { lotes.monta(); novasN = lotes.novas(); novasEm = agora() + 2000; }); abrindo = true; ajustaTela(); await prepara(); if (motor.capitulo !== cap) return motor.montagem; if (!travas.has('tela')) abriu(); // com a tela de carregando por cima, o desenho espera motor.solta('tela')
  sincroniza(); emite('capitulo', cap.id); return motor.montagem;
}

// ─── motor público ───────────────────────────────────────────────────────────────────────
const registra = (lista, r) => { lista().push(r); return { tira() { const l = lista(), i = l.indexOf(r); if (i >= 0) l.splice(i, 1); } }; };
const jogador = {
  pos: jog.pos, get rotY() { return jog.rotY; }, set rotY(v) { jog.rotY = +v || 0; }, get olhar() { return jog.olhar; }, set olhar(v) { jog.olhar = lim(+v || 0, -1.5, 1.5); },
  get travado() { return travado(); }, get agachado() { return jog.agachado; }, set agachado(v) { jog.querAgachar = !!v; }, get correndo() { return jog.correndo; }, get andando() { return jog.andando; }, get pose() { return poseAtual(); }, set pose(p) { jog.pose = POSES.includes(p) ? p : null; },
  teleporta(x, y, z, rotY) { jog.pos.set(x, y || 0, z); jog.vel.set(0, 0, 0); jog.vy = 0; if (Number.isFinite(rotY)) jog.rotY = rotY; colisor.bom = null; colisor.acha(jog.pos); jog.yCam = jog.pos.y; proxMira = 0; },
};
export const motor = {
  THREE, cena, camera, jogador, tempo: 0, capitulo: null, montagem: null, sala: null, temLanterna: true, prendePonteiro: true,
  get renderer() { return renderer; }, get canvas() { return canvas; }, get fps() { return Math.round(medidor.fps); }, get nivelQualidade() { return nivel; }, get focado() { return !!foco; }, get inspecionando() { return !!inspec; }, get mirando() { return alvo ? { objeto: alvo.reg.obj, texto: alvo.frase } : null; },
  iniciar(cv, deps = {}) {
    Object.assign(D, deps);
    if (!canvas) {
      canvas = cv; canvas.style.touchAction = 'none'; canvas.style.outline = 'none';
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
      { const s = renderer.shadowMap, f = s.render; s.render = function (...a) { lotes.sombra(true); try { return f.apply(this, a); } finally { lotes.sombra(false); } }; }
      { const compila = renderer.compile.bind(renderer); renderer.compile = (...a) => { preparaRT(); const t = renderer.getRenderTarget(); renderer.setRenderTarget(quadroRT); try { return compila(...a); } finally { renderer.setRenderTarget(t); } }; } // compila já para a imagem em que a cena será desenhada
      clima(); criaHud();
      motor.qualidade = ajustes.qualidade; toque.ligado = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
      canvas.addEventListener('pointerdown', desce); canvas.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, sobe);
      canvas.addEventListener('pointerleave', () => { cursor.dentro = false; }); canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
      canvas.addEventListener('wheel', e => { e.preventDefault(); const f = Math.exp(lim(e.deltaY, -120, 120) * 0.0014); if (inspec) inspec.zoom(f); else if (foto) foto.zoom = lim(foto.zoom / f, 1, 3.2); }, { passive: false });
      addEventListener('pointerup', e => { if (e.button === 0) paraUso(); }); document.addEventListener('mousemove', e => { if (preso && !travado() && !tomada) gira(e.movementX, e.movementY); });
      document.addEventListener('pointerlockchange', aoTrocarPreso); document.addEventListener('pointerlockerror', () => { arrasta = true; });
      addEventListener('keydown', teclaDesce); addEventListener('keyup', teclaSobe); addEventListener('blur', soltaTudo); document.addEventListener('visibilitychange', () => { if (document.hidden) soltaTudo(); ultimo = 0; medidor.espera = agora() + 1500; });
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); console.warn('[motor] vídeo interrompido, tentando voltar'); }); setInterval(() => { if (agora() - enviouEm > 250) envia(); }, 250); setInterval(() => protege('medo', vigia), 200); requestAnimationFrame(quadro);
    }
    const arq = { estado: './estado.js', rede: './rede.js', pecas: './pecas/index.js', audio: './audio.js', ui: './ui.js', caderno: './caderno.js', filme: './filme.js' };
    return motor.pronto = Promise.all(Object.entries(arq).map(async ([k, a]) => {
      if (D[k] || k in deps) return; try { const m = await import(a); D[k] = k === 'pecas' ? m : m[k]; if (k === 'filme' && !D.cena3d) D.cena3d = m.cena3d || m.filme; } catch (e) { console.warn('[motor] sem ' + a, e?.message); }
    })).then(() => {
      if (D.rede?.on && !D.ligada) { D.ligada = true; D.rede.on('pos', chegaPos); D.rede.on('peca', chegaPeca); D.rede.on('marca', (d, de) => { if (de === meuId()) return; const p = d?.p; if (Array.isArray(p) && p.length === 3 && p.every(n => Number.isFinite(n) && Math.abs(n) < 500) && d.c === idCap() && amigos.has(de)) poeMarca(V(...p), de); }); D.rede.on('medo', (d, de) => { if (de !== meuId() && d?.k === 'sumiu' && typeof d.id === 'string' && d.id.length <= 60 && d.c === idCap()) for (const v of [...vultos]) if (v.id === d.id) v.some(de, false); }); D.rede.on('@jogadores', () => protege('jogadores', sincroniza)); protege('jogadores', sincroniza); }
      return motor;
    });
  },
  carregar(cap) { const f = fila.catch(() => {}).then(() => motor.pronto).then(() => carrega(cap)); fila = f; return f; },
  descarregar() { return motor.carregar(null); }, prepara: () => motor.capitulo ? prepara() : Promise.resolve(),
  on(nome, fn) { (ouvintes[nome] ??= []).push(fn); const d = () => { const i = ouvintes[nome].indexOf(fn); if (i >= 0) ouvintes[nome].splice(i, 1); }; if (montando) doCapitulo.push(d); return d; },
  trava(m = 'geral') { const antes = travas.size; travas.add(m); if (!antes) mudaTrava(); }, solta(m = 'geral') { if (m === 'tela') abriu(); if (travas.delete(m) && !travas.size) { soltouEm = agora(); mudaTrava(); } },
  interage(obj, o = {}) { return registra(() => interativos, { ...o, texto: o.texto ?? (o.item ? 'Pegar' : 'Usar'), usa: o.usa, dist: o.dist || 2.2, obj }); },
  clicavel(obj, fn, o = {}) { return registra(() => pecinhas, { obj, fn, quando: o.quando }); },
  arrastavel(obj, o = {}) { return registra(() => pecinhas, { obj, aoPegar: o.aoPegar, aoMover: o.aoMover, aoSoltar: o.aoSoltar, plano: o.plano, quando: o.quando }); },
  pecaViva, noInstante,
  clima(o = {}, ms = montando || !motor.capitulo ? 0 : 1500) { clima(o, ms, false); }, medo,
  ajusta(a = {}) {
    const m = { inverterY: 'inverteY' }; if (['forte', 'suave', 'desligado'].includes(a.retro)) ajustes.retro = a.retro; if (typeof a.reduzTremor === 'boolean') ajustes.reduzTremor = a.reduzTremor;
    for (const k of ['sensibilidade', 'inverteY', 'inverterY', 'fov', 'balanco']) if (a[k] !== undefined) motor[m[k] || k] = a[k]; if (a.qualidade && a.qualidade !== ajustes.qualidade) motor.qualidade = a.qualidade; guarda();
  },
  get ajustes() { return { ...ajustes }; },
  foco: abreFoco, saiFoco() { foco?.sai(); }, inspeciona: abreInspecao, fechaInspecao() { inspec?.fecha(); },
  fotografa, modoFoto(o = {}) { if (foto) saiFoto(); if (inspec) inspec.fecha(); const f = foto = { ...o, zoom: 1 }; return { sai() { if (foto === f) saiFoto(); }, get zoom() { return f.zoom; }, set zoom(z) { f.zoom = lim(z, 1, 3.2); } }; },
  marca(p) { if (agora() - ultimaMarca < 400 || !motor.capitulo) return; if (!p) { raio.setFromCamera(new THREE.Vector2(0, 0), camera); p = primeiro(30)?.point; } if (!p) return; ultimaMarca = agora(); p = vetor(p); poeMarca(p, meuId()); protege('rede', () => D.rede?.diz?.('marca', { p: p.toArray().map(n => Math.round(n * 100) / 100), c: idCap() })); },
  get lanterna() { return lanternaLigada && motor.temLanterna; }, set lanterna(v) { lanternaLigada = !!v; },
  tomaCamera(q = 'filme') { if (!tomada) { soltaTudo(); tomada = q; } }, devolveCamera(q = 'filme') { if (tomada === q) { tomada = null; soltouEm = agora(); } }, mostraCena(c, cam) { outra = c ? { cena: c, camera: cam || camera } : null; if (outra) soltaTudo(); },
  anima(ms, fn, aoFim) { const a = { ms: Math.max(ms, 1), k: 0, fn, aoFim, para() { const i = animacoes.indexOf(a); if (i >= 0) animacoes.splice(i, 1); } }; animacoes.push(a); return a; },
  livre: (x, z, y = 0) => colisor.livre(x, z, y, ALTO),
  get qualidade() { return ajustes.qualidade; }, set qualidade(q) { if (!['auto', 'alta', 'media', 'baixa'].includes(q)) return; ajustes.qualidade = q; guarda(); medidor.teto = 0; aplicaNivel({ auto: 1, alta: 0, media: 2, baixa: 5 }[q]); },
  get sensibilidade() { return ajustes.sensibilidade; }, set sensibilidade(v) { ajustes.sensibilidade = lim(+v || 1, 0.2, 3); guarda(); }, get fov() { return ajustes.fov; }, set fov(v) { ajustes.fov = lim(+v || 72, 55, 95); guarda(); },
  get inverteY() { return ajustes.inverteY; }, set inverteY(v) { ajustes.inverteY = !!v; guarda(); }, get balanco() { return ajustes.balanco; }, set balanco(v) { ajustes.balanco = !!v; guarda(); },
  _teste: { vivo: medoVivo, rt: () => ({ cena: [quadroRT.width, quadroRT.height], tela: [canvas.width, canvas.height], bloco: U.uBloco.value }), passa, teclas, jog, get colisor() { return colisor; }, amigos, procura, medeQualidade, medidor, lotes }, // só para a sala de teste
};
