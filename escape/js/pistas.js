/*
 pistas.js: jornais, bilhetes, quadros e recados escondidos. Os textos vêm de pistas_dados.js; aqui só há mecânica.

 API  (import { regrasPistas, montaPistas } from './pistas.js')
   regrasPistas(estado)              registra as regras. Chame junto das regras dos capítulos, em TODOS os jogadores.
   montaPistas(ctx, idCapitulo) -> {libera()}   chame depois de motor.carregar(cap). libera() ANTES de carregar o próximo.
   definePistas({c1:[...]})          troca os dados (testes)

 DADOS   export const pistas = { c1: [ {...}, ... ], c2: [...] }      Cada pista:
   id       único no jogo, só letras, números, ponto, _ e -            nome     curto, na legenda: "Examinar: <nome>"
   titulo   no leitor e no caderno (padrão: nome)                      texto    string, ou lista de páginas
   estilo   carta | manuscrito | datilografado | jornal | bilhete | formulario | receita | etiqueta
   comentario  frase curta do personagem, em legenda, depois da primeira leitura
   verbo    legenda antes de mexer (cada tipo já tem a sua)
   pos      [x, y, z] ou [x, z] (sem y: no chão). Na parede, y é o CENTRO. rot em graus, frente para +Z, como nas peças.
   apoio    chao | movel | parede | livre. Encaixa sozinho na superfície mais próxima; `livre` usa pos exata.
   tipo     papel     folha à vista, deitada, ou na parede com apoio:'parede'
            quadro    quadro pintado, só para olhar de perto          {imagem, larg, moldura}
            verso     vira para ler atrás                             {imagem, objeto:'quadro'|'portaRetrato'|'foto', larg}
            afasta    quadro que se afasta da parede                  {imagem, larg, atras:'papel'|'parede'}
            empurra   móvel pequeno                                   {peca:['criadoMudo',{...}], desloca:[x,z] no eixo do móvel, atras:'chao'|'parede'}
            levanta   {cobre:'tapete'|'almofada'|'colchao'|'peca', larg, prof, cor, peca, desloca}
                      ou {alvo:'nome do objeto', parte:'colchao'} para erguer uma parte móvel que o cenário já tem
            livro     livro saliente com folha dentro                 {cor, alvo:'nome da estante', prateleira:0.., lado:-1..1} ou pos na frente dos livros
            lanterna  escrito que só aparece com luz na parede        {larg, cor}
            marca     escrito ou risco já visível na parede           {larg, cor}
            bolinha   papel amassado
            rasgado   bilhete em pedaços                              {pedacos:[{pos, rot, apoio}, ...] (2 a 5)}; pos = onde fica montado
   imagem   ['retrato', {...}] ou ['pintura', {...}] (opções em pecas.md), ou função (pecas) => canvas
   legenda  o que a imagem mostra, em uma frase (vai para o caderno)

 Estado: `pista.<id>` = {m: mexido, l: lida, p: [pedaços pegos]}. Nada volta atrás, então dois ao mesmo tempo não brigam.
*/
let DADOS = {};
try { const m = await import('./pistas_dados.js'); DADOS = m.pistas || m.default || {}; } catch (e) { console.warn('[pistas] sem dados', e?.message); }

const TIPOS = ['papel', 'quadro', 'verso', 'afasta', 'empurra', 'levanta', 'livro', 'lanterna', 'marca', 'bolinha', 'rasgado'];
const PAPEL = { formulario: 'oficial', manuscrito: 'carta', tela: 'datilografado' }, LEITOR = { oficial: 'formulario', receita: 'manuscrito' };
const VERBO = { verso: 'Virar', afasta: 'Afastar o quadro', empurra: 'Empurrar', levanta: 'Levantar', livro: 'Puxar o livro', lanterna: 'Iluminar a parede', bolinha: 'Desamassar o papel', rasgado: 'Pegar o pedaço de papel' };
const TEMPO = { verso: 750, afasta: 800, empurra: 1100, levanta: 750, livro: 550, lanterna: 700, bolinha: 650, rasgado: 400 };
const SOM = { verso: 'madeira.range', afasta: 'madeira.range', empurra: 'movel.arrasta', levanta: 'passo.tapete', livro: 'livro.abre', bolinha: 'papel', rasgado: 'papel' };
const LAPIS = '✎ ', HP = Math.PI / 2, rad = g => (g || 0) * Math.PI / 180, chave = id => 'pista.' + id;
const paginas = p => (Array.isArray(p.texto) ? p.texto : [p.texto ?? '']).map(String).filter(t => t.trim());
const nPed = p => Math.min(5, Array.isArray(p.pedacos) ? p.pedacos.length : 0);

