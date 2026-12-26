// Capítulo 1. Regras (no anfitrião) e ligação das peças. Textos em cap1_textos.js, cenário em cap1_cena.js.
import { THREE, P, G, SIMBOLOS, escuta, regraDocs, regraTenta, regraMedo, recolhe, ligaDocs, leDoc, falas, medos, comenta, encerra, entradas, semAmigos, desenhaEm, plano, novo } from './cap1_comum.js';
import { documentos, objetivos, dicas, t } from './cap1_textos.js';
import { cenario } from './cap1_cena.js';

const OBJ = ['cavalo', 'globo', 'relogio', 'abajur'], CERTO = ['estrela', 'sino', 'lua', 'folha'];
// [x, y, z, rotação] de cada posição; o relógio só muda a hora
const LUGAR = {
  cavalo: [[1.2, 0, .3, G(-90)], [1.2, 0, .3, G(-214)], [1.2, 0, .3, G(80)]],
  globo: [[2.0, 0, 1.9, .4], [2.66, .76, -.5, -HALF()], [2.79, 1.1, .6, -HALF()]],
  abajur: [[2.66, .76, -1.3, 0], [2.79, 1.1, 1.1, 0], [-1.3, .58, -2.2, 0]],
  relogio: [3, 9, 7],
};
function HALF() { return Math.PI / 2; }
const LINHAS = documentos.find(d => d.id === 'c1.fita').texto.split('\n').map(s => s.replace(/^ELIAS \(fita\): /, ''));
const VOZ = documentos.find(d => d.id === 'c1.voz').texto.split('\n');

function regras(estado) {
  regraDocs(estado, 'c1', documentos);
  estado.regra('c1.entra', (d, _, E) => { E.set('c1.lido.voz', true); if (d?.fala && !E.get('c1.vozEm') && !E.get('c1.bau')) E.set('c1.vozEm', E.agora() + 1500); });
  estado.regra('c1.le1', (d, _, E) => { E.set('c1.leu1', true); E.set('c1.lido.bilhete1', true); });
  regraTenta(estado, 'c1', 'bau', '1206');
  estado.regra('c1.arruma', (d, _, E) => {
    if (!d || !OBJ.includes(d.obj) || ![0, 1, 2].includes(d.pos) || !E.get('c1.bau') || E.get('c1.armario')) return;
    E.set('c1.pos.' + d.obj, d.pos); const n = OBJ.filter(o => E.get('c1.pos.' + o) === 2).length;
    if (n === 4) E.set('c1.armario', true); else if (n === 3 && d.pos === 2) E.evento('c1.falta', {});
  });
  estado.regra('c1.ouve', (d, _, E) => { if (!E.get('c1.armario')) return; E.set('c1.ouviu', true); E.set('c1.lido.fita', true); if (E.agora() - (E.get('c1.fitaEm') || 0) > DURA) E.set('c1.fitaEm', E.agora()); });
  estado.regra('c1.disco', (d, _, E) => { if (!d || ![1, 2, 3, 4].includes(d.i) || !SIMBOLOS.includes(d.simbolo) || E.get('c1.porta')) return; E.set('c1.disco.' + d.i, d.simbolo); });
  estado.regra('c1.porta.tenta', (d, _, E) => { if (E.get('c1.porta')) return; if (CERTO.every((s, i) => E.get('c1.disco.' + (i + 1)) === s)) { E.set('c1.porta', true); recolhe(E, 'c1', documentos); } else E.evento('c1.erro', { alvo: 'porta' }); });
  regraMedo(estado, 'c1', { respira: E => E.get('c1.bau') && !E.get('c1.armario'), janela: E => E.get('c1.armario') && !E.get('c1.porta') });
}
const DURA = LINHAS.reduce((a, l) => a + Math.max(1700, l.length * 62 + 900), 600);

