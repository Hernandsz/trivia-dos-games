// Regras do capítulo 6: só estado, sem 3D. Rodam no anfitrião.
import { regraLido, regraMedo, temItem, contaErro, emPausa, presentes } from './cap5_comum.js';

export const ORDEM = ['ventilador', 'filamento', 'antena', 'grade', 'alta'], FREQ = 1180, JANELA = 5000, VOTO_MS = 90000;
// frases dos blocos: [x] é a lacuna x
export const BLOCOS = {
  1: { titulo: 'Naquela noite', letras: 'abcde', texto: 'Às [a], o vulto no espelho era [b], com a capa de Elias, vindo da [c]. Naquele minuto, Elias estava [d]. Às [e], as crianças já estavam no quintal.' },
  2: { titulo: 'Esta noite', letras: 'fghijk', texto: 'Elias morreu em [f]. A voz do alto-falante é [g]. Quem a montou foi [h]. A marca dessa pessoa é [i]. Agora ela está [j], e a prova é [k].' },
  3: { titulo: 'Por quê', letras: 'lmnop', texto: 'Em [l], [m] recebeu [n] e não deixou ler no ar. [o], filha de [p], estava na lista das vítimas.' },
};
export const TERMOS = {
  a: ['22h30', '22h48', '23h00', '23h10', '23h15'], b: ['Lívia', 'Nestor', 'Celeste', 'Augusto Farias', 'Helena'], c: ['porta do estúdio', 'porta da sala', 'porta de serviço'], d: ['na festa', 'ao vivo no estúdio', 'no quintal', 'na porta do estúdio'], e: ['22h50', '22h55', '23h02', '23h15'],
  f: ['18/11/2012', '02/05/2013', '23/06/2013'], g: ['Elias, ao vivo', 'um imitador', 'uma colagem de programas antigos'], h: ['Lívia', 'Nestor', 'Celeste', 'Augusto Farias', 'Irene'], i: ['o corte em ziguezague', 'o corte em diagonal', 'a letra que salta'], j: ['a caminho daqui', 'dentro deste prédio', 'na delegacia'], k: ['o relógio do hall tocando na ligação', 'o barulho da chuva na ligação', 'o carimbo do processo'],
  l: ['07/09/1958', '17/01/1979', '01/03/1980'], m: ['Nestor', 'Otávio', 'Rui'], n: ['uma carta anônima', 'o aviso da barragem', 'uma cobrança'], o: ['Irene', 'Helena', 'Inês'], p: ['Dalva', 'Marta', 'Celeste'],
};
const CERTO = { a: '22h48', b: 'Celeste', c: 'porta de serviço', d: 'ao vivo no estúdio', e: '22h55', f: '02/05/2013', g: 'uma colagem de programas antigos', h: 'Celeste', i: 'o corte em ziguezague', j: 'dentro deste prédio', k: 'o relógio do hall tocando na ligação', l: '17/01/1979', m: 'Otávio', n: 'o aviso da barragem', o: 'Inês', p: 'Celeste' };
export const blocoDe = l => +Object.keys(BLOCOS).find(n => BLOCOS[n].letras.includes(l));
/** o bloco n pode ser mexido agora? serve às regras e à tela */
export const blocoAberto = (E, n) => !!E.get('c6.ligado') && !E.get('c6.bloco' + n) && !E.get('c6.final') && (n === 1 || (n === 2 && !!E.get('c6.bloco1')) || (n === 3 && !!E.get('c6.ouviu') && !!E.get('c5.caixa02')));
export const OPCOES = { ar: 'Pôr a fita no ar', silencio: 'Entregar a fita à Madrinha', voz: 'Abrir o microfone do lado dela' };
export const podeVotar = (E, o) => Object.hasOwn(OPCOES, o) && !!E.get('c6.ouviu') && !E.get('c6.final') && (o !== 'voz' || !!E.get('c6.bloco3'));

