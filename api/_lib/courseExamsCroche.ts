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

export const CROCHET_SECTION_EXAMS: ExamQuestion[][] = [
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

export const CROCHET_FINAL_EXAM: ExamQuestion[] = [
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
