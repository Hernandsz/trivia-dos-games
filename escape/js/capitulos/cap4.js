// cap4.js: capítulo 4. Textos em cap4_textos.js, móveis próprios em cap4_moveis.js, ajuda comum em cap3_comum.js, mural em mural.js.
import * as THREE from 'three';
import * as pecas from '../pecas/index.js';
import { documentos, FALANTE, voz, morre, primeira, cartoes, horas, fixo as papelFixo, T, itens, dicas } from './cap4_textos.js';
import { temItem, gastaItem, poeItem, regrasBase, ajudante, macio, altoFalante, poe, pendura, medo, medoRegra, parada, semSombraMiuda, semSombraLonge, marcaEnigmas, alvo, erroDeCadeado, emPausa } from './cap3_comum.js';
import { noitePintada } from './cap3_moveis.js';
import { criaMural, moveCartao } from './mural.js';
import * as M from './cap4_moveis.js';
import { regrasLanternas, lanternas } from './cap4_lanternas.js';

const CARGA = { 1: 13, 2: 10, 3: 9, 4: 7, 5: 12, 6: 6, 7: 8 }, LIMITE = 30, N7 = [1, 2, 3, 4, 5, 6, 7], SEGREDO = '7294';
const CERTO = { aovivo: '2200', chuva: '2230', vulto: '2248', quintal: '2255', luz: '2310', bombeiros: '2314' };
const CASAS = Object.keys(horas).map((id, i) => ({ id, x: -1.3 + i * .289, y: i % 2 ? .02 : .5, larg: .555, alt: .295, rotulo: horas[id], ...(id === '2302' ? { fixo: papelFixo } : {}) }));
const docs = Object.fromEntries(documentos.map(d => [d.id, d])), soma = E => N7.reduce((s, n) => s + (E.get('c4.disj.' + n) ? CARGA[n] : 0), 0);

function regras(estado) {
  regrasBase(estado, { cap: 'c4', documentos, chaveFinal: 'c4.portao', filme: 'c4_fim', proximo: 'c5' });
  const R = (n, f) => estado.regra('c4.' + n, (d, de, E) => f(d || {}, E, de));
  R('entra', (d, E) => { if (E.get('c4.entrou')) return; E.set('c4.entrou', true); E.depois('c4.voz.t', 5000, 'c4.voz'); });
  R('voz', (d, E, de) => { if (de !== null || E.get('c4.lido.voz')) return; E.set('c4.lido.voz', true); if (E.get('c4.energia')) return; E.evento('c4.voz', {}); E.depois('c4.cai.t', 6000, 'c4.cai'); });
  R('cai', (d, E) => { if (!E.get('c4.queda') && !E.get('c4.energia')) E.set('c4.queda', true); });
  R('disj', (d, E) => { const n = Number(d.n); if (!N7.includes(n) || typeof d.ligado !== 'boolean' || E.get('c4.energia') || E.get('c4.disj.' + n, false) === d.ligado) return; E.set('c4.disj.' + n, d.ligado); });
  R('gerador.arma', (d, E) => {
    if (E.get('c4.energia')) return; E.set('c4.queda', true); const s = soma(E), on = n => !!E.get('c4.disj.' + n), falha = s < LIMITE ? 'menos' : s > LIMITE ? 'mais' : !on(7) ? 'ar' : !on(3) || !on(6) ? 'luz' : null;
    if (falha) return E.evento('c4.gerador', { falha }); E.set('c4.energia', true); E.set('c4.energiaEm', E.agora());
  });
  R('fita', (d, E) => { if (E.get('c4.energia') && E.agora() > (E.get('c4.fitaAte') || 0)) { E.set('c4.fitaAte', E.agora() + 13000); E.evento('c4.fita', {}); } });
  R('maleta.disco', (d, E) => { const i = Number(d.i), v = Number(d.v); if (!E.get('c4.energia') || E.get('c4.maleta') || ![0, 1, 2, 3].includes(i) || !(v >= 0 && v <= 9)) return; E.set('c4.disco.' + i, Math.floor(v)); });
  R('maleta.tenta', (d, E) => {
    if (!E.get('c4.energia') || E.get('c4.maleta')) return; if (emPausa(E, 'c4', 'cadeado')) return E.evento('c4.erro', { alvo: 'cadeado', pausa: true });
    if (String(d.valor) !== SEGREDO) return erroDeCadeado(E, 'c4', 'cadeado'); [...SEGREDO].forEach((v, i) => E.set('c4.disco.' + i, +v)); E.set('c4.maleta', true); poeItem(E, 'chave_estudio', 'maleta');
  });
  R('cartao', (d, E) => {
    if (!E.get('c4.energia') || E.get('c4.trava')) return; const casa = d.hora !== undefined ? (d.hora === null ? null : String(d.hora)) : d.casa ?? null;
    if (!moveCartao(E, 'c4.mural', CASAS, cartoes, { id: d.id, casa })) return; let postos = 0, erros = 0;
    for (const c of cartoes) { const h = CASAS.find(k => E.get('c4.mural.' + k.id) === c.id)?.id ?? null; if (E.get('c4.cartao.' + c.id, null) !== h) E.set('c4.cartao.' + c.id, h); if (h) { postos++; if (h !== CERTO[c.id]) erros++; } }
    if (postos < cartoes.length) return; if (erros) E.evento('c4.mural', { erros }); else E.set('c4.trava', true);
  });
  regrasLanternas(R);
  R('geladeira', (d, E) => E.set('c4.geladeira', !!d.aberta));
  R('portao.abre', (d, E) => { if (E.get('c4.portao') || !E.get('c4.trava') || !temItem(E, 'chave_estudio')) return; gastaItem(E, 'chave_estudio'); E.set('c4.portao', true); });
  R('medo', (d, E) => { if (d.nome === 'vulto') medoRegra(E, 'c4', 'vulto', E.get('c4.energia') && E.agora() - (E.get('c4.energiaEm') || 0) > 2500); if (d.nome === 'unhas') medoRegra(E, 'c4', 'unhas', !!E.get('c4.trava') && !E.get('c4.portao')); });
}

