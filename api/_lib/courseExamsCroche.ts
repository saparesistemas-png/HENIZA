/**
 * Avaliações do curso de crochê da Art — gabarito só no servidor.
 * 5 questões por seção, nota mínima 60; prova final de 10 questões,
 * nota mínima 60, libera o certificado de conclusão (curso livre).
 */
import type { ExamQuestion } from './courseExams.js';

const q = (
  id: string, lessonId: string, stem: string, correct: string,
  wrong: [string, string, string], explanation: string
): ExamQuestion => {
  const opts = [correct, ...wrong];
  const rot = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  const options = [...opts.slice(rot), ...opts.slice(0, rot)];
  return { id, lessonId: `curso:${lessonId}`, stem, options,
    correctIndex: (4 - rot) % 4, explanation };
};

const CROCHET_SECTION_BASE: ExamQuestion[][] = [
  [
    q('c01', 'croche-1', 'Antes de comprar o fio, o rótulo deve ser lido para conferir o quê?', 'Composição, peso, metragem, agulha indicada e lavagem', ['Só a cor', 'Só o preço', 'Só o nome da marca'], 'Rótulo lido evita fio errado para o projeto.'),
    q('c02', 'croche-1', 'Agulha maior que a indicada tende a deixar a malha como?', 'Mais aberta e macia', ['Mais firme e fechada', 'Do mesmo jeito sempre', 'Sem ponto nenhum'], 'Número maior, ponto maior e malha mais aberta.'),
    q('c03', 'croche-1', 'Para aprender ponto novo gastando pouco, o fio ideal é?', 'Barato e de cor clara, que mostra o ponto', ['Caro e preto', 'O mais fino da loja', 'Qualquer um, cor não importa'], 'Cor clara ensina mais rápido e fio barato tira o medo de errar.'),
    q('c04', 'croche-2', 'A amostra de tensão serve para quê?', 'Conferir se sua mão faz o tamanho previsto na receita', ['Enfeitar o caderno', 'Gastar o resto do novelo', 'Substituir a receita'], 'Amostra é a régua da sua mão antes da peça.'),
    q('c05', 'croche-2', 'Pontos demais nos 10 cm da amostra significam peça menor. A correção é?', 'Subir um número de agulha', ['Apertar mais a mão', 'Tecer mais rápido', 'Trocar a cor do fio'], 'Ajusta-se a agulha, não a força da mão.'),
  ],
  [
    q('c06', 'croche-3', 'Correntinha apertada demais causa o quê?', 'Dificuldade de entrar com a agulha e base entortada', ['Peça maior', 'Ponto mais bonito', 'Nada, é o certo'], 'Fundação apertada compromete a primeira carreira.'),
    q('c07', 'croche-3', 'O ponto baixíssimo serve principalmente para?', 'Fechar carreira e deslocar sem ganhar altura', ['Fazer a peça crescer rápido', 'Encher amigurumi', 'Trocar de cor'], 'Baixíssimo quase não tem altura: fecha e anda.'),
    q('c08', 'croche-3', 'O ponto baixo é o ponto de quais peças?', 'Amigurumi, cesto e tudo que pede malha firme e fechada', ['Xale bem aberto', 'Toalha de renda fina', 'Só borda decorativa'], 'Ponto baixo firma e segura enchimento.'),
    q('c09', 'croche-4', 'O ponto alto se fecha como?', 'Em duas etapas: fecha duas laçadas, depois as duas restantes', ['De uma vez só, três laçadas', 'Sem laçada inicial', 'Direto pela correntinha'], 'Fechamento em duas etapas dá a altura do ponto alto.'),
    q('c10', 'croche-4', 'Ao virar a carreira, é preciso conferir o quê sobre a correntinha de subida?', 'Se a receita conta a subida como ponto ou não', ['A cor da subida', 'O preço da agulha', 'Nada, subida não importa'], 'É na subida que a contagem ganha ou perde um ponto.'),
  ],
  [
    q('c11', 'croche-5', 'Antes de começar uma receita escrita, a primeira conferência é?', 'A legenda de abreviaturas da própria receita', ['O preço do fio', 'A foto da capa', 'O nome da autora'], 'Cada autora abrevia do seu jeito; a legenda é a lei.'),
    q('c12', 'croche-5', 'Ler a receita inteira antes da primeira correntinha revela o quê?', 'Tamanho, metragem, material e técnica nova do meio', ['O resultado da prova', 'A cor ideal', 'Nada de útil'], 'Leitura prévia evita surpresa no meio da peça.'),
    q('c13', 'croche-6', 'Gráfico de peça plana se lê como?', 'De baixo para cima, alternando o sentido a cada carreira', ['De cima para baixo', 'Do meio para fora', 'Em qualquer sentido'], 'Cada linha do gráfico é uma carreira, de baixo para cima.'),
    q('c14', 'croche-6', 'Conferir o total de pontos ao fim de cada carreira serve para?', 'Pegar o erro na hora, desmanchando só uma carreira', ['Gastar tempo', 'Deixar a peça maior', 'Trocar a agulha'], 'Contagem é o controle de qualidade do crochê.'),
    q('c15', 'croche-6', 'O marcador de ponto pode ser substituído sem custo por?', 'Clipe, alfinete de segurança ou fio de outra cor', ['Nada, só marcador comprado serve', 'Um nó no fio', 'A memória, sempre'], 'O que importa é marcar, não o acessório.'),
  ],
  [
    q('c16', 'croche-7', 'Aumento em crochê é?', 'Dois pontos tecidos no mesmo ponto de base', ['Pular um ponto', 'Trocar de agulha', 'Fazer correntinha maior'], 'Aumento faz a carreira ganhar um ponto e abrir.'),
    q('c17', 'croche-7', 'Aumentos alinhados sempre no mesmo lugar criam o quê?', 'Canto ou bico na curva', ['Curva lisa', 'Peça menor', 'Malha mais firme'], 'Aumento desencontrado faz curva; alinhado faz canto.'),
    q('c18', 'croche-8', 'A diminuição invisível no ponto baixo pega o quê?', 'Só a alça da frente de dois pontos seguidos', ['As duas alças dos dois pontos', 'Um ponto só', 'A correntinha de subida'], 'Alça da frente fecha sem buraco nem degrau.'),
    q('c19', 'croche-8', 'Uma forma como manga ou corpo de bicho segue qual lógica?', 'Aumentar para abrir, manter para dar altura, diminuir para fechar', ['Só aumentar até o fim', 'Só diminuir', 'Tecer reto e costurar torto'], 'Forma é sequência de aumento, trecho reto e diminuição.'),
    q('c20', 'croche-8', 'Para manter a simetria da peça, o cuidado é?', 'Marcar o centro e contar os dois lados a cada carreira', ['Confiar no olho no fim', 'Tecer um lado de cada vez', 'Aumentar só onde parecer'], 'Simetria se confere carreira a carreira.'),
  ],
  [
    q('c21', 'croche-9', 'No quadrado da vovó, o que mantém o quadrado quadrado?', 'Canto certo: grupo, correntinhas e grupo no mesmo espaço', ['Fio caro', 'Agulha grande', 'Muita cor'], 'Canto errado vira losango ou babado.'),
    q('c22', 'croche-9', 'Antes de unir quadrados numa manta, o passo certo é?', 'Bloquear e medir cada um, unindo só os do mesmo tamanho', ['Unir de qualquer jeito', 'Cortar os maiores', 'Costurar sem conferir'], 'Quadrado de tamanhos diferentes entorta o conjunto.'),
    q('c23', 'croche-10', 'A largura de uma toalha de mesa se planeja somando o quê?', 'Largura da mesa mais a queda desejada dos dois lados', ['Só a largura da mesa', 'O tamanho do novelo', 'A altura da cadeira'], 'Queda dos dois lados entra na conta da largura.'),
    q('c24', 'croche-10', 'Borda que ondula em volta da peça indica?', 'Pontos demais no contorno', ['Pontos de menos', 'Fio errado sempre', 'Agulha quebrada'], 'Onda é excesso; repuxo é falta de ponto.'),
    q('c25', 'croche-10', 'Antes de contornar a peça inteira com a borda, o cuidado é?', 'Testar a borda num trecho curto', ['Comprar mais fio', 'Trocar a cor', 'Desmanchar a peça'], 'Teste curto economiza desmanche e fio.'),
  ],
  [
    q('c26', 'croche-11', 'O anel mágico serve para?', 'Começar peça circular sem buraco no centro', ['Enfeitar a borda', 'Trocar de cor', 'Medir a tensão'], 'Centro fechado é acabamento profissional.'),
    q('c27', 'croche-11', 'Disco circular que vira tigela indica?', 'Aumentos de menos para a altura do ponto', ['Aumentos demais', 'Fio muito claro', 'Marcador esquecido'], 'Falta de aumento fecha; excesso faz babado.'),
    q('c28', 'croche-11', 'O teste simples do círculo plano é?', 'Deitar o disco na mesa: ele fica plano', ['Pesar o disco', 'Contar as cores', 'Puxar as bordas'], 'A mesa denuncia tigela e babado na hora.'),
    q('c29', 'croche-12', 'Tubo em crochê é?', 'Círculo que parou de aumentar e sobe reto', ['Carreira de correntinha', 'Borda com bico', 'Costura de partes'], 'Mesma contagem, parede subindo reta.'),
    q('c30', 'croche-12', 'Cesto firme pede qual combinação?', 'Fio encorpado ou duplo, agulha menor e ponto baixo fechado', ['Fio fino e agulha grande', 'Ponto alto bem aberto', 'Sem base plana'], 'Firmeza nasce de fio, agulha e ponto.'),
  ],
  [
    q('c31', 'croche-13', 'A esfera do amigurumi se constrói como?', 'Aumentos distribuídos, carreiras retas e diminuições simétricas', ['Só carreiras retas', 'Dois discos costurados', 'Correntinha em volta'], 'Esfera é a forma-mãe do amigurumi.'),
    q('c32', 'croche-13', 'Fibra aparecendo entre os pontos indica?', 'Enchimento demais ou ponto aberto para a peça', ['Enchimento de menos', 'Cor errada', 'Falta de borda'], 'Ponto firme com agulha menor segura o enchimento.'),
    q('c33', 'croche-13', 'O enchimento deve ser colocado como?', 'Aos poucos, em pequenas porções, distribuindo para as bordas', ['De uma vez, bem apertado', 'Só no centro', 'Depois de fechar a peça'], 'Encher aos poucos mantém forma sem abrir a malha.'),
    q('c34', 'croche-14', 'Para bebê e criança pequena, os olhos do amigurumi devem ser?', 'Bordados com fio, sem peça de plástico que possa soltar', ['Olhos de plástico grandes', 'Botões costurados', 'Miçangas coladas'], 'Segurança infantil: nada de peça pequena solta.'),
    q('c35', 'croche-14', 'Antes de entregar peça infantil, a conferência obrigatória é?', 'Puxar partes, apertar e procurar ponta ou peça solta', ['Só fotografar', 'Só pesar', 'Nenhuma, se ficou bonita'], 'Quem vende peça infantil responde pela segurança dela.'),
  ],
  [
    q('c36', 'croche-15', 'Ponta de fio bem arrematada é escondida como?', 'Por dentro dos pontos, mudando de direção pelo menos três vezes', ['Com um nó aparente no direito', 'Cortada rente ao ponto', 'Colada por fora'], 'Mudança de direção trava a ponta na malha.'),
    q('c37', 'croche-15', 'O bloqueio serve para?', 'Assentar a peça na medida final antes de unir e entregar', ['Lavar a peça', 'Trocar a cor', 'Aumentar o preço'], 'A medida que vale é a depois do bloqueio.'),
    q('c38', 'croche-15', 'Fio acrílico no bloqueio pede cuidado com o quê?', 'Calor alto, que pode deformar a fibra', ['Água fria', 'Alfinete', 'Fita métrica'], 'O rótulo manda: acrílico e calor alto não combinam.'),
    q('c39', 'croche-16', 'O forro de uma bolsa de crochê serve para?', 'Impedir que objetos escapem pelos pontos e dar estrutura', ['Esconder defeito sem conserto', 'Aumentar o peso', 'Trocar a cor da peça'], 'Forro transforma crochê em produto completo.'),
    q('c40', 'croche-16', 'Zíper bem costurado se prova como?', 'Abrindo e fechando várias vezes sem prender no fio', ['Olhando de longe', 'Pelo preço do zíper', 'Costurando com a peça fechada'], 'Teste de uso antes da entrega é controle de qualidade.'),
  ],
  [
    q('c41', 'croche-17', 'A troca de cor limpa se faz em que momento?', 'No fechamento do ponto anterior, já com a cor nova', ['No meio do ponto seguinte', 'Depois de virar a carreira', 'Cortando e amarrando por fora'], 'Assim o ponto nasce da cor nova, sem degrau.'),
    q('c42', 'croche-17', 'Conduzir o fio da outra cor por dentro dos pontos é problema quando?', 'O trecho é longo: engrossa a malha e pode aparecer', ['Nunca é problema', 'A cor é clara', 'A peça é pequena'], 'Distância da troca decide conduzir ou cortar.'),
    q('c43', 'croche-18', 'Comprar fio do mesmo lote para a peça inteira evita o quê?', 'Faixa de tom diferente no meio da peça', ['Falta de cor', 'Ponto apertado', 'Borda ondulada'], 'Lote muda a tonalidade mesmo na mesma cor.'),
    q('c44', 'croche-18', 'A metragem necessária se calcula a partir de quê?', 'Da amostra medida, projetada para a peça com margem', ['Do palpite', 'Do preço do novelo', 'Do tamanho da agulha'], 'Amostra projeta consumo com margem de segurança.'),
    q('c45', 'croche-18', 'Escalar o tamanho de uma peça pode ser feito por quais caminhos?', 'Mudar a conta de pontos, o número da agulha ou a espessura do fio', ['Só tecer mais carreiras no olho', 'Só trocar a cor', 'Só esticar no bloqueio'], 'Cada caminho muda caimento e consumo; conta nova sempre.'),
  ],
  [
    q('c46', 'croche-19', 'Preço de peça artesanal com saúde soma o quê?', 'Material, tempo com valor de hora, margem e custo de venda', ['Só o preço do fio', 'Só o que a vizinha cobra', 'Material e um agrado'], 'Cobrar só o fio é trabalhar de graça.'),
    q('c47', 'croche-19', 'Encomenda profissional se combina como?', 'Por escrito: modelo, cor, tamanho, prazo, preço e entrada', ['Só de boca, na confiança', 'Depois de pronta', 'Sem prazo definido'], 'Combinado guardado protege artesã e cliente.'),
    q('c48', 'croche-19', 'Peça para vender deve nascer de receita como?', 'Própria ou com permissão de uso comercial da autora', ['Qualquer receita da internet', 'Receita paga copiada', 'Foto de peça alheia'], 'Direito de receita se respeita; a sua é patrimônio.'),
    q('c49', 'croche-20', 'Foto que vende sem enganar tem o quê?', 'Luz natural, fundo neutro e cor fiel à peça', ['Filtro que muda o tom do fio', 'Fundo bagunçado', 'Luz amarela forte'], 'Foto que engana gera devolução; foto fiel gera encomenda.'),
    q('c50', 'croche-20', 'Para o cliente decidir o tamanho pela foto, mostre o quê?', 'Peça inteira, detalhe e referência de tamanho conhecida', ['Só o detalhe bem de perto', 'Só a etiqueta', 'A peça dobrada'], 'Referência de tamanho evita surpresa na entrega.'),
  ],
];

