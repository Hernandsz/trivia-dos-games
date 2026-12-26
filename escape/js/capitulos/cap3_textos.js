// Todos os textos do capítulo 3. Só texto: a lógica fica em cap3.js.
/* <documentos> texto final do roteiro: maiúscula fora do lugar é de propósito */
export const documentos = [
  { id: "c3.voz", titulo: "Alto-falante: terceira mensagem", estilo: "bilhete", texto: "Sentem, sentem. [tec]\nHoje tem sopa. [tec]\nQuem derrubar, limpa." },
  { id: "c3.bilhetefalso", titulo: "Bilhete 4", estilo: "datilografado", texto: "Bilhete 4.\nChega de brincadeira. Nesta casa existe uma fita, e eu quero essa fita na minha mão antes de clarear.\nAchem e a porta se abre. Não achem e ninguém sai.\nSe ficarem na dúvida, só confiem em quem criou vocês.\nE tirem o cotovelo da mesa." },
  { id: "c3.bloco", titulo: "Marcas no bloco de recados", estilo: "manuscrito", texto: "A folha de cima foi arrancada, mas a letra ficou marcada na de baixo:\n\"Celeste, 4417. Ligar antes de domingo.\"\nO \"antes\" foi escrito duas vezes, uma por cima da outra." },
  { id: "c3.marta", titulo: "Recado de Marta", estilo: "manuscrito", texto: "Quarta, 22 de junho.\nCeleste, somos seis no jantar. Otávio na cabeceira do lado do piano, como sempre, e o remédio dele perto do copo, senão ele diz que ninguém lembrou.\nNão ponha o Elias ao lado dele, nem de quina: os dois não se falam desde segunda.\nO Rui quer ficar de costas para a janela, diz que a luz do quintal incomoda. É ressaca, finja que não viu.\nSepare um prato para você antes de servir. Eu sei que você não separa.\nMarta" },
  { id: "c3.elias", titulo: "Cartão no aparador", estilo: "manuscrito", texto: "Meu último jantar nesta casa. Passei a noite de frente para a porra do bigode do Nestor. Tinha sopa nele e ninguém avisou.\nA Marta não abria a gaveta da mesa com gente no lugar errado. Fiz igual.\nO recado dela e o diário de Helena vieram da lata que o Nestor salvou das cinzas. Falei demais nesse jantar. Falei para ganhar uma discussão.\nElias" },
  { id: "c3.helena", titulo: "Diário de Helena", estilo: "manuscrito", texto: "22 de junho. Jantar de merda. Fiquei entre papai e Elias, no meio do fogo cruzado.\nO Rui anunciou que vai tirar o Elias da madrugada e pôr programa de fora, que sai mais barato. Elias limpou a boca e perguntou, na frente de todo mundo, o que papai fez com o aviso de 79.\nPapai derrubou o copo. Celeste, que servia a sopa, também derrubou a concha. Mamãe olhou para ela.\nE papai: \"Celeste, um pano aqui, faz favor.\"\nEla foi buscar o pano. Puta que pariu." },
  { id: "c3.inauguracao", titulo: "Foto da inauguração", estilo: "etiqueta", texto: "7 de setembro de 1958. Otávio Quintela liga a chave. Na faixa: \"Rádio Serra Clara, 1180 no seu rádio\".\nA faixa está torta. Lívia, ao fundo, olha para a faixa." },
  { id: "c3.piano", titulo: "Cartão no piano", estilo: "manuscrito", texto: "A vinheta dá para tocar com um dedo só.\nA música é minha e veio antes. O vovô teve que achar um verso para cada nota, escreveu num guardanapo e conta até hoje que foi o contrário. O último verso sobrou sem nota, foi teimosia dele.\nVovó Marta" },
  { id: "c3.bordado1", titulo: "Bordado da parede norte", estilo: "etiqueta", texto: "Rede armada na varanda,\nMinha voz desperta a terra," },
  { id: "c3.bordado2", titulo: "Bordado ao lado do piano", estilo: "etiqueta", texto: "Sino toca, a rádio manda\nSol que nasce atrás da serra," },
  { id: "c3.bordado3", titulo: "Bordado ao lado da janela", estilo: "etiqueta", texto: "Dorme quem quiser sonhar.\nFaz silêncio, vai chover:" },
  { id: "c3.bordado4", titulo: "Bordado ao lado da porta", estilo: "etiqueta", texto: "Lá do alto vem cantar;" },
  { id: "c3.radio", titulo: "Rádio: vinheta da Serra Clara", estilo: "bilhete", texto: "CORO (rádio):\n[chiado] que nasce atrás da serra,\n[chiado] do alto vem cantar;\n[chiado] voz desperta a terra,\n[chiado] quem quiser sonhar.\n[chiado] armada na varanda,\n[chiado] silêncio, vai chover:\n[chiado] toca, a rádio manda\ntodo mundo amanhecer." },
  { id: "c3.ligacao", titulo: "Ligação: Madrinha", estilo: "bilhete", texto: "CELESTE: Alô? Quem é? Fala alto, que a linha tá ruim.\nVOCÊS: Madrinha, somos nós.\nCELESTE: Ai, graças a Deus. Eu tô no memorial desde as sete, com uma bandeja de salgadinho na mão, e nada dessa van!\nCELESTE: É ele, não é? E eu paguei advogado pra esse homem, gente. Do meu bolso. Façam o que ele pede e não respondam.\nCELESTE: E larguem mão da janela. Atrás dela só tem tijolo, vocês vão se cortar à toa.\n---\n[na ligação, um relógio bate uma vez]\n[no hall, o relógio bate uma vez]\nCELESTE: A dona Marta tinha lugar certo pra cada um na mesa, lembram? E vocês, comeram? Comeram nada.\nCELESTE: Eu chamo a polícia daqui. Achem essa fita e me liguem. E não contem que falaram comigo, viu? Fica entre nós, que nem quando vocês eram pequenos." },
];
/* </documentos> */

