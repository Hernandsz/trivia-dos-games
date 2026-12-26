// avatar.js: o corpo dos amigos dentro do jogo.
//
// API:
//   criaAvatar({nome, cor}, {rotulos}?) -> avatar   rotulos: cena à parte onde fica a placa do nome (desenhada em resolução cheia)
//     avatar.grupo                 THREE.Group com a origem no chão, entre os pés
//     avatar.muda({nome, cor})     troca nome e cor sem recriar o resto
//     avatar.atualiza(dt, e, cam)  e = {x,y,z, rotY, olhar, agachado, lanterna, pose, vel}
//                                  rotY 0 olha para -Z (igual à câmera); olhar > 0 é para cima
//                                  pose: null | 'camera' | 'caderno' | 'mexendo'
//     avatar.maoLuz(vetor)         posição no mundo de onde sai a luz da lanterna
//     avatar.sombra(bool)          faz sombra ou não
//     avatar.presenca(0..1)        esmaece (pontilhado, sem recompilar material); abaixo de 0,6 some a sombra e o facho
//     avatar.dispoe()              libera a memória
//   corSegura(valor) -> THREE.Color  aceita '#rrggbb' ou número; o resto vira uma cor padrão
//
// O corpo inteiro é UMA malha com ossos (uma chamada de desenho por amigo), mais a placa do nome,
// o objeto na mão e o facho da lanterna quando aparecem.
import * as THREE from 'three';

export function corSegura(v) {
  const c = new THREE.Color(0xc9a15a);
  if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) c.set(v);
  else if (typeof v === 'string' && /^hsl\(\s*[\d.]{1,6}(deg)?[ ,]+[\d.]{1,6}%[ ,]+[\d.]{1,6}%\s*\)$/i.test(v)) {
    const [h, s, l] = v.match(/[\d.]+/g).map(Number); c.setHSL((h % 360) / 360, Math.min(s, 100) / 100, Math.min(l, 100) / 100);
  } else if (Number.isInteger(v) && v >= 0 && v <= 0xffffff) c.set(v);
  return c;
}

const PELE = 0xc99b7c, CABELO = 0x2b211c, CALCA = 0x2c3038, SAPATO = 0x17161a;
// ordem dos ossos
const Q = 0, T = 1, C = 2, BE = 3, AE = 4, BD = 5, AD = 6, XE = 7, KE = 8, XD = 9, KD = 10;
const OSSOS = [ // [pai, x, y, z] relativo ao pai
  [-1, 0, 0.9, 0], [Q, 0, 0.1, 0], [T, 0, 0.5, 0.01],
  [T, 0.215, 0.42, 0], [BE, 0, -0.27, 0], [T, -0.215, 0.42, 0], [BD, 0, -0.27, 0],
  [Q, 0.095, 0, 0], [XE, 0, -0.42, 0], [Q, -0.095, 0, 0], [XD, 0, -0.42, 0],
];

// junta várias formas simples numa geometria só, com cor por vértice e facetas marcadas
function junta(partes) {
  const pos = [], nor = [], cor = [], idx = [], pes = [], c = new THREE.Color();
  for (const [geo, tinta, m, osso] of partes) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m); g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal; c.set(tinta);
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); cor.push(c.r, c.g, c.b);
      if (osso !== undefined) { idx.push(osso, 0, 0, 0); pes.push(1, 0, 0, 0); }
    }
    if (g !== geo) g.dispose(); geo.dispose();
  }
  const s = new THREE.BufferGeometry();
  s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  s.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  s.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  if (idx.length) {
    s.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    s.setAttribute('skinWeight', new THREE.Float32BufferAttribute(pes, 4));
  }
  return s;
}
const mat = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const cil = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const bola = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const caixa = (x, y, z) => new THREE.BoxGeometry(x, y, z);

