/* cap3_comum.js: o que os capítulos 3 e 4 dividem. Sem história aqui.
   REGRAS (rodam sem 3D)
     regrasBase(estado, {cap, documentos, chaveFinal, filme, proximo})   registra `<cap>.lido` e `<cap>.fim`
     temItem(E, id)   alguém do grupo está com o item?      gastaItem(E, id)
   MONTAGEM
     const a = ajudante(ctx, {cap, documentos, chaveFinal, filme})  ->
       a.le(id, {imagem?})      abre o documento e marca como lido para o grupo
       a.on(chave|'*', fn)      estado.on que sai sozinho        a.ev(nome, fn)  idem para evento
       a.falas([[quem, texto, ms?]|fn], {pos, vol}) -> {para(), fim:Promise}     só legenda, uma fila por vez
       a.laco(nome, op)         som contínuo que para na saída     a.toca(nome, op)
       a.folha(doc, op)         papel 3D de frente e verso (pintado com o texto do documento)
       a.avisa(obj, texto, fala?)  objeto que só responde
       a.desmonta()
*/
import * as THREE from 'three';
import * as pecas from '../pecas/index.js';

export const temItem = (E, id) => { const i = E.get('item.' + id); return !!i && !i.usado && (!!i.dono || i.onde === 'grupo'); };
export const gastaItem = (E, id) => E.set('item.' + id, { dono: null, onde: null, ...E.get('item.' + id, {}), usado: true });
export const poeItem = (E, id, onde) => { if (!E.get('item.' + id)) E.set('item.' + id, { dono: null, onde, usado: false }); };
const curto = id => String(id ?? '').split('.').pop();

export function regrasBase(estado, { cap, documentos, chaveFinal, filme, proximo }) {
  const nomes = new Set(documentos.map(d => curto(d.id)));
  estado.regra(cap + '.lido', (d, de, E) => { const n = curto(d?.id); if (nomes.has(n) && !E.get(`${cap}.lido.${n}`)) E.set(`${cap}.lido.${n}`, true); });
  // Só vale sem filme na tela: quem manda na troca é o fim da cena; isto cobre cena inexistente ou já vista.
  estado.regra(cap + '.fim', (d, de, E) => { if (!E.get(chaveFinal) || E.get('jogo.capitulo') !== cap || E.get('filme.atual')?.id === filme) return; E.set('jogo.capitulo', proximo); });
}

/** Cadeado errado: conta, avisa e, a cada 3 erros, pede 10 s de espera. */
export function erroDeCadeado(E, cap, alvo) {
  const k = `${cap}.${alvo}`, n = (E.get(k + '.erros') || 0) + 1; E.set(k + '.erros', n);
  if (n % 3 === 0) E.set(k + '.pausa', E.agora() + 10000);
  E.evento(cap + '.erro', { alvo, pausa: n % 3 === 0 });
}
export const emPausa = (E, cap, alvo) => E.agora() < (E.get(`${cap}.${alvo}.pausa`) || 0);

