/**
 * Avaliações novas do curso completo único da Universidade OficIA.
 * Gabarito somente no servidor. Cada seção tem prova de 5 questões
 * (nota mínima 60 = 3 certas); prova final de 10 questões
 * (nota mínima 60 = 6 certas). Questão errada aponta a lição
 * para revisar. Curso livre de qualificação.
 */

export type ExamQuestion = {
  id: string; lessonId: string; stem: string;
  options: string[]; correctIndex: number; explanation: string;
};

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

/** Provas das seções novas do curso completo: 5 questões cada. */
export const NEW_SECTION_EXAMS: Record<string, ExamQuestion[]> = {
  'triagem': [
    q('n01', 'triagem-1', 'Na triagem, qual é a primeira informação a registrar do cliente?',
      'A queixa dele, com as palavras dele: o que acontece e quando acontece',
      ['O nome da peça que ele acha que está ruim', 'O valor que ele quer pagar', 'A marca do carro anterior dele'],
      'A queixa bem anotada (o quê, quando, em que condição) guia todo o diagnóstico.'),
    q('n02', 'triagem-1', 'O cliente diz "o carro falha". Qual pergunta ajuda mais a triagem?',
      'Falha quando: frio, quente, acelerando ou parado?',
      ['Você já trocou alguma peça esse ano?', 'Quer que eu já peça as velas?', 'O carro é seu mesmo?'],
      'Saber a condição em que o defeito aparece separa causas e evita troca de peça no chute.'),
    q('n03', 'triagem-2', 'Na inspeção rápida de entrada, o que deve ser conferido e registrado?',
      'Níveis, vazamentos visíveis, pneus, luzes do painel e avarias na carroceria',
      ['Somente a quilometragem do painel', 'Só o que o cliente reclamou', 'Apenas o estado da pintura'],
      'O registro de entrada protege a oficina e o cliente, e pode revelar problema de segurança.'),
    q('n04', 'triagem-2', 'Durante a triagem aparece um item de segurança grave, como freio muito baixo. O que fazer?',
      'Avisar o cliente na hora, registrar e pedir autorização antes de qualquer serviço',
      ['Trocar a peça sem avisar, porque é segurança', 'Ignorar, pois não foi a queixa dele', 'Anotar e falar só na entrega'],
      'Segurança se avisa na hora, mas serviço só com autorização do cliente.'),
    q('n05', 'triagem-1', 'Por que separar a triagem do diagnóstico completo?',
      'Para dar ao cliente uma primeira leitura rápida e só depois aprofundar com teste e medição',
      ['Para cobrar duas vezes pelo mesmo serviço', 'Porque diagnóstico completo não é necessário', 'Para o cliente esperar mais tempo'],
      'Triagem organiza a entrada; diagnóstico confirma a causa com prova antes do orçamento fechado.'),
  ],
  'motor-cambio': [
    q('n06', 'motor-1', 'Motor com consumo de óleo alto e fumaça azulada no escapamento indica o quê?',
      'Óleo sendo queimado na câmara: anéis, retentores de válvula ou desgaste interno',
      ['Combustível de má qualidade apenas', 'Radiador entupido', 'Bateria fraca'],
      'Fumaça azul é óleo queimando; a causa exata pede teste de compressão e inspeção.'),
    q('n07', 'motor-2', 'Antes de condenar um motor por baixa compressão, qual cuidado é essencial?',
      'Repetir a medição com o motor na temperatura e no procedimento corretos, e comparar os cilindros',
      ['Trocar o óleo e medir de novo no dia seguinte', 'Medir um cilindro só e decidir', 'Acelerar o motor durante a medição'],
      'Procedimento errado gera número errado; compressão se mede padronizada e comparando cilindros.'),
    q('n08', 'motor-2', 'Superaquecimento repetido pode causar qual dano grave no motor?',
      'Empenamento do cabeçote e queima da junta',
      ['Desgaste dos pneus dianteiros', 'Falha no ar-condicionado apenas', 'Queima das lâmpadas do farol'],
      'Calor excessivo deforma o cabeçote e rompe a junta, misturando água e óleo.'),
    q('n09', 'cambio-1', 'Câmbio manual com dificuldade de engatar todas as marchas, com o carro parado, sugere primeiro verificar o quê?',
      'O acionamento da embreagem: ela pode não estar desacoplando por completo',
      ['O nível do fluido de freio', 'O alinhamento da direção', 'A pressão dos pneus'],
      'Se a embreagem não desacopla, o câmbio continua girando e as marchas não entram.'),
    q('n10', 'cambio-2', 'Câmbio automático patinando (rotação sobe e o carro não anda) pede qual primeira atitude?',
      'Verificar nível e estado do fluido e ler falhas antes de abrir o câmbio',
      ['Trocar o câmbio direto por outro', 'Completar com qualquer óleo de motor', 'Ajustar o cabo do acelerador e entregar'],
      'Fluido baixo ou degradado causa patinação; nível, estado e códigos vêm antes da abertura.'),
  ],
  'execucao': [
    q('n11', 'exec-1', 'Antes de começar o serviço aprovado, o que o técnico deve conferir?',
      'Se as peças certas estão na bancada e se o serviço aprovado é o que está na ordem',
      ['Se o cliente já pagou tudo adiantado', 'Se há outro carro esperando vaga', 'Se o rádio da oficina está ligado'],
      'Peça errada ou serviço diferente do aprovado gera retrabalho e prejuízo.'),
    q('n12', 'exec-1', 'Durante a execução aparece outro defeito não aprovado. Qual é a atitude correta?',
      'Parar naquele ponto, registrar com foto e pedir nova autorização ao cliente',
      ['Consertar logo e cobrar depois', 'Esconder o defeito para não atrasar', 'Trocar a peça e não anotar nada'],
      'Serviço extra só com autorização; foto e registro dão confiança ao cliente.'),
    q('n13', 'exec-2', 'Por que etiquetar a peça velha retirada do carro?',
      'Para provar ao cliente o que foi trocado e permitir conferência na entrega',
      ['Para vender a peça velha depois', 'Para enfeitar a bancada', 'Não há motivo, é perda de tempo'],
      'Peça velha etiquetada é prova do serviço e evita discussão na entrega.'),
    q('n14', 'exec-2', 'Óleo usado, bateria velha e pneu trocado devem ir para onde?',
      'Para a coleta e o descarte corretos de cada material, nunca para o lixo comum',
      ['Para a caçamba da rua', 'Para o quintal da oficina', 'De volta para o porta-malas do cliente, sem avisar'],
      'Cada resíduo tem destino certo: óleo para coletor, bateria para distribuidor, pneu para coleta.'),
    q('n15', 'exec-1', 'Ao terminar o serviço, antes da entrega, o que fecha a execução?',
      'Testar o carro, conferir o que foi feito e registrar o resultado na ordem de serviço',
      ['Lavar o carro e entregar direto', 'Apagar os códigos e entregar', 'Guardar as ferramentas e chamar o cliente'],
      'Teste final e registro confirmam que a queixa foi resolvida.'),
  ],
  'gestao': [
    q('n16', 'gestao-1', 'Um serviço foi vendido por R$ 500 e custou R$ 350 entre peças e mão de obra. Qual foi a sobra?',
      'R$ 150',
      ['R$ 850', 'R$ 50', 'R$ 350'],
      'Sobra é preço menos custo: 500 menos 350 igual a 150.'),
    q('n17', 'gestao-1', 'Por que separar o dinheiro da oficina do dinheiro pessoal?',
      'Para saber se a oficina dá lucro de verdade e não gastar o que é do negócio',
      ['Para pagar menos imposto automaticamente', 'Não precisa separar se a oficina é pequena', 'Para o banco não ver o saldo'],
      'Misturar as contas esconde prejuízo e quebra o caixa da oficina.'),
    q('n18', 'gestao-2', 'O que é fluxo de caixa, em palavras simples?',
      'O controle do dinheiro que entra e sai, com as datas de cada um',
      ['O lucro do ano inteiro somado', 'A lista de peças do estoque', 'O valor total dos carros na oficina'],
      'Fluxo de caixa mostra se haverá dinheiro na data de pagar cada conta.'),
    q('n19', 'gestao-2', 'A oficina vendeu bem no mês, mas ficou sem dinheiro para pagar o fornecedor. O que provavelmente aconteceu?',
      'Vendeu a prazo e o dinheiro ainda não entrou, mas a conta venceu antes',
      ['Vendeu demais e isso sempre quebra a oficina', 'O fornecedor cobrou duas vezes com certeza', 'Lucro alto sempre significa caixa cheio'],
      'Venda a prazo não é dinheiro em caixa; prazo de recebimento e de pagamento precisam combinar.'),
    q('n20', 'gestao-3', 'Qual hábito simples ajuda a precificar um serviço sem prejuízo?',
      'Somar peça, tempo de mão de obra e uma margem antes de passar o preço',
      ['Copiar o preço da oficina vizinha', 'Cobrar só o valor da peça', 'Passar o preço de cabeça, na hora'],
      'Preço certo cobre custo de peça, tempo de trabalho e margem para a oficina viver.'),
  ],
  // Seção Entrega/fechar o caso do curso completo. A chave mantém o
  // nome antigo para a nota já tirada continuar mapeada; as questões
  // são das lições que ficaram (eletrica-5 duplicava prova-2 e saiu).
  'eletrica-injecao-scanner:2': [
    q('n31', 'eletrica-6', 'Ao fechar o caso, o registro mais importante é qual?',
      'A causa confirmada e o que realmente resolveu',
      ['A primeira suspeita', 'O código apagado', 'A peça mais cara trocada'],
      'É a causa real que alimenta a memória e as lições.'),
    q('n32', 'eletrica-6', 'Se o carro voltar com o mesmo defeito, o que fazer no sistema?',
      'Marcar o retorno para pesar no próximo diagnóstico',
      ['Esconder para não manchar o placar', 'Trocar outra peça sem testar', 'Cobrar de novo sem registrar'],
      'Retorno registrado mostra onde o método falhou.'),
    q('n33', 'entrega-1', 'Na entrega, o cliente deve conferir o quê com a oficina?',
      'O que foi feito, a peça velha ou o destino dela e a garantia combinada',
      ['Só o valor final', 'A cor do carro lavado', 'Nada, entrega rápida é melhor'],
      'Entrega conferida item a item evita discussão depois.'),
    q('n34', 'entrega-1', 'Garantia bem explicada na entrega inclui o quê?',
      'O que está coberto, por quanto tempo e o que observar nos primeiros dias',
      ['Promessa de que nunca mais quebra', 'Só a palavra do balcão', 'Desconto na próxima troca de óleo'],
      'Garantia clara e registrada é parte da confiança.'),
    q('n35', 'entrega-1', 'Pós-venda simples que traz o cliente de volta é qual?',
      'Mensagem de conferência, retorno registrado e revisão lembrada na hora certa',
      ['Ligar cobrando serviço novo toda semana', 'Esperar o cliente lembrar sozinho', 'Só postar nas redes sociais'],
      'Pós-venda registrado fecha o ciclo e gera a próxima visita.'),
  ],
};