function corpo(cor) {
  const casaco = cor.clone().multiplyScalar(0.72), escuro = cor.clone().multiplyScalar(0.4), claro = cor.clone().lerp(new THREE.Color(0xffffff), 0.25);
  const p = [
    [cil(0.155, 0.17, 0.2), CALCA, mat(0, 0.92, 0, 1, 1, 0.72), Q],
    [cil(0.17, 0.2, 0.2), casaco, mat(0, 0.95, 0, 1, 1, 0.74), T],
    [cil(0.205, 0.165, 0.42), casaco, mat(0, 1.23, 0, 1, 1, 0.68), T],
    [cil(0.1, 0.205, 0.08), casaco, mat(0, 1.475, 0, 1, 1, 0.7), T],
    [cil(0.095, 0.115, 0.07), claro, mat(0, 1.5, 0.005, 1, 1, 0.95), T],
    [caixa(0.018, 0.5, 0.01), escuro, mat(0, 1.19, 0.137), T],
    [caixa(0.09, 0.012, 0.02), escuro, mat(0.09, 1.3, 0.128, 1, 1, 1, 0, 0.35, 0), T],
    [cil(0.052, 0.058, 0.1), PELE, mat(0, 1.53, 0.005), T],
    [bola(0.112, 2), PELE, mat(0, 1.655, 0.015, 0.92, 1.16, 1), C],
    [bola(0.12, 1), CABELO, mat(0, 1.702, -0.014, 0.98, 0.98, 1.02), C],
    [caixa(0.022, 0.035, 0.03), PELE, mat(0, 1.638, 0.125, 1, 1, 1, -0.25), C],
    [bola(0.0135, 1), 0x15110f, mat(0.038, 1.665, 0.113), C],
    [bola(0.0135, 1), 0x15110f, mat(-0.038, 1.665, 0.113), C],
    [caixa(0.036, 0.008, 0.012), CABELO, mat(0.039, 1.69, 0.116, 1, 1, 1, 0, 0, -0.08), C],
    [caixa(0.036, 0.008, 0.012), CABELO, mat(-0.039, 1.69, 0.116, 1, 1, 1, 0, 0, 0.08), C],
    [caixa(0.042, 0.007, 0.01), 0x8a5a4c, mat(0, 1.597, 0.113), C],
  ];
  for (const [s, b, a, x, k] of [[1, BE, AE, XE, KE], [-1, BD, AD, XD, KD]]) p.push(
    [bola(0.068, 1), casaco, mat(s * 0.215, 1.42, 0), b],
    [cil(0.062, 0.05, 0.27), casaco, mat(s * 0.215, 1.285, 0), b],
    [bola(0.05, 1), casaco, mat(s * 0.215, 1.15, 0), a],
    [cil(0.05, 0.043, 0.22), casaco, mat(s * 0.215, 1.04, 0), a],
    [cil(0.047, 0.047, 0.03), escuro, mat(s * 0.215, 0.935, 0), a],
    [bola(0.045, 1), PELE, mat(s * 0.215, 0.885, 0, 0.8, 1.2, 1), a],
    [cil(0.083, 0.062, 0.44), CALCA, mat(s * 0.095, 0.69, 0), x],
    [bola(0.061, 1), CALCA, mat(s * 0.095, 0.48, 0), k],
    [cil(0.06, 0.05, 0.4), CALCA, mat(s * 0.095, 0.28, 0), k],
    [caixa(0.095, 0.075, 0.24), SAPATO, mat(s * 0.095, 0.038, 0.045), k]);
  return junta(p);
}

function placa(nome, cor) {
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 112;
  const g = cv.getContext('2d'); let tam = 58;
  const txt = String(nome ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 20) || 'Amigo';
  do { g.font = `600 ${tam}px system-ui, "Segoe UI", sans-serif`; tam -= 4; } while (g.measureText(txt).width > 540 && tam > 30);
  const l = g.measureText(txt).width + 78, x = (640 - l) / 2;
  g.fillStyle = 'rgba(12,12,16,.68)'; g.beginPath(); g.roundRect(x, 14, l, 84, 42); g.fill();
  g.fillStyle = '#' + cor.getHexString(); g.beginPath(); g.arc(x + 36, 56, 12, 0, 7); g.fill();
  g.fillStyle = '#f4efe4'; g.textBaseline = 'middle'; g.fillText(txt, x + 58, 59);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const suave = (v, alvo, k, dt) => v + (alvo - v) * (1 - Math.exp(-k * dt));
const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));