// folha com frente e verso numa malha só: o verso usa um canto em branco da imagem
function folhaGeo(w, h, onda, s) {
  const f = pecas.folhaGeo(w, h, onda, pecas.aleat(s)), n = f.attributes.position.count, P = [], N = [], U = [], I = [];
  const p = f.attributes.position.array, m = f.attributes.normal.array, u = f.attributes.uv.array;
  for (const lado of [1, -1]) for (let i = 0; i < n; i++) { P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2] - (lado < 0 ? .0006 : 0)); N.push(m[i * 3] * lado, m[i * 3 + 1] * lado, m[i * 3 + 2] * lado); lado > 0 ? U.push(u[i * 2], u[i * 2 + 1]) : U.push(.03 + u[i * 2] * .02, .03 + u[i * 2 + 1] * .02); }
  const id = f.index.array; for (let i = 0; i < id.length; i++) I.push(id[i]); for (let i = 0; i < id.length; i += 3) I.push(id[i] + n, id[i + 2] + n, id[i + 1] + n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); f.dispose(); return g;
}
const TAM = { datilografado: [.21, .297], formulario: [.21, .297], manuscrito: [.15, .21], carta: [.15, .21], bilhete: [.12, .1], etiqueta: [.09, .055], jornal: [.2, .27] };
/** Papel com o texto de verdade. op: {larg, emPe, semente, canvas, onda, px}. Deitado por padrão, lendo de quem olha de +Z. */
export function folha(doc, { larg, emPe = false, semente = 1, canvas, onda = .004, px = 560, texto, titulo } = {}) {
  const of = doc.estilo === 'formulario';
  let c = canvas || pecas.papelCanvas({ estilo: of ? 'oficial' : doc.estilo, titulo: titulo ?? (of || /etiqueta|bilhete/.test(doc.estilo) ? '' : doc.titulo), texto: texto ?? doc.texto, semente, cabecalho: of ? doc.titulo : undefined });
  if (c.width > px) { const q = document.createElement('canvas'); q.width = px; q.height = Math.round(c.height * px / c.width); q.getContext('2d').drawImage(c, 0, 0, q.width, q.height); c = q; }
  const w = larg || (TAM[doc.estilo] || TAM.carta)[0], h = w * c.height / c.width;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(folhaGeo(w, h, onda, semente), new THREE.MeshStandardMaterial({ map: t, roughness: .92, alphaTest: .4 })); m.material.userData.proprio = true;
  m.receiveShadow = true; const g = new THREE.Group(); g.add(m); if (!emPe) { m.rotation.x = -Math.PI / 2; m.position.y = .0015; } g.userData.malha = m; g.userData.tamanho = [w, h]; return g;
}

const paginas = d => (Array.isArray(d.texto) ? d.texto : String(d.texto).split('\n---\n'));
export const duracaoFala = t => Math.max(1900, 900 + t.length * 58);