export function regras(estado, docs) {
  const R = (n, f) => estado.regra(n, f), erro = (E, alvo, d = {}) => E.evento('c6.erro', { alvo, ...d });
  regraLido(estado, 'c6', docs);
  regraMedo(estado, 'c6', { halito: E => !!E.get('c6.ligado') && !E.get('c6.bloco2'), sussurro: E => !!E.get('c6.bloco1') && !E.get('c6.bloco2') });
  R('c6.chave', (d, de, E) => {
    if (E.get('c6.chaves') || !ORDEM.includes(d.id)) return; const o = E.get('c6.ordem', []); if (o.includes(d.id)) return;
    if (d.id !== ORDEM[o.length]) { E.set('c6.ordem', []); return erro(E, 'chaves', { de, id: d.id }); }
    E.set('c6.ordem', [...o, d.id]); if (o.length === 4) E.set('c6.chaves', true);
  });
  R('c6.freq', (d, de, E) => { if (!E.get('c6.ligado') && Number.isInteger(d.valor) && d.valor >= 540 && d.valor <= 1600 && d.valor % 20 === 0) E.set('c6.freq', d.valor); });
  R('c6.alavanca', (d, de, E) => {
    const n = d.n; if (E.get('c6.ligado') || (n !== 1 && n !== 2)) return; if (!E.get('c6.chaves') || E.get('c6.freq', 800) !== FREQ) return erro(E, 'forca', { de });
    const outra = E.get('c6.alav.' + (3 - n), null), presa = presentes(E).length <= 1 || E.get('c6.alav.falhas', 0) >= 2; if (E.get('c6.alav.' + n, null)) return;
    E.set('c6.alav.' + n, E.agora());
    if (outra && (E.get('c6.alav.presa') || E.agora() - outra <= JANELA)) { E.set('c6.ligado', true); E.cancela('c6.alav'); return; }
    if (presa) { E.set('c6.alav.presa', true); return E.evento('c6.corrente', {}); }
    E.depois('c6.alav', JANELA, 'c6.alav.sobe', {});
  });
  R('c6.alav.sobe', (d, de, E) => {
    if (de || E.get('c6.ligado') || E.get('c6.alav.presa')) return; for (const n of [1, 2]) if (E.get('c6.alav.' + n, null)) E.set('c6.alav.' + n, null);
    E.set('c6.alav.falhas', E.get('c6.alav.falhas', 0) + 1); erro(E, 'alavanca');
  });
  R('c6.termo', (d, de, E) => { const l = d.lacuna; if (typeof l === 'string' && Object.hasOwn(TERMOS, l) && blocoAberto(E, blocoDe(l)) && (d.termo === null || TERMOS[l].includes(d.termo))) E.set('c6.t.' + l, d.termo); });
  R('c6.bloco.tenta', (d, de, E) => {
    const n = d.n; if (![1, 2, 3].includes(n) || !blocoAberto(E, n)) return; const base = 'c6.quadro' + n; if (emPausa(E, base)) return erro(E, 'pausa', { de });
    const L = [...BLOCOS[n].letras]; if (L.some(l => !E.get('c6.t.' + l, null))) return erro(E, 'vazio', { de });
    const ruins = L.filter(l => E.get('c6.t.' + l) !== CERTO[l]).length; if (!ruins) return E.set('c6.bloco' + n, true);
    erro(E, ruins <= 2 ? 'pouco' : 'muito', { de, pausa: contaErro(E, base, 3, 15000) });
  });
  R('c6.fita.poe', (d, de, E) => { if (E.get('c6.fitaPosta') || !E.get('c6.bloco2') || !temItem(E, 'fita_seguranca')) return; E.set('item.fita_seguranca', { ...E.get('item.fita_seguranca'), usado: true }); E.set('c6.fitaPosta', true); });
  R('c6.contador.poe', (d, de, E) => { if (E.get('c6.fitaPosta') && !E.get('c6.ouviu') && typeof d.valor === 'string' && /^\d{3}$/.test(d.valor)) E.set('c6.contador', d.valor); });
  R('c6.contador.tenta', (d, de, E) => {
    if (!E.get('c6.fitaPosta') || E.get('c6.ouviu') || typeof d.valor !== 'string' || !/^\d{3}$/.test(d.valor)) return; if (emPausa(E, 'c6.fita')) return erro(E, 'pausa', { de });
    E.set('c6.contador', d.valor); const v = +d.valor; if (v === 372) { E.set('c6.ouviu', true); E.set('c6.lido.fita', true); return; } if (v === 288) return E.evento('c6.trecho', { qual: 'badaladas' });
    E.evento('c6.trecho', { qual: v >= 366 && v <= 378 ? 'quase' : 'chuva', pausa: contaErro(E, 'c6.fita') });
  });
  // ---- votação: c6.voto.<jogador> = opção; c6.votos = {ate, ordem:[opções, na ordem do primeiro voto]}
  const limpa = E => { for (const k of E.chaves?.('c6.voto.') || E.get('c6.votantes', []).map(i => 'c6.voto.' + i)) E.apaga(k); E.set('c6.votantes', []); E.set('c6.votos', null); E.cancela('c6.votacao'); E.cancela('c6.votoConfere'); };
  const apura = (E, forca) => {
    if (E.get('c6.final')) return; const pr = presentes(E).map(j => j.id), votos = pr.map(i => E.get('c6.voto.' + i, null)).filter(o => o && podeVotar(E, o));
    if (!votos.length) { if (forca) limpa(E); return; } if (!forca && votos.length < pr.length) return;
    const n = {}; for (const o of votos) n[o] = (n[o] || 0) + 1; const max = Math.max(...Object.values(n)), topo = Object.keys(n).filter(o => n[o] === max);
    let vence = topo[0]; if (topo.length > 1) { if (!E.get('c6.empates')) { E.set('c6.empates', 1); limpa(E); return erro(E, 'empate'); } vence = (E.get('c6.votos')?.ordem || []).find(o => topo.includes(o)) || topo[0]; }
    E.cancela('c6.votacao'); E.cancela('c6.votoConfere'); E.set('c6.final', vence); E.depois('c6.fim', 240000, 'c6.fim', {});
  };
  R('c6.voto', (d, de, E) => {
    if (!de || !podeVotar(E, d.opcao)) return; const v = E.get('c6.votos', null) || { ate: E.agora() + VOTO_MS, ordem: [] }, novo = !E.get('c6.votos', null);
    E.set('c6.voto.' + de, d.opcao); const l = E.get('c6.votantes', []); if (!l.includes(de)) E.set('c6.votantes', [...l, de]);
    E.set('c6.votos', { ate: v.ate, ordem: v.ordem.includes(d.opcao) ? v.ordem : [...v.ordem, d.opcao] }); if (novo) E.depois('c6.votacao', VOTO_MS, 'c6.voto.fecha', {});
    E.depois('c6.votoConfere', 3000, 'c6.voto.confere', {}); apura(E, false);
  });
  R('c6.voto.confere', (d, de, E) => { if (E.get('c6.final') || !E.get('c6.votos', null)) return; apura(E, false); if (!de && !E.get('c6.final') && E.get('c6.votos', null)) E.depois('c6.votoConfere', 3000, 'c6.voto.confere', {}); });
  R('c6.voto.fecha', (d, de, E) => { const v = E.get('c6.votos', null); if (v && E.agora() >= v.ate - 500) apura(E, true); });
  R('c6.fim', (d, de, E) => { if (E.get('c6.final') && E.get('jogo.capitulo', 'c6') === 'c6') { E.cancela('c6.fim'); E.set('jogo.capitulo', 'fim'); } });
}
