// itens/index.js: junta os lotes. Lote que ainda não existe, ou que quebrou, fica de fora sem derrubar o jogo.
//   import { itens, item } from './itens/index.js'   itens: lista na ordem dos lotes; item(id): um deles
export const faltando = [];
const partes = await Promise.all([1, 2, 3, 4, 5, 6].map(n => import(`./lote${n}.js`).then(m => Array.isArray(m.itens) ? m.itens : [], e => { faltando.push(n); console.warn(`[itens] lote ${n} fora:`, e?.message); return []; })));
const vistos = new Set();
export const itens = partes.flat().filter(d => {
  const ok = d && typeof d.id === 'string' && /^[a-z0-9_]{2,40}$/i.test(d.id) && typeof d.cria === 'function' && !vistos.has(d.id);
  if (ok) vistos.add(d.id); else console.warn('[itens] item inválido ou repetido:', d?.id); return ok;
});
export const item = id => itens.find(d => d.id === id);