const CROCHET_FINAL_BASE: ExamQuestion[] = [
  q('cf01', 'croche-2', 'Antes de tecer qualquer peça de medida, o passo que evita tamanho errado é?', 'Fazer e medir a amostra de tensão', ['Comprar fio caro', 'Tecer mais rápido', 'Pular a receita'], 'Amostra é a régua da sua mão.'),
  q('cf02', 'croche-6', 'Peça que entorta sem perceber geralmente falhou em quê?', 'Contagem conferida a cada carreira', ['Cor do fio', 'Preço da agulha', 'Foto final'], 'Contagem é controle de qualidade.'),
  q('cf03', 'croche-8', 'Forma limpa de amigurumi pede diminuição como?', 'Invisível, pegando só a alça da frente', ['Comum, com buraco', 'Pulando pontos', 'Sem diminuir'], 'Diminuição invisível fecha sem buraco.'),
  q('cf04', 'croche-11', 'Círculo plano certo se reconhece porque?', 'Deita plano na mesa, sem tigela nem babado', ['É bem pesado', 'Tem muitas cores', 'Fecha sozinho'], 'A mesa é o teste do disco.'),
  q('cf05', 'croche-14', 'Amigurumi para bebê deve ter olhos como?', 'Bordados, sem peça pequena que possa soltar', ['De plástico bem grandes', 'Botões', 'Miçangas'], 'Segurança infantil vem antes do enfeite.'),
  q('cf06', 'croche-15', 'Acabamento de venda inclui o quê?', 'Arremate invisível, bloqueio e medida conferida', ['Ponta escapando', 'Peça torta entregue assim', 'Nó aparente no direito'], 'Acabamento separa peça de casa de peça de venda.'),
  q('cf07', 'croche-17', 'Listra limpa dos dois lados nasce de troca de cor onde?', 'No fechamento do ponto anterior', ['No meio da carreira seguinte', 'Com nó por fora', 'Depois do bloqueio'], 'Ponto nasce da cor nova, sem degrau.'),
  q('cf08', 'croche-18', 'Faltar fio no meio da encomenda se evita como?', 'Metragem calculada pela amostra e lote único comprado antes', ['Comprando aos poucos', 'Torcendo para render', 'Trocando o tom no meio'], 'Conta e lote único protegem prazo e peça.'),
  q('cf09', 'croche-19', 'Preço que sustenta a artesã é o que?', 'Soma material, tempo, margem e custo de venda', ['Cobra só o fio', 'Copia o preço mais baixo', 'Não tem conta'], 'Tempo de crochê é o produto principal.'),
  q('cf10', 'croche-20', 'Apresentação profissional da peça junta o quê?', 'Foto fiel, tamanho claro, etiqueta e entrega cuidada', ['Filtro de cor e promessa vaga', 'Só preço baixo', 'Foto escura e sem medida'], 'Conjunto honesto transforma crochê em renda.'),
];

