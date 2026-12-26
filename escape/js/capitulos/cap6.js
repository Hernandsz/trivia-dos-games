// Capítulo 6. Regras e termos em cap6_regras.js, modelos em cap6_pecas.js, cenário em cap6_cena.js, textos em cap6_docs.js.
import textos from './cap6_docs.js';
import { regras, BLOCOS, TERMOS, OPCOES, FREQ, blocoAberto, podeVotar } from './cap6_regras.js';
import { apoio, presentes, temItem } from './cap5_comum.js';
import { CHAVES } from './cap6_pecas.js';
import { cenario } from './cap6_cena.js';

let est = null; const G = (k, p) => est?.get(k, p);
export const documentos = textos.map(d => /\.(vidro|fita)$/.test(d.id) ? { ...d, quando: e => !!e.get('c6.lido.' + d.id.slice(3)) } : d);
const T = {
  semForca: 'Ainda não há força.', ordem: 'As luzes caem uma a uma. A ordem não é essa.', outra: 'A outra alavanca precisa descer junto.', corrente: 'A corrente de Nestor segura a alavanca.', apagado: 'O quadro está apagado.', caso: 'Primeiro, montem o caso.', trava: 'Não tem maçaneta. Quem abre é quem está do outro lado do vidro.',
  pouco: 'Falta pouco. Um ou dois termos estão errados.', muito: 'Isso aí o Farias assinava embaixo. De novo.', vazio: 'Ainda há lacunas em branco.', prova: 'Falta uma prova que ficou no arquivo.', antes: 'Primeiro, ouçam a fita.', umPorVez: 'Um bloco por vez.', calma: 'Calma. Esperem uns segundos.',
  quase: '[chiado, uma porta, uma voz cortada] Quase no minuto.', chuva: '[chiado e chuva]', badaladas: '[onze badaladas]', empate: 'Empatou. Conversem e votem de novo.', certeza: 'Depois disso não tem volta. Pode ser?', recolhe: 'Vocês recolhem os papéis.', semFita: 'Falta a fita.',
  pano: '"Ainda está pingando."', mancha: '"A mão está do lado de lá. Na altura de quem se apoia para ver melhor."', ela: '"Ela está conferindo os nossos sapatos."',
};