function objetivo(e) {
  if (e.get('c4.portao')) return null; if (!e.get('c4.energia')) return T.objetivos.inicio; const a = e.get('c4.maleta'), b = e.get('c4.trava');
  return a && b ? T.objetivos.portao : a ? T.objetivos.mural : b ? T.objetivos.maleta : T.objetivos.maleta + ' ' + T.objetivos.mural;
}

function monta(ctx) {
  const { motor, estado, ui, sala, rede, filme } = ctx, a = ajudante(ctx, { cap: 'c4', documentos, chaveFinal: 'c4.portao', filme: 'c4_fim' });
  const g = (k, p) => estado.get('c4.' + k, p), reduz = ctx.pecas?.sangue === 'reduzido', fixo = new THREE.Group(), quadros = [], anda = f => { quadros.push(f); }; fixo.name = 'c4_fixo';
  const movel = (o, x, y, z, rot, colide = true) => { poe(parada(o), x, y, z, rot); fixo.add(o); if (colide) { o.updateMatrixWorld(true); sala.caixa(o); } return o; };
  const solto = (o, nome, x, y, z, rot, colide = false) => { o.name = nome; poe(o, x, y, z, rot); sala.add(o); if (colide) { o.updateMatrixWorld(true); sala.caixa(o); } return o; };

  // ── galpão
  const s = pecas.sala({ larg: 16, prof: 11, alt: 5, piso: { mat: 'concreto', cor: '#5b6468' }, teto: { mat: 'metal', cor: '#4b575e' }, parede: { mat: 'tijolo', cor: '#5a6266' }, rodape: false, sombra: .8, semente: 5, paredes: { norte: { mat: 'madeira', cor: '#7a6246' } },
    aberturas: [{ parede: 'norte', x: 0, larg: 2.2, alt: 2, base: .5 }, { parede: 'leste', x: 2.5, larg: 1.7, alt: 2.5 }] }); sala.add(s); sala.limites(-7.95, -5.4, 7.95, 5.45);
  movel(M.costasCenario(), 0, 0, -5.5, 0, false); sala.parede(-8, -5.6, 8, -5.4); for (const x of [-4.2, 3.4]) sala.parede(x - .08, -5.4, x + .08, -4.3, 0, 1.4);
  const atras = solto(pecas.junta(M.salaAtras()), 'c4_sala_atras', 0, 0, -5.5, 0); for (const x of [-5.3, 0, 5.3]) movel(pecas.viga({ comp: 11, tipo: 'metal', altura: .24, cor: '#46525a' }), x, 4.7, 0, 90, false); movel(pecas.duto({ comp: 7, lado: .4, cor: '#5b686f' }), -3.5, 4.1, -4.4, 0, false);
  const tP = new THREE.CanvasTexture(noitePintada()); tP.colorSpace = THREE.SRGBColorSpace; const pin = new THREE.Mesh(new THREE.BoxGeometry(3, .03, 2.6), new THREE.MeshStandardMaterial({ color: '#4b3a28' })), pinT = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.6), new THREE.MeshStandardMaterial({ map: tP, roughness: .95 })); pinT.rotation.x = -Math.PI / 2; pinT.position.y = .019; pinT.receiveShadow = true; pin.add(pinT); pin.receiveShadow = true; solto(pin, 'c4_painel', .15, .016, -3.75, 8);
  const alvoJ = alvo(2.2, 2); solto(alvoJ, 'c4_janela', 0, 1.5, -5.62, 0); motor.interage(alvoJ, { texto: T.janelaOlha, dist: 2.6, usa: () => ui.aviso(T.janela, 4500) });

  // ── luzes. Antes da queda tudo parece ligado; o estado sempre diz a verdade.
  const L = (cor, x, y, z, alc, dec = 1.5) => { const l = new THREE.PointLight(cor, 0, alc, dec); l.position.set(x, y, z); sala.add(l); return l; };
  const lEm = L('#9cc4e8', 0, 3.9, 0, 13, 1.3), lBan = L('#cfe2f0', 5.2, 1.95, -2.35, 7), lMur = L('#dbe8f2', -1, 2.75, 3.9, 9), lCam = L('#ff9a4a', -7.35, 1.05, 4.75, 4.2, 1.6), lAtr = L('#d08a6a', .2, 1.7, -8.7, 4.5, 1.4); /* contraluz: sem ela, atrás da janela é breu */ lMur.castShadow = true; lMur.shadow.mapSize.set(1024, 1024); lMur.shadow.bias = -.003; lMur.shadow.normalBias = .03;
  const luEm = movel(pecas.lampada({ tipo: 'plafon', acesa: true }), 0, 4.68, 0, 0, false);
  const pend = (x, z, fio) => { const p = pecas.lampada({ tipo: 'pendente', fio, cor: '#3d474c', acesa: true }); poe(p, x, 4.98, z); sala.add(p); return p; }, pB = pend(5.2, -2.35, 2.7), pM = pend(-1, 3.9, 1.95), aba = pecas.lampada({ tipo: 'escrivaninha', acesa: true }); poe(aba, -7.6, .5, 4.95, 60); sala.add(aba);
  movel(pecas.caixaPapelao({ larg: .4, alt: .5, prof: .4 }), -7.65, 0, 4.95, 0, false);
  // sem energia o ambiente é quase nada; a exposição sobe um pouco para o facho ler bem
  const plafon = new Set(), ar = k => ({ ambiente: .42 + .98 * k, exposicao: 1.95 - .8 * k, escuro: .05 + .25 * k, forcaCor: .2 + .22 * k }); luEm.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) if (m.emissiveIntensity > 0 && m.emissive?.getHex()) plafon.add(m); });
  const viva = () => !!g('energia') || !g('queda'), luz = macio(k => { lEm.intensity = 2.2 + 19.8 * k; for (const m of plafon) m.emissiveIntensity = .05 + 1.35 * k; lBan.intensity = 7.5 * k; lMur.intensity = 21 * k; lCam.intensity = 5 * k; lAtr.intensity = 4 * k; for (const p of [pB, pM, aba]) pecas.acende(p.userData.partes.luz, k); motor.clima(ar(k), 0); }, viva() ? 1 : 0, 2.2);
  motor.clima({ corDominante: '#3f6f96', forcaCor: .42, escuro: .3, nevoa: .045, saturacao: .85, ambiente: .75, corCeu: '#8fb2cf', corChao: '#232a30', exposicao: 1.15 }, 0); luz.poe(viva() ? 1 : 0, true); { const v = luz.v; motor.clima(ar(v), 0); } anda(dt => luz.quadro(dt));

  // papel que não pode sumir no escuro: um fio de luz própria e uma área de mira maior que ele (não desenha nada)
  const nota = (o, larg, alt, y = 0) => { o.traverse(q => { if (!q.isMesh || !q.material.map || ['papel', 'tecido', 'madeira', 'metal'].includes(q.name)) return; /* só a face escrita */ const m = q.material = q.material.clone(); m.emissive = new THREE.Color('#fff0d0'); m.emissiveMap = m.map; m.emissiveIntensity = .1; }); const f = alvo(larg, alt, .1); f.material.visible = false; f.userData.semRaio = true; f.position.y = y; o.add(f); return o; };
  // ── gerador, quadro, ventilador e aparelhos
  const ger = solto(M.gerador(), 'c4_gerador', -6.6, 0, -4.6, 0, true); const rec = a.folha(docs['c4.nestor'], { larg: .3, emPe: true, semente: 4 }); { const [w, h] = rec.userData.tamanho, b = new pecas.Obra('prancheta', { ao: false }); b.cx('madeira', '#8a6a44', w + .05, h + .07, .014, 0, -(h + .07) / 2 + .015, -.012, { ch: 0 }); b.cx('metal', '#8b8f88', .1, .03, .02, 0, h / 2 - .005, .004, { ch: 0 }); rec.add(pecas.junta(b.fim())); nota(rec, w + .3, h + .25); } solto(rec, 'c4_recado', -6.86, .98, -4.4, 48); a.papel(rec, 'c4.nestor', T.recado); a.avisa(ger, 'Olhar o gerador', () => g('energia') ? T.quadroPronto : 'Tanque cheio. Há um recado colado nele. Falta saber o que ligar no quadro.');
  const qua = solto(M.quadroGerador(), 'c4_quadro', -7.99, .98, -2, 90), pq = qua.userData.partes; const vent = solto(M.ventilador(), 'c4_ventilador', -3, 2.35, -5.42, 0); const cxf = solto(pecas.junta(M.caixaForca()), 'c4_caixa_forca', 2.5, 1.35, -5.42, 0), amp = solto(pecas.junta(M.amplificador()), 'c4_amplificador', 6.9, 0, -4.9, 0, true);
  const mp = macio(v => qua.userData.soma(v), g('energia') ? 30 : soma(estado), 7), ma = macio(k => pecas.move(pq.alavanca, k), g('energia') ? 1 : 0, 9), md = N7.map((n, i) => macio(k => pecas.move(pq.disj[i], k), g('disj.' + n) ? 1 : 0, 22)); anda(dt => { mp.quadro(dt); ma.quadro(dt); for (const m of md) m.quadro(dt); });
  N7.forEach((n, i) => { a.on('c4.disj.' + n, (v, x, k, ini) => { md[i].poe(v ? 1 : 0, ini); mp.poe(soma(estado), ini); if (!ini) a.toca('disjuntor', { pos: qua, vol: .8 }); }); motor.clicavel(pq.disj[i], () => estado.acao('c4.disj', { n, ligado: !g('disj.' + n, false) }), { quando: () => !g('energia') }); });
  const arma = () => { ma.poe(1); a.toca('alavanca', { pos: qua }); a.depois(350, () => { estado.acao('c4.gerador.arma', {}); if (!g('energia')) a.depois(500, () => ma.poe(g('energia') ? 1 : 0)); }); }; motor.clicavel(pq.alavanca, arma, { quando: () => !g('energia') });
  const abreQ = () => motor.foco({ pos: qua.localToWorld(new THREE.Vector3(.12, .44, 1.12)), alvo: qua.localToWorld(new THREE.Vector3(.12, .42, .1)), fov: 46, titulo: T.quadroFoco, enquanto: () => !g('energia') });
  motor.interage(qua, { texto: () => g('energia') ? 'Olhar o quadro' : T.quadro, usa: () => g('energia') ? ui.aviso(T.quadroPronto, 3000) : abreQ() }); motor.interage(pq.alavanca, { texto: () => g('energia') ? null : T.alavanca, usa: arma });
  a.ev('c4.gerador', d => { const t = T.geradorErro[d?.falha]; if (!t) return; a.toca('gerador.falha', { pos: ger }); if (d.falha === 'mais') a.toca('faisca', { pos: qua, vol: .7 }); motor.medo?.falha?.({ vezes: 2, ms: 1200, fundo: .4 }); ui.aviso(t, 5500, 'ruim'); });
  const somG = [], ligaSom = v => { while (somG.length) a.solta(somG.pop(), .8); if (v) somG.push(a.laco('gerador', { pos: ger, vol: .55 }), a.laco('vento', { pos: vent, vol: .25 })); }; ligaSom(viva()); a.laco('chuva', { vol: .32 });
  let rp = 0, giro = viva() ? 1 : 0; anda(dt => { giro += ((viva() ? 1 : 0) - giro) * Math.min(1, dt * .9); if (giro < .01) return; rp += dt * 9 * giro; vent.userData.partes.pas.rotation.z = -rp; ger.userData.partes.volante.rotation.x = rp * 1.4; ger.position.y = viva() ? Math.sin(rp * 9) * .0012 : 0; });
  a.on('c4.queda', (v, x, k, ini) => { if (g('energia')) return; luz.poe(0, ini); ligaSom(false); if (!ini && v) { a.toca('gerador.falha', { pos: ger, vol: 1 }); ui.legenda(null, morre, 3500); } });
  a.on('c4.energia', (v, x, k, ini) => { if (!v) return; ma.poe(1, ini); mp.poe(30, ini); luz.poe(1, ini); ligaSom(true); if (!ini) { a.toca('gerador.liga', { pos: ger }); a.toca('enigma.resolvido', { vol: .7 }); ui.aviso(T.energia, 5000, 'bom'); } });

  // ── bancada: gravador, maleta, papéis
  const ban = movel(pecas.bancada({ larg: 2.6, prof: .75, alt: .9, painel: false, cor: '#6d5a44' }), 5.5, 0, -2.8, 0), YB = .9; movel(pecas.cadeira({ tipo: 'escritorio', semente: 2 }), 4.9, 0, -1.95, 200);
  const gra = solto(M.gravador(), 'c4_tocafitas', 5.0, YB, -2.86, 0); motor.interage(gra, { texto: () => g('energia') ? T.bancada : T.bancadaNao, usa: () => { if (!g('energia')) return ui.aviso(T.bancadaNao, 2500); estado.acao('c4.fita', {}); } });
  let roda = 0; anda(dt => { if (roda > 0) { roda -= dt; for (const r of gra.userData.partes.rolos) r.rotation.z -= dt * 2.6; } });
  a.ev('c4.fita', () => { roda = 13; a.toca('fita.aperta', { pos: gra }); const ch = a.laco('fita.chiado', { pos: gra, vol: .4 }); a.depois(12500, () => a.solta(ch)); if (motor.jogador.pos.distanceTo(gra.position) < 9) a.falas(primeira.map(t => ['GRAVAÇÃO', t, 2900]), { pos: gra }); });
  const mal = solto(pecas.mala({ deitada: true, cor: '#4e4034', larg: .62, alt: .44, prof: .2 }), 'c4_maleta', 6.3, YB, -2.82, 0), tampa = mal.userData.partes.tampa, mm = macio(k => pecas.move(tampa, k), g('maleta') ? 1 : 0, 3.2); anda(dt => mm.quadro(dt));
  const cad = solto(pecas.cadeado({ tipo: 'numeros', discos: 4, escala: 1.9 }), 'c4_cadeado', 6.3, YB + .005, -2.535, 0), pc = cad.userData.partes, mdg = [0, 1, 2, 3].map(i => macio(v => pecas.gira(pc.discos[i], v), g('disco.' + i, 0), 12)); anda(dt => mdg.forEach(m => m.quadro(dt)));
  const giraD = i => { const v = (g('disco.' + i, 0) + 1) % 10; a.toca('cadeado.gira', { pos: cad, vol: .7 }); estado.acao('c4.maleta.disco', { i, v }); };
  [0, 1, 2, 3].forEach(i => { let alvo = g('disco.' + i, 0); a.on('c4.disco.' + i, (v, x, k, ini) => { let q = v - ((alvo % 10) + 10) % 10; if (q > 5) q -= 10; if (q < -5) q += 10; alvo += q; mdg[i].poe(alvo, ini); }); motor.clicavel(pc.discos[i], () => giraD(i), { quando: () => !g('maleta') }); });
  const tenta = () => { if (motor.focado) estado.acao('c4.maleta.tenta', { valor: [0, 1, 2, 3].map(i => g('disco.' + i, 0)).join('') }); }; const vaoArco = alvo(.13, .095, .012); vaoArco.position.set(.055, .035, 0); pc.argola.add(vaoArco); motor.clicavel(pc.argola, tenta, { quando: () => !g('maleta') });
  const papeisM = ['bilhete4', 'funeraria', 'sobras'].map((n, i) => { const f = a.folha(docs['c4.' + n], { larg: [.17, .17, .13][i], semente: 30 + i }); solto(f, 'c4_' + n, 6.3 + [-.19, .03, .2][i], YB + .03 + i * .003, -2.8 + [0, -.03, .1][i], [6, -5, 12][i]); return [f, 'c4.' + n]; }); for (const [f] of papeisM) f.userData.importante = true;
  const fitinhas = new pecas.Obra('fitinhas', { ao: false }); for (let i = 0; i < 9; i++) fitinhas.cx('fosco', '#4a2a1a', .03 + (i % 3) * .012, .0015, .007, Math.sin(i * 2.4) * .06, .003 + i * .0004, Math.cos(i * 3.1) * .045, { ry: i * 1.3, ch: 0 }); solto(pecas.junta(fitinhas.fim()), 'c4_fitas', 6.51, YB + .045, -2.98, 0);
  const cha = solto(pecas.chave({ estilo: 'antiga', cabeca: 'redonda', cor: '#8b8f88' }), 'item_chave_estudio', 6.48, YB + .05, -2.85, 20); cha.scale.setScalar(1.25);
  const dentro = [...papeisM.map(p => p[0]), sala.grupo?.getObjectByName?.('c4_fitas')].filter(Boolean), mostraM = () => { const v = !!g('maleta'); for (const o of dentro) o.visible = v; cad.visible = !v; }; mostraM(); a.noLugar(cha, 'chave_estudio', 'maleta');
  motor.interage(cha, { item: 'chave_estudio', texto: T.chave, quando: () => !!g('maleta') });
  // na visão de perto da maleta a chave também se pega com um clique; o alvo folgado fica por cima dos papéis
  { const vao = alvo(.17, .08, .11); vao.position.y = .03; cha.add(vao); motor.clicavel(cha, () => { a.toca('chave.pega', { pos: cha }); estado.acao('item.pegar', { id: 'chave_estudio' }); }, { quando: () => !!motor.focado && !!g('maleta') && !temItem(estado, 'chave_estudio') }); }
  const focoPapeis = (lista, pos, alvo, fov = 46) => motor.foco({ pos, alvo, fov, titulo: T.papeisFoco }); const clicaPapel = (o, id) => motor.clicavel(o, () => a.le(id), { quando: () => !!motor.focado });
  const veM = () => focoPapeis(papeisM, new THREE.Vector3(6.3, YB + .75, -2.42), new THREE.Vector3(6.3, YB, -2.83), 42); for (const [f, id] of papeisM) clicaPapel(f, id); for (const [f] of papeisM) motor.interage(f, { texto: T.maletaVe, usa: veM, quando: () => !!g('maleta') });
  const usaM = { texto: () => g('maleta') ? T.maletaVe : g('energia') ? T.maleta : T.maletaNao, usa: () => { if (g('maleta')) return veM(); if (!g('energia')) return ui.aviso(T.maletaNao, 4000); motor.foco({ pos: cad.localToWorld(new THREE.Vector3(0, .2, .42)), alvo: cad.localToWorld(new THREE.Vector3(0, .085, 0)), fov: 34, titulo: T.maletaFoco, enquanto: () => !g('maleta') }); } }; motor.interage(mal, usaM); motor.interage(cad, usaM);
  a.on('c4.maleta', (v, x, k, ini) => { if (!v) return; mm.poe(1, ini); mostraM(); if (!ini) { a.toca('cadeado.abre', { pos: cad }); a.toca('enigma.resolvido', { vol: .7 }); ui.aviso(T.maletaSim, 4000, 'bom'); a.depois(1600, async () => { a.calaFalas(); try { await filme?.toca?.('c4_voz'); } catch (e) { console.warn(e); } }); } });
  a.ev('c4.erro', d => { if (d?.alvo !== 'cadeado') return; a.toca('cadeado.erra', { pos: cad }); if (motor.jogador.pos.distanceTo(cad.position) < 4 || motor.focado) ui.aviso(d.pausa ? T.cadeadoErro + ' ' + T.cadeadoPausa : T.cadeadoErro, 3500, 'ruim'); });
  const cor = a.folha(docs['c4.cortes'], { larg: .17, emPe: true, semente: 6 }); solto(cor, 'c4_cortes', 5.78, YB + .13, -2.78, 6); cor.rotation.x = -.3; a.papel(cor, 'c4.cortes', T.cortes); const apoio = new pecas.Obra('latas', { ao: false }); apoio.cil('metal', '#6b7478', .07, .2, 0, 0, 0, { seg: 9 }); apoio.cil('metal', '#59646a', .13, .025, -1.55, 0, .05, { seg: 14 }); apoio.cil('metal', '#6b7478', .13, .025, -1.54, .026, .04, { seg: 14 }); for (let i = 0; i < 5; i++) apoio.cil('liso', i % 2 ? '#8a3b22' : '#b08f3a', .004, .19, -.02 + i * .012, .06, .005 * i, { rz: (i - 2) * .06, seg: 5 }); movel(apoio.fim(), 5.8, YB, -2.9, 0, false); movel(pecas.xicara({}), 4.55, YB, -2.62, 30, false);

  // ── varal com as folhas
  const poste = new pecas.Obra('varal', { ao: false }); for (const x of [3.45, 7.55]) { poste.cil('metal', '#5b686f', .022, 2.15, x, 0, 0, { seg: 6 }); poste.cx('ferrugem', '#4b5052', .34, .03, .34, x, 0, 0, { ch: 0 }); } poste.cil('tecido', '#8a8272', .005, 4.1, 5.5, 2.02, 0, { eixo: 'x', seg: 4 }); movel(poste.fim(), 0, 0, -.6, 0, false); sala.parede(3.4, -.66, 7.6, -.54, .8, 2.1);
  const ROLOS = [1, 2, 3, 4, 5, 7, 8, 9], folhas = ROLOS.map((n, i) => { const id = 'c4.rolo' + n, G = new THREE.Group(), f = a.folha(docs[id], { larg: .36, emPe: true, semente: n, titulo: '' }), h = f.userData.tamanho[1]; f.position.y = -h / 2 - .02; G.add(f);
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 90; const x = cv.getContext('2d'); x.fillStyle = '#cdbf98'; x.fillRect(0, 0, 300, 90); x.fillStyle = '#5a1512'; x.font = '800 66px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ROLO ' + n, 150, 49, 276); const e = new pecas.Obra('et', { ao: false }); e.img(cv, .3, .09, 0, .06, .016, { rug: .95 }); e.img(cv, .3, .09, 0, .06, -.016, { rug: .95 }).rotation.y = Math.PI; for (const q of [-1, 1]) e.cx('madeira', '#a5875c', .014, .08, .03, q * .15, -.05, 0, { ch: 0 }); G.add(pecas.junta(e.fim()));
    solto(G, 'c4_rolo' + n, 3.8 + i * .486, 2.02, -.6, 0); a.papel(G, id, T.folha, { dist: 2.4 }); return G; }); let tv = 0; anda(dt => { tv += dt; folhas.forEach((f, i) => { f.rotation.x = Math.sin(tv * .9 + i * 1.7) * .035; }); });

  // ── geladeira
  const etiq = n => { const e = nota(M.etiqueta(n), .42, .4, -.05); e.scale.setScalar(1.25); return e; };
  const gel = solto(pecas.geladeira({ cor: '#9fb0b4' }), 'c4_geladeira', -7.6, 0, 1.2, 90, true), pg = gel.userData.partes, mgel = macio(k => pecas.move(pg.porta, k), g('geladeira') ? 1 : 0, 5); anda(dt => mgel.quadro(dt));
  const naPorta = (o, y, z) => { gel.updateMatrixWorld(true); const h = new THREE.Raycaster(new THREE.Vector3(-6, y, z), new THREE.Vector3(-1, 0, 0)).intersectObject(gel, true)[0]; o.position.set((h ? h.point.x : -7.25) + .01, y, z); o.rotation.y = Math.PI / 2; sala.add(o); pg.porta.attach(o); return o; }; { const k = mgel.v; pecas.move(pg.porta, 0); gel.updateMatrixWorld(true); const ob = a.folha(docs['c4.obituario'], { larg: .2, emPe: true, semente: 8 }); ob.name = 'c4_obituario'; naPorta(ob, 1.22, 1.24); a.papel(ob, 'c4.obituario', T.recorte); const e4 = etiq(4); e4.name = 'c4_et4'; naPorta(e4, .82, 1.12); a.papel(e4, 'c4.et4', T.etiqueta); pecas.move(pg.porta, k); }
  const luzG = () => pg.luz && pecas.acende(pg.luz, g('energia') && g('geladeira') ? 1 : 0); luzG(); a.on('c4.geladeira', (v, x, k, ini) => { mgel.poe(v ? 1 : 0, ini); luzG(); if (!ini) a.toca(v ? 'porta.abre' : 'porta.fecha', { pos: gel, vol: .5 }); }); a.on('c4.energia', luzG); motor.interage(gel, { texto: () => g('geladeira') ? T.geladeiraFecha : T.geladeira, usa: () => { if (!g('geladeira')) ui.aviso('Um pote de sopa, seco até o fundo.', 3500); estado.acao('c4.geladeira', { aberta: !g('geladeira') }); } });

  // ── etiquetas dos outros aparelhos
  const et = (n, x, y, z, rot) => { const e = solto(etiq(n), 'c4_et' + n, x, y, z, rot); a.papel(e, 'c4.et' + n, T.etiqueta, { dist: n === 7 ? 2.6 : 2.4 }); return e; };
  et(1, 2.5, 1.28, -5.24, 0); et(2, 6.72, 1.12, -4.62, 0); et(3, 4.45, YB - .13, -2.41, 0); et(5, 7.8, 1.38, 3.05, -90); et(6, .82, 1.0, 5.47, 180); et(7, -3.02, 1.75, -5.36, 0);

  // ── mesa de papéis
  const mes = movel(pecas.mesa({ tipo: 'simples', larg: 1.75, prof: .85, alt: .78, cor: '#5d4c3a' }), -3.6, 0, 3.9, 180), YM = mes.userData.tam?.y || .78; const DOC = [['grade', -.62, -.2], ['paroquia', -.22, -.2], ['ouvinte', .2, -.21], ['festa', .6, -.2], ['dalva', -.6, .18], ['celeste', -.2, .19], ['luz', .2, .17], ['bombeiros', .6, .18]];
  const abreMesa = () => focoPapeis(null, new THREE.Vector3(-3.6, YM + 1.12, 3.42), new THREE.Vector3(-3.6, YM, 3.88), 50);
  DOC.forEach(([n, x, z], i) => { const f = a.folha(docs['c4.' + n], { larg: n === 'festa' ? .22 : .235, semente: 50 + i }); f.userData.tamanho[1] > .34 && f.scale.setScalar(.34 / f.userData.tamanho[1]); solto(f, 'c4_' + n, -3.6 - x, YM + .002 + i * .0006, 3.9 - z, 180 + [-4, 3, -2, 5, 3, -3, 2, -5][i]); clicaPapel(f, 'c4.' + n); f.userData.importante = true; motor.interage(f, { texto: T.mesa, usa: abreMesa }); }); mes.name = 'c4_mesa'; const tampo = alvo(1.75, .1, .85); solto(tampo, 'c4_tampo', -3.6, YM - .052, 3.9, 0); motor.interage(tampo, { texto: T.mesa, usa: abreMesa });

  // ── mural
  const mural = criaMural({ motor, estado, ui, audio: ctx.audio, largura: 3.2, altura: 1.6, casas: CASAS, cartoes, chave: 'c4.mural', acaoMover: 'c4.cartao', travado: () => !!g('trava') || !g('energia'), titulo: T.muralFoco, larguraCartao: .52, alturaCartao: .265, linhas: CASAS.slice(1).map((c, i) => [CASAS[i].x, CASAS[i].y, c.x, c.y]) });
  mural.objeto.name = 'mural'; poe(mural.objeto, -1, 1.62, 5.5, 180); sala.add(mural.objeto); anda(dt => mural.quadro(dt)); motor.interage(mural.objeto, { dist: 2.8, texto: () => g('trava') ? 'Olhar o mural' : g('energia') ? T.mural : T.muralNao, usa: () => g('trava') ? ui.aviso(T.muralPronto, 4000) : g('energia') ? mural.abre() : ui.aviso(T.muralNao, 2500) });
  const reg = a.folha(docs['c4.regra'], { larg: .26, emPe: true, semente: 7 }); solto(reg, 'c4_regra', -2.86, 1.95, 5.485, 180); a.papel(reg, 'c4.regra', 'Examinar o papel');
  a.ev('c4.mural', d => { a.toca('erro', { pos: mural.objeto, vol: .6 }); if (motor.jogador.pos.distanceTo(mural.objeto.position) < 6 || mural.aberto) ui.aviso(d?.erros <= 2 ? T.quase : T.naoFecha, 5000, 'ruim'); });

  // ── portão
  const por = solto(M.portaoEstudio(), 'c4_portao', 7.99, 0, 2.5, -90), pp = por.userData.partes, cxP = sala.parede(7.8, 1.6, 8.1, 3.4, 0, 3), mT = macio(k => pecas.move(pp.trava, k), g('trava') ? 1 : 0, 6), mF = macio(k => pecas.move(pp.folha, k), g('portao') ? 1 : 0, 1.6); anda(dt => { mT.quadro(dt); mF.quadro(dt); }); cxP.ativa = !g('portao');
  const vao = new pecas.Obra('vao', { ao: false }); vao.cx('concreto', '#14181b', .1, 2.8, 2.2, 1.4, 0, 0, { ch: 0 }); for (const q of [-1, 1]) vao.cx('concreto', '#14181b', 1.5, 2.8, .1, .7, 0, q * 1.05, { ch: 0 }); vao.cx('concreto', '#101316', 1.5, .05, 2.2, .7, -.05, 0, { ch: 0 }); vao.cx('concreto', '#101316', 1.5, .05, 2.2, .7, 2.6, 0, { ch: 0 }); movel(vao.fim(), 8.12, 0, 2.5, 0, false);
  const luzT = () => pecas.acende(pp.luz, g('energia') && !g('trava') ? 1 : 0); luzT(); a.on('c4.energia', luzT); a.on('c4.trava', (v, x, k, ini) => { if (!v) return; mT.poe(1, ini); luzT(); if (!ini) { mural.confirma(Object.keys(CERTO)); a.toca('enigma.resolvido', { vol: .7 }); a.depois(1500, () => { a.toca('metal.bate', { pos: por }); ui.aviso(T.trava, 5000, 'bom'); }); } });
  motor.interage(por, { dist: 2.5, texto: () => { if (g('portao')) return null; const c = temItem(estado, 'chave_estudio'), t = g('trava'); return c && t ? T.portaoAbre : t ? T.faltaChave : c ? T.faltaTrava : T.portao; }, usa: () => { const c = temItem(estado, 'chave_estudio'), t = g('trava'); if (c && t) return estado.acao('c4.portao.abre', {}); a.toca('porta.trancada', { pos: por }); ui.aviso(t ? T.faltaChave : c ? T.faltaTrava : T.portao, 3500); } }); a.on('c4.portao', (v, x, k, ini) => { if (!v) return; mF.poe(1, ini); cxP.ativa = false; if (!ini) a.toca('porta.metal', { pos: por }); });

  // ── vida de quem morou aqui
  const cam = solto(M.camaCampanha(reduz), 'c4_cama', -6.6, 0, 4.4, 0, true), len = cam.userData.partes.lencol; let sobe = 0; const mL = macio(k => pecas.move(len, k), 0, 5); anda(dt => { mL.quadro(dt); if (sobe > 0 && (sobe -= dt) <= 0) mL.poe(0); }); motor.interage(cam, { texto: T.lencol, usa: () => { mL.poe(1); sobe = 6; a.toca('papel', { pos: cam, vol: .5 }); ui.aviso(T.lencolTexto, 6000); } });
  const cms = solto(pecas.junta(M.camisa()), 'c4_camisa', -7.32, .56, 4.38, 84); a.papel(cms, 'c4.camisa', T.camisa); const bal = solto(pecas.balde({ cor: '#5f6c70' }), 'c4_balde', -5.42, 0, 4.92, 0, true); for (let i = 0; i < 3; i++) { const p = pecas.panoSujo ? pecas.panoSujo({ larg: .19, seco: true, semente: i + 1 }) : null; if (p) { p.position.set(Math.sin(i * 2.2) * .045, .2 + i * .03, Math.cos(i * 2.2) * .045); p.rotation.y = i * 1.4; bal.add(p); } } pecas.junta(bal); motor.interage(bal, { texto: T.balde, usa: () => ui.aviso(T.baldeTexto, 4500) });
  const cal = solto(pecas.calendario({ mes: 'MAIO', ano: '2013', inicio: 3, riscadosAte: 1 }), 'c4_calendario', 0, 0, 0, 0); pendura(cal, -7.99, 1.6, 3.2, 90); motor.interage(cal, { texto: T.calendarioOlha, usa: () => ui.aviso(T.calendario, 4500) });
  const livre = (o, nome, ...p) => { o.userData.livre = true; return solto(pecas.junta(o), nome, ...p, true); }, esc = livre(pecas.escrivaninha({ cor: '#4e4030' }), 'c4_escrivaninha', 3, 0, 4.95, 180), YE = esc.userData.tam?.y || .76; const maq = solto(pecas.junta(parada(pecas.maquinaEscrever({}))), 'c4_maquina', 3.1, YE, 4.9, 180); motor.interage(maq, { texto: T.maquina, usa: () => { a.toca('botao', { pos: maq, tom: 5 }); ui.aviso('A tecla desce macia. A letra sai no lugar.', 3000); } }); const rm = a.folha(docs['c4.maquina'], { larg: .19, semente: 17 }); solto(rm, 'c4_recibo', 2.68, YE + .001, 4.8, 172); a.papel(rm, 'c4.maquina', T.recibo); movel(pecas.cadeira({ tipo: 'banquinho', cor: '#4a3a2a' }), 3, 0, 4.2, 10);
  const por2 = solto(M.portaQueimada(reduz), 'c4_porta_queimada', 6.3, 0, 4.4, 0); sala.parede(5.8, 4.3, 6.8, 4.5, 0, 2.3); por2.rotation.y = 0; const lado = () => motor.jogador.pos.z > 4.4; motor.interage(por2, { texto: () => lado() ? T.sulcos : T.trinco, usa: () => lado() ? ui.aviso(T.sulcosTexto, 8000) : ui.le({ titulo: 'Etiqueta', paginas: T.trincoTexto[1].replace(/^Etiqueta: "|"$/g, ''), estilo: 'etiqueta' }).then(() => ui.legenda(null, T.trincoTexto[0].replace(/^"|"$/g, ''), 6500)) });
  const fal = solto(pecas.junta(altoFalante()), 'c4_falante', -4.8, 2.3, -5.42, 0); a.avisa(fal, 'Olhar o alto-falante', T.falante, { dist: 2.8 });

  // ── tralha encostada
  const cxA = movel(pecas.caixaPapelao({ rotulo: 'PAPEL DE PAREDE', larg: .6 }), -1.9, 0, -4.95, 8), banco = movel(pecas.cadeira({ tipo: 'banquinho', cor: '#4a3a2a' }), 1.1, 0, -1.2, 25), topo = o => new THREE.Box3().setFromObject(o).max.y + .002; movel(pecas.caixaPapelao({ rotulo: 'LOUÇA', larg: .5 }), -2.5, 0, -4.9, -12); movel(pecas.escadaMao({ alt: 2.6, metal: false }), 5.4, 0, -5.4, 0, false); livre(pecas.caixaFerramentas({}), 'c4_ferramentas', -5.1, 0, -4.9, 20); movel(pecas.cadeira({ tipo: 'estofada', cor: '#3a2421', estofado: '#6b2a4a', semente: 9 }), 4.3, 0, -4.8, 150); movel(pecas.vassoura({}), -7.85, 0, -.6, 90, false);
  movel(pecas.estante({ larg: 1.2, alt: 1.9, prof: .4, prateleiras: 4, livros: false, cor: '#4b3f31' }), 5, 0, 5.24, 180); const rolos = new pecas.Obra('rolosFita', { ao: false }); for (let i = 0; i < 14; i++) { const p = [.42, .84, 1.27][i % 3]; rolos.cx('papel', ['#6b7a80', '#7d6b52', '#59656a'][i % 3], .035, .2, .2, -.5 + (i / 14) * .98, p, 0, { ch: 0, rz: i % 5 === 0 ? .12 : 0 }); } movel(rolos.fim(), 5, 0, 5.24, 180, false); movel(pecas.mesa({ tipo: 'simples', larg: .9, prof: .55, alt: .74, cor: '#4e4234' }), -7.5, 0, -.1, 90); movel(pecas.panela ? pecas.panela({}) : pecas.xicara({}), -7.55, .74, -.2, 20, false); movel(pecas.prato({ talheres: true, semente: 4 }), -7.45, .74, .2, 90, false);

  // ── lanternas do escuro: a primeira à vista da entrada, a segunda a três passos dela
  const lan = lanternas(ctx, a, { solto, luz: lCam, lugares: [[1.1, topo(banco), -1.2, 200], [-1.85, topo(cxA), -4.9, 35], [5.42, YB, -2.56, 60], [3.45, YE, 4.93, 215], [-7.32, .74, -.44, 70], [7.25, 0, 1.15, -60]] }); anda(dt => lan.quadro(dt));

  // ── momentos de medo
  const v = pecas.pessoa({ corpo: 'fem', semRosto: true, roupa: { estilo: 'casaco', cor: '#12161a' }, cabelo: { estilo: 'capuz' }, pose: 'empe' }); v.name = 'c4_vulto'; poe(v, .35, 0, -6.55, 6); v.visible = false; sala.add(v); let vu = null; anda(() => { alvoJ.visible = !v.visible; lAtr.intensity = (v.visible ? 34 : 4) * luz.v; /* recorta a silhueta */ });
  const passosV = vol => { for (let i = 0; i < 5; i++) a.depois(i * 520, () => a.toca('passo.madeira', { pos: [.4 + i * .5, .3, -6.8 - i * .2], vol: vol * (1 - i * .12) })); };
  anda(medo(a, ctx, { cap: 'c4', nome: 'vulto', ms: 5200, pronto: l => !!g('energia') && !g('portao') && l() && estado.agora() - (g('energiaEm') || 0) > 3000, comeca: l => { if (motor.medo?.vulto) vu = motor.medo.vulto(v, { id: 'c4vulto', quando: 'ambos', visto: 900, perto: 2, dura: 5000, aoSumir: () => { passosV(l ? 1 : .4); ui.legenda(null, T.passos, 3500); } }); else { v.visible = true; a.depois(5000, () => { v.visible = false; passosV(1); ui.legenda(null, T.passos, 3500); }); } }, fim: () => {} }));
  const unhaY = { t: 0 }; anda(medo(a, ctx, { cap: 'c4', nome: 'unhas', ms: 5000, pronto: l => !!g('trava') && !g('portao') && l() && Math.hypot(motor.jogador.pos.x - 6.3, motor.jogador.pos.z - 4.4) < 1.3, comeca: l => { unhaY.t = 0; const z = motor.jogador.pos.z > 4.4 ? 4.2 : 4.6; for (let i = 0; i < 3; i++) a.depois(i * 1300, () => a.toca('arranha', { pos: [6.3, 1.4 - i * .35, z], vol: l ? .9 : .4 })); ui.legenda(null, T.unha, 4500); }, fim: () => {} }));

  pecas.junta(fixo); sala.add(fixo); fixo.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); semSombraMiuda(sala.grupo); semSombraLonge(sala.grupo, lMur); marcaEnigmas(sala.grupo, 'c4');
  a.ev('c4.voz', () => a.falas(voz.map(t => [FALANTE, t]), { pos: fal })); a.depois(900, () => estado.acao('c4.entra', {}));
  return { quadro(dt) { for (const f of quadros) f(dt); }, desmonta() { vu?.tira?.(); lan.desmonta(); mural.desmonta(); a.desmonta(); }, autoteste: AUTO };
}
const AUTO = [...[3, 4, 6, 7].map(n => ['c4.disj', { n, ligado: true }]), ['c4.gerador.arma', {}], ['c4.maleta.tenta', { valor: SEGREDO }], ['item.pegar', { id: 'chave_estudio' }], ...Object.entries(CERTO).map(([id, hora]) => ['c4.cartao', { id, hora }]), ['c4.portao.abre', {}]];
const D = (id, quando) => ({ id, titulo: dicas[id][0], quando, niveis: dicas[id][1] });

export default {
  id: 'c4', autoteste: AUTO, nome: 'A oficina', entrada: { x: 0, y: 0, z: -4.6, rotY: Math.PI }, regras, monta, itens, objetivo, documentos, ambiente: 'oficina', musica: 'exploracao',
  dicas: [D('gerador', e => !e.get('c4.energia')), D('cortes', e => !!e.get('c4.energia') && !e.get('c4.maleta')), D('mural', e => !!e.get('c4.energia') && !e.get('c4.trava'))],
};