const CROCHET_SECTION_EXTRA: ExamQuestion[][] = [
  [
    q('cx101', 'croche-1', 'A peça vai usar 280 metros e o novelo tem 100 metros. Comprar certo é?', 'Quatro novelos do mesmo lote, com margem', ['Dois novelos de lotes diferentes', 'Três novelos e torcer', 'Um novelo grosso qualquer'], 'Metragem e lote decidem a compra, com margem.'),
    q('cx102', 'croche-1', 'Você trocou a agulha do rótulo por uma maior. O efeito esperado é?', 'Ponto mais solto e peça maior, medido na amostra', ['Peça idêntica à receita', 'Fio mais econômico sempre', 'Nenhum efeito no tamanho'], 'Agulha maior abre o ponto; amostra confirma.'),
    q('cx103', 'croche-2', 'Amostra de 20 pontos mede 9 cm e a receita pede 10 cm. Você?', 'Troca para agulha maior e faz nova amostra', ['Aperta a mão até fechar 10 cm', 'Corta pontos da receita', 'Usa a peça assim mesmo'], 'Ajuste é na agulha, não na força da mão.'),
    q('cx104', 'croche-2', 'Medir a amostra na borda apertada da carreira engana porque?', 'A borda distorce: mede-se no meio, sem esticar', ['A régua muda de tamanho', 'O fio estica no meio', 'A cor altera a medida'], 'Medida honesta é no meio da amostra, relaxada.'),
    q('cx105', 'croche-1', 'Fio de outra espessura substituindo o da receita exige?', 'Nova amostra e conta de tamanho e metragem refeita', ['Seguir a receita sem mudar nada', 'Só trocar a cor', 'Agulha qualquer'], 'Troca de fio sem amostra muda tamanho e consumo.'),
    q('cx106', 'croche-2', 'Bloquear a amostra antes de medir importa porque?', 'A peça lavada muda de medida e a conta precisa da medida final', ['A amostra fica mais bonita', 'A régua escorrega menos', 'O fio muda de cor'], 'Medida válida é a da peça depois do acabamento.'),
    q('cx107', 'croche-1', 'Guardar o rótulo do fio serve para?', 'Repor lote, metragem e cuidado de lavagem da peça', ['Enfeitar a caixa de fios', 'Dispensar a amostra', 'Esconder o custo'], 'Rótulo é a identidade do fio na ficha da peça.'),
    q('cx108', 'croche-2', 'Peça maior que a receita seguindo tudo à risca indica?', 'Sua tensão ou amostra diferente da receita, não erro de leitura', ['Receita sempre errada', 'Agulha quebrada', 'Fio de cor errada'], 'Amostra é o tradutor entre receita e sua mão.'),
    q('cx109', 'croche-1', 'Comprar fio só pela cor, sem olhar metragem, arrisca?', 'Faltar fio ou sobrar muito, com tom de outro lote na reposição', ['Acerto garantido', 'Economia sempre', 'Peça maior e melhor'], 'Cor atrai, metragem e lote decidem.'),
    q('cx110', 'croche-2', 'Uma carreira a menos na altura da amostra se corrige?', 'Agulha maior ou carreira a mais na conta da peça', ['Puxando a peça para esticar', 'Cortando a receita', 'Trocando o fio no meio'], 'Altura também se ajusta, não só a largura.'),
  ],
  [
    q('cx201', 'croche-3', 'Base em correntinha apertada ondula a primeira carreira. A correção é?', 'Fazer a correntinha com agulha um número maior', ['Apertar ainda mais os pontos', 'Pular a contagem dos Vs', 'Usar fio mais fino'], 'Base solta deixa a carreira assentar plana.'),
    q('cx202', 'croche-3', 'Contar os Vs da correntinha serve para?', 'Não começar a carreira com ponto faltando ou sobrando', ['Deixar a base bonita', 'Escolher a cor seguinte', 'Medir o novelo'], 'Contagem da base é o gabarito da primeira carreira.'),
    q('cx203', 'croche-4', 'No ponto alto, quantas laçadas ficam na agulha antes de fechar?', 'Três laçadas, fechadas de duas em duas', ['Duas laçadas fechadas juntas', 'Uma laçada só', 'Quatro laçadas'], 'Contar laçadas é o diagrama do ponto alto.'),
    q('cx204', 'croche-4', 'Faixa entortando e diminuindo a cada carreira denuncia?', 'Ponto perdido na virada, geralmente o último da carreira', ['Fio grosso demais', 'Agulha grande demais', 'Cor escura demais'], 'Contagem conferida a cada carreira acha a perda cedo.'),
    q('cx205', 'croche-3', 'Tensão que muda do começo para o fim da peça causa?', 'Largura diferente entre o início e o fim', ['Peça mais macia', 'Economia de fio', 'Nada visível'], 'Descanso e ritmo igualam a mão cansada.'),
    q('cx206', 'croche-4', 'Virada com correntinhas que conta como ponto precisa?', 'Ser contada na contagem final da carreira, conforme a receita', ['Ser ignorada sempre', 'Ser desfeita no fim', 'Contar como dois pontos'], 'A receita manda na subida: conte como ela conta.'),
    q('cx207', 'croche-3', 'Amostra de pontos básicos com carreiras de tamanhos diferentes mostra?', 'Onde sua mão aperta ou solta, para corrigir no treino', ['Que o fio é ruim', 'Que a agulha está errada', 'Nada útil'], 'Amostra contada é espelho da tensão.'),
    q('cx208', 'croche-4', 'Ponto baixo apertado demais fere a mão e a peça. O ajuste é?', 'Agulha maior e tensão encostada, sem estrangular o fio', ['Forçar mais a cada ponto', 'Trocar para fio fino', 'Trabalhar sem contar'], 'Firmeza vem do caminho do fio, não da força.'),
    q('cx209', 'croche-3', 'Descansar a mão a cada vinte minutos evita?', 'Dor, tensão mudando e erro de contagem por cansaço', ['Perda de tempo apenas', 'Fio embolando', 'Agulha enferrujando'], 'Pausa curta protege mão, tensão e contagem.'),
    q('cx210', 'croche-4', 'Meio ponto alto e ponto alto se diferenciam na altura porque?', 'O meio alto fecha as três laçadas de uma vez; o alto, de duas em duas', ['Usam fios diferentes', 'Um não tem laçada inicial', 'O alto é feito sem agulha'], 'Mesma laçada inicial, fechamento diferente, altura diferente.'),
  ],
  [
    q('cx301', 'croche-5', 'Número entre parênteses no fim da carreira da receita é?', 'O gabarito: total de pontos que sua carreira deve ter', ['O preço da peça', 'A cor do fio', 'O número da agulha'], 'Confira o total antes de seguir: erro achado cedo custa pouco.'),
    q('cx302', 'croche-5', 'Começar receita sem ler legenda e texto inteiro arrisca?', 'Fazer a peça inteira no ponto errado', ['Economizar tempo sempre', 'Acertar pelo costume', 'Nada, legenda é enfeite'], 'Leitura inteira antes do primeiro ponto evita desmanchar tudo.'),
    q('cx303', 'croche-6', 'Gráfico lido da esquerda para a direita em carreira ímpar e contrário na par acontece porque?', 'Você vira o trabalho e lê o gráfico no sentido da carreira', ['O gráfico está espelhado por erro', 'A receita manda errar', 'É só no ponto cruz'], 'Sentido alternado mantém o desenho sem espelhar.'),
    q('cx304', 'croche-6', 'Marcador de linha no gráfico e de ponto na malha servem para?', 'Memória externa: saber onde parou sem confiar na cabeça', ['Enfeitar o trabalho', 'Substituir a contagem', 'Marcar o preço'], 'Quem marca não perde carreira nem desenho.'),
    q('cx305', 'croche-5', 'Asterisco na receita indica?', 'Trecho que se repete até o outro asterisco ou fim indicado', ['Ponto proibido', 'Troca de cor obrigatória', 'Fim da peça'], 'Repetição se lê uma vez e se executa contando.'),
    q('cx306', 'croche-6', 'Símbolo T com um traço no gráfico significa?', 'Ponto alto, conforme a legenda daquela receita', ['Correntinha sempre', 'Ponto baixíssimo', 'Aumento'], 'Símbolo vale pela legenda da receita em mãos.'),
    q('cx307', 'croche-5', 'Receita de personagem famoso para vender em feira é?', 'Uso de desenho alheio: faça sua versão original', ['Livre porque é feito à mão', 'Livre mudando a cor', 'Livre sem assinar'], 'Receita comprada para uso pessoal não autoriza venda do personagem.'),
    q('cx308', 'croche-6', 'Desenho espelhado na peça pronta denuncia?', 'Gráfico lido sempre no mesmo sentido, sem alternar', ['Fio de lote diferente', 'Agulha maior', 'Amostra errada'], 'Carreira par se lê no sentido contrário em peça plana.'),
    q('cx309', 'croche-5', 'Abreviatura desconhecida no meio da receita se resolve?', 'Na legenda da própria receita, antes de seguir chutando', ['Chutando o ponto mais comum', 'Pulando a carreira', 'Trocando de receita no meio'], 'Chute no meio vira peça errada no fim.'),
    q('cx310', 'croche-6', 'Gráfico desenhado por você em papel quadriculado é?', 'Repertório próprio que pode vender sem depender de gráfico alheio', ['Cópia disfarçada', 'Proibido de vender', 'Inferior sempre ao comprado'], 'Gráfico seu é patrimônio e proteção de venda.'),
  ],
  [
    q('cx401', 'croche-7', 'Círculo virando hexágono denuncia?', 'Aumentos sempre alinhados no mesmo lugar de cada volta', ['Aumentos de menos', 'Fio fino demais', 'Centro marcado demais'], 'Desencontrar os aumentos mantém o círculo redondo.'),
    q('cx402', 'croche-7', 'Conta de aumentos desenhada antes da peça serve para?', 'Saber quantos pontos cada volta deve ter antes de crochetar', ['Gastar papel', 'Substituir a amostra', 'Escolher a cor'], 'Forma se desenha na conta antes de nascer no fio.'),
    q('cx403', 'croche-8', 'Diminuição invisível pela alça da frente evita?', 'Buraco no fechamento e bico na superfície', ['Contagem errada', 'Fio faltando', 'Amostra errada'], 'Duas alças da frente viram um ponto sem furo.'),
    q('cx404', 'croche-8', 'Forma sem simetria, um lado maior que o outro, pede?', 'Centro marcado e lados contados a cada volta', ['Mais enchimento no lado menor', 'Costura torta para disfarçar', 'Fio mais grosso'], 'Simetria se confere contando, não apertando.'),
    q('cx405', 'croche-7', 'Círculo que vira tigela sem querer indica?', 'Aumentos de menos para o diâmetro crescer plano', ['Aumentos demais', 'Agulha grande demais', 'Fio macio demais'], 'Plano ou tigela é decisão da conta de aumentos.'),
    q('cx406', 'croche-8', 'Diminuir sempre no mesmo lugar cria?', 'Bico e costura visível na forma', ['Superfície lisa', 'Simetria perfeita', 'Economia de fio'], 'Desencontrar diminuições mantém a forma lisa.'),
    q('cx407', 'croche-7', 'Marcador no início da volta em espiral serve para?', 'Saber onde a volta começa sem contar de memória', ['Marcar o preço', 'Substituir o aumento', 'Fechar a volta sozinho'], 'Espiral sem marcador perde a conta da forma.'),
    q('cx408', 'croche-8', 'Fechamento com buraco no topo da esfera se corrige?', 'Passando o fio pelas alças da frente e apertando como saco', ['Cola sobre o buraco', 'Enchimento para fora', 'Costura grossa aparente'], 'Fechamento tipo saco some na superfície.'),
    q('cx409', 'croche-7', 'Desmanchar duas voltas ao perceber erro de conta é?', 'Mais barato que entregar forma torta', ['Vergonha de iniciante', 'Proibido no crochê', 'Pior que seguir errado'], 'Erro achado cedo custa minutos, não a peça.'),
    q('cx410', 'croche-8', 'Anotar volta, aumentos e contagem na ficha permite?', 'Repetir a forma igual na encomenda e corrigir a conta', ['Dispensar a amostra', 'Esconder o custo', 'Copiar receita alheia'], 'Conta registrada é padrão repetível.'),
  ],
  [
    q('cx501', 'croche-9', 'Square em losango, com lados e diagonais diferentes, pede?', 'Bloqueio medido e conta de cantos conferida antes da manta', ['Junção forçando o square torto', 'Mais squares tortos para compensar', 'Fio mais fino'], 'Square certo mede igual nos lados e nas diagonais.'),
    q('cx502', 'croche-9', 'Canto do square com pontos a mais entorta a peça porque?', 'O canto é o esquadro: erro nele gira o square inteiro', ['Canto não importa', 'A cor do canto manda', 'O bloqueio conserta tudo'], 'Conte o canto como conta o total da volta.'),
    q('cx503', 'croche-10', 'Motivo de borda cortado no meio da peça denuncia?', 'Conta de repetições não feita pela amostra antes de começar', ['Fio curto demais', 'Agulha errada', 'Cor errada'], 'Repetição inteira se conta pela largura da amostra.'),
    q('cx504', 'croche-10', 'Borda ondulando ao redor da peça indica?', 'Pontos demais na volta da borda para o perímetro', ['Pontos de menos', 'Bloqueio forte demais', 'Fio macio demais'], 'Borda de teste em trecho curto acha a conta certa.'),
    q('cx505', 'croche-9', 'Manta entortando depois da junção dos squares pede?', 'Bloquear todos no mesmo tamanho antes de juntar', ['Juntar com força puxando', 'Trocar a ordem sem medir', 'Costurar com fio grosso'], 'Junção de iguais não precisa de força.'),
    q('cx506', 'croche-10', 'Peça plana que encolhe de um lado só denuncia?', 'Ponto perdido na virada das carreiras daquele lado', ['Amostra errada', 'Fio de outro lote', 'Bloqueio sem medir'], 'Contagem por carreira acha a perda onde ela acontece.'),
    q('cx507', 'croche-9', 'Junção invisível ou aparente é decisão de?', 'Desenho da peça, testada em dois squares antes da manta', ['Preço do fio', 'Cor do novelo', 'Tamanho da agulha'], 'Teste de junção decide acabamento e tempo.'),
    q('cx508', 'croche-10', 'Caminho de mesa com borda repuxando para dentro indica?', 'Pontos de menos na borda para acompanhar o perímetro', ['Pontos demais', 'Fio grosso demais', 'Amostra grande demais'], 'Onda para fora é excesso; repuxo para dentro é falta.'),
    q('cx509', 'croche-9', 'Ficha do square com volta, canto e medida final permite?', 'Repetir o square igual meses depois, sem a peça modelo', ['Dispensar o bloqueio', 'Esconder o tempo gasto', 'Copiar o square alheio'], 'Padrão escrito é manta repetível.'),
    q('cx510', 'croche-10', 'Bloquear peça plana antes de medir e fotografar serve para?', 'Medida verdadeira e desenho assentado como a cliente recebe', ['Esticar além da conta', 'Esconder erro de contagem', 'Mudar a cor da peça'], 'Medida e foto honestas são da peça bloqueada.'),
  ],
  [
    q('cx601', 'croche-11', 'Furo no centro do disco denuncia?', 'Anel mágico não arrematado com a ponta tecida', ['Aumentos demais', 'Fio fino', 'Agulha grande'], 'Ponta do anel tecida em três direções fecha o centro.'),
    q('cx602', 'croche-11', 'Disco que não deita plano na mesa indica?', 'Conta de aumentos errada para crescer plano', ['Mesa torta', 'Fio macio demais', 'Centro marcado'], 'A mesa é o juiz do disco: plano ou tigela pela conta.'),
    q('cx603', 'croche-12', 'Cesto mole desabando com peso pede?', 'Fio duplo, agulha menor e dobra da base marcada', ['Enchimento de fibra', 'Fio fino e agulha grande', 'Cola na parede do cesto'], 'Estrutura nasce de fio, agulha e dobra, não de cola.'),
    q('cx604', 'croche-12', 'Parede do cesto entortando para um lado denuncia?', 'Dobra da base irregular ou contagem perdida na subida', ['Peso bem distribuído', 'Fio duplo certo', 'Base bem marcada'], 'Base marcada e contagem conferida mantêm a parede reta.'),
    q('cx605', 'croche-11', 'Sousplat ondulando na borda indica?', 'Aumentos demais na última volta para o diâmetro', ['Aumentos de menos', 'Anel mágico solto', 'Fio de outro lote'], 'Onda na borda é excesso de aumento, não falta.'),
    q('cx606', 'croche-12', 'Teste do cesto com peso real antes de vender serve para?', 'Provar estrutura no uso que a cliente vai fazer', ['Fotografar bonito', 'Gastar fio', 'Esconder a dobra'], 'Peça estrutural se prova carregando, não olhando.'),
    q('cx607', 'croche-11', 'Anel mágico bem feito permite?', 'Centro fechado sem furo, ajustando a primeira volta', ['Pular a contagem', 'Dispensar a amostra', 'Usar qualquer fio sem teste'], 'Centro fechado é acabamento, não detalhe.'),
    q('cx608', 'croche-12', 'Alça de bolsa costurada só em dois pontos arrisca?', 'Soltar com peso: costure em área larga, com reforço', ['Ficar mais bonita', 'Economizar fio com segurança', 'Nada, alça aguenta'], 'Alça se prova com peso e se costura em área.'),
    q('cx609', 'croche-11', 'Medir o diâmetro do disco a cada volta serve para?', 'Conferir a conta de aumentos antes da borda errar', ['Escolher a cor seguinte', 'Gastar a fita métrica', 'Substituir o marcador'], 'Diâmetro medido é a conta conferida na peça.'),
    q('cx610', 'croche-12', 'Ficha do cesto com base, dobra e fio duplo permite?', 'Repetir estrutura igual na encomenda seguinte', ['Dispensar o teste de peso', 'Esconder o custo do fio duplo', 'Copiar o cesto alheio'], 'Estrutura registrada é produto repetível.'),
  ],
  [
    q('cx701', 'croche-13', 'Fibra aparecendo entre os pontos do amigurumi denuncia?', 'Agulha grande demais para o fio: ponto aberto', ['Enchimento de menos', 'Cor clara demais', 'Forma errada'], 'Agulha menor fecha a malha e esconde a fibra.'),
    q('cx702', 'croche-13', 'Esfera murcha de um lado indica?', 'Enchimento colocado de uma vez, sem moldar aos poucos', ['Fibra demais', 'Agulha pequena', 'Fechamento certo'], 'Encher aos poucos molda a forma redonda.'),
    q('cx703', 'croche-14', 'Olho de segurança em peça para bebê pequeno deve ser?', 'Substituído por olho bordado, sem peça solta', ['Colado por cima', 'Costurado com um ponto', 'Maior para não soltar'], 'Segurança infantil manda: nada solto para boca pequena.'),
    q('cx704', 'croche-14', 'Expressão torta descoberta depois da costura se evita?', 'Alfinetando, fotografando e aprovando antes de costurar', ['Costurando rápido sem olhar', 'Apertando o enchimento', 'Trocando a cor do focinho'], 'Foto antes da costura é o espelho da expressão.'),
    q('cx705', 'croche-13', 'Fechamento da esfera com buraco visível se corrige?', 'Fio pelas alças da frente, apertando como saco e escondendo a ponta', ['Cola sobre o buraco', 'Mais fibra para fora', 'Costura grossa aparente'], 'Fechamento tipo saco some na superfície.'),
    q('cx706', 'croche-14', 'Teste de puxão em orelha e braço costurados serve para?', 'Provar que a peça aguenta o uso da criança sem soltar parte', ['Deixar a peça mais macia', 'Medir a altura', 'Escolher a cor'], 'Costura reforçada e puxão testado são segurança.'),
    q('cx707', 'croche-13', 'Contagem perdida na espiral do amigurumi causa?', 'Forma torta e aumentos fora do lugar', ['Peça maior e melhor', 'Economia de fibra', 'Nada visível'], 'Marcador e contagem por volta mantêm a forma.'),
    q('cx708', 'croche-14', 'Faixa de idade declarada na etiqueta serve para?', 'Cliente saber para quem a peça é segura', ['Enfeitar a etiqueta', 'Substituir o teste de puxão', 'Esconder o preço'], 'Informação de segurança faz parte do produto.'),
    q('cx709', 'croche-13', 'Encher demais até deformar os pontos causa?', 'Malha aberta, fibra aparecendo e forma esticada', ['Forma mais firme sempre', 'Economia de fio', 'Fechamento mais fácil'], 'Firme é moldado, não estourado.'),
    q('cx710', 'croche-14', 'Personagem famoso em amigurumi para vender é?', 'Desenho alheio: crie seu bicho original e registre o padrão', ['Livre porque é feito à mão', 'Livre mudando a cor', 'Livre sem etiqueta'], 'Bicho original seu é repertório e proteção.'),
  ],
  [
    q('cx801', 'croche-15', 'Ponta tecida curta soltando na lavagem se evita?', 'Sobra de 10 cm tecida em três direções diferentes', ['Nó aparente na superfície', 'Cola na ponta', 'Cortar rente sem tecer'], 'Ponta longa em três direções não volta na lavagem.'),
    q('cx802', 'croche-15', 'Bloqueio com vapor em fio acrílico exige?', 'Teste antes: calor pode derreter e achatar o ponto', ['Vapor forte direto sempre', 'Ferro encostado na peça', 'Água quente sem medir'], 'Bloqueio certo depende do fio: teste manda.'),
    q('cx803', 'croche-16', 'Forro repuxando a bolsa denuncia?', 'Forro cortado menor que a medida bloqueada da peça', ['Zíper bem costurado', 'Fio grosso demais', 'Alça reforçada'], 'Forro se corta pela peça bloqueada, com folga de costura.'),
    q('cx804', 'croche-16', 'Zíper prendendo no fio a cada uso pede?', 'Forro ou faixa de tecido separando o zíper da malha', ['Força para abrir', 'Zíper maior sem forro', 'Cola no trilho'], 'Zíper encostando em malha sempre enrosca.'),
    q('cx805', 'croche-15', 'Peça bloqueada medindo diferente da conta indica?', 'Amostra ou tensão diferente: refaça a conta com a medida real', ['Régua errada sempre', 'Fio de cor errada', 'Bloqueio proibido'], 'Medida real corrige a próxima peça e o anúncio.'),
    q('cx806', 'croche-16', 'Botão costurado só no fio, sem reforço atrás, arrisca?', 'Arrancar a malha no uso: reforce com tecido ou botão atrás', ['Ficar mais firme', 'Economizar com segurança', 'Nada, botão aguenta'], 'Fecho se prova no uso, com reforço onde puxa.'),
    q('cx807', 'croche-15', 'Inspeção final antes de embalar procura?', 'Ponta solta, marcador esquecido e agulha na peça', ['Só a frente bonita', 'Preço na etiqueta', 'Foto publicada'], 'Segurança de entrega faz parte do acabamento.'),
    q('cx808', 'croche-16', 'Protótipo da bolsa testado com peso serve para?', 'Provar alça, forro e fecho antes de vender o modelo', ['Gastar fio à toa', 'Fotografar sem usar', 'Copiar a bolsa alheia'], 'Modelo provado no uso sustenta preço e prazo.'),
    q('cx809', 'croche-15', 'Lavar a peça antes de entregar, quando o fio permite, mostra?', 'Se cor, medida e ponta aguentam a primeira lavagem da cliente', ['Que a peça é usada', 'Nada útil', 'Só o cheiro do sabão'], 'Primeira lavagem na sua mão é controle de qualidade.'),
    q('cx810', 'croche-16', 'Etiqueta com cuidado de lavagem e fibra serve para?', 'Cliente cuidar certo e a peça durar como prometido', ['Enfeitar a embalagem', 'Esconder o preço', 'Substituir o acabamento'], 'Cuidado declarado protege peça e reputação.'),
  ],
  [
    q('cx901', 'croche-17', 'Listra com degrau da cor antiga aparecendo denuncia?', 'Troca de cor feita depois de fechar o ponto', ['Fio de outro lote', 'Agulha grande', 'Amostra errada'], 'Troque no fechamento: o ponto nasce da cor nova.'),
    q('cx902', 'croche-17', 'Ponta de cada troca de cor sem tecer vira?', 'Frente suja e ponta soltando na lavagem', ['Textura rica', 'Avesso limpo', 'Economia de tempo segura'], 'Troca limpa inclui ponta tecida em três direções.'),
    q('cx903', 'croche-18', 'Faltar fio e o lote novo mudar o tom se evita?', 'Metragem pela amostra pesada, margem e compra de uma vez', ['Compra aos poucos', 'Chute sem pesar', 'Troca de fio no meio sem avisar'], 'Conta de metragem protege tom, prazo e custo.'),
    q('cx904', 'croche-18', 'Pesar a amostra e a peça pronta serve para?', 'Saber quanto fio cada tamanho consome de verdade', ['Escolher a cor', 'Medir a altura', 'Dispensar o rótulo'], 'Peso medido é metragem real para a próxima compra.'),
    q('cx905', 'croche-17', 'Paleta que some no fundo claro ou escuro falta?', 'Contraste de valor testado sobre o fundo da peça', ['Mais cores gritando', 'Fio mais grosso sempre', 'Listra mais larga'], 'Foto em preto e branco revela o valor que falta.'),
    q('cx906', 'croche-18', 'Margem de 15% na compra do fio cobre?', 'Arremate, erro e variação da tensão', ['Troca de lote', 'Preço da peça', 'Tempo de crochê'], 'Margem vira resto aproveitável, não prejuízo.'),
    q('cx907', 'croche-17', 'Carregar fio por dentro em listra larga causa?', 'Sombra da cor escura aparecendo na cor clara', ['Avesso mais limpo', 'Economia segura sempre', 'Listra mais reta'], 'Em área clara, arremate e recomece a cor.'),
    q('cx908', 'croche-18', 'Anotar lote, metragem e peso na ficha permite?', 'Repetir a peça e comprar certo na encomenda seguinte', ['Dispensar a amostra', 'Esconder o custo', 'Copiar receita alheia'], 'Ficha completa é compra e repetição sem chute.'),
    q('cx909', 'croche-17', 'Degradê com listra dura entre tons se suaviza?', 'Carreira de transição misturando os tons vizinhos', ['Troca ainda mais brusca', 'Fio grosso estourando', 'Tom distante no meio'], 'Transição apaga o degrau e cria sombra.'),
    q('cx910', 'croche-18', 'Comprar fio de encomenda só depois da entrada protege?', 'Seu caixa de desistência com material já comprado', ['A cor da peça', 'A amostra', 'O prazo sozinho'], 'Entrada reserva material e agenda com justiça.'),
  ],
  [
    q('cxa01', 'croche-19', 'Conta de preço em quatro linhas soma?', 'Fio e material, tempo pela sua hora, custo fixo e margem', ['Só o fio e desconto', 'Só preço da concorrente', 'Fio menos suas horas'], 'Hora valendo zero é prejuízo com agenda cheia.'),
    q('cxa02', 'croche-19', 'Dez horas de crochê vendidas pelo preço do fio denunciam?', 'Tempo fora da conta: preço sem a sua mão', ['Estratégia de mercado', 'Economia para a cliente justa', 'Produto simples'], 'Tempo medido entra na conta como material.'),
    q('cxa03', 'croche-20', 'Foto com filtro mudando a cor gerando devolução se corrige?', 'Refazendo a foto em luz de janela, comparando com o fio', ['Mudando a peça para igualar o filtro', 'Escondendo o avesso', 'Baixando o preço'], 'Foto fiel vende sem gerar devolução.'),
    q('cxa04', 'croche-20', 'Quatro vistas que decidem a compra são?', 'Frente inteira, detalhe do ponto, avesso e referência de tamanho', ['Só frente bonita repetida', 'Fundo da casa e documento', 'Foto de outra crocheteira'], 'Acabamento fotografado com verdade é argumento de venda.'),
    q('cxa05', 'croche-19', 'Mudança de tamanho e cor no meio da encomenda é?', 'Novo combinado com novo preço e prazo aprovados antes', ['Obrigação gratuita de desmanchar', 'Atraso sem aviso', 'Troca sem aprovação'], 'Mudança aprovada antes evita retrabalho sem pagamento.'),
    q('cxa06', 'croche-20', 'Medida anunciada sem bloquear a peça arrisca?', 'Anunciar tamanho que a cliente não recebe', ['Acerto garantido', 'Economia de tempo segura', 'Foto mais bonita'], 'Medida honesta é da peça bloqueada e relaxada.'),
    q('cxa07', 'croche-19', 'Registro de preço, tempo e fio de cada peça mostra?', 'Qual modelo realmente dá retorno e qual só ocupa a mão', ['A cor mais bonita', 'O nome das clientes', 'A metragem do rótulo'], 'Histórico próprio decide modelo e preço futuro.'),
    q('cxa08', 'croche-20', 'Guardar fotos originais da peça entregue serve como?', 'Registro do que foi enviado, em caso de discussão', ['Substituto da peça', 'Foto para anúncio alheio', 'Prova de autoria da receita'], 'Registro de entrega protege os dois lados.'),
    q('cxa09', 'croche-19', 'Prazo prometido sem contar encomendas na fila causa?', 'Atraso, pressa e qualidade caindo no fim', ['Cliente mais feliz', 'Preço maior automático', 'Peça melhor'], 'Prazo nasce da fila real e do tempo medido.'),
    q('cxa10', 'croche-20', 'Padrões próprios datados, fichas e fotos originais formam?', 'Patrimônio que permite cobrar pelo seu trabalho sem receita alheia', ['Arquivo sem uso', 'Substituto do preço', 'Cópia de gráfico de terceiro'], 'Repertório próprio sustenta preço e reputação.'),
  ],
];

