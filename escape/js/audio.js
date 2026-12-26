// audio.js: todo o som do jogo, sintetizado em código (nenhum arquivo de áudio).
//
// USO
//   audio.libera()                       chamar num clique/tecla (política de autoplay). Repetir não faz mal.
//   audio.ouvinte(camera)                chamar a cada quadro com a câmera three.js (sem isso, os sons tocam sem posição)
//   audio.toca(nome,{pos,vol,tom,laco,atraso,digito})  -> alça {para(seg), move(pos), volume(v), tocando}
//        pos: Vector3, Object3D, {x,y,z} ou [x,y,z]   vol: 0..2   tom: semitons   laco: true repete sem emenda (só nos nomes com ∞)
//   audio.passo(piso,{pos,vol,correndo,agachado})   pisos: madeira concreto terra metal tapete agua grama
//   audio.ambiente(nome|null)   audio.musica(nome|null,{fusao})   audio.tensao(0..1)   muda as camadas da música atual
//   audio.voz(quem,texto,{vol})->Promise (termina junto com a fala)   audio.calaVoz()   audio.temVoz
//   audio.narracao = 'voz' | 'murmurio' | 'desligada'  (aceita true/false)   audio.perfilVoz(quem,{genero:'f'|'m',tom:0.5..1.5,ritmo:0.7..1.3})
//   audio.volumes.{geral,efeitos,ambiente,musica,voz} = 0..1   (vale na hora e fica salvo)
//   audio.prepara([nomes])->Promise      deixa sons prontos antes da hora (o comum já é preparado sozinho)
//   audio.pausa(true|false)              pausa manual; aba escondida pausa sozinha
//
// SONS (∞ = aceita laco:true)
//   passo.madeira passo.concreto passo.terra passo.metal passo.tapete passo.agua passo.grama
//   porta.abre porta.fecha porta.trancada porta.range porta.destranca porta.bate (alguém batendo) porta.metal
//   gaveta.abre gaveta.fecha gaveta.trancada   cadeado.gira cadeado.erra cadeado.abre   chave.pega chave.gira
//   interruptor botao alavanca lanterna disjuntor lampada.zumbido∞
//   papel papel.rasga livro.abre livro.fecha livro.pagina   vidro.toca vidro.quebra
//   metal.bate metal.range metal.corrente   pedra.arrasta movel.arrasta madeira.range   mecanismo engrenagem∞ cofre.gira
//   relogio.tique∞ relogio.pendulo∞ relogio.badala relogio.corda
//   telefone.toca∞ telefone.disca (com digito:0..9) telefone.linha∞ telefone.chama∞ telefone.ocupado∞ telefone.gancho
//   radio.chiado∞ radio.sintoniza   fita.aperta fita.para fita.rebobina∞ fita.chiado∞
//   gerador.liga gerador∞ gerador.falha faisca   agua.pinga agua.corre∞ cano   vento∞ chuva∞ trovao trovao.longe
//   rato carro.longe carro.motor∞ carro.liga   camera.foto camera.avanca
//   caderno.abre caderno.fecha caderno.escreve   item.pega item.larga item.usa
//   enigma.resolvido erro dica descoberta susto   coracao∞ respiracao∞ sussurro∞   alarme∞ bipe ui.clique
//   arranha madeira.cai cadeira.range pancada tosse fogo∞ manivela
//   tec (emenda de fita)  tesoura  riso.plateia  valvulas (máquina esquentando)  sirene.longe
//   nota.piano nota.caixinha   (tom em semitons: 0 = dó central, de -24 a 36)
// AMBIENTES  quarto porao corredor casa escritorio oficina jardim tunel sotao
// MÚSICAS    menu exploracao investigacao tensao perseguicao revelacao triste final
//
// Nome desconhecido não quebra: fica anotado em audio.desconhecidos. Sinônimos comuns são aceitos (ver SINONIMOS).

const TAU = Math.PI * 2;
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const mistura = (a, b, t) => a + (b - a) * t;
const nn = (v, p) => (typeof v === 'number' && isFinite(v) ? v : p);

/* ============================ SÍNTESE ============================ */

function sorteio(s) {
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function semente(txt) { let h = 2166136261; for (let i = 0; i < txt.length; i++) h = Math.imul(h ^ txt.charCodeAt(i), 16777619); return h >>> 0; }

// envoltórias: recebem t em segundos e d (duração)
const P = (a, tau) => t => (t < a ? t / a : Math.exp(-(t - a) / tau));
const H = (t, d) => Math.sin(Math.PI * lim(t / d, 0, 1));
const Q = (a, s) => (t, d) => Math.min(1, t / a, Math.max(0, (d - t) / s));

// Tela: um canal de som. Se circ, tudo que passa do fim continua no começo: o laço nasce sem emenda.
class Tela {
  constructor(dur, sr, sem, circ, canal = 0, canais = 1) {
    this.sr = sr; this.dur = dur; this.n = Math.round(dur * sr); this.b = new Float32Array(this.n);
    this.circ = !!circ; this.canal = canal; this.canais = canais; this.gp = 1;
    this.r = sorteio(sem);                 // decisões: iguais nos dois canais
    this.rn = sorteio(sem + 7919 * (canal + 1)); // ruído: diferente por canal
  }
  e(a, b) { return a + (b - a) * this.r(); }
  pan(p) { this.gp = this.canais < 2 ? 1 : Math.SQRT2 * (this.canal ? Math.sin((p + 1) * Math.PI / 4) : Math.cos((p + 1) * Math.PI / 4)); return this; }
  poe(i, v) { if (i >= this.n) { if (!this.circ) return; i %= this.n; } this.b[i] += v; }
  // corpos que ressoam: lista de [frequência, ganho, tempo de queda -60 dB]
  modos(t, lista, g = 1) {
    const { sr, b, n } = this; g *= this.gp; let i0 = Math.round(t * sr); if (i0 < 0) i0 = 0;
    for (const [f, a, d] of lista) {
      if (f > sr * .45 || f <= 0) continue;
      const w = TAU * f / sr, r = Math.exp(-6.91 / (d * sr)), c = 2 * r * Math.cos(w), r2 = r * r;
      let m = Math.round(d * sr); if (!this.circ) m = Math.min(m, n - i0);
      let y1 = 0, y2 = -a * g * Math.sin(w) / r, i = i0 % n;
      for (let k = 0; k < m; k++) { b[i] += y1; const y = c * y1 - r2 * y2; y2 = y1; y1 = y; if (++i === n) i = 0; }
    }
    return this;
  }
  // trecho de ruído filtrado
  ruido(t, d, { tipo = 'bp', f = 1000, q = .8, g = 1, env = H } = {}) {
    const { sr } = this, m = Math.round(d * sr), i0 = Math.round(t * sr), dyn = typeof f === 'function', ff = Math.min(m, 200) / sr;
    g *= this.gp; let s1 = 0, s2 = 0, G = 0, a1 = 0, k = 1 / q, a2 = 0, a3 = 0, ev = 0, evn = env(0, d), pas = 0;
    for (let i = 0; i < m; i++) {
      if ((i & 15) === 0) {
        if (dyn || i === 0) { G = Math.tan(Math.PI * lim(dyn ? f(i / m) : f, 15, sr * .45) / sr); a1 = 1 / (1 + G * (G + k)); a2 = G * a1; a3 = G * a2; }
        ev = evn; evn = env((i + 16) / sr, d) * Math.min(1, (m - i - 16) / sr / ff); if (evn < 0) evn = 0; pas = (evn - ev) / 16;
      }
      const x = this.rn() * 2 - 1, v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
      s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
      this.poe(i0 + i, (tipo === 'bp' ? v1 * k : tipo === 'lp' ? v2 : x - k * v1 - v2) * ev * g); ev += pas;
    }
    return this;
  }
  // oscilador; f pode ser função de u (0..1)
  tom(t, d, { f = 440, g = 1, env = H, h = [1] } = {}) {
    const { sr } = this, m = Math.round(d * sr), i0 = Math.round(t * sr), dyn = typeof f === 'function'; g *= this.gp;
    let fa = this.r() * TAU, w = 0, ev = 0, evn = env(0, d), pas = 0;
    if (evn > .5) fa = 0;
    for (let i = 0; i < m; i++) {
      if ((i & 15) === 0) { if (dyn || i === 0) w = TAU * (dyn ? f(i / m) : f) / sr; ev = evn; evn = env((i + 16) / sr, d) * Math.min(1, (m - i - 16) / 150); if (evn < 0) evn = 0; pas = (evn - ev) / 16; }
      let s = 0; for (let j = 0; j < h.length; j++) if (h[j] && w * (j + 1) < 2.8) s += h[j] * Math.sin(fa * (j + 1));
      this.poe(i0 + i, s * ev * g); fa += w; if (fa > TAU) fa -= TAU; ev += pas;
    }
    return this;
  }
  // rangido: puxa e solta excitando ressonâncias
  rangido(t, d, { f0 = 30, f1 = 60, res, g = 1, env = H } = {}) {
    let x = 0; const jeito = this.curva(7);
    while (x < d) { const u = x / d, f = mistura(f0, f1, u) * (0.6 + .8 * jeito(u)); const e = env(x, d) * this.e(.6, 1); this.modos(t + x, res.map(([a, b, c]) => [a * (1 + .06 * jeito(u)), b, c]), g * e); x += this.e(.85, 1.15) / f; }
    return this;
  }
  // curva aleatória suave e periódica em 0..1, com k pontos
  curva(k, lo = 0, hi = 1) {
    const p = Array.from({ length: k }, () => this.r());
    return u => { const x = (((u % 1) + 1) % 1) * k, i = Math.floor(x) % k, z = x - Math.floor(x), s = z * z * (3 - 2 * z); return lo + (hi - lo) * (p[i] * (1 - s) + p[(i + 1) % k] * s); };
  }
  // ruído contínuo do começo ao fim. Circular: o filtro dá uma volta antes, para entrar em regime.
  fundo({ tipo = 'lp', f = 400, q = .7, g = 1 } = {}) {
    const { n, sr, b } = this, x = new Float32Array(n), F = typeof f === 'function' ? f : () => f, Gn = typeof g === 'function' ? g : () => g, k = 1 / q;
    for (let i = 0; i < n; i++) x[i] = this.rn() * 2 - 1;
    let s1 = 0, s2 = 0, G, a1, a2, a3, ga = 0, gp = 0, gn = Gn(0) * this.gp;
    for (let v = this.circ ? 0 : 1; v < 2; v++) for (let i = 0; i < n; i++) {
      if ((i & 31) === 0) { G = Math.tan(Math.PI * lim(F(i / n), 15, sr * .45) / sr); a1 = 1 / (1 + G * (G + k)); a2 = G * a1; a3 = G * a2; ga = Gn(i / n) * this.gp; gn = Gn(Math.min(n, i + 32) / n) * this.gp; gp = (gn - ga) / 32; }
      const v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
      if (v) b[i] += (tipo === 'bp' ? v1 * k : tipo === 'lp' ? v2 : x[i] - k * v1 - v2) * ga; ga += gp;
    }
    return this;
  }
  // zumbido contínuo com número inteiro de ciclos
  zum(f, g = 1, h = [1]) {
    const c = this.circ ? Math.round(f * this.dur) / this.dur : f, w = TAU * c / this.sr, G = typeof g === 'function' ? g : null, fa = this.r() * TAU;
    let gv = G ? 0 : g * this.gp;
    for (let i = 0; i < this.n; i++) { if (G && (i & 15) === 0) gv = G(i / this.n) * this.gp; let s = 0; for (let j = 0; j < h.length; j++) if (h[j]) s += h[j] * Math.sin((w * i + fa) * (j + 1)); this.b[i] += s * gv; }
    return this;
  }
  eco(mix = .3, t60 = 1.5, corte = 3000) {
    const { n, sr, b } = this, w = new Float32Array(n), A = Math.exp(-TAU * corte / sr), des = this.canal * 23;
    for (const ms of [29.7, 37.1, 41.1, 43.7, 53.3, 61.7]) {
      const L = Math.round(ms * sr / 1000) + des, l = new Float32Array(L), fb = Math.pow(10, -3 * L / sr / t60); let p = 0, lp = 0;
      for (let v = this.circ ? 0 : 1; v < 2; v++) for (let i = 0; i < n; i++) { const y = l[p]; lp = y * (1 - A) + lp * A; l[p] = b[i] + lp * fb; if (v) w[i] += y / 3; if (++p === L) p = 0; }
    }
    for (const ms of [5, 1.7, 8.3]) {
      const L = Math.round(ms * sr / 1000) + (des >> 2), l = new Float32Array(L), o = new Float32Array(n); let p = 0;
      for (let v = this.circ ? 0 : 1; v < 2; v++) for (let i = 0; i < n; i++) { const y = l[p] - .6 * w[i]; l[p] = w[i] + .6 * y; if (v) o[i] = y; if (++p === L) p = 0; }
      w.set(o);
    }
    for (let i = 0; i < n; i++) b[i] = b[i] * (1 - mix * .5) + w[i] * mix;
    return this;
  }
  /* instrumentos */
  piano(t, m, v = .7, curto = 1) {
    const f = 440 * 2 ** ((m - 69) / 12), l = [];
    for (let k = 1; k <= 11; k++) {
      const fk = f * k * Math.sqrt(1 + .0004 * k * k), a = v * Math.abs(Math.sin(k * Math.PI / 7.7)) / k ** .9 * Math.exp(-(k - 1) * .42 * (1.25 - v)) * 1.6;
      const d = curto * lim(6 * 2 ** (-(m - 60) / 20), 1, 9) / (1 + .45 * (k - 1));
      l.push([fk, a * .6, d]); if (k < 5) l.push([fk * 1.0007, a * .4, d * 1.4]);
    }
    this.modos(t, l, .3); this.ruido(t, .05, { tipo: 'bp', f: 900 + f, q: .7, g: .1 * v, env: P(.002, .012) }); return this;
  }
  caixinha(t, m, v = .6) {
    const f = 440 * 2 ** ((m - 69) / 12);
    this.modos(t, [[f, .5, 1.9], [f * 2.003, .1, 1.1], [f * 5.42, .12, .35], [f * 9.1, .05, .12]], v); this.ruido(t, .02, { tipo: 'bp', f: 4500, q: 1, g: .05 * v, env: P(.001, .004) }); return this;
  }
  sino(t, m, v = .5) { const f = 440 * 2 ** ((m - 69) / 12); return this.modos(t, [[f, .5, 5], [f * 1.003, .3, 6], [f * 2.01, .3, 3], [f * 2.76, .18, 1.8], [f * 4.1, .1, 1], [f * 5.4, .06, .6]], v); }
  pad(t, d, m, { v = .3, a = 1.5, s = 2, brilho = 1.5 } = {}) {
    const f0 = 440 * 2 ** ((m - 69) / 12), { sr, n, b } = this, N = Math.round((d + s) * sr), i0 = Math.round(t * sr), env = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = i / sr, e = Math.min(1, x / a, (d + s - x) / s); env[i] = Math.sin(e * Math.PI / 2) ** 2 * v * this.gp; }
    for (const de of [-1.0022, 1.0018, 1]) for (let k = 1; k <= 8; k++) {
      const f = f0 * k * Math.abs(de); if (f > 3000) break;
      const w = TAU * f / sr, c = 2 * Math.cos(w), fa = (this.canais > 1 ? this.rn() : this.r()) * TAU, am = .33 / k ** brilho; let y1 = am * Math.sin(fa), y2 = am * Math.sin(fa - w), j = i0 % n;
      for (let i = 0; i < N; i++) { if (i0 + i >= n && !this.circ) break; b[j] += y1 * env[i]; const y = c * y1 - y2; y2 = y1; y1 = y; if (++j === n) j = 0; }
    }
    return this;
  }
  corda(t, m, v = .5, d = .22) { // arcada curta e áspera
    const f = 440 * 2 ** ((m - 69) / 12), l = []; for (let k = 1; k <= 14; k++) l.push([f * k * (1 + .0005 * this.r()), (k % 2 ? 1 : .7) / k ** .9, d * 2.2 / (1 + k * .07)]);
    this.modos(t, l, v * .4); this.ruido(t, .08, { f: f * 4, q: 1, g: v * .25, env: P(.008, .03) }); return this;
  }
  belisca(t, m, v = .5) { const f = 440 * 2 ** ((m - 69) / 12), l = []; for (let k = 1; k <= 8; k++) l.push([f * k, Math.abs(Math.sin(k * 1.05)) / k, 1.1 / k]); return this.modos(t, l, v * .7); }
  tambor(t, v = .7, f = 52) { this.tom(t, .5, { f: u => f * (1 + 1.6 * Math.exp(-u * 18)), g: v, env: P(.003, .12), h: [1, .5, .35, .25, .18, .1] }); return this.ruido(t, .06, { tipo: 'lp', f: 700, g: v * .5, env: P(.001, .012) }); }
}

