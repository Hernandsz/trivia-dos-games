// abre_dados.js: o que abre.js põe em cada capítulo. Só dados e contas, sem three.js, para dar para conferir fora do navegador.

// ─── peças simples de tampa ──────────────────────────────────────────────────────────────
/** baú ou arca: origem no chão, frente +Z */
const arca = (P, { w = .8, d = .44, h = .42, cor = '#5b3b22', mat = 'madeira', ferro = '#3a3631', oQue = 'a arca', som = 'porta', semente = 1 } = {}) => {
  const o = new P.Obra('abreCaixa', { semente }), e = .022, H = h - .06;
  for (const s of [-1, 1]) {
    o.cx(mat, cor, w, H, e, 0, 0, s * (d - e) / 2); o.cx(mat, cor, e, H, d - 2 * e, s * (w - e) / 2, 0, 0);
    for (const f of [-1, 1]) o.cx('metal', ferro, .035, H, .005, s * (w / 2 - .09), 0, f * (d / 2 + .002), { ch: 0 }); // cinta só por fora: não atravessa o que está guardado
  }
  o.cx(mat, '#2c1f15', w - 2 * e, .012, d - 2 * e, 0, .004, 0, { ch: 0 });
  const t = o.parte('tampa', 0, H, -d / 2, { eixo: 'rx', de: 0, ate: -1.5 }); t.cx(mat, cor, w + .02, .05, d + .02, 0, .002, d / 2, { ch: .01 }); for (const s of [-1, 1]) t.cx('metal', ferro, .037, .054, d + .028, s * (w / 2 - .09), .001, d / 2, { ch: 0 }); t.cx('metal', ferro, .06, .07, .012, 0, -.04, d + .016, { ch: .002 });
  return o.fim({ oQue, somAbre: som, dentro: { x: 0, y: .018, z: 0, larg: w - 2 * e - .02, alt: H - .03, prof: d - 2 * e - .02 } });
};
/** redondo, com tampa: cesto de roupa, caixa de chapéu, lata de costura */
const redondo = (P, { r = .22, h = .5, cor = '#8a6b41', mat = 'madeira', faixa = '#5f4727', aneis = 4, oQue = 'o cesto', som = 'papel', semente = 1 } = {}) => {
  const o = new P.Obra('abreCaixa', { semente }), H = h - .04;
  o.torno(mat, cor, [[0, 0], [r * .92, 0], [r, H], [r - .014, H], [r * .92 - .014, .014], [0, .014]], 0, 0, 0, { seg: 12 });
  for (let i = 0; i < aneis; i++) { const y = H * (i + .6) / aneis, R = r * (.92 + .08 * y / H); o.torno(mat, faixa, [[R + .001, y], [R + .008, y + .01], [R + .001, y + .02]], 0, 0, 0, { seg: 12 }); }
  const t = o.parte('tampa', 0, H, -r, { eixo: 'rx', de: 0, ate: -1.45 }); t.torno(mat, cor, [[r + .012, 0], [r + .012, .03], [r * .8, .045], [0, .05]], 0, 0, r, { seg: 12 }); t.cil(mat, faixa, r + .008, .004, 0, 0, r, { seg: 12 }); t.cil(mat, faixa, .025, .02, 0, .045, r, { seg: 8 });
  const q = r * .92 * 1.3; return o.fim({ oQue, somAbre: som, dentro: { x: 0, y: .018, z: 0, larg: q, alt: H - .03, prof: q } });
};