let facho = null; // textura e geometria do facho, iguais para todos
function criaFacho() {
  if (!facho) {
    const g = new THREE.CylinderGeometry(0.03, 0.85, 3.2, 20, 6, true); g.translate(0, -1.6, 0);
    facho = { g, m: new THREE.ShaderMaterial({ // some nas bordas e com a distância, para parecer ar iluminado e não um cone de vidro
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 n; varying vec3 v; varying float k; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; k = 1. + position.y / 3.2; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec3 n; varying vec3 v; varying float k; void main(){ float d = length(v); float b = pow(abs(dot(normalize(n), v / d)), 2.5); gl_FragColor = vec4(vec3(1., .88, .66) * b * k * k * .045 * smoothstep(.3, 1.6, d), 1.); }' }) };
  }
  return new THREE.Mesh(facho.g, facho.m);
}

export function criaAvatar({ nome = 'Amigo', cor } = {}, { rotulos } = {}) {
  let tinta = corSegura(cor), rotulo = nome;
  const grupo = new THREE.Group(); grupo.name = 'avatar'; grupo.userData.motor = true;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, alphaHash: true });
  const ossos = OSSOS.map(([, x, y, z]) => { const b = new THREE.Bone(); b.position.set(x, y, z); return b; });
  OSSOS.forEach(([pai], i) => { if (pai >= 0) ossos[pai].add(ossos[i]); });
  const malha = new THREE.SkinnedMesh(corpo(tinta), material);
  malha.add(ossos[0]); malha.updateMatrixWorld(true); malha.bind(new THREE.Skeleton(ossos));
  malha.castShadow = true; malha.receiveShadow = true;
  malha.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.35);
  malha.boundingBox = new THREE.Box3(new THREE.Vector3(-0.8, 0, -0.8), new THREE.Vector3(0.8, 2, 0.8));
  malha.raycast = () => {};
  grupo.add(malha);

  // objetos da mão, criados quando aparecem pela primeira vez
  const props = {};
  const faz = {
    camera: () => [ossos[C], junta([
      [caixa(0.17, 0.105, 0.075), 0x26262b, mat(0, 0.115, 0.2)], [caixa(0.172, 0.03, 0.077), 0x9b8f7a, mat(0, 0.158, 0.2)],
      [cil(0.038, 0.042, 0.07, 14), 0x121216, mat(0, 0.108, 0.262, 1, 1, 1, Math.PI / 2)], [cil(0.03, 0.03, 0.072, 14), 0x3f5a78, mat(0, 0.108, 0.264, 1, 1, 1, Math.PI / 2)],
      [caixa(0.04, 0.025, 0.02), 0xe9dfc2, mat(0.055, 0.158, 0.24)]])],
    caderno: () => [ossos[T], junta([
      [caixa(0.29, 0.018, 0.2), 0x5a2f24, mat(0, 0.17, 0.35, 1, 1, 1, 0.5)], [caixa(0.27, 0.02, 0.185), 0xe8dcc0, mat(0, 0.175, 0.351, 1, 1, 1, 0.5)],
      [caixa(0.006, 0.024, 0.188), 0x7d6a50, mat(0, 0.175, 0.351, 1, 1, 1, 0.5)]])],
    lanterna: () => [ossos[AD], junta([
      [cil(0.02, 0.02, 0.15, 10), 0x2a2a30, mat(0, -0.31, 0)], [cil(0.022, 0.036, 0.05, 12), 0x3c3c44, mat(0, -0.405, 0)], [cil(0.031, 0.031, 0.008, 12), 0xfff0c4, mat(0, -0.431, 0)]])],
  };
  function prop(q, sim) {
    if (sim && !props[q]) { const [osso, g] = faz[q](); const m = props[q] = new THREE.Mesh(g, material); m.raycast = () => {}; osso.add(m); }
    if (props[q]) props[q].visible = sim;
  }
  const cone = criaFacho(); cone.raycast = () => {}; cone.visible = false; cone.renderOrder = 5; cone.userData.semFoto = false; grupo.add(cone);
  const letreiro = new THREE.Sprite(new THREE.SpriteMaterial({ map: placa(rotulo, tinta), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  letreiro.raycast = () => {}; letreiro.renderOrder = 6; letreiro.userData.semFoto = true; (rotulos || grupo).add(letreiro);

  let tempo = Math.random() * 9, fase = 0, agacha = 0, passo = 0, yaw = null, ultimaPose = {}, pres = 1, faz_sombra = true;
  const v = new THREE.Vector3(), poses = Array.from({ length: 11 }, () => new THREE.Vector3());
  const poe = (i, x, y = 0, z = 0) => poses[i].set(x, y, z);

  return {
    grupo, letreiro,
    muda({ nome: n, cor: c }) {
      const nova = corSegura(c);
      if (n === rotulo && nova.equals(tinta)) return;
      if (!nova.equals(tinta)) { malha.geometry.dispose(); malha.geometry = corpo(nova); }
      rotulo = n; tinta = nova; letreiro.material.map.dispose(); letreiro.material.map = placa(n, nova);
    },
    atualiza(dt, e, cam) {
      tempo += dt; ultimaPose = e;
      grupo.position.set(e.x, e.y, e.z);
      const vel = Math.min(e.vel || 0, 6);
      agacha = suave(agacha, e.agachado ? 1 : 0, 10, dt); passo = suave(passo, Math.min(vel / 2.6, 1.35), 9, dt); fase += vel * dt * 2.75;
      // o corpo acompanha a cabeça com atraso, como gente de verdade
      const alvo = e.rotY + Math.PI; if (yaw === null) yaw = alvo;
      let dif = angulo(alvo - yaw);
      if (vel > 0.3 || e.pose) yaw += dif * (1 - Math.exp(-9 * dt)); else if (Math.abs(dif) > 0.8) yaw += dif * (1 - Math.exp(-6 * dt));
      dif = angulo(alvo - yaw); if (Math.abs(dif) > 1.15) { yaw = alvo - Math.sign(dif) * 1.15; dif = Math.sign(dif) * 1.15; }
      malha.rotation.y = yaw;
      const s = Math.sin(fase), a = passo * (1 - agacha * 0.45), resp = Math.sin(tempo * 1.7) * 0.012, olhar = e.olhar;
      poe(Q, 0, s * 0.05 * a);
      poe(T, 0.03 * a + agacha * 0.42 - olhar * 0.12 + resp, -s * 0.09 * a + dif * 0.25);
      poe(C, -olhar * 0.8 - agacha * 0.36 - resp, dif * 0.75);
      poe(XE, -s * 0.55 * a - agacha * 1.15); poe(XD, s * 0.55 * a - agacha * 1.15);
      poe(KE, Math.max(0, Math.cos(fase)) * 0.8 * a + agacha * 1.95 + 0.04); poe(KD, Math.max(0, -Math.cos(fase)) * 0.8 * a + agacha * 1.95 + 0.04);
      poe(BE, s * 0.45 * a - agacha * 0.3 + resp, 0, 0.09); poe(AE, -0.2 - 0.35 * a - agacha * 0.4);
      poe(BD, -s * 0.45 * a - agacha * 0.3 + resp, 0, -0.09); poe(AD, -0.2 - 0.35 * a - agacha * 0.4);
      if (e.pose === 'camera') { poe(BE, -1.05 - olhar * 0.75, 0, -0.12); poe(AE, -1.42, 0, -0.5); poe(BD, -1.05 - olhar * 0.75, 0, 0.12); poe(AD, -1.42, 0, 0.5); }
      else if (e.pose === 'caderno') {
        const r = Math.sin(tempo * 7) * 0.05 * (Math.sin(tempo * 0.9) > -0.3 ? 1 : 0);
        poe(BE, -0.5, 0, 0.02); poe(AE, -0.95, 0, -0.5); poe(BD, -0.62 + r, 0, -0.02); poe(AD, -0.9, r * 2, 0.62); poses[C].x += 0.3;
      } else if (e.pose === 'mexendo') { const r = Math.sin(tempo * 3.3) * 0.08; poe(BE, -0.85 + r, 0, 0); poe(AE, -0.65, 0, -0.18); poe(BD, -0.85 - r, 0, 0); poe(AD, -0.65, 0, 0.18); }
      else if (e.lanterna) { poe(BD, -0.62 - olhar * 0.55, 0, -0.04); poe(AD, -0.9 - olhar * 0.35, 0, 0.12); }
      for (let i = 0; i < 11; i++) { const r = ossos[i].rotation, p = poses[i]; r.x = suave(r.x, p.x, 16, dt); r.y = suave(r.y, p.y, 16, dt); r.z = suave(r.z, p.z, 16, dt); }
      ossos[Q].position.y = 0.9 - agacha * 0.4 + Math.abs(Math.cos(fase)) * 0.025 * a - 0.012 * a; ossos[Q].position.z = -agacha * 0.1;
      const luz = !!e.lanterna;
      prop('camera', e.pose === 'camera'); prop('caderno', e.pose === 'caderno'); prop('lanterna', luz && !e.pose);
      cone.visible = luz && pres > 0.6;
      if (luz) { this.maoLuz(v); grupo.worldToLocal(v); cone.position.copy(v); cone.rotation.set(Math.PI / 2 + olhar, e.rotY, 0, 'YXZ'); }
      letreiro.position.set(0, 2.02 - agacha * 0.5, 0); if (rotulos) letreiro.position.add(grupo.position);
      if (cam) {
        const d = cam.position.distanceTo(v.set(e.x, e.y + 1.9, e.z)), k = THREE.MathUtils.clamp(d * 0.21, 0.56, 1.9);
        letreiro.scale.set(k, k * 112 / 640, 1); letreiro.material.opacity = THREE.MathUtils.clamp((d - 0.5) * 1.6, 0, 1) * pres;
      }
    },
    sombra(sim) { faz_sombra = sim; malha.castShadow = sim && pres > 0.6; },
    presenca(v) { pres = THREE.MathUtils.clamp(v, 0, 1); material.opacity = pres; malha.castShadow = faz_sombra && pres > 0.6; },
    maoLuz(alvo) {
      const r = ultimaPose.rotY || 0, fx = -Math.sin(r), fz = -Math.cos(r);
      return alvo.set(grupo.position.x + fx * 0.48 - fz * 0.2, grupo.position.y + 1.2 - agacha * 0.5 + (ultimaPose.olhar || 0) * 0.2, grupo.position.z + fz * 0.48 + fx * 0.2);
    },
    dispoe() {
      grupo.removeFromParent(); letreiro.removeFromParent(); malha.geometry.dispose(); malha.skeleton.dispose(); material.dispose();
      for (const q in props) props[q].geometry.dispose();
      letreiro.material.map.dispose(); letreiro.material.dispose();
    },
  };
}