/* ---------------- efeitos: d=duração, n=nível, v=variações, laco, cat ---------------- */
const madeira = (f, a = 1) => [[f, a, .16], [f * 1.68, a * .6, .1], [f * 2.53, a * .4, .07], [f * 4.1, a * .2, .04]];
const metal = (f, a = 1, d = 1) => [[f, a, .7 * d], [f * 1.51, a * .7, .6 * d], [f * 2.32, a * .6, .45 * d], [f * 3.17, a * .4, .3 * d], [f * 4.63, a * .3, .2 * d], [f * 6.9, a * .15, .1 * d]];
const estalo = (K, t, f = 2500, g = 1) => K.ruido(t, .03, { f, q: 1.2, g: g * 1.6, env: P(.0008, .005) }).modos(t, [[f * .8, g * .4, .03], [f * 1.7, g * .25, .02]]);
const trinco = (K, t, g = 1) => { estalo(K, t, 1700, g); K.modos(t, metal(620, .25 * g, .15)); K.modos(t + .002, madeira(170, .5 * g)); };
const folha = (K, t, d, g = 1, f = 4200) => { for (let x = 0; x < d; x += K.e(.012, .05)) K.ruido(t + x, K.e(.01, .05), { tipo: 'bp', f: K.e(f * .55, f * 1.5), q: .9, g: g * K.e(.2, 1) * H(x + .02, d + .04), env: P(.003, .012) }); };
const pisada = (K, corpo) => { corpo(0.004, 1); corpo(K.e(.075, .1), K.e(.4, .6)); };
const mus = (K, l, inst, v = .5) => l.forEach(([t, m]) => K[inst](t, m, v));
const cad = (lig, per) => u => { const x = u % per; return x < lig ? Math.min(1, x / .01, (lig - x) / .01) : 0; };
const disca = K => { const n = K.digito === 0 ? 10 : K.digito, volta = .25 + n * .07; K.ruido(0, volta, { f: 1500, q: 1, g: .15, env: Q(.02, .03) }); for (let i = 0; i <= n; i++) estalo(K, .02 + i * .07, 2100, .22); estalo(K, volta + .02, 900, .9); for (let i = 0; i < n; i++) { estalo(K, volta + .2 + i * .1, 1500, .5); K.modos(volta + .2 + i * .1, metal(900, .06, .2)); } K.ruido(volta + .15, n * .1, { f: 700, q: 2, g: .2, env: Q(.03, .03) }); K.modos(volta + .22 + n * .1, metal(1250, .3, .5)); };