function monta(ctx) {
  const { motor, estado, ui, audio, filme, rede, sala } = ctx, som = (n, o) => audio?.toca?.(n, o), pos = o => o.getWorldPosition(new THREE.Vector3());
  const V = cenario(ctx, { pares: Math.min(6, Math.max(1, rede?.jogadores?.().length || 1)) }), desl = [ligaDocs(ctx, 'c1', documentos)], on = (k, f) => desl.push(escuta(estado, k, f));
  const tem = k => !!estado.get('c1.' + k), usa = (o, texto, fn, extra) => motor.interage(o, { texto, usa: fn, ...extra }), diz = s => ui.aviso(s);
  entradas(ctx, 'c1', [[-1.7, .9], [0, .9], [.3, 1.5], [-.6, 1.6], [-1.4, 1.6]]);

  /* abertura e primeira mensagem */
  const fala = falas(ctx, { quem: 'VOZ NO ALTO-FALANTE', linhas: VOZ, chave: 'c1.vozEm', som: pos(V.falante) });
  let vivo = true; Promise.resolve(filme?.toca?.('abertura')).catch(() => false).then(viu => { if (vivo) estado.acao('c1.entra', { fala: !viu && !estado.get('filme.visto.abertura') }); });

  /* leituras */
  for (const o of [V.bilhete, V.jornal, V.sapatos, V.regua, V.colcha, V.casaco, V.fita, V.papelBau, V.retrato]) o.userData.importante = true;
  for (const o of [V.bau, V.cadeado, V.armario, V.porta, V.janela, V.cortina, V.cavalo, V.globo, V.relogio, V.abajur]) o.userData.enigma = true;
  usa(V.bilhete, t.bilhete, () => { estado.acao('c1.le1', {}); leDoc(ctx, 'c1', documentos, 'c1.bilhete1'); });
  usa(V.jornal, t.jornal, () => leDoc(ctx, 'c1', documentos, 'c1.jornal')); usa(V.sapatos, t.sapatos, () => leDoc(ctx, 'c1', documentos, 'c1.sapatos'));
  usa(V.regua, t.regua, () => motor.foco({ pos: [-1.86, 1.16, .1], alvo: [-3, 1.13, .1], titulo: t.tituloRegua, fov: 58 }));
  usa(V.colcha, t.colcha, () => { leDoc(ctx, 'c1', documentos, 'c1.colcha', { imagens: [{ imagem: V.colcha.material.map.image }] }); });
  usa(V.casaco, t.casaco, () => leDoc(ctx, 'c1', documentos, 'c1.casaco'), { quando: () => tem('armario') });
  usa(V.mancha, t.mancha, () => comenta(ctx, t.manchaFala));
  usa(V.envelope, t.pericia, () => ui.le({ titulo: t.periciaTitulo, estilo: 'etiqueta', paginas: [{ imagem: V.pericia, legenda: t.periciaEtiqueta }] }).then(() => vivo && comenta(ctx, t.periciaFala)));
  // o que não é do enigma também responde
  for (const [o, s] of [[V.janela, t.janelaPregada], [V.cortina, t.janelaPregada], [V.falante, t.falanteGrade], [V.criado, t.extras.mudo], [V.enfeites, t.extras.criado], [V.mesa, t.extras.mesa], [V.urso, t.extras.urso], [V.estante, t.extras.estante], [V.brinq, t.extras.brinquedos], [V.quadro, t.extras.quadro], [V.camaA, t.extras.cama], [V.camaB, t.extras.camaB]]) { let vez = 0; usa(o, o === V.janela || o === V.cortina ? t.janela : o === V.falante ? t.falante : t.olhar, () => diz(Array.isArray(s) ? s[vez++ % s.length] : s)); }

  /* baú */
  const valor = [0, 0, 0, 0], gc = V.cadeado.userData.partes, fer = V.bau.userData.ferrolho, larga = V.bau.localToWorld(new THREE.Vector3(...fer));
  const poeCadeado = aberto => { if (aberto) { V.cadeado.position.set(-2.16, .034, 1.42); V.cadeado.rotation.set(-Math.PI / 2, 0, .7); P.move(gc.argola, 1); [1, 2, 0, 6].forEach((v, i) => P.gira(gc.discos[i], v)); } else { V.cadeado.position.set(larga.x + .012, larga.y - .122, larga.z); V.cadeado.rotation.set(0, G(90), 0); } };
  poeCadeado(false);
  gc.discos.forEach((d, i) => motor.clicavel(d, () => { const de = valor[i]; valor[i] = (de + 1) % 10; som('cadeado.gira', { pos: larga }); motor.anima(140, k => P.gira(d, de + k)); }, { quando: () => !tem('bau') }));
  const puxa = () => { const p = estado.get('c1.bau.pausa', 0) > estado.agora(); if (p) return diz(t.cadeadoPausa); estado.acao('c1.bau.tenta', { valor: valor.join('') }); };
  motor.clicavel(gc.argola, puxa, { quando: () => !tem('bau') });
  const mexeCadeado = () => motor.foco({ objeto: V.cadeado, dist: .3, titulo: t.tituloBau, enquanto: () => !tem('bau') });
  usa(V.cadeado, () => tem('bau') ? null : t.cadeado, mexeCadeado);
  const abreFoto = () => leDoc(ctx, 'c1', documentos, 'c1.foto', { imagens: [{ titulo: t.fotoFrente, imagem: V.fotoCanvas }] }), abre2 = () => leDoc(ctx, 'c1', documentos, 'c1.bilhete2');
  usa(V.bau, () => tem('bau') ? t.bau : t.cadeado, async () => { if (!tem('bau')) return mexeCadeado(); const r = await ui.pergunta({ titulo: t.noBau, opcoes: [{ texto: t.bauBilhete, valor: 'b' }, { texto: t.bauFoto, valor: 'f' }] }); if (r === 'b') abre2(); if (r === 'f') abreFoto(); });
  usa(V.papelBau, t.examinaBilhete2, abre2, { quando: () => tem('bau') }); usa(V.retrato, t.examinaFoto, abreFoto, { quando: () => tem('bau') });
  on('c1.bau', (v, _, k, ini) => {
    if (!v) return; const tampa = V.bau.userData.partes.tampa; if (ini) { P.move(tampa, .87); return poeCadeado(true); }
    som('cadeado.abre', { pos: larga }); som('enigma.resolvido'); motor.anima(500, q => P.move(gc.argola, q), () => { poeCadeado(true); som('madeira.range', { pos: larga }); motor.anima(1300, q => P.move(tampa, .87 * q * q * (3 - 2 * q)), () => V.cx.bau.refaz?.()); });
  });
  desl.push(estado.aoEvento('c1.erro', d => {
    if (d?.alvo === 'bau') { som('cadeado.erro', { pos: larga }); diz(d.pausa ? t.cadeadoPausa : t.cadeadoErro); const x = V.cadeado.rotation.z; motor.anima(420, q => { V.cadeado.rotation.z = x + Math.sin(q * 22) * .09 * (1 - q); }); }
    if (d?.alvo === 'porta') { som('porta.trancada', { pos: pos(V.discos) }); diz(t.portaErro); balanca(); }
  }));

  /* o quarto do retrato */
  const poeObj = (o, p) => { if (o === 'relogio') return V.relogio.userData.hora(LUGAR.relogio[p]); const [x, y, z, r] = LUGAR[o][p]; V[o].position.set(x, y, z); V[o].rotation.y = r; };
  const cxObj = {}; for (const o of OBJ) { poeObj(o, estado.get('c1.pos.' + o, 0)); if (o === 'cavalo' || o === 'globo') cxObj[o] = sala.caixa(V[o]); }
  const pedido = {}, nomes = { cavalo: t.cavalo, globo: t.globo, relogio: () => t.relogioHora.replace('{h}', LUGAR.relogio[estado.get('c1.pos.relogio', 0)]), abajur: t.abajur };
  for (const o of OBJ) usa(V[o], () => tem('bau') && !tem('armario') ? (typeof nomes[o] === 'function' ? nomes[o]() : nomes[o]) : t.olhar, () => { if (!tem('bau')) return diz(t.extras[o]); if (tem('armario')) return diz(t.extras.pronto); const q = pedido[o] && performance.now() - pedido[o].t < 1500 ? pedido[o].v : estado.get('c1.pos.' + o, 0), v = (q + 1) % 3; pedido[o] = { v, t: performance.now() }; estado.acao('c1.arruma', { obj: o, pos: v }); }, { dist: 2.4 });
  for (const o of OBJ) on('c1.pos.' + o, (v, de, k, ini) => {
    if (ini || v == null) return poeObj(o, v ?? 0); som(o === 'relogio' ? 'relogio.corda' : 'movel.arrasta', { pos: pos(V[o]), vol: .7 });
    if (o === 'relogio') { const a = LUGAR.relogio[de ?? 0], b = LUGAR.relogio[v] + (LUGAR.relogio[v] < a ? 12 : 0); return motor.anima(900, q => V.relogio.userData.hora(a + (b - a) * q), () => poeObj(o, estado.get(k, 0))); }
    const A = V[o].position.clone(), ra = V[o].rotation.y, [x, y, z, r] = LUGAR[o][v], anda = Math.hypot(x - A.x, z - A.z) > .05; let dr = (r - ra) % (2 * Math.PI); if (dr > Math.PI) dr -= 2 * Math.PI; if (dr < -Math.PI) dr += 2 * Math.PI;
    cxObj[o] && (cxObj[o].ativa = false); motor.anima(anda ? 750 : 900, q => { const s = q * q * (3 - 2 * q); V[o].position.set(A.x + (x - A.x) * s, A.y + (y - A.y) * s + (anda ? Math.sin(q * Math.PI) * .22 : 0), A.z + (z - A.z) * s); V[o].rotation.y = ra + dr * s; }, () => { poeObj(o, estado.get(k, 0)); if (cxObj[o]) { cxObj[o].refaz(); cxObj[o].ativa = true; } });
  });
  desl.push(estado.aoEvento('c1.falta', () => diz(t.faltaUma)));
  // retrato de 1988: a própria sala, vista da porta com tudo no lugar, revelada em preto e branco
  const W = 960, H = 720;
  V.fotoCanvas = novo(W, H); { const x = V.fotoCanvas.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, W, H); }
  const mf = plano(V.fotoCanvas, .34, .255); V.retrato.add(mf);
  const revela = () => {
    const cam = new THREE.PerspectiveCamera(71.8, 4 / 3, .05, 30); cam.position.set(-.35, 1.5, 1.95); cam.rotation.set(-.17, G(-27), 0, 'YXZ'); /* um passo para o lado da porta: dali se vê para onde cada coisa está virada */ const la = V.luzAbajur.intensity, guarda = OBJ.map(o => [V[o], V[o].position.clone(), V[o].rotation.y]), fora = [V.bilhete, V.jornal, V.sapatos, V.mancha, V.envelope, V.falante, V.vulto].map(o => [o, o.visible]);
    const ceu = motor.cena.children.find(o => o.isHemisphereLight), fi = ceu?.intensity, fd = motor.cena.fog?.density, alvo = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
    try {
      for (const o of OBJ) poeObj(o, 2); fora.forEach(([o]) => { o.visible = false; }); if (ceu) ceu.intensity = fi * 5; V.luzAbajur.intensity = 1.6; if (motor.cena.fog) motor.cena.fog.density = 0;
      if (!semAmigos(motor, () => desenhaEm(motor, alvo, cam))) return false;
      const b = new Uint16Array(W * H * 4); motor.renderer.readRenderTargetPixels(alvo, 0, 0, W, H, b); const L = new Float32Array(W * H); for (let i = 0; i < L.length; i++) L[i] = .3 * THREE.DataUtils.fromHalfFloat(b[i * 4]) + .59 * THREE.DataUtils.fromHalfFloat(b[i * 4 + 1]) + .11 * THREE.DataUtils.fromHalfFloat(b[i * 4 + 2]);
      const ord = Float32Array.from(L).filter((_, i) => i % 37 === 0).sort(), alto = ord[Math.floor(ord.length * .9)] || .01, x = V.fotoCanvas.getContext('2d'), im = x.createImageData(W, H); let s = 11;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const l = L[(H - 1 - j) * W + i] / alto * .8, e = Math.hypot(i - W / 2, j - H / 2) / (W * .625); s = (s * 16807) % 2147483647; const v = Math.pow(l / (l * .35 + .72), 1 / 2.1) * 246 * (1 - .28 * e ** 3) + (s % 13) - 6, k = (j * W + i) * 4; im.data[k] = v; im.data[k + 1] = v * .985; im.data[k + 2] = v * .95; im.data[k + 3] = 255; }
      x.putImageData(im, 0, 0); x.strokeStyle = '#e9e4d4'; x.lineWidth = 26; x.strokeRect(0, 0, W, H); mf.material.map.needsUpdate = true; return true;
    } catch (e) { console.warn(e); return true; } finally { guarda.forEach(([o, p, r]) => { o.position.copy(p); o.rotation.y = r; }); poeObj('relogio', estado.get('c1.pos.relogio', 0)); fora.forEach(([o, v]) => { o.visible = v; }); V.luzAbajur.intensity = la; if (ceu) ceu.intensity = fi; if (motor.cena.fog) motor.cena.fog.density = fd; alvo.dispose(); }
  };
  let revelou = false;

  /* armário e fita */
  const pa = V.armario.userData.partes, abreArm = q => { P.move(pa.portaE, q * .9); P.move(pa.portaD, q * .9); }; V.dentro.visible = tem('armario');
  usa(V.armario, () => tem('armario') ? t.armarioAberto : t.armario, () => { if (!tem('armario')) { som('porta.trancada', { pos: pos(V.armario), vol: .5 }); return diz(t.armarioFechado); } leDoc(ctx, 'c1', documentos, 'c1.casaco'); });
  on('c1.armario', (v, _, k, ini) => { if (!v) return; V.dentro.visible = true; if (ini) return abreArm(1); setTimeout(() => { if (!vivo) return; som('mecanismo', { pos: pos(V.armario) }); som('enigma.resolvido'); motor.anima(1700, q => abreArm(1 - (1 - q) ** 3)); }, 900); });
  usa(V.fita, t.fita, () => gravacao.tocando ? diz(t.extras.fita) : estado.acao('c1.ouve', {}), { quando: () => tem('armario') });
  const gravacao = falas(ctx, { quem: t.vozFita, linhas: LINHAS, chave: 'c1.fitaEm', som: pos(V.armario).add(new THREE.Vector3(0, .5, -.2)), fita: true });

  /* porta */
  const rodas = V.discos.userData.rodas, alvoR = [0, 0, 0, 0], agoraR = [0, 0, 0, 0]; let puxador = V.folha.getObjectByName('c1_puxador');
  if (!puxador) { const o = new P.Obra('c1_puxador', { ao: false }); o.cx('latao', '#8a6a34', .05, .16, .01, 0, -.08, 0, { ch: .004 }); o.cil('latao', '#b98d45', .014, .05, 0, 0, .03, { eixo: 'z' }); o.haste('latao', '#b98d45', [.008, 0, .055], [-.12, -.004, .055], .012); puxador = o.fim(); puxador.name = 'c1_puxador'; puxador.position.set(.82, .985, .03); V.folha.add(puxador); }
  const balanca = () => motor.anima(420, q => { puxador.rotation.z = Math.sin(q * Math.PI) * .5; }, () => { puxador.rotation.z = 0; });
  const mexePorta = () => motor.foco({ pos: [.6, 1.16, 1.62], alvo: [.6, 1.13, 2.48], titulo: t.tituloPorta, enquanto: () => !tem('porta'), fov: 58 });
  const pend = [], vira = (i, v, ja) => { const a = V.discos.userData.angulo(v); let d = (a - alvoR[i]) % (2 * Math.PI); if (d < -.001) d += 2 * Math.PI; if (d > 2 * Math.PI - .001) d = 0; alvoR[i] += d; if (ja) rodas[i].rotation.z = agoraR[i] = alvoR[i]; else if (d) som('cadeado.gira', { pos: pos(V.discos), tom: .7 }); };
  rodas.forEach((r, i) => { motor.clicavel(r, () => { const s = pend[i] && performance.now() - pend[i].t < 2500 ? pend[i].v : estado.get('c1.disco.' + (i + 1), 'sol'), v = SIMBOLOS[(SIMBOLOS.indexOf(s) + 1) % 6]; pend[i] = { v, t: performance.now() }; vira(i, v, false); estado.acao('c1.disco', { i: i + 1, simbolo: v }); }, { quando: () => !tem('porta') }); on('c1.disco.' + (i + 1), (v, _, k, ini) => { if (!pend[i] || pend[i].v === v || ini) { pend[i] = null; vira(i, v || 'sol', ini || v == null); } }); if (!estado.get('c1.disco.' + (i + 1))) agoraR[i] = alvoR[i] = r.rotation.z = V.discos.userData.angulo('sol'); });
  motor.clicavel(puxador, () => estado.acao('c1.porta.tenta', {}), { quando: () => !tem('porta') });
  usa(V.porta, () => tem('porta') ? null : t.porta, mexePorta);
  on('c1.porta', (v, _, k, ini) => {
    if (!v) return; V.cx.porta.ativa = false; if (ini) P.move(V.folha, .8); else { som('porta.destranca', { pos: pos(V.discos) }); som('enigma.resolvido'); setTimeout(() => { if (!vivo) return; som('porta.abre', { pos: pos(V.discos) }); motor.anima(1500, q => P.move(V.folha, .8 * q * q * (3 - 2 * q))); }, 700); }
    encerra(ctx, 'c1', 'c1_fim', ini ? '' : t.recolhe);
  });

  /* medo */
  const M = medos(ctx, 'c1', [
    { nome: 'respira', pronto: () => tem('bau') && !tem('armario'), espera: 40000, faz: ({ tarde, vol }) => { if (tarde) return; const p = pos(V.falante); som('interruptor', { pos: p, vol: vol * .8 }); ui.legenda('', t.medoRespira, 7000); setTimeout(() => { if (!vivo) return; const r = som('respiracao', { pos: p, laco: true, vol }); setTimeout(() => { r?.para?.(.2); som('interruptor', { pos: p, vol }); }, 7000); }, 600); } },
    { nome: 'janela', pronto: () => tem('armario') && !tem('porta') && !gravacao.tocando, espera: 15000, faz: ({ tarde, vol }) => { if (tarde) return; som('madeira.range', { pos: [1.7, 1, -3], vol }); ui.legenda('', t.medoJanela, 5000); V.vulto.visible = true; const l = V.luzJanela.intensity; motor.anima(6000, q => { const x = q < .4 ? .55 + 1.15 * (q / .4) : q < .7 ? 1.7 : 1.7 + 1.3 * ((q - .7) / .3); V.vulto.position.x = x; V.luzJanela.intensity = l * (.3 + .7 * Math.min(1, Math.abs(x - 1.7) / .9)); }, () => { V.vulto.visible = false; V.luzJanela.intensity = l; }); } },
  ]);

  let tq = 0;
  return {
    quadro(dt) {
      tq += dt; if (!revelou && tq > .15) revelou = revela(); fala.quadro(); gravacao.quadro(); M.quadro(dt);
      pend.forEach((p, i) => { if (p && performance.now() - p.t > 2500) { pend[i] = null; vira(i, estado.get('c1.disco.' + (i + 1), 'sol'), false); } });
      rodas.forEach((r, i) => { if (agoraR[i] !== alvoR[i]) { const d = alvoR[i] - agoraR[i]; agoraR[i] = Math.abs(d) < .004 ? alvoR[i] : agoraR[i] + d * Math.min(1, dt * 11); r.rotation.z = agoraR[i]; } });
      if (gravacao.tocando) for (const c of V.fita.userData.partes.carreteis) c.rotation.y += dt * 2.2;
      V.luzAbajur.intensity = 9 * (1 + .025 * Math.sin(tq * 7.3) + .02 * Math.sin(tq * 3.1));
    },
    desmonta() { vivo = false; desl.forEach(f => f?.()); M.para(); fala.para(); gravacao.para(); },
    autoteste: [['c1.le1', {}], ['c1.bau.tenta', { valor: '1206' }], ...OBJ.map(obj => ['c1.arruma', { obj, pos: 2 }]), ['c1.ouve', {}], ...CERTO.map((simbolo, i) => ['c1.disco', { i: i + 1, simbolo }]), ['c1.porta.tenta', {}]],
    pecas: V,
  };
}

export { documentos };
export default {
  id: 'c1', nome: 'O quarto', entrada: { x: -.9, y: 0, z: .9, rotY: 0 }, regras, monta, documentos, itens: {}, ambiente: 'quarto', musica: 'triste',
  objetivo: e => e.get('c1.porta') ? null : e.get('c1.armario') ? objetivos.porta : e.get('c1.bau') ? objetivos.quarto : e.get('c1.leu1') ? objetivos.bau : objetivos.inicio,
  dicas: [
    { id: 'c1.d1', titulo: dicas.bau[0], quando: e => !e.get('c1.bau'), niveis: dicas.bau[1] },
    { id: 'c1.d2', titulo: dicas.quarto[0], quando: e => !!e.get('c1.bau') && !e.get('c1.armario'), niveis: dicas.quarto[1] },
    { id: 'c1.d3', titulo: dicas.porta[0], quando: e => !!e.get('c1.armario') && !e.get('c1.porta'), niveis: dicas.porta[1] },
  ],
};
