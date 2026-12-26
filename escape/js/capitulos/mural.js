/* mural.js: quadro de cartões que o grupo monta junto (C4 e C6). Genérico: não sabe nada de história.

 criaMural({ motor, estado, ui, audio,
   largura, altura,                    metros, sem contar a moldura
   casas:   [{ id, x, y, rotulo?, larg?, alt?, aceita?:[idCartao], fixo?:'texto', visivel?:()=>bool }],
   cartoes: [{ id, texto, imagem?(canvas ou Image), cor?, x?, y?, visivel?:()=>bool }],
   chave, acaoMover, travado?:()=>bool,
   titulo?, larguraCartao=.5, alturaCartao=.27, linhas?:[[x0,y0,x1,y1],...], textos?:[{x,y,texto,tam?,cor?}], pilhaY?, fundo?:'cortica'|'#cor'
 }) -> { objeto, abre(), fecha(), aberto, desmonta(), quadro(dt), confirma(ids), selecionado }

 MEDIDAS  x e y em metros a partir do CENTRO do quadro (x para a direita, y para cima). `objeto` é um Group com a origem no centro
   do quadro, costas em z=0 e frente para +Z; pendure você mesmo e chame quadro(dt) no quadro do capítulo.
   Cartão sem x,y próprios espera na fila de baixo (pilhaY, padrão: perto da borda inferior), na ordem da lista.
   `aceita` limita quais cartões cabem na casa; `fixo` escreve um papel colado que não sai e a casa não recebe nada.
   `visivel` (casa ou cartão) é consultado a cada mudança do estado; use para blocos que abrem depois.
 ESTADO   `<chave>.<idCasa>` = id do cartão ou null. O mural só LÊ. Para mover: estado.acao(acaoMover, { id, casa }) com casa = id da casa,
   ou null para devolver à pilha. Registre a regra no capítulo, usando a ajuda abaixo, que nunca duplica cartão:
     estado.regra('c4.cartao', (d, de, E) => { if (moveCartao(E, 'c4.mural', CASAS, CARTOES, d)) ...confere aqui... });
   moveCartao(E, chave, casas, cartoes, {id, casa}) -> true se mudou. Casa ocupada: o cartão de antes volta para a pilha.
   Dois jogadores ao mesmo tempo: vale a ordem do anfitrião, e o cartão desliza sozinho para onde o estado disser.
 USO      abre() leva a câmera ao quadro. Clicar no cartão escolhe (e mostra o texto na legenda); clicar na casa coloca; arrastar também vale;
   clicar em casa ocupada sem nada escolhido escolhe o cartão dela; soltar fora de qualquer casa devolve à pilha.
   travado() verdadeiro: ninguém mexe, e quem estava no quadro é solto.  confirma(ids): brilho de papel em sequência (sucesso).
 A interação "Mexer nos cartões" (motor.interage) fica com o capítulo: usa: () => mural.abre().
*/
import * as THREE from 'three';
import * as pecas from '../pecas/index.js';

/** Regra pura, sem 3D. */
export function moveCartao(E, chave, casas, cartoes, d) {
  const id = d?.id, casa = d?.casa ?? null; if (!cartoes.some(c => c.id === id)) return false;
  const alvo = casa === null ? null : casas.find(c => c.id === casa && !c.fixo); if (casa !== null && (!alvo || (alvo.aceita && !alvo.aceita.includes(id)))) return false;
  const antes = casas.filter(c => E.get(`${chave}.${c.id}`) === id).map(c => c.id);
  if (casa === null ? !antes.length : antes.length === 1 && antes[0] === casa) return false;
  for (const c of antes) if (c !== casa) E.set(`${chave}.${c}`, null);
  if (alvo) E.set(`${chave}.${casa}`, id); return true;
}

