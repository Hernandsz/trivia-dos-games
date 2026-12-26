// Capítulo 2. Regras (no anfitrião) e ligação das peças. Textos em cap2_textos.js, cenário em cap2_cena.js.
import { THREE, P, G, escuta, regraDocs, regraMedo, recolhe, ligaDocs, leDoc, falas, medos, comenta, encerra, entradas } from './cap1_comum.js';
import { documentos as docs1 } from './cap1_textos.js';
import { documentos, objetivos, dicas, itens as textoItens, t, falaVoz } from './cap2_textos.js';
import { cenario, MARCAS, XR } from './cap2_cena.js';
import { NOMES, desenhoCanvas } from './cap2_retratos.js';
import { K } from './cap2_pecas.js';

const CERTO = ['Helena', 'Otávio', 'Lívia', 'Rui', 'Marta'], SOMAS = [60, -60, 5, -5, 1, -1], VOZ = documentos.find(d => d.id === 'c2.voz').texto.split('\n');
const comGrupo = (E, id) => { const i = E.get('item.' + id); return !!i && !i.usado && (!!i.dono || i.onde === 'grupo'); };
const gasta = (E, id) => E.set('item.' + id, { ...E.get('item.' + id), usado: true });
/** minutos no mostrador de doze horas */
const total = r => ((r?.h ?? 11) % 12) * 60 + (r?.m ?? 0), hora = m => { m = ((m % 720) + 720) % 720; return { h: Math.floor(m / 60) || 12, m: m % 60 }; };
const macio = q => q * q * (3 - 2 * q), volta = a => Math.atan2(Math.sin(a), Math.cos(a));

function regras(estado) {
  regraDocs(estado, 'c2', documentos);
  estado.regra('c2.entra', (d, _, E) => { E.set('c2.lido.voz', true); if (!E.get('c2.vozEm')) E.set('c2.vozEm', E.agora() + 5000); });
  estado.regra('c2.retrato', (d, _, E) => {
    if (!d || ![1, 2, 3, 4, 5].includes(d.i) || !(d.nome === null || NOMES.includes(d.nome)) || E.get('c2.gaveta')) return;
    if (d.nome) for (let k = 1; k <= 5; k++) if (k !== d.i && E.get('c2.retrato.' + k) === d.nome) E.set('c2.retrato.' + k, null);
    E.set('c2.retrato.' + d.i, d.nome); const L = CERTO.map((_, k) => E.get('c2.retrato.' + (k + 1)));
    if (L.every((n, k) => n === CERTO[k])) E.set('c2.gaveta', true); else if (L.every(Boolean)) E.evento('c2.erro', { alvo: 'retratos' });
  });
  estado.regra('c2.vidro.abre', (d, _, E) => { if (E.get('c2.vidro') || !comGrupo(E, 'chave_relogio')) return; gasta(E, 'chave_relogio'); E.set('c2.vidro', true); });
  estado.regra('c2.relogio.move', (d, _, E) => { if (!SOMAS.includes(d?.min) || !E.get('c2.vidro') || E.get('c2.hora')) return; E.set('c2.relogio', hora(total(E.get('c2.relogio')) + d.min)); });
  estado.regra('c2.relogio.tenta', (d, _, E) => { if (!E.get('c2.vidro') || E.get('c2.hora')) return; const m = total(E.get('c2.relogio')); if (m === 648) { E.set('c2.horaEm', E.agora()); E.set('c2.hora', true); } else E.evento('c2.erro', { alvo: 'relogio', atras: m === 672 }); });
  estado.regra('c2.desenho.poe', (d, _, E) => { if (E.get('c2.desenho') || !comGrupo(E, 'desenho')) return; gasta(E, 'desenho'); E.set('c2.desenho', true); });
  estado.regra('c2.manequim', (d, _, E) => { if (typeof d?.marca !== 'string' || !Object.hasOwn(MARCAS, d.marca) || !E.get('c2.hora') || E.get('c2.visao')) return; E.set('c2.manequim', d.marca); });
  estado.regra('c2.confere', (d, _, E) => { if (!E.get('c2.desenho') || E.get('c2.visao')) return; const m = E.get('c2.manequim') || 'A'; if (m === 'C') { E.set('c2.visao', true); recolhe(E, 'c2', documentos); } else E.evento('c2.erro', { alvo: 'espelho', marca: m }); });
  regraMedo(estado, 'c2', { pescoco: E => E.get('c2.hora') && !E.get('c2.visao'), porta: E => E.get('c2.desenho') && !E.get('c2.visao') });
}

