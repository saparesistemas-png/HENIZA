/**
 * Avaliações novas do curso completo único da Universidade OficIA.
 * Gabarito somente no servidor. Cada seção tem prova de 5 questões
 * (nota mínima 60 = 3 certas); prova final de 10 questões
 * (nota mínima 60 = 6 certas). Questão errada aponta a lição
 * para revisar. Curso livre de qualificação.
 */

export type FinalGroup = 'integrativa' | 'comercial' | 'moderna' | 'moderna-seguranca' | 'sistemas';
export type ExamQuestion = {
  id: string; lessonId: string; stem: string;
  options: string[]; correctIndex: number; explanation: string;
  /** Só na prova final do OficIA: estrato do sorteio (nunca vai ao cliente). */
  finalGroup?: FinalGroup;
};

const q = (
  id: string, lessonId: string, stem: string, correct: string,
  wrong: [string, string, string], explanation: string, finalGroup?: FinalGroup
): ExamQuestion => {
  const opts = [correct, ...wrong];
  const rot = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  const options = [...opts.slice(rot), ...opts.slice(0, rot)];
  return { id, lessonId: `curso:${lessonId}`, stem, options,
    correctIndex: (4 - rot) % 4, explanation, ...(finalGroup ? { finalGroup } : {}) };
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

/** Prova final do curso completo: banco de 26 questões, sorteia 10
 *  estratificadas (6 integrativas antigas + 1 comercial/jurídico +
 *  2 de elétrica moderna, 1 de segurança obrigatória + 1 de sistemas
 *  e operação), nota mínima 60. As 10 primeiras são as integrativas
 *  originais; depois vêm 4 buracos antigos e 12 das seções novas. */
const FINAL_INTEGRATIVAS_ORIGINAIS: ExamQuestion[] = [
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

/** 4 buracos antigos da final: serviço de freios, aprovação do
 *  cliente, entrega e vídeo — seções que a final original não cobria. */
const FINAL_BURACOS_ANTIGOS: ExamQuestion[] = [
  q('n36', 'freios-3', 'Pastilha e disco novos montados, mas o freio voltou com ruído e pedal irregular. Qual fechamento de serviço faltou conferir?',
    'Limpeza do cubo, pinos deslizantes livres e lubrificados, torque de roda, assentamento e teste de pedal/rua registrado',
    ['Só trocar também as pastilhas traseiras', 'Completar o fluido até a boca e entregar', 'Apagar a luz do painel e liberar'],
    'Freio silencioso e firme nasce da montagem completa e do teste registrado, não só da peça nova.', 'integrativa'),
  q('n37', 'prova-4', 'No link do cliente, ele aprova o serviço no celular. Durante a execução aparece um item novo, fora do aprovado. Qual é a conduta certa?',
    'Registrar a prova do item novo e pedir nova aprovação antes de executar e cobrar',
    ['Executar e somar na conta, porque ele já aprovou uma vez', 'Esconder o item para não atrasar a entrega', 'Trocar a peça e avisar só se ele reclamar'],
    'Aprovação vale para o que foi mostrado com prova, preço separado e prazo; item novo pede nova aprovação.', 'integrativa'),
  q('n38', 'entrega-1', 'Na entrega, o cliente recusa um serviço de segurança recomendado e quer levar o carro assim mesmo. O que fecha a entrega com proteção para os dois lados?',
    'Conferir o que foi feito, mostrar a peça velha ou o destino dela, explicar a garantia e registrar a recomendação recusada com aceite do cliente',
    ['Entregar sem falar do risco para não criar conflito', 'Reter o carro até ele aprovar o serviço', 'Anotar a recusa só de memória, sem registro'],
    'Entrega conferida, garantia clara e recusa registrada: o cliente decide sabendo o risco e a oficina prova o que recomendou.', 'integrativa'),
  q('n39', 'recep-4', 'Um vídeo de 40 segundos do serviço foi gravado mostrando a placa do cliente e só a peça nova na caixa. O que o roteiro certo mostraria?',
    'Gancho, sintoma, a prova na tela (medição, folga ou peça no fim), a peça velha e a chamada — com placa escondida e consentimento',
    ['Preço gritado e a fachada da oficina', 'O documento do carro para dar credibilidade', 'Só o resultado final, sem mostrar defeito nenhum'],
    'Vídeo que vende confiança mostra a prova do serviço e protege a privacidade do cliente.', 'integrativa'),
];

/** 12 questões das seções novas: 4 comercial/jurídico, 5 elétrica
 *  moderna (2 de segurança) e 3 sistemas/operação. */
const FINAL_SECOES_NOVAS: ExamQuestion[] = [
  q('n40', 'comercial-1', 'O termo da oficina diz "garantia de 30 dias" e o cliente volta no dia 58 com vazamento do serviço executado. Qual é a leitura correta?',
    'Serviço e peça duráveis têm piso legal de 90 dias no CDC; termo menor que a lei não reduz esse prazo',
    ['Passou dos 30 dias do termo, a oficina não deve nada', 'Garantia só vale se o cliente tiver pago à vista', 'O prazo legal é de 7 dias para qualquer serviço'],
    'Garantia legal de produto/serviço durável é de 90 dias; a contratual pode ampliar, nunca baixar o piso.', 'comercial'),
  q('n41', 'comercial-2', 'Qual pacote de documentos prova um serviço bem fechado, do orçamento à entrega?',
    'Orçamento prévio discriminado e aprovado, ordem de serviço com diagnóstico, registro das peças aplicadas, nota fiscal e termo de garantia/entrega',
    ['Só o comprovante do Pix', 'Só a nota fiscal, sem orçamento nem ordem de serviço', 'Uma foto do carro pronto no WhatsApp'],
    'Documento é a memória da oficina: orçamento aprovado, execução registrada, nota e garantia se amarram.', 'comercial'),
  q('n42', 'comercial-3', 'Dois mecânicos produtivos, jornada de 8 horas e aproveitamento produtivo medido de 75%. Quantas horas vendáveis cabem no dia?',
    '12 horas vendáveis',
    ['16 horas vendáveis', '8 horas vendáveis', '20 horas vendáveis'],
    'Capacidade é hora vendável: 2 × 8h × 75% = 12h. Agendar 15h de serviço nesse dia já nasce atrasado.', 'comercial'),
  q('n43', 'comercial-5', 'A oficina quer encher a agenda com revisão preventiva usando a base de clientes. Qual caminho respeita o cliente e a LGPD?',
    'Follow-up com quem já é cliente, com base legal, mensagem útil e opção clara de sair — sem comprar lista de telefones',
    ['Comprar uma lista de números e disparar promoção para todos', 'Mandar mensagem todo dia até o cliente responder', 'Usar os dados de um cliente para abordar os contatos dele'],
    'Follow-up bom lembra a revisão na hora certa e respeita consentimento e opt-out; lista comprada é spam e risco legal.', 'comercial'),
  q('n44', 'moderna-1', 'Um híbrido entra para serviço comum e há cabo laranja perto do ponto de apoio do elevador. Qual é a conduta correta nesta formação?',
    'Parar, conferir o ponto de apoio no manual e só seguir fora do sistema de alta tensão; se exigir tocar nele, encaminhar para profissional habilitado',
    ['Desconectar o cabo laranja com luva comum e seguir', 'Medir a tensão do cabo com multímetro comum para confirmar', 'Cobrir o cabo com um pano e apoiar a sapata sobre ele'],
    'Alta tensão aqui é reconhecer, parar e encaminhar: nunca tocar nem medir cabo laranja sem habilitação e procedimento.', 'moderna-seguranca'),
  q('n45', 'moderna-8', 'Em um motor de injeção direta (GDI), a pressão do rail real está abaixo da desejada. O que nunca se faz para confirmar?',
    'Abrir conexão de alta pressão ou medir com manômetro comum; lê-se desejado × real no scanner e segue-se o procedimento do manual',
    ['Ler os dados desejado e real no scanner', 'Conferir alimentação e comando da bomba de baixa', 'Procurar código de falha e condição em que aparece'],
    'Rail de GDI trabalha com pressão altíssima: abrir conexão sem despressurização e procedimento é risco grave.', 'moderna-seguranca'),
  q('n46', 'moderna-2', 'O painel acende ABS, direção elétrica e câmbio juntos, com vários códigos U de comunicação. A interpretação mais provável é qual?',
    'Um ponto comum de alimentação, massa ou rede interrompeu a comunicação entre módulos',
    ['Três módulos quebraram ao mesmo tempo', 'O painel deve ser trocado primeiro', 'Falta de combustível gerando códigos'],
    'Vários códigos U juntos apontam causa comum; trocar módulo por código U é o erro que a lição combate.', 'moderna'),
  q('n47', 'moderna-5', 'Carro start-stop recebeu bateria comum no lugar da AGM especificada e o sistema parou de atuar. Qual é a correção?',
    'Instalar a tecnologia especificada (AGM/EFB) e registrar/codificar a troca quando o modelo exige',
    ['Desligar o start-stop no scanner e entregar', 'Aumentar a tensão do alternador para compensar', 'Trocar o motor de partida'],
    'Start-stop exige a bateria especificada e, em muitos modelos, o registro da troca para a carga inteligente trabalhar certo.', 'moderna'),
  q('n48', 'moderna-7', 'Em um flex, o ajuste de combustível de longo prazo (LTFT) está em +24% em marcha lenta e cai para +6% em rotação sustentada. A hipótese principal é qual?',
    'Entrada falsa de ar, que pesa mais em marcha lenta',
    ['Bomba de combustível fraca sob carga', 'Sonda lambda necessariamente morta', 'Combustível com octanagem alta demais'],
    'Trim alto na lenta que melhora com rotação denuncia ar não medido entrando; confirma-se com teste antes de trocar peça.', 'moderna'),
  q('n49', 'sistemas-1', 'Troca de pastilha traseira com freio de estacionamento elétrico (EPB), sem scanner compatível na oficina. O que fazer?',
    'Parar: sem modo de serviço confirmado, não forçar o êmbolo; providenciar scanner ou encaminhar',
    ['Forçar o êmbolo girando com alicate', 'Ligar 12 V direto no motor da pinça', 'Empurrar o êmbolo como em pinça comum'],
    'Regra de parada do EPB: forçar destrói a pinça. Modo de serviço por scanner é pré-requisito do serviço.', 'sistemas'),
  q('n50', 'sistemas-4', 'Um CVT patina, com fluido muito escuro e limalha. Vender só a troca de fluido como cura é o quê?',
    'Promessa sem prova: fluido com limalha indica desgaste interno e pede diagnóstico antes de qualquer promessa',
    ['O procedimento correto em todo CVT', 'Certo, desde que o fluido seja o mais caro', 'Certo, se apagar os códigos depois'],
    'Fluido novo não reconstrói correia e polias desgastadas; limalha é prova de desgaste que muda a conversa com o cliente.', 'sistemas'),
  q('n51', 'sistemas-6', 'Dois dias após a entrega (D+2), no contato de pós-venda, o cliente relata um ruído novo. Qual é a conduta certa?',
    'Acolher, registrar o relato, agendar a conferência e tratar como possível retorno — sem culpar o cliente nem esconder o caso',
    ['Dizer que ruído novo não tem relação com o serviço, sem olhar', 'Esperar o cliente voltar por conta própria', 'Cobrar um diagnóstico novo antes de ouvir o relato'],
    'Pós-venda D+2 existe para pegar o retorno cedo: registro e conferência protegem o cliente e a reputação da oficina.', 'sistemas'),
];

/** Banco final completo do OficIA: 26 questões (14 integrativas +
 *  4 comercial + 5 moderna + 3 sistemas). O sorteio estratificado
 *  mora em courseExams.ts; aqui só o banco com gabarito no servidor. */
export const NEW_FINAL_EXAM: ExamQuestion[] = [
  ...FINAL_INTEGRATIVAS_ORIGINAIS.map((x) => ({ ...x, finalGroup: 'integrativa' as FinalGroup })),
  ...FINAL_BURACOS_ANTIGOS,
  ...FINAL_SECOES_NOVAS,
];
