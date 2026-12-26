// rastro.js: movimento dos amigos pela rede. Sem three.js e sem DOM, para poder ser medido em simulação (escape/test/motor/simula.mjs).
//
//   new Emissor().passo(agora, eu, ligacao) -> pacote|null     decide QUANDO mandar a minha posição
//       eu = {x,y,z,vx,vz,rotY,olhar,f,cap}; ligacao = 'direta' | 'mista' | 'servidor'
//   new Rastro()                                               mostra UM amigo, sempre suave
//       .recebe(pacote, agora) -> bool    valida e guarda (aceita fora de ordem e repetido)
//       .passo(dt, agora, mundo) -> e     e = {x,y,z,rotY,olhar,vel,f,cap,presenca 0..1}
//            mundo = {anda(pos,dx,dz,agachado) move pos respeitando paredes, reto(a,b,agachado)->bool}
//       .ult  última amostra recebida     .visto  hora local da última notícia     .atraso  espera de exibição em ms
//
// Pacote: [seq, relógio de quem manda em ms, x, y, z, rotY, olhar, bandeiras, capítulo, vx, vz]   (os dois últimos podem faltar)
//
// Como funciona: o amigo é mostrado um pouco no passado (`atraso`), o bastante para quase sempre já ter chegado a amostra seguinte.
// Esse tempo é medido (percentil 95 do quanto as amostras se atrasam) e muda devagar, acelerando ou freando de leve o relógio da
// exibição. Entre amostras, curva que respeita a velocidade; sem amostra nova, segue no máximo mais 0,2 s e para. O que sobra de
// diferença some aos poucos; se for grande demais ou houver parede no meio, ele esmaece, muda de lugar e reaparece.
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), giro = a => Math.atan2(Math.sin(a), Math.cos(a));
export const PARADO = 0.05;                     // m/s: abaixo disso conta como parado
const EXTRA = 0.2, CORRIGE = 2.2, LONGE = 3.2, VOLTA = 1, TETO = 6.4;  // s de previsão; m/s máximos de correção; m acima dos quais não vale deslizar; m/s que nunca se passa

export class Emissor {
  constructor() { this.seq = 0; this.ult = null; this.em = -1e9; this.repete = []; }
  passo(t, e, ligacao = 'direta') {
    const u = this.ult, dt = t - this.em, andando = Math.hypot(e.vx, e.vz) > PARADO;
    const [base, cedo, gira, pulso] = { direta: [66, 50, 100, 2000], mista: [100, 66, 160, 2500] }[ligacao] || [180, 100, 330, 3000];
    let manda = !u || u.cap !== e.cap || dt > pulso;
    if (!manda) {
      const era = Math.hypot(u.vx, u.vz) > PARADO, s = dt / 1000;
      if (u.f !== e.f || era !== andando) manda = dt >= cedo;                                            // mudou de gesto, saiu ou parou: já
      else if (andando) manda = dt >= base || (dt >= cedo && Math.hypot(u.x + u.vx * s - e.x, u.z + u.vz * s - e.z) > 0.12); // virou: quem recebe erraria a previsão
      else if (Math.hypot(u.x - e.x, u.z - e.z) > 0.02 || Math.abs(u.y - e.y) > 0.02) manda = dt >= base;
      else if (Math.abs(giro(u.rotY - e.rotY)) > 0.02 || Math.abs(u.olhar - e.olhar) > 0.02) manda = dt >= gira;
      else if (this.repete.length && t >= this.repete[0]) manda = true;                                   // a parada não pode se perder no caminho
    }
    if (!manda) return null;
    const mudou = !u || Math.abs(u.x - e.x) + Math.abs(u.z - e.z) + Math.abs(u.vx) + Math.abs(u.vz) + Math.abs(giro(u.rotY - e.rotY)) > 0.01 || u.f !== e.f;
    if (andando) this.repete = []; else if (mudou) this.repete = [t + 130, t + 380, t + 900]; else this.repete = this.repete.filter(r => r > t);
    this.ult = { ...e, vx: andando ? e.vx : 0, vz: andando ? e.vz : 0 }; this.em = t; const c = (v, n) => Math.round(v * n) / n;
    return [++this.seq, Math.round(t), c(e.x, 1000), c(e.y, 100), c(e.z, 1000), c(e.rotY, 1000), c(e.olhar, 100), e.f, e.cap, c(this.ult.vx, 100), c(this.ult.vz, 100)];
  }
}

