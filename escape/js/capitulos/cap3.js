// cap3.js: capítulo 3. Textos em cap3_textos.js, móveis próprios em cap3_moveis.js, ajuda comum em cap3_comum.js.
import * as THREE from 'three';
import * as pecas from '../pecas/index.js';
import { documentos, FALANTE, voz, ligacao, vinheta, T, itens, dicas } from './cap3_textos.js';
import { temItem, gastaItem, poeItem, regrasBase, ajudante, macio, altoFalante, poe, grau, pendura, medo, medoRegra, parada, semSombraMiuda, marcaEnigmas } from './cap3_comum.js';
import * as M from './cap3_moveis.js';

const NOMES = ['Otávio', 'Marta', 'Rui', 'Helena', 'Nestor', 'Elias'], CERTO = { 1: 'Marta', 2: 'Elias', 3: 'Helena', 4: 'Otávio', 5: 'Rui', 6: 'Nestor' };
const VINHETA = ['sol', 'la', 'mi', 'do', 're', 'fa', 'si'], ESTACAO = 1180, IDX = [1, 2, 3, 4, 5, 6], VERSO = 3400;
const docs = Object.fromEntries(documentos.map(d => [d.id, d]));

function regras(estado) {
  regrasBase(estado, { cap: 'c3', documentos, chaveFinal: 'c3.janela', filme: 'c3_fim', proximo: 'c4' });
  const R = (n, f) => estado.regra('c3.' + n, (d, de, E) => f(d || {}, E, de));
  R('entra', (d, E) => { if (E.get('c3.entrou')) return; E.set('c3.entrou', true); E.depois('c3.voz.t', 8000, 'c3.voz'); });
  R('voz', (d, E, de) => { if (de !== null || E.get('c3.lido.voz')) return; E.set('c3.lido.voz', true); E.evento('c3.voz', {}); });
  R('lustre', (d, E) => { if (typeof d.ligado === 'boolean' && d.ligado !== E.get('c3.lustre', true)) E.set('c3.lustre', d.ligado); });
  R('bloco.le', (d, E) => { if (E.get('c3.lustre', true) || E.get('c3.bloco')) return; E.set('c3.bloco', true); E.set('c3.lido.bloco', true); });
  const liga = (E, de) => { E.set('c3.ligou', true); E.set('c3.lido.ligacao', true); E.evento('c3.ligacao', { de }); };
  R('disca', (d, E, de) => {
    const n = String(d.numero ?? '').slice(0, 8); if (!/^\d+$/.test(n)) return;
    if (n === '4417') return E.get('c3.ligou') ? E.evento('c3.linha', { tipo: 'depois' }) : liga(E, de);
    E.evento('c3.linha', { tipo: n === '190' || n === '193' ? 'cai' : 'ocupado' });
  });
  R('atende', (d, E, de) => { if (E.get('c3.piano') && !E.get('c3.ligou')) liga(E, de); });
  R('resposta', (d, E) => { if (!E.get('c3.ligou') || E.get('c3.resposta') !== undefined || ![0, 1, 2].includes(d.i)) return; E.set('c3.resposta', d.i); });
  R('argolas.pega', (d, E) => { if (!E.get('c3.argolas')) E.set('c3.argolas', true); });
  R('lugar', (d, E) => {
    const i = Number(d.i), nome = d.nome ?? null; if (!E.get('c3.argolas') || E.get('c3.gaveta') || !IDX.includes(i) || (nome !== null && !NOMES.includes(nome)) || E.get('c3.lugar.' + i, null) === nome) return;
    if (nome) for (const j of IDX) if (j !== i && E.get('c3.lugar.' + j, null) === nome) E.set('c3.lugar.' + j, null);
    E.set('c3.lugar.' + i, nome); const v = IDX.map(j => E.get('c3.lugar.' + j, null)); if (v.some(x => !x)) return;
    if (v.every((x, k) => x === CERTO[k + 1])) { E.set('c3.gaveta', true); poeItem(E, 'botao_sintonia', 'gaveta'); } else E.evento('c3.lugarErrado', {});
  });
  R('botao.poe', (d, E) => { if (E.get('c3.botao') || !temItem(E, 'botao_sintonia')) return; gastaItem(E, 'botao_sintonia'); E.set('c3.botao', true); if (E.get('c3.freq') === undefined) E.set('c3.freq', 540); });
  R('freq', (d, E) => { const v = Math.round(Number(d.valor) / 20) * 20; if (!E.get('c3.botao') || !(v >= 540 && v <= 1600) || E.get('c3.freq') === v) return; E.set('c3.freq', v); if (v === ESTACAO && !E.get('c3.lido.radio')) E.set('c3.lido.radio', true); });
  R('nota', (d, E, de) => {
    const m = Number.isInteger(d.m) && d.m >= 36 && d.m <= 108 ? d.m : null, soa = () => E.evento('c3.som', { m: m ?? 60 + ({ do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 }[d.nota] || 0), de });
    if (d.nota == null) { if (m !== null) soa(); return; } if (!VINHETA.includes(d.nota)) return; soa(); if (E.get('c3.piano')) return;
    const l = [...(E.get('c3.notas') || []), d.nota].slice(-7); E.set('c3.notas', l);
    if (l.length === 7 && l.every((x, i) => x === VINHETA[i])) { E.set('c3.piano', true); poeItem(E, 'manivela', 'piano'); return; }
    // conta sete notas desde o último aviso, mas não interrompe quem está no meio do acerto
    const n = (E.get('c3.notasN') || 0) + 1; let certo = 0; for (let k = 3; k < 7; k++) if (l.length >= k && l.slice(-k).every((x, i) => x === VINHETA[i])) certo = k;
    if (n >= 7 && !certo) { E.evento('c3.quase', {}); E.set('c3.notasN', 0); } else E.set('c3.notasN', n);
  });
  R('cortina.abre', (d, E) => { if (E.get('c3.janela') || !E.get('c3.ligou') || !temItem(E, 'manivela')) return; gastaItem(E, 'manivela'); E.set('c3.janela', true); });
  R('medo', (d, E) => { if (d.nome === 'cadeiras') medoRegra(E, 'c3', 'cadeiras', E.get('c3.lustre') === false); });
}

