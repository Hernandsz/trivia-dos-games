// Boneco reserva, usado só se pecas.pessoa não existir. Mesmas juntas pedidas à biblioteca de peças.
import * as THREE from 'three';
export function boneco({ roupa = '#4a5568', calca = '#2d3038', pele = '#c99b7a', cabelo = '#2a1d16', altura = 1.72 } = {}) {
  const m = c => new THREE.MeshStandardMaterial({ color: c, roughness: .85 }), R = m(roupa), C = m(calca), P = m(pele), H = m(cabelo), S = m('#15151a');
  const raiz = new THREE.Group(), partes = {};
  const junta = (n, pai, x, y, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.name = n; pai.add(g); partes[n] = g; return g; };
  const bloco = (pai, geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
  const tr = junta('tronco', raiz, 0, .92);
  const peito = bloco(tr, cap(.155, .26), R, 0, .27, 0); peito.scale.set(1.22, 1, .78);
  const ca = junta('cabeca', tr, 0, .56);
  bloco(ca, new THREE.CylinderGeometry(.05, .06, .1, 10), P, 0, 0, 0);
  bloco(ca, new THREE.SphereGeometry(.115, 18, 14), P, 0, .14, 0).scale.set(.88, 1.1, 1);
  bloco(ca, new THREE.SphereGeometry(.122, 18, 10, 0, 7, 0, 1.75), H, 0, .165, -.018).scale.set(.92, 1.08, 1);
  bloco(ca, new THREE.BoxGeometry(.022, .04, .03), P, 0, .125, .115);
  for (const l of [1, -1]) {
    bloco(ca, new THREE.SphereGeometry(.013, 8, 8), S, .04 * l, .155, .1);
    const q = l > 0 ? 'E' : 'D', b = junta('braco' + q, tr, .215 * l, .46); bloco(b, cap(.048, .2), R, 0, -.13, 0);
    const a = junta('antebraco' + q, b, 0, -.28); bloco(a, cap(.04, .18), R, 0, -.11, 0);
    bloco(junta('mao' + q, a, 0, -.26), new THREE.SphereGeometry(.045, 10, 8), P, 0, -.02, 0);
    const p = junta('perna' + q, raiz, .09 * l, .9); bloco(p, cap(.07, .3), C, 0, -.2, 0);
    const n = junta('canela' + q, p, 0, -.43); bloco(n, cap(.055, .3), C, 0, -.2, 0);
    bloco(n, new THREE.BoxGeometry(.1, .07, .24), S, 0, -.435, .045);
  }
  raiz.scale.setScalar(altura / 1.75); raiz.userData = { partes, tam: { x: .55, y: altura, z: .35 } };
  return raiz;
}
