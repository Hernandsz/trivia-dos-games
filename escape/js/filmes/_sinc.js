// Sincronia dos filmes pelo estado do jogo. Sem three.js e sem DOM: tudo que é do navegador vem de fora.
// Chaves: filme.atual {id,n,ini,votos,fora} | null · filme.fila [id] · filme.batida {n,t} · filme.visto.<id> true
// n identifica a exibição; ini é a hora do anfitrião em que o filme estava (ou estaria) no segundo zero.

/** Relógio local que persegue a hora certa sem dar tranco. */
export class Relogio {
  constructor(t, p) { this.b = t; this.p = p; this.v = 1; }
  t(p) { return this.b + (p - this.p) / 1000 * this.v; }
  ajusta(certo, p) { const t = this.t(p), e = certo - t; this.p = p; if (Math.abs(e) > .4) { this.b = certo; this.v = 1; } else { this.b = t; this.v = 1 + Math.max(-.06, Math.min(.06, e / 2)); } }
}

export class Sinc {
  /** info(id)->{dur,aoFim}|null; perf()->ms contínuos; hora()->ms do relógio; oculto()->bool; muda(): algo mudou */
  constructor({ estado, rede, info, perf, hora, oculto, muda }) {
    Object.assign(this, { estado, rede, info, perf, hora, oculto, muda });
    this.meu = null; this.rel = null; this.relN = null; this.graca = 0; this.anf = null; this.pend = new Map(); this.desvio = null; this.desistiu = null; this.ultFim = this.ultAba = this.ultBat = this.ultPing = -1e9; this.escondido = null;
    this.regras(); this.off = [estado.on('filme.atual', () => { this.muda?.(); this.passo(); }), rede.on('@jogadores', () => this.passo()), rede.on('@anfitriao', () => this.passo())];
  }
  regras() {
    const { estado } = this, at = E => E.get('filme.atual', null);
    const presente = id => this.presentes().some(j => j.id === id);
    estado.regra('filme.toca', (d, de, E) => {
      const id = d?.id; if (typeof id !== 'string' || !this.info(id)) return;
      if (E.get('filme.visto.' + id, false) && d.repete !== true) return;
      const a = at(E), fila = E.get('filme.fila', null) || []; if (a?.id === id || fila.includes(id)) return;
      if (a) { if (fila.length < 5) E.set('filme.fila', [...fila, id]); } else this.comeca(E, id);
    });
    estado.regra('filme.fim', (d, de, E) => { const a = at(E); if (a && d?.n === a.n && this.meu === a.n && E.agora() - a.ini >= (this.info(a.id)?.dur ?? 0) * 1000 - 300) this.encerra(E, a); });
    estado.regra('filme.voto', (d, de, E) => {
      const a = at(E); if (!a || d?.n !== a.n || !presente(de)) return;
      const votos = a.votos.filter(v => v !== de); if (d.sim === true) votos.push(de);
      const b = { ...a, votos }; if (this.todosVotaram(b)) this.encerra(E, a); else E.set('filme.atual', b);
    });
    estado.regra('filme.aba', (d, de, E) => {
      const a = at(E); if (!a || d?.n !== a.n || !presente(de)) return;
      const fora = a.fora.filter(v => v !== de); if (d.fora === true) fora.push(de);
      const b = { ...a, fora }; if (this.todosVotaram(b)) this.encerra(E, a); else E.set('filme.atual', b);
    });
    estado.regra('filme.confere', (d, de, E) => { const a = at(E); if (a && d?.n === a.n && this.todosVotaram(a)) this.encerra(E, a); });
    estado.regra('filme.ancora', (d, de, E) => { // só o próprio anfitrião, ao assumir ou ao retomar partida
      const a = at(E); if (!a || de !== this.rede.eu || d?.n !== a.n || !(d.t >= 0)) return;
      this.meu = a.n; const ids = this.presentes().map(j => j.id);
      E.set('filme.atual', { ...a, ini: E.agora() - d.t * 1000, votos: a.votos.filter(v => ids.includes(v)), fora: a.fora.filter(v => ids.includes(v)) });
    });
    estado.regra('filme.batida', (d, de, E) => { if (de === this.rede.eu && at(E)?.n === d?.n) E.set('filme.batida', { n: d.n, t: d.t }); });
    estado.regra('filme.hora', (d, de, E) => { if (typeof de === 'string' && Number.isFinite(d?.c)) E.evento('filme.hora', { c: d.c, p: de, h: E.agora() }); });
    estado.aoEvento('filme.hora', d => { if (d?.p !== this.rede.eu || !Number.isFinite(d.h)) return; const p = this.perf(), ida = p - d.c; if (ida < 0 || ida > 6000) return; if (!this.desvio || ida <= this.desvio.ida + 30 || p - this.desvio.p > 20000) this.desvio = { d: d.h - (d.c + ida / 2), ida, p }; });
  }
  comeca(E, id) { const n = this.ultN = Math.max(Math.floor(E.agora()), (this.ultN || 0) + 1); this.meu = n; E.set('filme.atual', { id, n, ini: E.agora(), votos: [], fora: [] }); }
  encerra(E, a) {
    const novo = !E.get('filme.visto.' + a.id, false), fim = this.info(a.id)?.aoFim;
    if (novo) E.set('filme.visto.' + a.id, true);
    E.set('filme.atual', null);
    if (novo && fim) { const [nome, dados] = typeof fim === 'string' ? [fim] : [fim.acao, fim.dados]; this.estado.acao(nome, dados ?? {}); }
    const fila = E.get('filme.fila', null) || [];
    if (fila.length && !E.get('filme.atual', null)) { E.set('filme.fila', fila.slice(1)); if (this.info(fila[0])) this.comeca(E, fila[0]); }
  }
  presentes() { return this.rede.jogadores().filter(j => j.vivo !== false); }
  // quem está com a aba escondida não segura o grupo, mas alguém precisa ter votado
  todosVotaram(a) { const p = this.presentes().filter(j => !a.fora.includes(j.id)); return p.length > 0 && p.every(j => a.votos.includes(j.id)); }
  agora() { if (this.estado.agora) return this.estado.agora(); if (this.rede.anfitriao) return this.hora(); return this.desvio ? this.desvio.d + this.perf() : null; }
  /** Filme que deve estar na tela agora, ou null. */
  atual() { const a = this.estado.get('filme.atual', null); return a && a.n !== this.desistiu && this.info(a.id) && this.estado.get('jogo.fase') !== 'espera' ? a : null; }
  tempo() { const a = this.atual(); return a && this.relN === a.n ? Math.max(0, Math.min(this.info(a.id).dur, this.rel.t(this.perf()))) : null; }
  toca(id, op = {}) {
    if (!this.info(id)) { console.warn(`filme "${id}" não está registrado`); return Promise.resolve(false); }
    if (this.estado.get('filme.visto.' + id) && !op.repete) return Promise.resolve(false);
    return new Promise(ok => { const p = this.pend.get(id) || { ok: [], viu: false, repete: !!op.repete, em: this.perf() }; p.ok.push(ok); this.pend.set(id, p); this.estado.acao('filme.toca', { id, repete: !!op.repete }); this.passo(); });
  }
  vota() { const a = this.atual(); if (a) this.estado.acao('filme.voto', { n: a.n, sim: !a.votos.includes(this.rede.eu) }); }
  placar() {
    const a = this.atual(); if (!a) return null; const nome = j => String(j.nome || '?').slice(0, 24), p = this.presentes().filter(j => !a.fora.includes(j.id) || a.votos.includes(j.id));
    return { eu: a.votos.includes(this.rede.eu), votaram: p.filter(j => a.votos.includes(j.id)).map(nome), faltam: p.filter(j => !a.votos.includes(j.id)).map(nome), total: p.length };
  }
  /** Chamado a cada 250 ms, a cada quadro não: também a cada mudança do estado. */
  passo() {
    if (this.dentro) return; this.dentro = true;
    try { this.passo1(); } finally { this.dentro = false; } this.muda?.();
  }
  passo1() {
    const { estado, rede } = this, p = this.perf(), a = this.atual(), anf = rede.anfitriao;
    // quem deixa de ser anfitrião, sai da partida ou volta à espera precisa ancorar de novo ao retomar
    if (!anf || !estado.get('filme.atual', null) || estado.get('jogo.fase') === 'espera') this.meu = null;
    const chefe = this.presentes().find(j => j.anf)?.id ?? (anf ? rede.eu : null);
    if (chefe !== this.anf) { if (this.anf != null) { this.graca = p + 2500; this.desvio = null; } this.anf = chefe; }
    if (!estado.agora && !anf && p - this.ultPing > (this.desvio ? 5000 : 700)) { this.ultPing = p; estado.acao('filme.hora', { c: p }); }
    for (const [id, q] of this.pend) {
      const cru = estado.get('filme.atual', null), rola = cru?.id === id; if (rola) q.viu = true;
      if (!rola && (q.viu || (!q.repete && estado.get('filme.visto.' + id)))) { this.pend.delete(id); q.ok.forEach(f => f(true)); }
      else if (!rola && !q.repete && p - q.em > 2000 && !(estado.get('filme.fila') || []).includes(id)) { q.em = p; estado.acao('filme.toca', { id }); }
    }
    if (!a) { this.rel = null; this.relN = null; return; }
    const dur = this.info(a.id).dur;
    if (anf && this.meu !== a.n) { // assumi no meio, ou retomei partida salva: continuo de onde estava
      const b = estado.get('filme.batida', null), t = this.relN === a.n ? this.rel.t(p) : b?.n === a.n && b.t >= 0 ? b.t : 0;
      this.graca = 0; estado.acao('filme.ancora', { n: a.n, t: Math.min(t, dur) }); if (this.meu !== a.n) return; return this.passo1();
    }
    const h = this.agora();
    if (h != null) {
      const certo = (h - a.ini) / 1000, novaAncora = this.ini !== a.ini; this.ini = a.ini;
      if (this.relN !== a.n) { if (certo < dur + 1.5) { this.rel = new Relogio(Math.max(0, certo), p); this.relN = a.n; } }
      else if (p >= this.graca || novaAncora) this.rel.ajusta(certo, p);
    }
    if (this.relN === a.n) {
      const t = this.rel.t(p);
      if (t >= dur && p - this.ultFim > 700) { this.ultFim = p; estado.acao('filme.fim', { n: a.n }); }
      if (t > dur + 12) this.desistiu = a.n; // anfitrião mudo: não prende ninguém na tela
      if (anf && p - this.ultBat > 4000) { this.ultBat = p; estado.acao('filme.batida', { n: a.n, t: Math.round(Math.min(t, dur) * 100) / 100 }); }
    }
    if (this.todosVotaram(a) && p - this.ultFim > 700) { this.ultFim = p; estado.acao('filme.confere', { n: a.n }); }
    const some = !!this.oculto(); if (!some) this.escondido = null; else this.escondido ??= p;
    const fora = some && p - this.escondido > 4000;
    if (fora !== a.fora.includes(rede.eu) && p - this.ultAba > 800) { this.ultAba = p; estado.acao('filme.aba', { n: a.n, fora }); }
  }
  para() { this.off.forEach(f => f?.()); for (const q of this.pend.values()) q.ok.forEach(f => f(false)); this.pend.clear(); }
}
