// lotes.js: junta sozinho as malhas da sala que usam o mesmo material, para desenhar tudo em poucas chamadas. Usado pelo motor.js.
//
//   const L = criaLotes(cena, raiz)
//   L.monta()       procura malhas novas na cena e faz os lotes (o motor chama ao terminar o capítulo e quando aparece coisa nova)
//   L.confere()     a cada quadro, com as matrizes já atualizadas: quem mudou sai do lote na hora
//   L.esconde() / L.mostra()   só em volta do desenho: os originais que estão no lote não são desenhados
//   L.luz = luz que faz sombra; L.sombra(true/false) em volta da passada de sombra do three
//   L.desfaz()      solta tudo e libera a memória
//   L.ligado = false            desliga (para comparar)
//
// Os objetos originais NUNCA são alterados nem tirados da cena: mira, destaque, colisão, clique, inspeção e clones continuam iguais.
// Peça que gira, anda, some, troca de material ou de geometria é percebida e passa a ser desenhada sozinha no mesmo quadro;
// parada por 1,5 s, volta ao lote já no lugar novo. Por isso ninguém precisa marcar nada.
// A sombra não depende da cor: quem faz sombra entra também em malhas só de sombra, uma por face da luz.
// Para ficar sempre fora: obj.userData.semJuntar = true (vale para os filhos). Já ficam fora: transparentes, com ossos, instâncias,
// morfos, vários materiais, onBeforeRender próprio, semFoto e tudo que é do motor.
import * as THREE from 'three';
const DESCANSO = 1500, POR_QUADRO = 40000; // ms parado antes de voltar; vértices refeitos por quadro
const MIUDO = 0.05, FOLGA = 0.2; // metros: peça menor que isso (raio) não faz sombra visível; folga para a luz balançar sem refazer
const EIXOS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// 12 planos a +- b que separam as 6 faces de uma luz pontual; FORA[f] = os planos que limitam a face f
const PLANOS = [], FORA = EIXOS.map(e => { let m = 0; const a = e.findIndex(x => x); for (let b = 0; b < 3; b++) if (b !== a) for (const s of [1, -1]) { const p = [0, 0, 0]; p[a] = e[a]; p[b] = s; let k = PLANOS.findIndex(q => q.every((x, i) => x === p[i])); if (k < 0) k = PLANOS.push(p) - 1; m |= 1 << k; } return m; });
const n3 = new THREE.Matrix3(), v = new THREE.Vector3(), semRaio = () => {}, nada = THREE.Object3D.prototype.onBeforeRender;
const avesso = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide }, ladoDaSombra = m => m.shadowSide ?? avesso[m.side], sombraSimples = m => !(m.alphaTest > 0 || m.alphaMap || m.alphaHash || m.displacementMap || m.clippingPlanes?.length || m.clipShadows);

function assina(g) { // só junta geometrias com os mesmos dados por vértice
  if (g.morphAttributes && Object.keys(g.morphAttributes).length) return null; const l = [];
  for (const k of Object.keys(g.attributes).sort()) { const a = g.attributes[k]; if (a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) return null; l.push(k + a.itemSize + a.array.constructor.name + (a.normalized ? 'n' : '')); }
  return g.attributes.position?.array instanceof Float32Array ? l.join() : null;
}
const versao = g => { let s = g.index?.version || 0; for (const k in g.attributes) s += g.attributes[k].version; return s; };

