// Textos do capítulo 2. Tudo o que o jogador lê está aqui: para trocar uma frase, mexa só neste arquivo.
// texto pode ser uma lista (uma página por item). Maiúscula estranha no meio de palavra é de propósito.
export const documentos = [
  { id: 'c2.voz', titulo: "Alto-falante: segunda mensagem", estilo: 'bilhete', texto: `Valendo! [tec]
A família inteira está olhando para vocês. [tec]
Não façam feio.` },
  { id: 'c2.depoimento', titulo: "Processo: depoimento das crianças", estilo: 'datilografado', texto: [`27 de junho de 1988. Ouvidas pelo delegado Augusto Farias, agora por escrito, as crianças da casa. Presente a governanta, Celeste Amaral.
O que vocês viram? "Uma pessoa de capa, passando."
Era o Elias? "Era a capa do tio Elias."
Perguntei da pessoa. "Era a capa do tio Elias."
A que horas? "O relógio do hall estava batendo onze."
De onde vocês olhavam? "Da porta do nosso quarto."
A sra. Celeste pediu para parar um pouco, que as crianças estavam sem lanche.`, `Conclusão do delegado: às vinte e três horas, as crianças reconheceram Elias Navarro junto à porta do estúdio. Responderam com firmeza e sem pressão. Foi servido bolo.`, `Folha juntada em 1989.
O réu não tem bens. O advogado dele é pago por Celeste Amaral, governanta, em prestações, do próprio ordenado.
O juiz quis saber por que ela pagava a defesa do homem que matou os patrões dela. Respondeu: "E ele vai pagar com o quê, doutor?" Em seguida perguntou se ainda pegava o ônibus das cinco.`] },
  { id: 'c2.bilhete3', titulo: "Bilhete 3", estilo: 'datilografado', texto: `Bilhete 3.
Vocês disseram ao delegado que o relógio do hall batia onze. E batia mesmo. Só que o Farias anotou a hora e não foi conferir com ninguém.
Eu deixei esse relógio parado. Ele só volta a andar na hora em que a capa passou.
O manequim está na porta do estúdio, como no processo. Vocês olhavam de longe, descalços, com o hall esCuro. Ele anda, se alguém empurrar. Cuidado com as rodinhas, que já me derrubaram duas vezes.` },
  { id: 'c2.retratos', titulo: "Ficha dos retratos", estilo: 'manuscrito', texto: `Para quem esqueceu os rostos. O pintor cobrava por cabeça, e Otávio pediu desconto porque uma saiu de perfil.
Para o Otávio, homem de cara lisa era devedor ou locutor novo. Dizia isso na mesa, olhando para o Rui.
Lívia, irmã dele, brigava com a cunhada por tudo. Marta achava pérola coisa de velório, e a outra punha o colar até para reclamar do almoço.
Marta e Helena, mãe e filha, disputavam o broche em forma de microfone. No dia da pintura só uma levou.
Tesoura, naquela casa, só a Helena não deixava chegar perto.
Elias` },
  { id: 'c2.relojoeiro', titulo: "Nota do relojoeiro", estilo: 'formulario', texto: `Relojoaria do Largo. 4 de abril de 1988.
Relógio de pêndulo do hall: limpeza e corda.
A pedido do sr. Otávio, mantido doze minutos adiantado, "para ninguém se atrasar para o meu programa".
Cliente avisado: as badaladas também saem adiantadas. Cliente respondeu que a ideia é essa.
Cliente ficou de pagar na semana que vem.` },
  { id: 'c2.capa', titulo: "Placa da chapeleira", estilo: 'etiqueta', texto: `A capa de chuva do locutor ficava aqui. Chovia, qualquer filho da puta pegava. Voltava molhada e com papel de bala no bolso.
Reclamei por escrito. O Otávio corrigiu a vírgula e devolveu. E.` },
  { id: 'c2.desenho', titulo: "Desenho de criança em papel vegetal", estilo: 'manuscrito', texto: `Lápis de cera. Uma moldura grande. Dentro dela, uma pessoa pequena de capa e, à direita, uma planta alta.
A pessoa não tem rosto. O sapato tem fivela, pintada de amarelo com muito capricho.
Embaixo, letra de criança: "A CAPA NO ESPELHO".` },
  { id: 'c2.conclusao', titulo: "Papel atrás do vidro", estilo: 'manuscrito', texto: `Viram? Da porta de vocês, o estúdio não aparece. Nem de frente, nem pelo espelho. Medi isso com barbante, o Nestor segurando a outra ponta e me xingando.
Quem passou por ali vinha da porta de serviço.
Era só o Farias se abaixar na altura de uma criança. Um minuto. O joelho dele era ruim, me disseram depois, como se eu fosse achar graça.
Elias` },
];
export const objetivos = {
  retratos: 'Descubram quem é quem nos retratos.',
  relogio: 'Façam o relógio andar.',
  vulto: 'Descubram onde o vulto estava.',
};
export const dicas = {
  retratos: ['Os retratos', ['Elias explicou quem é quem numa ficha, em cima do aparador. Com fofoca.', 'Rui não tem barba, e as pérolas são de Lívia. Helena nunca cortou o cabelo, então o broche ficou com a outra.', 'Da esquerda para a direita: Helena, Otávio, Lívia, Rui, Marta.']],
  relogio: ['O relógio apressado', ['Otávio fez um pedido esquisito ao relojoeiro. A nota está na gaveta do aparador.', 'Se ele anda doze minutos adiantado, a hora verdadeira é mais cedo do que a que ele batia.', 'Batia onze, então eram 10h48. Ponham 10h48 e soltem o pêndulo.']],
  vulto: ['O que dava para ver', ['Uma marca no chão, junto da porta do quarto, mostra de onde vocês olhavam. Vejam dali o que aparece no espelho.', 'No desenho, a planta alta está logo à direita do vulto. Procurem a planta no hall.', 'Levem o manequim para a marca C, na porta de serviço. Ponham o desenho no cavalete e confiram.']],
};
export const itens = {
  chave_relogio: { nome: 'Chave pequena de latão', descricao: 'Estava na gaveta do aparador. Pequena demais para uma porta.', icone: 'chave' },
  desenho: { nome: 'Desenho em papel vegetal', descricao: 'Lápis de cera sobre papel quase transparente. Estava dentro do relógio.', icone: 'papel' },
};
export const t = {
  poePlaca: 'Pôr uma plaquinha', trocaPlaca: 'Trocar a plaquinha', ficha: 'Examinar a ficha dos retratos', gaveta: 'Abrir a gaveta', nota: 'Examinar a nota do relojoeiro', chave: 'Examinar a chave', gavetaVazia: 'Olhar a gaveta',
  processo: 'Examinar o processo', bilhete3: 'Examinar o bilhete 3', relogio: 'Olhar o relógio', ponteiros: 'Acertar os ponteiros', dentro: 'Examinar o que tem no relógio', manequim: 'Levar o manequim', manequimAntes: 'Olhar o manequim',
  marca: 'Olhar a marca no chão', cavalete: 'Olhar o vidro', encaixar: 'Encaixar o desenho', conferir: 'Conferir', papelVidro: 'Examinar o papel atrás do vidro', placa: 'Examinar a placa', porta: 'Tentar abrir', espelho: 'Olhar o espelho', olhar: 'Olhar',
  vidroTrancado: 'O vidro está trancado.', gavetaAbriu: 'Uma gaveta se abriu sozinha embaixo dos retratos.', marcaK: 'Descalços, no frio.', vidroVazio: 'Um vidro sem nada, na altura dos olhos.', estudio: 'Trancada. A placa NO AR está apagada.', servico: 'A maçaneta não gira. Parece de enfeite.', sala: 'Trancada pelo outro lado.',
  borrado: 'Daqui o espelho só devolve a própria cara, borrada.', nomeTrocado: 'Tem alguém com o nome trocado.', penduloPara: 'O pêndulo para.', adiantado: 'O pêndulo para. Adiantado ou atrasado?', espelhoVazio: 'O espelho está vazio.', espelhoB: 'Tem alguém no espelho, mas não é o desenho.',
  relogioDepois: 'O pêndulo vai e vem. Não há mais nada aqui.', gavetaNada: 'Só o forro da gaveta.', espelhoPerto: 'O vidro é antigo e tem marca de dedo na moldura.', bate: '[o relógio do hall bate uma vez]', recolhe: 'Vocês recolhem os papéis.',
  // só atmosfera
  folha: 'Ler a folha manchada', folhaTitulo: 'Folha manchada', folhaTexto: `Interrogatório de Elias Navarro. 24 de junho de 1988, madrugada.
O preso nega. O preso caiu da cadeira.
O preso nega. Trocada a cadeira. O preso caiu da cadeira.
DELEGADO: Confessa, desgraçado, que eu quero dormir.
O preso cuspiu sangue no documento. O preso nega.

A lápis: "A cadeira era ótima. Elias"`,
  dentes: 'Olhar dentro do vidro', dentesFala: 'Dois dentes, com raiz. Ele guardou isso, caralho.', dentesEtiqueta: 'Etiqueta: "Meus. O delegado disse que eu podia levar."',
  capuz: 'Levantar o capuz', capuzFala: 'Costuraram uma cara. Esqueceram a boca.',
  medoPescoco: '[engrenagem pequena, dentro do pano]', medoPorta: '[rangido longo; trinco]',
  qualNome: 'Quem é esta pessoa?', aondeLevar: 'Levar o manequim para onde?', marcas: { A: 'Marca A, porta do estúdio', B: 'Marca B, junto da mesa', C: 'Marca C, porta de serviço', D: 'Marca D, porta da sala' },
  tituloRelogio: 'Arraste os ponteiros ou use as teclas de latão', soltar: 'SOLTAR O PÊNDULO', chao: ['VOCÊS', 'ESTAVAM', 'AQUI'], noAr: 'NO AR',
  extras: { quarto: 'O quarto ficou para trás.', perto: 'Olhar de perto', estante: 'Anuários de rádio, de 1961 a 1988. Param ali.', poltrona: 'O couro está fundo no meio. Alguém passava horas aqui.', aparador: 'A gaveta do meio está travada, e não tem fechadura.', quadro: 'Um navio no meio da neblina.', planta: 'Uma samambaia de verdade. Alguém rega.', manequim: 'Um manequim de rodinhas, com uma capa de chuva. As rodas estão travadas.' },
};
export const falaVoz = 'VOZ NO ALTO-FALANTE';