export class Rastro {
  constructor() { this.limpa(); }
  limpa() {
    this.b = []; this.difs = []; this.demoras = []; this.dif = null; this.cab = null; this.atraso = 120; this.quer = 120; this.visto = -1e9; this.ult = null;
    this.e = null; this.troca = null; this.preso = 0; this.presenca = 0; this.voltou = -1e9;
  }
  recebe(d, agora) {
    if (!Array.isArray(d) || (d.length !== 9 && d.length !== 11) || typeof d[8] !== 'string' || d[8].length > 24) return false;
    for (let i = 0; i < d.length; i++) if (i !== 8 && !Number.isFinite(d[i])) return false;
    if (Math.abs(d[2]) > 500 || Math.abs(d[3]) > 100 || Math.abs(d[4]) > 500 || Math.abs(d[5]) > 1e4) return false;
    const t = d[1], b = this.b; let u = b.at(-1);
    if (u && t < u.t - 8000) { const { e, presenca } = this; this.limpa(); this.e = e; this.presenca = presenca; u = undefined; } // recarregou a página: relógio novo
    const s = { t, n: d[0], x: d[2], y: d[3], z: d[4], rotY: d[5], olhar: lim(d[6], -1.6, 1.6), f: d[7] & 127, cap: d[8], vx: 0, vz: 0, tem: d.length === 11 };
    if (s.tem) { const v = Math.hypot(d[9], d[10]), k = v > 6 ? 6 / v : 1; s.vx = d[9] * k; s.vz = d[10] * k; }
    // relógio: a menor diferença dos últimos 10 s é a do pacote que veio mais rápido
    const dif = agora - t; this.difs = this.difs.filter(q => agora - q[0] < 10000 && q[1] > dif); this.difs.push([agora, dif]); this.dif = this.difs[0][1]; // fila crescente: o primeiro é sempre o mínimo
    if (agora - this.visto > 2000) this.voltou = agora; this.visto = agora;
    let i = b.length; while (i > 0 && b[i - 1].t > t) i--; if (i > 0 && b[i - 1].t === t) return true;
    if (!s.tem && i > 0) { const p = b[i - 1], h = (t - p.t) / 1000; if (h < 0.5) { s.vx = lim((s.x - p.x) / h, -6, 6); s.vz = lim((s.z - p.z) / h, -6, 6); } }
    b.splice(i, 0, s); if (b.length > 60) b.shift(); this.ult = b.at(-1);
    // quanto precisei esperar por esta amostra: atraso dela mais o buraco desde a anterior (parado não conta o buraco)
    if (i === b.length - 1) { const mexia = u && (u.vx || u.vz || !s.tem) && t - u.t < 1000, espera = agora - this.dif - (mexia ? u.t : t); if (espera < 1500) this.demoras.push([agora, espera]); }
    this.demoras = this.demoras.filter(q => agora - q[0] < 9000).slice(-90);
    const o = this.demoras.map(q => q[1]).sort((a, c) => a - c); if (o.length) this.quer = lim(o[Math.min(o.length - 1, Math.floor(o.length * 0.95))] + 20, 70, 900);
    if (o.length < 8) this.quer = Math.max(this.quer, 180);
    return true;
  }
  em(t) { // onde ele estava no instante t do relógio dele
    const b = this.b; let i = b.length - 1; while (i > 0 && b[i].t > t) i--;
    const p = b[i], q = b[i + 1];
    if (!q || t <= p.t) { const s = Math.max(0, t - p.t) / 1000, h = EXTRA * (1 - Math.exp(-s / EXTRA)); return { x: p.x + p.vx * h, y: p.y, z: p.z + p.vz * h, rotY: p.rotY, olhar: p.olhar, f: p.f, cap: p.cap }; }
    const corda = Math.hypot(q.x - p.x, q.z - p.z); let D = (q.t - p.t) / 1000, ini = p.t;
    if (D > 0.9 && corda > 1) { const s = t - p.t > 450 ? q : p; return { x: s.x, y: s.y, z: s.z, rotY: s.rotY, olhar: s.olhar, f: s.f, cap: s.cap }; } // pausa na rede: ninguém sabe o caminho; `passo` resolve
    // parado, longe demais e sem pacote perdido no meio (ou rápido demais para pernas): foi teletransporte, não caminhada
    if (corda > LONGE && ((q.n === p.n + 1 && !p.vx && !p.vz) || corda > 7 * D)) return { x: p.x, y: p.y, z: p.z, rotY: p.rotY, olhar: p.olhar, f: p.f, cap: p.cap };
    if (D > 0.3 && !p.vx && !p.vz) { D = Math.min(D, Math.max(0.15, corda / 3)); ini = q.t - D * 1000; }                  // estava parado e só no fim se mexeu
    const k = lim((t - ini) / (D * 1000), 0, 1), k2 = k * k, k3 = k2 * k;
    // curva de Hermite; a velocidade das pontas é aparada para nunca passar do ponto nem voltar
    const ap = s => { const v = Math.hypot(s.vx, s.vz) * D; return v > 1e-6 ? Math.min(1, 2 * corda / v) * D : 0; }, mp = ap(p), mq = ap(q);
    const h1 = 2 * k3 - 3 * k2 + 1, h2 = k3 - 2 * k2 + k, h3 = -2 * k3 + 3 * k2, h4 = k3 - k2, g = k > 0.5 ? q : p;
    return { x: h1 * p.x + h2 * mp * p.vx + h3 * q.x + h4 * mq * q.vx, y: p.y + (q.y - p.y) * k, z: h1 * p.z + h2 * mp * p.vz + h3 * q.z + h4 * mq * q.vz, rotY: p.rotY + giro(q.rotY - p.rotY) * k, olhar: p.olhar + (q.olhar - p.olhar) * k, f: g.f, cap: g.cap };
  }
  passo(dt, agora, mundo) {
    if (!this.b.length) return null;
    // relógio da exibição: persegue o alvo mudando a velocidade no máximo 25%
    this.atraso += lim(this.quer - this.atraso, -80 * dt, 260 * dt);
    const alvo = agora - this.dif - this.atraso; let antes = this.cab;
    if (antes === null || Math.abs(alvo - antes) > 1200) antes = this.cab = alvo - dt * 1000;
    this.cab += dt * 1000 * (1 + lim((alvo - antes - dt * 1000) / 350, -0.25, 0.25));
    while (this.b.length > 2 && this.b[1].t < this.cab - 400) this.b.shift();
    const a = this.em(antes), c = this.em(this.cab); let e = this.e;
    const sumido = agora - this.visto > (this.ult.vx || this.ult.vz ? 1300 : 6500);
    if (!e || e.cap !== c.cap) { this.e = e = { ...c, vel: 0 }; this.troca = null; this.preso = 0; this.presenca = 0; }
    let dx = c.x - a.x, dz = c.z - a.z; if (Math.hypot(dx, dz) > 9 * dt + 0.02) dx = dz = 0; // descontinuidade: vira erro a corrigir
    const ex = c.x - e.x - dx, ez = c.z - e.z - dz, err = Math.hypot(ex, ez), ox = e.x, oz = e.z;
    if (!this.troca) {
      let mx = dx, mz = dz; if (err > 0.004) { const k = Math.min(1 - Math.exp(-7 * dt), CORRIGE * dt / err); mx += ex * k; mz += ez * k; }
      const m = Math.hypot(mx, mz); if (m > TETO * dt) { mx *= TETO * dt / m; mz *= TETO * dt / m; } if (m > 1e-6) mundo.anda(e, mx, mz, !!(c.f & 1));
      const falta = Math.hypot(c.x - e.x, c.z - e.z); const travou = Math.hypot(e.x - ox, e.z - oz) < m * 0.3 || !mundo.reto(e, c, !!(c.f & 1)); // empacou numa quina ou há parede no meio
      this.preso = falta > 0.35 && travou ? this.preso + dt : 0;
      if (falta > (agora - this.voltou < 1500 ? VOLTA : LONGE) || this.preso > 0.35) this.troca = { ida: true }; // após silêncio longo ninguém sabe o caminho: esmaece em vez de deslizar de lado
    }
    if (this.troca) { // esmaece parado, muda de lugar invisível, reaparece
      if (this.troca.ida) { this.presenca = Math.max(0, this.presenca - dt / 0.16); if (this.presenca <= 0) { e.x = c.x; e.y = c.y; e.z = c.z; e.rotY = c.rotY; e.bom = null; mundo.anda(e, 0, 0, !!(c.f & 1)); this.troca = null; this.preso = 0; this.pulou = (this.pulou || 0) + 1; } }
    } else { const q = sumido ? 0.78 : 1; this.presenca += lim(q - this.presenca, -dt / 0.8, dt / 0.25); }
    const s = Math.hypot(e.x - ox, e.z - oz), pulo = this.presenca <= 0; if (!pulo && dt > 0) e.vel = (e.vel || 0) + (s / dt - (e.vel || 0)) * (1 - Math.exp(-12 * dt)); if (e.vel < 0.08) e.vel = 0;
    const r = 1 - Math.exp(-22 * dt); e.rotY += giro(c.rotY - e.rotY) * r; e.olhar += (c.olhar - e.olhar) * r; e.y += (c.y - e.y) * (1 - Math.exp(-16 * dt)); e.f = c.f; e.cap = c.cap; e.presenca = this.presenca; e.sumido = sumido;
    return e;
  }
}