let indice = new Map();
export function definePistas(d) {
  DADOS = d || {}; indice = new Map();
  for (const [cap, lista] of Object.entries(DADOS)) for (const p of Array.isArray(lista) ? lista : []) {
    const ruim = !/^[\w.-]{1,60}$/.test(p?.id || '') ? 'id inválido' : indice.has(p.id) ? 'id repetido' : !TIPOS.includes(p.tipo) ? 'tipo desconhecido' : p.tipo === 'rasgado' && nPed(p) < 2 ? 'rasgado precisa de 2 a 5 pedaços' : '';
    if (ruim) { console.warn('[pistas]', cap, p?.id, ruim); continue; }
    indice.set(p.id, { ...p, cap, nome: p.nome || p.titulo || 'papel', titulo: p.titulo || p.nome || 'Papel' });
  }
}
definePistas(DADOS);

// ─── regras (anfitrião) ──────────────────────────────────────────────────────────────────
const comRegras = new WeakSet();
export function regrasPistas(estado) {
  if (comRegras.has(estado)) return; comRegras.add(estado);
  const de = (d, E) => { const p = indice.get(typeof d?.id === 'string' ? d.id : ''); return p && [p, E.get(chave(p.id), {})]; };
  estado.regra('pista.mexe', (d, _, E) => { const r = de(d, E); if (!r || r[1].m || r[0].tipo === 'rasgado') return; E.set(chave(r[0].id), { ...r[1], m: true }); });
  estado.regra('pista.pedaco', (d, _, E) => {
    const r = de(d, E); if (!r || r[0].tipo !== 'rasgado') return; const [p, v] = r, tem = v.p || [], n = nPed(p);
    if (!Number.isInteger(d.i) || d.i < 0 || d.i >= n || tem.includes(d.i)) return;
    const q = [...tem, d.i]; E.set(chave(p.id), { ...v, p: q, ...(q.length === n ? { m: true } : {}) });
  });
  estado.regra('pista.acha', (d, quem, E) => {
    const r = de(d, E); if (!r || r[1].l || (r[0].tipo === 'rasgado' && !r[1].m)) return;
    E.set(chave(r[0].id), { ...r[1], m: true, l: true }); E.evento('pista.achou', { id: r[0].id, de: quem });
  });
}

