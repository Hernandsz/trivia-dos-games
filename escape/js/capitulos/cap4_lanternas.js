// cap4_lanternas.js: no escuro do capítulo 4 (depois da queda, antes da energia) a lanterna de cada um morre, e há seis
// espalhadas pela sala. Chaves: c4.lant.1 a c4.lant.6 = id de quem está com ela, ou null. Sem história aqui.
import * as THREE from 'three';
import * as pecas from '../pecas/index.js';

const N = [1, 2, 3, 4, 5, 6], VAO = 5000; // VAO: revezamento em ms, para nunca falharem todas juntas
const FALA = {
  morreu: 'A sua lanterna também morreu. Há outras por aqui: procurem o ponto de luz.', pega: 'Pegar a lanterna',
  pegou: 'Lanterna velha, de mau contato. Se apagar sozinha, dê um tapa nela.', outro: 'Alguém pegou essa lanterna primeiro.', falha: '[a lanterna falha]'
};
const escuro = E => !!E.get('c4.queda') && !E.get('c4.energia');

export function regrasLanternas(R) {
  const aqui = E => new Set(E.jogadores().map(j => j.id));
  // Uma por pessoa; a de quem saiu da sala conta como livre. O anfitrião roda uma ação por vez: o primeiro leva.
  R('lant.pega', (d, E, de) => {
    const n = Number(d.n); if (de == null || !N.includes(n) || !escuro(E) || N.some(m => E.get('c4.lant.' + m) === de)) return;
    const dono = E.get('c4.lant.' + n); if (dono && aqui(E).has(dono)) return; E.set('c4.lant.' + n, de);
  });
  R('lant.limpa', (d, E) => { const q = aqui(E); for (const n of N) { const k = 'c4.lant.' + n, dono = E.get(k); if (dono && !q.has(dono)) E.set(k, null); } });
}

/** lugares: 6 vezes [x, y, z, rot]; luz: PointLight do capítulo que fica livre no escuro e ilumina a primeira lanterna */
export function lanternas({ motor, estado, ui, rede }, a, { lugares, solto, luz }) {
  const dono = n => estado.get('c4.lant.' + n) || null, eu = () => rede?.eu, casa = luz.position.clone(), cor = luz.color.clone(), corL = new THREE.Color('#ffc986');
  const objs = N.map((n, i) => {
    const o = pecas.lanterna({ cor: ['#5b6158', '#6a4a36', '#3f5561', '#5b6158', '#6b6248', '#4a5058'][i], semente: n }), l = o.userData.partes.luz;
    l.parent.remove(l); pecas.junta(o); o.scale.setScalar(1.35); solto(o, 'c4_lant' + n, ...lugares[i]); return o;
  });
  // os seis pontos de luz saem num desenho só
  const brilho = new THREE.InstancedMesh(new THREE.SphereGeometry(.026, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd9a0', fog: false }), 6), m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  brilho.frustumCulled = false; brilho.raycast = () => {}; solto(brilho, 'c4_brilhos', 0, 0, 0, 0);
  let minha = 0, sem = false, prox = 0, livreHa = 0, falha = null, vigia = 0;
  const sorteia = (de, ate) => de + Math.random() * (ate - de);
  const acaba = () => { if (!falha) return; falha = null; motor.lanterna = true; prox = estado.agora() + sorteia(30000, 60000); };
  function aplica(ini) {
    const antes = sem, tinha = minha; sem = escuro(estado); minha = sem ? N.find(n => dono(n) === eu()) || 0 : 0;
    if (falha && !minha) { falha = null; motor.lanterna = true; }
    motor.temLanterna = !sem || !!minha;
    objs.forEach((o, i) => { o.visible = !dono(i + 1); o.updateWorldMatrix(true, false); p.set(0, .026, .1).applyMatrix4(o.matrixWorld); s.setScalar(sem && o.visible ? (i ? .62 : 1) : 0); brilho.setMatrixAt(i, m4.compose(p, q, s)); });
    brilho.instanceMatrix.needsUpdate = true; brilho.visible = sem;
    luz.position.copy(sem ? objs[0].position : casa); luz.color.copy(sem ? corL : cor); if (sem) luz.position.y += .3; else if (antes) luz.intensity = 0;
    if (sem && !antes && !minha) { if (!ini) a.toca('lanterna', { vol: .7 }); a.depois(ini ? 1500 : 3600, () => { if (sem && !minha) ui.legenda(null, FALA.morreu, 6000); }); }
    if (minha && !tinha) { motor.lanterna = true; livreHa = 0; prox = estado.agora() + sorteia(30000, 58000); if (!ini) { a.toca('lanterna', { vol: .8 }); ui.aviso(FALA.pegou, 5500); } }
    if (tinha && !minha && sem) ui.aviso(FALA.outro, 3500);
  }
  objs.forEach((o, i) => motor.interage(o, { texto: () => sem && !minha ? FALA.pega : null, dist: 2.4, usa: () => { estado.acao('c4.lant.pega', { n: i + 1 }); } }));
  for (const k of ['c4.queda', 'c4.energia', ...N.map(n => 'c4.lant.' + n)]) a.on(k, (v, x, _, ini) => aplica(ini)); aplica(true);
  // F no meio da falha é o tapa: volta na hora (o motor já trocou o estado dela quando isto roda)
  motor.on('acao:lanterna', () => { if (falha) acaba(); });
  const calmo = () => !motor.focado && !motor.inspecionando && !motor.jogador.travado && !motor.jogador.pose && !document.hidden && !estado.get('filme.atual');
  const minhaVez = t => { const c = N.filter(dono); return c.length < 2 || (Math.floor(t / VAO) % 2 === c.indexOf(minha) % 2 && t % VAO < 600); };
  return {
    quadro(dt) {
      if (!sem) return; luz.intensity = objs[0].visible ? 1.5 : 0;
      if ((vigia -= dt) <= 0) { vigia = 2; const l = rede?.jogadores?.(); if (l?.length) { const t = new Set(l.map(j => j.id)); if (N.some(n => dono(n) && !t.has(dono(n)))) estado.acao('c4.lant.limpa', {}); } }
      if (!minha) return; const ok = calmo();
      if (falha) { // apaga, volta por meio segundo e apaga de vez: nunca mais de três trocas por segundo
        if (!ok) return acaba(); falha.t += dt; const { t, ini, fim } = falha, liga = t >= ini - .6 && t < ini;
        if (t >= fim) { a.toca('lanterna', { vol: .5 }); return acaba(); }
        if (ini && motor.lanterna !== liga) { motor.lanterna = liga; a.toca('lanterna', { vol: .35 }); } return;
      }
      livreHa = ok && motor.lanterna ? livreHa + dt : 0; const t = estado.agora(); if (livreHa < 3 || t < prox || !minhaVez(t)) return;
      const ini = motor.ajustes?.reduzTremor ? 0 : 1.1; falha = { t: 0, ini, fim: ini + sorteia(1.5, 3) }; motor.lanterna = false; a.toca('lanterna', { vol: .5 }); ui.legenda(null, FALA.falha, 2200);
    },
    desmonta() { if (falha) motor.lanterna = true; falha = null; motor.temLanterna = true; }
  };
}
