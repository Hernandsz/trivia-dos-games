// Textos do capítulo 1. Tudo o que o jogador lê está aqui: para trocar uma frase, mexa só neste arquivo.
// texto pode ser uma lista (uma página por item). Maiúscula estranha no meio de palavra é de propósito.
export const documentos = [
  { id: 'c1.jornal', titulo: "Jornal da Serra, 25 de junho de 1988", estilo: 'jornal', texto: [`INCÊNDIO MATA QUATRO DA FAMÍLIA QUINTELA
O fogo destruiu na noite de quinta-feira a casa e o estúdio da Rádio Serra Clara. Morreram o dono, Otávio Quintela, 60 anos, a esposa, Marta, 57, e os filhos Rui, 33, e Helena, 31. Segundo a polícia, dormiam e não sentiram nada.
As crianças da casa foram salvas pela governanta, Celeste Amaral, que não quis sair na fotografia: "Estou de avental, moço."`, `LOCUTOR É PRESO
Está detido o locutor Elias Navarro, 36 anos, do programa "Noite Alta". Tinha as duas mãos em carne viva e não soube explicar por quê. Funcionários contam que ele andava de briga com o patrão. Segundo o delegado Augusto Farias, as próprias crianças o viram perto do estúdio.
"Criança não inventa", declarou o delegado, para quem o caso está encerrado.`, `COMUNICADO
A Companhia do Ribeirão Fundo lamenta a perda de Otávio Quintela, amigo de muitos anos e homem discreto como poucos.
Fica mantida para hoje à noite a festa de São João dos funcionários, com quentão por conta da Companhia.`] },
  { id: 'c1.bilhete1', titulo: "Bilhete 1", estilo: 'datilografado', texto: `Bilhete 1.
Para todas as crianças da casa, mesmo que só uma tenha vindo. Se vieram todas, deixem a briga para depois.
Este quarto deu um trabalho desgraçado, então façam o favor de olhar. Olhem tudo e voltEm no tempo com calma.
Vocês cresceram numa parede deste quarto, até o dia em que pararam. O baú parou junto.` },
  { id: 'c1.bilhete2', titulo: "Bilhete 2", estilo: 'datilografado', texto: `Bilhete 2.
Montei este quarto de cabeça e depois conferi pela fotografia. Eu jurava que a colcha era verde.
Deixei quatro coisas erradas de propósito. Se acharem uma quinta, foi o Nestor.
Enquanto o quarto estiver errado, o armário não abre. Discutam em voz alta, que eu gosto de casa com barulho.
Não há preSsa. O cavalinho está esperando desde 1988 e nunca reclamou.` },
  { id: 'c1.foto', titulo: "Retrato do quarto, verso", estilo: 'manuscrito', texto: `Maio de 1988. No relógio de madeira eram sete horas o dia inteiro, desde que o Rui perdeu a corda. E não havia quem tirasse ele de cima do cavalinho.` },
  { id: 'c1.colcha', titulo: "Colcha de retalhos", estilo: 'etiqueta', texto: `Seis retalhos bordados, cada um com um bicho e um desenho.
Coruja e folha. Galo e estrela. Baleia e sino.
Gato e lua. Cachorro e sol. Peixe e chave.
Num canto, em linha azul: "Para as crianças, com amor. Celeste, 1985."
Os retalhos têm a borda cortada em ziguezague. São de camisa velha, menos o do peixe, que é de vestido de menina.` },
  { id: 'c1.sapatos', titulo: "Os sapatos", estilo: 'etiqueta', texto: `São os sapatos com que vocês saíram de casa. Alguém tirou, alinhou os pares na beira do tapete e guardou os cadarços por dentro.
É mania da Madrinha. Sapato de criança dormia assim, no pé da cama, inverno e verão.` },
  { id: 'c1.casaco', titulo: "Casaquinho no cabide", estilo: 'etiqueta', texto: `Um casaco de criança, passado e abotoado até em cima. Na gola, uma etiqueta de pano com a borda em ziguezague: "Casa Quintela".
No bolso, um papel de bala de hortelã dobrado em quatro.` },
  { id: 'c1.fita', titulo: "Fita: Histórias do tio Elias", estilo: 'bilhete', texto: `ELIAS (fita): Boa noite, crianças da casa. Hoje é a história dos bichos que não queriam dormir. Sem cutucar a cama do lado.
O galo foi o primeiro a cair no sono. Roncou antes da novela.
A coruja foi a última. Já era dia claro e ela de olho arregalado, dizendo que estava só pensando.
O gato jurou que não tinha sono, mas só fechou os olhos depois que a baleia parou de cantar e dormiu.
Foi essa a fila, e ninguém reclamou do lugar. Amanhã tem mais. Quem levantar da cama dorme com o cavalinho.` },
  { id: 'c1.voz', titulo: "Alto-falante: primeira mensagem", estilo: 'bilhete', texto: `Boa noite, meus amigos. [tec]
Eu matei a família de vocês. [tec]
Ninguém vai abrir essa porta. [tec]
Vocês têm até o amanhecer.` },
];
export const objetivos = {
  inicio: 'Descubram onde vocês estão.',
  bau: 'Abram o baú.',
  quarto: 'Abram o armário.',
  porta: 'Abram a porta.',
};
export const dicas = {
  bau: ['O baú', ['Tem um bilhete no travesseiro. Ele fala da parede onde mediam vocês.', 'A régua ao lado da cama tem quatro datas. O bilhete quer a última, com o dia e o mês.', 'A última medida é de 12/06/88. Ponham 1206 no cadeado.']],
  quarto: ['O quarto do retrato', ['Comparem a foto do baú com o quarto. Fotografar da porta ajuda: foi de lá que tiraram.', 'O que muda de lugar: o cavalinho, o globo, o relógio de madeira e o abajur.', 'Cavalinho virado para a janela, globo na estante, relógio às sete e abajur entre as camas.']],
  porta: ['A porta dos sonhos', ['Na fita do armário, Elias conta uma história que tem ordem. A colcha tem os mesmos bichos.', 'Ponham os bichos na ordem em que dormiram e troquem cada um pelo desenho do retalho.', 'Galo, baleia, gato, coruja. Nos discos: estrela, sino, lua, folha. Depois, puxem a maçaneta.']],
};
export const t = {
  // legendas da mira
  bilhete: 'Examinar o bilhete', jornal: 'Examinar o jornal', regua: 'Examinar as marcas de altura', cadeado: 'Mexer no cadeado', bau: 'Ver o que tem no baú',
  cavalo: 'Virar o cavalinho', globo: 'Mudar o globo de lugar', relogio: 'Girar os ponteiros', relogioHora: 'Girar os ponteiros: marca {h} horas', abajur: 'Mudar o abajur de lugar',
  colcha: 'Examinar a colcha', sapatos: 'Examinar os sapatos', janela: 'Olhar pela janela', armario: 'Abrir o armário', armarioAberto: 'Olhar o armário', examinaBilhete2: 'Examinar o bilhete 2', examinaFoto: 'Examinar o retrato do quarto', fita: 'Examinar a fita', casaco: 'Examinar o casaquinho',
  porta: 'Mexer nos discos', falante: 'Olhar o alto-falante', olhar: 'Olhar',
  // avisos
  janelaPregada: 'Está pregada. Lá fora não dá para ver nem a rua.', armarioFechado: 'Não abre, e nem fechadura tem.', falanteGrade: 'Uma grade. O fio entra na parede e some.',
  cadeadoErro: 'O cadeado não cede.', cadeadoPausa: 'O cadeado emperrou. Esperem um pouco.', faltaUma: 'O armário estalou, mas não abriu.', portaErro: 'A maçaneta gira em falso.', recolhe: 'Vocês recolhem os papéis.',
  // painéis
  tituloBau: 'Clique nos discos para girar e na argola para abrir', tituloRegua: 'As marcas de altura', tituloPorta: 'Gire os discos e puxe a maçaneta', noBau: 'No baú', bauBilhete: 'Ler o bilhete 2', bauFoto: 'Ver o retrato do quarto', fotoFrente: 'Retrato do quarto', fotoVerso: 'No verso',
  entalhe: 'A ORDEM DA FILA', assinatura: 'Para as crianças, com amor. Celeste, 1985.',
  // só atmosfera
  pericia: 'Ver a foto da perícia', periciaTitulo: 'Envelope da perícia', periciaEtiqueta: 'Quarto do casal. 24/06/1988.', periciaFala: 'Puta merda. Eles estão na porta. O jornal disse que nem acordaram.',
  mancha: 'Olhar a mancha', manchaFala: 'Sangue seco. Todo mundo aqui está com o pé inteiro.',
  medoRespira: '[alguém respira no alto-falante]', medoJanela: '[tábua rangendo do lado de fora]',
  // quem fala
  vozFita: 'ELIAS (fita)',
  // objetos sem função no enigma também respondem
  extras: { cavalo: 'Um cavalinho de balanço. A tinta é nova, o desgaste é pintado.', globo: 'Um globo de escola.', relogio: 'Está parado. Nem tem corda.', abajur: 'A lâmpada é nova.', pronto: 'Está como no retrato.',  criado: 'Uma câmera e uma lanterna velhas. As de vocês funcionam: G fotografa, F ilumina.', fita: 'A fita está rodando.', mudo: 'Um criado-mudo bem no meio das camas.', mesa: 'O tampo foi lixado e envernizado. Por baixo, a madeira é nova.', urso: 'Um urso remendado. Alguém costurou com capricho.', estante: 'Livros infantis. Nenhum tem poeira.', brinquedos: 'Brinquedos de madeira, todos alinhados.', quadro: 'Uma casa na serra. A tinta das janelas é mais nova.', cama: ['Lençol esticado, sem uma ruga.', 'O colchão é novo. A cama range igual.'], camaB: ['A colcha é a de vocês. O resto da cama, não.', 'Embaixo, só o piso encerado.'] },
};
