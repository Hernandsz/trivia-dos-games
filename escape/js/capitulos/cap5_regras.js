// Regras do capítulo 5: só estado, sem 3D. Rodam no anfitrião.
import { regraLido, regraMedo, temItem, contaErro, emPausa, presentes } from './cap5_comum.js';
import { SIMBOLOS } from './cap5_pecas.js';

const CERTA = { triangulo: 1, quadrado: 2, circulo: 3, cruz: 4, onda: 5 }, inteiro = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const FONE_MS = 30000;
export function regras(estado, docs) {
  const R = (n, f) => estado.regra(n, f), erro = (E, alvo, d = {}) => E.evento('c5.erro', { alvo, ...d });
  regraLido(estado, 'c5', docs);
  regraMedo(estado, 'c5', { surdo: E => !E.get('c5.cofre'), macaneta: E => !!E.get('c5.mesa') && !E.get('c5.cofre') });
  const lido = (E, ...l) => l.forEach(n => E.set('c5.lido.' + n, true));
  R('c5.caixa', (d, de, E) => {
    const n = d.n; if (!inteiro(n, 1, 24)) return;
    if (n === 2) { if (!E.get('c5.caixa02')) { E.set('c5.caixa02', true); lido(E, 'aviso', 'lista'); } return; }
    if (emPausa(E, 'c5.caixa')) return erro(E, 'pausa', { de });
    if (n === 13) { if (!E.get('c5.caixa13')) { E.set('c5.caixa13', true); E.set('item.rolo13', { dono: null, onde: 'caixa13', usado: false }); lido(E, 'bilhete5'); } return; }
    if (E.agora() < E.get('c5.caixa.espera', 0)) return;
    E.set('c5.caixa.espera', E.agora() + 2000); const pausa = !E.get('c5.caixa13') && contaErro(E, 'c5.caixa'); erro(E, 'caixa', { n, de, pausa });
  });
  R('c5.cabo', (d, de, E) => {
    if (E.get('c5.mesa') || !SIMBOLOS.includes(d.simbolo) || !(d.canal === null || inteiro(d.canal, 1, 5))) return;
    if (d.canal) for (const s of SIMBOLOS) if (s !== d.simbolo && E.get('c5.cabo.' + s, null) === d.canal) E.set('c5.cabo.' + s, null);
    E.set('c5.cabo.' + d.simbolo, d.canal); E.set('c5.mesaErro', false);
  });
  R('c5.toca', (d, de, E) => {
    if (E.get('c5.mesa')) return;
    if (!E.get('c5.rolo')) { if (!temItem(E, 'rolo13')) return erro(E, 'rolo', { de }); E.set('item.rolo13', { ...E.get('item.rolo13'), usado: true }); E.set('c5.rolo', true); }
    if (SIMBOLOS.some(s => !E.get('c5.cabo.' + s, null))) return erro(E, 'faltaCabo', { de });
    if (SIMBOLOS.some(s => E.get('c5.cabo.' + s) !== CERTA[s])) { E.set('c5.mesaErro', true); return erro(E, 'mesa', { de }); }
    E.set('c5.mesa', true); E.set('c5.mesaErro', false); lido(E, 'programa');
  });
  R('c5.painel.abre', (d, de, E) => { if (E.get('c5.mesa')) { E.set('c5.painel', true); lido(E, 'bilhete6'); } });
  R('c5.letra', (d, de, E) => {
    if (!E.get('c5.mesa') || E.get('c5.palavra') || !inteiro(d.i, 1, 6) || typeof d.letra !== 'string' || !/^[A-Z]$/.test(d.letra)) return;
    const l = [...E.get('c5.letras', 'AAAAAA')]; l[d.i - 1] = d.letra; E.set('c5.letras', l.join('')); E.set('c5.painel', true);
  });
  R('c5.palavra.tenta', (d, de, E) => {
    if (!E.get('c5.mesa') || E.get('c5.palavra')) return; if (emPausa(E, 'c5.palavra')) return erro(E, 'pausa', { de });
    if (E.get('c5.letras', 'AAAAAA') === 'ESCUTA') E.set('c5.palavra', true); else erro(E, 'palavra', { de, pausa: contaErro(E, 'c5.palavra') });
  });
  R('c5.cofreHora.poe', (d, de, E) => { if (E.get('c5.palavra') && !E.get('c5.cofre') && inteiro(d.h, 1, 12) && inteiro(d.m, 0, 59)) E.set('c5.cofreHora', { h: d.h, m: d.m }); });
  R('c5.cofre.tenta', (d, de, E) => {
    if (!E.get('c5.palavra') || E.get('c5.cofre')) return; if (emPausa(E, 'c5.cofre')) return erro(E, 'pausa', { de });
    const t = E.get('c5.cofreHora', { h: 12, m: 0 }); if (t.h !== 10 || t.m !== 48) return erro(E, 'hora', { de, pausa: contaErro(E, 'c5.cofre') });
    E.set('c5.cofre', true); E.set('c5.cofreEm', E.agora()); E.set('item.fita_seguranca', { dono: null, onde: 'cofre', usado: false });
  });
  // c5.fone guarda quem está com o fone na mão; se a pessoa some ou demora, ele volta a tocar
  R('c5.fone', (d, de, E) => {
    if (!E.get('c5.cofre') || E.get('c5.atendeu') || !de) return; const f = E.get('c5.fone', null);
    if (f && f.de !== de && E.agora() - f.em < FONE_MS && presentes(E).some(j => j.id === f.de)) return;
    E.set('c5.fone', { de, em: E.agora() }); E.depois('c5.fone', FONE_MS, 'c5.fone.larga', {});
  });
  R('c5.fone.larga', (d, de, E) => { const f = E.get('c5.fone', null); if (f && (!de || de === f.de) && !E.get('c5.atendeu')) { E.set('c5.fone', null); E.cancela('c5.fone'); } });
  R('c5.atende', (d, de, E) => {
    if (!E.get('c5.cofre') || E.get('c5.atendeu')) return; const f = E.get('c5.fone', null); if (f && de && f.de !== de) return; E.set('c5.contou', d.contou === true); E.set('c5.atendeu', true); E.set('c5.fone', null); E.cancela('c5.fone'); lido(E, 'ligacao');
  });
  R('c5.avisa', (d, de, E) => E.set('c5.avisou', true));
  R('c5.sai', (d, de, E) => {
    if (!E.get('c5.atendeu') || E.get('c5.saiu')) return; E.set('c5.saiu', true); E.depois('c5.fim', 180000, 'c5.fim', {});
    const f = E.get('item.fita_seguranca', null); if (!f?.dono) E.set('item.fita_seguranca', { dono: null, onde: 'grupo', usado: false });
  });
  R('c5.fim', (d, de, E) => { if (E.get('c5.saiu') && E.get('jogo.capitulo', 'c5') === 'c5') { E.cancela('c5.fim'); E.set('jogo.capitulo', 'c6'); } });
}
