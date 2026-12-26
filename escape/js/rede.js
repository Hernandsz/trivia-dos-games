/*
 rede.js: sala online de 1 a 6 jogadores, sem servidor próprio.
 Mensagens passam por dois servidores públicos MQTT ao mesmo tempo (cifradas) e, quando dá, por WebRTC direto.
 Caminho de cada mensagem: ligação direta; sem ela, um colega repassa (melhor rota medida, sem laço); servidor público só em último caso.

 API  (import { rede } from './rede.js')
   await rede.criar(nome)          -> código de 5 letras. Quem cria é o anfitrião.
   await rede.entrar(codigo,nome)  -> só termina com a partida já carregada em `estado`. No máximo 40 s, nunca fica eterno.
                                      Quem já estava nessa sala e volta (recarregou) mantém id, cor e lugar.
                                      Se todos saíram, quem volta reabre a sala com a partida salva neste navegador.
   await rede.solo(nome)           -> joga sem rede, com a mesma API (você é o anfitrião).
   rede.sair()                     -> sai de vez (os itens voltam para o grupo na hora).
     criar/entrar rejeitam com ErroRede: e.message em português pronto para mostrar, e.codigo =
     'codigo' | 'internet' | 'sala' | 'cheia' | 'partida' | 'navegador' | 'cancelado'
   rede.eu           meu id (vale depois de criar/entrar/solo; o mesmo após recarregar)
   rede.anfitriao    true se sou o anfitrião       rede.idAnfitriao   id dele
   rede.codigo       código da sala ou ''          rede.dentro        true se estou numa sala (ou solo)
   rede.jogadores()  -> [{id,nome,cor:'#rrggbb',vivo,anf}] por ordem de chegada, incluindo eu.
                     vivo:false = caiu há pouco e ainda pode voltar; some da lista após 45 s.
   rede.conexao()    -> {estado:'fora'|'conectando'|'entrando'|'ligado'|'reconectando', texto, diretos, porColega, total, servidores, motivo?}
   rede.diz(tipo,dados)       confiável e em ordem, para todos os OUTROS (quem envia não recebe a própria mensagem)
   rede.dizA(id,tipo,dados)   confiável e em ordem, só para um (se for eu mesmo, chega na hora)
       Até 400 mil caracteres de JSON. Acima de 12 mil vai fatiado por uma fila separada: não trava as pequenas,
       mas pode chegar depois de uma pequena enviada mais tarde. Devolvem false se não couber ou se estiver fora de sala.
   rede.ocupa(ms)             avisa que esta página vai ficar parada (abrindo sala, até 15 s): ninguém a dá como caída nem troca o anfitrião.
                              ocupa(0) encerra. O motor já chama; se a pessoa cair nesse meio-tempo, a troca só espera o prazo.
   rede.rapido(tipo,dados)    sem garantia, para os outros; só o mais novo de cada tipo importa (posição). Pequeno (até 4 mil).
       Fila cheia: a mensagem é jogada fora. Pelo servidor vai agrupado, e a cadência cai sozinha se ele atrasar.
   rede.qualidade()  -> [{id,nome,rota:'direta'|'colega'|'servidor'|'sem',via:nome|null,ms (ida e volta),perda (0..1),nota:'boa'|'media'|'ruim'|'sem'}]
   rede.diagnostico() -> texto pronto para copiar, sem nome, id, código da sala nem IP (as pessoas viram J1, J2…)
   rede.on(tipo,(dados,deId)=>{}) -> função que desliga
       Nomes de tipo não podem começar com '@' (reservado). Texto vindo da rede não é confiável: valide.
   Eventos locais:
     '@jogadores' (jogadores)       lista mudou
     '@entrou'    (jogador)         alguém entrou, voltou recarregado ou voltou após sumir: hora de reenviar a ele o que for seu
                                    (para quem acabou de entrar, dispara uma vez por pessoa que já estava)
     '@saiu'      (jogador)
     '@anfitriao' (souEu, id)
     '@conexao'   (igual a conexao())
   criaRede(opcoes) cria instâncias separadas (usado nos testes).

 Garantias: um anfitrião que perde o servidor por 4 s para de mandar sozinho; os outros só elegem um novo após 6,5 s de
 silêncio e de ver a própria candidatura voltar do servidor. Se mesmo assim dois mandarem por um instante (rede muito ruim),
 um cede e todos adotam o mesmo estado. Saída avisada (fechar ou recarregar) troca em menos de 1 s.
 Privacidade: conteúdo cifrado (AES-GCM) com chave derivada do código (PBKDF2); o nome do tópico também é derivado, então o código não
 aparece no servidor. O código é curto: protege de curiosos, não de um ataque dedicado. Nada sensível deve ir na rede.
*/

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // sem I, L e O, que confundem
const CORES = ['#e8a13c', '#4fa8d8', '#7fbf5a', '#d8607a', '#a987e0', '#e6dc7a'];
const MAX = 6, PULSO = 1000, FIRME = 4000, SEM_ANF = 6500, CAIU = 10000, FORA = 45000;
const FATIA = 8000, LIMITE = 400000, VAZAO = 50000; // bytes por segundo de foto pelo servidor
const STUN = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478', 'stun:stun.nextcloud.com:443', 'stun:global.stun.twilio.com:3478'];
const TENTA = [0, 1500, 4000, 8000, 15000, 30000]; // pausa antes de cada nova tentativa de ligação direta; nunca desiste
const PASSA_MANDATO = false; // passagem do mandato por qualidade: só ligar depois que `ruim.mjs mandato` passar
const LINK_VIVO = 1600, PEQUENO = 1100; // cabe num pacote só
const SERVIDORES = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const PREFIXO = 'fuga-cooperativa/v1/';
const MQTT = ['https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js', 'https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js'];
const MQTT_SRI = 'sha384-u4uqeACkFcoKl57rBQJHVGDd1pqhW4w8X3WjTu1ZksPdxoLqdt34jpoNkJisE25W';
const ERROS = {
  codigo: 'Esse código não parece certo. São 5 letras, sem I, L nem O.',
  internet: 'Não consegui falar com o servidor do jogo. Confira a internet ou troque de rede (Wi-Fi ou 4G) e tente de novo.',
  sala: 'Ninguém respondeu nessa sala. Confira o código e veja se quem criou está com o jogo aberto.',
  cheia: 'Essa sala já está com 6 jogadores.',
  partida: 'A sala respondeu, mas a partida não chegou inteira. Tente entrar de novo.',
  navegador: 'Este navegador não permite a conexão segura do jogo. Abra pelo endereço https em um navegador atualizado.',
  cancelado: 'Entrada cancelada.',
  aba: 'Você abriu esta sala em outra aba. Esta aqui foi desligada.',
};
export class ErroRede extends Error {
  constructor(codigo) { super(ERROS[codigo] || ERROS.internet); this.name = 'ErroRede'; this.codigo = codigo; }
}