export function criaLotes(cena, raiz) {
  let lotes = [], itens = [], conhecidos = new WeakSet(), ligado = true, escondidos = [], sos = [];
  let sombras = [], luz = null; const tiraS = s => { s.fim = true; for (const f of s.faces) { f.malha.removeFromParent(); f.g.dispose(); } s.mat?.dispose(); s.faces = []; };
  const novaSombra = lado => ({ lado, nv: 0, ni: 0, faces: [], sujo: true, de: new THREE.Vector3(), tipo: '' });
  // A luz pontual desenha a sombra 6 vezes, uma por face. Cada face ganha uma malha só com os triângulos que ela alcança, e a esfera falsa
  // na frente dela faz o three desenhar só essa. Todas usam os mesmos vértices. Luz de foco: uma malha só.
  function fazSombra(s) {
    const tipo = luz?.isPointLight ? 'ponto' : 'foco', n = tipo === 'ponto' ? 6 : 1; if (luz) s.de.setFromMatrixPosition(luz.matrixWorld); s.sujo = false;
    if (s.tipo !== tipo) {
      s.tipo = tipo; for (const f of s.faces) { f.malha.removeFromParent(); f.g.dispose(); }
      s.mat ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide, shadowSide: s.lado, fog: false });
      s.faces = Array.from({ length: n }, () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', s.atr); g.setIndex(new THREE.BufferAttribute(new Uint32Array(s.ni), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), -1e9); const k = new THREE.Mesh(g, s.mat); k.name = 'lote_sombra'; k.userData.motor = true; k.castShadow = true; k.raycast = semRaio; k.matrixAutoUpdate = false; pasta.add(k); return { g, malha: k, n: 0 }; });
    }
    const { x, y, z } = s.de, P = s.pos, C = s.cod; for (const f of s.faces) f.n = 0;
    if (n === 6) for (let j = 0, q = 0; j < s.nv; j++, q += 3) { const a = P[q] - x, b = P[q + 1] - y, c = P[q + 2] - z; let m = 0; for (let k = 0; k < PLANOS.length; k++) { const p = PLANOS[k]; if (a * p[0] + b * p[1] + c * p[2] < -FOLGA) m |= 1 << k; } C[j] = m; }
    for (const i of itens) { if (i.s !== s || !i.aceso) continue; const d = i.sv0 - i.v0, I = i.idx;
      for (let j = 0; j < i.n; j += 3) { const a = I[j] + d, b = I[j + 1] + d, c = I[j + 2] + d, fora = n === 6 ? C[a] & C[b] & C[c] : 0; for (let w = 0; w < n; w++) { if (n === 6 && fora & FORA[w]) continue; const f = s.faces[w], x = f.g.index.array; x[f.n++] = a; x[f.n++] = b; x[f.n++] = c; } } }
    s.faces.forEach((f, w) => { const x = f.g.index; x.clearUpdateRanges(); if (f.n) x.addUpdateRange(0, f.n); x.needsUpdate = f.n > 0 || x.needsUpdate; f.g.setDrawRange(0, f.n); f.malha.visible = f.n > 0; f.g.boundingSphere.center.copy(s.de).addScaledVector(v.fromArray(EIXOS[w]), 1); });
  }
  const pasta = new THREE.Group(); pasta.name = 'lotes'; pasta.userData.motor = true; raiz.add(pasta);
  const visto = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === cena) return true; } return false; };

  function assa(i) { // copia os vértices do original, já no lugar, para o trecho dele no lote
    const { o, l, v0, i0 } = i, g = o.geometry, m = o.matrixWorld, avesso = m.determinant() < 0; n3.getNormalMatrix(m);
    for (const k in g.attributes) {
      const de = g.attributes[k], para = l.g.attributes[k], t = de.itemSize; para.array.set(de.array.subarray(0, de.count * t), v0 * t);
      if (k === 'position') { const a = para.array; for (let j = v0 * 3, f = j + de.count * 3; j < f; j += 3) v.fromArray(a, j).applyMatrix4(m).toArray(a, j); }
      else if (k === 'normal' || k === 'tangent') { const a = para.array; for (let j = v0 * t, f = j + de.count * t; j < f; j += t) { if (k === 'normal') v.fromArray(a, j).applyMatrix3(n3).normalize(); else v.fromArray(a, j).transformDirection(m); v.toArray(a, j); } }
      para.addUpdateRange(v0 * t, de.count * t); para.needsUpdate = true;
    }
    const x = i.idx, ix = g.index, n = i.n; for (let j = 0; j < n; j += 3) { const a = ix ? ix.getX(j) : j, b = ix ? ix.getX(j + 1) : j + 1, c = ix ? ix.getX(j + 2) : j + 2; x[j] = v0 + a; x[j + 1] = v0 + (avesso ? c : b); x[j + 2] = v0 + (avesso ? b : c); }
    i.m.set(m.elements); i.mat = o.material; i.geo = g; i.ver = versao(g); i.dentro = true;
    if (i.s) { i.s.pos.set(l.g.attributes.position.array.subarray(v0 * 3, (v0 + i.nv) * 3), i.sv0 * 3); i.s.atr.addUpdateRange(i.sv0 * 3, i.nv * 3); i.s.atr.needsUpdate = true; i.s.sujo = true; }
  }
  const poe = (a, idx, v0, i0, n, sim) => { if (sim) a.array.set(idx, i0); else a.array.fill(v0, i0, i0 + n); a.addUpdateRange(i0, n); a.needsUpdate = true; };
  function mostraItem(i, sim) { if (i.aceso === sim) return; i.aceso = sim; const q = sim ? 1 : -1; poe(i.l.g.index, i.idx, i.v0, i.i0, i.n, sim); i.l.vivos += q; if (i.s) i.s.sujo = true; }
  const igual = i => { const a = i.o.matrixWorld.elements, b = i.m; for (let k = 0; k < 16; k++) if (Math.abs(a[k] - b[k]) > 1e-6) return false; return i.o.material === i.mat && i.o.geometry === i.geo && versao(i.geo) === i.ver && i.o.castShadow === i.l.sombra && i.o.receiveShadow === i.l.recebe; };
  const cabe = i => { const g = i.o.geometry; return i.o.material === i.l.mat && (g.index ? g.index.count : g.attributes.position?.count) === i.n && g.attributes.position.count === i.nv && assina(g) === i.l.sinal && i.o.castShadow === i.l.sombra && i.o.receiveShadow === i.l.recebe; };

  const api = {
    get ligado() { return ligado; }, set ligado(s) { ligado = !!s; pasta.visible = ligado; }, get itens() { return itens; }, mudou: true,
    monta(minimo = 2) {
      cena.updateMatrixWorld(); const grupos = new Map();
      const anda = o => {
        if (o.userData.motor || o.userData.semJuntar || o.userData.semFoto) return;
        if (o.isMesh && !conhecidos.has(o) && !o.isSkinnedMesh && !o.isInstancedMesh && !o.isBatchedMesh && !Array.isArray(o.material) && o.material && !o.material.transparent && !o.material.wireframe && o.onBeforeRender === nada && !o.customDepthMaterial && !o.customDistanceMaterial && o.layers.mask === 1 && o.frustumCulled) {
          const g = o.geometry, s = assina(g), n = g.index ? g.index.count : g.attributes.position?.count, faixa = g.drawRange.start !== 0 || g.drawRange.count !== Infinity;
          if (s && n && n % 3 === 0 && !faixa) { const k = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, s].join('|'); let l = grupos.get(k); if (!l) grupos.set(k, l = { mat: o.material, sombra: o.castShadow, recebe: o.receiveShadow, ordem: o.renderOrder, sinal: s, L: [] }); l.L.push(o); }
        }
        for (const f of o.children) anda(f);
      };
      for (const f of cena.children) anda(f);
      const S = new Map(), c = new THREE.Vector3(); // quem faz sombra entra mesmo sem par de cor: a sombra não olha a cor
      for (const q of grupos.values()) {
        q.junta = q.sombra && sombraSimples(q.mat); q.vai = q.L.length >= minimo || q.junta; if (!q.junta) continue; const k = ladoDaSombra(q.mat); if (!S.has(k)) S.set(k, novaSombra(k)); q.s = S.get(k);
        q.miudo = q.L.map(o => { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const m = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < MIUDO; if (!m) { q.s.nv += g.attributes.position.count; q.s.ni += (g.index || g.attributes.position).count; } return m; });
      }
      for (const s of S.values()) if (s.nv) { s.pos = new Float32Array(s.nv * 3); s.atr = new THREE.BufferAttribute(s.pos, 3); s.cod = new Uint16Array(s.nv); s.nv = 0; sombras.push(s); }
      for (const q of grupos.values()) {
        if (!q.vai) continue; let nv = 0, ni = 0; for (const o of q.L) { nv += o.geometry.attributes.position.count; ni += (o.geometry.index || o.geometry.attributes.position).count; }
        const g = new THREE.BufferGeometry(), a0 = q.L[0].geometry.attributes; for (const k in a0) { const a = new THREE.BufferAttribute(new a0[k].array.constructor(nv * a0[k].itemSize), a0[k].itemSize, a0[k].normalized); g.setAttribute(k, a); }
        g.setIndex(new THREE.BufferAttribute(new Uint32Array(ni), 1));
        const k = new THREE.Mesh(g, q.mat), l = { g, malha: k, mat: q.mat, sombra: q.sombra, recebe: q.recebe, sinal: q.sinal, vivos: 0 }; k.name = 'lote'; k.userData.motor = true; k.castShadow = q.sombra && !q.junta; k.receiveShadow = q.recebe; k.renderOrder = q.ordem; k.raycast = semRaio; k.matrixAutoUpdate = false;
        let v0 = 0, i0 = 0; for (const [w, o] of q.L.entries()) { const c = o.geometry, z = q.junta && !q.miudo[w] ? q.s : null, n = (c.index || c.attributes.position).count, i = { o, l, v0, i0, n, nv: c.attributes.position.count, idx: new Uint32Array(n), m: new Float32Array(16), aceso: false, dentro: false, desde: 0 }; if (z) { i.s = z; i.sv0 = z.nv; z.nv += i.nv; } conhecidos.add(o); assa(i); mostraItem(i, visto(o)); itens.push(i); v0 += i.nv; i0 += n; }
        for (const k in g.attributes) g.attributes[k].clearUpdateRanges(); g.index.clearUpdateRanges(); mede(l); lotes.push(l); pasta.add(k);
      }
      for (const s of S.values()) if (s.atr) { s.atr.clearUpdateRanges(); fazSombra(s); }
      sos = []; const so = o => { if (o.userData.motor) return; if (o.isMesh && o.castShadow && !conhecidos.has(o)) sos.push({ o, m: new Float32Array(16), v: null, x: -1 }); for (const f of o.children) so(f); }; for (const f of cena.children) so(f); // fazem sombra fora dos lotes: só vigia
      api.mudou = true; return lotes.length;
    },
    confere(t = performance.now()) { // api.mudou = alguma coisa parada se mexeu, sumiu ou apareceu
      let verba = POR_QUADRO; const refaz = new Set();
      for (const i of itens) {
        const v = visto(i.o), ig = igual(i);
        if (i.dentro && ig) { if (v !== i.aceso) { mostraItem(i, v); api.mudou = true; } continue; }
        if (i.dentro) { i.dentro = false; mostraItem(i, false); i.desde = t; i.ult = i.o.matrixWorld.elements.slice(); api.mudou = true; continue; }
        if (ig) { i.dentro = true; mostraItem(i, v); api.mudou = true; continue; }                       // voltou exatamente ao lugar de antes
        const a = i.o.matrixWorld.elements; let mexeu = false; for (let k = 0; k < 16; k++) if (a[k] !== i.ult[k]) { mexeu = true; break; }
        if (mexeu) { i.ult = a.slice(); i.desde = t; if (v) api.mudou = true; continue; }
        if (t - i.desde > DESCANSO && verba > 0 && v) { if (!cabe(i)) { i.desde = t; continue; } verba -= i.nv; assa(i); mostraItem(i, true); refaz.add(i.l); api.mudou = true; }
      }
      for (const l of refaz) mede(l); for (const l of lotes) l.malha.visible = l.vivos > 0;
      for (const s of sombras) { const p = luz && v.setFromMatrixPosition(luz.matrixWorld); if (s.sujo || (luz && (s.tipo !== (luz.isPointLight ? 'ponto' : 'foco') || (luz.isPointLight && p.distanceTo(s.de) > FOLGA * .65)))) fazSombra(s); }
      for (const q of sos) { const v = visto(q.o), a = q.o.matrixWorld.elements, x = versao(q.o.geometry) + (q.o.instanceMatrix?.version || 0) + (q.o.castShadow ? 0.5 : 0); let d = v !== q.v || x !== q.x || (v && q.o.isSkinnedMesh); if (v) for (let k = 0; k < 16 && !d; k++) d = Math.abs(a[k] - q.m[k]) > 1e-6; if (d) { q.v = v; q.x = x; q.m.set(a); api.mudou = true; } }
    },
    set luz(l) { luz = l; }, // a luz que faz sombra
    sombra(sim) { for (const s of sombras) for (const f of s.faces) { if (s.tipo === 'foco') f.malha.frustumCulled = !sim; f.g.boundingSphere.radius = sim ? 0.01 : -1e9; } }, // só existem na passada da sombra
    esconde() { if (!ligado) return; for (const i of itens) if (i.dentro) { escondidos.push(i.o, i.o.layers.mask); i.o.layers.mask = 0; } },
    mostra() { for (let k = 0; k < escondidos.length; k += 2) escondidos[k].layers.mask = escondidos[k + 1]; escondidos.length = 0; },
    novas() { let n = 0; const anda = o => { if (o.userData.motor || o.userData.semJuntar || o.userData.semFoto) return; if (o.isMesh && !conhecidos.has(o)) n++; for (const f of o.children) anda(f); }; for (const f of cena.children) anda(f); return n; },
    limpaMortos() { for (const i of itens) { let o = i.o; while (o.parent) o = o.parent; i.morto = o !== cena; } for (const l of lotes) if (itens.every(i => i.l !== l || i.morto)) { l.fim = true; l.malha.removeFromParent(); l.g.dispose(); } for (const i of itens) if (i.l.fim) conhecidos.delete(i.o); itens = itens.filter(i => !i.l.fim); lotes = lotes.filter(l => !l.fim); for (const s of sombras) if (!itens.some(i => i.s === s)) tiraS(s); sombras = sombras.filter(s => !s.fim); },
    resumo() { return { lotes: lotes.length, sombras: sombras.reduce((n, s) => n + s.faces.length, 0), juntas: itens.filter(i => i.dentro).length, soltas: itens.filter(i => !i.dentro).length, vertices: lotes.reduce((s, l) => s + l.g.attributes.position.count, 0) }; },
    desfaz() { api.mostra(); for (const l of lotes) { l.malha.removeFromParent(); l.g.dispose(); } for (const s of sombras) tiraS(s); sombras = []; sos = []; lotes = []; itens = []; conhecidos = new WeakSet(); api.mudou = true; },
  };
  const mede = l => { l.g.computeBoundingSphere(); l.g.computeBoundingBox(); };
  return api;
}