export function ajudante(ctx, { cap, documentos, chaveFinal, filme: idFilme }) {
  const { motor, estado, audio, ui, caderno, filme } = ctx, fora = [], sons = [], porId = new Map(documentos.map(d => [d.id, d]));
  let vivo = true, fila = null, indo = false;
  const anexa = d => { try { caderno?.anexaDocumento?.({ id: d.id, titulo: d.titulo, texto: paginas(d) }); } catch (e) { console.warn(e); } };
  const a = {
    vivo: () => vivo, sons, get falando() { return !!fila; },
    on(k, fn) { const f = estado.on(k, (...x) => { if (vivo) fn(...x); }); fora.push(f); return f; },
    ev(n, fn) { const f = estado.aoEvento(n, (...x) => { if (vivo) fn(...x); }); fora.push(f); return f; },
    depois(ms, fn) { const t = setTimeout(() => { if (vivo) fn(); }, ms); fora.push(() => clearTimeout(t)); return t; },
    toca(n, op) { try { return audio?.toca?.(n, op) || null; } catch { return null; } },
    laco(n, op) { const s = a.toca(n, { laco: true, ...op }); if (s) sons.push(s); return s; },
    solta(s, seg = .3) { if (!s) return; s.para?.(seg); const i = sons.indexOf(s); if (i >= 0) sons.splice(i, 1); },
    doc: id => porId.get(id),
    le(id, { imagem, legenda } = {}) {
      const d = porId.get(id); if (!d) return Promise.resolve(); estado.acao(cap + '.lido', { id });
      const pg = paginas(d).map((t, i) => (imagem && !i ? { imagem, legenda, texto: t } : t));
      return ui.le({ titulo: d.titulo, paginas: pg, estilo: d.estilo, id: d.id });
    },
    papel(obj, id, texto, op = {}) { obj.userData.importante = true; return motor.interage(obj, { texto, dist: op.dist, quando: op.quando, usa: () => a.le(id, op.pagina?.() || {}) }); },
    /** o objeto só aparece enquanto o item está no lugar dele */
    noLugar(obj, id, onde) { obj.userData.importante = obj.userData.enigma = true; const v = () => { const i = estado.get('item.' + id); obj.visible = !!i && i.onde === onde && !i.dono && !i.usado; }; v(); a.on('item.' + id, v); return obj; },
    avisa(obj, texto, fala, op = {}) { return motor.interage(obj, { texto, ...op, usa: () => { ui.aviso(typeof fala === 'function' ? fala() : fala || (typeof texto === 'function' ? texto() : texto), 4500); if (op.som) a.toca(op.som, { pos: obj }); } }); },
    /** fila de falas: cada item [quem, texto, ms?] ou função (pode devolver Promise). Começar outra corta a anterior. */
    falas(lista, { pos, vol = 1 } = {}) {
      a.calaFalas(); const eu = fila = { ok: true, tira: null }; const viva = () => vivo && eu.ok;
      eu.fim = (async () => {
        for (const l of lista) {
          if (!viva()) return false; if (typeof l === 'function') { await l(viva); continue; }
          const [quem, texto, ms = duracaoFala(texto)] = l; eu.tira = ui.legenda(quem, texto, ms + 200);
          if (/\[tec\]/.test(texto)) a.toca('tec', { pos, vol: .8 });
          await new Promise(r => setTimeout(r, ms));
        } const ok = viva(); if (fila === eu) fila = null; return ok;
      })(); return { para: () => { if (fila === eu) a.calaFalas(); }, fim: eu.fim };
    },
    calaFalas() { if (!fila) return; fila.ok = false; try { fila.tira?.(); } catch { /* sem som */ } fila = null; },
    folha, anexaTudo() { for (const d of documentos) anexa(d); },
    async termina() { // capítulo resolvido: papéis para todos, cena e troca de capítulo
      if (indo) return; indo = true; a.anexaTudo(); ui.aviso('Vocês recolhem os papéis.', 4000);
      await new Promise(r => setTimeout(r, 1500)); if (!vivo) return; a.calaFalas(); if (motor.focado) motor.saiFoco?.();
      try { await filme?.toca?.(idFilme); } catch (e) { console.warn(e); }
      for (let i = 0; vivo && i < 60; i++) { estado.acao(cap + '.fim', {}); await new Promise(r => setTimeout(r, 1500)); }
    },
    desmonta() { vivo = false; a.calaFalas(); for (const f of fora) f?.(); for (const s of sons.splice(0)) s.para?.(.2); },
  };
  // documentos: os meus já lidos, os que forem lidos daqui em diante e os dos capítulos anteriores
  const lidoOk = k => { const d = porId.get(`${cap}.${k.slice(cap.length + 6)}`); if (d && estado.get(k)) anexa(d); };
  for (const d of documentos) lidoOk(`${cap}.lido.${curto(d.id)}`);
  a.on('*', (v, x, k) => { if (k?.startsWith?.(cap + '.lido.')) lidoOk(k); });
  import('./index.js').then(({ capitulos }) => { for (const c of capitulos) { if (c.id === cap) break; if (vivo) (c.documentos || []).forEach(anexa); } }).catch(() => {});
  a.on(chaveFinal, v => { if (v) a.termina(); }); if (estado.get(chaveFinal)) a.depois(300, () => a.termina());
  return a;
}

/** Valor que persegue o alvo. poe(alvo, seco?) ; seco = sem animação. */
export function macio(fn, v0, k = 6) { let v = v0, alvo = v0; fn(v); return { poe(x, seco) { alvo = x; if (seco) { v = x; fn(v); } }, quadro(dt) { if (v === alvo) return; v += (alvo - v) * (1 - Math.exp(-k * dt)); if (Math.abs(v - alvo) < 1e-3) v = alvo; fn(v); }, get v() { return v; } }; }