const acaso = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; };
const novoId = n => Array.from(acaso(n), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join('');
const idOk = x => typeof x === 'string' && /^[a-z0-9]{4,24}$/.test(x);
const limpaNome = x => (String(x ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 16)) || 'Jogador';

// ---- peças trocáveis nos testes ----
async function cifraPadrao(codigo) {
  if (!globalThis.crypto?.subtle) throw new ErroRede('navegador');
  const T = new TextEncoder(), D = new TextDecoder();
  const base = await crypto.subtle.importKey('raw', T.encode(codigo), 'PBKDF2', false, ['deriveBits']);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: T.encode(PREFIXO), iterations: 200000 }, base, 384));
  const chave = await crypto.subtle.importKey('raw', b.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return {
    topico: PREFIXO + Array.from(b.slice(0, 16), x => x.toString(16).padStart(2, '0')).join(''),
    async fecha(s) { const iv = acaso(12), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, T.encode(s))), r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return r; },
    async abre(u) { return D.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, chave, u.subarray(12))); },
  };
}
let mqttPronto = null;
function carregaMqtt() {
  if (globalThis.mqtt?.connect) return Promise.resolve(globalThis.mqtt);
  const tenta = src => new Promise((ok, ruim) => {
    const s = document.createElement('script'); s.src = src; s.integrity = MQTT_SRI; s.crossOrigin = 'anonymous';
    const t = setTimeout(ruim, 8000);
    s.onload = () => { clearTimeout(t); globalThis.mqtt?.connect ? ok(globalThis.mqtt) : ruim(); };
    s.onerror = () => { clearTimeout(t); ruim(); };
    document.head.append(s);
  });
  return mqttPronto ??= tenta(MQTT[0]).catch(() => tenta(MQTT[1])).catch(() => { mqttPronto = null; throw new ErroRede('internet'); });
}
// Cada ligação: abre(topico,{liga,cai,chega}) -> {publica(bytes),fecha(),pronta}
async function ligacoesPadrao() {
  const m = await carregaMqtt();
  return SERVIDORES.map(url => ({
    abre(topico, { liga, chega }) {
      const c = m.connect(url, { clientId: 'fuga' + novoId(14), clean: true, connectTimeout: 8000, reconnectPeriod: 1500, keepalive: 20, queueQoSZero: false, resubscribe: false });
      const eu = { pronta: false, publica(b) { if (eu.pronta && c.connected) try { c.publish(topico, b, { qos: 0 }); } catch { /* reenvio cuida */ } },
        // Fechando a página a biblioteca não chega a enviar: escreve o pacote MQTT direto no WebSocket
        jaPublica(b) { try { const w = c.stream?.socket, t = new TextEncoder().encode(topico), tam = []; let n = 2 + t.length + b.length; do { tam.push((n % 128) | (n > 127 ? 128 : 0)); n = n >> 7; } while (n); if (w?.readyState === 1) w.send(new Uint8Array([0x30, ...tam, t.length >> 8, t.length & 255, ...t, ...b])); else eu.publica(b); } catch { /* o prazo de silêncio cuida */ } },
        fila: () => c.stream?.socket?.bufferedAmount || 0,
        fecha() { eu.pronta = false; try { c.end(true); } catch { /* já fechada */ } } };
      c.on('connect', () => c.subscribe(topico, { qos: 0 }, (e, g) => { if (!e && !(g?.[0]?.qos > 2)) { eu.pronta = true; liga(); } }));
      c.on('close', () => { eu.pronta = false; });
      c.on('message', (_, b) => chega(b));
      c.on('error', () => {});
      return eu;
    },
  }));
}
// O relógio mora num Worker: em aba escondida o navegador atrasa os timers comuns.
function tiquePadrao(fn) {
  try {
    const url = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }));
    const w = new Worker(url); let vivo = false; w.onmessage = () => { vivo = true; fn(); };
    const r = setInterval(() => { if (!vivo) fn(); }, 200); setTimeout(() => URL.revokeObjectURL(url), 5000);
    return () => { w.terminate(); clearInterval(r); };
  } catch { const r = setInterval(fn, 50); return () => clearInterval(r); }
}
const guarda = nome => ({
  le(k) { try { return globalThis[nome]?.getItem(k) ?? null; } catch { return null; } },
  grava(k, v) { try { globalThis[nome]?.setItem(k, v); return true; } catch { return false; } },
  apaga(k) { try { globalThis[nome]?.removeItem(k); } catch { /* sem armazenamento */ } },
});
// Mesma pessoa = mesmo id após recarregar; duas abas do mesmo navegador = ids diferentes.
let minhaId = null;
const identidadePadrao = () => minhaId ??= achaId();
async function achaId() {
  const S = guarda('sessionStorage'), L = guarda('localStorage');
  const prende = id => new Promise(r => {
    if (!navigator.locks) return r(true);
    navigator.locks.request('fuga.id.' + id, { ifAvailable: true }, l => { r(!!l); return l ? new Promise(() => {}) : undefined; }).catch(() => r(true));
  });
  let lista = []; try { lista = JSON.parse(L.le('fuga.ids') || '[]').filter(idOk); } catch { /* recomeça */ }
  const daAba = S.le('fuga.id');
  if (idOk(daAba)) for (let i = 0; i < 8; i++) { if (await prende(daAba)) return daAba; await new Promise(r => setTimeout(r, 150)); } // a página velha ainda está fechando
  for (const id of lista) if (id !== daAba && await prende(id)) { S.grava('fuga.id', id); return id; }
  const id = novoId(8); await prende(id); S.grava('fuga.id', id); L.grava('fuga.ids', JSON.stringify([...lista, id].slice(-6))); return id;
}

