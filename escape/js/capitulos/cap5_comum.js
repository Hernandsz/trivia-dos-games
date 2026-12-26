// Apoio dos capítulos 5 e 6: documentos do grupo, reflexo do estado, sons, cenas e pequenos ajudantes de 3D.
import * as THREE from 'three';

const semNada = () => {};
export const paginas = d => (Array.isArray(d.texto) ? d.texto : String(d.texto).split('\n---\n'));

/** Regra `cN.lido {id}`: grava cN.lido.<nome>. Vale para qualquer documento da lista. */
export function regraLido(estado, cap, docs) {
  estado.regra(cap + '.lido', (d, de, E) => {
    const nome = String(d?.id ?? '').replace(cap + '.', ''), doc = docs.find(x => x.id === `${cap}.${nome}`);
    if (doc) E.set(`${cap}.lido.${nome}`, true);
  });
}
/** Regra `cN.medo {nome}`: cada momento uma vez só, com o gatilho de estado certo e 60 s entre dois. */
export function regraMedo(estado, cap, podem) {
  estado.regra(cap + '.medo', (d, de, E) => {
    const n = d?.nome; if (typeof n !== 'string' || !Object.hasOwn(podem, n) || E.get(`${cap}.medo.${n}`) || !podem[n](E)) return;
    if (Object.keys(podem).some(k => E.agora() - E.get(`${cap}.medo.${k}`, -1e9) < 60000)) return;
    E.set(`${cap}.medo.${n}`, E.agora());
  });
}
/** O grupo tem o item? (com alguém, ou guardado com o grupo) */
export const temItem = (E, id) => { const i = E.get('item.' + id, null); return !!i && !i.usado && (!!i.dono || i.onde === 'grupo'); };
/** Conta um erro; a cada `cada` erros abre uma pausa. Devolve true se a pausa começou agora. */
export function contaErro(E, base, cada = 3, ms = 10000) {
  const n = E.get(base + '.erros', 0) + 1; E.set(base + '.erros', n);
  if (n % cada) return false; E.set(base + '.pausa', E.agora() + ms); return true;
}
export const emPausa = (E, base) => E.agora() < E.get(base + '.pausa', 0);
/** quem está conectado agora */
export const presentes = E => E.jogadores().filter(j => j.vivo !== false);