const S = {
  'passo.madeira': { d: .42, n: .06, v: 5, f: K => { const f = K.e(95, 125); pisada(K, (t, g) => { K.modos(t, madeira(f, g)); K.ruido(t, .06, { tipo: 'lp', f: 900, g: g * .5, env: P(.002, .015) }); }); if (K.r() < .35) K.rangido(.1, .14, { f0: 60, f1: 90, res: [[640, .05, .03], [1100, .03, .02]] }); } },
  'passo.concreto': { d: .32, n: .05, v: 5, f: K => pisada(K, (t, g) => { K.modos(t, [[K.e(130, 160), .5 * g, .06]]); K.ruido(t, .07, { f: K.e(1100, 1500), q: .6, g, env: P(.002, .013) }); K.ruido(t + .01, .09, { tipo: 'hp', f: 3500, g: .16 * g, env: P(.01, .02) }); }) },
  'passo.terra': { d: .4, n: .045, v: 5, f: K => pisada(K, (t, g) => { K.modos(t, [[90, .6 * g, .07]]); K.ruido(t, .12, { tipo: 'lp', f: 750, g: g * .9, env: P(.008, .03) }); for (let i = 0; i < 9; i++) K.ruido(t + K.e(0, .13), .02, { f: K.e(1200, 3500), q: 1.5, g: K.e(.1, .4) * g, env: P(.001, .005) }); }) },
  'passo.metal': { d: .8, n: .06, v: 5, f: K => { const f = K.e(210, 250); pisada(K, (t, g) => { K.modos(t, metal(f, .5 * g, .9)); K.ruido(t, .05, { f: 1800, q: .7, g: .6 * g, env: P(.001, .01) }); }); } },
  'passo.tapete': { d: .32, n: .028, v: 5, f: K => pisada(K, (t, g) => { K.modos(t, [[K.e(85, 105), .7 * g, .08], [210, .2 * g, .05]]); K.ruido(t, .13, { tipo: 'lp', f: 600, g: .8 * g, env: P(.015, .03) }); }) },
  'passo.agua': { d: .6, n: .06, v: 4, f: K => { K.ruido(0, .3, { f: u => 700 + 1800 * u, q: .7, g: .9, env: P(.02, .08) }); for (let i = 0; i < 14; i++) { const f = K.e(500, 1600); K.tom(K.e(.03, .4), .04, { f: u => f * (1 + .6 * u), g: .16, env: P(.002, .012) }); } } },
  'passo.grama': { d: .4, n: .04, v: 4, f: K => { folha(K, 0, .28, .6, 3200); K.modos(.01, [[95, .4, .07]]); } },

  'porta.abre': { d: 1.7, n: .08, v: 2, f: K => { trinco(K, .01, .8); K.ruido(.12, 1.2, { tipo: 'lp', f: 420, g: .3 }); K.rangido(.18, 1.15, { f0: 26, f1: 55, g: .22, res: [[410, 1, .05], [690, .7, .04], [1240, .5, .03], [2100, .25, .02]] }); } },
  'porta.fecha': { d: 1.1, n: .12, f: K => { K.ruido(0, .3, { tipo: 'lp', f: 500, g: .3, env: (t, d) => (t / d) ** 2 }); K.modos(.3, madeira(78, 1.4)); K.modos(.3, [[150, .7, .3]]); K.ruido(.3, .2, { tipo: 'lp', f: 1100, g: 1, env: P(.001, .03) }); trinco(K, .345, .7); } },
  'porta.trancada': { d: .75, n: .09, v: 2, f: K => { for (const t of [.01, .15, .31]) { trinco(K, t + K.e(0, .02), K.e(.5, .9)); K.modos(t + .02, madeira(K.e(120, 140), .7)); } } },
  'porta.range': { d: 2.4, n: .06, v: 2, f: K => K.rangido(.03, 2.2, { f0: 14, f1: K.e(38, 60), g: .4, res: [[380, 1, .07], [655, .8, .05], [1130, .6, .04], [1980, .35, .03]] }) },
  'porta.destranca': { d: .8, n: .09, f: K => { K.ruido(.0, .15, { f: 3200, q: 1, g: .25 }); for (let i = 0; i < 4; i++) estalo(K, .06 + i * .045, 3000, .3); trinco(K, .36, 1); K.modos(.36, metal(410, .4, .3)); K.modos(.38, madeira(130, .7)); } },
  'porta.bate': { d: 1.3, n: .13, f: K => { for (const t of [.01, .3, .59]) { K.modos(t, madeira(K.e(105, 115), 1)); K.modos(t, [[62, .7, .25]]); K.ruido(t, .05, { tipo: 'lp', f: 1500, g: .6, env: P(.001, .01) }); } } },
  'porta.metal': { d: 2.6, n: .12, f: K => { K.rangido(0, .9, { f0: 30, f1: 70, g: .12, res: metal(330, 1, .15) }); K.modos(.95, metal(92, 1, 2.6)); K.modos(.95, metal(147, .6, 2)); K.ruido(.95, .15, { tipo: 'lp', f: 1600, g: 1, env: P(.001, .03) }); estalo(K, 1.06, 1500, .8); } },

  'gaveta.abre': { d: .8, n: .06, v: 2, f: K => { K.ruido(.01, .5, { f: u => 500 + 500 * u, q: .8, g: .7, env: (t, d) => H(t, d) * (.7 + .3 * Math.sin(t * 90)) }); K.rangido(.03, .4, { f0: 50, f1: 80, g: .08, res: [[520, 1, .03], [930, .6, .03]] }); K.modos(.52, madeira(165, .8)); } },
  'gaveta.fecha': { d: .7, n: .08, f: K => { K.ruido(0, .32, { f: u => 900 - 350 * u, q: .8, g: .6, env: (t, d) => t / d }); K.modos(.32, madeira(140, 1.3)); K.ruido(.32, .06, { tipo: 'lp', f: 1400, g: .8, env: P(.001, .012) }); } },
  'gaveta.trancada': { d: .45, n: .07, f: K => { for (const t of [.01, .12, .2]) { K.modos(t, madeira(190, .8)); estalo(K, t + .008, 1900, .5); } } },
  'cadeado.gira': { d: .16, n: .05, v: 4, f: K => { estalo(K, .004, K.e(2600, 3100), .7); K.modos(.004, metal(K.e(1500, 1650), .16, .1)); estalo(K, .05, 2100, .35); } },
  'cadeado.erra': { d: .6, n: .08, f: K => { for (const [t, g] of [[.005, 1], [.12, .7], [.21, .5]]) { K.modos(t, metal(740, .5 * g, .25)); estalo(K, t, 1800, .8 * g); } } },
  'cadeado.abre': { d: .9, n: .09, f: K => { estalo(K, .01, 2400, .7); estalo(K, .13, 1500, 1); K.modos(.13, metal(980, .5, .6)); K.modos(.17, metal(1430, .3, .7)); K.modos(.34, metal(860, .25, .4)); } },
  'chave.pega': { d: .8, n: .06, v: 3, f: K => { for (let i = 0; i < 9; i++) K.modos(K.e(0, .38), metal(K.e(2100, 3600), K.e(.1, .35), .4)); } },
  'chave.gira': { d: .8, n: .07, f: K => { for (let i = 0; i < 6; i++) estalo(K, .01 + i * .03, K.e(2800, 3800), .3); K.ruido(.22, .2, { f: 1300, q: 2, g: .4 }); trinco(K, .44, 1); K.modos(.44, metal(1200, .3, .4)); } },
  'interruptor': { d: .2, n: .07, v: 2, f: K => { estalo(K, .004, 1900, 1); K.modos(.004, madeira(320, .5)); estalo(K, .024, 3000, .4); } },
  'botao': { d: .22, n: .06, f: K => { K.modos(.004, madeira(420, .7)); estalo(K, .004, 1400, .5); estalo(K, .09, 2200, .35); } },
  'alavanca': { d: 1.1, n: .11, f: K => { K.rangido(0, .4, { f0: 40, f1: 60, g: .15, res: metal(480, 1, .1) }); K.modos(.42, metal(190, 1, .8)); K.ruido(.42, .1, { tipo: 'lp', f: 2000, g: 1, env: P(.001, .02) }); K.modos(.5, metal(310, .3, .5)); } },
  'lanterna': { d: .15, n: .045, f: K => { estalo(K, .003, 2700, .8); estalo(K, .035, 3400, .4); } },
  'disjuntor': { d: 1.4, n: .13, f: K => { K.modos(.005, madeira(150, 1.2)); estalo(K, .005, 1300, 1.4); K.modos(.005, metal(260, .5, .5)); K.tom(.05, 1.3, { f: 120, g: .22, env: P(.05, .4), h: [1, .6, .5, .3, .2] }); } },
  'lampada.zumbido': { d: 4, n: .02, laco: 1, f: K => { const c = K.curva(16, .5, 1); K.zum(120, c, [.5, .8, .5, .5, .3, .3, .2]); K.fundo({ tipo: 'bp', f: 5000, q: 1, g: u => .04 * c(u) }); } },

  'papel': { d: .55, n: .04, v: 3, f: K => folha(K, .005, .42, 1) },
  'papel.rasga': { d: .8, n: .07, f: K => { for (let x = 0; x < .55; x += K.e(.004, .011)) K.ruido(.01 + x, .012, { f: K.e(2200, 5000), q: .8, g: K.e(.4, 1) * (.5 + x), env: P(.001, .004) }); } },
  'livro.abre': { d: .8, n: .05, f: K => { K.modos(.005, madeira(210, .5)); K.rangido(.03, .25, { f0: 45, f1: 60, g: .06, res: [[700, 1, .02], [1300, .5, .02]] }); folha(K, .22, .4, .8, 3400); } },
  'livro.fecha': { d: .5, n: .08, f: K => { folha(K, 0, .14, .4, 3000); K.modos(.15, madeira(145, 1.1)); K.ruido(.15, .1, { tipo: 'lp', f: 1300, g: 1.1, env: P(.002, .02) }); } },
  'livro.pagina': { d: .5, n: .04, v: 3, f: K => { K.ruido(.01, .3, { f: u => 1700 + 3200 * u, q: .8, g: .5 }); folha(K, .06, .3, .6, 4600); } },
  'vidro.toca': { d: 1.3, n: .06, v: 2, f: K => { const f = K.e(1500, 1900); K.modos(.003, [[f, .6, 1.1], [f * 2.32, .4, .7], [f * 4.25, .3, .35], [f * 6.1, .15, .15]]); estalo(K, .003, 5000, .3); } },
  'vidro.quebra': { d: 1.8, n: .13, f: K => { K.ruido(.003, .25, { tipo: 'hp', f: 2500, g: 1.2, env: P(.001, .04) }); K.modos(.003, madeira(230, .4)); for (let i = 0; i < 55; i++) { const x = K.r() ** 2.2 * 1.3, f = K.e(1900, 7500); K.modos(.004 + x, [[f, .4 * (1.4 - x) * K.r(), K.e(.05, .3)], [f * 1.63, .2 * K.r(), .1]]); } } },
  'metal.bate': { d: 2, n: .11, v: 2, f: K => { const f = K.e(270, 330); K.modos(.003, metal(f, 1, 2.2)); K.modos(.003, metal(f * 1.27, .4, 1.6)); K.ruido(.003, .04, { f: 2600, q: .6, g: 1, env: P(.001, .006) }); } },
  'metal.range': { d: 2, n: .06, f: K => K.rangido(.02, 1.85, { f0: 35, f1: 95, g: .2, res: [[520, 1, .12], [870, .8, .1], [1460, .7, .08], [2350, .5, .05]] }) },
  'metal.corrente': { d: 1.2, n: .08, f: K => { for (let i = 0; i < 26; i++) K.modos(K.e(0, .85), metal(K.e(900, 2300), K.e(.15, .5), .25)); } },
  'pedra.arrasta': { d: 2.6, n: .12, f: K => { const c = K.curva(40, .35, 1), e = (t, d) => Q(.25, .3)(t, d) * c(t / d); K.ruido(0, 2.3, { tipo: 'lp', f: 260, g: 1.6, env: e }); K.ruido(0, 2.3, { f: 900, q: .7, g: 1.1, env: e }); for (let i = 0; i < 60; i++) K.ruido(K.e(.1, 2.2), .02, { f: K.e(700, 2600), q: 1.5, g: K.e(.2, .7), env: P(.001, .005) }); K.modos(2.28, [[68, 1.3, .3], [140, .6, .15], [320, .4, .08]]); } },
  'movel.arrasta': { d: 1.8, n: .1, f: K => { K.rangido(.02, 1.5, { f0: 55, f1: 75, g: .25, env: Q(.12, .2), res: [[180, 1, .06], [330, .8, .05], [610, .5, .03], [1250, .25, .02]] }); K.ruido(0, 1.55, { f: 500, q: .7, g: .6, env: Q(.1, .15) }); K.modos(1.56, madeira(95, .8)); } },
  'madeira.range': { d: 1.5, n: .04, v: 3, f: K => K.rangido(.02, K.e(.6, 1.2), { f0: K.e(10, 20), f1: K.e(25, 50), g: .4, res: [[K.e(260, 340), 1, .08], [590, .7, .05], [1020, .4, .03]] }) },
  'mecanismo': { d: 2.4, n: .1, f: K => { for (let i = 0; i < 11; i++) { const t = .02 + i * .13; estalo(K, t, 1500 + (i % 2) * 500, .5); K.modos(t, metal(430 + (i % 3) * 60, .16, .3)); } K.ruido(0, 1.5, { f: 480, q: 1.2, g: .35, env: Q(.1, .1) }); K.modos(1.62, metal(150, 1, 1.1)); K.modos(1.62, madeira(85, 1)); K.ruido(1.62, .08, { tipo: 'lp', f: 1700, g: .9, env: P(.001, .016) }); } },
  'engrenagem': { d: 2, n: .06, laco: 1, f: K => { for (let i = 0; i < 16; i++) { K.modos(i / 8, metal(520 + 90 * (i % 4), .3, .3)); estalo(K, i / 8, 1900, .5); estalo(K, i / 8 + .055, 1300, .25); } K.fundo({ tipo: 'bp', f: 420, q: 1.5, g: .25 }); } },
  'cofre.gira': { d: .3, n: .045, v: 3, f: K => { for (let i = 0; i < 5; i++) estalo(K, .005 + i * .045, K.e(3000, 3600), .3 + .1 * (i % 2)); K.modos(.005, metal(1100, .06, .3)); } },

  'relogio.tique': { d: 2, n: .025, laco: 1, f: K => { for (let i = 0; i < 4; i++) { const f = i % 2 ? 2300 : 2900; estalo(K, i * .5 + .004, f, i % 2 ? .5 : .7); K.modos(i * .5 + .004, metal(f * .7, .1, .12)); } } },
  'relogio.pendulo': { d: 4, n: .05, laco: 1, f: K => { for (let i = 0; i < 4; i++) { K.modos(i + .004, madeira(i % 2 ? 330 : 420, 1)); estalo(K, i + .004, i % 2 ? 1300 : 1700, .7); estalo(K, i + .05, 1100, .25); } } },
  'relogio.badala': { d: 5, n: .11, f: K => { const f = 233; K.modos(.004, [[f / 2, .3, 4.5], [f, .8, 5], [f * 1.004, .5, 5.5], [f * 2.02, .6, 3.2], [f * 2.98, .4, 2], [f * 4.12, .3, 1.3], [f * 5.43, .2, .8], [f * 8.1, .1, .3]]); K.ruido(.004, .05, { f: 1200, q: .7, g: .4, env: P(.001, .01) }); } },
  'relogio.corda': { d: 1.5, n: .05, f: K => { for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) estalo(K, .01 + k * .47 + i * .036, 2300 + i * 90, .4); } },

  'telefone.toca': { d: 5, n: .11, laco: 1, f: K => { for (let i = 0; i < 25; i++) { const t = .004 + i * .04, f = i % 2 ? 1180 : 1420; K.modos(t, [[f, .4, .7], [f * 2.71, .3, .4], [f * 5.1, .12, .15]]); estalo(K, t, 3000, .1); } } },
  'telefone.disca': { d: 2.6, n: .06, digitos: 1, f: disca },
  'telefone.linha': { d: 2, n: .04, laco: 1, f: K => { K.zum(425, 1, [1, .08, .1]); K.fundo({ tipo: 'bp', f: 1500, q: .5, g: .1 }); } },
  'telefone.chama': { d: 5, n: .04, laco: 1, f: K => { const c = cad(1, 5); K.zum(425, u => c(u * 5), [1, .08, .1]); K.fundo({ tipo: 'bp', f: 1500, q: .5, g: .05 }); } },
  'telefone.ocupado': { d: 2, n: .05, laco: 1, f: K => { const c = cad(.25, .5); K.zum(425, u => c(u * 2), [1, .08, .1]); } },
  'telefone.gancho': { d: .5, n: .08, f: K => { K.modos(.005, madeira(260, 1)); estalo(K, .005, 1500, .7); K.modos(.06, metal(1300, .15, .8)); estalo(K, .07, 1900, .4); } },
  'radio.chiado': { d: 6, n: .045, laco: 1, f: K => { const c = K.curva(40, .5, 1); K.fundo({ tipo: 'bp', f: 2300, q: .5, g: c }); K.zum(2100, K.curva(9, 0, .03)); K.zum(120, .03, [1, 1, .5]); for (let i = 0; i < 25; i++) estalo(K, K.e(0, 6), K.e(1500, 4000), K.e(.1, .8)); } },
  'radio.sintoniza': { d: 1.8, n: .06, v: 2, f: K => { const c = K.curva(12, .2, 1), a = K.curva(5, 300, 2600); K.ruido(0, 1.75, { f: u => 1200 + 1600 * c(u), q: .7, g: .8, env: (t, d) => Q(.03, .1)(t, d) * c(t / d) }); K.tom(.1, 1.5, { f: a, g: .16, env: Q(.2, .3) }); K.tom(.5, .8, { f: u => 3000 - 2500 * u, g: .07 }); } },
  'fita.aperta': { d: .4, n: .09, f: K => { K.modos(.004, madeira(230, 1)); estalo(K, .004, 1600, .8); estalo(K, .07, 1100, .8); K.modos(.07, metal(560, .25, .2)); } },
  'fita.para': { d: .35, n: .09, f: K => { estalo(K, .004, 1300, 1); K.modos(.004, madeira(200, 1)); K.modos(.03, metal(700, .15, .2)); } },
  'fita.rebobina': { d: 3, n: .05, laco: 1, f: K => { const c = K.curva(12, .8, 1); K.fundo({ tipo: 'bp', f: 1900, q: 2, g: u => .7 * c(u) }); K.zum(610, .1, [1, .6, .4, .2]); K.zum(24, .0); for (let i = 0; i < 66; i++) estalo(K, i / 22, 2500, .12); } },
  'fita.chiado': { d: 5, n: .02, laco: 1, f: K => { K.fundo({ tipo: 'hp', f: 2800, g: .5 }); K.fundo({ tipo: 'bp', f: 900, q: .5, g: K.curva(9, .1, .2) }); K.zum(60, .03, [1, 1, .6]); } },

  'gerador.liga': { d: 3.4, n: .12, f: K => { for (const t of [.02, .5]) K.ruido(t, .35, { f: u => 300 + 900 * Math.sin(u * 3), q: 1.5, g: .7 }); let x = .95; while (x < 3.3) { const u = (x - .95) / 2.35, g = Math.min(1, .5 + u) * Math.min(1, (3.35 - x) / .4); K.modos(x, [[74, g, .08], [148, g * .7, .06], [260, g * .4, .05]]); K.ruido(x, .03, { tipo: 'lp', f: 1500, g: g * .6, env: P(.002, .009) }); x += 1 / mistura(9, 27, Math.min(1, u * 1.6)); } } },
  'gerador': { d: 3, n: .09, laco: 1, f: K => { for (let i = 0; i < 81; i++) { const g = K.e(.8, 1); K.modos(i / 27, [[74, g, .09], [148, .7 * g, .06], [262, .5 * g, .05], [530, .2 * g, .03]]); K.ruido(i / 27, .028, { tipo: 'lp', f: 1700, g: .5 * g, env: P(.002, .008) }); } K.zum(120, .12, [1, .8, .5, .3]); } },
  'gerador.falha': { d: 2.6, n: .1, f: K => { let x = .01, f = 27; while (x < 2.3) { const g = K.e(.4, 1) * (1 - x / 3); K.modos(x, [[74, g, .09], [148, .7 * g, .06], [262, .5 * g, .05]]); K.ruido(x, .03, { tipo: 'lp', f: 1500, g: .6 * g, env: P(.002, .01) }); f *= .955; x += 1 / Math.max(4, f) * K.e(.8, 1.3); } } },
  'faisca': { d: .7, n: .09, v: 3, f: K => { for (let i = 0; i < 22; i++) { const x = K.r() ** 1.6 * .5; K.ruido(.003 + x, .02, { tipo: 'hp', f: 2500, g: K.e(.3, 1), env: P(.0005, .004) }); } K.tom(.01, .3, { f: 120, g: .4, env: P(.005, .08), h: [.4, .6, .6, .6, .5, .5, .4, .4] }); } },
  'agua.pinga': { d: .6, n: .04, v: 4, f: K => { const f = K.e(750, 1300); K.tom(.004, .14, { f: u => f * (1 + .7 * u * u), g: .8, env: P(.002, .03) }); K.tom(.06, .1, { f: u => f * 1.5 * (1 + .4 * u), g: .25, env: P(.002, .02) }); K.ruido(.002, .02, { tipo: 'hp', f: 3000, g: .2, env: P(.0005, .004) }); K.eco(.35, .5, 2500); } },
  'agua.corre': { d: 4, n: .06, laco: 1, f: K => { K.fundo({ tipo: 'bp', f: 1500, q: .5, g: K.curva(20, .4, .7) }); for (let i = 0; i < 150; i++) { const f = K.e(400, 1500); K.tom(K.e(0, 4), .05, { f: u => f * (1 + .5 * u), g: K.e(.05, .3), env: P(.004, .014) }); } } },
  'cano': { d: 2.4, n: .08, v: 2, f: K => { for (const [t, g] of [[.005, 1], [K.e(.25, .35), .6], [K.e(.6, .8), .35]]) K.modos(t, [[172, g, .9], [418, .7 * g, .8], [795, .5 * g, .6], [1290, .3 * g, .3]]); K.ruido(.1, 2, { f: 380, q: 3, g: .2 }); } },
  'vento': { d: 10, n: .05, laco: 1, f: K => { const c = K.curva(6), g = K.curva(9, .3, 1); K.fundo({ tipo: 'bp', f: u => 280 + 520 * c(u), q: 3, g }); K.fundo({ tipo: 'bp', f: u => 700 + 700 * c(u), q: 6, g: u => .4 * g(u) * c(u) }); K.fundo({ tipo: 'lp', f: 220, g: .5 }); } },
  'chuva': { d: 6, n: .06, laco: 1, f: K => { K.fundo({ tipo: 'hp', f: 1500, g: K.curva(12, .22, .3) }); K.fundo({ tipo: 'bp', f: 600, q: .5, g: .25 }); for (let i = 0; i < 420; i++) K.ruido(K.e(0, 6), .015, { f: K.e(1200, 5500), q: 2, g: K.r() ** 3 * 1.6, env: P(.001, .004) }); } },
  'trovao': { d: 6, n: .16, v: 2, f: K => { K.ruido(.01, .5, { tipo: 'lp', f: u => 4000 * (1 - u) + 300, g: 1.3, env: P(.004, .11) }); const c = K.curva(22, .15, 1); K.ruido(.05, 5.7, { tipo: 'lp', f: u => 520 - 380 * u, g: 2.6, env: (t, d) => P(.15, 1.5)(t) * c(t / d) }); K.ruido(.05, 5, { f: 420, q: .7, g: .7, env: t => P(.1, .8)(t) * c(t / 5) }); } },
  'trovao.longe': { d: 6, n: .05, v: 2, f: K => { const c = K.curva(18, .1, 1); K.ruido(0, 5.8, { tipo: 'lp', f: u => 330 - 180 * u, g: 2, env: (t, d) => H(t / d < .25 ? t * 2 : t * .667 + d * .333, d) * c(t / d) }); } },
  'rato': { d: 1, n: .035, v: 3, f: K => { for (let i = 0; i < 3; i++) { const f = K.e(3300, 4600); if (K.r() < .75) K.tom(.02 + i * .16, .07, { f: u => f * (1 + .25 * Math.sin(u * 3)), g: .3 }); } for (let i = 0; i < 16; i++) K.ruido(.2 + i * .042 + K.e(0, .012), .015, { f: K.e(1500, 2800), q: 1.5, g: .5, env: P(.001, .004) }); } },
  'carro.longe': { d: 7, n: .04, f: K => { const e = (t, d) => H(t, d) ** 2; K.ruido(0, 6.95, { tipo: 'lp', f: u => 350 + 450 * Math.sin(Math.PI * u), g: 1, env: e }); K.tom(0, 6.95, { f: u => 82 - 12 / (1 + Math.exp(-(u - .5) * 14)), g: .35, env: e, h: [.6, 1, .5, .4, .2, .1] }); } },
  'carro.motor': { d: 3, n: .08, laco: 1, f: K => { for (let i = 0; i < 78; i++) { const g = K.e(.85, 1) * (i % 4 ? .8 : 1); K.modos(i / 26, [[52, .8 * g, .1], [104, g, .07], [215, .6 * g, .05], [430, .25 * g, .03]]); } K.fundo({ tipo: 'bp', f: 700, q: .6, g: .12 }); K.zum(26, .25, [1, .8, .6, .5, .3, .3, .2]); } },
  'carro.liga': { d: 2.8, n: .1, f: K => { for (let i = 0; i < 9; i++) K.tom(.02 + i * .12, .11, { f: u => 95 + 25 * Math.sin(u * 3), g: .5, h: [.5, .8, .6, .5, .3, .2] }); let x = 1.12; while (x < 2.7) { const g = Math.min(1, (2.75 - x) / .3); K.modos(x, [[56, .8 * g, .1], [112, g, .07], [230, .6 * g, .05], [470, .3 * g, .03]]); x += 1 / mistura(44, 26, Math.min(1, (x - 1.1) * 1.4)); } } },

  'camera.foto': { d: .6, n: .09, f: K => { estalo(K, .003, 2300, 1); K.modos(.003, metal(1500, .2, .15)); estalo(K, .055, 1600, .9); K.ruido(.06, .28, { f: u => 2500 + 1500 * u, q: 4, g: .3 }); estalo(K, .37, 1900, .5); } },
  'camera.avanca': { d: .8, n: .05, f: K => { for (let i = 0; i < 16; i++) estalo(K, .01 + i * .035, 2600 + i * 40, .35); K.ruido(0, .58, { f: 1400, q: 2, g: .25, env: Q(.03, .05) }); estalo(K, .62, 1500, .7); } },
  'caderno.abre': { d: .5, n: .04, f: K => { K.modos(.004, madeira(280, .35)); folha(K, .05, .34, .8, 3700); } },
  'caderno.fecha': { d: .4, n: .05, f: K => { folha(K, 0, .1, .5, 3700); K.modos(.11, madeira(210, .8)); K.ruido(.11, .06, { tipo: 'lp', f: 1600, g: .7, env: P(.001, .013) }); } },
  'caderno.escreve': { d: .8, n: .022, v: 3, f: K => { let x = .01; while (x < .55) { const d = K.e(.05, .13), f = K.e(2600, 4300); K.ruido(x, d, { f: u => f * (1 + .3 * u), q: 1.4, g: K.e(.5, 1) }); x += d + K.e(.01, .05); } } },
  'item.pega': { d: .7, n: .05, f: K => { folha(K, 0, .1, .5, 2600); K.modos(.04, [[587, .3, .45], [880, .22, .5], [1174, .08, .3]]); } },
  'item.larga': { d: .35, n: .05, f: K => { K.modos(.004, madeira(180, 1)); K.ruido(.004, .06, { tipo: 'lp', f: 1200, g: .6, env: P(.001, .014) }); K.modos(.09, madeira(210, .35)); } },
  'item.usa': { d: .6, n: .05, f: K => { estalo(K, .004, 1700, .6); K.modos(.03, [[440, .25, .4], [660, .2, .4]]); } },
  'enigma.resolvido': { d: 3.6, n: .08, baixa: 1, f: K => { mus(K, [[0, 62], [.17, 69], [.34, 74], [.51, 76], [.72, 81]], 'sino', .3); K.pad(.1, 1.2, 62, { v: .16, a: .4, s: 1.8 }); K.pad(.1, 1.2, 69, { v: .12, a: .4, s: 1.8 }); K.eco(.35, 1.8); } },
  'erro': { d: .7, n: .06, f: K => { K.modos(.004, [[147, .8, .3], [156, .6, .3], [294, .4, .2], [440, .2, .1]]); K.modos(.16, [[139, .9, .45], [147, .6, .45], [278, .5, .3], [415, .2, .15]]); } },
  'dica': { d: 1.8, n: .045, f: K => { K.caixinha(.004, 81, .5); K.caixinha(.16, 88, .4); K.eco(.3, 1.2); } },
  'descoberta': { d: 6, n: .13, baixa: 1, f: K => { K.tambor(.01, 1, 44); K.modos(.01, metal(73.4, .5, 5)); for (const m of [38, 45, 50, 53, 57, 64]) K.pad(.05, 1.6, m, { v: .16, a: .5, s: 3.6, brilho: 1.2 }); mus(K, [[.5, 69], [1, 70], [1.5, 76]], 'piano', .7); K.eco(.4, 2.4); } },
  'susto': { d: 3, n: .17, baixa: 1, f: K => { K.tambor(.004, 1.2, 48); for (const m of [50, 56, 57, 63, 68, 75]) { const f = 440 * 2 ** ((m - 69) / 12); K.tom(.004, 2.6, { f: u => f * (1 + .012 * u), g: .25, env: P(.006, .6), h: [1, .7, .5, .4, .3, .2] }); } K.eco(.35, 1.8); } },

  'coracao': { d: 2, n: .07, laco: 1, f: K => { for (let i = 0; i < 2; i++) for (const [t, g] of [[.02, 1], [.3, .7]]) { K.modos(i + t, [[58, 1.4 * g, .17], [116, .6 * g, .11], [232, .7 * g, .08], [350, .4 * g, .06], [470, .15 * g, .04]]); K.ruido(i + t, .05, { tipo: 'lp', f: 420, g: .8 * g, env: P(.006, .016) }); } } },
  'respiracao': { d: 6, n: .03, laco: 1, f: K => { for (let i = 0; i < 2; i++) { const t = i * 3 + .05; K.ruido(t, 1.05, { f: u => 1300 + 900 * u, q: 1.1, g: .5 }); K.ruido(t + 1.3, 1.4, { f: u => 1000 - 380 * u, q: 1.1, g: .75, env: (x, d) => Math.sin(Math.PI * Math.sqrt(x / d)) }); } } },
  'sussurro': { d: 7, n: .03, laco: 1, f: K => { for (let v = 0; v < 2; v++) { let x = K.e(0, .5); while (x < 6.9) { const d = K.e(.07, .24), f = K.e(700, 2300), b = K.r() < .3; K.ruido(x, d, { f: b ? 5200 : f, q: b ? 1 : 4, g: b ? .3 : .9 }); if (!b) K.ruido(x, d, { f: f * 1.9, q: 5, g: .4 }); x += d + (K.r() < .16 ? K.e(.3, .8) : K.e(0, .06)); } } K.eco(.5, 1.6, 2600); } },
  'alarme': { d: 2, n: .11, laco: 1, f: K => { const g = u => { const x = (u * 4) % 1; return Math.min(1, x / .03, Math.max(0, (.62 - x) / .03)); }; for (const f of [620, 743]) K.zum(f, u => Math.max(0, g(u)) * .5, [1, 0, .4, 0, .25, 0, .12]); } },
  'bipe': { d: .16, n: .05, f: K => K.tom(.002, .13, { f: 1046, g: .5, env: Q(.004, .02), h: [1, .1, .15] }) },
  'ui.clique': { d: .09, n: .03, f: K => { K.modos(.002, [[720, .5, .04], [1300, .3, .025]]); estalo(K, .002, 2400, .3); } },
  'arranha': { d: 1.9, n: .06, v: 2, f: K => { K.rangido(.04, 1.7, { f0: K.e(38, 50), f1: K.e(70, 95), g: .3, env: Q(.15, .3), res: [[720, 1, .03], [1650, .8, .02], [2900, .4, .012]] }); K.ruido(.04, 1.7, { f: 2300, q: .9, g: .3, env: Q(.2, .3) }); } },
  'madeira.cai': { d: 4.2, n: .15, f: K => { K.rangido(0, 1, { f0: 14, f1: 60, g: .35, res: [[240, 1, .1], [610, .7, .05]] }); K.modos(1.15, madeira(58, 1.6)); K.ruido(1.15, 1.1, { tipo: 'lp', f: 700, q: .5, g: 1, env: P(.002, .2) }); K.modos(1.34, madeira(92, .9)); K.modos(1.62, madeira(120, .4)); K.eco(.5, 3.2, 1700); } },
  'cadeira.range': { d: 1.8, n: .05, f: K => { K.rangido(.05, .7, { f0: 22, f1: 44, g: .4, res: [[410, 1, .07], [930, .6, .04]] }); K.rangido(1, .5, { f0: 40, f1: 20, g: .3, res: [[380, 1, .07], [870, .6, .04]] }); K.eco(.2, .8, 2200); } },
  'pancada': { d: .7, n: .15, v: 2, f: K => { K.tom(.003, .4, { f: u => 95 - 50 * u, g: 1, env: P(.002, .07) }); K.ruido(.003, .2, { tipo: 'lp', f: 520, q: .6, g: 1, env: P(.002, .035) }); } },
  'tosse': { d: 1.7, n: .07, v: 2, f: K => { for (const [t, g] of [[.03, 1], [.42, .7], [.78, .8]]) { K.ruido(t, .28, { f: u => 700 - 260 * u, q: 1.1, g, env: P(.01, .07) }); K.tom(t + .01, .2, { f: u => 128 - 30 * u, g: g * .5, env: P(.012, .06), h: [1, .8, .6, .4, .3] }); } K.ruido(1.1, .55, { f: 900, q: 2, g: .2 }); } },
  'fogo': { d: 5, n: .08, laco: 1, f: K => { K.fundo({ tipo: 'lp', f: 260, q: .6, g: K.curva(14, .7, 1.4) }); K.fundo({ tipo: 'bp', f: 900, q: .5, g: K.curva(18, .1, .3) }); for (let i = 0; i < 70; i++) estalo(K, K.e(0, 4.9), K.e(900, 3200), K.e(.1, .7)); } },
  'manivela': { d: 4.6, n: .05, f: K => { for (let i = 0; i < 17; i++) { const t = .05 + i * .26; estalo(K, t, 1500, .7); K.modos(t, metal(620, .12, .1)); } K.rangido(0, 4.4, { f0: 18, f1: 22, g: .16, env: Q(.2, .3), res: [[520, 1, .05], [1300, .5, .03]] }); } },
  'tec': { d: .14, n: .1, f: K => { estalo(K, .003, 1500, 1); K.modos(.003, madeira(330, .5)); K.ruido(.003, .03, { f: 3000, q: .7, g: .5, env: P(.0005, .006) }); } },
  'tesoura': { d: .75, n: .07, v: 3, f: K => { for (let i = 0; i < 26; i++) { const x = .02 + i * .017; estalo(K, x, K.e(3200, 4600), .22 + i * .008); } K.ruido(.02, .46, { f: u => 3000 + 1800 * u, q: 1.3, g: .35 }); K.modos(.48, metal(2300, .3, .22)); estalo(K, .48, 2700, .8); } },
  'riso.plateia': { d: 4.4, n: .07, f: K => { for (let p = 0; p < 26; p++) { const f0 = K.e(150, 330), ini = K.e(0, .7), n = Math.round(K.e(6, 14)), pas = K.e(.15, .22), g = K.e(.12, .3); for (let i = 0; i < n; i++) { const t = ini + i * pas; if (t > 4) break; K.tom(t, .1, { f: u => f0 * (1.12 - i * .012) * (1 - .12 * u), g: g * (1 - i / n * .75), h: [.5, 1, .8, .45, .25, .12] }); K.ruido(t, .09, { f: K.e(900, 1700), q: 1.4, g: g * .8 * (1 - i / n) }); } } K.ruido(.1, 4, { f: 1300, q: .5, g: .12 }); K.eco(.3, .7); } },
  'valvulas': { d: 3.2, n: .08, f: K => { estalo(K, .01, 1200, 1); K.tom(.02, 3.1, { f: u => 60 + 60 * Math.min(1, u * 2), g: .4, env: (t, d) => Math.min(1, t / 1.6) * Math.min(1, (d - t) / .8), h: [.6, 1, .4, .5, .2, .2] }); K.tom(.3, 2.6, { f: u => 700 + 1500 * u, g: .03 }); for (let i = 0; i < 7; i++) K.modos(K.e(.3, 2.4), metal(K.e(1500, 2900), .07, .2)); } },
  'sirene.longe': { d: 8, n: .035, f: K => { K.tom(0, 7.9, { f: u => 520 + 170 * Math.sin(u * 2 * Math.PI * 2.5 - 1.5), g: .5, env: (t, d) => H(t, d) ** 1.5, h: [1, .22, .08] }); K.eco(.6, 2.4, 1500); } },
  'nota.piano': { d: 3.4, n: .08, notas: 'piano', f: K => K.piano(.002, 60 + K.nota, .72, .7) },
  'nota.caixinha': { d: 2.2, n: .06, notas: 'caixinha', f: K => K.caixinha(.002, 60 + K.nota, .6) },
};
for (const s of ['a', 'e', 'i', 'o', 'u', 'm']) S['_murmurio.' + s] = { d: .2, n: .06, interno: 1, f: K => {
  const F = { a: [750, 1250], e: [480, 1850], i: [310, 2150], o: [480, 900], u: [340, 760], m: [250, 1000] }[s], h = []; for (let k = 1; k <= 22; k++) { const f = 125 * k; h.push((1 / k ** .5) * (Math.exp(-(((f - F[0]) / 110) ** 2)) + .45 * Math.exp(-(((f - F[1]) / 170) ** 2)) + .03)); }
  K.tom(.002, .19, { f: u => 125 * (1.05 - .1 * u), g: .6, env: Q(.025, .06), h }); if (s !== 'a' && s !== 'm') K.ruido(0, .03, { f: 2600, q: 1, g: .12, env: P(.003, .008) }); } };