export function criaRede(op = {}) {
  const ag = op.agora || Date.now, cifraDe = op.cifra || cifraPadrao, ligacoesDe = op.ligacoes || ligacoesPadrao;
  const tiqueDe = op.tique || tiquePadrao, identidade = op.identidade || identidadePadrao, disco = op.disco || guarda('localStorage');
  const PC = op.RTC === undefined ? globalThis.RTCPeerConnection : op.RTC;
  const ouvintes = new Map();
  // `estado` se pendura aqui
  const gancho = { extra: null, ouveExtra: null, versaoSalva: null, prepara: null, podeCeder: null, passe: null, diag: null };

  let fase = 'fora', corrida = 0, solo = false, eu = '', ss = '', nome = '', codigo = '', motivo = '';
  let cifra = null, links = [], fabrica = [], seq = 0, paraTique = null;
  let t = 0, anf = null, retomada = false, lista = new Map(), antes = new Map(), pares = new Map();
  let eco = 0, pulsoEm = 0, pulsaJa = false, ouviAnf = 0, anfSaiu = false, semDesde = 0, cand = null, calado = 0;
  let entrada = null, tchau = null, rapidos = new Map(), balde = VAZAO, baldeEm = 0, rtcEm = 0, ultCon = '', prontoEm = 0, tiqueEm = 0, ocupadoAte = 0, vizinho = false, rival = false, oiEm = 0;
  let rotas = new Map(), rotaEm = 0, pingEm = 0, candEm = 0, conEm = 0, raj = 150, rajEm = 0, cedendo = null, ruimDesde = 0, perdiEm = 0, esperaAte = 0, anfDesde = 0, avaliaEm = 0, inicio = 0, diario = [], cont = {}, contEm = 0;
  const anotaDiag = x => { diario.push([ag(), x]); if (diario.length > 60) diario.shift(); };
  const conta = (k, n = 1) => { cont[k] = (cont[k] || 0) + n; };

  // ---- eventos ----
  const on = (tipo, fn) => { let s = ouvintes.get(tipo); if (!s) ouvintes.set(tipo, s = new Set()); s.add(fn); return () => s.delete(fn); };
  const avisa = (tipo, ...a) => { for (const f of [...(ouvintes.get(tipo) || [])]) try { f(...a); } catch (e) { console.error('[rede]', tipo, e); } };

  // ---- pares e filas confiáveis ----
  const novaFila = g => ({ g, prox: 1, itens: [] });
  const novoRx = () => ({ g: 0, esp: 1, buf: new Map() });
  function par(id, s) {
    let p = pares.get(id);
    if (p && p.ss >= s) return p;
    if (p) fechaPc(p);
    p = { id, ss: s, visto: ag(), ouviu: 0, vistos: new Set(), teto: 0, pulsoN: 0, tx: [novaFila(1), novaFila(1)], rx: [novoRx(), novoRx()], deve: false, junta: null, rap: new Map(), extra: null, sv: null, viz: {}, vizEm: 0, pc: null, r: null, c: null, dirEm: 0, tent: 0, pcEm: -1e9, marca: '', abriu: false, reini: 0, reiniEm: 0, cands: [], candRx: [], g: 0, gRx: null, gN: [], rtt: 0, rttMin: 0, perda: 0, perdaDele: 0, jan: 4, tipos: {} };
    pares.set(id, p); return p;
  }
  const outros = (min = 1) => [...lista.values()].filter(j => j.id !== eu && j.st >= min);
  const direto = p => p.r?.readyState === 'open' && p.c?.readyState === 'open' && ag() - p.dirEm < LINK_VIVO;
  const quadro = o => ({ i: eu, s: ss, n: ++seq, ...o });
  // Servidor público: último recurso. `quais` = lista de ligações; sem ela, vai pelas duas.
  function publica(o, quais) {
    if (!cifra || !links.length) return;
    const c = corrida, L = quais || links; conta('srv'); cifra.fecha(JSON.stringify(o)).then(b => { if (c === corrida || o.k === 't') for (const l of L) l?.publica(b); }).catch(() => {});
  }
  const manda1 = (canal, txt, teto = 1e6) => { if (canal?.readyState !== 'open' || canal.bufferedAmount > teto) return false; try { canal.send(txt); return true; } catch { return false; } };

  // ---- malha: quem não se liga direto passa por um colega ----
  // Caminho escolhido na origem, então não há laço. Quadro repassado: ">caminho;caminho|{json}", caminho = ids até o destino; vazio = é para você.
  const custo = (ms, perda) => ms / 2 + perda * 400 + 12;
  function vizinhos(id) { // [id, custo] de cada ligação direta viva de alguém
    const n = ag(); if (id === eu) return [...pares.values()].filter(p => lista.get(p.id)?.st && direto(p)).map(p => [p.id, custo(p.rtt || 150, Math.max(p.perda, p.perdaDele))]);
    const p = pares.get(id); if (!p || n - p.vizEm > 4000) return [];
    return Object.entries(p.viz).filter(([k]) => lista.get(k)?.st).map(([k, x]) => [k, custo(x[0], x[1])]);
  }
  function caminhos(origem) {
    const D = new Map([[origem, [0, []]]]), feito = new Set();
    for (;;) {
      let m = null; for (const [k, x] of D) if (!feito.has(k) && (m === null || x[0] < D.get(m)[0])) m = k;
      if (m === null) break; feito.add(m); const [c, R] = D.get(m); if (R.length >= 4) continue;
      for (const [k, w] of vizinhos(m)) if (!feito.has(k) && c + w < (D.get(k)?.[0] ?? Infinity)) D.set(k, [c + w, [...R, k]]);
    }
    D.delete(origem); return D;
  }
  function refazRotas(n) {
    rotaEm = n; const D = caminhos(eu);
    for (const [id, R] of rotas) { // só troca de caminho se o novo for bem melhor, para não ficar pulando
      const x = D.get(id), p = pares.get(R[0]); if (!x || !p || !direto(p) || x[1].join() === R.join()) continue;
      let c = 0, de = eu; for (const k of R) { const w = vizinhos(de).find(v => v[0] === k); if (!w) { c = Infinity; break; } c += w[1]; de = k; }
      if (x[0] > c * .75) D.set(id, [c, R]);
    }
    const novo = new Map([...D].map(([k, x]) => [k, x[1]]));
    for (const j of outros()) { const a = rotas.get(j.id), b = novo.get(j.id), x = b ? b.length === 1 ? 'direta' : 'por colega' : 'servidor', y = a ? a.length === 1 ? 'direta' : 'por colega' : 'servidor'; if (x !== y) anotaDiag(`J${j.ord}: rota ${y} -> ${x}`); }
    rotas = novo;
  }
  const rotaMs = p => { const R = rotas.get(p.id); if (!R) return srvMs() + 100; let ms = 0, de = eu; for (const k of R) { ms += de === eu ? pares.get(k)?.rtt || 150 : pares.get(de)?.viz[k]?.[0] || 150; de = k; } return ms; };
  const rotaPerda = p => { let x = 0, de = eu; for (const k of rotas.get(p.id) || []) { const y = de === eu ? Math.max(pares.get(k)?.perda || 0, pares.get(k)?.perdaDele || 0) : pares.get(de)?.viz[k]?.[1] || 0; x = 1 - (1 - x) * (1 - y); de = k; } return x; };
  const srvMs = () => { const L = links.filter(l => l.pronta && l.ms); return L.length ? Math.min(...L.map(l => l.ms)) * 2 : 700; };
  // Manda o mesmo quadro a vários; devolve quem ficou sem caminho
  function pelaMalha(P, nomeCanal, txt, teto) {
    const G = new Map(), resto = [];
    for (const p of P) { const R = rotas.get(p.id) || (direto(p) ? [p.id] : null), h = R && pares.get(R[0]); if (!h || !direto(h)) { resto.push(p); continue; } if (!G.has(h)) G.set(h, []); G.get(h).push([p, R.slice(1).join(',')]); }
    for (const [h, L] of G) { conta('malha'); if (!manda1(h[nomeCanal], L.length === 1 && !L[0][1] ? txt : '>' + L.map(x => x[1]).join(';') + '|' + txt, teto)) for (const x of L) resto.push(x[0]); }
    return resto;
  }
  function doCanal(h, nomeCanal, txt) {
    h.dirEm = ag(); if (txt[0] !== '>') return chega(txt, h);
    const i = txt.indexOf('|'); if (i < 0 || i > 400) return; const corpo = txt.slice(i + 1), G = new Map(); let meu = false;
    for (const c of txt.slice(1, i).split(';').slice(0, 8)) { if (!c) { meu = true; continue; } const [k, ...R] = c.split(','); if (R.length > 4 || k === h.id) continue; if (!G.has(k)) G.set(k, []); G.get(k).push(R.join(',')); }
    for (const [k, L] of G) { const p = pares.get(k); if (p && direto(p)) { conta('repasse'); manda1(p[nomeCanal], L.length === 1 && !L[0] ? corpo : '>' + L.join(';') + '|' + corpo, nomeCanal === 'r' ? 65536 : 524288); } }
    if (meu) chega(corpo, h);
  }
  const espalha = o => { publica(o); pelaMalha(outros().map(j => pares.get(j.id)).filter(Boolean), 'r', JSON.stringify(o)); };

  // Envia um item a vários destinos num quadro só. Pequenos vão pelo canal sem fila; quem confirma e repete somos nós.
  function despacha(item, f, destinos, reforca) {
    const n = ag(), q = {}, P = []; for (const [p, e] of destinos) { e.quando = n; e.tent++; q[p.ss] = [p.tx[f].g, e.q]; P.push(p); }
    const o = quadro({ k: 'c', f, q, t: item.t, d: item.d }), txt = JSON.stringify(o), resto = pelaMalha(P, f || txt.length > PEQUENO ? 'c' : 'r', txt, 524288);
    if (resto.length || reforca) publica(o, f ? umServidor(resto) : null);
  }
  // O servidor mais rápido que alcança todos os destinos; se nenhum serve a todos, os dois
  function umServidor(P) { const L = links.filter((l, i) => l.pronta && P.every(p => !p.sv || p.sv[0] >> i & 1)).sort((a, b) => (a.ms || 999) - (b.ms || 999)); return L.length ? [L[0]] : null; }
  function enfileira(ids, tipo, dados) {
    if (fase !== 'dentro') return false;
    let s; try { s = JSON.stringify(dados ?? null); } catch { return false; }
    if (s.length > LIMITE) { console.error('[rede] mensagem grande demais:', tipo, s.length); return false; }
    const P = ids.map(id => { const j = lista.get(id); return j && j.st > 0 && id !== eu ? par(id, j.ss) : null; }).filter(Boolean);
    if (!P.length) return true;
    const poe = (f, item) => P.map(p => { const e = { q: p.tx[f].prox++, item, quando: 0, tent: 0 }; p.tx[f].itens.push(e); return [p, e]; });
    if (s.length <= FATIA) {
      const item = { t: tipo, d: JSON.parse(s) }, D = poe(0, item);
      const ja = D.filter(([p, e]) => p.tx[0].itens.length <= 64 || p.tx[0].itens.indexOf(e) < 64);
      if (ja.length) despacha(item, 0, ja);
    } else {
      const n = Math.ceil(s.length / FATIA);
      for (let i = 0; i < n; i++) poe(1, { t: tipo, d: [i, n, s.slice(i * FATIA, (i + 1) * FATIA)] });
      escoa();
    }
    for (const p of P) if (p.tx[0].itens.length > 3000 || p.tx[1].itens.length > 600) { zera(p); setTimeout0(() => avisaEntrou(p.id)); }
    return true;
  }
  const setTimeout0 = f => Promise.resolve().then(f);
  const zera = p => { p.tx = p.tx.map(f => novaFila(f.g + 1)); };
  const avisaEntrou = id => { const j = jogadores().find(j => j.id === id); if (j && fase === 'dentro') avisa('@entrou', j); };

  // Fila das fatias: janela curta e vazão limitada quando depende do servidor
  function escoa() {
    const n = ag(); balde = Math.min(VAZAO, balde + (n - baldeEm) * VAZAO / 1000); baldeEm = n;
    const P = outros().map(j => pares.get(j.id)).filter(p => p?.tx[1].itens.length);
    for (const p of P) { // pela malha: janela que cresce com folga e encolhe assim que o atraso sobe
      const h = pares.get(rotas.get(p.id)?.[0]); if (!h || !direto(h)) continue;
      if (h.rtt > h.rttMin * 1.8 + 60) h.jan = Math.max(1, h.jan * .7); else h.jan = Math.min(16, h.jan + .15);
      for (const e of p.tx[1].itens.slice(0, Math.ceil(h.jan))) { if (h.c.bufferedAmount > 24000) break; if (!e.quando || n - e.quando > 2500 + rotaMs(p) * 2) despacha(e.item, 1, [[p, e]]); }
    }
    const S = P.filter(p => !rotas.has(p.id) && n - p.visto < 6000);
    while (balde > 0) {
      let item = null;
      for (const p of S) { const e = p.tx[1].itens.slice(0, 20).find(e => !e.quando || n - e.quando > 3000 + 1000 * Math.min(e.tent, 4)); if (e) { item = e.item; break; } }
      if (!item) break;
      const D = []; for (const p of S) { const e = p.tx[1].itens.slice(0, 20).find(e => e.item === item); if (e && (!e.quando || n - e.quando > 3000)) D.push([p, e]); }
      if (!D.length) break;
      balde -= item.d[2].length + 300; despacha(item, 1, D);
    }
  }
  function reenvia() {
    const n = ag(), grupos = new Map(); let resta = 40;
    for (const j of outros()) {
      const p = pares.get(j.id); if (!p || !p.tx[0].itens.length) continue;
      const malha = rotas.has(p.id), ms = rotaMs(p), base = malha ? ms * 1.3 + 90 : Math.max(600, ms * 1.6), some = malha ? rotaPerda(p) : 0, copias = !malha ? 1 : some < .04 ? 2 : some < .15 ? 3 : 4;
      for (const e of p.tx[0].itens.slice(0, 64)) {
        // Na malha saem de 2 a 4 cópias logo, conforme a perda medida: uma perda isolada não chega a ser notada
        const prazo = !e.quando ? 0 : n - p.ouviu > 2500 ? 1500 : e.tent < copias ? 25 + 25 * e.tent : Math.min(3000, base * 1.6 ** (e.tent - copias));
        if (e.quando && n - e.quando < prazo) continue;
        if (resta-- <= 0) break; if (e.tent >= copias) { e.servidor = true; conta('reenvio'); }
        if (!grupos.has(e.item)) grupos.set(e.item, []); grupos.get(e.item).push([p, e]);
      }
    }
    for (const [item, D] of grupos) despacha(item, 0, D, D.some(([, e]) => e.servidor)); // as cópias rápidas não bastaram: vai também pelo servidor
  }
  const recibos = P => { const a = {}; for (const p of P) if (p.rx[0].g || p.rx[1].g) a[p.ss] = [p.rx[0].g, p.rx[0].esp - 1, p.rx[1].g, p.rx[1].esp - 1]; return a; };
  function confirma() {
    const D = []; for (const p of pares.values()) if (p.deve) { p.deve = false; D.push(p); }
    if (!D.length) return; const o = quadro({ k: 'r', a: recibos(D) }), resto = pelaMalha(D, 'r', JSON.stringify(o)); if (resto.length) publica(o, umServidor(resto));
  }
  // Medida de cada ligação: ida e volta e perda, sem resposta dedicada
  function mede(n) {
    pingEm = n; for (const p of pares.values()) if (p.r?.readyState === 'open') manda1(p.r, JSON.stringify(quadro({ k: 'g', g: ++p.g, e: n, r: p.gRx ? [p.gRx[0], n - p.gRx[1]] : 0, l: p.perda })), 32768);
  }
  function ouveMedida(p, o) {
    const n = ag(); if (Number.isFinite(o.e)) p.gRx = [o.e, n];
    if (Array.isArray(o.r)) { const x = Math.max(1, n - o.r[0] - o.r[1]); if (x < 20000) { p.rtt = p.rtt ? p.rtt * .75 + x * .25 : x; p.rttMin = p.rttMin ? Math.min(x, p.rttMin + .5) : x; } }
    if (Number.isInteger(o.g)) { p.gN = p.gN.filter(x => x > o.g - 24 && x < o.g + 24); p.gN.push(o.g); const L = Math.min(24, Math.max(...p.gN) - Math.min(...p.gN) + 1); p.perda = L >= 6 ? Math.max(0, Math.round((1 - p.gN.length / L) * 100) / 100) : 0; }
    p.perdaDele = Math.min(1, Math.max(0, +o.l || 0));
  }
  function ouveRecibos(p, a) {
    const x = a && typeof a === 'object' && a[ss]; if (!Array.isArray(x)) return;
    for (const f of [0, 1]) if (x[f * 2] === p.tx[f].g) { const I = p.tx[f].itens; let k = 0; while (k < I.length && I[k].q <= x[f * 2 + 1]) k++; if (k) I.splice(0, k); }
  }
  function ouveConfiavel(p, o) {
    const x = o.q?.[ss], f = o.f === 1 ? 1 : 0; if (!Array.isArray(x) || fase !== 'dentro') return;
    const [g, q] = x, R = p.rx[f]; if (!Number.isInteger(g) || !Number.isInteger(q) || g < R.g) return;
    if (g > R.g) { R.g = g; R.esp = 1; R.buf.clear(); if (f) p.junta = null; }
    p.deve = true;
    if (q < R.esp || q > R.esp + 400) return;
    R.buf.set(q, o);
    while (R.buf.has(R.esp)) { const c = corrida, m = R.buf.get(R.esp); R.buf.delete(R.esp++); f ? fatia(p, m) : entrega(p, m.t, m.d); if (c !== corrida) return; }
  }
  function fatia(p, m) {
    const [i, n, x] = Array.isArray(m.d) ? m.d : []; if (typeof x !== 'string' || x.length > FATIA || !(n > 0 && n <= Math.ceil(LIMITE / FATIA))) { p.junta = null; return; }
    if (i === 0) p.junta = []; if (!p.junta || p.junta.length !== i) { p.junta = null; return; }
    p.junta.push(x); if (i !== n - 1) return;
    const s = p.junta.join(''); p.junta = null; let d; try { d = JSON.parse(s); } catch { return; } entrega(p, m.t, d);
  }
  function entrega(p, tipo, d) {
    if (typeof tipo !== 'string' || tipo.length > 60) return;
    if (tipo === '@s') return void sinal(p, d);
    if (tipo === '@p') return passe(p, d);
    // eventos locais não podem ser forjados pela rede; só o que é do `estado` ('@e…:') passa
    if (tipo[0] === '@' && !tipo.startsWith('@e:')) return;
    avisa(tipo, d, p.id);
  }

  // ---- entrada de qualquer quadro (servidor ou direto) ----
  // porta: o par do canal direto por onde veio, ou {srv:ligação}
  function chega(txt, porta) {
    if (fase === 'fora' || fase === 'conectando') return;
    let o; try { o = JSON.parse(txt); } catch { return; }
    if (!o || typeof o !== 'object' || !idOk(o.i) || !idOk(o.s) || !Number.isFinite(o.n)) return;
    if (o.s === ss) { if (o.k === 'p' || o.k === 'o' || o.k === 'd') { eco = Math.max(eco, Math.min(ag(), +o.e || 0)); const l = porta?.srv, x = ag() - o.e; if (l && x >= 0 && x < 20000) l.ms = l.ms ? l.ms * .8 + x * .2 : x; } return; }
    if (o.i === eu) { // outra sessão minha
      if (o.s > ss && (o.k === 'o' || o.k === 'p') && fase === 'dentro') expulsa('aba'); return;
    }
    const v = pares.get(o.i); if (v && o.s < v.ss) return;
    const p = par(o.i, o.s);
    if (p.vistos.has(o.n) || o.n < p.teto - 1500) return;
    p.vistos.add(o.n); if (o.n > p.teto) p.teto = o.n;
    if (p.vistos.size > 3000) for (const x of p.vistos) if (x < p.teto - 1500) p.vistos.delete(x);
    const calou = ag() - p.ouviu; p.visto = p.ouviu = ag();
    if (calou > 700) for (const f of p.tx) for (const e of f.itens) { e.quando = 0; e.tent = Math.min(e.tent, 1); } // voltou: põe tudo em dia já
    if (o.a) ouveRecibos(p, o.a);
    switch (o.k) {
      case 'c': return ouveConfiavel(p, o);
      case 'f': if (fase === 'dentro' && typeof o.t === 'string' && o.t[0] !== '@' && o.n > (p.rap.get(o.t) || 0)) { if (p.rap.size < 100 || p.rap.has(o.t)) p.rap.set(o.t, o.n); avisa(o.t, o.d, p.id); } return;
      case 'F': if (fase === 'dentro' && Array.isArray(o.l)) for (const x of o.l.slice(0, 20)) if (Array.isArray(x) && typeof x[0] === 'string' && x[0][0] !== '@' && x[0].length < 61 && o.n > (p.rap.get(x[0]) || 0) && (p.rap.size < 100 || p.rap.has(x[0]))) { p.rap.set(x[0], o.n); avisa(x[0], x[1], p.id); } return;
      case 'g': return ouveMedida(p, o);
      case 'p': return ouvePulso(p, o);
      case 'o': return ouveOi(p, o);
      case 't': return ouveTchau(p, o);
      case 'n': if (o.para === ss) recusado(o.m === 'cheia' ? 'cheia' : 'sala'); return;
      case 'd': // alguém não ouve o anfitrião e quer assumir
        if (fase !== 'dentro') return;
        if (souAnf()) { pulsaJa = true; return; }
        if (!anfSaiu && (ag() - ouviAnf < 3500 || folga(anf, ag()))) return espalha(quadro({ k: 'v', para: o.s }));
        if (cand && ordem(o.i) < ordem(eu)) { cand = null; calado = ag() + 3000; } return;
      case 'v': if (o.para === ss && cand) { cand = null; calado = ag() + 2500; } return;
    }
  }
  const souAnf = () => anf === eu && fase === 'dentro';
  const ordem = id => lista.get(id)?.ord ?? 999;

  // ---- presença, mandato e eleição ----
  // Mandato novo vence o velho; sala reaberta sozinha perde para uma sala que já estava viva.
  const melhor = (o) => {
    if (anf === null || o.i === anf && o.t >= t) return true;
    if (o.y && !(souAnf() && retomada)) return false;
    if (!o.y && souAnf() && retomada) return true;
    return o.t > t || (o.t === t && o.i < anf);
  };
  function ouvePulso(p, o) {
    if (o.n <= p.pulsoN) return; p.pulsoN = o.n;
    if (!Number.isInteger(o.t) || o.t < 0) return;
    const n = ag(); p.folga = o.z > 0 ? n + Math.min(15000, +o.z) : 0; p.extra = o.x; if (Array.isArray(o.sv)) p.sv = [o.sv[0] | 0, Math.max(0, +o.sv[1] || 0)];
    if (o.l && typeof o.l === 'object') { p.viz = {}; p.vizEm = n; for (const k of Object.keys(o.l).slice(0, 8)) if (idOk(k) && Array.isArray(o.l[k])) p.viz[k] = [Math.max(1, +o.l[k][0] || 150), Math.min(1, Math.max(0, +o.l[k][1] || 0))]; }
    if (o.h !== o.i) { // jogador comum
      vizinho = true; if (fase !== 'dentro') return;
      if (o.t > t && idOk(o.h) && o.h !== eu && !(souAnf() && retomada)) { trocaAnf(o.h, o.t); ouviAnf = n; }
      if (souAnf()) { admite(p, o); gancho.ouveExtra?.(p.id, o.x); }
      return;
    }
    if (!melhor(o)) { if (souAnf()) pulsaJa = true; return; }
    if (!Array.isArray(o.j)) return;
    const L = new Map();
    for (const a of o.j.slice(0, 20)) if (Array.isArray(a) && idOk(a[0]) && idOk(a[1])) L.set(a[0], { id: a[0], ss: a[1], nome: limpaNome(a[2]), cor: CORES[a[3]] ? a[3] : 0, ord: +a[4] || 0, st: a[5] === 2 ? 2 : a[5] === 1 ? 1 : 0 });
    const m = L.get(eu); vizinho = true;
    if (m && m.ss > ss) return expulsa('aba');
    if (fase === 'entrando') { if (!m || m.ss !== ss || !m.st) return; lista = L; dentro('entrou', o.i, o.t); } else {
      lista = L; if (!m || m.ss !== ss) lista.set(eu, { ...(antes.get(eu) || { cor: 0, ord: 99 }), id: eu, ss, nome, st: 2 });
      else m.st = 2;
      trocaAnf(o.i, o.t);
    }
    ouviAnf = n; anfSaiu = false; cand = null; semDesde = 0; compara(); gancho.ouveExtra?.(p.id, o.x);
  }
  function ouveOi(p, o) {
    if (souAnf()) return admite(p, o);
    if (fase === 'dentro' && p.id === anf && !anfSaiu && p.ss > (lista.get(anf)?.ss || '')) { const j = lista.get(anf); if (j) { anfSaiu = true; j.st = 1; compara(); } return; } // o anfitrião recarregou sem conseguir avisar
    if (fase === 'entrando' && Array.isArray(o.v)) { const m = minhaVez(); if (!m || o.v[0] > m[0] || (o.v[0] === m[0] && (o.v[1] > m[1] || (o.v[1] === m[1] && o.i < eu)))) rival = true; }
  }
  function admite(p, o) {
    const j = lista.get(p.id); if (j && p.ss < j.ss) return;
    if (!j || j.ss !== p.ss || !j.st) {
      if (1 + outros().filter(x => x.id !== p.id).length >= MAX) return publica(quadro({ k: 'n', para: p.ss, m: 'cheia' }));
      const usadas = new Set([...lista.values()].filter(x => x.st && x.id !== p.id).map(x => x.cor));
      const cor = j && !usadas.has(j.cor) ? j.cor : Math.max(0, CORES.findIndex((_, i) => !usadas.has(i)));
      lista.set(p.id, { id: p.id, ss: p.ss, nome: limpaNome(o.m), cor, ord: j?.ord ?? 1 + Math.max(0, ...[...lista.values()].map(x => x.ord)), st: 2 });
      if (lista.size > 16) { const v = [...lista.values()].find(x => !x.st); if (v) lista.delete(v.id); }
      retomada = false; pulsaJa = true; compara();
    } else if (j.st !== 2 || j.nome !== limpaNome(o.m)) { j.st = 2; j.nome = limpaNome(o.m); pulsaJa = true; compara(); }
  }
  function ouveTchau(p, o) {
    if (o.n < p.pulsoN || fase !== 'dentro') return; p.pulsoN = o.n; fechaPc(p);
    const j = lista.get(p.id); if (!j || j.ss !== p.ss) return;
    if (p.id === anf) { anfSaiu = true; j.st = o.m === 'sai' ? 0 : 1; compara(); } else if (souAnf()) { j.st = o.m === 'sai' ? 0 : 1; pulsaJa = true; compara(); }
  }
  function trocaAnf(id, mandato) {
    t = mandato; if (anf === id) return; anf = id; cand = null; semDesde = 0; anfSaiu = false; if (id !== eu) retomada = false; anota();
    anfDesde = ag(); cedendo = null; ruimDesde = 0; anotaDiag(`anfitrião: J${lista.get(id)?.ord ?? '?'}${id === eu ? ' (eu)' : ''}`); avisa('@anfitriao', id === eu, id);
  }
  function assume(suave) {
    const velho = lista.get(anf); if (velho && velho.st === 2 && !suave) velho.st = 1;
    const n = ag(); for (const j of outros()) { const p = par(j.id, j.ss); if (j.id !== velho?.id || suave) p.visto = Math.max(p.visto, n - 5000); }
    trocaAnf(eu, t + 1); pulsaJa = true; compara();
  }
  // Passagem combinada: o anfitrião para de mandar, entrega o mandato e só volta (com mandato maior) se ninguém assumir
  function passe(p, d) { if (p.id !== anf || souAnf() || !d || d.t !== t + 1 || !naRede(ag())) return; gancho.passe = d.x ?? null; anotaDiag('recebi o mandato por ter a melhor ligação'); assume(true); gancho.passe = null; }
  function avalia(n) {
    avaliaEm = n; if (!souAnf() || !(op.passaMandato ?? PASSA_MANDATO)) return;
    if (cedendo) { if (n > cedendo.ate) { cedendo = null; t += 2; anfDesde = n; anota(); pulsaJa = true; } return; }
    const V = [eu, ...outros(2).map(j => j.id)]; if (V.length < 2 || V.length <= outros().length || !firme() || n - anfDesde < 30000 || V.some(id => id !== eu && n - pares.get(id).ouviu > 2500)) { ruimDesde = 0; return; }
    const srv = id => (id === eu ? srvMs() / 2 : pares.get(id)?.sv?.[1] || 400), nota = id => { const D = caminhos(id), C = V.filter(x => x !== id).map(x => D.get(x)?.[0] ?? (srv(id) + srv(x)) / 2 + 120); return C.reduce((a, b) => a + b, 0) / C.length + Math.max(...C) * .15; };
    const meu = nota(eu), [melhor, id] = V.filter(x => x !== eu && (pares.get(x).sv?.[0] || 0) > 0).map(x => [nota(x), x]).sort((a, b) => a[0] - b[0])[0] || [Infinity];
    if (!(melhor < meu * .65 && meu - melhor > 60)) { ruimDesde = 0; return; }
    if (!ruimDesde) ruimDesde = n; if (n - ruimDesde < 12000 || !gancho.podeCeder?.(id)) return;
    cedendo = { para: id, ate: n + 4000 }; anotaDiag(`passo o mandato a J${lista.get(id).ord} (${Math.round(meu)} -> ${Math.round(melhor)})`); enfileira([id], '@p', { t: t + 1, x: gancho.podeCeder(id) });
  }
  const folga = (id, n) => n < (pares.get(id)?.folga || 0); // avisou que ia abrir uma sala: silêncio esperado, não é queda
  const naRede = n => n - eco < FIRME;
  // Anfitrião só manda se o servidor devolve o próprio pulso, ou se ouve todo mundo direto.
  function firme() {
    const ok = firmeAgora(), n = ag(); if (!souAnf()) { perdiEm = esperaAte = 0; return false; }
    // Voltou de um sumiço: antes de mandar, dá tempo de ouvir se elegeram outro
    if (!ok) { perdiEm ||= n; return false; } if (perdiEm) { if (n - perdiEm > 1500) esperaAte = n + 1500; perdiEm = 0; } return n >= esperaAte;
  }
  function firmeAgora() {
    if (!souAnf() || cedendo) return false; if (solo) return true;
    const n = ag(), O = outros(); if (!O.length || naRede(n)) return true;
    const V = O.filter(j => j.st === 2); return V.length > 0 && V.every(j => n - (pares.get(j.id)?.ouviu || 0) < FIRME);
  }
  function presencas(n) {
    // Os dois servidores fora: quem ainda ouve todos os outros pela malha pode seguir e até eleger
    const V = outros(2).filter(j => j.id !== anf), malha = !naRede(n) && !links.some(l => l.pronta) && V.length > 0 && V.every(j => n - (pares.get(j.id)?.ouviu || 0) < 2000);
    if (!naRede(n) && !malha) { ouviAnf = n; semDesde = 0; cand = null; if (souAnf() && !firme()) for (const p of pares.values()) p.visto = n; if (!souAnf()) return; }
    if (souAnf()) {
      if (!firme()) return; let mudou = false;
      for (const j of outros()) { const q = n - par(j.id, j.ss).visto, s = q > FORA ? 0 : q > CAIU && !folga(j.id, n) ? 1 : j.st; if (s < j.st) { j.st = s; mudou = true; } }
      if (mudou) { pulsaJa = true; compara(); } return;
    }
    if (!anfSaiu && (n - ouviAnf < SEM_ANF || folga(anf, n))) { semDesde = 0; cand = null; return; }
    if (!semDesde) semDesde = n; if (n < calado) return;
    // só assume quem viu a própria candidatura voltar do servidor: quem acabou de cair não se elege sozinho
    if (cand) { if (n >= cand.fim && (malha || eco >= cand.ini)) { cand = null; assume(); } else if (n > cand.fim + 3000) cand = null; else if (n - cand.em > 500) { cand.em = n; espalha(quadro({ k: 'd', t: t + 1, e: n })); } return; }
    const fila = [...lista.values()].filter(j => j.id !== anf && j.st === 2 && (j.id === eu || n - (pares.get(j.id)?.ouviu || 0) < 4000)).sort((a, b) => a.ord - b.ord);
    const vez = Math.max(0, fila.findIndex(j => j.id === eu));
    if (n - semDesde >= vez * 1200) { cand = { ini: n, em: n, fim: n + (anfSaiu ? 400 : 800) }; espalha(quadro({ k: 'd', t: t + 1, e: n })); }
  }
  // Compara a lista com a última anunciada e dispara os eventos
  function compara() {
    const novos = [], idos = []; let mudou = lista.size !== antes.size;
    for (const j of lista.values()) {
      const a = antes.get(j.id); if (!a || a.st !== j.st || a.ss !== j.ss || a.nome !== j.nome || a.cor !== j.cor) mudou = true;
      if (j.id !== eu && j.st && (!a?.st || a.ss !== j.ss)) novos.push(j.id);
    }
    for (const a of antes.values()) if (a.st && a.id !== eu && !lista.get(a.id)?.st) idos.push(a);
    antes = new Map([...lista].map(([k, j]) => [k, { ...j }]));
    for (const a of idos) { const p = pares.get(a.id); if (p) { zera(p); fechaPc(p); } avisa('@saiu', { id: a.id, nome: a.nome, cor: CORES[a.cor], vivo: false, anf: false }); }
    for (const id of novos) { const j = lista.get(id); if (j) par(id, j.ss); }
    if (mudou) avisa('@jogadores', jogadores()); for (const id of novos) avisaEntrou(id);
  }
  function pulsa() {
    pulsaJa = false; const n = pulsoEm = ag();
    const o = quadro({ k: 'p', t, ...(n < ocupadoAte ? { z: Math.round(ocupadoAte - n) } : {}), h: anf, m: nome, e: n, a: recibos(pares.values()), x: gancho.extra?.(), l: Object.fromEntries([...pares.values()].filter(direto).map(p => [p.id, [Math.round(p.rtt || 150), Math.max(p.perda, p.perdaDele)]])), sv: [links.reduce((a, l, i) => a | (l.pronta ? 1 << i : 0), 0), Math.round(srvMs() / 2)] });
    if (souAnf()) { if (retomada) o.y = 1; o.j = [...lista.values()].map(j => [j.id, j.ss, j.nome, j.cor, j.ord, j.st]); }
    espalha(o);
    // despedida já cifrada: ao fechar a página não dá tempo de cifrar
    const d = { i: eu, s: ss, n: seq + .5, k: 't', m: 'volta' }, c = corrida; cifra?.fecha(JSON.stringify(d)).then(b => { if (c === corrida) tchau = [b, d]; }).catch(() => {});
  }

  // ---- WebRTC: quem tem o id menor chama. Candidatos vão aos poucos; queda tenta reiniciar o ICE antes de recomeçar ----
  function fechaPc(p) { const pc = p.pc; p.pc = p.c = p.r = null; p.abriu = false; p.reini = 0; p.cands = []; p.candRx = []; p.gRx = null; p.gN = []; p.perda = p.perdaDele = 0; p.rtt = p.rttMin = 0; if (pc) try { pc.close(); } catch { /* já fechado */ } }
  function novoPc(p, marca) {
    fechaPc(p); const pc = new PC({ iceServers: [{ urls: STUN }], iceCandidatePoolSize: 1 }); p.pc = pc; p.marca = marca; p.pcEm = ag(); p.tipos = {};
    pc.ondatachannel = e => { if (p.pc === pc) canal(p, e.channel); };
    pc.onicecandidate = e => { const c = e.candidate; if (p.pc !== pc || !c?.candidate) return; const [, , pr, , ip, , , tp] = c.candidate.split(' '), k = `${tp}/${pr}/${/:/.test(ip) ? 'v6' : /\.local$/.test(ip) ? 'local' : 'v4'}`.toLowerCase(); p.tipos[k] = (p.tipos[k] || 0) + 1; p.cands.push({ candidate: c.candidate, sdpMid: c.sdpMid, sdpMLineIndex: c.sdpMLineIndex, usernameFragment: c.usernameFragment }); };
    pc.onconnectionstatechange = () => { if (p.pc !== pc) return; if (pc.connectionState === 'closed') fechaPc(p); else if (pc.connectionState === 'failed') { if (!p.abriu) { anotaDiag(`J${ordem(p.id)}: ligação direta não passou`); fechaPc(p); } else p.dirEm = 0; } };
    return pc;
  }
  function canal(p, c) {
    if (c.label === 'r') p.r = c; else p.c = c;
    c.onopen = () => { p.dirEm = ag(); rotaEm = 0; pingEm = 0; if (!p.abriu && p.r?.readyState === 'open' && p.c?.readyState === 'open') { p.abriu = true; pulsaJa = true; anotaDiag(`J${ordem(p.id)}: ligação direta aberta em ${((ag() - p.pcEm) / 1000).toFixed(1)} s`); } }; if (c.readyState === 'open') c.onopen();
    c.onmessage = e => { if (typeof e.data === 'string' && e.data.length < 60000 && (p.c === c || p.r === c)) doCanal(p, c.label === 'r' ? 'r' : 'c', e.data); };
    c.onclose = () => { if (p.c === c || p.r === c) { anotaDiag(`J${ordem(p.id)}: ligação direta fechou`); fechaPc(p); rotaEm = 0; } };
  }
  async function chama(p, pc, op) { const o = await pc.createOffer(op); await pc.setLocalDescription(o); if (p.pc === pc) enfileira([p.id], '@s', { t: 'offer', d: pc.localDescription.sdp, m: p.marca }); }
  function liga(n) {
    if (!PC) return;
    for (const j of outros(2)) {
      const p = pares.get(j.id); if (!p || eu > j.id) continue; if (direto(p)) { if (n - p.pcEm > 8000) p.tent = 0; continue; } if (n - p.ouviu > 4000) continue;
      if (p.pc) {
        if (p.abriu) { if (n - p.dirEm < LINK_VIVO + 500 || n - p.reiniEm < 6000) continue; if (p.reini < 2) { p.reini++; p.reiniEm = n; anotaDiag(`J${j.ord}: reinício de ICE`); chama(p, p.pc, { iceRestart: true }).catch(() => fechaPc(p)); continue; } }
        else if (n - p.pcEm < 15000) continue;
        fechaPc(p);
      }
      if (n - p.pcEm < TENTA[Math.min(p.tent, TENTA.length - 1)] + (p.tent ? 5000 : 0)) continue; p.tent++;
      try { const pc = novoPc(p, novoId(6)); canal(p, pc.createDataChannel('c', { ordered: false })); canal(p, pc.createDataChannel('r', { ordered: false, maxRetransmits: 0 })); chama(p, pc).catch(() => {}); } catch { p.pcEm = n; }
    }
  }
  const soltaCandidatos = () => { for (const p of pares.values()) if (p.cands.length && p.pc) enfileira([p.id], '@s', { t: 'cand', m: p.marca, l: p.cands.splice(0, 20) }); };
  async function sinal(p, d) {
    if (!PC || !d || typeof d.m !== 'string' || d.m.length > 12) return;
    try {
      if (d.t === 'cand') { if (Array.isArray(d.l)) { p.candRx.push(...d.l.slice(0, 20).map(c => [d.m, c])); await poeCands(p); } return; }
      if (typeof d.d !== 'string' || d.d.length > 20000) return;
      if (d.t === 'offer' && p.id < eu) { const guardados = p.candRx, pc = p.pc && p.marca === d.m ? p.pc : novoPc(p, d.m); p.candRx = guardados; await pc.setRemoteDescription({ type: 'offer', sdp: d.d }); await pc.setLocalDescription(await pc.createAnswer()); if (p.pc === pc) enfileira([p.id], '@s', { t: 'answer', d: pc.localDescription.sdp, m: d.m }); await poeCands(p); }
      else if (d.t === 'answer' && p.pc && p.marca === d.m && p.pc.signalingState === 'have-local-offer') { await p.pc.setRemoteDescription({ type: 'answer', sdp: d.d }); await poeCands(p); }
    } catch { /* tenta de novo depois; até lá segue por colega ou servidor */ }
  }
  async function poeCands(p) { const pc = p.pc; if (!pc?.remoteDescription) { p.candRx = p.candRx.slice(-60); return; } for (const [m, c] of p.candRx.splice(0)) if (m === p.marca) try { await pc.addIceCandidate(c); } catch { /* candidato que este navegador não usa */ } }
  function redeMudou() { for (const p of pares.values()) { p.tent = 0; p.reiniEm = 0; if (!direto(p)) p.pcEm = Math.min(p.pcEm, ag() - 12000); } } // trocou de Wi-Fi ou voltou a internet

  // ---- servidores ----
  function abreLink(i) {
    const c = corrida, l = fabrica[i].abre(cifra.topico, {
      liga() { if (c !== corrida || links[i] !== l) return; l.em = ag(); prontoEm ||= l.em; oiEm = 0; pulsaJa = true; },
      chega(b) { if (c !== corrida || !b || b.length > 80000) return; l.ouviu = ag(); cifra.abre(b).then(s => { if (c === corrida) chega(s, { srv: l }); }).catch(() => {}); },
    }); l.em = l.ouviu = ag(); links[i] = l;
  }
  function vigiaLinks(n) { // "conectado" mas mudo: recomeça
    links.forEach((l, i) => { if (l.pronta && n - Math.max(l.em, l.ouviu) > 12000) { l.fecha(); abreLink(i); } });
  }

  // ---- entrar e sair ----
  const registro = () => { try { const r = JSON.parse(disco.le('fuga.sala.' + eu) || 'null'); return r && r.c === codigo && ag() - r.q < 432e5 ? r : null; } catch { return null; } };
  function anota() { if (codigo && fase === 'dentro') disco.grava('fuga.sala.' + eu, JSON.stringify({ c: codigo, t, q: ag() })); }
  // Direito de reabrir a sala vazia: só quem já esteve nela, com [mandato, versão] do que tem salvo
  const minhaVez = () => { const e = entrada; if (!e) return null; if (e.vez === undefined) { const r = registro(); e.vez = r ? [r.t, gancho.versaoSalva?.(codigo) || 0] : null; } return e.vez; };
  function dentro(como, quem, mandato) {
    fase = 'dentro'; const n = ag(); ouviAnf = eco = n; semDesde = 0; anfSaiu = false; cand = null; pulsaJa = true; t = mandato; anf = quem; anfDesde = n;
    if (quem === eu) { lista = new Map([[eu, { id: eu, ss, nome, cor: 0, ord: 1, st: 2 }]]); }
    anota(); avisa('@dentro', como); compara(); avisa('@anfitriao', quem === eu, quem);
    const e = entrada; if (!e) return; e.prazo = n + 15000; e.erro = 'partida';
    Promise.resolve(gancho.prepara?.(como)).then(() => { if (entrada === e) { entrada = null; e.ok(codigo); mostraCon(); } });
  }
  function recusado(m) { if (entrada) falha(m); else expulsa(m); }
  function falha(cod) { const e = entrada; entrada = null; fecha(fase === 'dentro'); e?.ruim(new ErroRede(cod)); mostraCon(); }
  function expulsa(m) { if (entrada) return falha(m); motivo = m; fecha(false); mostraCon(); }
  function fecha(despede) {
    const L = links, c = cifra;
    if (despede && !solo && c) { const d = quadro({ k: 't', m: 'sai' }); for (const p of pares.values()) if (p.c?.readyState === 'open') manda1(p.c, JSON.stringify(d)); publica(d); }
    corrida++; for (const p of pares.values()) { const pc = p.pc; p.pc = p.c = p.r = null; if (pc) setTimeout(() => { try { pc.close(); } catch { /* já fechado */ } }, 300); }
    setTimeout(() => L.forEach(l => l.fecha()), 500); const estava = fase === 'dentro';
    links = []; fabrica = []; cifra = null; fase = 'fora'; solo = false; codigo = ''; anf = null; t = 0; retomada = false; pares = new Map(); lista = new Map(); antes = new Map(); rapidos.clear(); rotas = new Map(); cedendo = null; tchau = null; paraTique?.(); paraTique = null;
    if (estava) avisa('@fora');
  }
  function comeca(n) {
    if (entrada) { const e = entrada; entrada = null; e.ruim(new ErroRede('cancelado')); }
    if (fase !== 'fora') fecha(fase === 'dentro');
    corrida++; motivo = ''; nome = limpaNome(n); seq = 0; prontoEm = 0; tiqueEm = ocupadoAte = 0; vizinho = rival = false; oiEm = 0; eco = 0; balde = VAZAO; baldeEm = ag(); calado = 0; fase = 'conectando'; inicio = contEm = ag(); diario = []; cont = {}; rotas = new Map(); raj = 150; cedendo = null; ruimDesde = 0; mostraCon();
    paraTique = tiqueDe(tique); return corrida;
  }
  const novaSessao = () => { ss = ag().toString(36).padStart(9, '0') + novoId(5); };
  function abre(cod, n, querCriar) {
    const c = comeca(n); codigo = cod;
    return new Promise((ok, ruim) => {
      entrada = { ok, ruim, criar: querCriar, ini: ag(), prazo: ag() + 25000, erro: 'internet' };
      (async () => {
        eu = await identidade(); if (c !== corrida) return; novaSessao();
        const [k, f] = await Promise.all([cifraDe(cod), ligacoesDe()]); if (c !== corrida) return;
        cifra = k; fabrica = f; fase = 'entrando'; entrada.prazo = ag() + 15000; mostraCon(); fabrica.forEach((_, i) => abreLink(i));
      })().catch(e => { if (c === corrida && entrada) falha(e instanceof ErroRede ? e.codigo : 'internet'); });
    });
  }
  function vigiaEntrada(n) {
    const e = entrada; if (!e) return;
    if (fase === 'entrando' && prontoEm) {
      if (e.criar) return dentro('criou', eu, 1);
      if (n - oiEm > 700) { oiEm = n; publica(quadro({ k: 'o', m: nome, e: n, v: minhaVez() || undefined })); }
      const q = n - prontoEm, meu = minhaVez(); e.erro = 'sala'; e.prazo = prontoEm + (vizinho || rival ? 25000 : links.every(l => l.pronta) ? Math.max(14500, Math.max(...links.map(l => l.em)) - prontoEm + 9000) : 22000); // servidor atrasado: a sala pode estar só nele
      if (meu && naRede(n) && !vizinho && q > (rival ? 14000 : 6000)) { retomada = true; return dentro('retomou', eu, meu[0] + 1); }
    }
    if (n > Math.min(e.prazo, e.ini + 40000)) falha(e.erro);
  }
  function tique() {
    const n = ag(), furo = n - (tiqueEm || n); tiqueEm = n;
    if (furo > 700) { for (const p of pares.values()) { p.dirEm += furo; p.visto += furo; } for (const l of links) l.ouviu += furo; } // fui eu que parei (sala abrindo, aba congelada): o silêncio não é dos outros
    vigiaEntrada(n); if (fase === 'fora') return; if (fase !== 'dentro') { vigiaLinks(n); return; }
    if (!solo) {
      vigiaLinks(n); presencas(n); if (fase !== 'dentro') return;
      if (n - rotaEm > 250) refazRotas(n); if (n - pingEm > 400) mede(n);
      if (pulsaJa || n - pulsoEm >= PULSO) pulsa();
      confirma(); if (n - candEm > 90) { candEm = n; soltaCandidatos(); } reenvia(); escoa(); soltaRapidos(n);
      if (n - rtcEm > 500) { rtcEm = n; liga(n); } if (n - avaliaEm > 1000) avalia(n);
    }
    avisa('@tic', n); if (n - conEm > 300) { conEm = n; mostraCon(); }
  }

  // Pelo servidor o `rapido` vai junto num quadro só, na cadência que ele aguenta: atrasou, espaça; aliviou, aperta
  function soltaRapidos(n) {
    if (!rapidos.size || n - rajEm < raj) return; const S = outros(2).map(j => pares.get(j.id)).filter(p => p && !rotas.has(p.id)); rajEm = n; if (!S.length) return rapidos.clear();
    const L = umServidor(S) || links, pior = Math.max(...L.map(l => l.ms || 0)), folga = Math.min(...L.map(l => (l.msMin = l.msMin && l.ms ? Math.min(l.ms, l.msMin + .5) : l.ms || 0)));
    const cheio = L.some(l => (l.fila?.() || 0) > 16000); raj = cheio || pior > folga * 1.8 + 150 ? Math.min(1000, raj * 1.3) : Math.max(110 + 20 * outros(2).length, raj * .96);
    if (!cheio) publica(quadro({ k: 'F', l: [...rapidos].slice(0, 20) }), L); rapidos.clear();
  }
  // ---- consulta ----
  const jogadores = () => [...lista.values()].filter(j => j.st).sort((a, b) => a.ord - b.ord).map(j => ({ id: j.id, nome: j.nome, cor: CORES[j.cor], vivo: j.st === 2, anf: j.id === anf }));
  function conexao() {
    const O = outros(2), k = O.filter(j => { const p = pares.get(j.id); return p && direto(p); }).length, m = O.filter(j => (rotas.get(j.id)?.length || 0) > 1 && !direto(pares.get(j.id))).length, n = ag();
    let estado = fase === 'dentro' ? 'ligado' : fase, texto;
    if (fase === 'dentro' && !solo && !(souAnf() ? !outros().length ? links.some(l => l.pronta) : firme() : n - ouviAnf < 5000 && (naRede(n) || O.some(j => rotas.has(j.id))))) estado = 'reconectando';
    if (estado === 'fora') texto = motivo ? ERROS[motivo] : 'Fora de sala.'; else if (estado === 'conectando') texto = 'Procurando o servidor do jogo…';
    else if (estado === 'entrando') texto = 'Entrando na sala…'; else if (estado === 'reconectando') texto = 'Conexão perdida. Tentando voltar…';
    else texto = solo ? 'Jogando sem rede.' : !O.length ? 'Sala aberta. Esperando os amigos.' : k === O.length ? 'Ligação direta com todos.' : k + m === O.length ? `Ligação boa: ${k} direto, ${m} passando por um amigo.` : k ? `Ligação direta com ${k} de ${O.length}${m ? `, ${m} por um amigo` : ''}. O resto vai pelo servidor.` : 'Ligado pelo servidor.';
    return { estado, texto, diretos: k, porColega: m, total: O.length, servidores: links.filter(l => l.pronta).length, ...(motivo ? { motivo } : {}) };
  }
  function mostraCon() { const c = conexao(), s = JSON.stringify(c); if (s !== ultCon) { ultCon = s; avisa('@conexao', c); } }

  const api = {
    criar(n) { return abre(Array.from(acaso(5), b => LETRAS[b % 23]).join(''), n, true); },
    entrar(cod, n) { const c = String(cod ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return [...c].length === 5 && [...c].every(x => LETRAS.includes(x)) ? abre(c, n, false) : Promise.reject(new ErroRede('codigo')); },
    async solo(n) { const c = comeca(n); const id = await identidade(); if (c !== corrida) throw new ErroRede('cancelado'); eu = id; novaSessao(); solo = true; dentro('solo', eu, 1); await gancho.prepara?.('solo'); mostraCon(); },
    sair() { if (entrada) return falha('cancelado'); if (fase === 'fora') return; motivo = ''; if (eu) disco.apaga('fuga.sala.' + eu); fecha(true); mostraCon(); },
    ocupa(ms) { if (fase !== 'dentro' || solo) return; const n = ag(); if (!(ms > 0) && n >= ocupadoAte) return; ocupadoAte = ms > 0 ? n + Math.min(15000, ms) : 0; pulsa(); },
    get eu() { return eu; }, get anfitriao() { return souAnf(); }, get idAnfitriao() { return anf; }, get codigo() { return codigo; }, get dentro() { return fase === 'dentro'; },
    jogadores, conexao, on,
    diz: (tipo, d) => enfileira(outros().map(j => j.id), tipo, d),
    dizA(id, tipo, d) { if (id === eu) { avisa(tipo, d, eu); return true; } return !!lista.get(id)?.st && enfileira([id], tipo, d); },
    rapido(tipo, d) {
      if (fase !== 'dentro' || solo || typeof tipo !== 'string') return; const P = outros(2).map(j => pares.get(j.id)).filter(Boolean); if (!P.length) return;
      // fila do canal cheia: joga fora (o próximo traz o mais novo); sem caminho: espera a vez no servidor, um por tipo
      const M = P.filter(p => { const h = pares.get(rotas.get(p.id)?.[0]); return h && direto(h) && h.r.bufferedAmount < 12000; }), txt = JSON.stringify(quadro({ k: 'f', t: tipo, d })); if (M.length) pelaMalha(M, 'r', txt, 12000);
      if (P.some(p => !rotas.has(p.id))) rapidos.set(tipo, d);
    },
    qualidade() {
      return outros().map(j => { const p = pares.get(j.id), R = rotas.get(j.id), rota = j.st !== 2 ? 'sem' : !R ? 'servidor' : R.length === 1 ? 'direta' : 'colega', ms = p ? Math.round(rota === 'servidor' ? (srvMs() / 2 + (p.sv?.[1] || srvMs() / 2)) : rotaMs(p)) : null, perda = p ? rotaPerda(p) : 0;
        return { id: j.id, nome: j.nome, rota, via: R && R.length > 1 ? lista.get(R[0])?.nome || '' : null, ms, perda: Math.round(perda * 100) / 100, nota: rota === 'sem' ? 'sem' : ms < 160 && perda < .06 ? 'boa' : ms < 450 && perda < .16 ? 'media' : 'ruim' }; });
    },
    diagnostico() {
      const n = ag(), s = Math.max(1, (n - contEm) / 1000), ua = globalThis.navigator?.userAgent || '', nav = /(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/.exec(ua), c = conexao(), L = ['FUGA rede v2'], eus = lista.get(eu);
      L.push(`navegador: ${nav ? nav[1] + ' ' + nav[2] : '?'}${/Mobi|Android/.test(ua) ? ' (celular)' : ''} | aba ${globalThis.document?.hidden ? 'escondida' : 'visível'} | WebRTC ${PC ? 'sim' : 'NÃO'}`, `estado: ${c.estado}, há ${Math.round((n - inicio) / 1000)} s | eu: J${eus?.ord ?? '?'}${souAnf() ? ' (anfitrião)' : ''} | anfitrião: J${lista.get(anf)?.ord ?? '?'} | mandato ${t}`);
      L.push('servidores: ' + (links.map((l, i) => `${i + 1} ${l.pronta ? 'ligado ' + Math.round(l.ms || 0) + ' ms' : 'DESLIGADO'}`).join(', ') || 'nenhum') + ` | cadência ${Math.round(raj)} ms`);
      for (const q of api.qualidade()) { const p = pares.get(q.id), j = lista.get(q.id), R = rotas.get(q.id); L.push(`J${j.ord}: ${q.rota}${R?.length > 1 ? ' via ' + R.slice(0, -1).map(k => 'J' + ordem(k)).join('>') : ''}, ${q.ms} ms, perda ${Math.round(q.perda * 100)}%, ${q.nota} | tentativas ${p?.tent ?? 0} | fila ${p?.tx[0].itens.length ?? 0}+${p?.tx[1].itens.length ?? 0} | candidatos ${Object.entries(p?.tipos || {}).map(([k, v]) => k + 'x' + v).join(' ') || 'nenhum'}`); }
      const v4 = [...pares.values()].map(p => p.tipos['srflx/udp/v4'] || 0), v6 = [...pares.values()].some(p => p.tipos['srflx/udp/v6']), tem = [...pares.values()].some(p => Object.keys(p.tipos).length);
      if (tem) L.push(`minha internet: ${!Math.max(...v4) && !v6 ? 'nenhum endereço externo achado (UDP bloqueado?)' : Math.max(...v4) > 2 ? 'roteador parece simétrico (difícil ligar direto)' : 'roteador comum'} | IPv6 ${v6 ? 'sim' : 'não'}`);
      L.push('por segundo: ' + Object.entries(cont).map(([k, v]) => `${k} ${(v / s).toFixed(1)}`).join(', ')); const x = gancho.diag?.(); if (x) L.push(x);
      L.push('últimos fatos:', ...diario.slice(-30).map(([q, x]) => `  -${Math.round((n - q) / 1000)}s ${x}`)); return L.join('\n');
    },
    _interno: { gancho, agora: ag, disco, firme, get mandato() { return t; }, get ss() { return ss; }, get solo() { return solo; }, get cedendo() { return !!cedendo; }, filas: () => [...pares.values()].map(p => [p.id, p.tx[0].itens.length, p.tx[1].itens.length]), cont: () => cont, rotas: () => rotas },
    _redeMudou: redeMudou,
    _paginaFecha() { if (fase !== 'dentro' || solo) return; if (tchau) { for (const l of links) (l.jaPublica || l.publica)(tchau[0]); for (const p of pares.values()) if (p.c?.readyState === 'open') manda1(p.c, JSON.stringify(tchau[1])); } },
  };
  return api;
}

export const rede = criaRede();
if (typeof addEventListener === 'function' && typeof document !== 'undefined') { addEventListener('pagehide', () => rede._paginaFecha()); addEventListener('online', () => rede._redeMudou()); globalThis.navigator?.connection?.addEventListener?.('change', () => rede._redeMudou()); }
