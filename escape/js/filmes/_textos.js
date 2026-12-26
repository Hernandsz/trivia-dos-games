// Todas as falas e textos de tela das cenas, separados da encenação: para trocar o texto, mexa só aqui.
// Fala:  { quem, t, dur, frases: [...] }  as frases dividem [t, t+dur] na proporção do tamanho; pausa: s entre elas; pensa: true (lembrança).
// Tela:  { tela: 'texto', t, dur, estilo: 'centro'|'titulo'|'lugar', funde }
// Condição: se: 'chave.do.estado' só aparece se verdadeira; senao: 'chave' só se falsa.
// Depois de mexer: node escape/test/filme/texto.mjs (confere roteiro, tempo de leitura e sobreposição, sem navegador).
export const TEXTOS = {
  abertura: [
    { quem: 'RÁDIO', t: 3.9, dur: 6.8, frases: ['Rádio Serra Clara, dez da noite.', 'Quinta-feira, 23 de junho de 1988.', 'Levem guarda-chuva.'] },
    { tela: 'Santa Irene da Serra. Vinte e cinco anos depois.', t: 20.6, estilo: 'centro', dur: 8.6 },
    { quem: 'CELESTE (lembrança)', t: 23.6, dur: 5.2, frases: ['O café da garrafa tá doce, do jeito de vocês.', 'Dorme, que é longe.'], pensa: true },
    { quem: 'VOZ NO ALTO-FALANTE', t: 51, dur: 2.5, frases: ['Boa noite, meus amigos.'] },
    { quem: 'VOZ NO ALTO-FALANTE', t: 54.5, dur: 2.9, frases: ['Eu matei a família de vocês.'] },
    { quem: 'VOZ NO ALTO-FALANTE', t: 58.5, dur: 2.8, frases: ['Ninguém vai abrir essa porta.'] },
    { quem: 'VOZ NO ALTO-FALANTE', t: 62.4, dur: 2.9, frases: ['Vocês têm até o amanhecer.'] },
    { tela: 'FORA DO AR', t: 66.4, dur: 3.4, funde: .05 }
  ],
  c1_fim: [
    { quem: 'VOZ NO ALTO-FALANTE', t: 16.5, dur: 1.7, frases: ['Palmas para eles!'] },
    { quem: 'VOZ NO ALTO-FALANTE', t: 21.8, dur: 1.6, frases: ['Quem é o próximo?'] }
  ],
  c2_fim: [
    { quem: 'preso', t: 22, dur: 3.7, frases: ['Eu tava no ar, doutor.', 'Pergunta pra quem ouviu.'] },
    { quem: 'VOZ NO ALTO-FALANTE', t: 30.6, dur: 2.2, frases: ['Limpem os pés!'] }
  ],
  c3_fim: [],
  c4_voz: [
    { quem: 'ELIAS (gravação)', t: .9, dur: 6.7, frases: ['Boa noite, meus amigos.', 'Aqui fala a voz de quem não tem sono nem juízo.'] },
    { quem: 'ELIAS (gravação)', t: 8.6, dur: 6.6, frases: ['Olhem bem para mim.', 'Eu matei a família de vocês.'] },
    { quem: 'ELIAS (gravação)', t: 16.3, dur: 4.4, frases: ['Ninguém vai abrir essa porta?', 'As renas estão com frio!'] },
    { quem: 'RÁDIO', t: 30.3, dur: 2.8, frases: ['Amanhã tempo firme na serra com nevoeiro'] },
    { quem: 'ELIAS', t: 33.2, dur: 1.9, frases: ['Respira na vírgula, rapaz.'] },
    { tela: 'Elias Navarro. 5 de outubro de 1951 — 2 de maio de 2013.', t: 37.4, estilo: 'centro', dur: 4.4, funde: .3 }
  ],
  c4_fim: [],
  c5_fim: [],
  c6_vidro: [
    { quem: 'CELESTE', t: 8.8, dur: 2.9, frases: ['Mentiram pra mim no telefone.'], senao: 'c5.contou' },
    { quem: 'CELESTE', t: 10.8, dur: 6.8, frases: ['Eu ia chegar às seis.', 'Com cobertor, com sopa.', 'Sem couve, viu?'], se: 'c5.contou' },
    { quem: 'CELESTE', t: 12, dur: 5.8, frases: ['Eu ia chegar às seis.', 'Com cobertor, com sopa.', 'Sem couve, viu?'], senao: 'c5.contou' },
    { quem: 'CELESTE', t: 18.4, dur: 11.3, frases: ['Ele já tava enterrado, gente.', 'Iam ficar com raiva de quem?', 'Dele, que nem ia saber.', 'E segunda-feira vocês iam trabalhar, com a vida arrumada.'] },
    { quem: 'CELESTE', t: 30.6, dur: 11, frases: ['Isso aqui não é nada, foi no cofre.', 'Ele me deixou a chave e as cartas.', 'Pus selo em todas.', 'Fui até o correio, gente.', 'Tava fechado pro almoço.'] },
    { quem: 'CELESTE', t: 42.6, dur: 12.8, frases: ['Em abril ele falou da fita.', 'Com a boca cheia de sopa: eu ouvi, Celeste.', 'Eu não dormi mais.', 'E pôr fogo aqui, não.', 'Eu não acendo nem vela de bolo, vocês sabem.'] },
    { quem: 'CELESTE', t: 57, dur: 11, frases: ['Não põe pra tocar, não.', 'Vocês nunca me perguntaram nada.', 'Eu agradeci tanto.', 'Dá ela aqui.', 'Depois a gente janta.'], pausa: .4 }
  ],
  c6_fita: [
    { quem: 'MARTA (interfone)', t: 2, dur: 8.2, frases: ['Celeste?', 'Chegamos, a chuva acabou com a festa.', 'As crianças estão dormindo?'] },
    { quem: 'CELESTE (interfone)', t: 11, dur: 2.3, frases: ['Estão, dona Marta.'] },
    { quem: 'MARTA (interfone)', t: 14.8, dur: 4.6, frases: ['Que cheiro é esse?', 'É da fogueira?'] },
    { quem: 'CELESTE (interfone)', t: 31.4, dur: 4.4, frases: ['É da fogueira, dona Marta.', 'Podem deitar.'] },
    { quem: 'OTÁVIO (interfone)', t: 36.8, dur: 2.4, frases: ['Boa noite, Celeste.'] },
    { quem: 'CELESTE (interfone)', t: 40, dur: 2.6, frases: ['Boa noite, seu Otávio.'] },
    { quem: 'CELESTE', t: 53.4, dur: 14.3, frases: ['Era só pra queimar fita.', 'Eu tava com o dedo no botão.', 'Eu ia falar.', 'E saiu aquilo da fogueira.', 'Na noite daquela água eu tava de rádio ligado, ó.', 'Passou anúncio.', 'Três vezes.'], se: 'c5.caixa02' },
    { quem: 'CELESTE', t: 53.8, dur: 13, frases: ['Era só pra queimar fita.', 'Fita e prateleira.', 'Aí a dona Marta chamou.', 'Eu tava com o dedo no botão, eu ia falar.', 'Eu ia falar, gente.', 'E saiu aquilo da fogueira.'], senao: 'c5.caixa02' }
  ],
  final_ar: [
    { quem: 'RÁDIO', t: 3, dur: 4, frases: ['[chiado, depois limpo]'] },
    { quem: 'MARTA (gravação)', t: 18.6, dur: 4, frases: ['Celeste?', 'Chegamos.'] },
    { quem: 'CELESTE', t: 24.8, dur: 3, frases: ['Nossa, que voz de menina.'] },
    { quem: 'CELESTE', t: 31.4, dur: 6.4, frases: ['Vocês me viram no espelho.', 'Eu fiz assim com o dedo, ó.', 'E vocês guardaram isso até hoje.'] },
    { quem: 'CELESTE', t: 42.6, dur: 7, frases: ['No telefone vocês falaram direito.', 'Calça o sapato.', 'Tá frio lá fora.'], se: 'c5.contou' },
    { quem: 'CELESTE', t: 42.6, dur: 7, frases: ['Tá frio lá fora.', 'Calça o sapato.', 'O cadarço tá por dentro.'], senao: 'c5.contou' },
    { tela: 'Em 2013, as crianças da casa prestaram novo depoimento. A condenação de Elias Navarro foi anulada em 2015. Irene pediu que lessem a sentença no rádio. O locutor errou uma vírgula.', t: 50.6, estilo: 'centro', dur: 13 },
    { tela: 'No ar.', t: 65, dur: 6.6 }
  ],
  final_silencio: [
    { quem: 'CELESTE', t: 7, dur: 2.8, frases: ['Obrigada, meus amores.'] },
    { quem: 'CELESTE', t: 19.6, dur: 8, frases: ['Vocês me viram passar no espelho.', 'Nunca contaram.', 'Eu fazia o bolo e esperava alguém contar.'], pausa: .5 },
    { quem: 'CELESTE', t: 33.4, dur: 5.6, frases: ['Pronto, pronto.', 'Eu acabei de chegar, viu?', 'Eu tava no memorial.'] },
    { tela: 'O memorial foi inaugurado em agosto. A placa traz os quatro nomes e, embaixo, o do culpado. As crianças da casa cortaram a fita.', t: 40.6, estilo: 'centro', dur: 12.8 },
    { tela: 'Fora do ar.', t: 58, dur: 9.4 }
  ],
  final_voz: [
    { quem: 'CELESTE', t: 5.6, dur: 3.8, frases: ['Tá ligado isso?', 'E eu falo o quê?'], pausa: .5 },
    { quem: 'CELESTE', t: 18.6, dur: 15.2, frases: ['Boa noite.', 'Aqui é a Celeste, da casa dos Quintela.', 'Eu tinha uma menina no Ribeirão Fundo, a Inês.', 'Ela tava aprendendo a dar laço.', 'Ligaram pra rádio avisando da água e a rádio não deu.'], pausa: .45 },
    { quem: 'CELESTE', t: 34.2, dur: 15.6, frases: ['Em 88, quem pôs fogo nas fitas fui eu.', 'Eles voltaram cedo, a dona Marta me chamou.', 'Eu falei que era a fogueira.', 'A Helena tava no carro com eles.', 'Eu não sabia da Helena.', 'O Elias não fez nada, gente.', 'Ele só lia bonito.'], pausa: .15 },
    { quem: 'CELESTE', t: 50.3, dur: 4.7, frases: ['As crianças viram que era eu.', 'Fui eu que pedi segredo.'] },
    { quem: 'CELESTE', t: 57.2, dur: 2.6, frases: ['Vai, gente.', 'Calça o sapato.'] },
    { tela: 'A condenação de Elias Navarro foi anulada em 2015. Todo 17 de janeiro, a rádio lê os nomes do Ribeirão Fundo.', t: 60.8, estilo: 'centro', dur: 8 },
    { tela: 'Com a própria voz.', t: 69.5, dur: 5.2 }
  ]
};