/* ---------------- ambientes: fundo em laço (estéreo) + sons soltos sorteados na hora ---------------- */
const A = {
  quarto: { d: 20, n: .016, ir: [.45, .16, 3500], soltos: [['madeira.range', 18, 45, .35], ['cano', 40, 90, .2]], f: K => { K.fundo({ f: 170, g: 1.2 }); K.fundo({ tipo: 'bp', f: 480, q: .6, g: K.curva(8, .12, .22) }); K.zum(60, .02, [1, 1.6, 1, .5]); } },
  porao: { d: 22, n: .024, ir: [1.4, .3, 2600], soltos: [['agua.pinga', 4, 13, .6], ['cano', 25, 60, .35], ['rato', 40, 100, .4]], f: K => { K.fundo({ f: 140, g: 2 }); K.fundo({ tipo: 'bp', f: K.curva(7, 230, 380), q: 2.5, g: K.curva(9, .3, .6) }); K.zum(120, K.curva(5, .015, .04), [1, .5, .5]); } },
  corredor: { d: 20, n: .02, ir: [1.1, .26, 3200], soltos: [['madeira.range', 12, 35, .45], ['porta.range', 60, 140, .15]], f: K => { const c = K.curva(6); K.fundo({ tipo: 'bp', f: u => 330 + 260 * c(u), q: 4, g: u => .2 + .5 * c(u) }); K.fundo({ f: 200, g: .9 }); } },
  casa: { d: 24, n: .02, ir: [.7, .2, 3500], soltos: [['madeira.range', 10, 30, .5], ['carro.longe', 60, 150, .4], ['cano', 45, 100, .2]], f: K => { K.fundo({ f: 210, g: K.curva(8, .5, 1.1) }); K.fundo({ tipo: 'bp', f: 420, q: 1.5, g: K.curva(7, .08, .3) }); for (const [f, p, r] of [[4150, -.6, 2.5], [4480, .7, 2]]) { K.pan(p); const c = K.curva(6, .3, 1); for (let x = 0; x < 24 - .01; x += 1 / r) for (let k = 0; k < 3; k++) K.tom(x + k * .045, .035, { f, g: .035 * c(x / 24) }); } K.pan(0); } },
  escritorio: { d: 20, n: .018, ir: [.5, .16, 4000], soltos: [['madeira.range', 20, 50, .3], ['carro.longe', 70, 160, .25]], f: K => { K.fundo({ f: 190, g: 1 }); K.fundo({ tipo: 'bp', f: 700, q: .6, g: .09 }); K.zum(120, .025, [1, .5, .4, .2]); K.pan(.5); for (let i = 0; i < 20; i++) K.modos(i + .01, [[i % 2 ? 1500 : 1850, .07, .025], [i % 2 ? 640 : 760, .06, .03]]); K.pan(0); } },
  oficina: { d: 20, n: .022, ir: [.9, .24, 4200], soltos: [['metal.bate', 35, 90, .12], ['lampada.zumbido', 15, 45, .5], ['rato', 50, 120, .35]], f: K => { K.fundo({ f: 230, g: 1.1 }); K.fundo({ tipo: 'bp', f: 900, q: .7, g: K.curva(6, .06, .13) }); K.zum(120, K.curva(10, .03, .06), [1, .8, .6, .4, .3]); } },
  jardim: { d: 24, n: .04, ir: [.35, .05, 5000], soltos: [['trovao.longe', 20, 55, .9], ['vento', 25, 60, .35]], f: K => { K.fundo({ tipo: 'hp', f: 1400, g: K.curva(14, .16, .24) }); K.fundo({ tipo: 'bp', f: 520, q: .5, g: K.curva(9, .15, .4) }); for (let i = 0; i < 1300; i++) { K.pan(K.e(-1, 1)); K.ruido(K.e(0, 24), .014, { f: K.e(900, 5000), q: 2.5, g: K.r() ** 3 * 1.3, env: P(.001, .004) }); } K.pan(0); } },
  tunel: { d: 22, n: .026, ir: [2.6, .42, 2200], soltos: [['agua.pinga', 3, 10, .7], ['pedra.arrasta', 80, 170, .08], ['rato', 45, 110, .3]], f: K => { const c = K.curva(6); K.fundo({ tipo: 'bp', f: u => 95 + 40 * c(u), q: 5, g: 1.6 }); K.fundo({ tipo: 'bp', f: u => 240 + 130 * c(u), q: 5, g: K.curva(8, .3, .8) }); K.fundo({ tipo: 'bp', f: 1100, q: .6, g: .05 }); } },
  sotao: { d: 24, n: .024, ir: [.6, .17, 4000], soltos: [['madeira.range', 7, 22, .6], ['rato', 40, 100, .35]], f: K => { const c = K.curva(7), g = K.curva(11, .1, 1); K.fundo({ tipo: 'bp', f: u => 520 + 520 * c(u), q: 8, g: u => .7 * g(u) * (.3 + c(u)) }); K.fundo({ tipo: 'bp', f: u => 280 + 200 * c(u), q: 2, g: u => .5 * g(u) }); K.fundo({ f: 230, g: .6 }); } },
};