// ─── móveis extras: [id, faz(pecas), x, z, graus, {dados}] ───────────────────────────────
// Encostados na parede, fora de porta, painel, pista, ponto de nascer e linha de visão de enigma.
export const MOVEIS = {
  c1: [
    ['comoda', P => P.comoda({ larg: .84, alt: .96, prof: .42, linhas: 3, colunas: 1, cor: '#56371c', semente: 11 }), -.68, 2.26, 180],
    ['caixa', P => P.caixaPapelao({ larg: .42, alt: .34, prof: .32, semente: 12 }), 2.68, -2.14, -90],
    ['cesto', P => redondo(P, { r: .23, h: .56, oQue: 'o cesto', semente: 13 }), .5, -2.2, 0],
    ['mala', P => P.mala({ deitada: true, cor: '#5d3a22', semente: 14 }), 1.46, 2.2, 180],
  ],
  c2: [
    ['gaveteiro', P => P.comoda({ larg: .95, alt: 1, prof: .44, linhas: 3, colunas: 1, cor: '#33231a', semente: 21 }), -2.75, -3.72, 0],
    ['armario', P => P.guardaRoupa({ larg: .95, alt: 1.95, prof: .5, cor: '#2e2018', roupas: false, semente: 22 }), -4.7, -3.05, 90, { dados: { abreAlt: .76 } }],
    ['criado', P => P.criadoMudo({ gavetas: 2, cor: '#3b281b', semente: 23 }), -4.76, .5, 90],
    ['mala', P => P.mala({ deitada: true, cor: '#3c3a30', semente: 24 }), -1.86, 1.5, -90],
    ['caixa', P => P.caixaPapelao({ larg: .4, alt: .36, prof: .32, semente: 25 }), 4.7, 3.7, 180],
    ['chapeus', P => redondo(P, { r: .21, h: .3, mat: 'tecido', cor: '#6b6a4c', faixa: '#2f3527', aneis: 1, oQue: 'a caixa de chapéu', semente: 26 }), 4.7, -1.45, -90],
  ],
  c3: [
    ['buffet', P => P.armarioCozinha({ tipo: 'baixo', larg: 1.2, alt: .84, prof: .46, cor: '#4a2f2c', semente: 31 }), -.02, -3.74, 0],
    ['arca', P => arca(P, { w: .84, d: .42, h: .44, cor: '#43292a', semente: 32 }), 3.68, -3.74, 0],
    ['criado', P => P.criadoMudo({ gavetas: 2, cor: '#402722', semente: 33 }), -2.02, 3.76, 180],
    ['costura', P => redondo(P, { r: .2, h: .34, cor: '#7a5a4a', faixa: '#5a2d42', aneis: 3, oQue: 'o cesto de costura', semente: 34 }), 2.3, 3.72, 180],
    ['armario', P => P.guardaRoupa({ larg: .9, alt: 1.95, prof: .48, cor: '#372220', roupas: false, semente: 35 }), 5.2, -1.6, -90, { dados: { abreAlt: .6 } }],
  ],
  c4: [
    ['fogao', P => P.fogao({ cor: '#8f9c9c', semente: 41 }), -7.62, -1.3, 90],
    ['gaveteiro', P => P.comoda({ larg: .72, alt: .92, prof: .46, linhas: 3, colunas: 1, cor: '#46545a', semente: 42 }), 1.55, 5.2, 180],
    ['armario', P => P.guardaRoupa({ larg: .95, alt: 1.95, prof: .5, cor: '#44525a', roupas: false, semente: 43 }), 7.66, -1.5, -90, { dados: { abreAlt: .6 } }],
    ['mala', P => P.mala({ deitada: true, cor: '#54432f', semente: 44 }), -6.1, 2.98, 180],
  ],
  c5: [
    ['discos', P => P.armarioCozinha({ tipo: 'baixo', larg: 1.1, alt: .84, prof: .46, portas: 2, cor: '#6b4a37', semente: 51 }), -1.3, 3.2, 180],
    ['comoda', P => P.comoda({ larg: .74, alt: .82, prof: .42, linhas: 2, colunas: 1, cor: '#54331f', semente: 52 }), -6.4, 3.24, 180],
    ['mala', P => P.mala({ deitada: true, cor: '#4a3a34', semente: 53 }), -6.3, -3.18, 0],
    ['arca', P => arca(P, { w: .66, d: .42, h: .42, cor: '#4d3a2a', oQue: 'o baú', semente: 54 }), 2.76, 3.24, 180],
  ],
  c6: [
    ['armario', P => P.guardaRoupa({ larg: .95, alt: 1.95, prof: .5, cor: '#4a4a36', roupas: false, semente: 61 }), -5.68, 2.6, 90, { dados: { abreAlt: .6 } }],
    ['gaveteiro', P => P.comoda({ larg: .74, alt: .84, prof: .44, linhas: 2, colunas: 1, cor: '#4b4a33', semente: 62 }), -.3, -4.24, 0],
    ['criado', P => P.criadoMudo({ gavetas: 2, cor: '#453d27', semente: 63 }), -3.36, 4.26, 180],
    ['ferramentas', P => P.caixaFerramentas({ cor: '#5e5a26', semente: 64 }), 2.6, -4.2, 0],
  ],
};

