// colisao.js: cilindro (pessoa) contra caixas alinhadas. Usado pelo motor.js para o jogador e para os amigos; sem three.js.
export const RAIO = 0.27, ALTO = 1.72, BAIXO = 1.12, DEGRAU = 0.32;
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
export class Colisor {
  constructor() { this.caixas = []; this.cerca = null; this.bom = null; }
  parede(x0, z0, x1, z1, y0 = 0, y1 = 3) {
    const lista = this.caixas, cx = {
      movel: false, _a: true, get ativa() { return this._a; }, set ativa(v) { if (!!v !== this._a) { this._a = !!v; this.movel = true; } },
      poe(a, b, c, d, e = this.y0 ?? 0, f = this.y1 ?? 3) {
        this.x0 = Math.min(a, c); this.x1 = Math.max(a, c); this.z0 = Math.min(b, d); this.z1 = Math.max(b, d); this.y0 = Math.min(e, f); this.y1 = Math.max(e, f);
        this.movel = this.criada; this.criada = true; return this;
      },
      tira() { const i = lista.indexOf(this); if (i >= 0) lista.splice(i, 1); },
    };
    cx.poe(x0, z0, x1, z1, y0, y1); lista.push(cx); return cx;
  }
  bate(c, y, alt) { return c.ativa && c.y1 > y + DEGRAU && c.y0 < y + alt; }
  // quanto o círculo entra na caixa; Infinity se o centro está dentro
  fundo(c, x, z) {
    const dx = x - lim(x, c.x0, c.x1), dz = z - lim(z, c.z0, c.z1), d2 = dx * dx + dz * dz;
    return d2 === 0 ? Infinity : d2 < RAIO * RAIO ? RAIO - Math.sqrt(d2) : 0;
  }
  livre(x, z, y, alt, fora) {
    for (const c of this.caixas) if (this.bate(c, y, alt) && !fora?.has(c) && this.fundo(c, x, z) > 1e-3) return false;
    return !this.cerca || (x >= this.cerca[0] && x <= this.cerca[2] && z >= this.cerca[1] && z <= this.cerca[3]);
  }
  empurra(p, y, alt, fora) {
    for (let i = 0; i < 10; i++) {
      let pior = null, f = 1e-6;
      for (const c of this.caixas) if (this.bate(c, y, alt) && !fora?.has(c)) { const q = this.fundo(c, p.x, p.z); if (q > f) { f = q; pior = c; } }
      if (!pior) break;
      if (f === Infinity) return false;
      const dx = p.x - lim(p.x, pior.x0, pior.x1), dz = p.z - lim(p.z, pior.z0, pior.z1), d = Math.hypot(dx, dz);
      p.x += dx / d * (f + 1e-6); p.z += dz / d * (f + 1e-6);
    }
    return this.livre(p.x, p.z, y, alt, fora);
  }
  chao(x, z, y) {
    let h = 0; for (const c of this.caixas) if (c.ativa && c.y1 <= y + DEGRAU && c.y1 > h && this.fundo(c, x, z) > 1e-3) h = c.y1; // apoia enquanto encosta, para não cair raspando na quina
    return h;
  }
  anda(p, dx, dz, alt) {
    // porta que fechou em cima da pessoa: aquela caixa não vale até ela sair
    let fora = null;
    for (const c of this.caixas) if (c.movel && this.bate(c, p.y, alt) && this.fundo(c, p.x, p.z) > 0.12) (fora ??= new Set()).add(c);
    const t = { x: p.x, z: p.z };
    if (!this.livre(p.x, p.z, p.y, alt, fora)) {
      if (this.empurra(t, p.y, alt, fora)) { p.x = t.x; p.z = t.z; }
      else if (this.bom && this.livre(this.bom.x, this.bom.z, this.bom.y, alt, fora)) { p.x = this.bom.x; p.z = this.bom.z; p.y = this.bom.y; }
      else this.acha(p, alt);
    }
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (RAIO * 0.4))); dx /= n; dz /= n;
    for (let i = 0; i < n; i++) {
      for (const [a, b] of [[dx, dz], [dx, 0], [0, dz]]) {
        if (!a && !b) continue;
        t.x = p.x + a; t.z = p.z + b;
        if (this.empurra(t, p.y, alt, fora)) { p.x = t.x; p.z = t.z; break; }
      }
      const h = this.chao(p.x, p.z, p.y); if (h > p.y) p.y = h;
    }
    if (!fora) this.bom = { x: p.x, y: p.y, z: p.z };
  }
  // move outra pessoa sem misturar com a memória do jogador local
  andaOutro(p, dx, dz, alt) { const b = this.bom; this.bom = p.bom || null; this.anda(p, dx, dz, alt); p.bom = this.bom; this.bom = b; }
  // dá para ir em linha reta de a até b?
  reto(a, b, alt) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.12); for (let i = 1; i < n; i++) if (!this.passa(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, a.y, alt)) return false; return true; }
  passa(x, z, y, alt) { for (const c of this.caixas) if (this.bate(c, y, alt) && this.fundo(c, x, z) > 0.14) return false; return true; } // tolera raspar na quina
  acha(p, alt = ALTO) { // lugar livre mais perto, em espiral
    if (this.livre(p.x, p.z, p.y, alt)) return true;
    for (let r = 0.1; r < 4; r += 0.1) for (let a = 0; a < 6.28; a += 0.35) {
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (this.livre(x, z, p.y, alt)) { p.x = x; p.z = z; return true; }
    }
    return false;
  }
}
