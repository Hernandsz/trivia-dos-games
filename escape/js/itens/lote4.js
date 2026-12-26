// lote4.js: 12 itens de sala, cristaleira, estúdio e lazer. Todos são brincadeira: nenhum traz pista.
//
// Cada item nasce de `item(def, efeito, anima?)`. O estado passageiro (só imagem) mora em grupo.userData.l4.
// - usa() roda em todos os jogadores. O resultado depende só da vez (`n`), então todos veem a mesma coisa.
// - quadro(dt) anda a animação. Só se mexe em peças de DENTRO do grupo: posição e rotação do grupo são da base.
// - Nada de melodia: os instrumentos fazem um ruído só, desafinado, para nunca parecer pista sonora.
import * as THREE from 'three';

const PI = Math.PI, seno = Math.sin, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), macio = k => { k = lim(k); return k * k * (3 - 2 * k); };
const entre = (t, a, b) => macio((t - a) / (b - a));
const pulso = (t, a, b, c, d) => entre(t, a, b) - entre(t, c, d);
const mix = (a, b, k) => a + (b - a) * k;
const vai = (v, alvo, k, dt) => v + (alvo - v) * (1 - Math.exp(-k * dt));
const acaso = s => { const x = seno(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }; // igual em todos os computadores
const T1 = V(), T2 = V(), T3 = V(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), CIMA = V(0, 1, 0), FRENTE = V(0, 0, 1);

// ─── LIGAÇÃO com base.js ─────────────────────────────────────────────────────────────────
const corpoDe = i => { for (const o of [i, i?.obj, i?.grupo, i?.objeto, i?.modelo, i?.malha, i?.g]) if (o?.isObject3D) { let r = null; o.traverse(q => { if (!r && q.userData.l4) r = q; }); if (r) return r; } return null; };

// ─── fala, som e pedacinhos ──────────────────────────────────────────────────────────────
const longe = (ctx, g) => { const c = ctx?.motor?.camera; return c && g ? g.getWorldPosition(T1).distanceTo(c.getWorldPosition(T2)) : 0; };
const nomeDe = (ctx, id) => String(ctx?.rede?.jogadores?.()?.find?.(j => j.id === id)?.nome || 'Alguém').slice(0, 24);
let chiado = null;
/** som curto: `f` são as frequências por onde ele passa em `d` segundos; `ruido` troca o tom por chiado filtrado; lfo [vezes por s, fundo, 'f'|'v'] */
function som(ctx, g, { f = [440], d = .2, tipo = 'triangle', vol = .1, ruido = false, q = 2, lfo = null, em = 0, ataque = .01, solta = .4 }) {
  try {
    const a = ctx?.audio, c = a?.ctx; if (!c || !a.liberado || !a.bus?.d3 || document.hidden || longe(ctx, g) > 20) return;
    const t = c.currentTime + em, v = c.createGain(), nos = [v]; let fonte, par;
    if (ruido) {
      if (chiado?.sampleRate !== c.sampleRate) { chiado = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const x = chiado.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
      fonte = c.createBufferSource(); fonte.buffer = chiado; fonte.loop = true; const fi = c.createBiquadFilter(); fi.type = 'bandpass'; fi.Q.value = q; par = fi.frequency; fonte.connect(fi); fi.connect(v); nos.push(fi);
    } else { fonte = c.createOscillator(); fonte.type = tipo; par = fonte.frequency; fonte.connect(v); }
    par.setValueAtTime(f[0], t); f.forEach((h, i) => { if (i) par.exponentialRampToValueAtTime(Math.max(20, h), t + d * i / (f.length - 1)); });
    const sobe = Math.min(ataque, d * .5); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + sobe); v.gain.setValueAtTime(vol, t + Math.max(sobe, d * (1 - solta))); v.gain.linearRampToValueAtTime(0, t + d);
    if (lfo) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = lfo[0]; k.gain.value = lfo[1] * (lfo[2] === 'v' ? vol : 1); l.connect(k); k.connect(lfo[2] === 'v' ? v.gain : par); l.start(t); l.stop(t + d); nos.push(k); }
    const p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 1.6; p.rolloffFactor = 1.25; p.maxDistance = 60; nos.push(p);
    g.getWorldPosition(T1); if (p.positionX) { p.positionX.value = T1.x; p.positionY.value = T1.y; p.positionZ.value = T1.z; } else p.setPosition(T1.x, T1.y, T1.z);
    v.connect(p); p.connect(a.bus.d3); fonte.start(t); fonte.stop(t + d + .02); fonte.onended = () => nos.forEach(n => { try { n.disconnect(); } catch { /* já solto */ } });
  } catch { /* som nunca derruba a brincadeira */ }
}
const naSala = ctx => ctx?.motor?.sala?.add ? ctx.motor.sala : ctx?.sala?.add ? ctx.sala : ctx?.motor?.cena;
const D3 = new THREE.Object3D();
/** cacos, poeira e papel picado: uma malha só, criada quando precisa */
class Pedacos {
  constructor(max, geo, { grav = 9.8, arrasto = .2, vida = 5 } = {}) { Object.assign(this, { max, geo, grav, arrasto, vida, l: [], i: 0, m: null }); }
  solta(ctx, p, v, cor, esc = 1) {
    if (!this.m) { this.m = new THREE.InstancedMesh(this.geo(), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true }), this.max); this.m.name = 'pedacos'; this.m.frustumCulled = false; this.m.raycast = () => {}; this.m.userData.semRaio = true; D3.scale.setScalar(0); D3.updateMatrix(); for (let i = 0; i < this.max; i++) { this.m.setMatrixAt(i, D3.matrix); this.m.setColorAt(i, new THREE.Color(1, 1, 1)); } }
    if (!this.m.parent) naSala(ctx)?.add(this.m);
    const i = this.i++ % this.max, chao = ctx?.motor?.jogador?.pos?.y ?? 0; this.l[i] = { p: p.clone(), v: v.clone(), a: i * 1.7, w: 5 + i % 7, t: 0, esc, chao: Math.min(chao, p.y) + .004 }; this.m.setColorAt(i, new THREE.Color(cor)); this.m.instanceColor.needsUpdate = true;
  }
  anda(dt) {
    if (!this.m?.parent) return; let vivo = false;
    this.l.forEach((q, i) => { if (!q) return; vivo = true; q.t += dt; const pousou = q.p.y <= q.chao;
      if (!pousou) { q.v.y -= this.grav * dt; q.v.multiplyScalar(Math.exp(-this.arrasto * dt)); q.p.addScaledVector(q.v, dt); q.a += q.w * dt; if (q.p.y < q.chao) q.p.y = q.chao; }
      D3.position.copy(q.p); D3.rotation.set(pousou ? -PI / 2 : q.a, 0, q.a * .6); D3.scale.setScalar(q.esc * lim((this.vida - q.t) * 2)); D3.updateMatrix(); this.m.setMatrixAt(i, D3.matrix); if (q.t > this.vida) this.l[i] = null; });
    if (vivo) this.m.instanceMatrix.needsUpdate = true; else this.m.removeFromParent();
  }
}
const quadrado = (a, b = a) => () => new THREE.PlaneGeometry(a, b);