// ─── reações de lugar vazio: cada uma aparece num lugar só do jogo ───────────────────────
export const VAZIO = {
  proprio: { 'c1.criado.gaveta0': 'Só poeira e uma barata morta.' },
  c1: { gaveta: ['Forro de papel florido. Mais nada.', 'Uma traça saiu voando. Era a dona.', 'Vazia. Mas cheira a naftalina.', 'Alguém varreu até os cantos.', 'Nada. A gaveta parece aliviada.', 'Um botão rolou para o fundo e sumiu na fresta.'], resto: ['Só o fundo, e olhe lá.', 'Vazio. Até o eco ficou sem graça.', 'Cheiro de coisa guardada, sem a coisa.'] },
  c2: { gaveta: ['Bolor. Muito bolor.', 'Meio palito de fósforo. A metade inútil.', 'Uma teia vazia. Nem a aranha quis ficar.', 'Vazia, e úmida. Melhor não pensar.', 'Lascas de verniz e uma asa de mosca.', 'Nada. O rangido foi a melhor parte.'], resto: ['Cabides vazios, balançando sozinhos.', 'Escuro e fundo. Só isso.', 'Um forro rasgado e cheiro de chuva.', 'Nem poeira. Isso é pior.'] },
  c3: { gaveta: ['Farelo de pão, mais velho que vocês.', 'Uma mancha de vinho. Tomara que seja vinho.', 'Vazia. A prataria fugiu antes.', 'Papel de seda amassado, sem nada dentro.', 'Uma formiga, perdida e ofendida.', 'Cheira a queijo. Não há queijo.', 'Nada. Que casa mal servida.'], resto: ['Só a marca redonda de uma travessa.', 'Um ralo de pia. Sem a pia.', 'Prateleira limpa. Limpa demais.', 'O vazio, muito bem encerado.'] },
  c4: { gaveta: ['Serragem e um prego torto.', 'Graxa. Agora na sua mão também.', 'Vazia, e pesada mesmo assim.', 'Uma aranha. Ela chegou primeiro.', 'Limalha de ferro. Não assopre.', 'Uma arruela sozinha na vida.', 'Fita isolante, colada nela mesma para sempre.'], resto: ['Ferrugem em três sabores.', 'Queimado por dentro, e vazio.', 'Um cadarço. Só o cadarço.', 'Cheiro de óleo e de camisa molhada.'] },
  c5: { gaveta: ['Um pedaço de espuma mordido por rato.', 'Vazia. Nem o silêncio ficou.', 'Pilhas vazadas, grudadas no fundo.', 'Papel de bala. O locutor tinha seus vícios.', 'Um elástico que esfarelou no toque.', 'Nada além de um eco abafado.', 'Pó de giz, sem o giz.'], resto: ['Capas de disco. Os discos, nem sinal.', 'Vazio, forrado de veludo. Quanta pompa.', 'Um clipe torto. Alguém estava entediado.', 'Mofo com formato de nuvem.'] },
  c6: { gaveta: ['Pastas vazias, todas muito bem alinhadas.', 'Um parafuso que sobrou. Sempre sobra um.', 'Vazia. Vibra com o chão.', 'Um lagarto seco, achatado como marcador de página.', 'Papel-carbono já sem carbono.', 'Fusíveis queimados. Todos eles.', 'Uma mosca viva. Finalmente, companhia.', 'Nada, e um choquinho nos dedos.', 'Só o cheiro de fio quente.'], resto: ['Uma lona dobrada, e nada debaixo dela.', 'Vazio. O zumbido vem das paredes.', 'Palha de embalagem, sem o que embalar.', 'Um cabide de arame, já quase um gancho.'] },
};