/** Alto-falante de parede (costas em z=0). */
export function altoFalante() {
  const o = new pecas.Obra('altoFalante', { ao: false }); o.cx('madeira', '#4b3424', .34, .26, .14, 0, 0, .07); o.cil('fosco', '#0d0c0b', .1, .012, 0, .13, .143, { eixo: 'z', seg: 12 }); o.cil('fosco', '#26221d', .085, .01, 0, .13, .147, { eixo: 'z', seg: 12, r1: .04 }); o.anel('metal', '#8d8a80', .1, .006, 0, .13, .148, { seg: 14 });
  for (let i = -4; i <= 4; i++) o.cx('metal', '#77756d', .003, .19, .003, i * .021, .035, .153, { ch: 0 }); o.tubo('fosco', '#191715', [[.12, .25, .01], [.14, .4, .012], [.13, .62, .01]], .005); return o.fim();
}
export const grau = g => g * Math.PI / 180;
/** Põe a peça no lugar (rot em graus) e devolve. */
export const poe = (o, x, y, z, rot = 0) => { o.position.set(x, y, z); o.rotation.y = grau(rot); return o; };

/** Pendura na parede com o CENTRO em y. */
export function pendura(o, x, y, z, rot) { const b = new THREE.Box3().setFromObject(o); return poe(o, x, y - (b.min.y + b.max.y) / 2, z, rot); }
/** Momento de terror. Regra: medoRegra(E, 'c3', nome, ok). Montagem: medo(a, ctx, {cap, nome, pronto():bool, pede?():bool, cena(k 0..1), fim(), som(vol)}, ms) -> quadro(dt) */
export const medoRegra = (E, cap, nome, ok) => { const k = `${cap}.medo.${nome}`; if (E.get(k) || !ok) return; const ult = E.get(`${cap}.medo.ultimo`) || 0; if (ult && E.agora() - ult < 60000) return; E.set(k, E.agora()); E.set(`${cap}.medo.ultimo`, E.agora()); };
export function medo(a, { motor, estado }, { cap, nome, pronto, ms = 4000, comeca, passo, fim }) {
  const k = `${cap}.medo.${nome}`; let t = null, espera = .5;
  const livre = () => !motor.focado && !motor.inspecionando && !motor.jogador.travado && !estado.get('filme.atual');
  a.on(k, (v, antes, _, inicial) => { if (!v || (antes && !inicial)) return; if (inicial || estado.agora() - v > 10000) return fim?.(true); const l = livre(); t = 0; comeca?.(l); });
  if (estado.get(k)) fim?.(true);
  return dt => { if (t !== null) { t += dt * 1000; passo?.(Math.min(1, t / ms), dt); if (t >= ms) { t = null; fim?.(false); } return; } if (estado.get(k)) return; espera -= dt; if (espera > 0) return; espera = .5; if (pronto(livre)) estado.acao(`${cap}.medo`, { nome }); };
}

/** Peça que não vai se mexer: as partes móveis entram na fusão. */
export const parada = o => { o.traverse(q => { q.userData.movel = false; }); return o; };

/** Fora do alcance da única luz com sombra, a peça não precisa entrar na conta dela. */
export function semSombraLonge(raiz, luz) { raiz.updateMatrixWorld(true); const l = luz.getWorldPosition(new THREE.Vector3()), c = new THREE.Vector3(); raiz.traverse(o => { if (!o.isMesh || !o.castShadow) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere; if (o.localToWorld(c.copy(b.center)).distanceTo(l) - b.radius * o.matrixWorld.getMaxScaleOnAxis() > luz.distance) o.castShadow = false; }); }
/** Coisa pequena não precisa de sombra própria (metade do custo da sala). */
export function semSombraMiuda(raiz, r = .22) { raiz.traverse(o => { if (!o.isMesh || !o.castShadow) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < r) o.castShadow = false; }); }

/** Tudo do capítulo que é enigma ou história fica fora do módulo que abre móveis (escape/doc/itens.md). */
export function marcaEnigmas(raiz, cap) { for (const o of raiz.children) if (o.userData.livre !== true && (o.name.startsWith(cap + '_') || /^(porta|mural|item_)/.test(o.name))) o.userData.enigma = true; }

/** Área invisível que recebe mira e clique. É InstancedMesh porque o motor não desenha destaque sobre esse tipo (senão tampa o que está atrás). */
export function alvo(w, h, d = .004) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 1); m.setMatrixAt(0, new THREE.Matrix4()); m.renderOrder = -1; m.frustumCulled = false; return m; }