export const FALANTE = 'VOZ NO ALTO-FALANTE';
// Alto-falante: um item por fala; [tec] separa os trechos colados.
export const voz = ['Sentem, sentem. [tec]', 'Hoje tem sopa. [tec]', 'Quem derrubar, limpa.'];

// Ligação, na ordem. A primeira opção da pergunta é a que fica no caderno.
export const ligacao = {
  quem: 'CELESTE', abre: 'Alô? Quem é? Fala alto, que a linha tá ruim.',
  opcoes: ['Madrinha, somos nós.', 'Celeste? É a senhora?', 'Socorro, trancaram a gente.'],
  meio: ['Ai, graças a Deus. Eu tô no memorial desde as sete, com uma bandeja de salgadinho na mão, e nada dessa van!', 'É ele, não é? E eu paguei advogado pra esse homem, gente. Do meu bolso. Façam o que ele pede e não respondam.', 'E larguem mão da janela. Atrás dela só tem tijolo, vocês vão se cortar à toa.'],
  sinos: ['[na ligação, um relógio bate uma vez]', '[no hall, o relógio bate uma vez]'],
  fim: ['A dona Marta tinha lugar certo pra cada um na mesa, lembram? E vocês, comeram? Comeram nada.', 'Eu chamo a polícia daqui. Achem essa fita e me liguem. E não contem que falaram comigo, viu? Fica entre nós, que nem quando vocês eram pequenos.'],
  depois: 'Acharam a fita? Então larga esse telefone, que ele escuta.',
};
export const vinheta = ['[chiado] que nasce atrás da serra,', '[chiado] do alto vem cantar;', '[chiado] voz desperta a terra,', '[chiado] quem quiser sonhar.', '[chiado] armada na varanda,', '[chiado] silêncio, vai chover:', '[chiado] toca, a rádio manda', 'todo mundo amanhecer.'];