let leDesenho = null; // o inventário chama por aqui

function monta(ctx) {
  const { motor, estado, ui, audio, sala } = ctx, V = cenario(ctx), som = (n, o) => audio?.toca?.(n, o), pos = o => o.getWorldPosition(new THREE.Vector3());
  const desl = [ligaDocs(ctx, 'c2', documentos, docs1)], on = (k, f) => desl.push(escuta(estado, k, f)), tem = k => !!estado.get('c2.' + k), usa = (o, texto, fn, extra) => motor.interage(o, { texto, usa: fn, ...extra }), diz = s => ui.aviso(s), ler = (id, op) => leDoc(ctx, 'c2', documentos, id, op);
  const marcaAtual = () => MARCAS[estado.get('c2.manequim')] ? estado.get('c2.manequim') : 'A';
  let vivo = true, tq = 0; const depois = (ms, fn) => setTimeout(() => { if (vivo) fn(); }, ms);
  entradas(ctx, 'c2', [[-4.2, 3.3], [-2.6, 3.3], [-4.3, 2.6], [-2.2, 2.9], [-4.4, 1.9]]); estado.acao('c2.entra', {});
  const fala = falas(ctx, { quem: falaVoz, linhas: VOZ, chave: 'c2.vozEm' });
  for (const o of [V.pasta, V.bilhete, V.ficha, V.nota, V.chave, V.placaCapa, V.papelVidro, V.desenhoRel]) o.userData.importante = true;
  for (const o of [V.portaQ, V.portaServ, V.portaEst, V.portaSala, V.aparador, V.relogio, V.cavalete, V.manequim, V.moldura, V.espelho.malha, V.chapeleira, V.planta, V.marcaK, ...V.marcas, ...V.retratos, ...Object.values(V.placas)]) o.userData.enigma = true;

  /* leituras e o que só responde */
  usa(V.pasta, t.processo, () => ler('c2.depoimento')); usa(V.bilhete, t.bilhete3, () => ler('c2.bilhete3')); usa(V.ficha, t.ficha, () => ler('c2.retratos')); usa(V.placaCapa, t.placa, () => ler('c2.capa')); usa(V.chapeleira, t.placa, () => ler('c2.capa'));
  usa(V.folha, t.folha, () => { som('papel'); ui.le({ titulo: t.folhaTitulo, estilo: 'datilografado', paginas: [t.folhaTexto] }); }); usa(V.vidro, t.dentes, () => { som('vidro.toca', { pos: pos(V.vidro), vol: .5 }); comenta(ctx, t.dentesFala, 3600); depois(3700, () => comenta(ctx, t.dentesEtiqueta, 4200)); });
  for (const [o, s, l] of [[V.portaEst, t.estudio, t.porta], [V.noAr, t.estudio, t.olhar], [V.portaServ, t.servico, t.porta], [V.portaQ, t.extras.quarto, t.olhar], [V.planta, t.extras.planta, t.olhar], [V.estante, t.extras.estante, t.olhar], [V.poltrona, t.extras.poltrona, t.olhar], [V.quadro, t.extras.quadro, t.olhar]]) usa(o, l, () => { if (l === t.porta) som('porta.trancada', { pos: pos(o), vol: .7 }); diz(s); });
  usa(V.portaSala, () => tem('visao') ? null : t.porta, () => { som('porta.trancada', { pos: pos(V.portaSala) }); diz(t.sala); });

  /* retratos */
  const nomeDe = i => estado.get('c2.retrato.' + i) || null;
  V.retratos.forEach((q, k) => {
    const i = k + 1, perto = () => motor.foco({ pos: [XR[k], 1.62, -2.98], alvo: [XR[k], 1.62, -4], titulo: nomeDe(i) || t.qualNome, fov: 58 });
    usa(q, () => tem('gaveta') ? t.olhar : nomeDe(i) ? t.trocaPlaca : t.poePlaca, async () => { if (tem('gaveta')) return perto(); const r = await ui.pergunta({ titulo: t.qualNome, opcoes: [...NOMES.map(n => ({ texto: n, valor: n })), { texto: t.extras.perto, valor: '*' }] }); if (!vivo) return; if (r === '*') perto(); else if (NOMES.includes(r)) estado.acao('c2.retrato', { i, nome: r }); }, { dist: 2.6 });
  });
  // plaquinha fica sob o retrato, ou deitada no aparador quando sobra
  const voo = {}, arruma = ini => NOMES.forEach((n, k) => {
    const p = V.placas[n], i = [1, 2, 3, 4, 5].find(j => nomeDe(j) === n) || 0; if (!ini && voo[n] === i) return; voo[n] = i;
    const A = p.position.clone(), ra = p.rotation.x, B = i ? new THREE.Vector3(XR[i - 1], 1.235, -3.985) : new THREE.Vector3(1.98 + (k % 3) * .32, .843, -3.62 - Math.floor(k / 3) * .13), rb = i ? 0 : -Math.PI / 2;
    if (ini) { p.position.copy(B); p.rotation.x = rb; return; } motor.anima(520, q => { if (voo[n] !== i) return; const s = macio(q); p.position.lerpVectors(A, B, s); p.position.z += Math.sin(q * Math.PI) * .12; p.rotation.x = ra + (rb - ra) * s; });
  });
  arruma(true); for (let i = 1; i <= 5; i++) on('c2.retrato.' + i, (v, _, k, ini) => { if (ini) return; if (v) som('metal.range', { pos: [XR[i - 1], 1.2, -3.9], vol: .3 }); arruma(false); });
  for (const n of NOMES) usa(V.placas[n], () => tem('gaveta') ? null : t.olhar, () => diz(n + '.'));
  usa(V.aparador, () => tem('gaveta') ? t.nota : t.ficha, () => ler(tem('gaveta') ? 'c2.relojoeiro' : 'c2.retratos')); usa(V.gaveta, () => tem('gaveta') ? t.nota : t.olhar, () => { if (tem('gaveta')) return ler('c2.relojoeiro'); som('gaveta.trancada', { pos: pos(V.gaveta), vol: .6 }); diz(t.extras.aparador); });
  usa(V.nota, t.nota, () => ler('c2.relojoeiro'), { quando: () => tem('gaveta') }); usa(V.chave, t.chave, () => { som('chave.pega'); estado.acao('item.pegar', { id: 'chave_relogio' }); diz(textoItens.chave_relogio.descricao); }, { quando: () => tem('gaveta') });
  on('c2.gaveta', (v, _, k, ini) => { if (!v) return; if (ini) return P.move(V.gaveta, 1); som('enigma.resolvido'); depois(500, () => { som('gaveta.abre', { pos: pos(V.gaveta) }); diz(t.gavetaAbriu); motor.anima(900, q => P.move(V.gaveta, 1 - (1 - q) ** 3)); }); });
  const naSala = id => { const i = estado.get('item.' + id); return !i || (!i.dono && !i.usado && i.onde !== 'grupo'); }, veItens = () => { V.chave.visible = naSala('chave_relogio'); V.desenhoRel.visible = tem('hora') && naSala('desenho'); }; on('item.chave_relogio', veItens); on('item.desenho', veItens); veItens();

  /* relógio: os ponteiros respondem na hora a quem mexe; os passos seguem em fila e o valor do anfitrião manda no fim */
  const pr = V.relogio.userData.partes, posR = pos(V.relogio).setY(1.4), ligado = () => tem('vidro') && !tem('hora'); let quer = total(estado.get('c2.relogio')), mostra = quer, fila = 0, tFila = 0, ultimo = 0, anda = false, tique = null, mudo = 0, badalou = null;
  const poeHora = m => { pr.minutos.rotation.z = -(m % 60) * Math.PI / 30; pr.horas.rotation.z = -m / 60 * Math.PI / 6; }; poeHora(mostra);
  const passo = () => { const s = SOMAS.find(q => Math.sign(q) === Math.sign(fila) && Math.abs(q) <= Math.abs(fila)); if (!s) return fila = 0; fila -= s; estado.acao('c2.relogio.move', { min: s }); };
  const soma = min => { if (!ligado()) return; quer += min; fila += min; ultimo = performance.now(); som('relogio.corda', { pos: posR, vol: .3 }); };
  const acerta = () => { const d = ((total(estado.get('c2.relogio')) - quer) % 720 + 1080) % 720 - 360; quer += d; ultimo = 0; };
  on('c2.relogio', (v, _, k, ini) => { if (ini) return poeHora(mostra = quer = total(v)); if (!fila && !ultimo) acerta(); });
  const mexeRelogio = () => motor.foco({ pos: [-3.96, 1.52, -1.5], alvo: [-4.7, 1.49, -1.5], titulo: t.tituloRelogio, enquanto: ligado, fov: 58 }), aperta = p => { P.move(p, 1); motor.anima(180, q => P.move(p, 1 - q)); };
  for (const [p, min] of V.teclas.userData.teclas) motor.clicavel(p, () => { aperta(p); soma(min); }, { quando: ligado });
  motor.clicavel(V.teclas.userData.soltar, () => { aperta(V.teclas.userData.soltar); while (fila) passo(); estado.acao('c2.relogio.tenta', {}); }, { quando: ligado });
  for (const [p, min] of [[pr.minutos, 60], [pr.horas, 720]]) { let feito = 0; motor.arrastavel(p, { quando: ligado, aoPegar: () => { feito = 0; }, aoMover: i => { const alvo = Math.round(i.giro / (2 * Math.PI) * min); if (alvo !== feito && Number.isFinite(alvo)) { soma(alvo - feito); feito = alvo; } } }); }
  const imagem = desenhoCanvas(true); leDesenho = () => ler('c2.desenho', { imagens: [{ imagem }] });
  const pega = () => { som('papel', { pos: posR }); estado.acao('item.pegar', { id: 'desenho' }); leDesenho(); }; usa(V.desenhoRel, t.dentro, pega);
  usa(V.relogio, () => tem('hora') ? (V.desenhoRel.visible ? t.dentro : t.relogio) : t.ponteiros, () => {
    if (tem('hora')) return V.desenhoRel.visible ? pega() : diz(t.relogioDepois);
    if (tem('vidro')) return mexeRelogio(); if (!comGrupo(estado, 'chave_relogio')) { som('gaveta.trancada', { pos: posR }); return diz(t.vidroTrancado); }
    estado.acao('c2.vidro.abre', {}); depois(1300, () => { if (ligado() && !motor.focado) mexeRelogio(); });
  }, { dist: 2.4 });
  on('c2.vidro', (v, _, k, ini) => { if (!v) return; if (ini) { V.teclas.visible = true; return P.move(pr.porta, .85); } som('chave.gira', { pos: posR }); motor.anima(1100, q => { P.move(pr.porta, .85 * macio(q)); if (q > .5) V.teclas.visible = true; }, () => { V.teclas.visible = true; }); });
  on('c2.hora', (v, _, k, ini) => { if (!v) return; anda = true; fila = 0; veItens(); if (!ini) { som('relogio.badala', { pos: posR }); som('enigma.resolvido'); } tique ||= som('relogio.tique', { laco: true, pos: posR, vol: .7 }); });
  desl.push(estado.aoEvento('c2.erro', d => {
    if (d?.alvo === 'retratos') diz(t.nomeTrocado);
    if (d?.alvo === 'relogio') { som('metal.range', { pos: posR, vol: .4 }); diz(d.atras ? t.adiantado : t.penduloPara); motor.anima(2600, q => { if (!anda) pr.pendulo.rotation.z = Math.sin(q * Math.PI * 4) * .13 * (1 - q); }); }
    if (d?.alvo === 'espelho') diz(d.marca === 'B' ? t.espelhoB : t.espelhoVazio);
  }));

  /* manequim */
  const man = V.manequim, cxM = sala.parede(0, 0, .1, .1, 0, 1.7); let espera = false, movendo = false, virada = 0;
  const longe = () => Math.hypot(motor.jogador.pos.x - man.position.x, motor.jogador.pos.z - man.position.z) > .62;
  // a caixa só vale quando não prende ninguém dentro dela
  const poeCaixa = () => { const { x, z } = man.position; cxM.poe(x - .24, z - .24, x + .24, z + .24, 0, 1.7); espera = !longe(); cxM.ativa = !espera; };
  const olhaPorta = q => { virada = q; V.cabeca.rotation.y = volta(Math.atan2(-3.5 - man.position.x, 4 - man.position.z) - man.rotation.y) * q; };
  const poeMan = m => { const [x, z, r] = MARCAS[m]; man.position.set(x, 0, z); man.rotation.y = G(r); olhaPorta(virada); poeCaixa(); }; poeMan(marcaAtual());
  let vez = 0; on('c2.manequim', (v, _, k, ini) => {
    if (ini || !MARCAS[v]) return; const n = ++vez, A = man.position.clone(), ra = man.rotation.y, [x, z, r] = MARCAS[v], dr = volta(G(r) - ra); cxM.ativa = espera = false; movendo = true; som('movel.arrasta', { pos: A, vol: .7 });
    motor.anima(2000, q => { if (n !== vez) return; const s = macio(q); man.position.set(A.x + (x - A.x) * s, 0, A.z + (z - A.z) * s); man.rotation.y = ra + dr * s; olhaPorta(virada); }, () => { if (n !== vez) return; movendo = false; poeMan(marcaAtual()); if (V.espelho.nitido) V.espelho.refaz(); });
  });
  usa(man, () => tem('hora') && !tem('visao') ? t.manequim : t.manequimAntes, async () => { if (!tem('hora') || tem('visao')) return diz(t.extras.manequim); const r = await ui.pergunta({ titulo: t.aondeLevar, opcoes: Object.entries(t.marcas).map(([valor, texto]) => ({ texto, valor })) }); if (vivo && MARCAS[r] && r !== marcaAtual()) estado.acao('c2.manequim', { marca: r }); });
  usa(V.cabeca, t.capuz, () => { som('papel', { pos: pos(V.cabeca), vol: .4 }); comenta(ctx, t.capuzFala); });
  for (const m of V.marcas) usa(m, t.marca, () => diz(t.marcas[m.name.slice(-1)] + '.')); usa(V.marcaK, t.marca, () => diz(t.marcaK));

  /* espelho e cavalete */
  const naK = () => Math.hypot(motor.jogador.pos.x - K.x, motor.jogador.pos.z - K.z) <= .9;
  const daMarca = () => motor.foco({ pos: [K.x, K.olho, K.z], alvo: [-.5, 1.22, -3.95], titulo: t.espelho, fov: 21, luz: false, enquanto: () => !tem('visao') }), comDesenho = () => tem('desenho') || comGrupo(estado, 'desenho');
  usa(V.espelho.malha, t.espelho, info => { if (naK()) return daMarca(); diz(info?.dist < 2.2 ? t.espelhoPerto : t.borrado); }, { dist: 9 });
  usa(V.cavalete, () => tem('visao') ? t.papelVidro : tem('desenho') ? t.conferir : comDesenho() ? t.encaixar : naK() ? null : t.cavalete, () => { if (tem('visao')) return ler('c2.conclusao'); if (tem('desenho')) { if (naK()) daMarca(); return estado.acao('c2.confere', {}); } if (!comDesenho()) return diz(t.vidroVazio); som('vidro.toca', { pos: pos(V.cavalete) }); estado.acao('c2.desenho.poe', {}); });
  on('c2.desenho', v => { V.folhaVidro.visible = !!v; });
  on('c2.visao', (v, _, k, ini) => {
    if (!v) return; V.papelVidro.visible = true; V.cxSala.ativa = false; const f = V.portaSala.userData.partes.folha;
    if (ini) P.move(f, .8); else { som('enigma.resolvido'); depois(900, () => { const p = pos(V.portaSala); som('porta.destranca', { pos: p }); som('porta.abre', { pos: p }); motor.anima(1600, q => P.move(f, .8 * macio(q))); }); }
    encerra(ctx, 'c2', 'c2_fim', ini ? '' : t.recolhe);
  });

  /* medo */
  const fq = V.portaQ.userData.partes.folha, ninguemVe = () => !motor.medo?.alguemVe?.(man); let desdeHora = 0; P.move(fq, .92);
  const M = medos(ctx, 'c2', [
    { nome: 'pescoco', pronto: () => tem('hora') && !tem('visao') && !movendo && (desdeHora > 20 || ninguemVe()), espera: 3000, faz: ({ tarde, vol }) => { olhaPorta(1); if (V.espelho.nitido) V.espelho.refaz(); if (tarde) return; mudo = 2; tique?.volume?.(0); som('mecanismo', { pos: pos(man).setY(1.6), vol: .45 * vol }); ui.legenda('', t.medoPescoco, 4000); } },
    { nome: 'porta', pronto: () => tem('desenho') && !tem('visao') && naK(), espera: 1500, faz: ({ tarde, vol }) => { if (tarde) return P.move(fq, 0); const p = [-3.5, 1, 4]; som('porta.range', { pos: p, vol }); ui.legenda('', t.medoPorta, 5000); motor.anima(4200, q => P.move(fq, .92 * (1 - q)), () => { P.move(fq, 0); som('porta.fecho', { pos: p, vol: .8 * vol }); }); } },
  ]);

  return {
    quadro(dt) {
      tq += dt; fala.quadro(); M.quadro(dt); if (tem('hora')) desdeHora += dt;
      if (fila && (tFila += dt) > .12) { tFila = 0; passo(); } if (!fila && ultimo && performance.now() - ultimo > 1500) acerta();
      if (anda) {
        pr.pendulo.rotation.z = Math.sin(tq * Math.PI) * .13; const m = Math.max(0, estado.agora() - (estado.get('c2.horaEm') || estado.agora())) / 60000, n = Math.floor(m / 10); quer = 648 + m;
        if (badalou === null) badalou = n; else if (n > badalou) { badalou = n; som('relogio.badala', { pos: posR, vol: .6 }); ui.legenda('', t.bate, 3000); }
      }
      if (Math.abs(quer - mostra) > 1e-4) { const d = quer - mostra; poeHora(mostra = Math.abs(d) < .1 ? quer : mostra + d * Math.min(1, dt * 9)); }
      if (mudo > 0 && (mudo -= dt) <= 0) tique?.volume?.(.7);
      if (espera && longe()) { espera = false; cxM.ativa = true; }
      const k = naK(); V.espelho.mostra(k); V.cavalete.userData.alvo.visible = !k || comDesenho(); // da marca, sem o desenho, a mira passa pelo vidro até o espelho
    },
    desmonta() { vivo = false; leDesenho = null; desl.forEach(f => f?.()); M.para(); fala.para(); tique?.para?.(); V.espelho.solta(); },
    autoteste: [...CERTO.map((nome, k) => ['c2.retrato', { i: k + 1, nome }]), ['item.pegar', { id: 'chave_relogio' }], ['c2.vidro.abre', {}], ...[-5, -5, -1, -1].map(min => ['c2.relogio.move', { min }]), ['c2.relogio.tenta', {}], ['item.pegar', { id: 'desenho' }], ['c2.desenho.poe', {}], ['c2.manequim', { marca: 'C' }], ['c2.confere', {}]],
    pecas: V,
  };
}

export { documentos };
export default {
  id: 'c2', nome: 'O hall', entrada: { x: -3.5, y: 0, z: 3, rotY: 0 }, regras, monta, documentos, ambiente: 'casa', musica: 'investigacao',
  itens: { chave_relogio: textoItens.chave_relogio, desenho: { ...textoItens.desenho, examina: () => leDesenho?.() } },
  objetivo: e => e.get('c2.visao') ? null : e.get('c2.hora') ? objetivos.vulto : e.get('c2.gaveta') ? objetivos.relogio : objetivos.retratos,
  dicas: [
    { id: 'c2.d4', titulo: dicas.retratos[0], quando: e => !e.get('c2.gaveta'), niveis: dicas.retratos[1] },
    { id: 'c2.d5', titulo: dicas.relogio[0], quando: e => !!e.get('c2.gaveta') && !e.get('c2.hora'), niveis: dicas.relogio[1] },
    { id: 'c2.d6', titulo: dicas.vulto[0], quando: e => !!e.get('c2.hora') && !e.get('c2.visao'), niveis: dicas.vulto[1] },
  ],
};
