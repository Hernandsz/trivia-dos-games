// O que fica por cima da imagem: escuro, barras, legendas, letreiros e o voto de pular. Tudo calculado pelo instante.
import { valor, indice, prende } from './_linha.js';
const CSS = `
#filme{position:fixed;inset:0;z-index:8;overflow:hidden;color:#f2ece0;font-family:Georgia,'Times New Roman',serif;user-select:none;-webkit-user-select:none}
#filme.proprio{background:#000}#filme canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#filme .escuro,#filme .barra{position:absolute;left:0;right:0;pointer-events:none}#filme .escuro{inset:0}
#filme .barra{height:11%;background:#000}#filme .cima{top:0}#filme .baixo{bottom:0}
#filme .fala{position:absolute;left:50%;bottom:calc(11% + 14px);transform:translateX(-50%);width:max-content;max-width:min(88%,920px);box-sizing:border-box;padding:.35em .8em;border-radius:6px;background:rgba(6,6,9,.72);text-align:center;font:500 calc(clamp(18px,2.5vmin + 6px,32px)*var(--letra,1))/1.35 system-ui,'Segoe UI',sans-serif;text-wrap:balance;pointer-events:none}
#filme .fala i{display:block;font-size:.8em;opacity:.86;font-style:italic}#filme .fala b{display:block;font-size:.74em;letter-spacing:.06em;color:#e8b872}#filme .fala.pensa{font-style:italic}
#filme .letra{position:absolute;pointer-events:none;text-shadow:0 2px 18px #000,0 0 3px #000}
#filme .letra small{display:block;font-size:.42em;margin-top:.5em;opacity:.85;letter-spacing:.04em}
#filme .titulo,#filme .centro{left:6%;right:6%;top:50%;transform:translateY(-50%);text-align:center;font-size:clamp(34px,8vmin,88px);letter-spacing:.05em;text-wrap:balance}
#filme .centro{font-size:clamp(22px,4vmin,44px);letter-spacing:0;line-height:1.45}#filme .centro small{font-size:.65em}
#filme .lugar{left:6%;right:6%;bottom:calc(11% + 9vmin);font-size:clamp(24px,4.4vmin,46px)}#filme .lugar small{font-size:.6em}
#filme .pular{position:absolute;right:14px;bottom:10px;display:flex;flex-direction:column;align-items:flex-end;gap:3px;font:500 15px/1.3 system-ui,'Segoe UI',sans-serif;max-width:46%;text-align:right}
#filme .pular button{font:inherit;color:#f2ece0;background:rgba(20,20,26,.82);border:1px solid #8a8378;border-radius:6px;padding:8px 14px;min-height:40px;cursor:pointer}
#filme .pular button[aria-pressed=true]{background:#e8b872;color:#16120c;border-color:#e8b872}#filme .pular button:focus-visible{outline:3px solid #fff;outline-offset:2px}
#filme .conta{position:absolute;top:10px;right:14px;max-width:70%;text-align:right;font:500 15px/1.3 system-ui,'Segoe UI',sans-serif;text-shadow:0 1px 4px #000;overflow-wrap:anywhere;pointer-events:none}`;
const el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; p?.append(e); return e; };
export class Tela {
  constructor(proprio, aoVotar) {
    if (!document.getElementById('filme-css')) { const s = el('style'); s.id = 'filme-css'; s.textContent = CSS; document.head.append(s); }
    const r = this.raiz = el('div', proprio ? 'proprio' : ''); r.id = 'filme'; r.setAttribute('role', 'region'); r.setAttribute('aria-label', 'Cena do jogo');
    if (proprio) this.canvas = el('canvas', '', r);
    this.b1 = el('div', 'barra cima'); this.b2 = el('div', 'barra baixo'); this.letra = el('div', 'letra'); this.letraT = el('span', '', this.letra); this.letraS = el('small', '', this.letra);
    this.escuro = el('div', 'escuro'); this.fala = el('div', 'fala'); this.fala.setAttribute('aria-live', 'polite'); this.quem = el('b', '', this.fala); this.txt = el('span', '', this.fala); this.rui = el('i', '', this.fala);
    this.pular = el('div', 'pular'); this.pular.style.display = 'none'; this.conta = el('span', 'conta'); this.bt = el('button', '', this.pular); this.bt.type = 'button'; this.bt.onclick = () => { this.bt.blur(); aoVotar(); };
    r.append(this.escuro, this.b1, this.b2, this.letra, this.fala, this.conta, this.pular); document.body.append(r);
  }
  poe(L, t) {
    const s = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; k === 'txt' ? e.textContent = v : k === 'cls' ? e.className = v : e.style[k] = v; } };
    const i = indice(L.escuro, t); let cor = '#000'; for (let j = i; j >= 0; j--) if (L.escuro[j].cor) { cor = L.escuro[j].cor; break; }
    s(this.escuro, 'background', cor); s(this.escuro, 'opacity', valor(L.escuro, t, L.rot.comecaEscuro === false ? 0 : L.escuro[0]?.v === 0 ? 1 : 0).toFixed(3));
    const b = valor(L.barras, t, L.rot.barras === false ? 0 : 1);
    s(this.b1, 'transform', `translateY(${((b - 1) * 100).toFixed(2)}%)`); s(this.b2, 'transform', `translateY(${((1 - b) * 100).toFixed(2)}%)`);
    let f = null; for (const x of L.falas) if (t >= x.t0 && t < x.t0 + x.dur && (!f || x.t0 >= f.t0)) f = x;
    let q = null; for (const x of L.ruidos) if (t >= x.t0 && t < x.t0 + x.dur) q = x;
    s(this.fala, 'display', f || q ? '' : 'none'); s(this.rui, 'txt', q?.texto || ''); s(this.rui, 'display', q ? '' : 'none');
    if (!f) { s(this.fala, 'cls', 'fala'); s(this.quem, 'display', 'none'); s(this.txt, 'txt', ''); }
    if (f) { s(this.fala, 'cls', f.pensa ? 'fala pensa' : 'fala'); s(this.quem, 'txt', f.quem); s(this.quem, 'display', f.quem ? '' : 'none'); s(this.quem, 'color', f.cor || ''); s(this.txt, 'txt', f.texto); }
    let x = null; for (const y of L.textos) if (t >= y.t0 && t < y.t0 + y.dur) x = y;
    s(this.letra, 'display', x ? '' : 'none');
    if (x) { s(this.letra, 'cls', 'letra ' + x.estilo); s(this.letraT, 'txt', x.texto); s(this.letraS, 'txt', x.sub || ''); s(this.letra, 'opacity', prende(Math.min(t - x.t0, x.t0 + x.dur - t) / (x.funde || .01)).toFixed(3)); }
  }
  votos(q) { // {eu, votaram:[nomes], faltam:[nomes], total}
    const so = q.total < 2, k = JSON.stringify(q); if (k === this._k) return; this._k = k; this.pular.style.display = '';
    this.bt.setAttribute('aria-pressed', q.eu); this.bt.textContent = so ? 'Pular cena (P)' : q.eu ? 'Desistir de pular (P)' : 'Votar para pular (P)';
    this.conta.textContent = so ? '' : q.votaram.length ? `${q.votaram.length} de ${q.total} ${q.votaram.length > 1 ? 'votaram' : 'votou'} para pular. ${q.faltam.length > 1 ? 'Faltam' : 'Falta'}: ${q.faltam.join(', ')}` : '';
  }
  tira() { this.raiz.remove(); }
}
