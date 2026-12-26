// Palco: monta atores, objetos, luzes e câmera, e põe tudo no lugar exato de qualquer instante.
import * as THREE from 'three';
import { valor, indice, progresso, curva, prende, ruido, giraAte, andar, caminho } from './_linha.js';
import { corpo } from './_gestos.js';
import { boneco } from './_boneco.js';

const V = (a = [0, 0, 0]) => new THREE.Vector3(a[0], a[1], a[2]), D = Math.PI / 180;
const LUZ = { ponto: c => new THREE.PointLight(c, 1, 0, 1.6), foco: c => new THREE.SpotLight(c, 1, 0, .6, .5, 1.6), sol: c => new THREE.DirectionalLight(c, 1), geral: c => new THREE.HemisphereLight(c, '#0b0b10', 1) };

export class Palco {
  constructor(L, { motor, pecas, ctx = {} }) {
    const r = L.rot; this.L = L; this.motor = motor; this.naSala = !r.cenario || r.cenario === 'sala';
    this.raiz = new THREE.Group(); this.raiz.name = 'filme:' + L.id;
    if (this.naSala) { this.cena = motor.cena; this.cena.add(this.raiz); }
    else { this.cena = new THREE.Scene(); this.cena.background = new THREE.Color(r.fundo || '#050507'); if (r.neblina) this.cena.fog = new THREE.Fog(r.neblina[0], r.neblina[1], r.neblina[2]); this.cena.add(this.raiz); }
    this.camera = new THREE.PerspectiveCamera(45, 16 / 9, .05, 120);
    this.objs = new Map(); this.avisados = new Set();
    this.ctx = { ...ctx, THREE, pecas, motor, cena: this.cena, palco: this.raiz, obj: n => this.obj(n)?.o, ruido };
    if (!this.naSala) { const c = r.cenario(this.ctx); if (c?.isObject3D) this.raiz.add(c); }
    this.nomes = {};
    for (const [n, fn] of Object.entries(r.objetos || {})) { const o = typeof fn === 'function' ? fn(this.ctx) : fn; if (!o) { this.avisa(`objeto "${n}" não existe`); continue; } this.nomes[n] = o; if (!o.parent) this.raiz.add(o); }
    this.atores = {}; let sem = 1;
    for (const [n, a] of Object.entries(L.atores)) this.atores[n] = this.montaAtor(a, pecas, sem++);
    this.luzes = {};
    for (const [n, d] of Object.entries(r.luzes || {})) this.luzes[n] = this.montaLuz(n, d);
    this.ctx.ator = n => this.atores[n]; r.arruma?.(this.ctx);
    this.raiz.updateWorldMatrix(true, true);
    for (const n of Object.keys(L.objetos)) if (!L.atores[n]) this.obj(n);
    // tudo que será medido é medido agora, na posição original: medir depois faria o quadro depender de quando a pessoa entrou
    const mede = r => { if (typeof r === 'string') { if (!this.atores[r] && !(r.endsWith('.pes') && this.atores[r.slice(0, -4)])) this.obj(r); } else if (r && typeof r === 'object' && !Array.isArray(r) && r.de) mede(r.de); };
    for (const p of L.planos) { mede(p.foca); mede(p.de); mede(p.ate); mede(p.olha); mede(p.olhaAte); p.por?.forEach(mede); }
    for (const a of Object.values(L.atores)) { mede(a.vira); a.olhares.forEach(e => mede(e.v)); a.giros.forEach(e => mede(e.v)); }
    for (const n in L.luzes) { mede(this.luzes[n].alvo); L.luzes[n].alvo.forEach(e => mede(e.v)); L.luzes[n].pos.forEach(e => mede(e.v)); }
    for (const e of L.fazes) e.fn(0, 0, this.ctx);
    if (this.naSala) { // os avatares dos amigos não entram em cena; o motor religa a cada quadro
      this.antes = this.cena.onBeforeRender;
      this.cena.onBeforeRender = (r, c, cam) => { if (cam === this.camera) c.getObjectByName('motor')?.children.forEach(o => { if (o.name === 'avatar') o.visible = false; }); };
    }
  }
  avisa(m) { if (!this.avisados.has(m)) { this.avisados.add(m); console.warn(`filme "${this.L.id}": ${m}`); } }
  montaAtor(a, pecas, sem) {
    let c; const op = a.base.pessoa || {};
    try { c = typeof a.base.modelo === 'function' ? a.base.modelo(this.ctx) : pecas?.pessoa?.(op); } catch (e) { this.avisa('pecas.pessoa falhou: ' + e.message); }
    c ||= boneco(op);
    const raiz = new THREE.Group(), incl = new THREE.Group(); raiz.name = a.nome; raiz.rotation.order = 'YXZ'; incl.add(c); raiz.add(incl); this.raiz.add(raiz); raiz.updateWorldMatrix(true, true);
    const partes = c.userData.partes || {}, base = {}, y = n => junta[n] ? junta[n].getWorldPosition(new THREE.Vector3()).y : null;
    // a biblioteca chama a coxa de coxa; aqui é perna. Todas as juntas giram na mesma ordem das poses
    const junta = Object.fromEntries(Object.entries(partes).filter(([, o]) => o?.isObject3D)); if (junta.coxaE) { junta.pernaE = junta.coxaE; junta.pernaD = junta.coxaD; delete junta.coxaE; delete junta.coxaD; }
    for (const [n, o] of Object.entries(junta)) { base[n] = o.rotation.clone(); if (o.rotation.order !== 'XYZ') { base[n].order = 'XYZ'; } }
    const q = y('pernaE') ?? .9, j = y('canelaE') ?? q * .52;
    const M = { quadril: q, coxa: q - j, canela: j - .04, olhos: (y('cabeca') ?? 1.45) + .13 };
    return { a, raiz, incl, c, partes: junta, base, M, sem };
  }
  montaLuz(n, d) {
    let l = d.usa ? (typeof d.usa === 'function' ? d.usa(this.ctx) : d.usa) : null;
    if (!l) {
      l = (LUZ[d.tipo || 'ponto'])(d.cor || '#ffffff'); l.position.set(...(d.pos || [0, 2.4, 0]));
      if (d.alcance) l.distance = d.alcance; if (d.angulo) l.angle = d.angulo * D; if (d.borda != null) l.penumbra = d.borda;
      if (d.chao) l.groundColor.set(d.chao);
      if (d.sombra) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0006; l.shadow.normalBias = .03; if (l.shadow.camera.isOrthographicCamera) { const s = d.area || 8; Object.assign(l.shadow.camera, { left: -s, right: s, top: s, bottom: -s, far: 60 }); } }
      this.raiz.add(l); if (l.target) { l.target.position.set(...(Array.isArray(d.alvo) ? d.alvo : [0, 0, 0])); this.raiz.add(l.target); }
      l.intensity = d.int ?? 1;
    }
    return { l, d, int: l.intensity, cor: l.color.clone(), pos: l.position.toArray(), alvo: d.alvo, propria: !d.usa };
  }
  // objeto por nome: 'mesa', 'mesa.gaveta' (parte móvel) ou nome dentro da cena
  obj(n) {
    if (this.objs.has(n)) return this.objs.get(n);
    const i = n.indexOf('.'), a = i < 0 ? n : n.slice(0, i), p = i < 0 ? '' : n.slice(i + 1);
    let o = (p ? this.atores[a]?.c : this.atores[a]?.raiz) || this.nomes[a] || this.cena.getObjectByName(a);
    if (o && p) o = o.userData.partes?.[p] || o.getObjectByName(p);
    if (!o) { this.avisa(`não achei "${n}"`); this.objs.set(n, null); return null; }
    o.updateWorldMatrix(true, true);
    const cx = new THREE.Box3().setFromObject(o), centro = cx.isEmpty() ? o.getWorldPosition(new THREE.Vector3()) : cx.getCenter(new THREE.Vector3());
    const e = { o, pos: o.position.toArray(), rot: [o.rotation.x, o.rotation.y, o.rotation.z], esc: o.scale.toArray(), visto: o.visible, raio: cx.isEmpty() ? .3 : cx.getSize(new THREE.Vector3()).length() / 2, mundo: centro.toArray(), centro: o.worldToLocal(centro.clone()) };
    this.objs.set(n, e); return e;
  }
  /** Ponto no mundo agora (com a cena já posta no instante t). */
  ponto(ref, t, pes) {
    if (Array.isArray(ref)) return V(ref.length === 2 ? [ref[0], 1.5, ref[1]] : ref);
    if (typeof ref === 'function') return V(ref(t, this.ctx));
    if (ref && typeof ref === 'object') {
      if (ref.mais) return this.ponto(ref.de, t).add(V(ref.mais));
      const at = this.atores[ref.de]; let p, q;
      if (at) { p = at.raiz.getWorldPosition(new THREE.Vector3()); q = at.raiz.rotation.y; }
      else { const e = this.obj(ref.de); if (!e) return V(); p = this.ponto(ref.de, t); q = new THREE.Euler().setFromQuaternion(e.o.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y; }
      const f = ref.frente || 0, l = ref.lado || 0; // lado positivo = à direita de quem olha para ele de frente
      return p.add(V([Math.sin(q) * f + Math.cos(q) * l, ref.cima || 0, Math.cos(q) * f - Math.sin(q) * l]));
    }
    const at = this.atores[ref];
    if (at) return pes ? at.raiz.getWorldPosition(new THREE.Vector3()) : at.partes.cabeca ? at.partes.cabeca.localToWorld(V([0, .145, 0])) : at.raiz.localToWorld(V([0, at.M.olhos, 0]));
    if (typeof ref === 'string' && ref.endsWith('.pes') && this.atores[ref.slice(0, -4)]) return this.ponto(ref.slice(0, -4), t, true);
    const e = this.obj(String(ref)); return e ? e.o.localToWorld(e.centro.clone()) : V([0, 1.4, 0]);
  }
  // giro do corpo: função pura do tempo (atores pelo caminho, objetos pela posição inicial)
  giro(a, t, i = indice(a.giros, t)) {
    if (i < 0) return this.angulo(a, a.vira, t);
    const e = a.giros[i], de = this.giro(a, e.t0, i - 1); let alvo;
    if (e.cam != null) { const p = a.passos[e.cam], k = Math.min(t, p.t0 + p.dur), w = andar({ em: a.em, passos: [p] }, k); alvo = p.cam.rumo(w.metros - p.antes) ?? de; }
    else alvo = this.angulo(a, e.v, t);
    return giraAte(de, alvo, curva('suave')(progresso(t, e.t0, e.dur)));
  }
  angulo(a, v, t) {
    if (typeof v === 'number') return v * D;
    const n = typeof v === 'string' ? v.split('.')[0] : null, p = this.L.atores[n] ? andar(this.L.atores[n], t).pos : Array.isArray(v) ? (v.length === 2 ? [v[0], 0, v[1]] : v) : this.obj(String(v))?.mundo || [0, 0, 0];
    const eu = andar(a, t).pos; return Math.atan2(p[0] - eu[0], p[2] - eu[2]);
  }
  olhar(x, t, i) {
    if (i < 0) return [0, 0];
    const e = x.a.olhares[i], k = curva('suave')(progresso(t, e.t0, e.dur)), de = k < 1 ? this.olhar(x, t, i - 1) : null; let r = [0, 0];
    if (e.v != null) {
      const c = x.partes.cabeca, p = c.parent.worldToLocal(this.ponto(e.v, t)).sub(c.position); p.y -= .12;
      r = [prende(-Math.atan2(p.y, Math.hypot(p.x, p.z)), -.6, .7), prende(Math.atan2(p.x, p.z), -1.2, 1.2)];
    }
    return de ? [de[0] + (r[0] - de[0]) * k, de[1] + (r[1] - de[1]) * k] : r;
  }
  /** Põe a cena no instante t. Nada depende do quadro anterior. */
  poe(t, aspecto = 16 / 9, tremor = 1) {
    const L = this.L;
    for (const [n, e] of this.objs) {
      if (!e) continue; const c = L.objetos[n], o = e.o;
      o.position.fromArray(c ? valor(c.pos, t, e.pos) : e.pos); o.scale.fromArray(c ? valor(c.esc, t, e.esc) : e.esc);
      const r = c ? valor(c.rot, t, e.rot) : e.rot; o.rotation.set(r[0], r[1], r[2]);
      const i = c ? indice(c.visto, t) : -1; o.visible = i < 0 ? e.visto : !!c.visto[i].v;
    }
    const q = L.rot.passo, ta = q ? Math.floor(t * q + 1e-6) / q : t; // corpo em poucos quadros por segundo, se o roteiro pedir
    for (const x of Object.values(this.atores)) {
      const a = x.a, pe = andar(a, ta), r = corpo(a, ta, pe, x.M, x.sem), i = indice(a.visto, t);
      x.raiz.visible = i < 0 ? a.base.oculto !== true : !!a.visto[i].v;
      x.raiz.position.fromArray(pe.pos); x.raiz.rotation.set(0, this.giro(a, ta), 0);
      x.incl.position.y = r.y || 0; x.incl.rotation.set(r.inclina?.[0] || 0, 0, r.inclina?.[1] || 0);
      for (const n in x.base) { const b = x.base[n], g = r[n]; x.partes[n].rotation.set(b.x + (g?.[0] || 0), b.y + (g?.[1] || 0), b.z + (g?.[2] || 0), b.order); }
    }
    for (const e of L.fazes) e.fn(curva(e.curva)(progresso(t, e.t0, e.dur)), t, this.ctx);
    this.raiz.updateMatrixWorld(true); if (this.naSala) this.cena.updateMatrixWorld();
    const cab = Object.values(this.atores).filter(x => x.a.olhares.length && x.partes.cabeca).map(x => [x, this.olhar(x, ta, indice(x.a.olhares, ta))]);
    for (const [x, [px, py]] of cab) { const c = x.partes.cabeca; c.rotation.x = c.rotation.x * .5 + px; c.rotation.y = c.rotation.y * .5 + py; c.updateMatrixWorld(true); }
    for (const [n, x] of Object.entries(this.luzes)) {
      const c = L.luzes[n]; let k = 1;
      for (const p of c.pisca) if (t >= p.t0 && t < p.t0 + p.dur) k *= 1 - p.forca * (ruido(t * 9, 5) + ruido(t * 23, 9) * .7 > .1 ? 1 : 0);
      x.l.intensity = valor(c.int, t, x.int) * k;
      if (c.cor.length || x.propria) { x.l.color.copy(x.cor); for (const e of c.cor) if (e.t0 <= t) x.l.color.lerp(new THREE.Color(e.v), curva(e.curva)(progresso(t, e.t0, e.dur))); }
      if (c.pos.length || x.propria) { const i = indice(c.pos, t), pv = i >= 0 && !Array.isArray(c.pos[i].v) ? this.ponto(c.pos[i].v, t).toArray() : valor(c.pos, t, x.pos); x.l.position.fromArray(pv); }
      if (x.l.target && x.propria) { const i = indice(c.alvo, t), v = i >= 0 ? c.alvo[i].v : x.alvo; if (v) x.l.target.position.copy(this.ponto(v, t)); }
    }
    this.raiz.updateMatrixWorld(true);
    this.poeCamera(t, aspecto, tremor);
  }
  vista(i, t) {
    const p = this.L.planos[i], k = curva(p.curva)(progresso(t, p.t0, p.dur)); let pos, olha, fov;
    const f0 = p.fov ?? 45; fov = f0 + ((p.fovAte ?? f0) - f0) * k;
    if (p.foca != null) {
      const at = this.atores[p.foca], c = this.ponto(p.foca, t), e = at ? null : this.obj(p.foca);
      const dist = (p.dist ?? (at ? 1.15 : (e?.raio || .4) / Math.sin(f0 * D / 2) * 1.15)) * (1 - (p.aproxima ?? 0) * k);
      const ry = at ? at.raiz.rotation.y : e ? new THREE.Euler().setFromQuaternion(e.o.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y : 0;
      const ang = ry + ((p.ang ?? 25) + (p.gira ?? 0) * k) * D, el = (p.cima ?? (at ? 2 : 18)) * D;
      pos = c.clone().add(V([Math.sin(ang) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(ang) * Math.cos(el) * dist])); olha = c;
    } else {
      const de = this.ponto(p.de, t);
      if (p.por) { const c = caminho([de, ...p.por.map(q => this.ponto(q, t)), ...(p.ate ? [this.ponto(p.ate, t)] : [])].map(v => v.toArray())); pos = V(c.em(c.total * k)); }
      else pos = p.ate ? de.lerp(this.ponto(p.ate, t), k) : de;
      olha = this.ponto(p.olha ?? p.olhaAte, t); if (p.olhaAte && p.olha) olha.lerp(this.ponto(p.olhaAte, t), k);
    }
    const m = new THREE.Matrix4().lookAt(pos, olha, new THREE.Vector3(0, 1, 0)), q = new THREE.Quaternion().setFromRotationMatrix(m);
    const rola = (p.rola ?? 0) + ((p.rolaAte ?? p.rola ?? 0) - (p.rola ?? 0)) * k; if (rola) q.multiply(new THREE.Quaternion().setFromAxisAngle(V([0, 0, 1]), rola * D));
    let mao = p.mao ?? 0;
    // passagem: vem do plano anterior sem corte
    const w = p.passagem && i > 0 ? curva('suave')(progresso(t, p.t0, p.passagem)) : 1;
    if (w < 1) { const a = this.vista(i - 1, t); pos = a.pos.lerp(pos, w); q.copy(a.q.slerp(q, w)); fov = a.fov + (fov - a.fov) * w; mao = a.mao + (mao - a.mao) * w; }
    return { pos, q, fov, mao };
  }
  poeCamera(t, aspecto, tremor) {
    const v = this.vista(Math.max(0, indice(this.L.planos, t)), t), c = this.camera; let bate = 0;
    for (const e of this.L.tremores) if (t >= e.t0 && t < e.t0 + e.dur) bate += e.forca * (1 - (t - e.t0) / e.dur) ** 2;
    c.position.copy(v.pos); c.quaternion.copy(v.q);
    const m = v.mao * tremor, b = bate * tremor;
    if (m || b) {
      const r = (s, a, z) => ruido(t * .8, s) * m * a + ruido(t * 9, s + 20) * b * z;
      c.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(r(1, .022, .035), r(2, .026, .035), r(3, .012, .02))));
      c.position.add(V([r(4, .03, .03), r(5, .025, .03), r(6, .02, .02)]));
    }
    // tela estreita: abre a lente para não perder quem está dos lados
    c.fov = 2 * Math.atan(Math.tan(v.fov * D / 2) * prende(1.6 / aspecto, 1, 2.3)) / D; c.aspect = aspecto; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  }
  /** Devolve o que era da sala e apaga o que era do filme. */
  desmonta() {
    if (this.naSala) this.cena.onBeforeRender = this.antes;
    for (const e of this.objs.values()) if (e) { e.o.position.fromArray(e.pos); e.o.rotation.set(...e.rot); e.o.scale.fromArray(e.esc); e.o.visible = e.visto; }
    for (const x of Object.values(this.luzes)) if (!x.propria) { x.l.intensity = x.int; x.l.color.copy(x.cor); x.l.position.fromArray(x.pos); } else x.l.dispose?.();
    this.raiz.removeFromParent();
    const usa = new Set(), marca = o => { if (o.geometry) usa.add(o.geometry); for (const m of [].concat(o.material || [])) { usa.add(m); for (const k in m) if (m[k]?.isTexture) usa.add(m[k]); } };
    this.motor?.cena?.traverse(marca);
    this.raiz.traverse(o => { if (o.geometry && !usa.has(o.geometry)) o.geometry.dispose(); for (const m of [].concat(o.material || [])) if (!usa.has(m)) { for (const k in m) if (m[k]?.isTexture && !usa.has(m[k])) m[k].dispose(); m.dispose(); } });
  }
}