// ─── desenho em canvas ───────────────────────────────────────────────────────────────────
const tela = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c._pix = true; fn(c.getContext('2d'), w, h); return c; };
const suja = (x, w, h, s, n = 70) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${acaso(s + i) < .6 ? '38,26,14' : '120,100,64'},${.06 + acaso(s + i * 3) * .16})`; const e = 1 + acaso(s + i * 7) * 4 | 0; x.fillRect(acaso(s + i * 11) * w | 0, acaso(s + i * 13) * h | 0, e, e); } };
const bola = (x, a, b, r, cor, sy = 1) => { x.fillStyle = cor; x.beginPath(); x.ellipse(a, b, r, r * sy, 0, 0, 7); x.fill(); };
const risco = (x, cor, e, ...p) => { x.strokeStyle = cor; x.lineWidth = e; x.lineCap = 'round'; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };

// ─── fábrica ─────────────────────────────────────────────────────────────────────────────
/** `pronto(p, n, s)`: deixa o modelo como fica depois de n usos, sem animar. Quem tem `pronto` guarda a conta no estado do grupo. */
function item({ modelo, pronto, ...def }, efeito, sempre) {
  let atual = null, ctxAtual = null;
  return {
    peso: 'leve', ...def, ...(pronto && { estado: { n: 0 },
      aoMudar(ctx, it, e, inicial) { // a conta vem do grupo: quem entrou depois continua de onde os outros pararam
        const n = Number.isInteger(e?.n) && e.n > 0 ? e.n : 0, s = corpoDe(it)?.userData.l4; if (!s) return;
        if (!n || inicial) { it.usos = n; s.cena = null; s.fila.length = 0; pronto(s.partes, n, s); } else it.usos = Math.max(it.usos || 0, n);
      } }),
    cria(pecas, T) {
      const g = modelo(pecas, T || THREE); g.userData.l4 = { t: 0, n: 0, fila: [], cena: null, partes: g.userData.partes, pecas };
      g.userData.tam = { ...def.tam }; g.name = def.id; atual = g; return g;
    },
    usa(ctx, it, info = {}) {
      const g = corpoDe(it) || atual, s = g?.userData.l4; if (!s) return; ctxAtual = ctx || ctxAtual; ctx = ctxAtual;
      s.n = (Number.isInteger(info?.n) && info.n >= 0 ? info.n : s.n) + 1;
      const quem = info?.quem?.id ?? info?.quem ?? null, eu = info?.eu ?? (quem == null || quem === ctx?.rede?.eu);
      const c = s.cena; s.cena = null; s.fila.length = 0; c?.fim?.();
      if (pronto && eu) ctx.muda?.({ n: s.n });
      efeito({
        ctx, g, s, p: s.partes, n: s.n - 1, quem, eu, nome: nomeDe(ctx, quem), pecas: s.pecas,
        pensa: (t, ms) => { if (eu) ctx?.ui?.legenda?.(null, t, ms); },                              // só quem mexeu
        conta: (t, ms) => { if (longe(ctx, g) < 7) ctx?.ui?.legenda?.(null, t, ms); },               // todos por perto
        toca: (nome, o) => ctx?.audio?.toca?.(nome, { pos: g.getWorldPosition(V()), ...o }), som: o => som(ctx, g, o),
        em: (seg, fn) => s.fila.push({ em: s.t + seg, fn }),
        // fn(t) por `dur` segundos; fim() devolve ao repouso, inclusive se for interrompida
        anima: (dur, fn, fim) => { s.cena = { ini: s.t, dur, fn, fim }; fn(0, 0); },
      });
    },
    quadro(dt, it, ctx) {
      const g = corpoDe(it) || atual, s = g?.userData.l4; if (!s) return; if (ctx?.motor) ctxAtual = ctx; dt = lim(dt || 0, 0, .05); s.t += dt;
      if (s.fila.length) { const f = s.fila; s.fila = []; for (const e of f) if (s.t >= e.em) e.fn(); else s.fila.push(e); }
      const c = s.cena; if (c) { const t = s.t - c.ini; if (t >= c.dur) { s.cena = null; c.fim?.(); } else c.fn(t, dt); }
      sempre?.({ ctx: ctxAtual, g, s, p: s.partes, dt });
    },
  };
}
const zera = (...l) => { for (const o of l) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); } };

// ═══ 1. gaita: cada sopro é um acidente ══════════════════════════════════════════════════
const poeira = new Pedacos(24, quadrado(.007), { grav: .5, arrasto: 2.6, vida: 2.2 });
const gaita = item({
  id: 'l4_gaita', nome: 'Gaita velha', desc: 'Tem farelo dentro dos furos.',
  lugares: ['sala', 'estudio'], tam: { x: .15, y: .034, z: .04 }, verbo: 'Soprar', pausa: 900, pronto() {},
  modelo(p) {
    const o = new p.Obra('gaita', { semente: 41, ao: false });
    o.cx('madeira', '#6d2a22', .132, .012, .032, 0, .011, 0, { ch: .002 });
    for (let i = 0; i < 9; i++) o.cx('fosco', '#120c09', .0085, .0075, .003, -.052 + i * .013, .0132, .0152, { ch: 0 });
    for (const l of [-1, 1]) { o.cx('cromado', '#8f8c80', .009, .024, .035, l * .069, .005, 0, { ch: .003 }); o.cil('latao', '#8a7440', .003, .027, l * .069, .0035, 0, { seg: 6 }); }
    for (const [nome, y, l] of [['cima', .023, 1], ['baixo', .011, -1]]) { const c = o.parte(nome, 0, y, 0); c.cx('cromado', '#a19d8f', .126, .009, .034, 0, l > 0 ? 0 : -.009, -.001, { topo: l > 0 ? [.96, .62] : 1, ch: .002 }); if (l > 0) { c.cx('ferrugem', '#6f4127', .03, .0006, .012, .035, .009, 0, { ch: 0 }); c.cx('fosco', '#4c4a43', .05, .0006, .009, -.02, .009, 0, { ch: 0 }); } }
    const t = o.parte('traca', 0, .017, -.02); t.cx('tecido', '#6e604a', .004, .004, .016, 0, -.002, 0, { ch: .001 });
    for (const l of [-1, 1]) { const a = t.parte(l < 0 ? 'asaE' : 'asaD', 0, .002, 0); a.ext('dupla', '#a39473', [[0, -.007], [l * .017, -.011], [l * .014, .004], [0, .006]], .0008, 0, 0, 0, { rx: PI / 2 }); }
    const g = o.fim(); g.userData.partes.traca.visible = false; return g;
  },
}, ({ ctx, g, p, n, som, pensa, conta, anima }) => {
  const k = n % 4, base = [233, 251, 219, 262][k], ruim = [[1, 1.07, 1.52], [1, 1.43, 1.95], [.94, 1.02, 1.09], [1, 1.36, 2.13]][k], d = [1, 1.3, .7, 1.5][k];
  for (const m of ruim) som({ f: [base * m * .93, base * m, base * m * (k === 2 ? 1.02 : .8)], d, tipo: 'sawtooth', vol: .035, lfo: [7 + k * 3, .35, 'v'], ataque: .08 });
  som({ ruido: true, f: [1500, 2600, 900], q: .8, d: d + .35, vol: .035, ataque: .1 });
  const sai = g.localToWorld(V(0, .017, -.022)), r = g.localToWorld(V(0, .06, -.22)).sub(sai); for (let i = 0; i < 9; i++) poeira.solta(ctx, sai, r.clone().multiplyScalar(1 + acaso(i + n)).add(V(acaso(i) - .5, acaso(i + 5) * .4, acaso(i + 9) - .5).multiplyScalar(.5)), '#9a8b6c');
  const mora = n === 3; if (mora) { conta('Saiu uma traça de dentro da gaita.'); }
  else pensa(['Credo, que gosto de moeda.', 'Isso não tem uma nota que preste.', 'Engoli pó.', 'Eu botei a boca onde morava uma traça.'][k]);
  p.traca.visible = mora;
  anima(mora ? 5.5 : d + .3, t => {
    const v = lim((d - t) * 5) * .0012 * seno(t * 95); p.cima.position.y = Math.abs(v); p.baixo.position.y = -Math.abs(v);
    if (mora) { const a = t * 2.6, raio = Math.min(.24, t * .12); p.traca.position.set(seno(a) * raio, t * .19 + seno(t * 9) * .015, -t * .05 - Math.cos(a) * raio); p.traca.rotation.y = a; const b = seno(t * 42) * .95; p.asaE.rotation.z = -b; p.asaD.rotation.z = b; p.traca.scale.setScalar(lim((5.5 - t) * 1.5)); }
  }, () => { zera(p.cima, p.baixo, p.traca, p.asaE, p.asaD); p.traca.visible = false; });
}, ({ dt }) => poeira.anda(dt));

// ═══ 2. vidente de bolso: uma cara de poucos amigos no fundo do líquido ═══════════════════
const humor = [
  x => { risco(x, '#d9c9e8', 3, 14, 26, 26, 26); risco(x, '#d9c9e8', 3, 38, 26, 50, 26); bola(x, 21, 30, 3, '#d9c9e8'); bola(x, 43, 30, 3, '#d9c9e8'); risco(x, '#d9c9e8', 3, 24, 46, 40, 46); },          // tédio
  x => { bola(x, 20, 27, 7, '#d9c9e8'); bola(x, 44, 27, 7, '#d9c9e8'); bola(x, 20, 23, 3, '#241433'); bola(x, 44, 23, 3, '#241433'); risco(x, '#d9c9e8', 3, 22, 48, 32, 44, 42, 48); },                  // olho revirado
  x => { risco(x, '#d9c9e8', 4, 12, 18, 27, 25); risco(x, '#d9c9e8', 4, 52, 18, 37, 25); bola(x, 21, 30, 4, '#d9c9e8'); bola(x, 43, 30, 4, '#d9c9e8'); risco(x, '#d9c9e8', 4, 20, 50, 26, 44, 38, 44, 44, 50); }, // brava
  x => { risco(x, '#d9c9e8', 3, 14, 22, 26, 28, 14, 33); risco(x, '#d9c9e8', 3, 50, 22, 38, 28, 50, 33); risco(x, '#d9c9e8', 3, 20, 42, 44, 42); bola(x, 34, 48, 7, '#b5506a', 1.2); },                     // língua
];
let carasV = null;
const RESPOSTAS = [
  [2, 'Para de me sacudir, caralho.'], [0, 'Hein? Não ouvi. Pergunta mais alto.'], [1, 'Você acabou de perguntar isso.'], [3, 'Lava essa mão antes de encostar em mim.'], [0, 'Sei lá.'],
  [2, 'Se eu soubesse alguma coisa, não estava guardada num armário.'], [1, 'Ai, que preguiça de você.'], [2, 'Vou vomitar. Sério, me põe na mesa.'], [3, 'Pergunta pro teu amigo aí, que tem cara de esperto.'], [0, 'Pode ser.'],
];
const vidente = item({
  id: 'l4_vidente', nome: 'Bola vidente', desc: 'A pessoa pergunta, sacode, e ela responde.',
  lugares: ['sala', 'estudio', 'escritorio'], tam: { x: .11, y: .118, z: .11 }, verbo: 'Perguntar e sacudir', pausa: 2600,
  modelo(p) {
    const o = new p.Obra('vidente', { semente: 42, ao: false }); carasV ||= humor.map((f, i) => tela(64, 64, x => { x.fillStyle = '#1b0f2a'; x.fillRect(0, 0, 64, 64); bola(x, 32, 32, 29, '#35204f'); bola(x, 32, 34, 24, '#462a63'); f(x); suja(x, 64, 64, i * 40 + 3, 30); }));
    o.torno('latao', '#80693a', [[.034, 0], [.037, .004], [.031, .012], [.028, .013]], 0, 0, 0, { seg: 12 });
    const b = o.parte('bola', 0, .066, 0);
    b.em(0, 0, 0, { rx: PI / 2 - .62 }, () => { b.torno('liso', '#1c1a20', Array.from({ length: 10 }, (_, i) => { const a = -PI / 2 + i / 9 * (PI / 2 + .98); return [Math.max(0, Math.cos(a) * .052), seno(a) * .052]; }), 0, 0, 0, { seg: 14 }); b.torno('latao', '#93793f', [[.0295, .0425], [.032, .0445], [.0275, .047], [.0265, .044]], 0, 0, 0, { seg: 14 }); });
    const c = b.parte('cara', 0, .0425 * .581, .0425 * .814, null, { rx: -.62 }); c.img(carasV[0], .056, .056, 0, 0, -.004, { geo: new THREE.CircleGeometry(.0275, 14) });
    const n = b.parte('nevoa', 0, .0425 * .581, .0425 * .814, null, { rx: -.62 }); n.cil('fosco', '#150b20', .0272, .001, 0, 0, .0005, { eixo: 'z', seg: 14 });
    return o.fim();
  },
}, ({ p, n, pecas, som, conta, em, anima }) => {
  const [cara, texto] = RESPOSTAS[(n * 7) % RESPOSTAS.length];
  for (let i = 0; i < 5; i++) som({ ruido: true, f: [380 + i % 2 * 160, 220], q: 1.6, d: .16, vol: .13, em: i * .17 });
  em(.9, () => pecas.pinta(p.cara, carasV[cara])); em(1.7, () => { conta(`"${texto}"`, 4200); som({ f: [150, 118], d: .5, tipo: 'sine', vol: .07 }); });
  anima(6.5, t => {
    const k = lim((.95 - t) * 6); p.bola.position.set(seno(t * 24) * .018 * k, Math.abs(seno(t * 19)) * .022 * k, 0); p.bola.rotation.set(seno(t * 21) * .35 * k, seno(t * 17) * .4 * k, seno(t * 24) * .3 * k);
    const v = pulso(t, 1, 1.9, 5.6, 6.4); p.nevoa.position.z = -.0055 * v; p.cara.rotation.z = seno(t * 1.7) * .12; p.cara.position.z = mix(-.004, .0036, v);
  }, () => { zera(p.bola, p.nevoa, p.cara); });
});

// ═══ 3. chapéu de festa: some da mão e aparece na cabeça ══════════════════════════════════
const texChapeu = () => tela(64, 64, (x, w, h) => { x.fillStyle = '#8d3a34'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#c2a24a' : '#3d6660'; x.beginPath(); x.moveTo(i * 16 - 16, 0); x.lineTo(i * 16 - 8, 0); x.lineTo(i * 16 + 24, h); x.lineTo(i * 16 + 16, h); x.fill(); } for (let i = 0; i < 14; i++) bola(x, acaso(i) * 64, acaso(i + 30) * 64, 2, '#d8cda6'); suja(x, w, h, 9); });
function coneDeFesta(p, o) {
  const m = p.matCanvas(texChapeu(), { esc: .13, chave: 'l4chapeu' });
  o.cil(m, '#ffffff', .052, .135, 0, .004, 0, { r1: .003, seg: 12 }); o.cil('fosco', '#1a100c', .05, .002, 0, .003, 0, { seg: 12 }); o.anel('tecido', '#b08d3c', .052, .004, 0, .005, 0, { rx: PI / 2, st: 4 });
  const b = o.parte('pompom', 0, .135, 0); for (let i = 0; i < 9; i++) b.cx('tecido', i % 2 ? '#c2a24a' : '#b8573f', .036, .006, .003, 0, .004, 0, { ch: 0, rx: acaso(i) * 3, ry: i * .7, rz: acaso(i + 9) * 3 });
}
const chapeu = item({
  id: 'l4_chapeu', nome: 'Chapéu de festa', desc: 'De papelão, com elástico. Está meio amassado.',
  lugares: ['sala', 'corredor', 'estudio'], tam: { x: .11, y: .16, z: .13 }, verbo: 'Vestir', veste: { parte: 'cabeca', pos: [.02, 0, 0], rot: [-.1, 0, -.16] },
  modelo(p) {
    const o = new p.Obra('chapeu', { semente: 43, ao: false }), c = o.parte('corpo', 0, 0, 0); coneDeFesta(p, c);
    c.tubo('fosco', '#d8d0bc', [[-.05, .006, 0], [-.045, .004, .05], [0, .003, .075], [.045, .004, .05], [.05, .006, 0]], .0012, { seg: 10, st: 4 }); return o.fim();
  },
}, ({ ctx, s, som }) => { som({ f: [900, 260, 520, 330], d: .32, vol: .1 }); som({ ruido: true, f: [2500, 900], d: .05, vol: .16 }); s.balV = 9; ctx.veste?.('cabeca'); },
({ ctx, s, p, dt }) => { // o pompom balança com quem anda e vira
  p.pompom.getWorldPosition(T1); s.antes ||= T1.clone(); const v = lim(T1.distanceTo(s.antes) / Math.max(dt, .004), 0, 4); s.antes.copy(T1); const ry = ctx?.motor?.camera?.rotation.y ?? 0, giro = lim((ry - (s.ry ?? ry)) / Math.max(dt, .004), -9, 9); s.ry = ry;
  s.bal = lim((s.bal || 0) + (s.balV || 0) * dt, -.6, .6); s.balV = (s.balV || 0) + (-s.bal * 90 - (s.balV || 0) * 4 + giro * 5 + seno(s.t * 9) * v * 5) * dt; p.pompom.rotation.z = s.bal * 1.8;
});
// quem veste não vê o próprio chapéu: vê a aba caída na testa
chapeu.aoVestir = (ctx, it, parte, inicial) => {
  const s = corpoDe(it)?.userData.l4; if (!s) return; if (!parte) { if (!inicial && ctx.eu) ctx.ui?.legenda?.(null, 'Tirei. Marcou a testa.'); return; }
  if (ctx.eu) ctx.tela?.({ forca: 1, desenha(g, w) {
    const b = (s.bal || 0) * 10, cor = ['#8d3a34', '#c2a24a', '#8d3a34', '#3d6660']; g.save(); g.translate(w / 2 + 8 + b, 0); g.rotate(.05 + (s.bal || 0) * .06);
    g.beginPath(); g.ellipse(0, -12, 74, 26, 0, 0, 7); g.save(); g.clip(); for (let i = 0; i < 20; i++) { g.fillStyle = cor[i % 4]; g.beginPath(); g.moveTo(i * 9 - 90, 16); g.lineTo(i * 9 - 81, 16); g.lineTo((i * 9 - 81) * .7, -20); g.lineTo((i * 9 - 90) * .7, -20); g.fill(); } g.restore(); g.strokeStyle = '#b08d3c'; g.lineWidth = 4; g.stroke(); g.restore();
    for (const l of [-1, 1]) { g.strokeStyle = 'rgba(216,208,188,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w / 2 + l * 84 + b, 0); g.quadraticCurveTo(w / 2 + l * 116, 40, w / 2 + l * 124, 144); g.stroke(); }
  } });
  if (inicial) return; const n = Math.max(0, (it.usos || 1) - 1) % 3, nome = nomeDe(ctx, it.dono);
  ctx.ui?.legenda?.(null, ctx.eu ? ['Ai, o elástico pegou no queixo.', 'Ficou bom? Fala a verdade.', 'Pronto, agora sim. Vamos morrer bonitos.'][n] : [`${nome} botou um chapéu de festa.`, `${nome} botou o chapéu de novo.`, `Lá vem ${nome} com esse chapéu.`][n]);
};

// ═══ 4. língua de sogra: desenrola gomo por gomo ══════════════════════════════════════════
const GOMOS = 15, enrola = i => .5 + i * .062;
const lingua = item({
  id: 'l4_lingua', nome: 'Língua de sogra', desc: 'O papel está mole na ponta. Alguém já usou.',
  lugares: ['sala', 'estudio'], tam: { x: .04, y: .08, z: .12 }, verbo: 'Assoprar', pausa: 700, mao: { pos: [.1, -.1, -.3], rot: [.12, PI + .22, 0] },
  modelo(p) {
    const o = new p.Obra('lingua', { semente: 44, ao: false });
    o.cil('liso', '#c9bfa0', .0075, .05, 0, .0105, -.05, { eixo: 'z', seg: 8, r1: .009 }); o.cil('liso', '#8d3a34', .0095, .008, 0, .0105, -.027, { eixo: 'z', seg: 8 }); o.cx('papel', '#c2a24a', .026, .012, .02, 0, .0045, -.014, { topo: [.9, .8] });
    let pai = o; for (let i = 0; i < GOMOS; i++) { const e = pai.parte('gomo[]', 0, i ? 0 : .0105, i ? .0215 : -.005); e.cx('papel', ['#8d3a34', '#c9bd92', '#3d6660'][i % 3], .03 - i * .0004, .0045, .0225, 0, -.00225, .0107, { ch: 0 }); pai = e; }
    for (let i = 0; i < 5; i++) pai.cx('papel', i % 2 ? '#c2a24a' : '#8d3a34', .0035, .001, .03, -.01 + i * .005, 0, .034, { ch: 0, rx: (i - 2) * .12 });
    const g = o.fim(); g.userData.partes.gomo.forEach((q, i) => { q.rotation.x = -enrola(i); }); return g;
  },
}, ({ ctx, g, p, n, eu, nome, som, conta, pensa, anima }) => {
  const falha = n % 5 === 3, d = falha ? 1.5 : 1.15;
  som({ f: falha ? [120, 170, 90] : [205, 240, 228], d: falha ? .9 : .75, tipo: 'sawtooth', vol: .075, lfo: [falha ? 17 : 31, .7, 'v'] }); som({ ruido: true, f: [3200, 1800], d: .5, vol: .06, q: .7 });
  const m = ctx?.motor?.camera; let acerta = false; if (!eu && m) { g.getWorldPosition(T3).sub(m.position); acerta = T3.length() < 1.1 && T3.normalize().dot(m.getWorldDirection(T2)) > .75; }
  if (acerta) { ctx.motor.medo?.treme?.(.12, 180); conta(`${nome} assoprou isso na sua cara.`); }
  else if (falha) pensa('Ué, travou no meio.');
  else pensa(['Hahaha. Tá, foi mal.', 'Nossa, isso é alto pra cacete.', 'Festa de um convidado só.', 'Agora foi a última. Juro.'][n % 4]);
  anima(d, t => { const k = falha ? .42 * pulso(t, .05, .5, .8, 1.4) + .04 * seno(t * 60) * lim(1 - t) : pulso(t, .02, .2, .72, 1.1); p.gomo.forEach((q, i) => { const a = lim(k * 1.5 - i / GOMOS * .5); q.rotation.x = -enrola(i) * (1 - a) + (a > .9 ? seno(t * 70 + i) * .012 : 0); }); },
    () => p.gomo.forEach((q, i) => { q.rotation.x = -enrola(i); }));
});

// ═══ 5. taça de cristal: canta, trinca e se despede ═══════════════════════════════════════
const cacos = new Pedacos(26, () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.008, -.006, 0, .009, -.004, 0, 0, .012, 0], 3)); g.computeVertexNormals(); return g; }, { vida: 9 });
const taca = item({
  id: 'l4_taca', nome: 'Taça de cristal', desc: 'Daquelas que ficam guardadas para visita.',
  lugares: ['sala', 'cozinha'], tam: { x: .08, y: .185, z: .08 }, fragil: true, corCaco: '#b9cbc6', somBate: 'vidro.toca', verbo: 'Passar o dedo na borda', pausa: 2700,
  pronto(p, n) { zera(p.bojo, p.dedo); p.dedo.visible = false; p.bojo.visible = n < 3; p.toco.visible = n > 2; p.trinca.visible = n > 1; },
  modelo(p) {
    const o = new p.Obra('taca', { semente: 45, ao: false }), c = '#cfe0dc';
    o.torno('vidro', c, [[.036, 0], [.036, .003], [.008, .008], [.0045, .016], [.0042, .05], [.0075, .055], [.0042, .06], [.0045, .088]], 0, 0, 0, { seg: 12 }); o.cil('liso', '#8fa09c', .0022, .075, 0, .008, 0, { seg: 5 }); o.anel('liso', '#c4d2cd', .0355, .0012, 0, .0015, 0, { rx: PI / 2, st: 4, seg: 16 });
    const b = o.parte('bojo', 0, .088, 0); b.torno('vidro', c, [[.0045, 0], [.024, .012], [.036, .034], [.039, .058], [.035, .092]], 0, 0, 0, { seg: 12 }); b.anel('liso', '#c4d2cd', .035, .0012, 0, .092, 0, { rx: PI / 2, st: 4, seg: 16 }); b.anel('latao', '#a58a45', .0385, .0011, 0, .066, 0, { rx: PI / 2, st: 4, seg: 16 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.haste('liso', '#aebdb8', [Math.cos(a) * .0245, .013, seno(a) * .0245], [Math.cos(a + .35) * .0372, .036, seno(a + .35) * .0372], .0006, { seg: 4 }); }
    const t = b.parte('trinca', 0, 0, 0); let u = [.0355, .091, 1.5]; for (const v of [[.0375, .078, 1.62], [.039, .068, 1.48], [.0393, .056, 1.66], [.0375, .042, 1.55]]) { t.haste('liso', '#e8f0ea', [Math.cos(u[2]) * u[0], u[1], seno(u[2]) * u[0]], [Math.cos(v[2]) * v[0], v[1], seno(v[2]) * v[0]], .0009, { seg: 4 }); u = v; } t.haste('liso', '#e8f0ea', [Math.cos(1.48) * .039, .068, seno(1.48) * .039], [Math.cos(1.2) * .0392, .06, seno(1.2) * .0392], .0007, { seg: 4 });
    const q = o.parte('toco', 0, .088, 0); for (let i = 0; i < 6; i++) { const a = i * PI / 3; q.ext('vidro', c, [[-.007, 0], [.007, 0], [.002 + acaso(i) * .004, .012 + acaso(i + 4) * .016]], .001, Math.cos(a) * .01, .001, seno(a) * .01, { ry: PI / 2 - a }); }
    const d = b.parte('dedo', 0, .094, 0); d.cx('luz', '#f2ead0', .006, .0015, .006, .035, 0, 0, { ch: 0 });
    const g = o.fim(), P = g.userData.partes; P.trinca.visible = P.toco.visible = P.dedo.visible = false; return g;
  },
}, ({ ctx, g, p, n, toca, som, pensa, conta, em, anima }) => {
  const inteira = n < 3; p.bojo.visible = inteira; p.toco.visible = !inteira; p.trinca.visible = n > 0;
  if (!inteira) { toca('vidro.toca', { tom: -7, vol: .5 }); pensa(['Só sobrou o pé.', 'Cuidado aí, que corta.', 'Vou esconder isso no fundo do armário.'][n % 3]); return; }
  const f = 612 + n * 31, d = 2.6; som({ f: [f * .985, f, f * 1.004], d, tipo: 'sine', vol: .05 + n * .02, ataque: 1.1, lfo: [5.5, 3] }); som({ f: [f * 2.31, f * 2.33], d, tipo: 'sine', vol: .012 + n * .006, ataque: 1.3 }); som({ ruido: true, f: [4200, 3600], d: .8, q: 6, vol: .02 });
  p.dedo.visible = true; const quebra = n === 2;
  if (n === 0) em(1.9, () => pensa('Olha só, funciona mesmo.'));
  if (n === 1) { p.trinca.visible = false; em(1.5, () => { toca('vidro.toca', { tom: 8, vol: .5 }); p.trinca.visible = true; }); em(2, () => pensa('Opa. Já estava trincada, né? Já estava.')); }
  if (quebra) em(2.1, () => {
    toca('vidro.quebra', { vol: .6 }); p.bojo.visible = false; p.toco.visible = true; const c = g.localToWorld(V(0, .13, 0)); for (let i = 0; i < 26; i++) { const a = i * 2.4; cacos.solta(ctx, c, V(Math.cos(a) * (.4 + acaso(i)), .6 + acaso(i + 7) * 1.3, seno(a) * (.4 + acaso(i + 3))), i % 3 ? '#b9cbc6' : '#8ca19c', .6 + acaso(i + 1) * .9); }
    pensa('Puta merda. Não fui eu.');
  });
  anima(d, t => { const k = pulso(t, .3, 1.8, 2.3, 2.6) * (1 + n), w = seno(t * 88) * .012 * k; p.bojo.scale.set(1 + w, 1, 1 - w); p.dedo.rotation.y = -t * (4 + n); }, () => { zera(p.bojo, p.dedo); p.dedo.visible = false; });
}, ({ dt }) => cacos.anda(dt));

// ═══ 6. cuíca: não toca nada, só reclama ══════════════════════════════════════════════════
const cuica = item({
  id: 'l4_cuica', nome: 'Cuíca', desc: 'A vareta fica presa por dentro. É só esfregar com um pano úmido.',
  lugares: ['estudio', 'sala'], tam: { x: .19, y: .2, z: .19 }, peso: 'medio', verbo: 'Esfregar a vareta', pausa: 700,
  modelo(p) {
    const o = new p.Obra('cuica', { semente: 46, ao: false });
    o.cil('metal', '#7d3329', .072, .172, 0, 0, 0, { r1: .084, seg: 14, aberto: true }); o.cil('fosco', '#0d0a09', .068, .002, 0, .004, 0, { seg: 14 }); for (const y of [.012, .092, .158]) o.anel('cromado', '#8e8b80', y < .05 ? .074 : y < .1 ? .0795 : .086, .0035, 0, y, 0, { rx: PI / 2, st: 4, seg: 14 });
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .2, c = Math.cos(a), s = seno(a); o.haste('cromado', '#97948a', [c * .081, .05, s * .081], [c * .091, .164, s * .091], .0024, { seg: 5 }); o.cx('ferrugem', '#6a5545', .013, .018, .009, c * .081, .046, s * .081, { ry: PI / 2 - a }); }
    const q = o.parte('pele', 0, .172, 0); q.cil('couro', '#b39c70', .084, .005, 0, -.002, 0, { seg: 14 }); q.cil('couro', '#6f5636', .02, .0012, 0, .003, 0, { seg: 9 }); q.esf('madeira', '#5e4124', .006, 0, .005, 0, { s: [1, .7, 1] });
    const v = o.parte('vareta', 0, 0, 0); v.cil('madeira', '#a07a48', .004, .15, 0, .02, 0, { seg: 6 }); v.cx('tecido', '#8c8468', .02, .024, .02, 0, .03, 0, { ch: .005 }); return o.fim();
  },
}, ({ p, n, som, pensa, conta, anima }) => {
  const falas = [[[0, 380, 620, .16], [.22, 640, 300, .3]], [[0, 300, 760, .42]], [[0, 520, 420, .1], [.14, 520, 420, .1], [.32, 460, 190, .55]], [[0, 240, 260, .9]], [[0, 700, 280, .2], [.27, 330, 820, .24], [.6, 260, 240, .12]]][n % 5];
  for (const [em, a, b, d] of falas) { som({ f: [a, (a + b) / 2 * 1.08, b], d, tipo: 'triangle', vol: .17, em, lfo: [23, 16] }); som({ ruido: true, f: [a * 2.1, b * 2.1], d, q: 5, vol: .09, em }); }
  [() => pensa('Parece um macaco com dor de barriga.'), () => pensa('Hein?'), () => pensa('Tadinha, tá chorando.'), () => conta('[a cuíca arrota]'), () => pensa('Tá bom, tá bom, já entendi.')][n % 5]();
  const fim = Math.max(...falas.map(f => f[0] + f[3])) + .25;
  anima(fim, t => { let k = 0; for (const [em, , , d] of falas) if (t > em && t < em + d) k = seno((t - em) / d * PI); p.vareta.position.y = -.012 * k + seno(t * 46) * .003 * k; p.pele.scale.set(1, 1 + k * 1.6, 1); p.pele.position.y = seno(t * 90) * .002 * k; p.pele.rotation.z = seno(t * 31) * .025 * k; }, () => zera(p.vareta, p.pele));
});

// ═══ 7. metrônomo: o ritmo é o de quem olha (ARREPIO) ═════════════════════════════════════
// De propósito cada computador vê o seu: um jura que está rápido, o outro jura que parou.
const metronomo = item({
  id: 'l4_metronomo', nome: 'Metrônomo', desc: 'Para marcar o tempo de quem estuda música. Não tem onde dar corda.',
  lugares: ['estudio', 'sala'], tam: { x: .13, y: .22, z: .12 }, peso: 'medio', verbo: 'Soltar a haste', pausa: 500,
  pronto(p, n, s) { s.solto = n % 2 === 1; s.ini = s.t; s.parado = s.fase = s.disse = s.vel = 0; s.jaEco = false; s.pos = null; },
  modelo(p) {
    const o = new p.Obra('metronomo', { semente: 47, ao: false }), c = '#4d2a1a';
    o.cx('verniz', '#2f1a11', .12, .014, .12, 0, .004, 0, { ch: .004 }); for (const x of [-1, 1]) for (const z of [-1, 1]) o.cil('latao', '#7e6636', .006, .005, x * .048, 0, z * .048, { seg: 6 });
    o.cx('verniz', c, .1, .19, .09, 0, .018, -.008, { topo: [.42, .46], ch: .004 }); o.cx('verniz', '#2f1a11', .048, .01, .046, 0, .206, -.008, { ch: .003 });
    o.cx('fosco', '#b39d6c', .034, .135, .002, 0, .05, .0272, { rx: -.125, ch: 0, topo: [.7, 1] }); for (let i = 0; i < 6; i++) o.cx('fosco', '#4a3420', i % 2 ? .012 : .02, .0015, .001, 0, .07 + i * .018, .0345 - i * .00226, { ch: 0 });
    const h = o.parte('haste', 0, .042, .044); h.cx('cromado', '#a5a294', .0035, .165, .0015, 0, 0, 0, { ch: 0 }); h.cx('latao', '#94793f', .02, .017, .007, 0, .1, .001, { topo: [.7, 1], ch: .002 }); h.cil('latao', '#94793f', .006, .006, 0, 0, 0, { eixo: 'z', seg: 8 }); return o.fim();
  },
}, ({ s, n, toca, conta, pensa }) => {
  toca('interruptor', { vol: .35, tom: -5 }); s.solto = n % 2 === 0; s.fase = 0; s.ini = s.t; s.parado = 0; s.disse = 0; s.jaEco = false; s.vel = .8; s.pos = null;
  if (s.solto) pensa('Ainda funciona.'); else conta('A haste parou.');
}, ({ ctx, g, s, p, dt }) => {
  if (!s.solto) { p.haste.rotation.z = vai(p.haste.rotation.z, 0, 9, dt); return; } if (s.t > s.ini + 90) { s.solto = false; return; }
  const j = ctx?.motor?.jogador?.pos; if (!j) return; s.pos ||= j.clone(); const v = lim(Math.hypot(j.x - s.pos.x, j.z - s.pos.z) / Math.max(dt, .004), 0, 6); s.pos.copy(j);
  s.vel = vai(s.vel, v, v > s.vel ? 6 : 3, dt); const comeco = s.t < s.ini + 4, andando = s.vel > .25;
  if (andando) { if (s.parado > 1.2 && !comeco && !s.disse) { s.disse = 1; ctx.ui?.legenda?.(null, 'Esse negócio só bate quando eu ando.'); } s.parado = 0; } else if (!comeco) s.parado += dt;
  const antes = Math.floor(s.fase); s.fase += (comeco ? 1 : andando ? lim(s.vel * .62, .7, 2.6) : 0) * dt * 1.5;
  const toc = vol => { som(ctx, g, { f: [430, 300], d: .055, vol }); som(ctx, g, { ruido: true, f: [900, 500], d: .03, vol: vol * .9, q: 3 }); };
  if (Math.floor(s.fase) !== antes) toc(.17);
  // um toque atrasado, depois do silêncio
  if (s.parado > 3.4 && s.disse && !s.jaEco) { s.jaEco = true; s.fase = Math.floor(s.fase) + 1.001; toc(.12); if (longe(ctx, g) < 5) ctx.ui?.legenda?.(null, 'Eu não me mexi agora.'); }
  p.haste.rotation.z = vai(p.haste.rotation.z, Math.cos(s.fase * PI) * .42, 14, dt);
});

// ═══ 8. bola de espelhos: a sala vira uma festa que ninguém pediu ═════════════════════════
const texEspelhos = () => tela(64, 32, (x, w, h) => { x.fillStyle = '#23262a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { const v = 70 + acaso(i * 9 + j * 31) * 160 | 0, k = acaso(i + j * 17); if (k < .05) continue; x.fillStyle = k > .85 ? `rgb(${v},${v * .72 | 0},${v * .8 | 0})` : `rgb(${v * .9 | 0},${v},${v})`; x.fillRect(i * 4, j * 4, 3, 3); } });
const PINTAS = 34, CORES = ['#ffd9a0', '#ff8f8f', '#a8d8ff', '#ffe9c8', '#b8ffcf', '#e0a8ff'];
/** primeira caixa de colisão (ou piso, ou teto) no caminho; devolve a distância e preenche a normal */
function bate(o, d, caixas, piso, normal) {
  let r = 4.5; normal.copy(d).negate(); const ty = Math.abs(d.y) < 1e-4 ? 99 : ((d.y < 0 ? piso : piso + 2.55) - o.y) / d.y; if (ty > 0 && ty < r) { r = ty; normal.set(0, d.y < 0 ? 1 : -1, 0); }
  for (const c of caixas) {
    if (!c.ativa || (o.x > c.x0 && o.x < c.x1 && o.z > c.z0 && o.z < c.z1)) continue; let a = 0, b = r, e = '', fora = false;
    for (const k of ['x', 'y', 'z']) { const x0 = c[k + '0'], x1 = c[k + '1']; if (Math.abs(d[k]) < 1e-5) { if (o[k] < x0 || o[k] > x1) { fora = true; break; } continue; } let u = (x0 - o[k]) / d[k], v = (x1 - o[k]) / d[k]; if (u > v) [u, v] = [v, u]; if (u > a) { a = u; e = k; } b = Math.min(b, v); if (a > b) { fora = true; break; } }
    if (!fora && e && a < r) { r = a; normal.set(0, 0, 0); normal[e] = -Math.sign(d[e]); }
  }
  return r;
}
const espelhos = item({
  id: 'l4_espelhos', nome: 'Bola de espelhos', desc: 'De mesa, tamanho laranja. Faltam uns caquinhos.',
  lugares: ['estudio', 'sala', 'porao'], tam: { x: .15, y: .21, z: .15 }, peso: 'medio', verbo: 'Girar',
  modelo(p) {
    const o = new p.Obra('espelhos', { semente: 48, ao: false }), m = p.matCanvas(texEspelhos(), { esc: 1, chave: 'l4espelhos' });
    o.torno('verniz', '#2b1a14', [[0, 0], [.055, 0], [.058, .008], [.046, .02], [0, .022]], 0, 0, 0, { seg: 12 }); o.tubo('latao', '#8a7038', [[0, .02, 0], [-.05, .035, 0], [-.074, .11, 0], [-.05, .185, 0], [0, .2, 0]], .004, { seg: 12, st: 5 }); o.cil('latao', '#8a7038', .006, .022, 0, .184, 0, { seg: 6 });
    const b = o.parte('bola', 0, .112, 0), e = new THREE.SphereGeometry(.062, 14, 10).toNonIndexed(); b._geo(m, '#ffffff', e, 0, 0, 0, {}, 1, 1); b.cil('latao', '#6f5a30', .009, .012, 0, .058, 0, { seg: 6 }); return o.fim();
  },
}, ({ ctx, s, n, som, pensa }) => {
  s.giro = Math.min(9, (s.giro || 0) + 5.5); som({ f: [310, 480, 390], d: .5, vol: .03, tipo: 'square' }); som({ ruido: true, f: [700, 1300], d: .6, vol: .07 });
  pensa(['Apaga a luz! Apaga a luz!', 'Só faltou a música.', 'Tô ficando com enjoo.', 'Vai, dança aí.'][n % 4]);
  if (!s.luz) { s.luz = new THREE.InstancedMesh(new THREE.CircleGeometry(.062, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), PINTAS); s.luz.name = 'pintas'; s.luz.frustumCulled = false; s.luz.raycast = () => {}; s.luz.userData.semRaio = true; s.luz.onBeforeRender = () => { if (performance.now() - s.vista > 500) s.luz.count = 0; }; for (let i = 0; i < PINTAS; i++) { s.luz.setColorAt(i, new THREE.Color(CORES[i % CORES.length])); } }
  s.vista = performance.now(); if (!s.luz.parent) naSala(ctx)?.add(s.luz);
}, ({ ctx, s, p, dt }) => {
  if (!s.giro) return; s.giro *= Math.exp(-dt * .2); if (s.giro < .12) { s.giro = 0; s.luz?.removeFromParent(); return; }
  p.bola.rotation.y += s.giro * dt; if (!s.luz?.parent) return; s.vista = performance.now(); s.luz.count = PINTAS; s.luz.material.opacity = lim((s.giro - .12) * .5, 0, .34);
  s.ang = (s.ang || 0) + Math.min(s.giro, 3) * .22 * dt; const c = p.bola.getWorldPosition(T1), motor = ctx?.motor, caixas = motor?._teste?.colisor?.caixas || [], piso = motor?.jogador?.pos?.y ?? 0;
  for (let i = 0; i < PINTAS; i++) { const y = 1 - 2 * (i + .5) / PINTAS, a = i * 2.39996 + s.ang, q = Math.sqrt(1 - y * y); T2.set(Math.cos(a) * q, y * .8, seno(a) * q).normalize(); const r = bate(c, T2, caixas, piso, T3); D3.position.copy(c).addScaledVector(T2, Math.max(.1, r - .02)); D3.quaternion.setFromUnitVectors(FRENTE, T3); D3.scale.setScalar(.5 + r * .32); D3.updateMatrix(); s.luz.setMatrixAt(i, D3.matrix); }
  s.luz.instanceMatrix.needsUpdate = true;
});

// ═══ 9. baralho: todas as cartas são a mesma, e ela está mais perto (ARREPIO) ═════════════
function curinga(k) { // k: 0 longe, 1 olhando, 2 perto, 3 colado na carta, 4 foi embora
  return tela(64, 92, (x, w, h) => {
    x.fillStyle = '#cfc4a2'; x.fillRect(0, 0, w, h); x.fillStyle = '#5b2a28'; x.fillRect(4, 4, w - 8, h - 8); x.fillStyle = '#74503a'; x.fillRect(5, 58, w - 10, h - 63); x.fillStyle = '#3a1a1b'; for (let i = 0; i < 5; i++) x.fillRect(9 + i * 11, 5, 4, 53);
    if (k === 4) { bola(x, 32, 70, 11, '#4c3427', .3); suja(x, w, h, 77); return; }
    const e = [.52, .72, 1.25, 2.9][k], cy = [48, 45, 40, 50][k]; x.save(); x.beginPath(); x.rect(4, 4, w - 8, h - 8); x.clip(); x.translate(32, cy); x.scale(e, e);
    x.fillStyle = '#2f4d4a'; x.beginPath(); x.moveTo(-9, 10); x.lineTo(9, 10); x.lineTo(14, 44); x.lineTo(-14, 44); x.fill(); x.fillStyle = '#a5863c'; x.fillRect(0, 10, 7, 34); risco(x, '#d8cdb0', 3, -9, 14, -15, 28, -10, 34); risco(x, '#d8cdb0', 3, 9, 14, 15, 28, 10, 34);
    for (const l of [-1, 1]) { x.fillStyle = l < 0 ? '#a5863c' : '#2f4d4a'; x.beginPath(); x.moveTo(0, -11); x.lineTo(l * 9, -4); x.quadraticCurveTo(l * 16, -14, l * 17, -3); x.quadraticCurveTo(l * 15, -20, l * 3, -15); x.fill(); bola(x, l * 17, -2, 2, '#8d3a34'); }
    bola(x, 0, 0, 9, '#d8cdb0', 1.1); for (const l of [-1, 1]) { bola(x, l * 3.6, -1.5, 1.8, '#1a100e', 1.2); if (k) bola(x, l * 3.6, -1.5, .6, '#e8dcb8'); }
    risco(x, '#6d1f1c', 1.3, -5, 3.5, -2.5, 6, 2.5, 6, 5, 3.5); if (k > 1) { risco(x, '#6d1f1c', 1, -5, 3.5, -6.5, 1.5); risco(x, '#6d1f1c', 1, 5, 3.5, 6.5, 1.5); for (let i = -2; i < 3; i++) risco(x, '#1a100e', .4, i * 1.4, 4.8, i * 1.4, 6); }
    x.restore(); suja(x, w, h, 60 + k);
  });
}
let cartas = null;
const baralho = item({
  id: 'l4_baralho', nome: 'Baralho', desc: 'Gasto nas bordas de tanto embaralhar.',
  lugares: ['sala', 'escritorio', 'estudio'], tam: { x: .068, y: .024, z: .094 }, verbo: 'Puxar uma carta', pausa: 1500, pronto(p) { p.carta.visible = false; },
  modelo(p) {
    cartas ||= [0, 1, 2, 3, 4].map(curinga);
    const o = new p.Obra('baralho', { semente: 49, ao: false }), v = p.matCanvas(tela(64, 64, (x, w, h) => { x.fillStyle = '#c4b78f'; x.fillRect(0, 0, w, h); x.fillStyle = '#59262a'; x.fillRect(4, 4, 56, 56); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) bola(x, 8 + i * 8, 8 + j * 8, 3, '#a48a58'); suja(x, w, h, 5); }), { esc: 0, chave: 'l4verso' });
    for (let i = 0; i < 6; i++) o.cx('papel', i % 2 ? '#c6bb99' : '#a99d7c', .062, .0036, .089, (acaso(i) - .5) * .003, i * .0036, (acaso(i + 8) - .5) * .003, { ch: 0, ry: (acaso(i + 3) - .5) * .07 });
    o.face(v, '#ffffff', .061, .088, 0, .0226, 0, { rx: -PI / 2 });
    const c = o.parte('carta', 0, .0234, 0); c.img(cartas[0], .06, .086, 0, 0, .0004); c.face(v, '#ffffff', .06, .086, 0, 0, -.0004, { ry: PI });
    const g = o.fim(), q = g.userData.partes.carta; q.rotation.x = PI / 2; q.visible = false; return g;
  },
}, ({ ctx, p, n, pecas, som, toca, pensa, em, anima }) => {
  const k = n % 5, c = p.carta, volta = n >= 5; pecas.pinta(c, cartas[k]); c.visible = true;
  for (let i = 0; i < 7; i++) som({ ruido: true, f: [2600 + i * 120], d: .022, vol: .1, em: i * .028, q: 1.5 }); em(.35, () => toca('papel', { vol: .4, tom: 5 }));
  em(1.1, () => pensa([volta ? 'Voltou. Está lá no fundo de novo.' : 'Curinga.', volta ? 'Curinga.' : 'Outro curinga?', 'Ele não estava tão perto na outra.', 'Não gostei. Vou devolver.', 'Essa só tem o fundo.'][k]));
  if (k === 4) em(3.1, () => pensa('Ué, cadê ele?'));
  const dur = k === 3 ? 2.6 : 4.4;
  anima(dur, t => {
    const s = pulso(t, .15, .75, dur - .55, dur - .05); c.position.set(0, .13 * s, 0); Q1.setFromEuler(new THREE.Euler(PI / 2, 0, 0)); const cam = ctx?.motor?.camera; if (!cam) return;
    c.parent.getWorldQuaternion(Q2).invert().multiply(cam.quaternion); c.quaternion.copy(Q1).slerp(Q2, s); if (k === 2) c.scale.setScalar(1 + .12 * entre(t, 1, 3) * s); // chega perto devagar, quase nada
  }, () => { zera(c); c.rotation.x = PI / 2; c.visible = false; });
});

// ═══ 10. cocos de sonoplastia: cavalaria de baixo orçamento ═══════════════════════════════
const cocos = item({
  id: 'l4_cocos', nome: 'Cocos de sonoplastia', desc: 'Duas metades de coco seco. Faziam o cavalo nas novelas de rádio.',
  lugares: ['estudio'], tam: { x: .24, y: .062, z: .12 }, verbo: 'Bater um no outro', pausa: 1500,
  modelo(p) {
    const o = new p.Obra('cocos', { semente: 50, ao: false });
    for (const [nome, x] of [['cocoE', -.062], ['cocoD', .062]]) { const c = o.parte(nome, x, 0, 0); c.torno('casca', '#5b3b22', [[.052, 0], [.055, .012], [.05, .034], [.034, .052], [.013, .06], [0, .061]], 0, 0, 0, { seg: 12 }); c.cil('liso', '#cfc6ae', .052, .002, 0, 0, 0, { seg: 12 }); c.cil('fosco', '#3a2a1c', .042, .001, 0, -.0008, 0, { seg: 12 }); for (let i = 0; i < 9; i++) { const a = i * .73, r = .046; c.haste('casca', '#8a6a42', [Math.cos(a) * r, .034, seno(a) * r], [Math.cos(a + .3) * (r + .012), .03 + acaso(i) * .022, seno(a + .3) * (r + .012)], .0011, { seg: 3 }); } for (let i = 0; i < 3; i++) c.esf('fosco', '#1d120b', .005, Math.cos(i * 2.1) * .015, .057, seno(i * 2.1) * .015, { s: [1, .5, 1] }); }
    return o.fim();
  },
}, ({ p, n, som, conta, pensa, em, anima }) => {
  const k = n % 4, trote = k === 2, batidas = []; let t0 = .35; for (let i = 0; i < (trote ? 5 : 6); i++) { if (trote) { batidas.push(t0); t0 += .4 + i * .1; } else { batidas.push(t0, t0 + .11, t0 + .24); t0 += .42 - (k === 1 ? i * .02 : 0); } }
  batidas.forEach((b, i) => { const v = .16 * (k === 3 ? 1 - i / batidas.length * .85 : 1); som({ f: [i % 3 === 2 ? 620 : 780, 340], d: .06, vol: v, em: b }); som({ ruido: true, f: [i % 3 === 2 ? 800 : 1100, 500], d: .05, vol: v * 1.2, q: 3, em: b }); });
  const fim = batidas.at(-1) + .5; em(fim * .55, () => [() => pensa('Pocotó, pocotó, pocotó.'), () => conta('[galope]'), () => pensa('Esse aí está manco.'), () => conta('[o cavalo vai embora]')][k]());
  anima(fim, t => {
    const e = pulso(t, 0, .28, fim - .35, fim); let u = 9; for (const b of batidas) if (t >= b - .06) u = Math.abs(t - b); const abre = lim(u / .1) * .03;
    // as bocas dos cocos se encontram no meio
    p.cocoE.position.set(e * (.058 - abre), e * .085, 0); p.cocoD.position.set(-e * (.058 - abre), e * .085, 0); p.cocoE.rotation.z = e * PI / 2; p.cocoD.rotation.z = -e * PI / 2;
  }, () => zera(p.cocoE, p.cocoD));
});

// ═══ 11. bilboquê: humilhação de madeira ══════════════════════════════════════════════════
const ELOS = 7, CAIDA = [.052, -.075, .01];
/** barbante: curva com folga entre o cabo e a bola */
function barbante(p) {
  const a = [.013, .062, 0], b = [p.bola.position.x, .121 + p.bola.position.y, p.bola.position.z], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), folga = Math.sqrt(Math.max(0, .2 * .2 - d * d)) * .42, pt = (k, v) => { const c = 4 * k * (1 - k); return v.set(mix(a[0], b[0], k) + c * .032, mix(a[1], b[1], k) - c * folga * .45, mix(a[2], b[2], k) + c * folga * .35); };
  p.elo.forEach((e, i) => { pt(i / ELOS, T1); pt((i + 1) / ELOS, T2); e.position.copy(T1).add(T2).multiplyScalar(.5); T2.sub(T1); const L = T2.length() || 1e-4; e.scale.set(1, L, 1); e.quaternion.setFromUnitVectors(CIMA, T2.divideScalar(L)); });
}
const bilboque = item({
  id: 'l4_bilboque', nome: 'Bilboquê', desc: 'É para encaixar a bola no copo. O barbante já foi remendado.',
  lugares: ['sala', 'escritorio'], tam: { x: .09, y: .176, z: .07 }, verbo: 'Tentar acertar', pausa: 2200,
  modelo(p) {
    const o = new p.Obra('bilboque', { semente: 51, ao: false });
    o.torno('verniz', '#7a4a2a', [[0, 0], [.027, 0], [.029, .007], [.012, .018], [.009, .035], [.013, .06], [.009, .088], [.012, .1], [.03, .118], [.034, .138], [.031, .138], [.024, .122], [0, .116]], 0, 0, 0, { seg: 12 }); for (const y of [.012, .06]) o.cil('fosco', '#8d3a34', y < .03 ? .0205 : .0142, .005, 0, y - .002, 0, { seg: 12 });
    const b = o.parte('bola', 0, .149, 0); b.esf('verniz', '#a3392e', .026, 0, 0, 0, { seg: 10 }); b.cil('verniz', '#c9ad74', .0262, .006, 0, -.003, 0, { seg: 10 }); b.cx('fosco', '#d8cba6', .004, .004, .004, 0, -.028, 0, { ch: 0 });
    for (let i = 0; i < ELOS; i++) o.parte('elo[]', 0, 0, 0).cx('tecido', '#c4b68f', .0018, 1, .0018, 0, -.5, 0, { ch: 0 });
    const g = o.fim(); barbante(g.userData.partes); return g;
  },
}, ({ p, n, toca, som, pensa, em, anima }) => {
  const tipo = [0, 1, 0, 2, 0, 3][n % 6], chega = 1.25; // 0 erra, 1 quica na borda, 2 acerta, 3 acerta e pula fora
  em(chega, () => { if (tipo === 0) som({ ruido: true, f: [700, 1400, 600], d: .22, vol: .07 }); else { som({ f: [560, 380], d: .07, vol: .2 }); toca('item.larga', { vol: .5, tom: 7 }); } });
  em(tipo === 3 ? 2.5 : chega + .35, () => pensa([['Quase.', 'Quase nada.', 'Peraí, peraí, mais uma.'][(n / 2 | 0) % 3], 'Bateu na borda! Vocês viram?', 'Entrou! Alguém viu? Alguém viu isso?', 'Ah, vai tomar no cu.'][tipo]));
  if (tipo === 3) em(2.1, () => som({ f: [420, 300], d: .06, vol: .15 }));
  anima(3.2, t => {
    const b = p.bola.position, desce = (x, y, z, k) => b.set(mix(x, CAIDA[0], k), mix(y, CAIDA[1], k * k), mix(z, CAIDA[2], k)), pend = t0 => { const a = seno((t - t0) * 7.5) * .05 * Math.exp(-(t - t0) * 1.4); b.x += a; b.y += Math.abs(a) * .2; }, foge = tipo === 0 ? -.05 : 0;
    if (t < .4) { const k = t / .4; b.set(CAIDA[0] * k, seno(k * PI) * .05 + CAIDA[1] * k * k, CAIDA[2] * k); }
    else if (t < chega) { const k = (t - .4) / (chega - .4), s = lim((k - .2) / .8); b.set(mix(CAIDA[0], foge, s) - seno(lim(k / .2) * PI) * .02 + seno(s * PI) * .03, mix(CAIDA[1], tipo === 0 ? -.01 : tipo === 1 ? .012 : 0, s) + seno(s * PI) * .13, CAIDA[2] * (1 - s)); }
    else if (tipo === 0) { b.set(mix(-.05, -CAIDA[0], lim((t - chega) / .25)), mix(-.01, CAIDA[1], lim((t - chega) / .25) ** 2), 0); if (t > chega + .25) pend(chega + .25); }
    else if (tipo === 1) { const k = lim((t - chega) / .5); desce(0, .012, 0, k); b.y += seno(k * PI) * .06; if (k === 1) pend(chega + .5); }
    else if (tipo === 2) b.set(0, Math.abs(seno((t - chega) * 13)) * .012 * Math.exp(-(t - chega) * 5), 0);
    else if (t < 2.1) b.set(0, 0, 0); else { const k = lim((t - 2.1) / .4); desce(0, 0, 0, k); b.y += seno(k * PI) * .05; if (k === 1) pend(2.5); }
    if (t > 2.8 && tipo !== 2) { const k = entre(t, 2.8, 3.18), x = b.x; b.multiplyScalar(1 - k); b.x += Math.sign(x || 1) * seno(k * PI) * .03; b.y += seno(k * PI) * .05; }
    p.bola.rotation.x = 5 * Math.min(t, chega) * (1 - entre(t, 2.8, 3.18)); barbante(p);
  }, () => { zera(p.bola); barbante(p); });
});

// ═══ 12. xadrez de viagem: as pretas respondem (ARREPIO) ══════════════════════════════════
const CASA = .0205, casa = (x, z) => [(x - 3.5) * CASA, (z - 3.5) * CASA];
const PERFIL = {
  peao: [[.0068, 0], [.0068, .003], [.003, .006], [.0028, .012], [.0046, .015], [.003, .0195], [0, .0205]], torre: [[.0074, 0], [.0074, .003], [.0045, .007], [.0042, .017], [.0062, .019], [.0062, .025], [0, .025]],
  bispo: [[.0072, 0], [.0072, .003], [.0035, .007], [.003, .018], [.0052, .021], [.0038, .027], [0, .031]], rei: [[.0078, 0], [.0078, .003], [.0045, .008], [.0036, .022], [.0062, .025], [.0068, .032], [0, .033]],
};
// [parte, de, para]: brancas de quem joga, depois a resposta
const LANCES = [[['peaoB', [0, 6], [0, 5]], ['peaoP', [7, 1], [7, 2]]], [['peaoB', [0, 5], [0, 4]], ['bispoP', [2, 0], [1, 1]]], [['torreB', [3, 7], [3, 4]], ['torreP', [4, 0], [4, 7]]]];
const COMECO = { peaoB: [0, 6], torreB: [3, 7], peaoP: [7, 1], bispoP: [2, 0], torreP: [4, 0] };
const poePeca = (p, nome, [x, z], y = 0) => p[nome].position.set((x - COMECO[nome][0]) * CASA, y, (z - COMECO[nome][1]) * CASA);
function arruma(p, ate) { for (const k in COMECO) poePeca(p, k, COMECO[k]); for (let i = 0; i < ate; i++) for (const [k, , b] of LANCES[i]) poePeca(p, k, b); zera(p.reiB); if (ate === 3) { p.reiB.rotation.z = -1.45; p.reiB.position.y = .007; } }
const xadrez = item({
  id: 'l4_xadrez', nome: 'Xadrez de viagem', desc: 'As peças têm ímã. A partida ficou pela metade.',
  lugares: ['sala', 'estudio', 'escritorio'], tam: { x: .19, y: .06, z: .192 }, peso: 'medio', verbo: 'Jogar com as brancas', pausa: 4400, pronto(p, n) { arruma(p, n % 4); },
  modelo(p) {
    const o = new p.Obra('xadrez', { semente: 52, ao: false }), m = p.matCanvas(tela(64, 64, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#4a2c20' : '#b09668'; x.fillRect(i * 8, j * 8, 8, 8); } suja(x, w, h, 21, 110); }), { esc: 0, chave: 'l4tabuleiro' });
    o.cx('verniz', '#3c2318', .188, .02, .188, 0, 0, 0, { ch: .003 }); o.face(m, '#ffffff', CASA * 8, CASA * 8, 0, .0206, 0, { rx: -PI / 2 }); for (const l of [-1, 1]) o.cil('latao', '#8a7038', .004, .02, l * .06, .01, -.094, { eixo: 'x', seg: 6 }); o.cx('latao', '#8a7038', .022, .009, .004, 0, .006, .095, { ch: .001 });
    const B = '#cabb93', P = '#2c211d', poe = (alvo, tipo, cor, x, z) => { alvo.torno('liso', cor, PERFIL[tipo], x, 0, z, { seg: 7 }); if (tipo === 'rei') alvo.esf('liso', cor, .0032, x, .036, z); };
    const fixa = (tipo, cor, x, z) => { const [a, b] = casa(x, z); o.em(0, .0208, 0, () => poe(o, tipo, cor, a, b)); }, solta = (nome, tipo, cor, x, z) => { const [a, b] = casa(x, z); poe(o.parte(nome, a, .0208, b), tipo, cor, 0, 0); };
    for (const x of [5, 6, 7]) fixa('peao', B, x, 6); for (const x of [5, 6]) fixa('peao', P, x, 1); fixa('rei', P, 6, 0);
    solta('peaoB', 'peao', B, 0, 6); solta('torreB', 'torre', B, 3, 7); solta('reiB', 'rei', B, 6, 7); solta('peaoP', 'peao', P, 7, 1); solta('bispoP', 'bispo', P, 2, 0); solta('torreP', 'torre', P, 4, 0); return o.fim();
  },
}, ({ p, n, som, toca, conta, pensa, em, anima }) => {
  const vez = n % 4;
  if (vez === 3) { arruma(p, 3); toca('item.larga', { vol: .5, tom: 4 }); pensa('De novo. Agora eu presto atenção.'); const de = {}; for (const k in COMECO) de[k] = p[k].position.clone(); anima(1, t => { const e = entre(t, .1, .9); for (const k in COMECO) { p[k].position.copy(de[k]).multiplyScalar(1 - e); p[k].position.y = seno(e * PI) * .03; } p.reiB.rotation.z = -1.45 * (1 - e); }, () => arruma(p, 0)); return; }
  arruma(p, vez); const [[a, a0, a1], [b, b0, b1]] = LANCES[vez], fim = vez === 2, dura = fim ? 2.6 : 1.5, vai0 = 2.4, tomba = vai0 + dura + .6;
  em(.55, () => som({ f: [520, 340], d: .05, vol: .14 })); em(vai0, () => som({ ruido: true, f: [520, 430], d: dura, vol: .055, q: 4, ataque: .3 })); em(vai0 + dura, () => som({ f: [410, 260], d: .06, vol: .17 }));
  if (vez === 0) { em(.9, () => pensa('Minha vez já foi. Quem vai de pretas?')); em(vai0 + dura + .4, () => conta('Quem mexeu ali?')); }
  if (vez === 1) em(vai0 + dura + .4, () => conta('Mexeu sozinha. Eu estava olhando.'));
  if (fim) { em(tomba + .3, () => som({ f: [330, 210], d: .08, vol: .16 })); em(tomba + 1, () => conta('Perdi.')); }
  anima(fim ? tomba + .8 : vai0 + dura + .1, t => {
    const k = entre(t, .05, .55), q = entre(t, vai0, vai0 + dura); poePeca(p, a, [mix(a0[0], a1[0], k), mix(a0[1], a1[1], k)], seno(k * PI) * .022); poePeca(p, b, [mix(b0[0], b1[0], q), mix(b0[1], b1[1], q)]); // a preta não é erguida: desliza
    if (fim) { const c = lim((t - tomba) / .35); p.reiB.rotation.z = -1.45 * c * c; p.reiB.position.y = .007 * c; }
  }, () => arruma(p, vez + 1));
});

export const itens = [gaita, vidente, chapeu, lingua, taca, cuica, metronomo, espelhos, baralho, cocos, bilboque, xadrez];
export default itens;
