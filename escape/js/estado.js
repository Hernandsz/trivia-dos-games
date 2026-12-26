/*
 estado.js: a verdade única da partida, replicada para todos. Só o anfitrião muda; os outros pedem por ação.

 API  (import { estado } from './estado.js')
   estado.get(chave, padrao)     cópia do valor (mexer nela não muda o estado). undefined -> padrao
   estado.tudo()                 objeto com todas as chaves
   estado.on(chave|'*', (valor, anterior, chave, inicial)=>{}) -> desliga
        inicial=true quando veio num carregamento (entrar, voltar, continuar): mostre pronto, sem animação nem som.
        Registrar não dispara nada: quem monta lê com get. Chave apagada chega com valor undefined.
   estado.acao(nome, dados, {preve, junta}?)  -> Promise<boolean>.
        PREVISÃO: a regra roda na hora também no computador de quem age, então get/on/aoEvento respondem sem esperar a rede.
        Não espere a Promise para mostrar o resultado; ela serve para saber que o anfitrião confirmou.
        Os colegas também recebem a ação direto de quem agiu e a mostram logo: um anfitrião lento ou sumido não segura ninguém.
        Se o anfitrião decidir diferente, a chave volta e `on` avisa. Efeito já mostrado na previsão não toca de novo.
        Não se prevê: chaves `jogo.*` e `filme.*`, cronômetros e regra que usa Math.random. {preve:false} desliga nesta ação.
        {junta:true}: para arrastar (disco, dial). Só o último valor de cada 90 ms é enviado; quem arrasta vê todos.
        true quando o anfitrião executou; false se a sala fechou antes.
        Cada ação roda exatamente uma vez no estado, na ordem em que cada pessoa pediu, mesmo com perda ou troca de anfitrião.
   estado.aoDesfazer(({nome,dados,chaves})=>{}) -> desliga. Uma ação minha foi recusada depois de prevista (ex.: outro pegou o item antes)
   estado.regra(nome, (dados, deId, E)=>{}, {preve:false}?) -> desliga. Registre em TODOS os jogadores (qualquer um pode virar anfitrião).
        Uma regra por nome; registrar de novo troca. deId = null quando veio do cronômetro.
        Se a regra lançar erro, nada dela vale. Valide `dados`: vem da rede. Regras são síncronas e só mexem em E:
        por causa da previsão podem rodar várias vezes. E.prevendo = true na previsão. E.agora() é a hora em que a pessoa agiu.
        E.get(chave,padrao)  E.set(chave,valor)  E.apaga(chave)  E.evento(nome,dados)  E.agora()
        E.depois(chaveUnica,ms,nomeAcao,dados)  E.cancela(chaveUnica)  E.faz(nome,dados) roda outra regra junto, na mesma mudança
        E.jogadores()  lista atual
   estado.aoEvento(nome, (dados)=>{}) -> desliga. Passageiro: quem estava fora não recebe depois.
   estado.depois(chaveUnica, ms, nomeAcao, dados)   só age no anfitrião (nos outros é ignorado); mesma chave recomeça a contagem
   estado.cancela(chaveUnica)
   estado.agora()                relógio da sala em ms, igual para todos (diferença típica < 0,2 s), continua na troca de anfitrião
   estado.pronto                 true quando a partida está carregada
   estado.nova()                 anfitrião: zera tudo e começa outra partida (com outro registro salvo)
   estado.salvos()               -> [{id, quando, sala, nomes:[...], chaves:{...}}], mais recente primeiro (até 4)
   estado.continua(id)           anfitrião: carrega a partida salva na sala atual (qualquer sala ou solo) -> boolean
   estado.apagaSalvo(id)
   criaEstado(rede) cria instâncias separadas (usado nos testes).

 Itens: chave `item.<id>` = {dono, onde, usado}. onde='grupo' com dono=null quer dizer "com o grupo": qualquer um pega.
   'item.pegar' {id}   'item.largar' {id, onde?}   'item.dar' {id, para}   'item.usar' {id}
   Só o dono larga ou dá; usa quem é dono, ou qualquer um se estiver sem dono. Item usado não muda mais de mão.
   Dono que sai (ou some por 45 s): o item vira {dono:null, onde:'grupo'}.
 Limites: chave até 120 letras, valor até 32 mil caracteres de JSON, dados de ação até 12 mil, 6000 chaves.
 A partida é salva sozinha no navegador de cada jogador.
*/
import { rede as redePadrao } from './rede.js';

const copia = x => (x && typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x);
const igual = (a, b) => a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b));
const chaveOk = k => typeof k === 'string' && k.length > 0 && k.length <= 120;
const SALVO = 'fuga.salvo.', MAXS = 4;