// ─── distribuição ────────────────────────────────────────────────────────────────────────
// [item, móvel, abertura, vaga]. Só o que for realmente achado é posto.
// Perto da entrada do c4, c5 e c6 só coisa sombria ou neutra: a graça fica no fundo, para não cortar a tensão de quem acabou de chegar.
export const TABELA = {
  c1: [['l1_sabonete', 'escrivaninha', 'gaveta3', 'a'], ['l3_borrao', 'escrivaninha', 'gaveta3', 'b'], ['l1_secador', 'comoda', 'gaveta0', 'a'], ['l4_bilboque', 'comoda', 'gaveta0', 'b'], ['l3_elasticos', 'escrivaninha', 'gaveta1', 'a'], ['l1_creme', 'comoda', 'gaveta2', 'a'], ['l1_pantufa', 'comoda', 'gaveta2', 'b'], ['l1_desentupidor', 'caixa', 'abas', 'a'], ['l1_bolsa_agua', 'caixa', 'abas', 'b'], ['l6_ventriloquo', 'cesto', 'tampa', 'a'], ['l1_balanca', 'mala', 'tampa', 'a'], ['l1_mascara_sono', 'mala', 'tampa', 'b']],
  c2: [['l4_xadrez', 'gaveteiro', 'gaveta0', 'a'], ['l4_chapeu', 'gaveteiro', 'gaveta0', 'b'], ['l5_mangueira', 'gaveteiro', 'gaveta1', 'a'], ['l4_espelhos', 'gaveteiro', 'gaveta1', 'b'], ['l1_papel', 'armario', 'gaveta0', 'a'], ['l3_grampeador', 'armario', 'gaveta0', 'b'], ['l3_guardachuva', 'armario', 'portas', 'a'], ['l6_peruca', 'armario', 'portas', 'b'], ['l1_dentadura', 'mala', 'tampa', 'a'], ['l1_perfume', 'mala', 'tampa', 'b'], ['l1_meia', 'caixa', 'abas', 'a'], ['l5_galocha', 'caixa', 'abas', 'b']],
  c3: [['l2_sorvete', 'aparador', 'gaveta1', 'a'], ['l2_casal', 'aparador', 'gaveta2', 'a'], ['l6_estola', 'aparador', 'gaveta2', 'b'], ['l2_moedor', 'buffet', 'porta0', 'a'], ['l3_espanador', 'buffet', 'porta1', 'a'], ['l2_pimenta', 'buffet', 'porta2', 'a'], ['l2_pinguim', 'arca', 'tampa', 'a'], ['l2_batedeira', 'arca', 'tampa', 'b'], ['l4_gaita', 'armario', 'gaveta0', 'a'], ['l4_vidente', 'armario', 'gaveta0', 'b'], ['l6_caixa_folego', 'armario', 'portas', 'a'], ['l2_frango', 'armario', 'portas', 'b']],
  c4: [['l2_pressao', 'fogao', 'forno', 'a'], ['l5_casinha', 'fogao', 'forno', 'b'], ['l2_acucareiro', 'gaveteiro', 'gaveta0', 'a'], ['l2_luva', 'gaveteiro', 'gaveta0', 'b'], ['l4_taca', 'gaveteiro', 'gaveta1', 'a'], ['l2_torradeira', 'gaveteiro', 'gaveta1', 'b'], ['l5_minhocas', 'armario', 'gaveta0', 'a'], ['l4_cocos', 'armario', 'gaveta0', 'b'], ['l5_planta', 'armario', 'portas', 'a'], ['l5_camara', 'armario', 'portas', 'b'], ['l6_caixaozinho', 'mala', 'tampa', 'a'], ['l2_gelatina', 'mala', 'tampa', 'b']],
  c5: [['l6_pata', 'comoda', 'gaveta0', 'a'], ['l4_metronomo', 'comoda', 'gaveta0', 'b'], ['l6_orelha', 'comoda', 'gaveta1', 'a'], ['l3_pendulo', 'comoda', 'gaveta1', 'b'], ['l6_rato_triciclo', 'arca', 'tampa', 'b'], ['l4_cuica', 'discos', 'porta1', 'a'], ['l5_anao', 'caixaPapelao_18_31', 'abas', 'a'], ['l5_pato', 'caixaPapelao_18_31', 'abas', 'b'], ['l6_boneco_pano', 'caixaPapelao_59_30', 'abas', 'a'], ['l3_cabecudo', 'caixaPapelao_59_30', 'abas', 'b'], ['l3_sorriso', 'arca', 'tampa', 'a'], ['l3_carimbo', 'discos', 'porta0', 'a']],
  c6: [['l5_almotolia', 'gaveteiro', 'gaveta0', 'a'], ['l6_mariposas', 'gaveteiro', 'gaveta0', 'b'], ['l5_mascara', 'caixaPapelao_18_-40', 'abas', 'a'], ['l5_ratoeira', 'caixaPapelao_18_-40', 'abas', 'b'], ['l6_olho_vidro', 'ferramentas', 'tampa', 'a'], ['l4_baralho', 'ferramentas', 'tampa', 'b'], ['l3_clipes', 'armario', 'gaveta0', 'a'], ['l3_aviao', 'armario', 'gaveta0', 'b'], ['l5_espantalho', 'armario', 'portas', 'a'], ['l6_caixa_furos', 'armario', 'portas', 'b'], ['l4_lingua', 'criado', 'gaveta0', 'a'], ['l3_furador', 'criado', 'gaveta1', 'a']],
};