/* ---------------- música: todas em ré, compartilhando um mesmo tema original ---------------- */
const NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return NOTA[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const linha = s => { let t = 0; const r = []; for (const p of s.trim().split(/\s+/)) { const [k, d] = p.split(':'); if (k !== '-') r.push([t, midi(k), +d]); t += +d; } r.total = t; return r; };
const ac = s => s.trim().split(/\s+/).map(c => c.split(',').map(midi)); // um acorde por compasso
const TEMA = 'A4:1.5 Bb4:.5 E5:2 F5:1 E5:1 A4:2 G4:1.5 A4:.5 D5:2 C#5:3 -:1 A4:1.5 Bb4:.5 E5:2 G5:1 F5:1 Bb4:2 A4:1 G4:1 E4:1 F4:1 D4:4';
const ACORDES = 'D3,A3,F4 Bb2,F3,D4 G2,D3,Bb3 A2,E3,C#4 D3,A3,F4 G2,D3,Bb3 A2,G3,C#4 D3,A3,D4';
const toca_ = (K, b, s, inst, v, t0 = 0, tr = 0) => { for (const [t, m, d] of linha(s)) K[inst]((t0 + t) * b, m + tr, v * K.e(.9, 1.05), inst === 'corda' ? .22 : undefined); };
const cama = (K, b, s, o, por = 4, t0 = 0) => ac(s).forEach((c, i) => c.forEach((m, j) => { K.pan([-.5, .5, 0, .3][j % 4]); K.pad((t0 + i * por) * b, por * b, m, o); }));
const S_ = 24000, G_ = 16000;
// camada: g=[ganho com tensão 0, ganho com tensão 1]; vai:chance de entrar em cada volta; st=estéreo
const M = {
  menu: { bpm: 63, tempos: 64, tensao: .2, c: {
    cama: { st: 1, sr: G_, g: [.8, .8], f: (K, b) => { cama(K, b, ACORDES, { v: .2, a: 1.8, s: 2 }); cama(K, b, 'D3,A3,E4 Bb2,F3,D4 F3,C4,A4 C3,G3,E4 G2,D3,Bb3 D3,A3,F4 E3,Bb3,G4 A2,E3,C#4', { v: .2, a: 1.8, s: 2 }, 4, 32); K.eco(.3, 2.5, 1800); } },
    caixinha: { pan: .15, g: [.75, .75], f: (K, b) => { toca_(K, b, TEMA, 'caixinha', .5, 0, 12); K.eco(.4, 2.2); } },
    piano: { pan: -.15, g: [.7, .7], f: (K, b) => { toca_(K, b, 'D2:4 Bb1:4 G1:4 A1:4 D2:4 G1:4 A1:4 D2:4 D2:4 Bb1:4 F2:4 C2:4 G1:4 D2:4 E2:4 A1:4', 'piano', .45); toca_(K, b, '-:2 A3:1 E4:1 -:4 -:2 C4:1 A3:1 -:4 -:2 D4:1 Bb3:1 A3:3 -:1 -:2 Bb3:1 G3:1 A3:3 -:1', 'piano', .4, 32); K.eco(.35, 2.4); } } } },
  exploracao: { bpm: 54, tempos: 48, tensao: .2, c: {
    cama: { st: 1, sr: G_, g: [.8, .7], f: (K, b) => { cama(K, b, 'D3,A3 D3,Bb3 C3,G3 D3,A3 Bb2,F3 A2,E3', { v: .22, a: 3.5, s: 3.5, brilho: 1.9 }, 8); K.eco(.4, 3, 1500); } },
    piano: { pan: .2, g: [.7, .4], vai: .7, f: (K, b) => { toca_(K, b, '-:4 A4:1.5 Bb4:.5 E5:6 -:4 F5:1 E5:1 A4:6 -:4 G4:1.5 A4:.5 D5:6 -:4 E4:2 C#5:6', 'piano', .4); K.eco(.5, 3); } },
    sopro: { st: 1, g: [.35, .5], f: (K) => { const c = K.curva(8); K.fundo({ tipo: 'bp', f: u => 440 + 150 * c(u), q: 9, g: K.curva(7, 0, .5) }); K.eco(.4, 2.5, 1800); } },
    pulso: { g: [0, .7], f: (K, b) => { for (let i = 0; i < 48; i += 4) { K.tambor(i * b, .45, 50); K.tambor((i + .5) * b, .28, 50); } K.eco(.3, 1.5, 900); } } } },
  investigacao: { bpm: 84, tempos: 64, tensao: .3, c: {
    baixo: { g: [.75, .75], f: (K, b) => { const n = [38, 38, 34, 34, 31, 31, 33, 33]; for (let c = 0; c < 16; c++) { const m = n[c >> 1]; [[0, 0], [1.5, 7], [2, 12], [3.5, 10]].forEach(([t, i]) => K.belisca((c * 4 + t) * b, m + i, .55)); } K.eco(.2, 1); } },
    tique: { pan: -.4, g: [.3, .55], f: (K, b) => { for (let i = 0; i < 128; i++) if (i % 8 !== 3 && i % 8 !== 6) K.modos(i * b / 2, madeira(i % 4 ? 900 : 700, i % 4 ? .2 : .35)); K.eco(.2, .8); } },
    piano: { pan: .2, g: [.7, .7], vai: .8, f: (K, b) => { toca_(K, b, 'A4:.5 Bb4:.5 E5:1 -:2 A4:.5 Bb4:.5 F5:1 E5:2 G4:.5 A4:.5 D5:1 -:2 G4:.5 A4:.5 D5:.5 F5:.5 D5:2 Bb4:.5 C5:.5 F5:1 -:2 Bb4:.5 A4:.5 G4:1 D5:2 A4:.5 G4:.5 E4:1 -:2 E4:.5 G4:.5 Bb4:.5 A4:.5 C#5:2', 'piano', .42); K.eco(.35, 1.8); } },
    cama: { st: 1, sr: G_, g: [.5, .8], f: (K, b) => { cama(K, b, 'D3,A3,F4 Bb2,F3,D4 G2,D3,Bb3 A2,E3,C#4 D3,A3,E4 Bb2,F3,D4 G2,D3,A3 A2,E3,Bb3', { v: .18, a: 2, s: 2.5 }, 8); K.eco(.3, 2.2, 1800); } } } },
  tensao: { bpm: 72, tempos: 48, tensao: .7, c: {
    pedal: { st: 1, sr: G_, g: [.8, .9], f: (K, b) => { cama(K, b, 'D2,A2,D3 D2,A2,Eb3 D2,Ab2,D3 D2,A2,C#3', { v: .26, a: 3, s: 3, brilho: 1.1 }, 12); K.eco(.35, 2.6, 1400); } },
    agudo: { st: 1, g: [.15, .5], f: (K, b) => { [['A5', -.6, 0, 20], ['Bb5', .6, 10, 18], ['E5', 0, 24, 16], ['Eb6', .4, 34, 12]].forEach(([m, p, t, d]) => { K.pan(p); K.pad(t * b, d * b, midi(m), { v: .1, a: 6, s: 4, brilho: 2.2 }); }); K.eco(.5, 3, 3000); } },
    piano: { pan: -.2, g: [.7, .6], vai: .8, f: (K, b) => { toca_(K, b, 'A2:3 Bb2:1 E3:8 F3:2 E3:2 A2:8 G2:3 A2:1 D3:8 Eb3:3 D3:1 G#2:8', 'piano', .6); K.eco(.45, 2.8); } },
    pulso: { g: [.25, .9], f: (K, b) => { for (let i = 0; i < 48; i += 2) { K.tambor(i * b, .6, 48); K.tambor((i + .4) * b, .4, 48); } K.eco(.2, 1.2, 900); } } } },
  perseguicao: { bpm: 138, tempos: 64, tensao: .8, c: {
    cordas: { pan: -.25, g: [.7, .8], f: (K, b) => { const r = [50, 50, 46, 46, 43, 43, 45, 45, 50, 50, 46, 46, 51, 51, 45, 45], d = [0, 0, 7, 0, 8, 0, 7, 3]; for (let c = 0; c < 16; c++) for (let i = 0; i < 8; i++) K.corda((c * 4 + i / 2) * b, r[c] + d[i], i % 4 ? .38 : .6, .2); K.eco(.2, 1); } },
    tambores: { g: [.6, .95], f: (K, b) => { for (let c = 0; c < 16; c++) { for (const t of [0, 1.5, 2, 3]) K.tambor((c * 4 + t) * b, t ? .6 : .95, t === 3 ? 74 : 54); if (c % 4 === 3) for (const t of [3.25, 3.5, 3.75]) K.tambor((c * 4 + t) * b, .5, 90); for (let i = 0; i < 8; i++) K.ruido((c * 4 + i / 2) * b, .05, { tipo: 'hp', f: 5000, g: i % 2 ? .12 : .06, env: P(.001, .012) }); } K.eco(.15, .9, 2500); } },
    tema: { pan: .2, g: [.5, .75], vai: .85, f: (K, b) => { for (const [t, m, d] of linha(TEMA.replace(/:(\S+)/g, (x, n) => ':' + n * 2))) { K.pad(t * b, d * b * .8, m - 12, { v: .3, a: .06, s: .35, brilho: .9 }); K.pad(t * b, d * b * .8, m - 24, { v: .25, a: .06, s: .35, brilho: .9 }); } K.eco(.25, 1.4); } } } },
  revelacao: { bpm: 60, tempos: 32, tensao: .5, c: {
    cama: { st: 1, sr: G_, g: [.8, .9], f: (K, b) => { cama(K, b, 'D3,A3,F4,D2 Bb2,F3,D4 F3,C4,A4 C3,G3,E4 G2,D3,Bb3,G3 D3,A3,F4 Eb3,Bb3,G4 A2,E3,C#4,A3', { v: .2, a: 1.4, s: 1.6, brilho: 1.3 }); K.eco(.35, 2.8, 2200); } },
    sinos: { pan: .25, g: [.55, .55], f: (K, b) => { toca_(K, b, 'A4:1.5 Bb4:.5 E5:2 F5:1 E5:1 Bb4:2 A4:1.5 C5:.5 F5:2 G5:3 -:1 G5:1.5 F5:.5 D5:2 F5:1 E5:1 A4:2 Bb4:1.5 D5:.5 G5:2 E5:2 C#5:2', 'sino', .38); K.eco(.45, 3); } },
    piano: { pan: -.2, g: [.6, .7], f: (K, b) => { ac('D3,A3,F4 Bb2,F3,D4 F2,C3,A3 C3,G3,E4 G2,D3,Bb3 D3,A3,F4 Eb3,Bb3,G4 A2,E3,C#4').forEach((c, i) => [0, 1, 2, 1, 2, 1, 2, 1].forEach((k, j) => K.piano((i * 4 + j / 2) * b, c[k] + (j > 3 ? 12 : 0), .4))); K.eco(.35, 2.2); } },
    fundo: { g: [.3, .8], f: (K, b) => { for (let i = 0; i < 32; i += 8) K.tambor(i * b, .8, 42); K.eco(.4, 2.6, 900); } } } },
  triste: { bpm: 56, tempos: 32, tensao: .1, c: {
    piano: { g: [.85, .85], f: (K, b) => { toca_(K, b, TEMA, 'piano', .46); ac('D3,A3 Bb2,F3 G2,D3 A2,E3 F2,C3 G2,D3 A2,G3 D2,A2').forEach((c, i) => { K.piano(i * 4 * b, c[0], .38); K.piano((i * 4 + 2) * b, c[1], .3); }); K.eco(.45, 2.8); } },
    cama: { st: 1, sr: G_, g: [.55, .6], f: (K, b) => { cama(K, b, 'D3,A3,F4 Bb2,F3,D4 G2,D3,Bb3 A2,E3,C#4 F3,C4,A4 G2,D3,Bb3 A2,G3,C#4 D3,A3,F4', { v: .18, a: 2, s: 2.4, brilho: 1.8 }); K.eco(.4, 3, 1600); } } } },
  final: { bpm: 66, tempos: 64, tensao: .4, c: {
    cama: { st: 1, sr: G_, g: [.8, .8], f: (K, b) => { const s = 'D3,A3,F#4 B2,F#3,D4 G2,D3,B3 A2,E3,C#4 D3,A3,F#4 G2,D3,B3 A2,E3,G4 D3,A3,D4'; cama(K, b, s, { v: .2, a: 1.6, s: 2 }); cama(K, b, 'B2,F#3,D4 G2,D3,B3 D3,A3,F#4 A2,E3,C#4 B2,F#3,D4 G2,D3,B3 A2,E3,C#4 D3,A3,D4', { v: .22, a: 1.6, s: 2 }, 4, 32); K.eco(.35, 2.6, 2200); } },
    piano: { pan: -.15, g: [.75, .75], f: (K, b) => { toca_(K, b, TEMA.replace(/Bb/g, 'B').replace(/F(\d)/g, 'F#$1'), 'piano', .5); ac('D3,A3,F#4 B2,F#3,D4 G2,D3,B3 A2,E3,C#4 D3,A3,F#4 G2,D3,B3 A2,E3,G4 D3,A3,D4 B2,F#3,D4 G2,D3,B3 D3,A3,F#4 A2,E3,C#4 B2,F#3,D4 G2,D3,B3 A2,E3,C#4 D3,A3,D4').forEach((c, i) => [0, 1, 2, 1].forEach((k, j) => K.piano((i * 4 + j) * b, c[k], .32))); K.eco(.35, 2.4); } },
    canto: { pan: .2, g: [.6, .6], f: (K, b) => { for (const [t, m, d] of linha('F#5:1.5 E5:.5 D5:2 B4:1 D5:1 G5:2 F#5:1.5 E5:.5 A4:2 E5:3 -:1 F#5:1.5 G5:.5 A5:2 G5:1 F#5:1 D5:2 E5:1 D5:1 B4:1 C#5:1 D5:4')) K.pad((32 + t) * b, d * b * .9, m, { v: .28, a: .25, s: .7, brilho: 1.6 }); toca_(K, b, 'A5:1.5 B5:.5 E6:6 -:8 A5:1.5 B5:.5 E6:6 -:8', 'caixinha', .3, 0); K.eco(.4, 2.6); } } } },
};

/* ---------------- renderização (roda no Worker; também funciona direto) ---------------- */
function acaba(canais, sr, alvo, circ, juntos) {
  let som = 0, pico = 0, melhor = 0; const J = Math.round(sr * .05), a = Math.exp(-TAU * 200 / sr);
  for (const b of canais) {
    // tira o componente contínuo; no laço, duas voltas para o filtro casar com ele mesmo
    const R = Math.exp(-TAU * 22 / sr); let x1 = 0, y1 = 0;
    for (let v = circ ? 0 : 1; v < 2; v++) { const o = v ? b : null; for (let i = 0; i < b.length; i++) { const x = b[i], y = x - x1 + R * y1; x1 = x; y1 = y; if (o) o[i] = y; } }
    if (!circ) { const n = b.length, e = Math.min(n >> 2, Math.round(sr * .03)); for (let i = 0; i < e; i++) b[n - 1 - i] *= i / e; for (let i = 0; i < 24 && i < n; i++) b[i] *= i / 24; }
    let l = 0, s = 0, m = 0; for (let i = 0; i < b.length; i++) { const x = b[i]; l = x * (1 - a) + l * a; const h = x - l; s += h * h; som += h * h; if (Math.abs(x) > pico) pico = Math.abs(x); if (++m === J) { melhor = Math.max(melhor, s / J); s = m = 0; } }
    if (m > 100) melhor = Math.max(melhor, s / J);
  }
  const rms = juntos ? Math.sqrt(som / canais.length / canais[0].length) : Math.sqrt(melhor);
  if (!(pico > 0)) return;
  const g = Math.min(alvo / (rms || 1), .9 / pico); for (const b of canais) for (let i = 0; i < b.length; i++) b[i] *= g;
}
// chave: 'som|nome|variação' 'amb|nome' 'mus|nome|camada' 'ir|dur|corte|taxa' (o navegador exige a taxa do contexto)
function rende(chave) {
  const [tipo, nome, x, y] = chave.split('|');
  if (tipo === 'som') {
    const r = S[nome], sr = 32000, K = new Tela(r.d, sr, semente(nome + (r.notas || r.digitos ? '' : x)), r.laco); K.nota = +x; K.digito = +x; r.f(K);
    let c = K.b; if (r.digitos) c = K.b.slice(0, Math.min(K.n, Math.round((.25 + (K.digito || 10) * .17 + .6) * sr)));
    acaba([c], sr, r.n, r.laco); return { sr, canais: [c] };
  }
  if (tipo === 'amb') {
    const r = A[nome], sr = 24000, cs = [0, 1].map(c => { const K = new Tela(r.d, sr, semente(nome), true, c, 2); r.f(K); return K.b; });
    acaba(cs, sr, r.n, true, true); return { sr, canais: cs };
  }
  if (tipo === 'mus') {
    const t = M[nome], c = t.c[x], b = Math.round(60 / t.bpm * t.tempos * 8000) / 8000 / t.tempos, sr = c.sr || S_, n = c.st ? 2 : 1;
    const cs = []; for (let i = 0; i < n; i++) { const K = new Tela(b * t.tempos, sr, semente(nome + x), true, i, n); c.f(K, b); cs.push(K.b); }
    acaba(cs, sr, .06, true, true); return { sr, canais: cs };
  }
  const d = +nome, sr = +y, cs = [0, 1].map(c => { // resposta de sala para o reverberador
    const K = new Tela(d, sr, 91, false, c, 2); K.ruido(0, d, { tipo: 'lp', f: u => +x * (1 - .75 * u) + 100, g: 1, env: t => Math.exp(-6.9 * t / d) });
    for (let i = 0; i < 8; i++) K.b[Math.round((.004 + K.r() * .03) * sr) + c * 9] += (1 - i / 9) * .8 * (K.r() < .5 ? -1 : 1); return K.b; });
  return { sr, canais: cs };
}

/* ============================ REPRODUÇÃO ============================ */

const SINONIMOS = {
  porta: 'porta.abre', 'porta.batida': 'porta.bate', 'porta.fechada': 'porta.trancada', 'porta.rangido': 'porta.range', 'porta.fecho': 'porta.fecha', 'porta.destrancada': 'porta.destranca',
  gaveta: 'gaveta.abre', cadeado: 'cadeado.gira', 'cadeado.disco': 'cadeado.gira', 'cadeado.clique': 'cadeado.gira', 'cadeado.erro': 'cadeado.erra', 'cadeado.errado': 'cadeado.erra', 'cadeado.certo': 'cadeado.abre',
  chave: 'chave.gira', 'chave.usa': 'chave.gira', 'chave.tilinta': 'chave.pega', luz: 'interruptor', 'interruptor.liga': 'interruptor', 'interruptor.desliga': 'interruptor', clique: 'ui.clique', 'ui.click': 'ui.clique', click: 'ui.clique', ui: 'ui.clique',
  folha: 'papel', 'papel.pega': 'papel', 'papel.vira': 'livro.pagina', pagina: 'livro.pagina', livro: 'livro.abre', vidro: 'vidro.toca', metal: 'metal.bate', corrente: 'metal.corrente', pedra: 'pedra.arrasta', 'movel': 'movel.arrasta', 'madeira.arrasta': 'movel.arrasta', rangido: 'madeira.range', 'casa.range': 'madeira.range',
  engrenagens: 'engrenagem', 'engrenagem.gira': 'engrenagem', cofre: 'cofre.gira', 'cofre.abre': 'mecanismo', relogio: 'relogio.tique', 'relogio.tic': 'relogio.tique', 'relogio.tiquetaque': 'relogio.tique', pendulo: 'relogio.pendulo', 'relogio.batida': 'relogio.badala', badalada: 'relogio.badala', sino: 'relogio.badala',
  telefone: 'telefone.toca', 'telefone.sinal': 'telefone.linha', 'telefone.pega': 'telefone.gancho', 'telefone.atende': 'telefone.gancho', 'telefone.desliga': 'telefone.gancho', 'telefone.tom': 'telefone.linha',
  radio: 'radio.chiado', 'radio.sintonia': 'radio.sintoniza', 'radio.gira': 'radio.sintoniza', fita: 'fita.aperta', 'tocafitas.aperta': 'fita.aperta', 'fita.toca': 'fita.aperta', 'fita.botao': 'fita.aperta', 'gerador.laco': 'gerador', 'gerador.motor': 'gerador', 'gerador.desliga': 'gerador.falha',
  agua: 'agua.corre', gota: 'agua.pinga', pingo: 'agua.pinga', goteira: 'agua.pinga', torneira: 'agua.corre', carro: 'carro.longe', motor: 'carro.motor', foto: 'camera.foto', camera: 'camera.foto', flash: 'camera.foto',
  caderno: 'caderno.abre', 'caderno.pagina': 'livro.pagina', 'caderno.risca': 'caderno.escreve', lapis: 'caderno.escreve', item: 'item.pega', pega: 'item.pega', pegar: 'item.pega', larga: 'item.larga', solta: 'item.larga', 'item.solta': 'item.larga',
  enigma: 'enigma.resolvido', 'enigma.certo': 'enigma.resolvido', 'enigma.erro': 'erro', 'enigma.errado': 'erro', resolvido: 'enigma.resolvido', acerto: 'enigma.resolvido', sucesso: 'enigma.resolvido', certo: 'enigma.resolvido', errado: 'erro', 'descoberta.importante': 'descoberta', revelacao: 'descoberta', batimento: 'coracao', 'batimento.cardiaco': 'coracao', bip: 'bipe', beep: 'bipe', piano: 'nota.piano', caixinha: 'nota.caixinha', 'nota.caixa': 'nota.caixinha', 'nota.musica': 'nota.piano', 'passo.pedra': 'passo.concreto', passo: 'passo.madeira', impacto: 'susto',
};
const FORMAS = { abrir: 'abre', aberta: 'abre', aberto: 'abre', fechar: 'fecha', girar: 'gira', errar: 'erra', arrastar: 'arrasta', arrastando: 'arrasta', arrastada: 'arrasta', pegar: 'pega', pego: 'pega', largar: 'larga', usar: 'usa', tocar: 'toca', tocando: 'toca', discar: 'disca', apertar: 'aperta', rebobinar: 'rebobina', rebobinando: 'rebobina', sintonizar: 'sintoniza', pingar: 'pinga', pingando: 'pinga', ligar: 'liga', bater: 'bate', batida: 'bate', quebrar: 'quebra', quebrado: 'quebra', escrever: 'escreve', ranger: 'range', trancado: 'trancada', destrancar: 'destranca', distante: 'longe' };
const AMB_SIN = { 'quarto.fechado': 'quarto', cela: 'quarto', cativeiro: 'quarto', 'casa.noite': 'casa', 'casa.velha': 'casa', sala: 'casa', cozinha: 'casa', 'jardim.chuva': 'jardim', chuva: 'jardim', biblioteca: 'escritorio', garagem: 'oficina', galpao: 'oficina', caverna: 'tunel' };
const MUS_SIN = { explora: 'exploracao', investiga: 'investigacao', suspense: 'tensao', tenso: 'tensao', fuga: 'perseguicao', revela: 'revelacao', tristeza: 'triste', creditos: 'final', fim: 'final' };
const limpa = n => String(n).slice(0, 60).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_:/-]+/g, '.');
function acha(tab, sin, nome) {
  const n = limpa(nome); if (Object.hasOwn(tab, n)) return n; if (Object.hasOwn(sin, n)) return sin[n];
  const m = n.split('.').map(p => (Object.hasOwn(FORMAS, p) ? FORMAS[p] : p)).join('.'); if (Object.hasOwn(tab, m)) return m; return Object.hasOwn(sin, m) ? sin[m] : null;
}
const COMUNS = ['passo.madeira', 'passo.concreto', 'ui.clique', 'item.pega', 'item.larga', 'lanterna', 'interruptor', 'papel', 'livro.pagina', 'caderno.abre', 'caderno.fecha', 'caderno.escreve', 'camera.foto', 'gaveta.abre', 'gaveta.fecha', 'gaveta.trancada', 'porta.abre', 'porta.fecha', 'porta.trancada', 'porta.destranca', 'cadeado.gira', 'cadeado.erra', 'cadeado.abre', 'chave.gira', 'chave.pega', 'erro', 'dica', 'enigma.resolvido', 'mecanismo', 'botao', 'passo.terra', 'passo.metal', 'passo.tapete', 'madeira.range', '_murmurio.a', '_murmurio.e', '_murmurio.i', '_murmurio.o', '_murmurio.u', '_murmurio.m'];
const navegador = typeof window !== 'undefined' && typeof document !== 'undefined';
const MAX = 26, MAX_IGUAIS = 4, GUARDA = 'escape.audio';
const INERTE = { nome: null, tocando: false, para() {}, move() {}, volume() {} };
const ponto = p => {
  if (!p) return null; if (p.isObject3D) { p.updateWorldMatrix?.(true, false); const e = p.matrixWorld.elements; p = [e[12], e[13], e[14]]; }
  const v = Array.isArray(p) ? p : [p.x, p.y, p.z]; return v.length > 2 && v.every(n => typeof n === 'number' && isFinite(n)) ? v.slice(0, 3) : null;
};