export function apoio(ctx, cap, docs) {
  const { motor, estado, ui, audio, caderno, filme, sala } = ctx, desliga = [], lacos = new Map(), tempos = new Set(), vigias = []; let vivo = true;
  const oculto = new THREE.MeshBasicMaterial(); oculto.visible = false;
  const A = {
    get vivo() { return vivo; },
    som: (n, o) => { try { return audio?.toca?.(n, o); } catch { return null; } },
    /** som contínuo com nome; sem opções, para */
    laco(chave, nome, o) {
      const l = lacos.get(chave); if (!o) { if (l) { try { l.para?.(0.8); } catch { /* já parou */ } lacos.delete(chave); } return; }
      if (l) { l.volume?.(o.vol ?? 1); return; } const n = A.som(nome, { ...o, laco: true }); if (n) lacos.set(chave, n);
    },
    /** chama fn(inicial, chave) agora e a cada mudança de uma das chaves (texto terminado em * vale prefixo) */
    ve(chaves, fn) {
      const l = [].concat(chaves), pref = l.filter(k => k.endsWith('*')).map(k => k.slice(0, -1));
      for (const k of l) if (!k.endsWith('*')) desliga.push(estado.on(k, (v, a, c, ini) => vivo && fn(!!ini, k, v, a)));
      if (pref.length) desliga.push(estado.on('*', (v, a, k, ini) => vivo && pref.some(p => k.startsWith(p)) && fn(!!ini, k, v, a)));
      fn(true, null);
    },
    evento(nome, fn) { desliga.push(estado.aoEvento(nome, d => vivo && fn(d || {}))); },
    depois(ms, fn) { const t = setTimeout(() => { tempos.delete(t); if (vivo) fn(); }, ms); tempos.add(t); return () => { clearTimeout(t); tempos.delete(t); }; },
    async cena(id) { try { return await filme?.toca?.(id); } catch (e) { console.error(e); return false; } },

    /** livre para um momento de terror: sem painel, leitura, caderno ou cena */
    livre: () => !(motor.focado || motor.inspecionando || ui?.aberta || filme?.tocando || caderno?.aberto || caderno?.naCamera) && document.visibilityState !== 'hidden',
    /** Momento de terror: quando() diz se o gatilho vale agora; mostra(livre, vol) roda uma vez para todos; pronto() é o resultado para quem chega depois. */
    medo(nome, quando, mostra, pronto) {
      const ch = `${cap}.medo.${nome}`; let pediu = 0; vigias.push(() => { if (!estado.get(ch) && performance.now() - pediu > 4000 && A.livre() && quando()) { pediu = performance.now(); estado.acao(cap + '.medo', { nome }); } });
      desliga.push(estado.on(ch, (v, antes, c, ini) => { if (!v || !vivo || (antes && !ini)) return; if (ini || estado.agora() - v > 10000) return pronto?.(); const l = A.livre(); mostra(l, l ? 1 : 0.4); pronto?.(); }));
    },
    vigia() { for (const f of vigias) f(); },

    // documentos
    doc: id => docs.find(d => d.id === `${cap}.${id}`),
    async le(...ids) { // um ou mais documentos, um por página
      const l = ids.map(A.doc).filter(Boolean); if (!l.length) return; for (const d of l) estado.acao(cap + '.lido', { id: d.id });
      await ui?.le?.({ id: l[0].id, titulo: l.length > 1 ? 'Documentos' : l[0].titulo, estilo: l[0].estilo, paginas: l.flatMap(d => paginas(d).map((texto, i) => ({ texto, titulo: l.length > 1 && !i ? d.titulo : undefined }))) });
    },
    guarda(d) { try { caderno?.anexaDocumento?.({ id: d.id, titulo: d.titulo, texto: paginas(d) }); } catch (e) { console.error(e); } },
    guardaTudo() { for (const d of docs) if (!d.quando || d.quando(estado)) A.guarda(d); },

    /** falas em sequência: [[quem|null, texto, faz?(), ms?], ...]; devolve função que interrompe */
    falas(lista, aoFim) {
      let para = semNada, parou = false; const vai = i => {
        if (parou || !vivo) return; const f = lista[i]; if (!f) return aoFim?.();
        const [quem, texto, faz, espera] = f, ms = espera || 1500 + texto.length * 64;
        try { faz?.(); } catch (e) { console.error(e); } if (texto) ui?.legenda?.(quem, texto, ms - 150);
        para = A.depois(ms, () => vai(i + 1));
      }; vai(0); return () => { parou = true; para(); };
    },

    // 3D
    /** caixa invisível para mirar e clicar: não custa desenho e o destaque do motor aparece nela */
    alvo(pai, w, h, d, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), oculto); m.position.set(x, y, z); m.name = 'alvo'; pai.add(m); return m; },
    /** alvo sem o realce do motor por cima, para coisas vistas através do vidro */
    alvoMudo(pai, w, h, d, x, y, z) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), oculto, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.position.set(x, y, z); pai.add(m); return m; },
    /** junta as malhas de cada objeto; os da lista `soltos` ficam inteiros e são juntados por dentro */
    enxuga(o, ...soltos) { ctx.pecas.junta(o, { exceto: soltos }); for (const s of soltos) ctx.pecas.junta(s, { exceto: soltos.filter(x => x !== s) }); return o; },
    /** marcas lidas pelo módulo de móveis e itens (escape/doc/itens.md) */
    enigma(...l) { for (const o of l) o.userData.enigma = true; }, importante(...l) { for (const o of l) o.userData.importante = true; },
    poe(o, x, y, z, graus = 0, pai = sala.grupo) { o.position.set(x, y, z); o.rotation.y = graus * Math.PI / 180; pai.add(o); return o; },
    luz(cor, forca, alcance, x, y, z, o = {}) {
      const l = o.alvo ? new THREE.SpotLight(cor, forca, alcance, o.angulo || 0.9, o.borda ?? 0.7, 1.6) : new THREE.PointLight(cor, forca, alcance, 1.7); l.position.set(x, y, z);
      if (o.alvo) { l.target.position.set(...o.alvo); sala.grupo.add(l.target); }
      if (o.sombra) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.camera.near = 0.15; l.shadow.camera.far = alcance; }
      if (o.nome) l.name = o.nome; sala.grupo.add(l); return l;
    },
    papel(id, extra) { const d = A.doc(id); return ctx.pecas.papel({ estilo: d.estilo, titulo: d.titulo, texto: paginas(d)[0], ...extra }); },
    /** anima no motor; ini = já pronto, sem animar */
    anima(ini, ms, fn, fim) { if (ini) { fn(1); fim?.(); return { para: semNada }; } return motor.anima(ms, fn, fim); },
    fecha() { vivo = false; for (const f of desliga) f?.(); for (const t of tempos) clearTimeout(t); for (const l of lacos.values()) try { l.para?.(0.3); } catch { /* já parou */ } lacos.clear(); },
  };
  A.ve(cap + '.lido.*', (ini, k) => { for (const d of docs) { const ch = `${cap}.lido.${d.id.slice(cap.length + 1)}`; if ((!k || k === ch) && estado.get(ch)) A.guarda(d); } });
  // quem entrou no meio ou trocou de aparelho recebe também os papéis dos capítulos anteriores
  import('./index.js').then(({ capitulos }) => { for (const c of capitulos) { if (c.id === cap) break; for (const d of c.documentos || []) if (typeof d.quando !== 'function' || d.quando(estado)) A.guarda(d); } }).catch(e => console.error(e));
  return A;
}

/** canvas novo, já desenhado por fn(ctx2d, largura, altura) */
export function tela(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
export const MAO = '"Segoe Script","Bradley Hand","Snell Roundhand","Comic Sans MS",cursive', SANS = '"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif', MAQ = '"Courier New",Courier,monospace';
/** triângulo, quadrado, círculo, cruz e onda, sempre em traço grosso: a forma basta, sem cor */
export function simbolo(x, nome, cx, cy, r, esp = r * 0.26) {
  x.save(); x.lineWidth = esp; x.lineJoin = x.lineCap = 'round'; x.beginPath();
  if (nome === 'triangulo') { x.moveTo(cx, cy - r * 0.95); x.lineTo(cx + r, cy + r * 0.8); x.lineTo(cx - r, cy + r * 0.8); x.closePath(); }
  else if (nome === 'quadrado') x.rect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7);
  else if (nome === 'circulo') x.arc(cx, cy, r * 0.92, 0, 7);
  else if (nome === 'cruz') { x.moveTo(cx, cy - r); x.lineTo(cx, cy + r); x.moveTo(cx - r, cy); x.lineTo(cx + r, cy); }
  else { x.moveTo(cx - r * 1.15, cy + r * 0.1); x.bezierCurveTo(cx - r * 0.75, cy - r * 1.1, cx - r * 0.35, cy - r * 1.1, cx, cy); x.bezierCurveTo(cx + r * 0.35, cy + r * 1.1, cx + r * 0.75, cy + r * 1.1, cx + r * 1.15, cy - r * 0.1); }
  x.stroke(); x.restore();
}
export { THREE };