export function criaEstado(rede) {
  const I = rede._interno, G = I.gancho, disco = I.disco;
  const regras = new Map(), ouv = new Map(), ouvE = new Map();
  // S valores, F última ação feita por pessoa, C cronômetros, m mandato que escreveu por último, v versão
  let S = new Map(), F = new Map(), C = new Map(), m = [0, ''], v = 0, partida = '', pronto = false;
  let dif = 0, amostras = [], pend = [], n = 0, fila = [], P = new Map(), alheias = [], arquivo = [], ultH = 0, ouvD = new Set(), ritmo = [], medidas = [], conf = { acoes: 0, desfeitas: 0 }, adiados = [], rodando = false, junta = null, espera = [], prontos = [];
  let versoes = new Map(), hash = [-1, 0], pediuEm = 0, mandouEm = new Map(), reenvioEm = 0, sujo = false, salvouEm = 0, itensEm = 0, difere = 0, precisaTodos = false;

  const agora = () => I.agora() + dif;
  const liga = (M, k, f) => { let s = M.get(k); if (!s) M.set(k, s = new Set()); s.add(f); return () => s.delete(f); };
  const chama = (s, a) => { if (s) for (const f of [...s]) try { f(...a); } catch (e) { console.error('[estado]', e); } };
  function dispara(L, inicial) { for (const [k, novo, velho] of L) { chama(ouv.get(k), [copia(novo), copia(velho), k, inicial]); chama(ouv.get('*'), [copia(novo), copia(velho), k, inicial]); } }
  const mando = () => rede.anfitriao && pronto && !junta && I.firme();
  // ---- previsão: o que a pessoa vê é o estado confirmado (S) mais as ações dela ainda sem confirmação (P) ----
  const ve = k => (P.has(k) ? P.get(k) : S.get(k));
  const oculta = k => /^(jogo|filme)\./.test(k); // troca de capítulo e filme esperam a confirmação
  const semSorte = () => { throw Error('sorteio não se prevê'); };
  function preve(a) {
    const f = regras.get(a.nome); if (!f || a.sem || f.semPrevisao) return null; const sorte = Math.random; Math.random = semSorte;
    let T; try { T = transacao(E => { const de = a.de ?? rede.eu; E.de = de; E.prevendo = true; f(copia(a.d) ?? {}, de, E); }, a.h, true); } finally { Math.random = sorte; }
    if (!T) return null; for (const [k, x] of T.s) if (!oculta(k)) P.set(k, x); a.pk = [...T.s].filter(([k]) => !oculta(k)); return T;
  }
  // L = mudanças em S [chave, novo, anterior]. Refaz as previsões por cima e avisa só do que mudou aos olhos da pessoa.
  function refaz(L, inicial) {
    const velho = P, K = new Map(); P = new Map(); for (const [k, , o] of L) if (!K.has(k)) K.set(k, o);
    alheias = alheias.filter(a => !feita(a) && I.agora() - a.em < 20000);
    const novas = [], fila0 = pend.filter(a => !a.v).slice(0, 400); if (pronto) for (const a of alheias.length ? [...alheias, ...fila0].sort((a, b) => a.h - b.h || ((a.de ?? rede.eu) < (b.de ?? rede.eu) ? -1 : (a.de ?? rede.eu) > (b.de ?? rede.eu) ? 1 : a.n - b.n)) : fila0) { const T = preve(a); if (a.nova) { a.nova = false; if (T) novas.push([a, T]); } }
    const fim = () => { for (const [a, T] of novas) { a.ev = T.e.map(e => e[0]); for (const [nome, d] of T.e) chama(ouvE.get(nome), [copia(d)]); } };
    if (!velho.size && !P.size) { dispara(L, inicial); return fim(); }
    const M = []; for (const k of new Set([...K.keys(), ...velho.keys(), ...P.keys()])) { const a = velho.has(k) ? velho.get(k) : K.has(k) ? K.get(k) : S.get(k), b = ve(k); if (!igual(a, b)) M.push([k, b, a]); }
    dispara(M, inicial); fim();
  }
  // Ação de colega chega direto dele e aparece logo, provisória, sem esperar o anfitrião; o estado confirmado decide depois
  const feita = a => { const f = F.get(a.de); return !!f && (f[0] > a.ss || (f[0] === a.ss && f[1] >= a.n)); };
  function recebeAlheia(d, de) {
    if (!pronto || !d || typeof d.ss !== 'string' || !Array.isArray(d.l)) return; let tem = false;
    for (const x of d.l.slice(0, 100)) if (Array.isArray(x) && Number.isInteger(x[0]) && typeof x[1] === 'string' && Number.isFinite(x[3]) && alheias.length < 300) { const a = { de, ss: d.ss, n: x[0], nome: x[1], d: x[2], h: Math.min(x[3], agora() + 200), em: I.agora(), nova: true }; if (!feita(a) && !alheias.some(b => b.de === de && b.ss === a.ss && b.n === a.n)) { alheias.push(a); tem = true; } }
    if (tem) refaz([], false);
  }
  const esquece = f => { const q = alheias.length; alheias = alheias.filter(a => !f(a)); if (alheias.length !== q) refaz([], false); };
  function prevejo(a) {
    if (!pronto) return; const velho = new Map(P), T = preve(a); if (!T) return;
    const M = []; for (const [k] of T.s) { const x = velho.has(k) ? velho.get(k) : S.get(k), b = ve(k); if (!igual(x, b)) M.push([k, b, x]); }
    a.ev = T.e.map(e => e[0]); a.pk0 = a.pk; dispara(M, false); for (const [nome, d] of T.e) chama(ouvE.get(nome), [copia(d)]);
  }
  // Efeito que a pessoa já viu na previsão não toca de novo
  function efeitos(L, a) { const ja = [...(a?.ev || [])]; for (const e of L) { const i = ja.indexOf(e[0]); if (i >= 0) ja.splice(i, 1); else chama(ouvE.get(e[0]), [copia(e[1])]); } }
  function desfez(a, mudou) { // o anfitrião recusou: a chave prevista não mudou com a ação
    const K = (a?.pk0 || []).filter(([k, x]) => !mudou?.has(k) && !igual(ve(k), x) && !pend.some(b => b.pk?.some(y => y[0] === k))).map(x => x[0]); if (!K.length) return; conf.desfeitas++; chama(ouvD, [{ nome: a.nome, dados: copia(a.d), chaves: K }]);
  }
  function resumo() {
    if (hash[0] === v) return hash[1]; let h = 2166136261;
    for (const k of [...S.keys()].sort()) { const s = k + '=' + JSON.stringify(S.get(k)) + ';'; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); }
    hash = [v, h >>> 0]; return hash[1];
  }

  // ---- anfitrião: cada regra roda numa mudança que vale inteira ou não vale ----
  function transacao(fn, h, previsao) {
    // Vale a hora em que a pessoa agiu, não a que a mensagem chegou (até 2 s atrás)
    const T = { s: new Map(), c: new Map(), e: [] }, ja = agora(), hora = Number.isFinite(h) && (previsao || (h <= ja + 100 && h > ja - 2000)) ? h : ja; let fundo = 0;
    const E = {
      get: (k, p) => { const x = T.s.has(k) ? T.s.get(k) : previsao ? ve(k) : S.get(k); return x === undefined ? p : copia(x); },
      set(k, x) {
        if (!chaveOk(k)) throw Error('chave inválida: ' + k); if (x === undefined) { T.s.set(k, undefined); return; }
        const s = JSON.stringify(x); if (s === undefined || s.length > 32000) throw Error('valor inválido ou grande demais em ' + k);
        if (!S.has(k) && S.size + T.s.size >= 6000) throw Error('chaves demais'); T.s.set(k, JSON.parse(s));
      },
      apaga: k => E.set(k, undefined), evento: (nome, d) => { T.e.push([String(nome), JSON.parse(JSON.stringify(d ?? null))]); }, agora: () => hora, jogadores: () => rede.jogadores(),
      depois(k, ms, a, d) { if (!chaveOk(k)) throw Error('cronômetro sem chave'); T.c.set(k, { em: hora + Math.max(0, +ms || 0), a: String(a), d: JSON.parse(JSON.stringify(d ?? null)) }); },
      cancela: k => { T.c.set(k, null); },
      faz(nome, d) { const f = regras.get(nome); if (!f) throw Error('regra desconhecida: ' + nome); if (++fundo > 30) throw Error('regras em círculo: ' + nome); f(d ?? {}, E.de ?? null, E); fundo--; },
    };
    try { fn(E); return T; } catch (e) { if (!previsao) console.error('[estado] regra desfeita:', e); return null; }
  }
  function grava(T, autor, minha) {
    const L = [], cs = []; T ||= { s: new Map(), c: new Map(), e: [] };
    for (const [k, x] of T.s) { const a = S.get(k); if (igual(a, x)) continue; L.push([k, x, a]); x === undefined ? S.delete(k) : S.set(k, x); }
    for (const [k, c] of T.c) { if (!c && !C.has(k)) continue; cs.push([k, c]); c ? C.set(k, c) : C.delete(k); }
    if (autor) F.set(autor[0], [autor[1], autor[2]]);
    if (!L.length && !cs.length && !T.e.length && !autor) return;
    const de = v++; sujo = true;
    rede.diz('@e:mais', { m, de, v, h: agora(), s: L.map(([k, x]) => (x === undefined ? [k] : [k, x])), c: cs, f: autor || 0, e: T.e });
    if (autor) minha ||= alheias.find(a => a.de === autor[0] && a.ss === autor[1] && a.n === autor[2]); const ev = minha?.ev; refaz(L, false); efeitos(T.e, { ev });
  }
  function executa(nome, d, de, h) {
    const f = regras.get(nome); if (!f) { console.warn('[estado] ação sem regra:', nome); return null; }
    return transacao(E => { E.de = de; f(d ?? {}, de, E); }, h);
  }
  // Fila de ações: por pessoa, sempre na ordem dela; repetidas são descartadas
  function processa() {
    if (rodando || !mando()) return; rodando = true;
    try {
      for (let giro = 0, andou = true; andou && giro < 2000;) {
        andou = false;
        for (let i = 0; i < fila.length; i++) {
          const a = fila[i], f = F.get(a.de), u = f && f[0] === a.ss ? f[1] : 0;
          if ((f && a.ss < f[0]) || a.n <= u) { fila.splice(i--, 1); continue; }
          if (a.n !== Math.max(u + 1, a.p)) continue;
          fila.splice(i, 1); giro++; andou = true;
          const x = a.de === rede.eu && a.ss === I.ss ? pend.find(x => x.n === a.n) : null, T = executa(a.nome, a.d, a.de, a.h); if (x) x.v = v + 1;
          grava(T, [a.de, a.ss, a.n], x); if (x) { confirmou(x); if (x.pk0) desfez(x, new Set(T ? T.s.keys() : [])); x.pk = x.pk0 = x.ev = null; }
          break;
        }
      }
    } finally { rodando = false; }
  }
  function recebeAcao(d, de) {
    if (!rede.anfitriao) return recebeAlheia(d, de); if (!d || !Array.isArray(d.l)) return;
    for (const a of d.l.slice(0, 100)) if (Array.isArray(a) && Number.isInteger(a[0]) && typeof a[1] === 'string' && typeof d.ss === 'string' && fila.length < 2000) {
      const x = fila.find(x => x.de === de && x.ss === d.ss && x.n === a[0]); if (x) x.p = Math.max(x.p, d.p | 0); else fila.push({ de, ss: d.ss, n: a[0], p: d.p | 0, nome: a[1], d: a[2], h: a[3] });
    }
    processa();
  }
  // Ações minhas ficam guardadas até aparecerem no estado; por isso sobrevivem à queda do anfitrião
  function confirmou(a) { if (!a.ok) return; conf.acoes++; medidas.push(I.agora() - a.em); if (medidas.length > 200) medidas.shift(); a.ok(true); a.ok = null; }
  // p = a mais antiga que ainda sei refazer. O anfitrião só pula o que vem antes dela: se lhe falta uma ação que eu já dava por confirmada,
  // ele espera em vez de passar por cima, e ela volta assim que eu receber o estado dele (resgata)
  function manda(L) {
    if (!L.length) return; const novas = L.every(a => !a.foi); for (const a of L) a.solta = a.foi = true; const d = { ss: I.ss, p: Math.min(pend[0].n, arquivo[0]?.n ?? Infinity), l: L.map(a => [a.n, a.nome, a.d, Math.round(a.h)]) };
    if (rede.anfitriao) recebeAcao(d, rede.eu); else if (novas) rede.diz('@e:acao', d); else rede.dizA(rede.idAnfitriao, '@e:acao', d);
  }
  let soltei = 0;
  function solta() { const t = I.agora(), L = pend.filter(a => a.solta === false); if (!L.length || (L.every(a => a.junta) && t - soltei < 90)) return; soltei = t; manda(L.slice(0, 60)); }
  // As já confirmadas ficam 2 minutos no arquivo: se um novo anfitrião assumir sem conhecê-las (quem sabia caiu junto), são refeitas
  function arquiva(L) { const t = I.agora(); arquivo = [...arquivo, ...L.map(a => ({ n: a.n, nome: a.nome, d: a.d, h: a.h, em: a.em, sem: a.sem }))].filter(a => t - a.em < 120000).slice(-400); }
  function resgata() {
    const f = F.get(rede.eu), u = f && f[0] === I.ss ? f[1] : 0, L = arquivo.filter(a => a.n > u); if (!L.length) return;
    arquivo = arquivo.filter(a => a.n <= u); const tem = new Set(pend.map(a => a.n)); pend = [...L.filter(a => !tem.has(a.n)).map(a => ({ ...a, v: 0, ok: null, solta: true, foi: true })), ...pend].sort((a, b) => a.n - b.n);
  }
  function confere() {
    const f = F.get(rede.eu), u = f && f[0] === I.ss ? f[1] : 0;
    const F0 = [], sou = rede.anfitriao; pend = pend.filter(a => { if (sou && a.v) return true; if (a.n > u) { a.v = 0; return true; } confirmou(a); F0.push(a); return false; }); arquiva(F0); return F0;
  }

  // ---- réplica ----
  const inteiro = () => ({ m, v, h: agora(), p: partida, s: [...S], f: [...F], c: [...C] });
  function carrega(d, inicial = true) {
    if (!d || !Array.isArray(d.m) || !Array.isArray(d.s) || d.s.length > 7000 || !Number.isInteger(d.v)) return false;
    const N = new Map(d.s.filter(x => Array.isArray(x) && chaveOk(x[0]) && x[1] !== undefined)), L = [];
    for (const [k, x] of N) if (!igual(S.get(k), x)) L.push([k, x, S.get(k)]);
    for (const [k, x] of S) if (!N.has(k)) L.push([k, undefined, x]);
    S = N; F = new Map((d.f || []).filter(x => Array.isArray(x) && Array.isArray(x[1]))); C = new Map((d.c || []).filter(x => Array.isArray(x) && x[1] && Number.isFinite(x[1].em)));
    m = [d.m[0] | 0, String(d.m[1] ?? '')]; v = d.v; partida = String(d.p || ''); hash = [-1, 0]; sujo = true;
    const antes = pronto; pronto = true; difere = 0; resgata(); const F0 = confere(); refaz(L, inicial || !antes); for (const a of F0) desfez(a); return true;
  }
  function relogio(h) { // a amostra que chegou mais rápido é a mais fiel
    if (!Number.isFinite(h)) return; amostras.push(h - I.agora()); if (amostras.length > 20) amostras.shift(); dif = Math.max(...amostras);
  }
  function aplica(d) {
    const L = [];
    for (const x of d.s) if (Array.isArray(x) && chaveOk(x[0])) { const [k, y] = x, a = S.get(k); if (igual(a, y)) continue; y === undefined ? S.delete(k) : S.set(k, y); L.push([k, y, a]); }
    for (const x of d.c || []) if (Array.isArray(x)) x[1] ? C.set(x[0], x[1]) : C.delete(x[0]);
    if (Array.isArray(d.f)) F.set(d.f[0], [d.f[1], d.f[2]]);
    v = d.v; sujo = true; const F0 = confere(), minha = Array.isArray(d.f) ? d.f[0] === rede.eu ? F0.find(a => a.n === d.f[2]) : alheias.find(a => a.de === d.f[0] && a.ss === d.f[1] && a.n === d.f[2]) : null; refaz(L, false); efeitos(Array.isArray(d.e) ? d.e : [], minha); const K = new Set(L.map(x => x[0])); for (const a of F0) desfez(a, K);
  }
  function escorre() {
    for (let i = 0; i < espera.length; i++) {
      const d = espera[i]; if (d.m[0] < m[0] || (d.m[0] === m[0] && d.m[1] === m[1] && d.v <= v)) { espera.splice(i, 1); i = -1; continue; }
      if (pronto && d.m[0] === m[0] && d.m[1] === m[1] && d.de === v) { espera.splice(i, 1); aplica(d); i = -1; }
    }
  }
  function pede() { const t = I.agora(); if (t - pediuEm < 1500 || !rede.dentro || rede.anfitriao) return; pediuEm = t; rede.dizA(rede.idAnfitriao, '@e:pede', 0); }
  const vale = (de, mand) => !rede.anfitriao && (de === rede.idAnfitriao || (Array.isArray(mand) && mand[0] > I.mandato));
  rede.on('@e:acao', recebeAcao);
  rede.on('@e:mais', (d, de) => {
    if (!d || !Array.isArray(d.m) || !Array.isArray(d.s) || !Number.isInteger(d.v) || !vale(de, d.m)) return;
    if (de === rede.idAnfitriao) relogio(d.h); if (espera.length > 500) espera.shift(); espera.push(d); escorre();
  });
  rede.on('@e:tudo', (d, de) => {
    if (junta && junta.falta.has(de)) { // resposta à conferência do novo anfitrião
      junta.falta.delete(de); if (d && Array.isArray(d.m) && (d.m[0] > m[0] || (d.m[0] === m[0] && d.v > v))) { const x = dif; carrega(d); dif = x; } return;
    }
    if (!d || !vale(de, d.m) || !Array.isArray(d.m)) return;
    if (d.m[0] === m[0] && d.m[1] === m[1] && d.v < v && pronto) return; // cópia velha atrasada
    amostras = []; relogio(d.h); if (carrega(d)) { reenvioEm = 0; escorre(); if (sincronizado()) avisaPronto(); }
  });
  const sincronizado = () => pronto; const avisaPronto = () => { const L = prontos; prontos = []; for (const f of L) f(); };
  rede.on('@e:pede', (_, de) => {
    if (!rede.anfitriao || !pronto || junta) return; const t = I.agora(); if (t - (mandouEm.get(de) || -9e9) < 1000) return;
    mandouEm.set(de, t); rede.dizA(de, '@e:tudo', inteiro());
  });
  // Novo anfitrião pergunta se alguém tem uma versão mais nova que a dele
  rede.on('@e:junta', (d, de) => {
    if (!d || (rede.anfitriao && !I.cedendo)) return; const novo = pronto && (m[0] > d.m[0] || (m[0] === d.m[0] && v > d.v)); rede.dizA(de, '@e:tudo', novo ? inteiro() : 0);
  });
  function assume() {
    const x = G.passe; if (x && pronto && x.m?.[0] === m[0] && x.m[1] === m[1] && x.v === v) return fechaJunta(); // passagem combinada: já tenho tudo
    const V = rede.jogadores().filter(j => j.vivo && j.id !== rede.eu).map(j => j.id);
    junta = { falta: new Set(V), ate: I.agora() + 2000 }; for (const id of V) rede.dizA(id, '@e:junta', { m, v }); if (!V.length) fechaJunta();
  }
  function fechaJunta() {
    junta = null; if (!pronto) { partida ||= novaPartida(); pronto = true; } m = [I.mandato, rede.eu]; v++; amostras = []; espera = []; hash = [-1, 0]; mandouEm.clear(); precisaTodos = true; anunciaTudo(); avisaPronto(); reenvioEm = 0;
  }
  function noAnfitriao(f) { if (mando()) grava(transacao(f)); else if (rede.anfitriao) adiados.push(f); }
  function anunciaTudo() { if (!precisaTodos || !I.firme()) return; precisaTodos = false; rede.diz('@e:tudo', inteiro()); }

  // ---- vida da sala ----
  const novaPartida = () => I.agora().toString(36) + Math.random().toString(36).slice(2, 7);
  function zera() { for (const a of pend) a.ok?.(false); S = new Map(); F = new Map(); C = new Map(); P = new Map(); alheias = []; arquivo = []; ultH = 0; ritmo = []; medidas = []; conf = { acoes: 0, desfeitas: 0 }; m = [0, '']; v = 0; partida = ''; pronto = false; dif = 0; amostras = []; pend = []; n = 0; fila = []; junta = null; espera = []; versoes = new Map(); hash = [-1, 0]; pediuEm = 0; mandouEm = new Map(); sujo = false; difere = 0; precisaTodos = false; }
  let como = '';
  rede.on('@dentro', c => {
    salva(); zera(); como = c; if (c === 'entrou') return;
    const x = c === 'retomou' && leSalvos().find(x => x.sala === rede.codigo); if (x) { carrega(x.d); dif = (x.d.h || 0) - I.agora(); }
    if (!pronto) { partida = novaPartida(); pronto = true; } m = [I.mandato, rede.eu]; v++; hash = [-1, 0];
  });
  rede.on('@fora', () => { salva(); for (const a of pend) a.ok?.(false); pend = []; fila = []; junta = null; prontos = []; adiados = []; P = new Map(); alheias = []; pronto = false; });
  rede.on('@saiu', j => esquece(a => a.de === j.id));
  rede.on('@anfitriao', sou => {
    if (como && como !== 'entrou') { como = ''; return; } como = '';
    if (sou) { fila = []; assume(); } else { junta = null; fila = []; amostras = []; pediuEm = 0; versoes.clear(); for (const a of pend) a.v = 0; reenvioEm = I.agora(); }
  });
  rede.on('@entrou', j => { versoes.delete(j.id); if (rede.anfitriao && !junta && pronto) { mandouEm.set(j.id, I.agora()); rede.dizA(j.id, '@e:tudo', inteiro()); } else if (junta && j.vivo) { junta.falta.add(j.id); rede.dizA(j.id, '@e:junta', { m, v }); } });
  G.extra = () => (pronto && !junta ? { m, v, r: resumo(), h: rede.anfitriao ? agora() : 0 } : 0);
  G.ouveExtra = (id, x) => {
    if (!x || !Array.isArray(x.m) || !Number.isInteger(x.v)) return;
    if (rede.anfitriao) { versoes.set(id, x.m[0] === m[0] && x.m[1] === m[1] ? x.v : 0); return; }
    if (id !== rede.idAnfitriao) return; relogio(x.h);
    const mesmo = pronto && x.m[0] === m[0] && x.m[1] === m[1], errado = !mesmo || x.v > v || (x.v === v && x.r !== resumo());
    if (!errado) difere = 0; else if (!difere) difere = I.agora(); else if (I.agora() - difere > 1200) pede();
  };
  G.podeCeder = () => (pronto && !junta && !fila.length && S.get('jogo.fase') === 'jogando' ? { m, v } : null); // na sala de espera, quem criou continua mandando
  G.diag = () => { const L = [...medidas].sort((a, b) => a - b), q = x => Math.round(L[Math.floor(L.length * x)] || 0); return `estado: versão ${m[0]}.${v}, ${S.size} chaves | ações ${conf.acoes}, confirmação ${q(.5)} ms (95%: ${q(.95)} ms), desfeitas ${conf.desfeitas}, esperando ${pend.filter(a => !a.v).length}`; };
  G.versaoSalva = cod => leSalvos().find(x => x.sala === cod)?.d.v || 0;
  G.prepara = () => (pronto ? undefined : new Promise(r => prontos.push(r)));

  rede.on('@tic', t => {
    if (!pronto && !rede.anfitriao) pede(); solta(); if (alheias.length && t - alheias[0].em > 20000) refaz([], false);
    if (junta) { const vivos = new Set(rede.jogadores().filter(j => j.vivo).map(j => j.id)); for (const id of junta.falta) if (!vivos.has(id)) junta.falta.delete(id); if (!junta.falta.size || t > junta.ate) fechaJunta(); }
    if (mando()) {
      anunciaTudo(); for (const f of adiados.splice(0)) grava(transacao(f)); processa(); const h = agora();
      for (const [k, c] of [...C].filter(([, c]) => c.em <= h).sort((a, b) => a[1].em - b[1].em)) { if (C.get(k) !== c) continue; const T = transacao(E => { E.cancela(k); E.de = null; const f = regras.get(c.a); if (f) f(c.d ?? {}, null, E); else console.warn('[estado] cronômetro sem regra:', c.a); }) || { s: new Map(), c: new Map([[k, null]]), e: [] }; grava(T); }
      if (t - itensEm > 1000) { itensEm = t; devolveItens(); }
      processa();
      // minha ação só sai da reserva quando mais alguém já tem a versão que a contém
      if (pend.length) { const teto = I.solo ? Infinity : Math.max(0, ...rede.jogadores().map(j => versoes.get(j.id) || 0)); arquiva(pend.filter(a => a.v && a.v <= teto)); pend = pend.filter(a => !a.v || a.v > teto).slice(-3000); }
    }
    if (pend.length && rede.idAnfitriao && t - reenvioEm > 2500) { reenvioEm = t; manda(pend.filter(a => !a.v && a.solta !== false).slice(0, 60)); }
    if (sujo && t - salvouEm > 1500) salva();
  });

  // ---- itens ----
  const regra = (nome, f, op) => { if (op?.preve === false) f.semPrevisao = true; if (regras.has(nome) && regras.get(nome) !== f) console.warn('[estado] regra trocada:', nome); regras.set(nome, f); return () => { if (regras.get(nome) === f) regras.delete(nome); }; };
  const item = f => (d, de, E) => { if (!d || !chaveOk(d.id) || d.id.length > 80) return; const k = 'item.' + d.id, i = { dono: null, onde: null, usado: false, ...E.get(k, {}) }, novo = f(i, d, de, E); if (novo) E.set(k, { ...i, ...novo }); };
  const meuOuLivre = (i, de) => !i.dono || i.dono === de || de === null;
  regra('item.pegar', item((i, d, de) => !i.usado && !i.dono && de && { dono: de, onde: null }));
  regra('item.largar', item((i, d, de) => !i.usado && i.dono && meuOuLivre(i, de) && { dono: null, onde: typeof d.onde === 'string' ? d.onde.slice(0, 80) : 'grupo' }));
  regra('item.dar', item((i, d, de, E) => !i.usado && meuOuLivre(i, de) && E.jogadores().some(j => j.id === d.para) && { dono: d.para, onde: null }));
  regra('item.usar', item((i, d, de) => !i.usado && meuOuLivre(i, de) && { usado: true }));
  function devolveItens() {
    const aqui = new Set(rede.jogadores().map(j => j.id)), L = [...S].filter(([k, x]) => k.startsWith('item.') && x?.dono && !aqui.has(x.dono) && !x.usado);
    if (L.length) grava(transacao(E => { for (const [k, x] of L) E.set(k, { ...x, dono: null, onde: 'grupo' }); }));
  }

  // ---- partidas salvas ----
  function leSalvos() {
    let I0 = []; try { I0 = JSON.parse(disco.le(SALVO + 'lista') || '[]'); } catch { /* recomeça */ }
    return (Array.isArray(I0) ? I0 : []).map(id => { try { const x = JSON.parse(disco.le(SALVO + id)); return x?.d && Array.isArray(x.d.s) ? x : null; } catch { return null; } }).filter(Boolean).sort((a, b) => b.quando - a.quando);
  }
  function salva() {
    salvouEm = I.agora(); if (!sujo || !pronto || !S.size || !partida) return; sujo = false;
    const x = JSON.stringify({ id: partida, quando: I.agora(), sala: rede.codigo, nomes: rede.jogadores().map(j => j.nome), d: inteiro() }); // leva junto quem já fez o quê: sem isso, a sala reaberta refaria as ações de quem não recarregou
    const ids = [partida, ...leSalvos().map(x => x.id).filter(i => i !== partida)];
    for (const id of ids.splice(MAXS)) disco.apaga(SALVO + id);
    if (!disco.grava(SALVO + partida, x)) { for (const id of ids.splice(1)) disco.apaga(SALVO + id); if (!disco.grava(SALVO + partida, x)) return; }
    disco.grava(SALVO + 'lista', JSON.stringify(ids));
  }
  function troca(d, relog) { // anfitrião põe outro conteúdo no lugar do atual
    if (!rede.anfitriao || junta || !I.firme()) return false; const mm = m, vv = v, f = [...F];
    if (!carrega({ ...d, m: mm, v: vv + 1, f })) return false; if (relog !== undefined) { dif = relog - I.agora(); amostras = []; }
    precisaTodos = true; anunciaTudo(); devolveItens(); return true;
  }

  return {
    get: (k, p) => { const x = ve(k); return x === undefined ? p : copia(x); },
    tudo: () => Object.fromEntries([...new Map([...S, ...P])].filter(x => x[1] !== undefined).map(([k, x]) => [k, copia(x)])),
    aoDesfazer: f => { ouvD.add(f); return () => ouvD.delete(f); },
    on: (k, f) => liga(ouv, k, f), aoEvento: (k, f) => liga(ouvE, k, f), regra, agora,
    acao(nome, dados, op) {
      const s = JSON.stringify(dados ?? {}); if (!rede.dentro || typeof nome !== 'string' || nome.length > 120 || s.length > 12000) { console.warn('[estado] ação recusada:', nome); return Promise.resolve(false); }
      return new Promise(ok => {
        const t = I.agora(), u = pend.at(-1), junta = op?.junta && !mando();
        if (junta && u && u.solta === false && u.junta && u.nome === nome) { const o = u.ok; u.ok = x => { o?.(x); ok(x); }; u.d = JSON.parse(s); u.h = agora(); refaz([], false); return; }
        const a = { n: ++n, nome, d: JSON.parse(s), h: ultH = Math.round(ultH > agora() && ultH < agora() + 2000 ? ultH : agora()), em: t, v: 0, ok, sem: op?.preve === false, junta: !!junta, solta: false }; pend.push(a);
        // arrasto e rajada vão agrupados; o resto sai na hora
        ritmo = ritmo.filter(x => t - x < 1000); if (mando()) solta(); else if (!junta && ritmo.length < 12) { ritmo.push(t); solta(); } if (!a.v && pend.includes(a)) prevejo(a);
      });
    },
    depois(k, ms, a, d) { noAnfitriao(E => E.depois(k, ms, a, d)); }, cancela(k) { noAnfitriao(E => E.cancela(k)); },
    get pronto() { return pronto; },
    nova() { return troca({ s: [], c: [], p: novaPartida() }, 0); },
    salvos: () => leSalvos().map(x => ({ id: x.id, quando: x.quando, sala: x.sala, nomes: (x.nomes || []).map(String), chaves: Object.fromEntries(x.d.s) })),
    continua(id) { const x = leSalvos().find(x => x.id === id); return !!x && troca(x.d, x.d.h || 0); },
    apagaSalvo(id) { disco.apaga(SALVO + id); disco.grava(SALVO + 'lista', JSON.stringify(leSalvos().map(x => x.id).filter(i => i !== id))); },
    _salva: salva, _versao: () => [m[0], m[1], v, resumo()], _pend: () => pend.length,
  };
}

export const estado = criaEstado(redePadrao);
if (typeof addEventListener === 'function' && typeof document !== 'undefined') addEventListener('pagehide', () => estado._salva());
