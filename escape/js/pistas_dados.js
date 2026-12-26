// Pistas opcionais: só dados. A mecânica e o significado de cada campo estão no topo de pistas.js.
// Nenhuma é necessária para resolver um enigma. Medidas em metros, no eixo de cada sala.
export const pistas = {
  c1: [
    {
      id: 'c1.redacao', tipo: 'livro', alvo: 'c1_estante', prateleira: 1, lado: -0.3, cor: '#7a3b2a',
      nome: 'folha dentro do livro', titulo: 'Redação da escola, agosto de 1988', estilo: 'manuscrito',
      texto: `Minha casa nova.
Agora eu moro na casa da tia Lívia que tem escada mas não pode descer correndo. Eu ganhei uma bicicleta porque eu falei direito com o delegado. Todo mundo ganhou. A Madrinha dorme no quarto do lado e deixa a porta aberta. Ela arruma os nossos sapatos toda noite, até o meu que está apertado.
Eu gosto da casa nova mas a outra tinha rádio.

A professora escreveu embaixo, em vermelho: "Muito bem. Cuidado com as vírgulas. O que é falar direito?"`,
      comentario: 'A bicicleta era azul.',
    },
    {
      id: 'c1.parede3', tipo: 'afasta', pos: [2.1, 1.5, 2.5], rot: 180, larg: 0.46, moldura: 'madeira', atras: 'papel', imagem: ['pintura', { tipo: 'passaro' }],
      legenda: 'Um passarinho num galho. O quadro está torto.',
      nome: 'papel atrás do quadro', titulo: 'Papel colado atrás do quadro', estilo: 'bilhete',
      texto: `Elias, parede 3 só prega depois que a cola secar, porra. Já falei.
E esse passarinho não é o da foto. O da foto olhava pro outro lado. Ninguém vai reparar mas eu vou dormir pensando nisso.
N.`,
      comentario: 'Parede três?',
    },
    {
      id: 'c1.vale', tipo: 'levanta', alvo: 'c1_cama_a', parte: 'colchao',
      nome: 'papel debaixo do colchão', titulo: 'Um vale do vovô', estilo: 'datilografado',
      texto: `RÁDIO SERRA CLARA
VALE uma ida ao estúdio, sentado, de boca fechada e sem encostar em botão nenhum.
Não vale em dia de futebol.
Não pode ser trocado por dinheiro, nem adianta pedir para a sua avó.
Otávio Quintela, diretor

Atrás, a lápis: "usado" riscado, "usado" riscado, "usado".`,
      comentario: 'Ele fingia que não via a gente apagar.',
    },
    {
      id: 'c1.ronca', tipo: 'marca', pos: [-3, 1.0, -1.35], rot: 90, larg: 0.62, cor: '#4a4038',
      nome: 'escrito na parede', titulo: 'Escrito na parede, ao lado da cama', estilo: 'bilhete',
      texto: `A TIA HELENA RONCA

(refiz igual. no original tinha resposta dela, mas eu tenho vergonha. E.)`,
      comentario: 'A resposta era um palavrão com desenho.',
    },
  ],

  c2: [
    {
      id: 'c2.herois', tipo: 'livro', alvo: 'c2_estante', prateleira: 2, lado: 0.35, cor: '#2f4a3a',
      nome: 'recorte dentro do anuário', titulo: 'Jornal da Serra, 3 de julho de 1988', estilo: 'jornal',
      texto: `PEQUENOS HERÓIS GANHAM BICICLETA
As crianças da casa Quintela foram recebidas ontem na delegacia, com refrigerante. A tia, Lívia Quintela, entregou uma bicicleta a cada uma "pela coragem de dizer a verdade".
O delegado Augusto Farias posou no selim de uma delas, a pedido do fotógrafo.
Perguntadas se tinham medo do locutor, as crianças não responderam. A governanta explicou que era sono.

Na margem, a lápis: "Saíram bem na foto. E."`,
      comentario: 'Ele guardou o recorte.',
    },
    {
      id: 'c2.escrivao', tipo: 'levanta', cobre: 'tapete', pos: [-3.5, -2.7], rot: 90, larg: 1.1, prof: 0.7, cor: '#5a4a34',
      nome: 'folha debaixo do tapete', titulo: 'Rascunho do escrivão', estilo: 'manuscrito',
      texto: `27/06/88. Rascunho. Passar a limpo sem isto:
A criança menor falou "a Mad" e parou. A governanta estava arrumando a gola dela.
O dr. Farias perguntou de novo.
A governanta: "Pode falar, meu bem. De quem era a capa?"
Do tio Elias.
"Pronto. Falou direito."
O dr. mandou tirar. Disse que não é resposta, é gagueira. Tirei. Tenho dois filhos e o concurso é em agosto.`,
      comentario: 'Falou direito.',
    },
    {
      id: 'c2.barro', tipo: 'papel', apoio: 'parede', pos: [1.35, 1.5, 4], rot: 180,
      nome: 'aviso na parede', titulo: 'Aviso ao lado da porta de serviço', estilo: 'manuscrito',
      texto: `Com barro no pé ninguém passa daqui.
Nem criança, nem visita, nem o patrão.
Tem balde, tem escova, tem pano. Lavou, entrou.
Celeste

Embaixo, outra letra: "Celeste, isto inclui o padre? Ele ficou meia hora na chuva. Marta"
E a resposta: "Inclui, dona Marta."`,
      comentario: 'Era só cheirar a barro que ela saía de perto.',
    },
    {
      id: 'c2.verso_navio', tipo: 'verso', objeto: 'portaRetrato', pos: [1.95, 0.86, -3.72], rot: -12, larg: 0.17,
      imagem: ['retrato', { estilo: 'sepia', idade: 'idoso', roupa: { estilo: 'social', cor: '#3a3a34' }, cabelo: { estilo: 'curto', cor: 'grisalho', barba: true, oculos: true }, sorriso: 0 }],
      legenda: 'Otávio, de terno, sem sorrir.',
      nome: 'retrato do vovô', titulo: 'Verso do retrato de Otávio', estilo: 'manuscrito',
      texto: `Dona Marta pediu para tirar a papada.
Seu Otávio pediu para tirar a conta.
Fiz só a primeira.
O pintor`,
      comentario: 'Ele nunca pagou, com certeza.',
    },
    {
      id: 'c2.bicho', tipo: 'bolinha', pos: [4.55, -3.55],
      nome: 'papel amassado', titulo: 'Papel amassado no canto', estilo: 'bilhete',
      texto: `Rui,
o relógio do teu pai eu não aceito, está errado e todo mundo sabe.
Aceito a moto. Sexta. Se for falar com a tua mãe, fala antes, que da última vez ela me serviu bolo e eu não soube cobrar.
Tonho`,
      comentario: 'Ele falou que a moto tinha sido roubada.',
    },
  ],

  c3: [
    {
      id: 'c3.folga', tipo: 'afasta', pos: [5.5, 1.5, 2.1], rot: -90, larg: 0.5, moldura: 'madeira', atras: 'papel', imagem: ['pintura', { tipo: 'natureza' }],
      legenda: 'Uma fruteira. O quadro está torto.',
      nome: 'papel atrás do quadro', titulo: 'Para a moça que vem nas folgas da Celeste', estilo: 'manuscrito',
      texto: `O Otávio toma o café sem açúcar e reclama. É assim mesmo.
As crianças vão pedir bala antes do almoço e dizer que a Celeste deixa. Deixa.
Levar o sapato de fivela da Celeste ao sapateiro, a fivela esquerda está solta. Ela não vai pedir.
No dia 17 de janeiro ela não trabalha e fica no quarto com a janela fechada. Leve o prato, deixe na porta, bata uma vez. Não pergunte nada e não ligue o rádio.
Marta`,
      comentario: 'A gente achava que era dor de cabeça.',
    },
    {
      id: 'c3.corte', tipo: 'rasgado', pos: [-3.3, 0.02, 1.9], rot: 20, apoio: 'chao',
      pedacos: [{ pos: [-3.1, 3.5], rot: 30, apoio: 'chao' }, { pos: [3.6, -3.3], rot: -50, apoio: 'chao' }, { pos: [3.9, 1.4], rot: 80, apoio: 'chao' }],
      nome: 'carta rasgada', titulo: 'Carta de Rui, em pedaços', estilo: 'datilografado',
      texto: `Elias,
a partir de 1º de julho a madrugada vem pronta da capital, por satélite. Sai pela metade do que você custa. Não é nada pessoal, você mesmo já disse no ar que só tem três ouvintes.
O Noite Alta de São João a gente grava e pronto, assim você vai na festa.
Se quiser, sobra a missa das seis.
Rui

Atrás, à mão: "Missa das seis é o caralho. Vamos ver se o seu pai concorda depois que eu lembrar uma coisa a ele. E."`,
      comentario: 'Então foi por causa disso.',
    },
    {
      id: 'c3.almofada', tipo: 'levanta', cobre: 'almofada', pos: [-3.8, 0.5, 3.31], rot: 135, larg: 0.42, prof: 0.42, cor: '#6a2f4a',
      nome: 'bilhete debaixo da almofada', titulo: 'Bilhete de Helena para Celeste', estilo: 'manuscrito',
      texto: `Cel, o maço está atrás do sabão em pó. Deixei dois para você, não finge que não fuma.
Desculpa a pergunta de ontem. Eu só achei o retalho bonito, aquele do peixe. Não sabia que era para não perguntar.
Quinta, depois da festa, eu durmo na cidade, na casa da Neusa. Não precisa me esperar.
Se eu for mesmo para a capital, você vem comigo. Eu não sei nem fritar ovo. A gente leva as crianças e deixa a família.
H.`,
      comentario: 'As duas riam na área de serviço. A gente escutava da cama.',
    },
    {
      id: 'c3.coroa', tipo: 'empurra', peca: ['criadoMudo', {}], pos: [5.15, 3.45], rot: -90, desloca: [0, 0.7], atras: 'chao',
      nome: 'nota atrás do móvel', titulo: 'Nota da floricultura', estilo: 'formulario',
      texto: `Floricultura do Largo. Janeiro de 1987.
Uma coroa grande, flores brancas. Entregar no Ribeirão Fundo, no dia 17.
Faixa: o cliente pediu sem nome, igual aos outros anos.
Cobrar da rádio como "material de escritório".
Cliente: O. Quintela. Recomendou não comentar com a família.`,
      comentario: 'Todo ano?',
    },
    {
      id: 'c3.torto', tipo: 'lanterna', pos: [3.5, 1.5, 4], rot: 180, larg: 0.8, cor: '#3a2a2e',
      nome: 'escrito a lápis', titulo: 'Escrito a lápis na parede', estilo: 'bilhete',
      texto: `ESTÁ TORTO. E.
TORTO ESTÁ VOCÊ. N.
MEDI DE NOVO. ESTÁ TORTO. E.
ENTÃO INCLINA A MESA. N.`,
      comentario: 'Dois velhos brigando por escrito.',
    },
  ],

  c4: [
    {
      id: 'c4.rascunho', tipo: 'bolinha', pos: [2.1, 4.15],
      nome: 'papel amassado', titulo: 'Primeira versão do bilhete 1', estilo: 'datilografado',
      texto: `Bilhete 1.
Seus merdinhas. Vinte e dois anos. Eu sei a idade de vocês porque contei a minha.
Quero que passem uma noite trancados e que alguém pergunte a mesma coisa quarenta vezes. Quero ver quem é firme.
Quero que peçam desculpa olhando para mim, um por vez, em ordem de tamanho.

A lápis, por cima: "Não. Eles usavam pijama. Começar de novo. Dizer alguma coisa sobre a régua."`,
      comentario: 'Em ordem de tamanho. Puta merda.',
    },
    {
      id: 'c4.dalva2', tipo: 'papel', apoio: 'movel', pos: [3.5, 0.8, 4.72], rot: 188,
      nome: 'carta de Dalva', titulo: 'Carta de Dalva Moura, 1996', estilo: 'carta',
      texto: `Seu Elias, o senhor não me conhece direito, eu era a vizinha do muro verde. Seu advogado pediu para eu contar o resto, então conto.
Dei leite e biscoito para as crianças. Perguntei quem tinha tirado elas de casa tão cedo, no meio da chuva. Responderam que era segredo. Perguntei segredo de quem. Falaram que se contassem quem era não ia ser mais segredo, e nisso tinham razão.
Não estavam com medo. Foi o que me deixou sem dormir.
A roseira pegou. Dalva`,
      comentario: 'O biscoito era de nata.',
    },
    {
      id: 'c4.dedos', tipo: 'marca', pos: [-8, 1.55, 0.0], rot: 90, larg: 0.9, cor: '#d8d2c0',
      nome: 'escrito a giz', titulo: 'Escrito a giz na parede', estilo: 'bilhete',
      texto: `DEDOS QUE O ELIAS JÁ MARTELOU:
TODOS
(e um meu. N.)`,
      comentario: 'Martelo, com aquelas mãos.',
    },
    {
      id: 'c4.pensao', tipo: 'empurra', peca: ['criadoMudo', {}], pos: [-7.7, 2.35], rot: 90, desloca: [0.7, 0], atras: 'chao',
      nome: 'carta atrás do móvel', titulo: 'Carta de Lívia Quintela, 1989', estilo: 'datilografado',
      texto: `Senhor Nestor,
confirmo a pensão mensal, a título de reconhecimento. O senhor não precisa mais comparecer.
Soube que existe em seu poder uma fita daquela noite. Não a ouvi nem quero ouvir. Prefiro continuar sem uma opinião.
Peço apenas que me avise antes de avisar qualquer outra pessoa.
L. Quintela

Atrás, a lápis: "23 anos recebendo essa bosta. Comprei uma geladeira. N."`,
      comentario: 'A tia Lívia sabia que tinha uma fita.',
    },
    {
      id: 'c4.rua', tipo: 'verso', objeto: 'foto', pos: [4.5, 0.95, -2.62], rot: 14, larg: 0.15, apoio: 'movel',
      imagem: ['pintura', { tipo: 'casa' }],
      legenda: 'Uma rua de casas baixas, perto de um rio. Uma delas tem antena.',
      nome: 'foto de uma rua', titulo: 'Verso da foto', estilo: 'manuscrito',
      texto: `Rua de Baixo, Ribeirão Fundo. Tirei no Natal de 78, esperando o ônibus.
Voltei em janeiro com a caminhonete da rádio para ajudar. Não achei a rua.
O barro não saía do para-lama. O Otávio mandou lavar antes de pôr na garagem.
Nestor`,
      comentario: 'Esse nome estava no jornal. O da Companhia.',
    },
  ],

  c5: [
    {
      id: 'c5.locucao', tipo: 'afasta', pos: [-7, 1.5, -1.7], rot: 90, larg: 0.5, moldura: 'madeira', atras: 'papel', imagem: ['pintura', { tipo: 'mar' }],
      legenda: 'Uma praia. O quadro está torto, e a parede em volta está marcada de dedo.',
      nome: 'folha atrás do quadro', titulo: 'Folha de locução, 17 de janeiro de 1979', estilo: 'formulario',
      texto: `20h00. Locutor: E. Navarro.
Ler com alegria:
"Verão é na sua casa, com a luz da Companhia do Ribeirão Fundo! Fique em casa, fique com a gente!"
Repetir às 20h30 e às 21h00.

Na margem, três riscos de lápis. Embaixo: "Escondi aqui em 79. Achei no mesmo lugar em 2010. Ninguém limpa atrás de quadro. E."`,
      comentario: 'Fique em casa.',
    },
    {
      id: 'c5.farias', tipo: 'papel', apoio: 'movel', pos: [3.72, 0.78, 0.62], rot: -10,
      nome: 'carta do delegado', titulo: 'Carta de Augusto Farias, 2011', estilo: 'datilografado',
      texto: `Senhor Navarro,
acuso o recebimento de sua carta e da seguinte, e da seguinte.
Agi com os elementos de que dispunha. Havia comoção, havia testemunhas e o senhor não colaborava, inclusive caindo da cadeira.
Se havia outra pessoa, cabia às crianças dizer. Não vou incomodar gente adulta com isso agora, nem recomendo que o senhor o faça.
Meu joelho vai mal, já que perguntou.
A. Farias, aposentado`,
      comentario: 'Cabia às crianças. Filho da puta.',
    },
    {
      id: 'c5.rui', tipo: 'marca', pos: [2.3, 1.15, 3.5], rot: 180, larg: 0.62, cor: '#3b2f2a',
      nome: 'riscado na parede', titulo: 'Riscado na parede do arquivo', estilo: 'bilhete',
      texto: `RUI ESTEVE AQUI DE CASTIGO
helena também, mas sem ter feito nada
MENTIRA. RUI`,
      comentario: 'A letra do Rui nunca melhorou.',
    },
    {
      id: 'c5.parabens', tipo: 'levanta', cobre: 'almofada', pos: [-1.65, 0.5, 0.95], rot: 205, larg: 0.4, prof: 0.4, cor: '#5a2a24',
      nome: 'papel debaixo da almofada', titulo: 'Recado de Otávio para o locutor', estilo: 'manuscrito',
      texto: `Elias, aniversário na casa hoje. Ler às oito em ponto, que é quando o rádio do quarto está ligado.
Ler o nome devagar. NÃO ler como quem vende colchão.
Dizer que a rádio inteira manda um abraço. Não dizer que fui eu que pedi.
Pôr a valsinha da Marta. Inteira. Se o Rui vier falar de comercial, mande falar comigo.
Otávio`,
      comentario: 'Ele falava que não sabia quem mandava ler.',
    },
  ],

  c6: [
    {
      id: 'c6.carta', tipo: 'rasgado', pos: [-3.4, 0.02, 3.5], rot: 10, apoio: 'chao',
      pedacos: [{ pos: [-5.5, 3.7], rot: 40, apoio: 'chao' }, { pos: [-2.6, 4.1], rot: -30, apoio: 'chao' }, { pos: [2.2, -3.9], rot: 70, apoio: 'chao' }],
      nome: 'carta rasgada', titulo: 'Carta que não foi entregue', estilo: 'datilografado',
      texto: `Para as crianças da casa.
Eu perguntava de vocês todo domingo. Ela trazia foto da escola, contava de dente que caiu, de prova de matemática. Dizia que vocês mandavam um abraço. Eu sabia que não mandavam e gostava de ouvir.
Tive raiva uns dez anos. Depois fui ficando com raiva de ter raiva de gente de pijama.
Não precisam me visitar. Mas se um dia passarem na frente de um rádio ligado, experimentem deixar.
Elias

O envelope já tem selo. Quem rasgou dobrou a folha antes, para o rasgo sair reto.`,
      comentario: 'A gente nunca mandou abraço nenhum.',
    },
    {
      id: 'c6.irene', tipo: 'papel', apoio: 'parede', pos: [0.7, 1.5, -4.5], rot: 0,
      nome: 'recado de Irene', titulo: 'Recado de Irene Navarro', estilo: 'bilhete',
      texto: `Elias, liguei três vezes e você não atende porque está pregando parede.
Venho buscar você no domingo, tem médico na segunda. Leva a escova de dente, a sua, não a do Nestor.
Mamãe morreu perguntando se era verdade. Eu disse que não era. Vê se faz valer a pena esse barracão.
Irene

Tem uma marca de copo bem em cima do "domingo".`,
      comentario: 'O barracão. Ela chamava de barracão.',
    },
    {
      id: 'c6.tapete', tipo: 'levanta', cobre: 'tapete', pos: [1.5, 3.4], rot: 0, larg: 0.9, prof: 0.6, cor: '#4c4a30',
      nome: 'bilhete debaixo do tapete', titulo: 'Bilhete de Nestor', estilo: 'manuscrito',
      texto: `Se você está lendo isto é porque levantou o tapete em vez de trabalhar. Baixa logo essa alavanca.
Já que está aí: eu ouvi a fita em 88, na mesma semana. Uma vez só, com a porta fechada. Depois arrumei o que fazer durante 24 anos.
Não contei para o Elias que ouvi antes. Falei que não sabia o que tinha nela. Ele fez uma cara de quem acredita. Bom ator, o desgraçado.
N.`,
      comentario: 'Em 88. Ele sabia em 88.',
    },
    {
      id: 'c6.lista', tipo: 'papel', apoio: 'chao', pos: [2.72, 2.35], rot: 75,
      nome: 'lista caída no chão', titulo: 'Lista a lápis', estilo: 'bilhete',
      texto: `cobertor
sopa de fubá, sem couve que eles não comem
bala de hortelã
meia seca
chegar correndo, cabelo despenteado
não chorar antes, senão a cara incha
pôr na cabeça: eu estava no memorial, com a bandeja`,
      comentario: 'Sem couve.',
    },
  ],
};