const CASA = { quarto: ['c1'], banheiro: ['c1', 'c2'], corredor: ['c2', 'c3'], sala: ['c3', 'c2'], cozinha: ['c3', 'c4'], oficina: ['c4', 'c6'], porao: ['c6', 'c4'], escritorio: ['c5', 'c6'], estudio: ['c5'], sotao: ['c2', 'c1'], jardim: ['c4', 'c2'] };
export const CAPS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'], POR_CAP = 12, POR_MOVEL = 4;
/** null = não cabe; false = cabe reto; true = cabe girado 90 graus */
export function cabe(t, v) { if (!t || t.y > v.alt) return null; if (t.x <= v.larg && t.z <= v.prof) return false; if (t.z <= v.larg && t.x <= v.prof) return true; return null; }

/** Capítulo de cada item que não está na tabela: o primeiro lugar que faz sentido e ainda tem espaço. Mesma lista, mesmo resultado. */
export function capitulosDe(lista, tabela = TABELA) {
  const r = new Map(), n = Object.fromEntries(CAPS.map(c => [c, (tabela[c] || []).length])); for (const c of CAPS) for (const [id] of tabela[c] || []) r.set(id, c);
  const solta = lista.filter(i => !r.has(i.id)).map(i => ({ id: i.id, q: [...new Set((i.lugares || []).flatMap(l => CASA[l] || []))] })).sort((a, b) => a.q.length - b.q.length || (a.id < b.id ? -1 : 1));
  for (const i of solta) { const q = [...i.q].sort((a, b) => n[a] - n[b] || (a < b ? -1 : 1)), c = q.find(k => n[k] < POR_CAP); if (c) { r.set(i.id, c); n[c]++; } }
  return r;
}
/** lugares: [{movel, abre, vaga, larg, alt, prof}] em ordem fixa -> {postos:[{id, lugar}], faltam:[id]} */
export function planeja(cap, lista, lugares, tabela = TABELA) {
  const porId = new Map(lista.map(i => [i.id, i])), usados = new Set(), conta = new Map(), postos = [], sobra = [], feitos = new Set();
  const poe = (id, l) => { usados.add(l); conta.set(l.movel, (conta.get(l.movel) || 0) + 1); postos.push({ id, lugar: l }); }, pode = (i, l) => !usados.has(l) && (conta.get(l.movel) || 0) < POR_MOVEL && cabe(i.tam, l) !== null;
  for (const [id, movel, abre, vaga] of tabela[cap] || []) { const i = porId.get(id); if (!i || feitos.has(id)) continue; feitos.add(id); const l = lugares.find(l => l.movel === movel && l.abre === abre && (!vaga || l.vaga === vaga) && pode(i, l)); if (l) poe(id, l); else sobra.push(i); }
  const C = capitulosDe(lista, tabela); for (const i of lista) if (!feitos.has(i.id) && C.get(i.id) === cap) sobra.push(i);
  const vol = i => i.tam ? i.tam.x * i.tam.y * i.tam.z : 0, faltam = [];
  for (const i of sobra.sort((a, b) => vol(b) - vol(a) || (a.id < b.id ? -1 : 1))) { // os grandes primeiro; cada um no móvel mais vazio e no menor vão em que cabe
    const l = lugares.filter(l => pode(i, l)).sort((a, b) => (conta.get(a.movel) || 0) - (conta.get(b.movel) || 0) || a.larg * a.alt * a.prof - b.larg * b.alt * b.prof || (a.movel + a.abre + a.vaga < b.movel + b.abre + b.vaga ? -1 : 1))[0]; if (l) poe(i.id, l); else faltam.push(i.id);
  }
  return { postos, faltam };
}