/** Prova final do curso completo: 10 questões, nota mínima 60. */
export const NEW_FINAL_EXAM: ExamQuestion[] = [
  q('n21', 'recep-1', 'Na recepção, qual registro protege oficina e cliente desde a chegada do carro?',
      'Ordem de serviço com queixa, quilometragem, estado do carro e fotos de entrada',
      ['Só o nome e o telefone do cliente', 'Apenas o valor combinado de boca', 'Nenhum, confiança basta'],
      'Registro de entrada evita discussão sobre avaria, queixa e o que foi combinado.'),
  q('n22', 'triagem-1', 'Na triagem, o cliente relata barulho "às vezes". Qual é a melhor conduta?',
      'Perguntar quando o barulho aparece e tentar reproduzir a condição antes de orçar',
      ['Orçar a troca de todas as peças de suspensão', 'Dizer que barulho intermitente não tem conserto', 'Trocar a peça mais barata primeiro'],
      'Defeito intermitente pede reproduzir a condição; sem isso, o orçamento é chute.'),
  q('n23', 'eletrica-1', 'Um componente recebe tensão bem menor que a da bateria, com o circuito ligado. Isso indica o quê?',
      'Queda de tensão no caminho: cabo, fusível, relé, conector ou massa com resistência',
      ['Componente necessariamente queimado', 'Bateria carregada demais', 'Scanner precisando de atualização'],
      'Resistência no caminho rouba tensão antes de ela chegar ao componente.'),
  q('n24', 'eletrica-3', 'O scanner mostra um código de falha de sensor. Qual é o passo correto?',
      'Usar o código como pista e testar o circuito e o sensor antes de trocar a peça',
      ['Trocar o sensor indicado e apagar o código', 'Apagar o código e entregar o carro', 'Trocar o módulo de injeção'],
      'Código aponta o circuito ou a condição fora do esperado, não a peça culpada.'),
  q('n25', 'freios-1', 'Pedal de freio baixo e esponjoso, com nível de fluido normal, sugere verificar primeiro o quê?',
      'Ar no sistema hidráulico ou vazamento interno, começando pela inspeção e sangria correta',
      ['A pressão dos pneus', 'O alinhamento das rodas', 'A bateria do carro'],
      'Pedal esponjoso é sinal clássico de ar ou falha hidráulica; freio é segurança, não se entrega assim.'),
  q('n26', 'susp-2', 'Após trocar peças da suspensão ou da direção, o que deve ser feito antes da entrega?',
      'Conferir aperto, fazer o alinhamento quando necessário e testar o carro',
      ['Entregar direto, o carro se ajeita sozinho', 'Só calibrar os pneus', 'Apagar a luz do painel'],
      'Peça nova muda a geometria; alinhamento e teste fecham o serviço com segurança.'),
  q('n27', 'motor-1', 'Motor falhando em um cilindro só: qual sequência evita troca de peça no chute?',
      'Testar vela, bobina/cabo e compressão daquele cilindro, comparando com os outros',
      ['Trocar todas as velas e bobinas de uma vez', 'Trocar o motor completo', 'Limpar o tanque de combustível primeiro'],
      'Comparar o cilindro ruim com os bons isola se é ignição, injeção ou compressão.'),
  q('n28', 'prova-1', 'O que é a "prova da peça" antes de condenar um componente?',
      'Medir, testar ou fotografar o defeito, mostrando a evidência ao cliente',
      ['A opinião do técnico mais antigo', 'O preço da peça nova', 'A quantidade de peças iguais no estoque'],
      'Condenar com medição, foto ou teste gera confiança e evita troca desnecessária.'),
  q('n29', 'exec-2', 'Na execução, a peça velha retirada e os resíduos do serviço devem ser tratados como?',
      'Peça velha etiquetada para mostrar ao cliente e resíduos enviados ao descarte correto',
      ['Tudo jogado no lixo comum na hora', 'Peça velha vendida sem avisar o cliente', 'Resíduos guardados no fundo da oficina'],
      'Prova do serviço para o cliente e destino certo para cada resíduo.'),
  q('n30', 'gestao-2', 'A oficina faturou R$ 10.000 no mês e gastou R$ 8.500. Qual foi o resultado do mês?',
      'Sobraram R$ 1.500',
      ['Sobraram R$ 18.500', 'Faltaram R$ 1.500', 'Sobraram R$ 8.500'],
      'Resultado é o que entrou menos o que saiu: 10.000 menos 8.500 igual a 1.500.'),
];