// ─── montagem ────────────────────────────────────────────────────────────────────────────
export function montaPistas(ctx, idCapitulo) {
  const { motor, estado, rede, ui, audio, caderno, pecas } = ctx, THREE = ctx.THREE || motor.THREE, sala = ctx.sala || motor.sala;
  regrasPistas(estado);
  const fora = [], feitas = new Map(), timers = new Set(); let vivo = true;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), raiz = new THREE.Group(); raiz.name = 'pistas';
  const st = p => estado.get(chave(p.id), {}) || {}, som = (n, o, vol = .8) => { try { audio?.toca?.(n, { pos: o.getWorldPosition(V()), vol }); } catch { /* sem som */ } };
  const depois = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); if (vivo) fn(); }, ms); timers.add(t); };
  const anexa = p => { try { caderno?.anexaDocumento?.({ id: 'pista.' + p.id, titulo: p.titulo, texto: [p.legenda, ...paginas(p)].filter(Boolean) }); } catch (e) { console.warn('[pistas]', e); } };

  // ── leitura
  const livre = () => vivo && !ui.aberta && !motor.jogador.travado && !motor.focado && !motor.inspecionando && !ctx.filme?.tocando;
  function leitor(p) {
    const novo = !st(p).l, pg = paginas(p); if (novo) estado.acao('pista.acha', { id: p.id });
    const fim = () => { if (vivo && novo && p.comentario) ui.legenda(null, p.comentario); };
    if (!pg.length) return fim();
    Promise.resolve(ui.le({ titulo: p.titulo, paginas: pg, estilo: LEITOR[p.estilo] || p.estilo || 'bilhete', id: 'pista.' + p.id })).then(fim, fim);
  }
  function folhaDupla(frente, verso) { // figura grande, com o verso de verdade atrás
    const H = 1, L = frente.width / frente.height, t = c => { const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; };
    const lado = new THREE.MeshStandardMaterial({ color: 0xb9aa88, roughness: .9 }), a = new THREE.MeshStandardMaterial({ map: t(frente), roughness: .85 }), b = verso ? new THREE.MeshStandardMaterial({ map: t(verso), roughness: .95 }) : lado;
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, H, .012), [lado, lado, lado, lado, a, b]);
    m.userData.solta = () => { m.geometry.dispose(); for (const x of [lado, a, b]) { x.map?.dispose(); x.dispose(); } }; return m;
  }
  function abre(p, f) {
    if (!livre()) return;
    if (!f.frente) return leitor(p);
    const atras = p.tipo === 'verso', m = folhaDupla(f.frente, f.verso);
    motor.inspeciona({ titulo: p.titulo, texto: atras ? 'Feche para ler o que está escrito.' : p.legenda || '', objeto: m, rotY: atras ? Math.PI + .25 : .25, aoFechar: () => { m.userData.solta(); depois(60, () => leitor(p)); } });
  }

  // ── superfícies: acha onde a pista encosta, para ninguém ficar flutuando
  const raio = new THREE.Raycaster();
  const visivel = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === raiz) return false; } return true; };
  // tenta de novo um dedo ao lado: raio na emenda entre duas tábuas passa direto
  const bate = (o, d, longe, serve) => { for (const k of [0, .013, -.021]) { const h = bate1(k ? o.clone().add(V(d.z ? k : k * .9, d.y ? 0 : k, d.x || d.y ? k : 0)) : o, d, longe, serve); if (h) { if (k) { const t = h.distance; h.point.copy(o).addScaledVector(d, t); } return h; } } return null; };
  function bate1(o, d, longe, serve) {
    raio.set(o, d); raio.near = 0; raio.far = longe;
    for (const h of raio.intersectObject(sala.grupo, true)) {
      const m = [].concat(h.object.material)[0]; if (!h.object.isMesh || !visivel(h.object) || m?.transparent) continue;
      const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : V(0, 1, 0); if (!serve || serve(n)) return h;
    } return null;
  }
  function encosta(o, p, padrao) {
    const q = p.pos || [0, 0, 0], tem = q.length > 2, [x, y, z] = tem ? q : [q[0], 0, q[1]], ap = p.apoio || padrao || (tem && y > .15 ? 'movel' : 'chao'), r = rad(p.rot);
    o.position.set(x, y, z); o.rotation.y = r; let h = null;
    if (ap === 'parede') { const n = V(Math.sin(r), 0, Math.cos(r)); h = bate(V(x, y, z).addScaledVector(n, .35), n.clone().negate(), 1.1, m => m.dot(n) > .7); if (h) o.position.copy(h.point).addScaledVector(n, .004); }
    else if (ap !== 'livre') { h = bate(V(x, y + (ap === 'movel' ? .3 : .12), z), V(0, -1, 0), ap === 'movel' ? 1 : .6, m => m.y > .6); if (h) o.position.y = h.point.y + .003; }
    if (!h && ap !== 'livre') console.warn('[pistas]', p.id, 'sem apoio em', ap, q);
    return o;
  }

  // ── materiais e folhas
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const mapa = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const material = op => { const m = new THREE.MeshStandardMaterial({ roughness: .95, ...op }); m.userData.proprio = true; return m; }; // proprio: libera() descarta
  const plano = (c, w, h, op) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), material({ map: mapa(c), ...op }));
  const semente = p => { let h = 7; for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
  const estilo3d = p => PAPEL[p.estilo] || p.estilo || 'bilhete';
  const textoCurto = p => paginas(p).join('\n\n').slice(0, 900);
  const folha = (p, parede = false) => pecas.papel({ estilo: estilo3d(p), titulo: /bilhete|etiqueta/.test(p.estilo || 'bilhete') ? '' : p.titulo, texto: textoCurto(p), semente: semente(p), parede });
  const folhaParede = p => { const g = new THREE.Group(), f = folha(p, true), b = new THREE.Box3().setFromObject(f); f.position.y -= (b.min.y + b.max.y) / 2; g.add(f); return g; };
  function figura(p) {
    const i = p.imagem; if (typeof i === 'function') return i(pecas);
    const [fn, op] = Array.isArray(i) ? i : ['pintura', {}]; return (fn === 'retrato' ? pecas.retrato : pecas.pintura)({ semente: semente(p), ...op });
  }
  function escreve(x, texto, w, h, { cor = '#2b2a33', fonte = '"Segoe Script","Bradley Hand",cursive', max = 64 } = {}) { // o maior tamanho que couber
    x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; let L = [], t = max;
    for (; t > 11; t -= 2) {
      x.font = `${t}px ${fonte}`; L = [];
      for (const par of texto.split('\n')) { let l = ''; for (const s of par.split(' ')) { const q = l ? l + ' ' + s : s; if (l && x.measureText(q).width > w * .84) { L.push(l); l = s; } else l = q; } L.push(l); }
      if (L.length * t * 1.35 < h * .86) break;
    }
    L.forEach((l, i) => x.fillText(l, w / 2, h / 2 + (i - (L.length - 1) / 2) * t * 1.35, w * .92));
  }
  function costas(p, frente) {
    const w = 640, h = Math.round(w * frente.height / frente.width), [c, x] = tela(w, h); x.fillStyle = p.objeto === 'foto' ? '#d8cdb0' : '#9b7a4e'; x.fillRect(0, 0, w, h);
    let s = semente(p) + 1; const a = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(50,32,14,${a() * .1})`; x.fillRect(a() * w, a() * h, 4 + a() * 60, 2 + a() * 5); }
    escreve(x, textoCurto(p), w, h, { cor: '#221a18' }); return c;
  }
  function escrito(p) { // tinta ou risco direto na parede
    const w = p.larg || .9, linhas = textoCurto(p).length, W = 768, H = linhas > 90 ? 512 : 320, [c, x] = tela(W, H); escreve(x, textoCurto(p), W, H, { cor: p.cor || '#2a1d18', fonte: '"Segoe Print","Bradley Hand",cursive', max: 110 });
    const m = plano(c, w, w * H / W, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.position.z = .002; m.renderOrder = 2; return m;
  }

  // ── cada tipo devolve {raiz, antes, depois, pose(k), frente?, verso?}: antes = o que se mexe, depois = o que se lê
  const naParede = p => { const g = new THREE.Group(); raiz.add(g); return encosta(g, { ...p, pos: p.pos.length > 2 ? p.pos : [p.pos[0], 1.5, p.pos[1]] }, 'parede'); };
  function quadroPendurado(p, pai) { // o centro do quadro fica na origem do grupo
    const frente = figura(p), q = pecas.quadro(frente, { larg: p.larg || .5, moldura: p.moldura || 'madeira', semente: semente(p) }), g = new THREE.Group(), b = new THREE.Box3().setFromObject(q);
    q.position.y = -(b.min.y + b.max.y) / 2; g.add(q); pai.add(g); return { g, frente, w: b.max.x - b.min.x, h: b.max.y - b.min.y, e: b.max.z - b.min.z };
  }
  const FAZ = {
    papel(p) { const g = new THREE.Group(); raiz.add(g); const pa = p.apoio === 'parede'; g.add(pa ? folhaParede(p) : folha(p)); encosta(g, p); return { depois: g }; },
    quadro(p) { const g = naParede(p), q = quadroPendurado(p, g); return { depois: g, frente: q.frente }; },
    verso(p) {
      const tipo = p.objeto || 'quadro';
      if (tipo === 'foto') { const frente = figura(p), g = new THREE.Group(), f = pecas.foto({ canvas: frente, larg: p.larg || .13, verso: textoCurto(p).slice(0, 160), semente: semente(p) }); g.add(f); raiz.add(g); encosta(g, p); return { antes: g, depois: g, frente, verso: costas(p, frente), pose: k => { pecas.move(f.userData.partes.foto, k); f.position.y = Math.sin(k * Math.PI) * .07 + k * .002; } }; }
      if (tipo === 'portaRetrato') {
        const frente = figura(p), verso = costas(p, frente), l = p.larg || .16, g = new THREE.Group(), gi = new THREE.Group(), f = pecas.portaRetrato({ canvas: frente, larg: l, semente: semente(p) }); gi.add(f); g.add(gi); raiz.add(g); encosta(g, p, 'movel');
        const h = l * frente.height / frente.width, in_ = new THREE.Group(), c = plano(verso, l, h); c.rotation.y = Math.PI; c.position.set(0, h / 2 + .016, -.0075); in_.rotation.x = -.2; in_.add(c); f.userData.partes.quadro.add(in_);
        return { antes: g, depois: g, frente, verso, pose: k => { gi.rotation.y = .3 * (1 - k) + (Math.PI + .1) * k; gi.position.y = Math.sin(k * Math.PI) * .05; } };
      }
      const g = naParede(p), q = quadroPendurado(p, g), verso = costas(p, q.frente), c = plano(verso, q.w * .94, q.h * .94); c.rotation.y = Math.PI; c.position.z = -.003; q.g.add(c);
      return { antes: g, depois: g, frente: q.frente, verso, pose: k => { q.g.rotation.set(0, Math.PI * k, .07 * (1 - k)); q.g.position.z = Math.sin(k * Math.PI) * q.w * .55 + k * (q.e + .006); } };
    },
    afasta(p) {
      const g = naParede(p), q = quadroPendurado(p, new THREE.Group()), eixo = new THREE.Group(), papel = p.atras !== 'parede', [c, x] = tela(64, 64); eixo.position.x = -q.w / 2; q.g.position.x = q.w / 2; eixo.add(q.g); g.add(eixo);
      x.fillStyle = 'rgba(236,216,170,.28)'; x.fillRect(2, 2, 60, 60); const limpo = plano(c, q.w * 1.02, q.h * 1.02, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); g.add(limpo);
      const f = papel ? folhaParede(p) : escrito({ ...p, larg: q.w * .92 }); let sobra = 0;
      if (papel) { const b = new THREE.Box3().setFromObject(f), h = b.max.y - b.min.y; if (h > q.h * .9) f.scale.setScalar(q.h * .9 / h); f.position.z = .004; sobra = 1; f.rotation.z = -.12; f.position.set(q.w * .12, -(q.h / 2 - Math.min(h, q.h * .9) / 2 + .03), .004); }
      g.add(f); return { antes: eixo, depois: f, pose: k => { eixo.rotation.y = -1.85 * k; q.g.rotation.z = (sobra ? .06 : .085) * (1 - k); } };
    },
    empurra(p) {
      const [fn, op] = Array.isArray(p.peca) ? p.peca : [p.peca || 'criadoMudo', {}]; if (typeof pecas[fn] !== 'function') throw Error('peça desconhecida: ' + fn);
      const g = new THREE.Group(), anda = new THREE.Group(), m = pecas.junta(pecas[fn]({ semente: semente(p), ...op })), [dx, dz] = p.desloca || [.6, 0]; anda.add(m); g.add(anda); raiz.add(g); encosta(g, p, 'chao');
      const t = m.userData.tam || new THREE.Box3().setFromObject(m).getSize(V()), dist = Math.hypot(dx, dz) || 1;
      const [c, x] = tela(256, 64); let s = semente(p) + 3; x.lineCap = 'round'; for (let i = 0; i < 7; i++) { s = s * 16807 % 2147483647; const y = i < 4 ? 8 + i * 4 : 44 + (i - 4) * 5; x.strokeStyle = `rgba(214,196,160,${.35 + s % 5 * .08})`; x.lineWidth = 1.5 + s % 3; x.beginPath(); x.moveTo(6, y); x.lineTo(200 + s % 50, y + s % 5 - 2); x.stroke(); } // risco no chão: para onde ele já andou
      const risco = plano(c, dist + (dx ? t.x : t.z) / 2, Math.min(.5, (dx ? t.z : t.x) * .8), { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const deita = new THREE.Group(); risco.rotation.x = -HP; risco.position.x = (dist + (dx ? t.x : t.z) / 2) / 2; deita.rotation.y = Math.atan2(-dz, dx); deita.position.y = .002; deita.add(risco); g.add(deita);
      let f; if (p.atras === 'parede') { f = p.escrito ? escrito({ cor: '#efe6cc', ...p, larg: t.x * .96 }) : folhaParede(p); const n = V(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)), y = Math.min(t.y * .6, 1.2), h = bate(g.position.clone().add(V(0, y, 0)), n.clone().negate(), 1.2, q => q.dot(n) > .7); f.position.set(0, y, h ? .012 - h.distance : -t.z / 2 - .01); } else { f = folha(p); f.position.y = .004; f.rotation.y = .3; } g.add(f);
      const caixa = sala.caixa?.(m); f.visible = false;
      return { antes: anda, depois: f, comeca: () => { if (caixa) caixa.ativa = false; f.visible = true; }, pose: k => { anda.position.set(dx * k, 0, dz * k); anda.rotation.z = Math.sin(k * 20) * .006 * (1 - k); if (k > 0) f.visible = true; }, acaba: () => { if (!caixa) return; g.updateMatrixWorld(true); caixa.refaz?.(); caixa.ativa = true; const j = motor.jogador.pos; if (j && motor.livre?.(j.x, j.z, j.y) === false) motor.jogador.teleporta(j.x, j.y, j.z, motor.jogador.rotY); }, tira: () => caixa?.tira?.() };
    },
    levanta(p) {
      if (p.alvo) {
        const o = sala.grupo.getObjectByName(p.alvo), parte = o?.userData.partes?.[p.parte || 'colchao']; if (!parte || Array.isArray(parte)) throw Error('não achei ' + p.alvo + '.' + (p.parte || 'colchao'));
        const b = new THREE.Box3().setFromObject(parte), f = folha(p), g = new THREE.Group(), lado = V(1, 0, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())), L = Math.abs(lado.x) > .7 ? (b.max.x - b.min.x) / 2 : (b.max.z - b.min.z) / 2; b.getCenter(g.position).addScaledVector(lado, (p.lado || 1) * (L - .07)); g.position.y = b.min.y + .004; g.rotation.y = rad(p.rot); g.add(f); raiz.add(g);
        return { antes: parte, depois: g, pose: k => pecas.move(parte, k * .8) };
      }
      const g = new THREE.Group(), f = folha(p), c = p.cobre || 'tapete'; raiz.add(g); g.add(f); f.position.y = .002; encosta(g, p, c === 'tapete' ? 'chao' : 'movel');
      if (c === 'tapete') return { ...tapete(p, g), depois: f };
      if (c === 'peca') { const [fn, op] = Array.isArray(p.peca) ? p.peca : [p.peca, {}]; if (typeof pecas[fn] !== 'function') throw Error('peça desconhecida: ' + fn); const m = pecas.junta(pecas[fn]({ semente: semente(p), ...op })), a = new THREE.Group(), t = m.userData.tam || { x: .2, z: .2 }, [dx, dz] = p.desloca || [t.x + .1, 0]; a.add(m); g.add(a); a.position.y = .006; f.position.set(t.x * .3, .002, t.z * .3); return { antes: a, depois: f, pose: k => a.position.set(dx * k, .006 + Math.sin(k * Math.PI) * .12, dz * k) }; }
      const colchao = c === 'colchao', w = p.larg || (colchao ? .86 : .42), d = p.prof || (colchao ? 1.8 : .4), h = colchao ? .15 : .12, a = new THREE.Group(), o = new pecas.Obra(c, { semente: semente(p), ao: false }); o.cx('tecido', p.cor || (colchao ? '#a89c80' : '#6b3b34'), w, h, d, w / 2, 0, 0, { ch: h * .3 }); a.add(o.fim()); a.position.set(-w / 2, .006, 0); g.add(a);
      f.position.set(w / 2 - .08, .003, d * .22); f.rotation.y = .2; return { antes: a, depois: f, pose: k => { a.rotation.z = (colchao ? .62 : 1.25) * k + .03; } };
    },
    livro(p) {
      const g = new THREE.Group(), cor = p.cor || '#6a2f28', esp = .042, alt = .235, w = .16, m = pecas.livro({ cor, alt, larg: w, esp, titulo: p.lombada || '', semente: semente(p) }), a = new THREE.Group(), o = p.alvo && sala.grupo.getObjectByName(p.alvo); raiz.add(g);
      m.matrixAutoUpdate = false; m.matrix.makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0)).setPosition(esp / 2, alt / 2, -w / 2); a.add(m);
      const [c, x] = tela(16, 32); x.fillStyle = '#d9cda8'; x.fillRect(0, 0, 16, 32); const tira = plano(c, .05, .12, { side: THREE.DoubleSide }); tira.rotation.y = HP; tira.position.set(.002, alt - .025, -w * .5); a.add(tira); g.add(a);
      if (o?.userData.alturas) { const t = o.userData.tam || { x: 1, z: .3 }, i = Math.min(p.prateleira ?? 1, o.userData.alturas.length - 1); g.position.copy(o.localToWorld(V((p.lado || 0) * t.x * .4, o.userData.alturas[i], t.z / 2))); g.quaternion.copy(o.getWorldQuaternion(new THREE.Quaternion())); }
      else { if (p.alvo) console.warn('[pistas]', p.id, 'sem estante', p.alvo); encosta(g, p, 'livre'); }
      const n = V(0, 0, 1).applyQuaternion(g.quaternion), h = bate(g.position.clone().add(V(0, .09, 0)).addScaledVector(n, .3), n.clone().negate(), .62, null); if (h) g.position.addScaledVector(n, Math.max(-.05, .3 - h.distance)); // encosta na lombada dos vizinhos, sem sumir num vão
      return { antes: g, depois: g, pose: k => { a.position.z = .028 + .1 * k; a.rotation.x = .16 * k; tira.position.y = alt - .025 + .045 * k; } };
    },
    lanterna(p) { const g = naParede(p), m = escrito(p); g.add(m); return { antes: g, depois: g, luz: g, pose: k => { m.material.opacity = .2 + .8 * k; } }; },
    marca(p) { const g = naParede(p); g.add(escrito(p)); return { depois: g }; },
    bolinha(p) {
      const g = new THREE.Group(), f = folha(p), geo = new THREE.IcosahedronGeometry(.042, 1), a = geo.attributes.position, s = semente(p); for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + .24 * Math.sin(Math.round(x * 900) * 1.7 + Math.round(y * 900) * 2.3 + Math.round(z * 900) * 3.1 + s); a.setXYZ(i, x * k, y * k, z * k); } geo.computeVertexNormals();
      const b = new THREE.Mesh(geo, material({ color: 0xcdbf9a, flatShading: true })); g.add(b, f); raiz.add(g); encosta(g, p); b.position.y = .04;
      return { antes: g, depois: g, pose: k => { b.visible = k < .97; b.scale.setScalar(Math.max(.01, 1 - k)); f.visible = k > .05; f.scale.set(.25 + .75 * k, 1, .25 + .75 * k); f.rotation.y = (1 - k) * 1.6; } };
    },
    rasgado(p) {
      const n = nPed(p), g = new THREE.Group(), f = folha(p); g.add(f); raiz.add(g); encosta(g, p); f.visible = false;
      const c = pecas.papelCanvas({ estilo: estilo3d(p), texto: textoCurto(p), semente: semente(p) }), t = mapa(c), W = .13, H = W * c.height / c.width, mat = material({ map: t, side: THREE.DoubleSide });
      const borda = i => { if (i === 0 || i === n) return [[-W / 2, H / 2 - H * i / n], [W / 2, H / 2 - H * i / n]]; return Array.from({ length: 8 }, (_, q) => [-W / 2 + W * q / 7, H / 2 - H * i / n + Math.sin(q * 2.7 + i * 5) * H * .035]); };
      const ped = p.pedacos.slice(0, n).map((o, i) => {
        const cima = borda(i), baixo = borda(i + 1).reverse(), geo = new THREE.ShapeGeometry(new THREE.Shape([...cima, ...baixo].map(q => new THREE.Vector2(...q)))), a = geo.attributes.position, u = geo.attributes.uv; for (let q = 0; q < a.count; q++) u.setXY(q, a.getX(q) / W + .5, a.getY(q) / H + .5);
        geo.translate(0, -(H / 2 - H * (i + .5) / n), 0); const m = new THREE.Mesh(geo, mat), r = new THREE.Group(); r.add(m); raiz.add(r); encosta(r, Array.isArray(o) ? { pos: o, id: p.id } : { ...o, id: p.id }); if (o.apoio !== 'parede') { m.rotation.x = -HP; m.position.y = .004; } return r;
      });
      return { depois: f, ped, pose: k => { f.visible = k > 0; f.scale.setScalar(Math.max(.01, k)); } };
    },
  };
  function tapete(p, g) { // enrola na diagonal; parado, só a ponta aparece dobrada
    const w = p.larg || 1, d = p.prof || .7, tx = pecas.tapete({ larg: w, prof: d, cor: p.cor || '#5b2a24', semente: semente(p) }); const mapaT = tx.userData.partes?.tapete?.userData.imagem?.material.map || null;
    const geo = new THREE.PlaneGeometry(w, d, 14, 10); geo.rotateX(-HP); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: mapaT, color: mapaT ? 0xffffff : 0x5b2a24, roughness: 1, side: THREE.DoubleSide })), a = geo.attributes.position, b = a.array.slice(), dir = [.8, .6], max = (w * dir[0] + d * dir[1]) / 2, R = .055; m.position.y = .012; g.add(m);
    return { antes: m, pose: k => {
      const p0 = max - .13 - k * max * 1.45;
      for (let i = 0; i < a.count; i++) { const x = b[i * 3], z = b[i * 3 + 2], u = x * dir[0] + z * dir[1], s = Math.max(0, u - p0), an = s / R, r = R + .004 * an, v = s ? p0 + r * Math.sin(an) - u : 0; a.setXYZ(i, x + v * dir[0], s ? r * (1 - Math.cos(an)) + .001 * an : 0, z + v * dir[1]); }
      a.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    } };
  }

  // ── ligação
  function liga(p) {
    const f = FAZ[p.tipo](p); feitas.set(p.id, f); for (const o of [f.antes, f.depois, ...(f.ped || [])]) if (o) { o.userData.importante = true; o.userData.pista = p.id; }
    const lugar = f.depois, ms = TEMPO[p.tipo] || 0, dist = p.dist || 2.2, coberta = ['levanta', 'afasta'].includes(p.tipo), pose = k => { f.pose?.(k); if (coberta) lugar.visible = k > 0; }, usa = (o, d) => fora.push(motor.interage(o, { dist, ...d }).tira);
    const mostra = v => { f.ped?.forEach((o, i) => { o.visible = !v.p?.includes(i); }); };
    const aberta = () => !f.pose || !!st(p).m; let indo = null, mexido = !!st(p).m; pose(mexido ? 1 : 0); if (mexido) f.acaba?.(); mostra(st(p));
    const longe = () => { const j = motor.camera.position; return j.distanceTo(lugar.getWorldPosition(V())) > 4; };
    usa(lugar, { texto: () => aberta() && !indo ? `${LAPIS}Examinar: ${p.nome}` : null, usa: () => abre(p, f) });
    if (f.antes) usa(f.antes, { texto: () => aberta() ? null : LAPIS + (p.verbo || (p.tipo === 'verso' ? { foto: 'Virar a foto', portaRetrato: 'Virar o porta-retrato' }[p.objeto] || 'Virar o quadro' : p.tipo === 'levanta' ? { almofada: 'Levantar a almofada', colchao: 'Levantar o colchão', peca: 'Levantar' }[p.alvo ? 'colchao' : p.cobre] || 'Levantar o tapete' : VERBO[p.tipo])), usa: () => {
      if (p.tipo === 'lanterna' && motor.temLanterna && !motor.lanterna) motor.lanterna = true;
      estado.acao('pista.mexe', { id: p.id }); depois(ms + 120, () => { if (!longe()) abre(p, f); });
    } });
    f.ped?.forEach((o, i) => usa(o, { texto: LAPIS + (p.verbo || VERBO.rasgado), quando: () => o.visible, usa: () => {
      estado.acao('pista.pedaco', { id: p.id, i }); const v = st(p), n = v.p?.length || 0, tot = f.ped.length;
      if (v.m) { ui.aviso('Era o último pedaço. O bilhete está inteiro.', 3500, 'bom'); depois(500, () => abre(p, f)); } else ui.aviso(`Pedaço ${n} de ${tot}. O resto deve estar por perto.`, 3500);
    } }));
    fora.push(estado.on(chave(p.id), (v, velho, _, inicial) => {
      if (!vivo) return; v ||= {}; mostra(v);
      if (!inicial && f.ped && (v.p?.length || 0) > (velho?.p?.length || 0)) som('papel', f.ped[v.p.at(-1)] || lugar);
      if (!!v.m === mexido) return; mexido = !!v.m; indo?.para?.(); indo = null;
      if (inicial || !mexido || !f.pose) { pose(mexido ? 1 : 0); f.acaba?.(); return sombra(); }
      if (SOM[p.tipo]) som(SOM[p.tipo], f.antes || lugar); f.comeca?.();
      indo = motor.anima(ms, pose, () => { indo = null; pose(1); f.acaba?.(); sombra(); });
    }));
  }
  const sombra = () => { const s = motor.renderer?.shadowMap; if (s) s.needsUpdate = true; };

  // ── tudo no lugar
  const minhas = [...indice.values()].filter(p => p.cap === idCapitulo); sala.add(raiz); sala.grupo.updateMatrixWorld(true);
  for (const p of minhas) { const antes = new Set(raiz.children); try { liga(p); raiz.updateMatrixWorld(true); } catch (e) { console.warn('[pistas]', p.id, e?.message || e); for (const o of [...raiz.children]) if (!antes.has(o)) raiz.remove(o); } } // uma pista com defeito não derruba o capítulo
  raiz.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = false; } }); sombra();
  // folha, quadro ou placa colada a milímetros do fundo: o tremor retrô dos vértices fazia o fundo furar a imagem. Vale para a sala toda, menos tapete no chão (cobriria as marcas).
  sala.grupo.traverse(o => { const m = o.material; if (o.isMesh && m?.map && m.userData?.proprio && !m.polygonOffset && !m.transparent && o.getWorldPosition(V()).y > .02) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; } });
  try { motor.renderer?.compile?.(motor.cena, motor.camera); } catch { /* compila no primeiro quadro */ }

  // caderno: tudo o que o grupo já leu, também de capítulos passados, e o que ler daqui em diante
  for (const p of indice.values()) { if (st(p).l) anexa(p); fora.push(estado.on(chave(p.id), v => { if (v?.l) anexa(p); })); }
  fora.push(estado.aoEvento('pista.achou', d => {
    const p = indice.get(d?.id); if (!p || !vivo || d.de === rede.eu) return;
    const quem = (rede.jogadores?.() || []).find(j => j.id === d.de)?.nome || 'Alguém'; ui.aviso(`${String(quem).slice(0, 24)} achou: ${p.titulo}. Está no caderno.`, 5000);
  }));

  // luz na parede: meio segundo de lanterna em cima revela para todos
  const escuras = minhas.filter(p => p.tipo === 'lanterna' && feitas.has(p.id)).map(p => ({ p, g: feitas.get(p.id).luz, t: 0 })); let cont = 0;
  if (escuras.length) fora.push(motor.on('quadro', dt => {
    cont += dt; if (cont < .12) return; const passo = cont; cont = 0; const cam = motor.camera, o = cam.getWorldPosition(V()), dir = cam.getWorldDirection(V());
    for (const e of escuras) {
      const v = e.g.getWorldPosition(V()).sub(o), d = v.length(), frente = V(0, 0, 1).applyQuaternion(e.g.getWorldQuaternion(new THREE.Quaternion())).dot(v) < 0;
      const luz = motor.lanterna && frente && d < 4.5 && v.angleTo(dir) < .2 + .25 / Math.max(1, d) && !st(e.p).m && !bate(o, v.clone().normalize(), Math.max(.1, d - .15)); e.t = luz ? e.t + passo : 0;
      if (e.t > .5) { e.t = 0; estado.acao('pista.mexe', { id: e.p.id }); }
    }
  }));

  return {
    libera() { if (!vivo) return; vivo = false; for (const t of timers) clearTimeout(t); for (const d of fora) try { d?.(); } catch { /* já saiu */ } for (const f of feitas.values()) f.tira?.(); if (raiz.parent) { raiz.parent.remove(raiz); try { pecas.descarta?.(raiz); } catch { /* o motor já limpou */ } } },
    _teste: { raiz, feitas, pistas: minhas },
  };
}
/** Forma que o carregador de jogo.js espera. */
export const pistas = { regrasPistas, montaPistas, definePistas };