function objetivo(e) {
  const g = (k, p) => e.get('c3.' + k, p), tem = id => { const i = e.get('item.' + id); return !!i && !!i.dono; }; if (g('janela')) return null;
  if (g('piano')) return tem('manivela') || e.get('item.manivela')?.onde === 'grupo' ? T.objetivos.cortina : T.objetivos.piano;
  if (g('botao') || tem('botao_sintonia') || e.get('item.botao_sintonia')?.onde === 'grupo') return T.objetivos.piano;
  return g('ligou') || g('argolas') ? T.objetivos.jantar : T.objetivos.inicio;
}

function monta(ctx) {
  const { motor, estado, ui, sala, rede } = ctx, a = ajudante(ctx, { cap: 'c3', documentos, chaveFinal: 'c3.janela', filme: 'c3_fim' });
  const g = (k, p) => estado.get('c3.' + k, p), reduz = ctx.pecas?.sangue === 'reduzido', fixo = new THREE.Group(); fixo.name = 'c3_fixo';
  const quadros = [], anda = f => { quadros.push(f); return f; };

  // ── cômodo
  const papel = { papel: { padrao: 'damasco', fundo: '#92406c', desenho: '#4f2040', desgaste: .8 } };
  const s = pecas.sala({ larg: 11, prof: 8, alt: 2.8, piso: { mat: 'taco', cor: '#7a6e6c' }, teto: { mat: 'reboco', cor: '#8d8688' }, parede: papel, lambri: .9, corLambri: '#4a3636', corRodape: '#2a1b1a', moldura: true, sombra: .8, semente: 3,
    aberturas: [{ parede: 'oeste', x: 0, larg: .9, alt: 2.1 }, { parede: 'sul', x: 0, larg: 2.2, alt: 2, base: .5 }] });
  sala.add(s); sala.limites(-6.75, -3.98, 5.48, 3.98);
  const corredor = new pecas.Obra('corredor', { ao: false }); // toco do hall, no escuro
  corredor.cx('taco', '#2a2020', 1.3, .05, 1.7, -6.3, -.05, 0, { ch: 0 }); for (const z of [-.9, .9]) corredor.cx('reboco', '#2e2a28', 1.3, 2.8, .1, -6.3, 0, z, { ch: 0 }); corredor.cx('reboco', '#1e1b1a', .1, 2.8, 1.8, -6.95, 0, 0, { ch: 0 }); corredor.cx('reboco', '#1a1716', 1.3, .05, 1.8, -6.3, 2.6, 0, { ch: 0 });
  const hall = corredor.fim(); hall.name = 'c3_hall'; sala.add(hall); sala.parede(-7, -1, -5.65, -.85); sala.parede(-7, .85, -5.65, 1); sala.parede(-7, -1, -6.9, 1);
  const porta = pecas.porta({ tipo: 'madeira', cor: '#3c2620' }); poe(porta, -5.575, 0, 0, -90); pecas.move(porta.userData.partes.folha, .95); sala.add(porta); a.avisa(porta, T.porta, T.hall); a.avisa(hall, T.olhaHall, T.hall);

  // ── peças paradas
  const movel = (o, x, y, z, rot, colide = true) => { poe(parada(o), x, y, z, rot); fixo.add(o); if (colide) { o.updateMatrixWorld(true); sala.caixa(o); } return o; };
  movel(pecas.tapete({ larg: 4.6, prof: 2.9, cor: '#4a2036', cor2: '#241a20', cor3: '#8a7a62' }), 0, .002, 0, 0, false);
  const mesinha = movel(pecas.mesa({ tipo: 'simples', larg: .95, prof: .5, alt: .74, cor: '#3f2a26' }), -5.2, 0, -2.8, 90);
  const cris = movel(M.cristaleira(), -2.5, 0, -3.76, 0, false); sala.parede(-3.2, -4, -1.8, -3.5, 0, 2.1);
  const aparador = pecas.junta(pecas.comoda({ larg: 1.5, alt: .86, prof: .46, cor: '#3d2824', linhas: 3, colunas: 2 })); aparador.name = 'c3_aparador'; aparador.userData.livre = true; poe(aparador, 2, 0, -3.72, 0); sala.add(aparador); aparador.updateMatrixWorld(true); sala.caixa(aparador);
  const mesa = movel(pecas.mesa({ tipo: 'jantar', larg: 2.6, prof: 1.1, cor: '#442b26' }), 0, 0, 0, 0), ALTM = mesa.userData.tam?.y || .76;
  const sofa = movel(pecas.sofa({ larg: 1.9, cor: '#4b4549', manta: '#6b2a48' }), -4.2, 0, 3, 135, false); for (const k of [-.75, -.25, .25, .75]) { const x = -4.2 + k * Math.cos(grau(135)), z = 3 - k * Math.sin(grau(135)); sala.parede(x - .38, z - .38, x + .38, z + .38, 0, .9); }
  movel(pecas.planta({ tipo: 'seca' }), 4.9, 0, -3.4, 0); movel(pecas.planta({ tipo: 'seca', semente: 3 }), 4.8, 0, 3.4, 40);
  const vit = movel(pecas.mesa({ tipo: 'redonda', larg: .6, prof: .6, alt: .68, cor: '#3f2a26', toalha: '#6e6660' }), 3.1, 0, 3.3, 0); movel(pecas.portaRetrato({ canvas: pecas.retrato({ estilo: 'sepia', semente: 21 }) }), 3.02, vit.userData.tam?.y || .7, 3.3, 200, false); movel(pecas.garrafa({ semente: 2 }), 3.28, vit.userData.tam?.y || .7, 3.4, 0, false);
  const tela = pecas.junta(altoFalante()); tela.name = 'c3_falante'; poe(tela, -4.4, 2.25, -4, 0); sala.add(tela);
  movel(pecas.mesa({ tipo: 'simples', larg: .6, prof: .45, alt: .55, cor: '#3f2a26' }), -2.75, 0, 3.6, 0); movel(pecas.xicara({}), -2.8, .55, 3.55, 30, false); movel(pecas.livro({ titulo: 'Bordados', cor: '#3f4a55' }), -2.62, .55, 3.62, 25, false);

  // ── lustre e luzes
  const lus = M.lustre(); lus.name = 'c3_lustre'; poe(lus, 0, 2.8, 0); sala.add(lus);
  const L = (cor, forca, x, y, z, alc, dec = 1.6) => { const l = new THREE.PointLight(cor, forca, alc, dec); l.position.set(x, y, z); sala.add(l); return l; };
  const lLus = L('#ffd2a4', 26, 0, 2.05, 0, 11); lLus.castShadow = true; lLus.shadow.mapSize.set(1024, 1024); lLus.shadow.bias = -.003; lLus.shadow.normalBias = .03;
  const lAba = L('#ff9a50', 5, 4.95, 1.72, -.3, 4.5), lRad = L('#ffae5a', 0, 2, 1.18, -3.1, 3), lNoite = L('#6f8fd8', 5, 0, 2, 4.12, 5);
  const aba = pecas.lampada({ tipo: 'abajur', acesa: true });
  motor.clima({ corDominante: '#8a2f5a', forcaCor: .36, escuro: .28, nevoa: .055, saturacao: .8, ambiente: 1.4, corCeu: '#c79ab4', corChao: '#3a2832', exposicao: 1.15 }, 0);
  const luz = macio(k => { pecas.acende(lus.userData.partes.luzes, k); lLus.intensity = 26 * k; const q = .4 + .6 * k; lAba.intensity = 5 * q; lNoite.intensity = 5 * q; motor.clima({ ambiente: 1 + .4 * k }, 0); }, g('lustre', true) ? 1 : 0, 9);
  anda(dt => luz.quadro(dt));
  const chave = pecas.interruptor(); chave.name = 'c3_interruptor'; pendura(chave, -5.5, 1.2, .9, 90); sala.add(chave); const tecla = chave.userData.partes?.teclas?.[0];
  motor.interage(chave, { texto: () => g('lustre', true) ? T.apaga : T.acende, usa: () => estado.acao('c3.lustre', { ligado: !g('lustre', true) }) });
  const poeLustre = (v, seco) => { luz.poe(v ? 1 : 0, seco); if (tecla) pecas.move(tecla, v ? 1 : 0); }; poeLustre(g('lustre', true), true);
  a.on('c3.lustre', (v, x, k, ini) => { poeLustre(v, ini); if (!ini) a.toca('interruptor', { pos: chave }); });
  lus.updateMatrixWorld(true); motor.interage(lus, { texto: 'O interruptor fica ao lado da porta.', dist: 1.6, usa: () => ui.aviso('O interruptor fica ao lado da porta.', 3000) });

  // ── telefone e bloco
  const tel = pecas.telefone(); tel.name = 'c3_telefone'; poe(tel, -5.16, .74, -2.58, 90); sala.add(tel); const disco = tel.userData.partes.disco, gancho = tel.userData.partes.gancho;
  const bl = pecas.papel ? new THREE.Group() : null; const matB = [false, true].map(m => { const t = new THREE.CanvasTexture(M.blocoCanvas(m, T.marcas)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const mm = new THREE.MeshStandardMaterial({ map: t, roughness: .95 }); mm.userData.proprio = true; return mm; });
  const folhaB = new THREE.Mesh(new THREE.PlaneGeometry(.19, .253), matB[0]), base = new THREE.Mesh(new THREE.BoxGeometry(.19, .016, .253), new THREE.MeshStandardMaterial({ color: '#8d8468', roughness: 1 })); folhaB.rotation.x = -Math.PI / 2; folhaB.position.y = .0165; base.position.y = .008; bl.add(base, folhaB); bl.name = 'c3_bloco'; bl.userData.importante = true; poe(bl, -5.16, .74, -3.05, 82); sala.add(bl);
  const lapis = new pecas.Obra('lapis', { ao: false }); lapis.cil('liso', '#8a3b22', .004, .15, 0, .004, 0, { eixo: 'x', seg: 6 }); lapis.cil('madeira', '#cdb088', .004, .015, -.082, .004, 0, { eixo: 'x', seg: 6 }); movel(lapis.fim(), -5.02, .74, -3.02, 70, false);
  const olho = new THREE.Vector3(), alvoB = new THREE.Vector3(), dirB = new THREE.Vector3(); bl.updateMatrixWorld(true); folhaB.getWorldPosition(alvoB);
  const leB = () => { if (g('lustre', true) || !motor.lanterna) return false; motor.camera.getWorldPosition(olho); motor.camera.getWorldDirection(dirB); const d = olho.distanceTo(alvoB); return d < 2.6 && dirB.dot(olho.subVectors(alvoB, olho).normalize()) > .8; };
  anda(() => { const m = matB[leB() ? 1 : 0]; if (folhaB.material !== m) folhaB.material = m; });
  motor.interage(bl, { texto: () => leB() ? T.blocoLe : T.bloco, usa: () => { if (!leB()) return ui.aviso(g('lustre', true) ? T.blocoNao : T.blocoEscuro, 5000); estado.acao('c3.bloco.le', {}); a.le('c3.bloco'); } });

  const tocando = () => !!g('piano') && !g('ligou'); let numero = '', giro = 0, girando = 0, filaD = [], prazo = 0, tLeg = null;
  const discaFim = () => { const n = numero; numero = ''; prazo = 0; if (n) estado.acao('c3.disca', { numero: n }); };
  const digita = n => { if (filaD.length < 6) filaD.push(n); };
  let focoTel = null;
  motor.interage(tel, { texto: () => tocando() ? T.atende : T.disca, usa: () => { if (tocando()) return estado.acao('c3.atende', {}); if (ligando) return; numero = ''; filaD = []; const q = tel.localToWorld(new THREE.Vector3(0, .42, .2)), p = tel.localToWorld(new THREE.Vector3(0, .07, .03)); pecas.move(gancho, 1); a.toca('telefone.gancho', { pos: tel }); const linha = a.laco('telefone.linha', { pos: tel, vol: .35 }); somLinha = linha; focoTel = motor.foco({ pos: q, alvo: p, fov: 44, titulo: T.telFoco, enquanto: () => !ligando && !tocando(), aoSair: () => { a.solta(somLinha); somLinha = null; focoTel = null; numero = ''; filaD = []; prazo = 0; tLeg?.(); if (!ligando) pecas.move(gancho, 0); } }); } });
  let somLinha = null, ligando = false;
  motor.clicavel(tel, ({ ponto }) => { const p = disco.parent.worldToLocal(ponto.clone()); if (Math.hypot(p.x - disco.position.x, p.y - disco.position.y) > .062) return; const k = Math.round((Math.atan2(p.y, p.x) - Math.PI / 3) / (Math.PI / 6)), i = ((k % 12) + 12) % 12; if (i < 10) digita('1234567890'[i]); }, { quando: () => !!focoTel });
  anda(dt => { // o disco vai até o fim e volta
    if (girando) { const v = giro + dt * (giro < girando ? 9 : 1e9); if (girando > 0) { giro = v; if (giro >= girando) { girando = -1; } } else { giro = Math.max(0, giro - dt * 7); if (!giro) girando = 0; } if (girando === -1) giro = Math.max(0, giro - dt * 7); disco.rotation.z = -giro; if (giro <= 0) { girando = 0; giro = 0; if (numero.length === 4 || numero === '190' || numero === '193') discaFim(); else prazo = 12; } return; }
    if (filaD.length && focoTel) { const n = filaD.shift(), k = n === '0' ? 10 : +n; if (somLinha) { a.solta(somLinha); somLinha = null; } numero += n; girando = .5 + k * .3; a.toca('telefone.disca', { digito: +n, pos: tel }); tLeg?.(); tLeg = ui.legenda(null, T.discado + numero.split('').join(' '), 13000); return; }
    if (prazo && (prazo -= dt) <= 0) discaFim();
  });
  // toque: som, tremor e legenda para quem está longe do som
  let somTel = null, tT = 0; const toca = v => { if (v && !somTel) somTel = a.laco('telefone.toca', { pos: tel, vol: 1.1 }) || { para() {} }; if (!v && somTel) { a.solta(somTel); somTel = null; tel.rotation.z = 0; } };
  anda(dt => { if (tocando() !== !!somTel) toca(tocando()); if (!somTel) return; tT += dt; const c = tT % 3; tel.rotation.z = c < 1.2 ? Math.sin(tT * 70) * .012 : 0; if (tT > 8 || tT - dt === 0) { tT = 0; if (!motor.focado && !a.falando) ui.legenda(null, '[o telefone toca na mesinha]', 3000); } });
  a.ev('c3.linha', d => { const perto = motor.jogador.pos.distanceTo(tel.position) < 5; if (d?.tipo === 'depois') { if (perto) a.falas([[ligacao.quem, ligacao.depois]], { pos: tel }); return; } const cai = d?.tipo === 'cai', som = a.laco(cai ? 'telefone.chama' : 'telefone.ocupado', { pos: tel, vol: .7 }); a.depois(3200, () => { a.solta(som); if (cai) a.toca('radio.chiado', { pos: tel, vol: .4 }); }); if (perto) ui.legenda(null, cai ? T.cai : T.ocupado, 4000); });
  a.ev('c3.ligacao', async d => { // todos ouvem; quem discou responde
    ligando = true; pecas.move(gancho, 1); if (motor.focado && focoTel) motor.saiFoco(); const eu = d?.de === rede?.eu;
    const espera = () => new Promise(r => { let i = 0; const t = setInterval(() => { if (g('resposta') !== undefined || ++i > 60 || !a.vivo()) { clearInterval(t); r(); } }, 250); });
    const f = a.falas([[ligacao.quem, ligacao.abre], async () => { if (eu) ui.pergunta({ titulo: ligacao.abre, opcoes: ligacao.opcoes.map((texto, valor) => ({ texto, valor })) }).then(v => estado.acao('c3.resposta', { i: Number.isInteger(v) ? v : 0 })); await espera(); }, async v => { if (!v()) return; const t = ligacao.opcoes[g('resposta', 0)] || ligacao.opcoes[0]; ui.legenda('VOCÊS', t, 2200); await new Promise(r => setTimeout(r, 2300)); },
      ...ligacao.meio.map(t => [ligacao.quem, t]), async () => { await new Promise(r => setTimeout(r, 900)); a.toca('relogio.badala', { pos: tel, vol: .35 }); }, [null, ligacao.sinos[0], 2600], async () => { a.toca('relogio.badala', { pos: [-6.6, 1.6, 0], vol: 1.1 }); }, [null, ligacao.sinos[1], 2900], ...ligacao.fim.map(t => [ligacao.quem, t])], { pos: tel });
    await f.fim; if (!a.vivo()) return; ligando = false; pecas.move(gancho, 0); a.toca('telefone.gancho', { pos: tel });
  });

  // ── cristaleira: recado, argolas, caixinhas
  const recado = a.folha(docs['c3.marta'], { larg: .17, emPe: true, semente: 5 }); recado.name = 'c3_recado'; poe(recado, -2.72, 1.05, -3.79); recado.rotation.x = -.22; recado.position.y = 1.045; sala.add(recado); a.papel(recado, 'c3.marta', T.recado);
  const band = new pecas.Obra('bandeja', { ao: false }); band.cil('latao', '#6d5a34', .15, .012, 0, 0, 0, { seg: 14 }); movel(band.fim(), -2.4, .915, -3.72, 0, false);
  const monte = new THREE.Group(); for (let i = 0; i < 6; i++) { const r = new pecas.Obra('ar', { ao: false }); r.cil('latao', '#b08f4a', .026, .034, 0, 0, 0, { seg: 10, aberto: true }); r.cx('latao', '#d0b468', .06, .02, .004, 0, .007, .026, { ch: 0 }); monte.add(poe(r.fim(), Math.cos(i * 1.05) * .085, .012, Math.sin(i * 1.05) * .085, i * 40)); } pecas.junta(monte); monte.name = 'c3_argolas'; monte.userData.importante = true; poe(monte, -2.4, .915, -3.72); sala.add(monte);
  motor.interage(monte, { texto: T.argolas, quando: () => !g('argolas'), usa: () => { estado.acao('c3.argolas.pega', {}); } }); const poeArg = () => { monte.visible = !g('argolas'); }; poeArg();
  a.on('c3.argolas', (v, x, k, ini) => { poeArg(); if (v && !ini) { a.toca('item.pega', { pos: monte }); ui.aviso(T.pegou, 4500); } });
  const cx = M.caixinhas(reduz); cx.name = 'c3_caixinhas'; poe(cx, -2.5, 1.29, -3.72); sala.add(cx); motor.interage(cx, { texto: T.caixinhas, usa: () => ui.le({ titulo: 'Etiqueta', paginas: T.caixinhasTexto[1].replace(/^Etiqueta: "|"$/g, ''), estilo: 'etiqueta' }).then(() => ui.legenda(null, T.caixinhasTexto[0].replace(/^"|"$/g, ''), 6500)) });

  // ── mesa: pratos, cadeiras, gaveta, bilhete
  const LUG = [[-1.03, 0, -90, -1.72, 0, 90], [-.7, -.31, 180, -.7, -.93, 0], [.7, -.31, 180, .7, -.93, 0], [1.03, 0, 90, 1.72, 0, -90], [.7, .31, 0, .7, .93, 180], [-.7, .31, 0, -.7, .93, 180]], cadeiras = [];
  LUG.forEach(([px, pz, pr, cx0, cz0, cr], i) => {
    const n = i + 1, lug = new THREE.Group(); lug.name = 'c3_lugar' + n; const pr0 = pecas.prato({ talheres: true, semente: n }); pecas.junta(pr0); const arg = M.argola(); arg.position.y = .018; lug.add(pr0, arg); poe(lug, px, ALTM, pz, pr); sala.add(lug);
    const copo = new pecas.Obra('copo', { ao: false }); copo.torno('liso', '#6f7d7c', [[.028, 0], [.004, .008], [.004, .06], [.032, .1], [.03, .15]], 0, 0, 0, { seg: 7 }); const v = new THREE.Vector3(.17, 0, -.13).applyAxisAngle(new THREE.Vector3(0, 1, 0), grau(pr)); movel(copo.fim(), px + v.x, ALTM, pz + v.z, 0, false);
    const mostra = () => arg.userData.nome(g('lugar.' + n, null)); mostra(); a.on('c3.lugar.' + n, (v2, x, k, ini) => { mostra(); if (!ini) a.toca(v2 ? 'item.larga' : 'item.pega', { pos: lug, vol: .6 }); });
    motor.interage(lug, { dist: 2.5, texto: () => g('gaveta') ? null : !g('argolas') ? 'Olhar o prato' : g('lugar.' + n, null) ? T.troca + ' de ' + g('lugar.' + n) : T.poe, usa: async () => {
      if (!g('argolas')) return ui.aviso('Seis pratos, e nenhum tem nome.', 3000); const atual = g('lugar.' + n, null), na = NOMES.filter(k => IDX.some(j => g('lugar.' + j, null) === k));
      const v2 = await ui.pergunta({ titulo: atual ? T.qualTroca.replace('{n}', atual) : T.qual, opcoes: [...NOMES.filter(k => k !== atual).map(k => ({ texto: k + (na.includes(k) ? T.noLugar : ''), valor: k })), ...(atual ? [{ texto: T.tira, valor: '-' }] : [])] });
      if (v2 && a.vivo()) estado.acao('c3.lugar', { i: n, nome: v2 === '-' ? null : v2 });
    } });
    const c = pecas.cadeira({ tipo: 'estofada', cor: '#3a2421', estofado: '#6b2a4a', semente: n }); pecas.junta(c); c.name = 'c3_cadeira' + n; poe(c, cx0, 0, cz0, cr); sala.add(c); c.updateMatrixWorld(true); const cxa = sala.caixa(c), d = Math.sign, dx = Math.abs(cx0) > 1.5 ? d(cx0) : 0, dz = dx ? 0 : d(cz0); cadeiras.push(k => { c.position.set(cx0 + dx * .4 * k, 0, cz0 + dz * .4 * k); c.updateMatrixWorld(true); cxa.refaz(); });
  });
  a.ev('c3.lugarErrado', () => { a.toca('gaveta.trancada', { pos: [-1.2, .65, 0] }); ui.aviso(T.erroLugar, 5000, 'ruim'); });
  const som = { s: null }; anda(medo(a, ctx, { cap: 'c3', nome: 'cadeiras', ms: 4000, pronto: livre => g('lustre') === false && livre(), comeca: livre => { a.toca('movel.arrasta', { pos: [0, .3, 0], vol: livre ? .9 : .4 }); a.toca('cadeira.range', { pos: [0, .3, 0], vol: livre ? .7 : .3, atraso: .5 }); ui.legenda(null, T.arrasta, 3500); }, passo: k => { const q = Math.min(1, k / .8); cadeiras.forEach(f => f(q * q * (3 - 2 * q))); }, fim: () => cadeiras.forEach(f => f(1)) }));
  const cg = new pecas.Obra('gavetaMesa', { ao: false }); cg.cx('madeira', '#2d1c19', .52, .012, .36, 0, 0, -.18, { ch: 0 }); for (const q of [-1, 1]) cg.cx('madeira', '#2d1c19', .012, .12, .36, q * .254, 0, -.18, { ch: 0 }); cg.cx('madeira', '#1c1110', .52, .12, .012, 0, 0, -.354, { ch: 0 });
  const gav = cg.parte('gaveta', 0, .014, 0, { eixo: 'z', de: 0, ate: .24 }); gav.cx('verniz', '#5a3830', .5, .1, .018, 0, 0, .004, { ch: .004 }); gav.cx('madeira', '#3a2824', .47, .008, .32, 0, .005, -.17, { ch: 0 }); for (const q of [-1, 1]) gav.cx('madeira', '#3a2824', .01, .07, .32, q * .23, .005, -.17, { ch: 0 }); gav.cx('madeira', '#3a2824', .47, .07, .01, 0, .005, -.33, { ch: 0 }); gav.esf('latao', '#9a7a40', .014, 0, .052, .024, { seg: 6 });
  const gaveta = cg.fim(); gaveta.name = 'c3_gaveta'; poe(gaveta, -1.29, ALTM - .165, 0, -90); sala.add(gaveta); const pg = gaveta.userData.partes.gaveta;
  const botI = new pecas.Obra('bot', { ao: false }); botI.cil('liso', '#2a1710', .042, .034, 0, 0, 0, { seg: 12, r1: .036 }); botI.cil('latao', '#a8843f', .022, .004, 0, .034, 0, { seg: 10 }); botI.cx('liso', '#e9dfc0', .007, .002, .02, 0, .037, -.014, { ch: 0 }); const bot = botI.fim(); bot.name = 'item_botao_sintonia'; bot.position.set(.03, .014, -.09); pg.add(bot);
  const mg = macio(k => pecas.move(pg, k), g('gaveta') ? 1 : 0, 5); anda(dt => mg.quadro(dt)); a.on('c3.gaveta', (v, x, k, ini) => { mg.poe(v ? 1 : 0, ini); if (v && !ini) { a.toca('gaveta.abre', { pos: gaveta }); a.toca('enigma.resolvido', { vol: .7 }); ui.aviso(T.gavetaSim, 5000, 'bom'); } });
  a.noLugar(bot, 'botao_sintonia', 'gaveta'); motor.interage(bot, { item: 'botao_sintonia', texto: T.botao, dist: 2.6, quando: () => !!g('gaveta') }); motor.interage(gaveta, { dist: 2.5, texto: () => g('gaveta') ? null : T.gavetaNao, usa: () => { a.toca('gaveta.trancada', { pos: gaveta }); ui.aviso(T.gavetaNao, 3000); } });
  const bil = a.folha(docs['c3.bilhetefalso'], { larg: .16, semente: 9 }); bil.name = 'c3_bilhete'; poe(bil, 0, ALTM, .02, 4); sala.add(bil); a.papel(bil, 'c3.bilhetefalso', T.bilhete, { dist: 2.6 });
  for (const x of [-.32, .32]) { const v = new pecas.Obra('castical', { ao: false }); v.torno('latao', '#6d5a34', [[.05, 0], [.05, .01], [.012, .03], [.01, .12], [.022, .14]], 0, 0, 0, { seg: 8 }); v.cil('liso', '#b7ab8c', .011, .09, 0, .14, 0, { seg: 6 }); v.cx('fosco', '#15100d', .002, .012, .002, 0, .23, 0, { ch: 0 }); movel(v.fim(), x, ALTM, 0, 0, false); }

  // ── rádio
  const rad = M.radioGrande(); rad.name = 'c3_radio'; poe(rad, 1.95, aparador.userData.tam?.y || .86, -3.66); sala.add(rad); const sint = rad.userData.partes.sintonia;
  const bilE = a.folha(docs['c3.elias'], { larg: .15, emPe: true, semente: 12 }); bilE.name = 'c3_cartao_elias'; poe(bilE, 2.48, (aparador.userData.tam?.y || .86) + .1, -3.72, -8); bilE.rotation.x = -.16; sala.add(bilE); a.papel(bilE, 'c3.elias', T.cartao);
  let fLocal = g('freq', 540), focoRad = false; const poeRad = () => { const on = !!g('botao'); sint.visible = on; rad.userData.acende(on ? 1 : 0); lRad.intensity = on ? 1.6 : 0; rad.userData.mostra(fLocal = g('freq', 540)); }; poeRad();
  a.on('c3.freq', (v, x, k, ini) => { if (v !== fLocal) rad.userData.mostra(fLocal = v); if (!ini && perto()) { a.toca('radio.sintoniza', { pos: rad, vol: .35 }); if (v !== ESTACAO && !a.falando) ui.legenda(null, T.chiado, 1500); } }); a.on('c3.botao', (v, x, k, ini) => { poeRad(); if (v && !ini) a.toca('item.usa', { pos: rad }); });
  const perto = () => Math.hypot(motor.jogador.pos.x - 1.95, motor.jogador.pos.z + 3.66) < 4.5, vaiF = v => { v = Math.max(540, Math.min(1600, Math.round(v / 20) * 20)); if (v !== fLocal) { rad.userData.mostra(fLocal = v); a.toca('radio.sintoniza', { pos: rad, vol: .3 }); estado.acao('c3.freq', { valor: v }); } };
  const abreRad = () => { focoRad = true; motor.foco({ pos: rad.localToWorld(new THREE.Vector3(0, .26, .85)), alvo: rad.localToWorld(new THREE.Vector3(0, .2, .12)), fov: 42, titulo: T.radioFoco, aoSair: () => { focoRad = false; } }); };
  motor.interage(rad, { texto: () => g('botao') ? T.radio : temItem(estado, 'botao_sintonia') ? T.poeBotao : T.radioNao, usa: () => { if (g('botao')) return abreRad(); if (!temItem(estado, 'botao_sintonia')) return ui.aviso(T.radioNao, 3500); estado.acao('c3.botao.poe', {}); a.depois(700, () => g('botao') && !motor.focado && abreRad()); } });
  let f0 = 540; motor.arrastavel(sint, { plano: 'z', quando: () => !!g('botao'), aoPegar: () => { f0 = fLocal; }, aoMover: i => vaiF(f0 + i.giro / .3 * 20), aoSoltar: () => {} });
  motor.clicavel(rad.userData.face, ({ ponto }) => vaiF(rad.userData.daX(rad.worldToLocal(ponto.clone()).x)), { quando: () => !!g('botao') });
  // estática baixa e, na estação certa, os versos em laço pelo relógio da sala
  let chi = null, iV = -1; anda(() => {
    const on = !!g('botao'); if (on && !chi) chi = a.laco('radio.chiado', { pos: rad, vol: .16 }) || { volume() {} }; if (!on) return; const na = g('freq') === ESTACAO && !g('piano'); if (!na) { iV = -1; return; } // resolvido o piano, o rádio se cala
    const i = Math.floor(estado.agora() / VERSO) % 9; if (i === iV) return; iV = i; if (i > 7 || !perto() || a.falando || (motor.focado && !focoRad) || estado.get('filme.atual')) return; if (motor.jogador.travado && !focoRad) return;
    const t = vinheta[i]; a.toca('radio.sintoniza', { pos: rad, vol: .7 }); ui.legenda('RÁDIO', t, VERSO + 100);
  });

  // ── piano
  const pi = M.piano(); pi.name = 'c3_piano'; poe(pi, 5.12, 0, 0, -90); sala.add(pi); sala.caixa(pi); const tp = pi.userData.partes, porMidi = new Map(tp.teclas.map(t => [t.userData.midi, t])), toque = new Map();
  poe(aba, -.44, 1.23, -.14, 0); pi.add(aba); const banco = movel(pecas.cadeira({ tipo: 'banquinho', cor: '#33201d' }), 4.35, 0, .75, 20);
  const cp = a.folha(docs['c3.piano'], { larg: .13, emPe: true, semente: 14 }); cp.name = 'c3_cartao_piano'; cp.position.set(.3, 1.035, .035); cp.rotation.x = -.18; pi.add(cp); a.papel(cp, 'c3.piano', T.cartao);
  const aperta = m => { toque.set(m, .22); a.toca('nota.piano', { tom: m - 60, pos: pi, vol: 1 }); };
  anda(dt => { for (const [m, t] of toque) { const n = t - dt; if (n <= 0) toque.delete(m); else toque.set(m, n); const k = porMidi.get(m); if (k) pecas.move(k, n > 0 ? 1 : 0); } });
  motor.clicavel(pi, ({ ponto }) => { const p = pi.worldToLocal(ponto.clone()); if (p.z < .012 || p.z > .19 || p.y < .68 || p.y > .79 || Math.abs(p.x) > pi.userData.larg / 2) return; const t = M.teclaEm(pi, p.x, p.z); aperta(t.midi); estado.acao('c3.nota', { nota: t.nota, m: t.midi }); }, { quando: () => focoPi });
  let focoPi = false; a.ev('c3.som', d => { if (d?.de !== rede?.eu && Number.isFinite(d?.m)) aperta(d.m); }); a.ev('c3.quase', () => { if (motor.jogador.pos.distanceTo(pi.position) < 4) ui.aviso(T.quase, 3000); });
  motor.interage(pi, { texto: T.tocar, usa: () => { focoPi = true; const c = -.094; motor.foco({ pos: pi.localToWorld(new THREE.Vector3(c, 1.12, .6)), alvo: pi.localToWorld(new THREE.Vector3(c, .765, .05)), fov: 34, titulo: T.pianoFoco, enquanto: () => focoPi, aoSair: () => { focoPi = false; } }); } });
  const man = M.manivela(); man.name = 'item_manivela'; man.position.set(.12, 1.0, -.16); man.rotation.set(0, .5, 0); pi.add(man); a.noLugar(man, 'manivela', 'piano'); motor.interage(man, { item: 'manivela', texto: T.manivela, dist: 2.6, quando: () => !!g('piano') });
  const mt = macio(k => { pecas.move(tp.tampo, k); man.position.y = 1 + .19 * k; }, g('piano') ? 1 : 0, 3.5); anda(dt => mt.quadro(dt)); a.on('c3.piano', (v, x, k, ini) => { mt.poe(v ? 1 : 0, ini); if (v && !ini) { a.depois(500, () => { focoPi = false; }); a.toca('mecanismo', { pos: pi }); a.toca('enigma.resolvido', { vol: .7 }); ui.aviso(T.pianoSim, 5000, 'bom'); } });

  // ── paredes: bordados e foto
  [[0, -4, 0], [5.5, -2.6, -90], [-3, 4, 180], [-5.5, 2, 90]].forEach(([x, z, rot], i) => { const id = 'c3.bordado' + (i + 1), q = pecas.quadro(M.bordadoCanvas(docs[id].texto, ['#7a2450', '#5a2c5e', '#8a2f3a', '#6a3a20'][i], i), { larg: .72, moldura: 'madeira', semente: i }); q.name = 'c3_bordado' + (i + 1); q.scale.z = 3; pendura(q, x, 1.6, z, rot); sala.add(q); a.papel(q, id, T.bordado); });
  const fotoC = M.fotoInauguracao(), ft = pecas.quadro(fotoC, { larg: .6, moldura: 'madeira', semente: 8 }); ft.name = 'c3_foto'; ft.scale.z = 3; pendura(ft, 3.8, 1.6, -4, 0); sala.add(ft); a.papel(ft, 'c3.inauguracao', T.foto, { pagina: () => ({ imagem: fotoC }) });
  const dia = pecas.diario ? pecas.diario({ cor: '#6a3550' }) : pecas.livro({ cor: '#6a3550' }); dia.name = 'c3_diario'; poe(dia, -4.1, .48, 2.86, 120); sala.add(dia); a.papel(dia, 'c3.helena', T.diario);
  const ful = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(M.fuligemCanvas()), transparent: true, depthWrite: false, roughness: 1 })); ful.material.map.colorSpace = THREE.SRGBColorSpace; ful.name = 'c3_fuligem'; ful.rotation.set(Math.PI / 2, 0, Math.PI / 2); ful.position.set(-4.82, 2.792, 0); sala.add(ful); motor.interage(ful, { texto: T.teto, dist: 2.4, usa: () => ui.aviso(T.tetoTexto, 5000) });
  a.avisa(tela, 'Olhar o alto-falante', T.falante, { dist: 2.8 });

  // ── janela
  const cor = pecas.cortina({ larg: 2.7, alt: 2.15, cor: '#4e1f38' }); cor.name = 'c3_cortina'; poe(cor, 0, .42, 3.99, 180); sala.add(cor); const enc = M.encaixe(); enc.name = 'c3_encaixe'; poe(enc, 1.62, 1.25, 4, 180); sala.add(enc);
  const caix = new pecas.Obra('caixilho', { ao: false }); for (const x of [-1.08, 0, 1.08]) caix.cx('madeira', '#3d2a24', .06, 2, .06, x, .5, 0, { ch: 0 }); for (const y of [.5, 1.45, 2.44]) caix.cx('madeira', '#3d2a24', 2.2, .06, .06, 0, y, 0, { ch: 0 }); caix.cx('madeira', '#3d2a24', 2.4, .04, .24, 0, .47, -.03, { ch: 0 }); movel(caix.fim(), 0, 0, 4.07, 0, false);
  const tN = new THREE.CanvasTexture(M.noitePintada()); tN.colorSpace = THREE.SRGBColorSpace; const painel = new THREE.Group(); painel.name = 'c3_painel'; const pn = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.9), new THREE.MeshStandardMaterial({ map: tN, roughness: .95 })); pn.position.y = 1.45; pn.rotation.y = Math.PI; painel.add(pn); poe(painel, 0, .02, 4.5); sala.add(painel); sala.parede(-1.2, 4, 1.2, 4.2, 0, 3);
  const muro = M.atrasDaJanela(); muro.name = 'c3_muro'; poe(muro, 0, 0, 5.05); sala.add(muro);
  const mk = M.manivela(); mk.name = 'c3_manivela_posta'; mk.position.set(0, 0, .055); enc.add(mk); let pronta = !!g('janela'); const mc = macio(k => { for (const n of ['panoE', 'panoD']) pecas.move(cor.userData.partes[n], k); mk.rotation.z = -k * 12; }, pronta ? 1 : 0, 2.2); mk.visible = pronta; anda(dt => mc.quadro(dt));
  a.on('c3.janela', (v, x, k, ini) => { mk.visible = !!v; mc.poe(v ? 1 : 0, ini); if (v && !ini) a.toca('manivela', { pos: enc }); });
  const cort = { dist: 2.4, texto: () => g('janela') ? null : !temItem(estado, 'manivela') ? T.cortinaNao : !g('ligou') ? T.cortinaTel : T.cortina, usa: () => { if (!temItem(estado, 'manivela')) return ui.aviso(T.cortinaNao, 4000); if (!g('ligou')) return ui.aviso(T.cortinaTel, 3500); estado.acao('c3.cortina.abre', {}); } }; motor.interage(cor, cort); motor.interage(enc, cort);

  pecas.junta(fixo); sala.add(fixo); fixo.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); semSombraMiuda(sala.grupo); marcaEnigmas(sala.grupo, 'c3');
  a.ev('c3.voz', () => a.falas(voz.map(t => [FALANTE, t]), { pos: tela }));
  a.depois(1200, () => estado.acao('c3.entra', {}));
  return { quadro(dt) { for (const f of quadros) f(dt); }, desmonta() { a.desmonta(); tLeg?.(); }, autoteste: AUTO };
}
const AUTO = [['c3.lustre', { ligado: false }], ['c3.bloco.le', {}], ['c3.disca', { numero: '4417' }], ['c3.lustre', { ligado: true }], ['c3.argolas.pega', {}], ...IDX.map(i => ['c3.lugar', { i, nome: CERTO[i] }]), ['item.pegar', { id: 'botao_sintonia' }], ['c3.botao.poe', {}], ['c3.freq', { valor: ESTACAO }], ...VINHETA.map(nota => ['c3.nota', { nota }]), ['item.pegar', { id: 'manivela' }], ['c3.cortina.abre', {}]];
const D = (id, quando) => ({ id, titulo: dicas[id][0], quando, niveis: dicas[id][1] });

export default {
  id: 'c3', autoteste: AUTO, nome: 'A sala', entrada: { x: -4.6, y: 0, z: 0, rotY: -Math.PI / 2 }, regras, monta, itens, objetivo, documentos, ambiente: 'casa', musica: 'investigacao',
  dicas: [D('bloco', e => !e.get('c3.ligou')), D('jantar', e => !e.get('c3.gaveta')), D('vinheta', e => !!e.get('c3.gaveta') && !e.get('c3.piano'))],
};