function monta(ctx) {
  const { motor, estado, pecas, ui, audio, sala, rede, filme } = ctx, A = apoio(ctx, 'c6', documentos), ac = (n, d) => estado.acao('c6.' + n, d || {}); est = estado;
  const e = (k, p) => estado.get('c6.' + k, p), eu = () => rede?.eu, diz = (t, ms, tom = 'ruim') => ui.aviso(t, ms || 3800, tom);
  const { g, tx, al, gr, mic, qd, pE, pR, plc, nes, ela, vt, hl, vA, aMesa, cadT, gt, gota, lTx, lM, lQ, lTc } = cenario(ctx, A);
  const som = (n, o) => A.som(n, o);

  motor.interage(pR, { texto: T.trava, usa() { som('porta.trancada', { pos: pR }); ui.legenda(null, T.trava); } });
  motor.interage(pE, { texto: 'Voltar para o estúdio', usa() { som('porta.trancada', { pos: pE }); ui.legenda(null, 'Trancada.'); } });
  motor.interage(plc, { texto: 'Examinar a placa', usa: () => A.le('placa') }); motor.interage(nes, { texto: 'Examinar o papel', usa: () => A.le('nestor') });
  let olhando = null; motor.interage(vA[0], { texto: 'Olhar a sala ao lado', usa() { if (e('bloco2')) ui.legenda(null, T.ela, 4000); else { olhando?.(); ac('lido', { id: 'c6.vidro' }); olhando = A.falas(A.doc('vidro').texto.split('\n').map(x => [null, x]), () => { olhando = null; }); } } }); // o que se vê vira legenda; o caderno guarda o texto
  motor.interage(vA[1], { texto: 'Olhar o pano', usa: () => ui.legenda(null, T.pano, 4500) }); motor.interage(vA[2], { texto: 'Olhar a mancha', usa: () => ui.legenda(null, T.mancha, 4500) });

  // ---- luz e som das máquinas
  let queda = 1, fundo = 0, val = 0; const alvoL = { tx: 5, q: 0, tc: 0 }, agL = { tx: 5, q: 0, tc: 0 };
  const chuva = () => A.laco('chuva', 'chuva', { vol: e('ouviu') ? 0.08 : e('ligado') ? 0.2 : 0.4 }), zumbe = v => A.laco('valv', 'gerador', v ? { vol: v, tom: -7, pos: tx.g } : null);
  A.ve(['c6.ordem', 'c6.chaves', 'c6.ligado', 'c6.bloco2', 'c6.ouviu'], ini => {
    const n = e('chaves') ? 5 : e('ordem', []).length; alvoL.tx = e('ligado') ? 20 : 5 + n * 1.6; alvoL.q = e('ligado') ? 9 : 0; alvoL.tc = e('bloco2') ? 17 : 0;
    if (ini) Object.assign(agL, alvoL); chuva(); zumbe(e('ligado') ? 0.3 : n * 0.03);
  });
  const musica = () => { try { audio?.musica?.(cap.musica); audio?.tensao?.(e('ouviu') ? 1 : e('bloco2') ? 0.85 : e('bloco1') ? 0.6 : e('ligado') ? 0.4 : 0.2); } catch { /* sem som */ } };

  // ════ transmissor
  const livreTx = () => !e('ligado'), forca = () => !!e('chaves') && e('freq', 800) === FREQ;
  motor.interage(tx.g, { texto: () => e('ligado') ? null : e('chaves') ? 'Ajustar a frequência' : 'Mexer nas chaves', usa: () => motor.foco({ objeto: tx.painel, dist: 1.3, titulo: 'Transmissor', enquanto: livreTx }) });
  for (const [id] of CHAVES) motor.clicavel(tx.chaves[id], () => { som('alavanca', { pos: tx.g }); ac('chave', { id }); }, { quando: () => !e('chaves') });
  const posK = {}; A.ve(['c6.ordem', 'c6.chaves'], ini => {
    const o = e('ordem', []); for (const [id] of CHAVES) { const on = !!e('chaves') || o.includes(id), de = posK[id] ?? 0; posK[id] = +on; tx.lampada(id, on); if (ini) tx.gira(id, +on); else if (de !== +on) motor.anima(220, k => tx.gira(id, de + (+on - de) * k)); }
  });
  let fq = 800, mexiF = -1e9; const veFq = ini => { if (!ini && performance.now() - mexiF < 900) return; fq = e('freq', 800); tx.freq(fq); };
  A.ve('c6.freq', ini => { veFq(ini); if (!ini) A.depois(1000, () => veFq(false)); });
  for (const v of [-100, -20, 20, 100]) motor.clicavel(tx.botoes[v], () => { fq = Math.min(1600, Math.max(540, fq + v)); mexiF = performance.now(); tx.freq(fq); som('radio.sintoniza', { pos: tx.g, vol: 0.5 }); ac('freq', { valor: fq }); }, { quando: livreTx });
  for (const n of [1, 2]) {
    motor.interage(al[n].g, { texto: () => e('ligado') || e('alav.' + n, null) ? null : forca() ? 'Baixar a alavanca' : T.semForca, usa() { if (forca()) ac('alavanca', { n }); else { som('metal.range', { pos: al[n].g }); ui.legenda(null, T.semForca); } } });
    let p = 0; A.ve(['c6.alav.' + n, 'c6.ligado', 'c6.alav.presa'], ini => {
      const q = e('ligado') || e('alav.' + n, null) ? 1 : 0; al[n].prende(!!q && !!e('alav.presa')); if (ini) { p = q; return al[n].poe(q); }
      if (p === q) return; const de = p; p = q; som('alavanca', { pos: al[n].g }); motor.anima(q ? 350 : 900, k => al[n].poe(de + (q - de) * k));
    });
  }
  A.evento('c6.corrente', () => { som('metal.corrente'); diz(T.corrente, 4500, 'bom'); });
  A.ve('c6.ligado', ini => { if (!e('ligado') || ini) return; som('gerador.liga', { pos: tx.g }); som('enigma.resolvido'); musica(); });

  // ════ quadro
  let aba = 0, abriu = false; const feitos = () => ({ 1: !!e('bloco1'), 2: !!e('bloco2'), 3: !!e('bloco3') }), vez = () => !e('bloco1') ? 1 : !e('bloco2') ? 2 : e('ouviu') ? 3 : 2, atual = () => aba || vez();
  const porque = n => feitos()[n] || blocoAberto(estado, n) ? null : n === 3 && e('ouviu') && !estado.get('c5.caixa02') ? T.prova : n === 3 && e('bloco2') ? T.antes : T.umPorVez;
  const pintaQ = () => qd.pinta({ bloco: atual(), termos: Object.fromEntries(Object.keys(TERMOS).map(l => [l, e('t.' + l, null)])), feitos: feitos(), travado: { 1: porque(1), 2: porque(2), 3: porque(3) }, apagado: !e('ligado'), aviso: porque(atual()) });
  A.ve(['c6.t.*', 'c6.ligado', 'c6.bloco1', 'c6.bloco2', 'c6.bloco3', 'c6.ouviu', 'c6.final'], (ini, k) => { const termo = !!k?.startsWith('c6.t.'); if (!termo) aba = 0; pintaQ(); if (!ini && termo) som('papel', { pos: qd.g, vol: 0.5 }); });
  motor.interage(qd.g, { texto: () => e('ligado') ? 'Montar o caso' : T.apagado, dist: 2.8, usa() { if (!e('ligado')) return ui.legenda(null, T.apagado); motor.foco({ pos: [-1, 1.62, 2.42], alvo: [-1, 1.62, 4.5], titulo: 'O caso', enquanto: () => !e('final') }); } });
  qd.abas.forEach((o, i) => motor.clicavel(o, () => { aba = i + 1; som('ui.clique'); pintaQ(); }, { quando: () => !!e('ligado') }));
  qd.zonas.forEach((o, i) => motor.clicavel(o, async () => {
    const l = qd.letra[i], n = atual(); if (!l || abriu || !blocoAberto(estado, n)) return; abriu = true;
    const frase = BLOCOS[n].texto.split(/(?<=\.)\s/).find(f => f.includes(`[${l}]`)) || BLOCOS[n].texto;
    try { const r = await ui.pergunta({ titulo: BLOCOS[n].titulo, texto: frase.replace(/\[([a-p])\]/g, (_, q) => q === l ? '______' : e('t.' + q, null) || '(...)'), opcoes: TERMOS[l].map(t => ({ texto: t, valor: t })) }); if (r && A.vivo) ac('termo', { lacuna: l, termo: r }); } finally { abriu = false; }
  }, { quando: () => !!qd.letra[i] && blocoAberto(estado, atual()) }));
  motor.clicavel(qd.confere, () => { const n = atual(); if (e(`quadro${n}.pausa`, 0) > estado.agora()) return diz(T.calma); som('botao'); ac('bloco.tenta', { n }); }, { quando: () => blocoAberto(estado, atual()) });
  for (const n of [1, 3]) A.ve('c6.bloco' + n, ini => { if (!e('bloco' + n) || ini) return; som('enigma.resolvido'); diz(`${BLOCOS[n].titulo}: provado.`, 4000, 'bom'); musica(); });
  let aparece = false; A.ve('c6.bloco2', async ini => {
    if (!e('bloco2')) return; if (!ini) { som('enigma.resolvido'); musica(); ui.fechaTudo?.(); motor.saiFoco(); som('interruptor', { pos: [4.6, 1.5, 0] }); }
    await A.cena('c6_vidro'); aparece = true;
  });

  // ════ gravador
  const usaGr = () => { if (e('ouviu')) return decide(); if (!e('bloco2')) return ui.legenda(null, T.caso); if (!e('fitaPosta')) return temItem(estado, 'fita_seguranca') ? ac('fita.poe') : ui.legenda(null, T.semFita); motor.foco({ objeto: gr.f, dist: 0.72, titulo: 'Contador da fita', enquanto: () => !e('ouviu') }); };
  motor.interage(gr.g, { texto: () => e('final') ? null : e('ouviu') ? 'Decidir' : !e('bloco2') ? T.caso : !e('fitaPosta') ? (temItem(estado, 'fita_seguranca') ? 'Pôr a fita' : T.semFita) : 'Ajustar o contador', usa: usaGr });
  motor.interage(mic, { texto: () => e('final') ? null : e('ouviu') ? 'Decidir' : e('ligado') ? 'Falar ao microfone' : 'Mudo.', usa() { if (e('ouviu')) return decide(); som('botao', { pos: mic }); ui.legenda(null, e('ligado') ? '[o microfone chia. Ninguém responde.]' : 'Mudo.'); } });
  motor.interage(aMesa, { texto: 'Decidir', quando: () => !!e('ouviu') && !e('final'), usa: () => decide() });
  A.ve('c6.fitaPosta', ini => { gr.fita(!!e('fitaPosta')); if (!ini && e('fitaPosta')) som('fita.aperta', { pos: gr.g }); });
  let ct = '000', mexiC = -1e9, roda = 0; const veC = ini => { if (!ini && performance.now() - mexiC < 900) return; ct = e('contador', '000'); gr.conta(ct); };
  A.ve('c6.contador', ini => { veC(ini); if (!ini) A.depois(1000, () => veC(false)); });
  const livreG = () => !!e('fitaPosta') && !e('ouviu'), dig = (i, d) => { const l = [...ct]; l[i] = String((+l[i] + d + 10) % 10); ct = l.join(''); mexiC = performance.now(); gr.conta(ct); som('cadeado.gira'); ac('contador.poe', { valor: ct }); };
  for (let i = 0; i < 3; i++) { motor.clicavel(gr.sobe[i], () => dig(i, 1), { quando: livreG }); motor.clicavel(gr.desce[i], () => dig(i, -1), { quando: livreG }); }
  motor.clicavel(gr.ouvir, () => { if (e('fita.pausa', 0) > estado.agora()) return diz(T.calma); som('fita.aperta', { pos: gr.g }); ac('contador.tenta', { valor: ct }); }, { quando: livreG });
  A.evento('c6.trecho', d => {
    roda = 4; som('radio.chiado', { pos: gr.g, vol: 0.6 }); ui.legenda(null, T[d.qual] || T.chuva, 4200);
    if (d.qual === 'badaladas') for (let i = 0; i < 11; i++) A.depois(i * 380, () => som('relogio.badala', { pos: gr.g, vol: 0.35 })); if (d.qual === 'quase') som('porta.fecha', { pos: gr.g, vol: 0.3 });
  });
  A.ve('c6.ouviu', async ini => {
    if (!e('ouviu')) return; if (!ini) { ui.fechaTudo?.(); motor.saiFoco(); som('enigma.resolvido'); }
    const viu = await A.cena('c6_fita'); if (!A.vivo || ini) return; musica(); if (viu) return;
    roda = 40; A.falas(String(A.doc('fita').texto).split('\n').map(l => { const m = /^([^:[]+): (.*)$/.exec(l); return m ? [m[1], m[2]] : [null, l, null, 5000]; }), () => { roda = 0; }); // sem a cena, ao menos as falas
  });

  // ════ votação
  let decidindo = false; async function decide() {
    if (decidindo || e('final')) return; decidindo = true; try {
      const l = Object.keys(OPCOES).filter(o => podeVotar(estado, o)), meu = e('voto.' + eu(), null), falta = !e('bloco3') && estado.get('c5.caixa02') ? ' No quadro, o bloco "Por quê" ainda está aberto.' : '', n = presentes(rede).length;
      const r = await ui.pergunta({ titulo: 'O que fazer com a fita?', texto: (meu ? `Seu voto: ${OPCOES[meu]}. Ainda dá para mudar.` : n > 1 ? 'Cada pessoa escolhe. Vale a decisão da maioria.' : 'A decisão é sua.') + falta, opcoes: l.map(o => ({ texto: OPCOES[o], valor: o })) }); if (!r || !A.vivo || e('final')) return;
      const s = await ui.pergunta({ titulo: OPCOES[r], texto: T.certeza, opcoes: [{ texto: 'Sim', valor: 'sim' }, { texto: 'Ainda não', valor: 'nao', tipo: 'calma' }] }); if (s === 'sim' && A.vivo) ac('voto', { opcao: r });
    } finally { decidindo = false; }
  }
  A.ve('c6.votos', () => { const v = e('votos', null); if (!v || e('final')) return; const n = e('votantes', []).length, t = presentes(rede).length; if (t > 1 && n < t) diz(`${n} de ${t} já escolheram. A votação fecha em ${Math.max(1, Math.round((v.ate - estado.agora()) / 1000))} segundos.`, 6000, 'bom'); });
  A.ve('c6.final', async ini => {
    const f = e('final', null); if (!f) return; if (!ini) { ui.fechaTudo?.(); motor.saiFoco(); diz(T.recolhe, 3500, 'bom'); }
    A.guardaTudo(); await A.cena('final_' + f); if (A.vivo) ac('fim');
  });

  // ---- recados
  A.evento('c6.erro', d => {
    const meu = d.de === eu(); if (d.alvo === 'forca') { if (meu) ui.legenda(null, T.semForca); return; } if (d.alvo === 'pausa' || d.alvo === 'vazio') { if (meu) diz(d.alvo === 'pausa' ? T.calma : T.vazio); return; }
    if (d.alvo === 'chaves') { som('disjuntor', { pos: tx.g }); som('gerador.falha', { pos: tx.g, vol: 0.6 }); return diz(T.ordem, 4500); }
    if (d.alvo === 'alavanca') { som('metal.bate'); return diz(T.outra, 4500); }
    if (d.alvo === 'empate') return diz(T.empate, 7000, 'bom'); som('erro'); diz(T[d.alvo], 5000);
  });

  // ════ momentos de terror
  let ligHa = 0, b1Ha = 0, t = 0;
  A.medo('halito', () => ligHa > 8, (l, v) => {
    zumbe(0.12); ui.legenda(null, '[o zumbido cai de tom]', 3500); vt.visible = true; fundo = 9; motor.anima(900, k => { queda = 1 - 0.55 * k; }); som('mecanismo', { pos: tx.g, vol: 0.4 * v });
    A.depois(3000, () => motor.anima(500, k => { queda = 0.45 * (1 - k); fundo = 9 * (1 - k); }, () => {
      vt.visible = false; hl.visible = true; hl.material.opacity = 1; motor.anima(600, k => { queda = k; }, () => { zumbe(0.3); motor.anima(5000, k => { hl.material.opacity = 1 - k; }, () => { hl.visible = false; }); });
    }));
  });
  A.medo('sussurro', () => b1Ha > 6, (l, v) => {
    zumbe(0); motor.anima(400, k => { queda = 1 - 0.35 * k; }); ui.legenda(null, '[alguém sussurra atrás do vidro] "Olha lá o que vocês vão escrever."', 4200); som('vento', { pos: [3.1, 1.5, 0], vol: 0.25 * v });
    A.depois(3600, () => { som('porta.tranca', { pos: pR, vol: v }); ui.legenda(null, '[trava]', 2000); }); A.depois(5200, () => { motor.anima(600, k => { queda = 0.65 + 0.35 * k; }); zumbe(0.3); });
  });

  return {
    quadro(dt) {
      t += dt; if (e('ligado')) ligHa += dt; if (e('bloco1')) b1Ha += dt; A.vigia();
      const k = 1 - Math.exp(-dt * 3); for (const n in agL) agL[n] += (alvoL[n] - agL[n]) * k; val += ((e('ligado') ? 1 : (agL.tx - 5) / 15) - val) * k;
      const v = (0.96 + Math.sin(t * 2.3) * 0.04) * queda; lTx.intensity = agL.tx * v; lQ.intensity = agL.q * (0.4 + 0.6 * queda); lM.intensity = 30 * (0.35 + 0.65 * queda); lTc.intensity = agL.tc + fundo; tx.valvulas(val * v);
      const el = aparece && !filme?.tocando; if (ela.visible !== el) ela.visible = el;
      if (el) { pecas.respira(ela, t); const p = motor.jogador.pos; ela.userData.partes.cabeca.rotation.y = Math.max(-0.7, Math.min(0.7, Math.atan2(p.z, 4.6 - p.x))); }
      if (!e('bloco2')) { cadT.rotation.y = 1 + Math.sin(t * 0.5) * 0.5; if (gt) gt.rotation.z = Math.sin(t * 2.1) * 0.04; }
      const c = (t % 2.4) / 0.38; gota.visible = c < 1; gota.position.y = 0.74 - 0.73 * Math.min(1, c * c);
      if (roda > 0) { roda -= dt; gr.eixos[0].rotation.z -= dt * 2; gr.eixos[1].rotation.z -= dt * 3; }
    },
    desmonta() { A.fecha(); void g; }, autoteste,
  };
}

const termos = (l, v) => [...l].map((lacuna, i) => ['c6.termo', { lacuna, termo: v[i] }]);
const comum = [...['ventilador', 'filamento', 'antena', 'grade', 'alta'].map(id => ['c6.chave', { id }]), ['c6.freq', { valor: 1180 }], ['c6.alavanca', { n: 1 }], ['c6.alavanca', { n: 2 }], ...termos('abcde', ['22h48', 'Celeste', 'porta de serviço', 'ao vivo no estúdio', '22h55']), ['c6.bloco.tenta', { n: 1 }],
  ...termos('fghijk', ['02/05/2013', 'uma colagem de programas antigos', 'Celeste', 'o corte em ziguezague', 'dentro deste prédio', 'o relógio do hall tocando na ligação']), ['c6.bloco.tenta', { n: 2 }], ['c6.fita.poe', {}], ['c6.contador.tenta', { valor: '372' }]];
const bloco3 = [...termos('lmnop', ['17/01/1979', 'Otávio', 'o aviso da barragem', 'Inês', 'Celeste']), ['c6.bloco.tenta', { n: 3 }]];
export const autotestes = { ar: [...comum, ['c6.voto', { opcao: 'ar' }]], silencio: [...comum, ['c6.voto', { opcao: 'silencio' }]], voz: [...comum, ...bloco3, ['c6.voto', { opcao: 'voz' }]] }, autoteste = autotestes.voz;

const cap = {
  id: 'c6', nome: 'O transmissor', entrada: { x: -2, y: 0, z: -3.6, rotY: Math.PI }, documentos, monta, autoteste, autotestes,
  regras(estado) { est = estado; regras(estado, documentos); },
  ambiente: 'tunel', get musica() { return G('c6.ouviu') ? 'triste' : G('c6.bloco1') ? 'tensao' : 'investigacao'; },
  objetivo: s => s.get('c6.final') ? null : s.get('c6.ouviu') ? 'Decidam o que fazer com a fita.' : s.get('c6.bloco2') ? 'Ouçam o minuto que falta.' : s.get('c6.ligado') ? 'Provem quem fez isso.' : 'Liguem o transmissor.',
  itens: { fita_seguranca: { nome: 'Fita de segurança', descricao: 'Estava no cofre do estúdio. Tem uma etiqueta colada.', icone: 'fita', examina: async c => { const { documentos: l } = await import('./cap5.js'), d = l.find(x => x.id === 'c5.etiqueta'); return c.ui.le({ id: d.id, titulo: d.titulo, estilo: d.estilo, paginas: d.texto }); } } },
  dicas: [
    { id: 'e16', titulo: 'O transmissor', quando: s => !s.get('c6.ligado'), niveis: ['Há instruções dos dois lados da sala: a placa do transmissor e o papel na alavanca da antena.', 'Ventilador primeiro, alta tensão por último, antena colada no filamento. A frequência é a da rádio da família.', 'Ventilador, filamento, antena, grade, alta tensão. Frequência 1180. Baixem as duas alavancas juntos.'] },
    { id: 'e17', titulo: 'O quadro', quando: s => !!s.get('c6.ligado') && !s.get('c6.bloco2'), niveis: ['Usem o caderno. O hall, a ligação e a oficina respondem quase tudo.', 'Procurem o ziguezague: na colcha, na etiqueta da camisa, na maleta. E lembrem do que se ouvia ao fundo da ligação.', 'Bloco 1: 22h48, Celeste, porta de serviço, ao vivo no estúdio, 22h55. Bloco 2: 02/05/2013, colagem, Celeste, ziguezague, dentro deste prédio, relógio do hall.'] },
    { id: 'e18', titulo: 'O minuto que falta', quando: s => !!s.get('c6.bloco2') && !s.get('c6.ouviu'), niveis: ['A etiqueta da fita dá dois pontos do contador. O mural da oficina tinha um horário sem cartão.', 'São 6 números por minuto. Contem os minutos de 22h00 até 23h02.', '62 minutos vezes 6 são 372.'] },
    { id: 'e17c', titulo: 'O bloco "Por quê"', quando: s => blocoAberto(s, 3), niveis: ['Isso não está nesta sala. Está no arquivo do estúdio, na caixa que mandava não arquivar.', 'Abram o caderno e releiam o que saiu da caixa 02 com o quadro na frente: a data, o assunto e os nomes citados.', 'A caixa 02 do arquivo: 17/01/1979, Otávio, o aviso da barragem, Inês, Celeste.'] },
  ],
};
export default cap;