export const T = {
  objetivos: { inicio: 'Arrumem um jeito de pedir ajuda.', jantar: 'Lembrem quem sentava em cada lugar.', piano: 'Achem a vinheta da rádio.', cortina: 'Abram a cortina.' },
  apaga: 'Apagar o lustre', acende: 'Acender o lustre',
  bloco: 'Uma folha em branco.', blocoNao: 'Uma folha em branco. Passando o dedo, dá para sentir letras. No claro, não se vê nada.', blocoEscuro: 'Escuro demais agora. Nem a folha dá para ver.', blocoLe: 'Examinar as marcas', marcas: 'Celeste,|4417|Ligar antes|de domingo.',
  disca: 'Discar', atende: 'Atender', telFoco: 'Clique nos números do disco', cai: '[chiado] A linha chama, chama e cai.', ocupado: '[ocupado]', discado: 'Discado: ',
  recado: 'Examinar o recado', argolas: 'Examinar as argolas', pegou: 'Seis argolas de guardanapo, cada uma com um nome.', poe: 'Pôr uma argola', troca: 'Trocar a argola', qual: 'Qual argola vai neste lugar?', qualTroca: 'Aqui está a argola de {n}. Qual vai no lugar?', tira: 'Tirar a argola daqui', noLugar: ' (já está na mesa)',
  gavetaNao: 'Trancada, e cadê a fechadura?', gaveta: 'Abrir a gaveta', erroLugar: 'A gaveta não se mexe. Alguém está no lugar errado.', gavetaSim: 'Um estalo embaixo da mesa. A gaveta se soltou.', botao: 'Examinar o botão de sintonia',
  radioNao: 'Falta o botão de sintonia.', radio: 'Sintonizar', radioFoco: 'Gire o botão ou clique no mostrador', chiado: '[chiado]', poeBotao: 'Pôr o botão no rádio',
  tocar: 'Tocar', pianoFoco: 'Clique nas teclas', quase: 'A vovó teria fechado a tampa.', pianoSim: 'O tampo do piano se abre.', manivela: 'Examinar a manivela',
  bordado: 'Examinar o bordado', cartao: 'Examinar o cartão', bilhete: 'Examinar o bilhete', diario: 'Examinar o diário', foto: 'Examinar a foto',
  cortinaNao: 'Cadê a corda? Só tem um encaixe quadrado.', cortinaTel: 'O telefone está tocando.', cortina: 'Abrir a cortina',
  // só atmosfera
  caixinhas: 'Ver as caixinhas', caixinhasTexto: ['"Os óculos do Rui. Tem pele na haste. Uma gota de metal, que era o broche da Marta. A trança da Helena, inteira, queimada só na ponta. A aliança do Otávio não saiu do dedo. Veio com o osso."', 'Etiqueta: "Enterraram de caixão fechado. Isto eu achei depois, com peneira. Não soube a quem entregar. Nestor"'],
  porta: 'Olhar a porta', olhaHall: 'Olhar o hall', hall: 'Do outro lado está tudo apagado.', falante: 'Quieto. Por enquanto.',
  teto: 'Olhar para o teto', tetoTexto: '"É tinta. Alguém ficou de pé numa escada pintando fumaça."',
  arrasta: '[madeira arrastando]',
};
export const itens = {
  botao_sintonia: { nome: 'Botão de sintonia', descricao: 'Um botão de baquelite com encaixe de latão. Saiu de um rádio.', icone: 'peca' },
  manivela: { nome: 'Manivela', descricao: 'Ferro com cabo de madeira. A ponta é quadrada.', icone: 'ferramenta' },
};
export const dicas = {
  bloco: ['O bloco de recados', ['O bloco ao lado do telefone parece em branco, mas alguém escreveu com força na folha de cima.', 'Apaguem o lustre no interruptor da porta e usem a lanterna no bloco.', 'As marcas dizem "Celeste, 4417". Disquem 4417.']],
  jantar: ['O último jantar', ['Três pessoas escreveram sobre esse jantar, e nenhuma gostou: Marta, na cristaleira; Elias, no aparador do rádio; Helena, no sofá.', 'Comecem por Otávio, do lado do piano. Elias e Nestor ficam frente a frente, longe dele.', 'Marta na cabeceira da porta. Do lado norte, Elias e Helena. Otávio junto do piano. Do lado da janela, Rui perto de Otávio e Nestor perto de Marta.']],
  vinheta: ['A vinheta', ['A faixa torta, na foto da inauguração, diz onde fica a Serra Clara no rádio. Depois, leiam o cartão que Marta deixou no piano.', 'O rádio dá a ordem dos versos, e os bordados dão a palavra que o chiado engole. Cada primeira palavra começa com uma nota.', 'Rádio em 1180. No piano: SOL, LÁ, MI, DÓ, RÉ, FÁ, SI.']],
};