export class Audio3D {
  constructor({ contexto = null, salva = false } = {}) {
    this.ctx = null; this.vozes = new Set(); this.cache = new Map(); this.desconhecidos = new Set();
    this._fora = !!contexto; this._amb = null; this._mus = null; this._ambNome = null; this._musNome = null; this._tensao = null; this._ouve = null; this._ult = new Map(); this._perfis = new Map(); this._falando = null; this._narracao = 'desligada'; this._manual = false; this._pedidos = new Map(); this._seq = 0; this._salva = salva; this._var = 0;
    const v = { geral: .8, efeitos: .8, ambiente: .7, musica: .6, voz: .9 };
    if (salva) try { const g = JSON.parse(localStorage.getItem(GUARDA) || '{}'); for (const k in v) v[k] = lim(nn(g[k], v[k]), 0, 1); } catch {}
    this._v = v; this.volumes = {};
    for (const k in v) Object.defineProperty(this.volumes, k, { enumerable: true, get: () => v[k], set: x => { v[k] = lim(nn(+x, v[k]), 0, 1); this._volumes(); this._grava(); } });
    if (contexto) this._monta(contexto);
  }
  get nomes() { return Object.keys(S).filter(n => !S[n].interno); }
  get ambientes() { return Object.keys(A); }
  get musicas() { return Object.keys(M); }
  get liberado() { return !!this.ctx && this.ctx.state === 'running'; }
  _grava() { if (this._salva) try { localStorage.setItem(GUARDA, JSON.stringify({ ...this._v, narracao: this._narracao })); } catch {} }
  _volumes(t = .05) {
    if (!this.ctx) return; const v = this._v, q = x => x * x, s = (p, x) => p.setTargetAtTime(x, this.ctx.currentTime, t);
    s(this.bus.geral.gain, q(v.geral) * 1.6); s(this.bus.efeitos.gain, q(v.efeitos) * 1.5); s(this.bus.ambiente.gain, q(v.ambiente) * 2); s(this.bus.musica.gain, q(v.musica) * 1.7); s(this.bus.voz.gain, q(v.voz) * 1.4);
  }
  _monta(ctx) {
    this.ctx = ctx; const g = d => { const n = ctx.createGain(); if (d) n.connect(d); return n; };
    // teto: compressor suave + curva que nunca passa de 0,98
    const curva = ctx.createWaveShaper(), N = 2049, c = new Float32Array(N); for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < .6 ? a : .6 + .38 * Math.tanh((a - .6) / .38)); } curva.curve = c; curva.connect(ctx.destination);
    const meio = g(curva); meio.gain.value = .5 * .62; // .5: a curva cobre até ±2; .62: desconta o ganho automático do compressor
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.knee.value = 10; comp.attack.value = .004; comp.release.value = .2; comp.connect(meio);
    const b = this.bus = {}; b.geral = g(comp); b.efeitos = g(b.geral); b.ambiente = g(b.geral); b.voz = g(b.geral); b.musica = g(b.geral); b.abafa = g(b.musica); b.d2 = g(b.efeitos); b.d3 = g(b.efeitos);
    b.envio = g(); b.envio.gain.value = 0; b.d3.connect(b.envio);
    // um pouco de cada lado vaza para o outro ouvido: de fone, som lateral não some de um lado
    b.cruza = g(b.efeitos); b.cruza.channelCount = 1; b.cruza.channelCountMode = 'explicit'; b.cruza.gain.value = .35; b.d3.connect(b.cruza); b.sala = ctx.createConvolver(); b.envio.connect(b.sala); b.sala.connect(b.efeitos);
    this._volumes(.001);
  }
  /* ----- autoplay, pausa ----- */
  libera() {
    if (!navegador || this._fora) return;
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      try { this._monta(new C({ latencyHint: 'interactive' })); } catch { return; }
      this._tique = setInterval(() => this._passa(), 1000);
      this.prepara(COMUNS);
      const a = this._ambNome, m = this._musNome; this._ambNome = this._musNome = null; if (a) this.ambiente(a); if (m) this.musica(m);
      for (const v of this.vozes) if (!v.no) this._inicia(v);
    }
    this._liberou = Date.now(); this._acerta();
  }
  pausa(sim = true) { this._manual = !!sim; this._acerta(); }
  _parada() { return this._manual || (navegador && document.hidden); }
  _acerta() {
    if (!this.ctx || this._fora) return; const p = this._parada();
    if (p) { this.calaVoz(); if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); } else if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }
  /* ----- fabricação ----- */
  _obreiro() {
    if (this._w !== undefined) return this._w; this._w = null;
    if (navegador && typeof Worker !== 'undefined') try {
      const w = new Worker(new URL(import.meta.url), { type: 'module', name: 'audio-render' }), cai = () => { w.terminate(); this._w = null; for (const [, p] of this._pedidos) p.falha(); this._pedidos.clear(); };
      w.onmessage = e => { const p = this._pedidos.get(e.data.id); if (!p) return; this._pedidos.delete(e.data.id); e.data.r ? p.ok(e.data.r) : p.falha(); }; w.onerror = cai; this._w = w;
    } catch {}
    return this._w;
  }
  _faz(chave) {
    const aqui = () => new Promise(ok => setTimeout(() => ok(rende(chave)), 0)), w = this._obreiro(); if (!w) return aqui();
    return new Promise((ok, no) => { const id = ++this._seq; this._pedidos.set(id, { ok, falha: () => aqui().then(ok, no) }); w.postMessage({ id, chave, urgente: !/^(mus|amb)/.test(chave) }); });
  }
  _pega(chave) { // AudioBuffer pronto, ou promessa dele
    const c = this.cache.get(chave); if (c) { this.cache.delete(chave); this.cache.set(chave, c); return c; }
    const p = this._faz(chave).then(r => { const b = this.ctx.createBuffer(r.canais.length, r.canais[0].length, r.sr); r.canais.forEach((d, i) => b.copyToChannel(d, i)); if (this.cache.has(chave)) this.cache.set(chave, b); this._poda(); return b; });
    p.catch(() => this.cache.delete(chave)); this.cache.set(chave, p); return p;
  }
  _poda() { // no máximo 3 ambientes, 3 músicas e 90 notas na memória
    const usa = { amb: new Set(), mus: new Set() }, ks = [...this.cache.keys()].reverse(); let notas = 0;
    for (const k of ks) { const [t, n] = k.split('|'); if (usa[t]) { usa[t].add(n); if (usa[t].size > 3 && n !== this._ambNome && n !== this._musNome) this.cache.delete(k); } else if (n.startsWith('nota.') && ++notas > 90) this.cache.delete(k); }
  }
  _chave(nome, op = {}) {
    const r = S[nome]; if (r.notas) return `som|${nome}|${lim(Math.round(nn(op.tom, 0)), -24, 36)}`;
    if (r.digitos) return `som|${nome}|${lim(Math.round(nn(+op.digito, 5)), 0, 9)}`;
    return `som|${nome}|${r.v ? (this._var = (this._var + 1 + Math.floor(Math.random() * (r.v - 1))) % r.v) : 0}`;
  }
  prepara(nomes = []) {
    if (!this.ctx) return Promise.resolve(); const l = [];
    for (const x of [].concat(nomes)) {
      const n = acha(S, SINONIMOS, x); if (n) { const r = S[n]; if (r.notas) for (let i = 0; i <= 12; i++) l.push(this._pega(`som|${n}|${i}`)); else if (r.digitos) for (let i = 0; i < 10; i++) l.push(this._pega(`som|${n}|${i}`)); else for (let i = 0; i < (r.v || 1); i++) l.push(this._pega(`som|${n}|${i}`)); }
      else if (acha(A, AMB_SIN, x)) l.push(this._pega('amb|' + acha(A, AMB_SIN, x)));
    }
    return Promise.all(l).then(() => {}, () => {});
  }
  /* ----- efeitos ----- */
  toca(nome, op) {
    op = op || {}; const n = acha(S, SINONIMOS, nome); if (!n) { this.desconhecidos.add(String(nome).slice(0, 60)); return INERTE; }
    const r = S[n], laco = !!(op.laco && r.laco);
    if (!laco && (!this.ctx || (!this._fora && (this._parada() || (this.ctx.state !== 'running' && !(Date.now() - (this._liberou || 0) < 1200)))))) return INERTE;
    const pos = ponto(op.pos), agora = this._fora ? 0 : performance.now();
    if (!laco) {
      if (pos && this._ouve && Math.hypot(pos[0] - this._ouve[0], pos[1] - this._ouve[1], pos[2] - this._ouve[2]) > 45) return INERTE;
      const kk = n + '|' + (op.tom || 0) + '|' + (op.digito ?? '') + '|' + (op.atraso || 0); if (!this._fora && agora - (this._ult.get(kk) ?? -99) < 25) return INERTE; this._ult.set(kk, agora);
    }
    const voz = { nome: n, r, laco, op, pos, vol: lim(nn(op.vol, 1), 0, 2), pedida: agora, tocando: true, no: null, prio: laco ? 3 : r.baixa ? 2 : n.startsWith('passo') ? 0 : 1,
      para: (s = .12) => this._para(voz, s), move: p => { const q = ponto(p); if (q) { voz.pos = q; if (voz.pan) this._poe(voz.pan, q); } }, volume: (v, s = .1) => { voz.vol = lim(nn(v, 1), 0, 2); if (voz.ganho) voz.ganho.gain.setTargetAtTime(voz.vol, this.ctx.currentTime, Math.max(.01, s / 3)); } };
    if (!this._vaga(voz)) { voz.tocando = false; return INERTE; }
    this.vozes.add(voz); if (this.ctx) this._inicia(voz); return voz;
  }
  _vaga(v) {
    const iguais = [...this.vozes].filter(o => o.nome === v.nome && !o.laco); if (!v.laco && iguais.length >= (v.r.notas ? 10 : MAX_IGUAIS)) this._para(iguais[0], .03);
    if (this.vozes.size < MAX) return true; let pior = null; for (const o of this.vozes) if (!pior || o.prio < pior.prio) pior = o;
    if (pior.prio > v.prio) return false; this._para(pior, .03); return true;
  }
  _inicia(voz) {
    const b = this._pega(this._chave(voz.nome, voz.op)); if (b.then) b.then(x => { if (voz.tocando && (voz.laco || this._fora || performance.now() - voz.pedida < 600)) this._liga(voz, x); else this._fim(voz); }, () => this._fim(voz)); else this._liga(voz, b);
  }
  _poe(p, q) { if (p.positionX) { p.positionX.value = q[0]; p.positionY.value = q[1]; p.positionZ.value = q[2]; } else p.setPosition(...q); }
  _liga(voz, buf) {
    const { ctx, bus } = this, s = ctx.createBufferSource(), g = ctx.createGain(), r = voz.r, t = ctx.currentTime + lim(nn(voz.op.atraso, 0), 0, 60); s.buffer = buf; s.loop = voz.laco;
    let taxa = r.notas ? 1 : 2 ** (lim(nn(voz.op.tom, 0), -36, 36) / 12); if (r.v && !r.notas) taxa *= .97 + Math.random() * .06; s.playbackRate.value = taxa; s.connect(g);
    if (voz.pos && this._ouve) { const p = voz.pan = ctx.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 1.6; p.rolloffFactor = 1.25; p.maxDistance = 60; this._poe(p, voz.pos); g.connect(p); p.connect(bus.d3); } else g.connect(voz.pos ? bus.d3 : bus.d2);
    voz.no = s; voz.ganho = g; s.onended = () => this._fim(voz);
    if (voz.laco) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(voz.vol, t + .12); s.start(t, r.d > 5 ? Math.random() * buf.duration : 0); }
    else { g.gain.setValueAtTime(voz.vol, t); if (r.laco) { const d = buf.duration / taxa; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(voz.vol, t + .02); g.gain.setValueAtTime(voz.vol, t + d - .15); g.gain.linearRampToValueAtTime(0, t + d); } s.start(t); }
    if (r.baixa) this._abafa(.35, 1.6);
  }
  _para(voz, s) {
    if (!voz.tocando) return; voz.tocando = false; this.vozes.delete(voz); if (!voz.no) return; const t = this.ctx.currentTime, d = Math.max(.01, nn(s, .12)), g = voz.ganho.gain;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); } g.linearRampToValueAtTime(0, t + d); try { voz.no.stop(t + d + .02); } catch {}
  }
  _fim(voz) { voz.tocando = false; this.vozes.delete(voz); try { voz.no?.disconnect(); voz.ganho?.disconnect(); voz.pan?.disconnect(); } catch {} }
  passo(piso, op) {
    op = op || {}; let n = 'passo.' + limpa(piso || 'madeira'); if (!Object.hasOwn(S, n)) n = { 'passo.pedra': 'passo.concreto', 'passo.piso': 'passo.concreto', 'passo.azulejo': 'passo.concreto', 'passo.carpete': 'passo.tapete', 'passo.lama': 'passo.terra', 'passo.taco': 'passo.madeira' }[n] || 'passo.concreto';
    return this.toca(n, { ...op, vol: nn(op.vol, 1) * (op.agachado ? .35 : op.correndo ? 1.35 : .8) });
  }
  ouvinte(cam) {
    if (!this.ctx || !cam) return; const e = cam.matrixWorld?.elements; let p, f, u;
    if (e) { p = [e[12], e[13], e[14]]; f = [-e[8], -e[9], -e[10]]; u = [e[4], e[5], e[6]]; } else { p = ponto(cam.pos); f = ponto(cam.frente) || [0, 0, -1]; u = [0, 1, 0]; }
    if (!p || ![...p, ...f, ...u].every(isFinite)) return; const l = this.ctx.listener, a = [...p, ...f, ...u], z = this._ouvA; if (z && a.every((v, i) => Math.abs(v - z[i]) < .002)) return;
    this._ouvA = a; this._ouve = p;
    if (l.positionX) { l.positionX.value = p[0]; l.positionY.value = p[1]; l.positionZ.value = p[2]; l.forwardX.value = f[0]; l.forwardY.value = f[1]; l.forwardZ.value = f[2]; l.upX.value = u[0]; l.upY.value = u[1]; l.upZ.value = u[2]; } else { l.setPosition(...p); l.setOrientation(...f, ...u); }
  }
  /* ----- ambiente ----- */
  ambiente(nome, { fusao = 2.5 } = {}) {
    const n = nome ? acha(A, AMB_SIN, nome) : null; if (nome && !n) { this.desconhecidos.add('ambiente:' + String(nome).slice(0, 60)); return; } if (n === this._ambNome) return; this._ambNome = n; if (!this.ctx) return;
    if (!n) { this._some(this._amb, fusao); this._amb = null; return; }
    const [d, env, corte] = A[n].ir;
    Promise.all([this._pega('amb|' + n), this._pega(`ir|${d}|${corte}|${this.ctx.sampleRate}`)]).then(([b, ir]) => {
      if (this._ambNome !== n) return; const { ctx, bus } = this, t = ctx.currentTime; this._some(this._amb, fusao); const g = ctx.createGain(); g.connect(bus.ambiente); this._sobe(g.gain, 1, t, fusao);
      const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(t, this._fora ? 0 : Math.random() * b.duration); this._amb = { g, nos: [s], soltos: A[n].soltos.map(([m, a, z, v]) => ({ m, a, z, v, em: t + a * .5 + Math.random() * (z - a) })) };
      bus.envio.gain.setTargetAtTime(0, t, .04); const troca = () => { if (this._ambNome === n) { bus.sala.buffer = ir; bus.envio.gain.setTargetAtTime(env * 1.6, ctx.currentTime, .1); } }; this._fora ? troca() : setTimeout(troca, 250);
    }, () => { if (this._ambNome === n) this._ambNome = null; });
  }
  _sobe(p, v, t, d) { p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + Math.max(.02, d)); }
  _some(x, d) { if (!x) return; const t = this.ctx.currentTime, g = x.g.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); } g.linearRampToValueAtTime(0, t + Math.max(.02, d)); x.nos.forEach(n => { try { n.stop(t + d + .05); } catch {} }); x.nos[0].onended = () => { try { x.g.disconnect(); } catch {} }; }
  _passa() { // uma vez por segundo: sons soltos do ambiente e volta das camadas da música
    if (this.ctx.state !== 'running' || this._parada()) return; const t = this.ctx.currentTime;
    for (const s of this._amb?.soltos || []) if (t > s.em) { s.em = t + s.a + Math.random() * (s.z - s.a); const a = Math.random() * TAU, d = 4 + Math.random() * 5, o = this._ouve || [0, 0, 0]; this.toca(s.m, { vol: s.v * (this._ouve ? 2 : 1), pos: this._ouve ? [o[0] + Math.cos(a) * d, o[1] + Math.random() * 2 - .5, o[2] + Math.sin(a) * d] : null }); }
    const m = this._mus; if (m && t > m.volta) { m.volta += m.dur; for (const c of m.camadas) if (c.vai) { c.dentro = Math.random() < c.vai; this._nivel(c, .4); } }
  }
  /* ----- música ----- */
  musica(nome, { fusao } = {}) {
    const n = nome ? acha(M, MUS_SIN, nome) : null; if (nome && !n) { this.desconhecidos.add('musica:' + String(nome).slice(0, 60)); return; } if (n === this._musNome) return; this._musNome = n; this._tensao = null; if (!this.ctx) return;
    const F = lim(nn(fusao, n === 'perseguicao' ? .7 : 2.8), .02, 20); if (!n) { this._some(this._mus, F); this._mus = null; return; }
    const T = M[n], ks = Object.keys(T.c);
    Promise.all(ks.map(k => this._pega(`mus|${n}|${k}`))).then(bs => {
      if (this._musNome !== n) return; const { ctx, bus } = this, t = ctx.currentTime + .05; this._some(this._mus, F); const g = ctx.createGain(); g.connect(bus.abafa); this._sobe(g.gain, 1, ctx.currentTime, F);
      const camadas = ks.map((k, i) => { const c = T.c[k], cg = ctx.createGain(), s = ctx.createBufferSource(); s.buffer = bs[i]; s.loop = true; s.connect(cg); let sai = cg; if (c.pan && ctx.createStereoPanner) { sai = ctx.createStereoPanner(); sai.pan.value = c.pan; cg.connect(sai); } sai.connect(g); s.start(t); return { k, s, p: cg.gain, g: c.g, vai: c.vai, dentro: true }; });
      const dur = bs[0].duration; this._mus = { nome: n, g, nos: camadas.map(c => c.s), camadas, dur, volta: t + dur - .3, padrao: T.tensao }; for (const c of camadas) this._nivel(c, 0);
    }, () => { if (this._musNome === n) this._musNome = null; });
  }
  _nivel(c, s) { const x = this._tensao ?? this._mus.padrao, v = c.dentro ? mistura(c.g[0], c.g[1], x) : 0; if (s) c.p.setTargetAtTime(v, this.ctx.currentTime, s); else c.p.setValueAtTime(v, this.ctx.currentTime); }
  tensao(v) { if (v === undefined) return this._tensao ?? this._mus?.padrao ?? 0; this._tensao = v === null ? null : lim(nn(v, 0), 0, 1); if (this._mus) for (const c of this._mus.camadas) this._nivel(c, .9); return this._tensao; }
  _abafa(v, d) { const p = this.bus.abafa.gain, t = this.ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .08); if (d !== Infinity) p.setTargetAtTime(this._falando ? .5 : 1, t + d, .7); }
  /* ----- voz ----- */
  get narracao() { return this._narracao; }
  set narracao(v) { this._narracao = 'desligada'; this.calaVoz(); this._grava(); }
  // só vozes instaladas no aparelho: as online mandariam o texto do jogo para terceiros. Sem nenhuma, fica o murmúrio
  // Sem narração: o dono do jogo não quer voz falada. As falas são só legenda.
  get temVoz() { return false; }
  perfilVoz(quem, p) { if (p && typeof p === 'object') this._perfis.set(limpa(quem), p); }
  calaVoz() { const f = this._falando; if (f) f.fim(); }
  voz(quem, texto, { vol = 1 } = {}) {
    this.calaVoz(); if (typeof texto !== 'string' || !texto.trim() || this._narracao === 'desligada' || !this.ctx || (!this._fora && (this._parada() || this.ctx.state !== 'running'))) return Promise.resolve();
    texto = texto.replace(/\[[^\]]*\]|\([^)]*\)|[*_#<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 900); if (!texto) return Promise.resolve();
    const h = semente(limpa(quem || 'narrador')), p = { tom: .85 + (h % 30) / 100, ritmo: .95, ...this._perfis.get(limpa(quem || 'narrador')) }; vol = lim(nn(vol, 1), 0, 1.5);
    return new Promise(ok => {
      const f = { nos: [], tempos: [], fim: () => { if (this._falando !== f) return; this._falando = null; f.tempos.forEach(clearTimeout); f.cala?.(); this._abafa(1, 0); ok(); } }; this._falando = f; this._abafa(.5, Infinity);
      this._murmura(f, texto, p, vol);
    });
  }
  _murmura(f, texto, p, vol) {
    const sil = []; for (const pal of texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/\s+/)) { const v = pal.match(/[aeiou]+/g) || []; v.forEach((x, i) => sil.push({ v: x[0], fim: i === v.length - 1 ? (/[.!?…]$/.test(pal) ? .34 : /[,;:]$/.test(pal) ? .18 : .035) : 0 })); } if (!sil.length) { f.fim(); return; }
    let vivo = true; f.cala = () => { vivo = false; f.nos.forEach(s => { try { s.stop(this.ctx.currentTime + .02); } catch {} }); };
    Promise.all('aeiou'.split('').map(v => this._pega(`som|_murmurio.${v}|0`))).then(bs => {
      if (!vivo) return; const { ctx } = this, g = ctx.createGain(); g.gain.value = .7 * vol; g.connect(this.bus.voz); let t = ctx.currentTime + .04; const t0 = t, base = lim(nn(p.tom, 1), .4, 1.7) * (p.genero === 'f' ? 1.5 : 1), pas = .135 / lim(nn(p.ritmo, 1), .6, 1.5);
      for (const [i, s] of sil.slice(0, 90).entries()) { const n = ctx.createBufferSource(); n.buffer = bs['aeiou'.indexOf(s.v)]; n.playbackRate.value = base * (1 + .12 * Math.sin(i * 1.7) + (s.fim > .3 ? -.1 : 0)); n.connect(g); n.start(t); f.nos.push(n); t += pas + s.fim; }
      f.nos.at(-1).onended = () => { g.disconnect(); f.fim(); }; f.tempos.push(setTimeout(() => f.fim(), (t - t0 + 1.5) * 1000));
    }, () => f.fim());
  }
}

export const audio = new Audio3D({ salva: true });
export const _interno = { S, A, M, TEMA, rende, linha };

if (navegador) {
  const gesto = () => { if (audio.ctx || navigator.userActivation?.hasBeenActive !== false) audio.libera(); };
  for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) window.addEventListener(e, gesto, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => audio._acerta()); window.addEventListener('pagehide', () => audio.calaVoz());
} else if (typeof self !== 'undefined' && typeof self.postMessage === 'function' && self.name === 'audio-render') {
  // dentro do Worker: efeitos passam na frente de músicas e ambientes
  const fila = []; let rodando = false;
  const roda = () => { const p = fila.shift(); if (!p) { rodando = false; return; } let r = null; try { r = rende(p.chave); } catch {} self.postMessage({ id: p.id, r }, r ? r.canais.map(c => c.buffer) : []); setTimeout(roda, 0); };
  self.onmessage = e => { const p = e.data; if (p.urgente) { const i = fila.findIndex(x => !x.urgente); i < 0 ? fila.push(p) : fila.splice(i, 0, p); } else fila.push(p); if (!rodando) { rodando = true; setTimeout(roda, 0); } };
}