const CROCHET_FINAL_EXTRA: ExamQuestion[] = [
  q('cfx01', 'croche-1', 'Compra certa de fio para a peça considera?', 'Metragem total com margem, mesmo lote e rótulo guardado', ['Só a cor mais bonita', 'Um novelo e reposição depois', 'Fio qualquer da mesma cor'], 'Metragem e lote decidem antes da cor.'),
  q('cfx02', 'croche-2', 'Amostra fora da medida da receita se corrige?', 'Trocando a agulha e refazendo a amostra bloqueada', ['Apertando a mão na peça inteira', 'Cortando pontos da receita', 'Ignorando a diferença'], 'Amostra é o tradutor entre receita e sua mão.'),
  q('cfx03', 'croche-3', 'Base plana e faixa reta pedem?', 'Correntinha solta, contagem dos Vs e tensão constante', ['Base apertada ondulando', 'Contagem só no fim', 'Mão forçando o fio'], 'Começo contado evita desmanchar a peça inteira.'),
  q('cfx04', 'croche-4', 'Diagrama dos pontos básicos se lê contando?', 'Laçadas na agulha: baixo 2, meio alto e alto 3 com fechamentos diferentes', ['Só a cor do fio', 'O tamanho do novelo', 'A velocidade da mão'], 'Contar laçadas é ler o ponto por dentro.'),
  q('cfx05', 'croche-5', 'Receita lida com segurança começa por?', 'Legenda e texto inteiro, com total entre parênteses conferido por carreira', ['Primeiro ponto sem ler', 'Chute nas abreviaturas', 'Asterisco ignorado'], 'Leitura inteira antes evita peça no ponto errado.'),
  q('cfx06', 'croche-6', 'Gráfico sem desenho espelhado pede?', 'Sentido alternado por carreira e marcador de linha e de ponto', ['Leitura sempre igual', 'Memória sem marcador', 'Legenda ignorada'], 'Memória externa mantém desenho e carreira.'),
  q('cfx07', 'croche-7', 'Círculo redondo e plano nasce de?', 'Conta de aumentos desenhada e aumentos desencontrados', ['Aumentos alinhados virando hexágono', 'Chute a cada volta', 'Fio fino sem conta'], 'Forma se desenha na conta antes do fio.'),
  q('cfx08', 'croche-8', 'Forma simétrica sem buraco pede?', 'Diminuição invisível, centro marcado e lados contados', ['Diminuição sempre no mesmo lugar', 'Cola no fechamento', 'Enchimento disfarçando erro'], 'Simetria se confere contando, não apertando.'),
  q('cfx09', 'croche-9', 'Square pronto para a manta mede?', 'Lados e diagonais iguais, bloqueado no mesmo tamanho dos outros', ['Losango juntado com força', 'Canto sem contagem', 'Medida só no olho'], 'Junção de iguais não precisa de força.'),
  q('cfx10', 'croche-10', 'Peça plana com borda assentada pede?', 'Conta de repetições pela amostra e borda testada em trecho curto', ['Motivo cortado no meio', 'Borda ondulando sem teste', 'Contagem só no fim'], 'Repetição e borda se contam antes de crochetar.'),
  q('cfx11', 'croche-11', 'Disco sem furo e plano pede?', 'Anel mágico arrematado e conta de aumentos conferida na mesa', ['Centro aberto escondido', 'Onda na borda ignorada', 'Diâmetro sem medir'], 'A mesa é o juiz do disco plano.'),
  q('cfx12', 'croche-12', 'Peça estrutural que aguenta uso pede?', 'Fio duplo, agulha menor, dobra marcada e teste com peso real', ['Cola na parede mole', 'Alça em dois pontos', 'Foto sem teste de uso'], 'Estrutura se prova carregando, não olhando.'),
  q('cfx13', 'croche-13', 'Amigurumi firme sem fibra aparecendo pede?', 'Agulha menor, enchimento aos poucos e fechamento sem buraco', ['Ponto aberto com fibra fora', 'Enchimento de uma vez', 'Cola no topo'], 'Malha fechada e forma moldada fazem a esfera.'),
  q('cfx14', 'croche-14', 'Peça infantil segura e com expressão certa pede?', 'Olho bordado para bebê, costura reforçada, puxão testado e foto antes de costurar', ['Olho colado soltando', 'Expressão costurada sem olhar', 'Parte solta sem teste'], 'Segurança e expressão se provam antes da entrega.'),
  q('cfx15', 'croche-15', 'Acabamento que aguenta lavagem pede?', 'Ponta de 10 cm em três direções e bloqueio conforme o fio', ['Ponta curta soltando', 'Vapor forte em acrílico sem teste', 'Marcador esquecido na peça'], 'Primeira lavagem na sua mão é controle de qualidade.'),
  q('cfx16', 'croche-16', 'Bolsa que funciona no uso pede?', 'Forro na medida bloqueada, fecho sem enroscar e protótipo com peso', ['Forro repuxando', 'Zíper prendendo no fio', 'Botão sem reforço'], 'Modelo provado no uso sustenta preço e prazo.'),
  q('cfx17', 'croche-17', 'Troca de cor limpa acontece?', 'No fechamento do ponto anterior, com ponta tecida em três direções', ['Depois de fechar, com degrau', 'Com fio carregado aparecendo', 'Sem tecer as pontas'], 'O ponto nasce da cor nova, sem degrau.'),
  q('cfx18', 'croche-18', 'Metragem sem falta e sem troca de tom pede?', 'Amostra pesada, margem e compra de uma vez do mesmo lote', ['Compra aos poucos', 'Chute sem pesar', 'Lote diferente no lugar visível'], 'Conta de metragem protege tom, prazo e custo.'),
  q('cfx19', 'croche-19', 'Preço saudável de crochê nasce de?', 'Fio, tempo medido, custo fixo e margem em conta aberta', ['Só o fio com hora zero', 'Desconto sem conta', 'Preço copiado sem a sua conta'], 'Conta fechada sustenta o trabalho no mês seguinte.'),
  q('cfx20', 'croche-20', 'Anúncio honesto de peça de crochê mostra?', 'Cor, medida bloqueada, detalhe e avesso iguais aos da peça real', ['Filtro mudando a cor', 'Medida sem bloquear', 'Foto de outra crocheteira'], 'Foto e medida fiéis vendem sem devolução.'),
];

export const CROCHET_SECTION_EXAMS: ExamQuestion[][] =
  CROCHET_SECTION_BASE.map((section, i) => [...section, ...(CROCHET_SECTION_EXTRA[i] || [])]);
export const CROCHET_FINAL_EXAM: ExamQuestion[] = [...CROCHET_FINAL_BASE, ...CROCHET_FINAL_EXTRA];