const PX = 560; // pontos de imagem por metro no fundo
const FONTE = '"Trebuchet MS","Segoe UI",Verdana,sans-serif', MAO = '"Segoe Print","Bradley Hand","Trebuchet MS",sans-serif';
function linhas(x, texto, larg) { const L = []; let l = ''; for (const p of texto.split(/\s+/)) { const t = l ? l + ' ' + p : p; if (l && x.measureText(t).width > larg) { L.push(l); l = p; } else l = t; } L.push(l); return L; }
/** escreve centrado, no maior corpo que couber */
function encaixa(x, texto, cx, cy, w, h, { max = 60, min = 14, peso = 700, fonte = FONTE, cor = '#1d1712' } = {}) {
  let t = max, L; for (; t > min; t -= 1) { x.font = `${peso} ${t}px ${fonte}`; L = linhas(x, texto, w); if (L.length * t * 1.12 <= h && L.every(l => x.measureText(l).width <= w)) break; }
  x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; L.forEach((l, i) => x.fillText(l, cx, cy + (i - (L.length - 1) / 2) * t * 1.12)); return t;
}
const sorte = (i, k) => { const v = Math.sin(i * 91.7 + k * 13.3) * 4371.3; return v - Math.floor(v); };

export function criaMural({ motor, estado, ui, audio, largura = 3.2, altura = 1.6, casas, cartoes, chave, acaoMover, travado = () => false, titulo = 'Clique em um cartão e depois no lugar dele', larguraCartao = .5, alturaCartao = .27, linhas: riscos = [], textos = [], pilhaY, fundo = 'cortica' }) {
  const W = largura, H = altura, objeto = new THREE.Group(), regs = [], fora = [], lixo = []; objeto.name = 'mural';
  const casaPor = new Map(casas.map(c => [c.id, c])), tamCasa = c => [c.larg || larguraCartao + .03, c.alt || alturaCartao + .03];
  const le = c => { const v = estado.get(`${chave}.${c.id}`, null); return cartoes.some(k => k.id === v) ? v : null; };
  let foco = null, sel = null, tiraLegenda = null, vivo = true, sombraAtiva = null;

  // ── fundo: moldura, cortiça, linha, rótulos e contorno das casas numa imagem só
  const cv = document.createElement('canvas'); cv.width = Math.round(W * PX); cv.height = Math.round(H * PX); const x = cv.getContext('2d'), px = v => (v + W / 2) * PX, py = v => (H / 2 - v) * PX;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; lixo.push(tex);
  function pintaFundo() {
    x.fillStyle = fundo === 'cortica' ? '#6b4e33' : fundo; x.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 5200; i++) { const a = sorte(i, 1), b = sorte(i, 2), q = sorte(i, 3); x.fillStyle = q < .5 ? `rgba(28,16,8,${.1 + q * .3})` : `rgba(190,150,100,${(q - .5) * .28})`; x.fillRect(a * cv.width, b * cv.height, 3 + q * 7, 3 + q * 5); }
    const g = x.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * .3, cv.width / 2, cv.height / 2, cv.width * .6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,5,2,.55)'); x.fillStyle = g; x.fillRect(0, 0, cv.width, cv.height);
    x.strokeStyle = '#7d1f1b'; x.lineWidth = 7; x.lineCap = 'round'; for (const [a, b, c, d] of riscos) { x.beginPath(); x.moveTo(px(a), py(b)); x.lineTo(px(c), py(d)); x.stroke(); }
    for (const c of casas) {
      if (c.visivel && !c.visivel()) continue; const [w, h] = tamCasa(c), a = px(c.x - w / 2), b = py(c.y + h / 2), lw = w * PX, lh = h * PX;
      if (c.fixo) { x.save(); x.translate(px(c.x), py(c.y)); x.rotate(-.02); x.fillStyle = '#cbbf9e'; x.fillRect(-lw / 2, -lh / 2, lw, lh); x.fillStyle = 'rgba(180,165,120,.8)'; x.fillRect(-34, -lh / 2 - 12, 68, 24); encaixa(x, c.fixo, 0, 4, lw - 30, lh - 34, { max: 50, fonte: MAO, cor: '#5a1512' }); x.restore(); }
      else { x.fillStyle = 'rgba(12,7,3,.42)'; x.fillRect(a, b, lw, lh); x.setLineDash([16, 11]); x.strokeStyle = 'rgba(232,214,176,.62)'; x.lineWidth = 4; x.strokeRect(a + 3, b + 3, lw - 6, lh - 6); x.setLineDash([]); }
      if (c.rotulo) { const acima = c.rotuloAbaixo !== true, ty = py(c.y + (acima ? h / 2 + .055 : -h / 2 - .055)); x.font = `800 52px ${FONTE}`; const lt = x.measureText(c.rotulo).width + 26; x.fillStyle = '#d9cba6'; x.fillRect(px(c.x) - lt / 2, ty - 29, lt, 58); x.fillStyle = '#1b1410'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.rotulo, px(c.x), ty + 2); }
    }
    for (const t of textos) { x.fillStyle = t.cor || '#e6d7b2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${(t.tam || .07) * PX}px ${MAO}`; x.fillText(t.texto, px(t.x), py(t.y), W * PX * .95); }
    tex.needsUpdate = true;
  }
  const o = new pecas.Obra('muralMoldura', { ao: false }), t = .06; for (const s of [-1, 1]) { o.cx('madeira', '#3d291a', t, H + 2 * t, .05, s * (W + t) / 2, -H / 2 - t, .025, { ch: 0 }); o.cx('madeira', '#3d291a', W, t, .05, 0, s < 0 ? -H / 2 - t : H / 2, .025, { ch: 0 }); }
  objeto.add(o.fim()); const plano = new THREE.PlaneGeometry(1, 1); lixo.push(plano);
  const mFundo = new THREE.MeshStandardMaterial({ map: tex, roughness: .97 }); lixo.push(mFundo); const pano = new THREE.Mesh(plano, mFundo); pano.scale.set(W, H, 1); pano.position.z = .014; pano.receiveShadow = true; objeto.add(pano);

  // ── cartões: todos dividem uma imagem (uma textura, um material)
  const CW = 512, CH = Math.round(CW * alturaCartao / larguraCartao), col = Math.min(4, cartoes.length), lin = Math.ceil(cartoes.length / col), at = document.createElement('canvas'); at.width = CW * col; at.height = CH * lin; const y = at.getContext('2d');
  cartoes.forEach((c, i) => {
    const a = i % col * CW, b = Math.floor(i / col) * CH; y.fillStyle = c.cor || '#ddd0aa'; y.fillRect(a, b, CW, CH); for (let k = 0; k < 170; k++) { y.fillStyle = `rgba(90,60,25,${sorte(k, i + 4) * .1})`; y.fillRect(a + sorte(k, i + 5) * CW, b + sorte(k, i + 6) * CH, 26 * sorte(k, i + 7), 3); }
    y.strokeStyle = 'rgba(70,45,18,.55)'; y.lineWidth = 10; y.strokeRect(a, b, CW, CH); let xx = a + CW / 2, ww = CW - 44;
    if (c.imagem) { const ih = CH - 44, iw = Math.min(CW * .4, ih * c.imagem.width / c.imagem.height); y.drawImage(c.imagem, a + 22, b + 22, iw, ih); xx = a + 22 + iw + (CW - iw - 44) / 2 + 6; ww = CW - iw - 66; }
    encaixa(y, c.texto, xx, b + CH / 2 + 8, ww, CH - 52, { max: 74, min: 20 });
  });
  const tc = new THREE.CanvasTexture(at); tc.colorSpace = THREE.SRGBColorSpace; tc.anisotropy = 8; const mC = new THREE.MeshStandardMaterial({ map: tc, roughness: .9 }), mP = new THREE.MeshStandardMaterial({ color: '#9b2a22', roughness: .5 }), gP = new THREE.SphereGeometry(.013, 6, 4); lixo.push(tc, mC, mP, gP);
  const noAtlas = i => { const g = new THREE.BoxGeometry(larguraCartao, alturaCartao, .006), u = g.attributes.uv, a = i % col, b = Math.floor(i / col), frente = 16; for (let k = 0; k < u.count; k++) { const f = k >= frente && k < frente + 4, U = f ? u.getX(k) : .5, V = f ? u.getY(k) : .02; u.setXY(k, (a + U) / col, 1 - (b + 1 - V) / lin); } lixo.push(g); return g; };
  const passo = Math.min(larguraCartao + .035, (W - .06) / Math.max(1, cartoes.length)), yP = pilhaY ?? -H / 2 + alturaCartao / 2 + .05;
  const pecasC = cartoes.map((c, i) => {
    const g = new THREE.Group(), m = new THREE.Mesh(noAtlas(i), mC), p = new THREE.Mesh(gP, mP); m.castShadow = true; p.position.set(0, alturaCartao / 2 - .022, .008); g.add(m, p); g.name = 'cartao_' + c.id;
    const k = { c, i, g, casa: null, pilha: { x: c.x ?? (i - (cartoes.length - 1) / 2) * passo, y: c.y ?? yP }, giro: (sorte(i, 9) - .5) * .06, pos: new THREE.Vector3(), leva: null, brilho: 0 }; objeto.add(g); return k;
  });
  const alvoDe = k => { const c = k.casa && casaPor.get(k.casa); return c ? [c.x, c.y, .024] : [k.pilha.x, k.pilha.y, .024 + k.i * .0012]; };

  // ── casas: áreas de clique invisíveis à vista, mas presentes para o raio
  const mArea = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); lixo.push(mArea);
  const areas = casas.filter(c => !c.fixo).map(c => { const [w, h] = tamCasa(c), m = new THREE.Mesh(plano, mArea); m.scale.set(w, h, 1); m.position.set(c.x, c.y, .017); m.name = 'casa_' + c.id; objeto.add(m); return { c, m }; });
  // moldura de "escolhido"
  const marca = new THREE.Mesh(new THREE.PlaneGeometry(larguraCartao + .035, alturaCartao + .035), new THREE.MeshBasicMaterial({ color: '#e0a83a' })); marca.visible = false; marca.userData.semRaio = true; marca.raycast = () => {}; lixo.push(marca.geometry, marca.material); objeto.add(marca);

  const livre = () => vivo && !!foco && !travado(), manda = (id, casa) => { estado.acao(acaoMover, { id, casa }); }, som = (n, op) => { try { audio?.toca?.(n, { pos: objeto, ...op }); } catch { /* sem som */ } };
  function escolhe(k) { sel = sel === k ? null : k; tiraLegenda?.(); tiraLegenda = null; if (sel) { tiraLegenda = ui?.legenda?.(null, sel.c.texto, 5000); som('papel', { vol: .5 }); } }
  function poeEm(c, k) { sel = null; if (c.aceita && !c.aceita.includes(k.c.id)) { ui?.aviso?.('Este cartão não cabe aí.', 2200); return; } if (k.casa !== c.id) manda(k.c.id, c.id); }
  for (const k of pecasC) {
    regs.push(motor.clicavel(k.g, () => { if (!livre()) return; if (sel && sel !== k && k.casa) poeEm(casaPor.get(k.casa), sel); else escolhe(k); }, { quando: () => k.g.visible && !travado() }));
    regs.push(motor.arrastavel(k.g, {
      plano: 'z', quando: () => k.g.visible && !travado(), aoPegar: () => { k.de = k.g.position.clone(); },
      aoMover: i => { if (!livre()) return; k.leva = [Math.max(-W / 2, Math.min(W / 2, k.de.x + i.delta.x)), Math.max(-H / 2, Math.min(H / 2, k.de.y + i.delta.y)), .06]; k.g.position.set(...k.leva); },
      aoSoltar: i => {
        const l = k.leva; k.leva = null; if (!l || i.clique || i.cancelado || !livre()) return; sel = null; let m = null, md = 1e9;
        for (const { c, m: a } of areas) { if (!a.visible) continue; const [w, h] = tamCasa(c), dx = Math.abs(l[0] - c.x), dy = Math.abs(l[1] - c.y), d = Math.hypot(dx, dy); if (dx < w * .6 && dy < h * .75 && d < md) { m = c; md = d; } }
        if (m) poeEm(m, k); else if (k.casa) manda(k.c.id, null);
      },
    }));
  }
  for (const { c, m } of areas) regs.push(motor.clicavel(m, () => { if (!livre()) return; const ja = le(c); if (sel) poeEm(c, sel); else if (ja) escolhe(pecasC.find(k => k.c.id === ja)); else ui?.aviso?.('Escolha primeiro um cartão.', 1800); }, { quando: () => m.visible && !travado() }));

  function reflete(seco) {
    const onde = new Map(); for (const c of casas) { const v = le(c); if (v && !onde.has(v)) onde.set(v, c.id); }
    for (const k of pecasC) { const antes = k.casa; k.casa = onde.get(k.c.id) || null; k.g.visible = !k.c.visivel || !!k.c.visivel(); if (seco && !k.leva) k.g.position.set(...alvoDe(k)); if (!seco && antes !== k.casa) { som(k.casa ? 'papel' : 'papel', { vol: .7, tom: k.casa ? 0 : -3 }); if (sel === k) sel = null; } }
    const vis = areas.map(({ c, m }) => (m.visible = !c.visivel || !!c.visivel())).join() + casas.filter(c => c.fixo).map(c => !c.visivel || !!c.visivel()).join(); if (vis !== sombraAtiva) { sombraAtiva = vis; pintaFundo(); }
    if (travado()) sel = null;
  }
  fora.push(estado.on('*', (v, a, ch, inicial) => { if (vivo) reflete(!!inicial); })); reflete(true);

  const api = {
    objeto, get aberto() { return !!foco; }, get selecionado() { return sel?.c.id || null; },
    abre() {
      if (foco || travado()) return; objeto.updateWorldMatrix(true, false); const asp = motor.camera?.aspect || 16 / 9, meia = Math.tan(24 * Math.PI / 180), d = Math.max((H / 2 + .1) / meia, (W / 2 + .1) / (meia * asp));
      const p = new THREE.Vector3(0, 0, d).applyMatrix4(objeto.matrixWorld), al = new THREE.Vector3().applyMatrix4(objeto.matrixWorld);
      foco = motor.foco({ pos: p, alvo: al, fov: 48, titulo, enquanto: () => vivo && !travado(), aoSair: () => { foco = null; sel = null; tiraLegenda?.(); tiraLegenda = null; for (const k of pecasC) k.leva = null; } });
    },
    fecha() { foco?.sai(); },
    confirma(ids = cartoes.map(c => c.id)) { ids.forEach((id, n) => { const k = pecasC.find(q => q.c.id === id); if (k) k.brilho = -n * .28 - .01; }); },
    quadro(dt) {
      const q = 1 - Math.exp(-11 * dt);
      for (const k of pecasC) {
        if (!k.leva) { const [a, b, c] = alvoDe(k), p = k.g.position, z = c + (sel === k ? .03 : 0); p.x += (a - p.x) * q; p.y += (b - p.y) * q; p.z += (z + Math.min(.05, Math.hypot(a - p.x, b - p.y) * .3) - p.z) * q; }
        let e = 1; if (k.brilho) { k.brilho += dt; if (k.brilho > 0) { e = 1 + .09 * Math.sin(Math.min(1, k.brilho / .5) * Math.PI); if (!k.soou) { k.soou = true; som('papel', { vol: .8, tom: 2 }); } if (k.brilho > .5) { k.brilho = 0; k.soou = false; } } } k.g.scale.setScalar(e);
        k.g.rotation.z = k.leva || sel === k ? 0 : k.giro;
      }
      marca.visible = !!sel; if (sel) { marca.position.copy(sel.g.position); marca.position.z -= .005; }
    },
    desmonta() { vivo = false; foco?.sai(); tiraLegenda?.(); for (const r of regs) r?.tira?.(); for (const f of fora) f?.(); for (const l of lixo) l.dispose?.(); objeto.removeFromParent(); },
  };
  return api;
}
