// HENIZA EDUCA — Fase 2 (auditoria dos doutores): elétrica moderna e injeção flex
// Curso livre de aperfeiçoamento em método/processo de oficina.
// Frota brasileira 2015–2026. Valores são referência geral de bancada:
// conferir sempre o manual do modelo/ano antes de condenar peça.
// Alta tensão (híbrido/EV): esta lição ensina só reconhecer, parar e
// encaminhar para profissional habilitado. Nenhum procedimento de alta
// tensão é ensinado aqui.

export type Lesson = {
  id: string;
  title: string;
  minutes: number;
  body: string[];
  checklist: string[];
};

export type Deep = {
  symptoms: [string, string][];
  causes: string[];
  dontSwap: string;
  tests: [string, string, string][];
  mistakes: string[];
  safety: string[];
  tools: string[];
  caseStudy: string;
  practice: string;
  practiceMinutes: number;
  summary: string;
  glossary: [string, string][];
};

export type ExamQuestion = {
  id: string;
  q: string;
  options: [string, string, string, string];
  answer: number;
  explain: string;
};

export const modernaLessons: Lesson[] = [
  {
    id: "moderna-1",
    title: "Segurança como módulo: elevador, EPI, alta tensão e airbag — reconhecer e parar",
    minutes: 25,
    body: [
      "Objetivo desta lição: antes de qualquer diagnóstico, você sabe montar o carro no elevador com segurança, escolher o EPI, reconhecer um sistema de alta tensão de híbrido/elétrico e um sistema de airbag — e sabe a regra de parada: reconheceu, parou, encaminhou. Segurança não é aviso no rodapé; é a primeira etapa do serviço.",
      "Elevador: confira a capacidade escrita na placa do equipamento e o peso do carro. SUV, picape e carro elétrico pesam mais do que parecem. Só levante nos pontos de apoio indicados pelo fabricante do veículo — longarina, travessa ou ponto reforçado, nunca assoalho, tanque, linha de freio ou bateria de tração. Braço e sapata têm de assentar por inteiro no ponto, sem calço improvisado de madeira ou tijolo.",
      "Procedimento que não muda: posicione o carro centrado, freio de estacionamento acionado e câmbio em P ou engatado conforme o manual. Ajuste os braços, levante só alguns centímetros e pare. Balance o carro com a mão e confira cada sapata. Só então suba até a altura de trabalho e baixe um pouco até as travas mecânicas engatarem — quem segura o carro é a trava, não o óleo hidráulico. Nunca trabalhe sob carro sustentado só por macaco ou só pelo hidráulico do elevador.",
      "Antes de subir, olhe o entorno: piso firme e nivelado, área livre, ninguém dentro do carro, ninguém embaixo durante a subida. Ao retirar uma roda, um câmbio ou um conjunto pesado, o centro de gravidade muda: use suporte de câmbio/motor e reavalie o equilíbrio. Se o carro balançar, descer torto ou a sapata escorregar, baixe tudo e recomece — não tente corrigir no alto.",
      "EPI mínimo de bancada: óculos de proteção para qualquer trabalho com fluido, mola, esmeril ou ar comprimido; luva adequada à tarefa (nitrílica para óleo e combustível, couro para solda e rebarba, nunca luva solta perto de peça girando); calçado fechado de segurança; protetor auricular em impacto e esmeril. Cabelo preso, sem corrente, anel ou manga solta perto de correia e ventoinha. Ventoinha elétrica pode ligar sozinha com o motor quente ou a chave ligada: trate como peça viva.",
      "Alta tensão em híbrido e elétrico: a bateria de tração trabalha com tensão capaz de matar — em muitos modelos, bem acima de 100 V em corrente contínua, e o sistema pode energizar sem o motor a combustão girando e sem barulho. Sinais de reconhecimento: cabos e conectores na cor laranja, etiquetas de advertência de alta tensão, bateria de tração grande sob o assoalho ou no porta-malas, emblemas Hybrid/EV e inversor com cabos laranja. Híbrido leve de 48 V também exige respeito: nem todo cabo perigoso é laranja e 48 V já pode causar arco e queimadura grave.",
      "Regra de parada da alta tensão, sem exceção neste curso: viu cabo laranja, etiqueta de alta tensão ou bateria de tração no caminho do serviço? Pare. Não toque, não desconecte, não meça, não fure, não corte, não tente desligar o sistema por conta própria e não use multímetro comum nem lâmpada de teste nesses circuitos. Isole a área, avise o responsável e encaminhe para profissional com treinamento, EPI isolante e procedimento do fabricante. Serviço comum de 12 V, freio ou suspensão em híbrido só continua se estiver fora do sistema de alta tensão e o manual permitir — na dúvida, pare e pergunte antes, não depois.",
      "Airbag e pré-tensionador de cinto são explosivos controlados: podem disparar com impacto, eletricidade estática ou medição errada. Nunca meça resistência do detonador com multímetro, nunca aplique tensão ou lâmpada de teste no circuito do airbag e nunca trabalhe de frente para a bolsa com o sistema energizado. Serviço em volante, coluna, painel, banco ou cinto com airbag só com o procedimento do manual do modelo: desligamento da bateria de 12 V quando indicado, tempo de espera para descarga do capacitor (varia por modelo — confira o manual, não chute minutos) e profissional treinado.",
      "A cinta do volante (clock spring) merece atenção: ao mexer em caixa de direção ou coluna, trave o volante na posição reta e não gire a coluna solta, ou a cinta rompe e a luz do airbag acende com defeito novo criado na oficina. Airbag retirado se guarda com a tampa voltada para cima, longe de calor e de gente, e nunca se testa disparando. Se a luz do airbag está acesa, o sistema pode estar inoperante: registre, avise o cliente por escrito e não apague código para esconder defeito.",
      "Feche o ciclo: segurança se registra. Anote no serviço o que foi reconhecido (híbrido/EV, airbag, ponto de apoio usado), o que foi parado e para quem foi encaminhado. Parar um serviço perigoso não é fraqueza nem atraso: é o procedimento correto, e o cliente deve ouvir isso com clareza — o que dá para fazer aqui com segurança, o que exige especialista e por quê.",
    ],
    checklist: [
      "Capacidade do elevador conferida contra o peso do carro",
      "Pontos de apoio do fabricante localizados antes de levantar",
      "Levantou poucos centímetros, balançou, conferiu as 4 sapatas",
      "Travas mecânicas engatadas antes de entrar embaixo",
      "EPI da tarefa vestido; nada solto perto de peça girando",
      "Procurou cabo laranja/etiqueta de alta tensão antes de começar",
      "Reconheceu alta tensão: parou, isolou, encaminhou — sem tocar",
      "Airbag: sem medição no detonador, volante travado, manual seguido",
      "Parada/encaminhamento registrados e cliente avisado",
    ],
  },
  {
    id: "moderna-2",
    title: "Rede CAN e comunicação entre módulos: o carro que não conversa",
    minutes: 30,
    body: [
      "Objetivo: diante de luzes acesas no painel, scanner que não entra ou código de comunicação (códigos U), você separa defeito de alimentação, de fiação da rede e de módulo — sem trocar central por chute. Na frota 2015–2026, motor, câmbio, ABS, airbag, painel, direção elétrica e carroceria conversam o tempo todo; um defeito de comunicação derruba funções que parecem não ter relação.",
      "A rede CAN é um par de fios trançados: CAN-H e CAN-L. Os módulos falam colocando sinais opostos nos dois fios ao mesmo tempo; o trançado protege contra ruído. Em repouso, como referência geral, os dois fios ficam perto de 2,5 V; na comunicação, o CAN-H sobe e o CAN-L desce em espelho. Nas extremidades da rede existem resistores de terminação de 120 Ω; medindo entre CAN-H e CAN-L com o sistema desligado e sem energia, o valor típico de referência é perto de 60 Ω (dois resistores de 120 Ω em paralelo). Confira o esquema do modelo: há redes de velocidades diferentes e nem toda medição vale para todo carro.",
      "Sintoma clássico de rede: vários códigos U em módulos diferentes, painel com luzes de ABS, direção e câmbio juntas, marcador que cai, partida que não autoriza. Isso raramente é vários módulos quebrados ao mesmo tempo: é um ponto comum — alimentação, massa, um conector com água, chicote roçado na lataria, um módulo em curto derrubando a rede inteira ou terminação alterada.",
      "Método, na ordem: primeiro bateria e alimentação. Tensão baixa e massa ruim geram código de comunicação em carro bom. Meça tensão da bateria, queda de tensão nos cabos principais e alimentação/massa do módulo que não comunica, com o circuito trabalhando. Massa de referência de sensor/módulo deve ficar perto de zero — como referência geral, até cerca de 0,05–0,1 V sob carga; 0,3 V em massa de módulo já é defeito, não tolerância.",
      "Segundo: o scanner não entra em nada? Confira o conector OBD: alimentação de 12 V, massas e estado dos pinos (pino aberto ou empurrado é comum após uso de adaptador barato). Terceiro: entra em alguns módulos e não em outros? Anote exatamente quem responde e quem não responde; esse mapa aponta o trecho da rede ou o gateway. Muitos carros têm gateway (central de rede) separando redes; defeito ou falta de alimentação dele isola um grupo inteiro de módulos.",
      "Quarto: inspeção física antes de eletrônica fina. Conector com verdete, água no assoalho ou na caixa de fusíveis, chicote roçado em suporte, reparo anterior com emenda malfeita, acessório instalado cortando fio da rede (alarme, rastreador, multimídia). Acessório mal instalado é causa frequente de rede que cai intermitente e de dreno de bateria.",
      "Testes de rede com segurança: resistência entre CAN-H e CAN-L só com sistema desligado, conforme o manual — nunca meça resistência em circuito energizado. Tensão de repouso e forma de onda no osciloscópio mostram se a rede está falando, travada em nível alto/baixo ou com ruído. Curto de CAN-H ou CAN-L com massa ou com 12 V se procura por trecho, desconectando ramais/módulos um a um com o procedimento do manual e observando quando a rede volta. Nunca aplique 12 V nem faça ponte nos fios da rede para testar.",
      "Não troque módulo por código U. Código U diz quem deixou de ouvir quem — ele aponta a conversa que faltou, não a peça culpada. Módulo novo ainda pode exigir programação, codificação e pareamento com imobilizador; trocar sem provar alimentação, massa e rede é comprar defeito novo. Prove primeiro: o módulo tem alimentação e massa bons sob carga? A rede chega até ele com sinal são? Só depois condene o módulo.",
      "Registre o mapa de comunicação, os códigos antes de apagar, as tensões medidas e o trecho isolado. Apagar código sem registrar destrói a melhor pista do defeito intermitente.",
    ],
    checklist: [
      "Códigos U registrados antes de apagar qualquer coisa",
      "Bateria, cabos e massas principais medidos sob carga",
      "Mapa feito: quais módulos respondem e quais não",
      "OBD conferido: alimentação, massas, pinos",
      "Conectores e chicotes inspecionados (água, verdete, roçado)",
      "Acessórios instalados (alarme/rastreador) considerados",
      "Resistência da rede medida só desligada, conforme manual",
      "Alimentação e massa do módulo provadas antes de condená-lo",
    ],
  },
  {
    id: "moderna-3",
    title: "Imobilizador, chave presencial e SGW: por que o carro não autoriza a partida",
    minutes: 25,
    body: [
      "Objetivo: separar defeito de chave, de leitura da chave, de pareamento entre módulos e de bloqueio de acesso por SGW — sem prometer desbloqueio que a oficina não pode fazer e sem contornar sistema de segurança. Imobilizador é sistema antifurto: ele foi feito para não deixar o carro pegar sem a chave certa.",
      "Como funciona, em resumo: a chave carrega um transponder (chip) com código. Ao girar a chave ou apertar o botão de partida, uma antena ao redor do cilindro ou no interior do carro lê esse código; a central de carroceria/BCM confere e autoriza a central do motor a liberar injeção e ignição. Se algo não bate — chave não cadastrada, antena defeituosa, BCM ou ECU trocados sem pareamento — o sintoma típico é: motor gira mas não pega, ou nem gira, com luz de cadeado/chave piscando no painel.",
      "Chave presencial (keyless) soma outra camada: o carro procura a chave por rádio para destravar a porta e autorizar o botão de partida. Bateria da chave fraca é a causa número um de reclamação: o carro não reconhece, pede para encostar a chave no botão ou em local indicado no manual (leitura de reserva) e volta a funcionar. Trocar a bateria da chave e testar com a chave reserva resolve e diagnostica muita coisa antes de qualquer desmontagem.",
      "Método de diagnóstico: primeiro, a outra chave. Se a reserva funciona, o defeito está na primeira chave. Segundo, bateria da chave e tensão da bateria do carro. Terceiro, leitura de códigos de imobilizador/carroceria no scanner e estado da autorização (chave reconhecida ou não, partida liberada ou bloqueada). Quarto, antena e seu conector/chicote. Só depois pense em BCM/ECU — e lembre que esses módulos são pareados entre si e com as chaves: peça de desmanche sem procedimento de programação não resolve e pode travar o carro.",
      "SGW (Security Gateway) é um porteiro eletrônico presente em vários modelos recentes, conhecido na linha Fiat/Jeep/Ram e adotado em outras marcas com nomes próprios. Ele deixa ler códigos e dados, mas bloqueia funções de escrita e teste ativo pelo conector OBD — apagar certos códigos, comandar atuador, codificar — para quem não tem ferramenta e conta autorizada pelo fabricante. Scanner que lê mas não comanda nem apaga nesse carro pode não estar quebrado: pode ser o SGW trabalhando como projetado.",
      "O que fazer diante de SGW: use ferramenta com acesso autorizado e conta válida quando o serviço exigir escrita, ou encaminhe para quem tem. Não instale nem recomende dispositivo para contornar o gateway, não corte chicote para acessar a rede por trás dele e não prometa prazo de serviço que depende de acesso que a oficina não tem. Explique ao cliente antes: leitura e diagnóstico aqui; codificação/programação pode exigir acesso autorizado e tempo adicional.",
      "Limites legais e de método: cadastrar chave nova exige prova de propriedade do veículo e procedimento legítimo; guarde registro de quem pediu e do documento apresentado. Nunca clone ou cadastre chave para terceiro sem essa comprovação. E nunca troque conjunto ECU+BCM+chave por chute: além de caro, pode criar incompatibilidade com painel, câmbio e demais módulos da rede.",
      "Registre: qual chave foi testada, bateria da chave trocada ou não, códigos lidos, estado da autorização e se houve bloqueio de SGW. Esse registro protege a oficina e acelera o próximo passo.",
    ],
    checklist: [
      "Testou com a chave reserva antes de desmontar",
      "Bateria da chave e bateria do carro conferidas",
      "Luz de imobilizador e códigos lidos e registrados",
      "Estado da autorização conferido no scanner",
      "Antena/conector inspecionados antes de condenar módulo",
      "SGW considerado quando lê mas não escreve/comanda",
      "Sem contorno de gateway nem cadastro sem prova de propriedade",
      "Cliente avisado sobre limite de acesso/programação",
    ],
  },
  {
    id: "moderna-4",
    title: "Osciloscópio na prática: rotação, injetor e bobina sem chute",
    minutes: 35,
    body: [
      "Objetivo: usar o osciloscópio como instrumento de decisão em três sinais do dia a dia — rotação (CKP), comando de injetor e primário de bobina — comparando forma de onda, não só número no multímetro. Multímetro diz quanto; osciloscópio diz como e quando. Defeito intermitente e sensor que falha só quente aparecem na forma de onda.",
      "Base mínima: o osciloscópio desenha tensão ao longo do tempo. Dois ajustes mandam: escala vertical (volts por divisão) e base de tempo (segundos por divisão), mais o disparo (trigger), que congela a imagem no mesmo ponto de cada ciclo. Massa da ponta curta e em ponto de massa bom do motor; ponta longa enrolada capta ruído e inventa defeito. Use backprobe (agulha por trás do conector) em vez de furar isolação do fio; furo vira entrada de água e defeito futuro.",
      "Sensor de rotação indutivo: gera sinal alternado cuja amplitude cresce com a rotação; na partida, como referência geral, pode ser da ordem de fração de volt a alguns volts, subindo com o giro. A roda fônica tem uma falha de dentes que marca a referência do virabrequim: no desenho, aparece um espaço maior e regular uma vez por volta. Sensor Hall: entrega onda quadrada entre perto de 0 V e a tensão de alimentação/referência, com amplitude quase constante em qualquer rotação. Saber qual tipo é o do carro muda o que é normal — confira o manual/esquema.",
      "O que procurar no CKP: dentes faltando ou deformados (roda fônica empenada, sensor afastado, limalha na ponta), falha que some e volta (conector, chicote roçado), amplitude baixa na partida (distância do sensor, rotação de partida lenta por bateria fraca). Compare CKP com o sensor de fase do comando quando houver dúvida de sincronismo: a relação entre os dois desenhos mostra correia/corrente fora de ponto sem desmontar — sempre conferindo com a referência do modelo.",
      "Injetor (injeção indireta): no fio de comando, o desenho típico mostra tensão de bateria em repouso, queda para perto de 0 V durante o tempo de injeção e um pico de tensão ao desligar. O tempo em que o sinal fica embaixo é o tempo de injeção comandado. Com pinça de corrente, vê-se a rampa de subida da corrente; injetor com bobina alterada ou travado muda essa rampa. Compare cilindros entre si: o diferente aponta o caminho. Injeção direta trabalha com tensões e correntes de comando diferentes e sistema de alta pressão de combustível — trate pela lição de turbo/GDI e pelo manual, não por analogia.",
      "Bobina, primário: o comando carrega a bobina (dwell) e corta; no corte nasce o pico que gera a faísca. Forma de onda e, melhor, corrente do primário com pinça mostram bobina que não carrega, comando fraco ou tempo de carga errado. Cuidado: o pico do primário pode passar de centenas de volts — use ponta e escala adequadas. Secundário (cabo de vela) só com adaptador próprio de captação; nunca encoste ponta comum em circuito de alta tensão de ignição.",
      "Método de comparação é o coração da lição: capture o cilindro bom e o suspeito nas mesmas condições (mesma rotação, mesma temperatura, mesma escala) e compare. Capture também durante a falha: defeito que só aparece quente ou sob carga pede captura em movimento, com ajudante dirigindo e você só observando o equipamento — nunca dirija olhando tela.",
      "Limites: osciloscópio não mede alta tensão de híbrido/EV neste curso — cabo laranja continua sendo regra de parada. Não conecte massa do osciloscópio em ponto que não seja massa do veículo e confira se o equipamento é isolado ou ligado à rede elétrica, conforme o manual do instrumento.",
      "Registre a captura (foto da tela) com escala, rotação e condição do teste. Forma de onda sem escala anotada não prova nada depois.",
    ],
    checklist: [
      "Escala vertical, base de tempo e trigger ajustados e anotados",
      "Massa da ponta curta em ponto de massa bom",
      "Backprobe usado; isolação do fio preservada",
      "Tipo do sensor conferido (indutivo ou Hall) antes de julgar",
      "Cilindro bom comparado com o suspeito na mesma condição",
      "Captura feita durante a falha, não só em marcha lenta boa",
      "Ponta/escala adequadas ao pico do primário da bobina",
      "Nada de osciloscópio em alta tensão de híbrido/EV",
    ],
  },
];

modernaLessons.push(
  {
    id: "moderna-5",
    title: "Carga inteligente, start-stop, AGM/IBS e dreno parasita",
    minutes: 30,
    body: [
      "Objetivo: não condenar alternador e bateria bons em carro moderno e encontrar o consumo que mata a bateria parado. Em boa parte da frota 2015–2026, quem manda na carga é a central: ela sobe e desce a tensão do alternador conforme necessidade, temperatura e estado da bateria. A faixa fixa antiga de 13,8–14,4 V não é mais régua universal.",
      "Carga inteligente: em cruzeiro com bateria cheia, a tensão pode ficar perto de 12,5–13 V como referência geral; em desaceleração ou com bateria descarregada, pode subir para 14,5–15 V ou mais, conforme o modelo. Medir 12,8 V com motor ligado, sozinho, não condena alternador. O teste correto combina: tensão e corrente de carga, comando da central no scanner, estado de carga e saúde da bateria e queda de tensão nos cabos sob carga. Confira sempre a estratégia no manual do modelo.",
      "Start-stop exige bateria apropriada: AGM ou EFB, conforme especificação do fabricante. Bateria comum em carro start-stop dura pouco e desliga o sistema. Na troca, respeite tecnologia, capacidade e corrente de partida especificadas; alguns modelos exigem registrar/codificar a bateria nova na central para a estratégia de carga reconhecer a troca. Pular o registro pode manter carga errada e encurtar a vida da bateria nova.",
      "IBS (sensor inteligente de bateria) é o sensor no borne, geralmente no negativo, que mede corrente, tensão e temperatura da bateria e informa a central. Consequências práticas: não ligue o negativo do carregador/auxiliar direto no borne quando o manual manda usar ponto de massa do veículo — a corrente precisa passar pelo sensor para ser contada. Conector do IBS solto, oxidado ou sensor danificado gera start-stop inoperante, luz de bateria e carga errada com alternador bom.",
      "Start-stop que não desliga o motor nem sempre é defeito: ele é inibido por bateria com carga baixa, ar-condicionado exigindo, motor frio, porta/cinto, volante virado, regeneração e outras condições do manual. Antes de condenar peça, leia no scanner o motivo da inibição quando disponível e o estado de carga da bateria.",
      "Dreno parasita é o consumo com o carro desligado e trancado que descarrega a bateria em horas ou dias. Método: bateria carregada e testada primeiro (bateria no fim da vida imita dreno). Depois, meça a corrente de repouso com pinça amperimétrica de corrente contínua adequada ou multímetro em série, sem acordar o carro: chave longe, portas fechadas/trancadas conforme o procedimento, e espera até os módulos dormirem — pode levar de minutos a dezenas de minutos, conforme o modelo. Como referência geral, repouso sadio costuma ficar na casa de dezenas de miliampères; valor exato, só o manual do modelo diz.",
      "Achou consumo alto após o sono dos módulos? Localize o circuito sem acordar o carro: medir a queda de tensão sobre cada fusível (milivolts) indica qual circuito está consumindo, sem retirar fusível e sem despertar módulos. Retirar fusível um a um pode acordar a rede e esconder o defeito — se for retirar, saiba que cada retirada muda o estado do teste. Causas comuns: módulo que não dorme, acessório instalado (rastreador, alarme, multimídia), relé colado, luz de porta-malas/porta acesa, alternador com fuga por diodo.",
      "Ripple de alternador: diodo defeituoso deixa ondulação de corrente alternada sobre a tensão contínua e pode gerar ruído, luz de bateria e até dreno. Osciloscópio ou função adequada do testador mostra a ondulação; compare com a referência do fabricante. E teste de bateria de verdade inclui capacidade/partida (CCA medido por testador) e estado de carga — tensão de repouso sozinha não aprova bateria.",
      "Registre: tecnologia e especificação da bateria instalada, registro/codificação feito ou não, estado de carga, corrente de repouso após o sono e circuito localizado. Dreno parasita sem número e sem tempo de espera anotados vira opinião.",
    ],
    checklist: [
      "Estratégia de carga do modelo considerada antes de julgar tensão",
      "Bateria testada: estado de carga, saúde/CCA, especificação correta",
      "AGM/EFB respeitada em start-stop; registro da troca verificado",
      "IBS e seu conector inspecionados; auxiliar ligado no ponto certo",
      "Motivo de inibição do start-stop lido antes de condenar peça",
      "Corrente de repouso medida só após os módulos dormirem",
      "Circuito do dreno localizado por queda nos fusíveis",
      "Números e tempo de espera registrados",
    ],
  },
  {
    id: "moderna-6",
    title: "TPMS: pressão dos pneus monitorada sem trocar sensor à toa",
    minutes: 20,
    body: [
      "Objetivo: diagnosticar luz de pressão de pneu separando pneu realmente baixo, sensor defeituoso, reaprendizado pendente e sistema indireto — e entregar o carro com pressão da etiqueta, não do palpite.",
      "Dois sistemas: TPMS direto tem sensor dentro de cada roda, com bateria selada, medindo pressão (e muitas vezes temperatura) e transmitindo por rádio para o carro; TPMS indireto não tem sensor na roda e infere pneu murcho pela rotação diferente no ABS. Saber qual é o do carro muda tudo: no indireto, calibrar os pneus e comandar a calibração/reinício conforme o manual resolve a maioria dos casos; no direto, pode haver sensor morto, ID não cadastrado ou receptor com defeito.",
      "Luz acesa fixa, em geral, indica pressão baixa em um ou mais pneus. Luz piscando ao ligar e depois fixa costuma indicar defeito do sistema (sensor sem comunicação, por exemplo). Confira o significado exato no manual do modelo — e comece sempre pelo básico: meça os quatro pneus a frio com manômetro confiável e compare com a etiqueta da porta/tampa, não com a pressão máxima escrita no pneu. Não esqueça o estepe quando ele também tem sensor.",
      "Sensor direto tem bateria interna não substituível, com vida útil de anos; sensor velho para de transmitir e se troca o conjunto. Antes de trocar, leia os sensores com ferramenta ativadora/leitora de TPMS: ID, pressão, temperatura e estado da bateria quando disponível. Sensor que responde à ferramenta mas não aparece no carro aponta reaprendizado/ID ou receptor; sensor que não responde à ferramenta, com a roda na posição certa, aponta o próprio sensor.",
      "Rodízio de pneus, troca de roda ou de sensor pode exigir reaprendizado das posições/IDs, por procedimento do manual ou por scanner. Pular essa etapa gera luz acesa com pneus calibrados e cliente voltando. Na montagem, respeite torque da porca do sensor e kit de reparo da válvula (vedação, núcleo, tampa) conforme o fabricante: vazamento lento pela válvula imita pneu furado e derruba a pressão em dias.",
      "Cuidado na desmontagem do pneu: a ferramenta pode quebrar o sensor se a roda for trabalhada na posição errada. Localize o sensor (geralmente junto à válvula) antes de descolar o talão. E nunca entregue o carro com luz de TPMS acesa sem avisar e registrar: pressão baixa afeta frenagem, estabilidade e desgaste, e apagar a luz sem corrigir a causa é esconder defeito de segurança.",
      "Registre pressões medidas a frio, pressão da etiqueta, IDs lidos, sensor trocado ou reaprendizado feito e luz apagada após teste. Pressão se mede a frio; pneu quente marca mais e mascara pneu baixo.",
    ],
    checklist: [
      "Identificou se o TPMS é direto ou indireto",
      "Quatro pneus medidos a frio contra a etiqueta da porta",
      "Estepe com sensor conferido quando aplicável",
      "Significado da luz (fixa/piscando) conferido no manual",
      "Sensores lidos com ferramenta antes de trocar",
      "Reaprendizado de posições/IDs feito após rodízio/troca",
      "Torque do sensor e kit da válvula respeitados",
      "Pressões e IDs registrados; cliente avisado se luz persistir",
    ],
  },
  {
    id: "moderna-7",
    title: "Injeção flex: trims, lambda, aprendizagem de AF e partida a frio",
    minutes: 35,
    body: [
      "Objetivo: diagnosticar o flex brasileiro pelo dado — correção de combustível (trims), lambda, aprendizagem da proporção de álcool (AF) e partida a frio — em vez de trocar sonda, bico e vela por código de mistura. Flex é a frota real: etanol e gasolina em qualquer proporção exigem que a central descubra o que está no tanque.",
      "Lambda é a relação entre o ar real e o ar ideal para queimar o combustível por completo. Lambda 1 é a mistura estequiométrica — e vale para gasolina, etanol ou mistura dos dois; o que muda é a quantidade de combustível injetado para atingir lambda 1. Etanol precisa de bem mais volume injetado que gasolina para o mesmo ar. A sonda lambda pré-catalisador informa à central se a mistura está rica ou pobre, e a central corrige o tempo de injeção o tempo todo.",
      "Trims são essa correção em porcentagem. Correção de curto prazo (STFT) reage na hora; a de longo prazo (LTFT) é o aprendizado gravado. Como referência geral, trims perto de zero indicam sistema equilibrado; correções persistentes acima de cerca de ±10% merecem atenção e acima de ±20–25% indicam defeito a investigar — limites exatos variam por modelo, confira o manual. Trim positivo alto: a central está adicionando combustível porque enxerga mistura pobre (entrada falsa de ar, pressão de combustível baixa, bico sujo, AF aprendido errado). Trim negativo alto: está retirando combustível porque enxerga mistura rica (válvula do canister travada aberta, bico vazando, pressão alta, AF errado).",
      "Aprendizagem de AF: ao abastecer, a central percebe a mudança pelo comportamento da sonda e reaprende a proporção de álcool, ajustando injeção e partida. Esse aprendizado precisa de condições de rodagem conforme o fabricante; abastecer e desligar a bateria, trocar combustível radicalmente e rodar só poucos metros, ou defeito de sonda/pressão durante o aprendizado podem gravar AF errado. Resultado clássico: carro que pega mal de manhã, falha, consome demais ou acende luz de injeção depois de abastecer ou de trocar a bateria.",
      "Partida a frio no etanol é o teste mais duro do sistema. Modelos com reservatório de partida a frio injetam gasolina na partida; reservatório vazio, gasolina velha, bomba/solenoide do sistema ou mangueira ressecada geram o clássico não pega de manhã no etanol e pega depois que esquenta. Modelos com aquecimento de bicos/combustível dependem desse aquecimento funcionando. Some a isso vela desgastada, bobina fraca, pressão de combustível baixa e AF errado — e a manhã fria vira diagnóstico completo, não troca de peça única.",
      "Método: leia códigos e dados antes de apagar. Anote STFT/LTFT em marcha lenta e em rotação sustentada: trim que melhora com rotação aponta entrada falsa de ar (vácuo); trim que piora sob carga aponta falta de combustível (pressão, vazão, bico). Confira AF aprendido e compare com o combustível que o cliente diz ter abastecido. Meça pressão e vazão de combustível conforme o manual. Teste a sonda pela resposta (oscilação/controle), não pela idade. Confira canister: válvula de purga travada aberta enriquece e pode até dificultar partida após abastecer.",
      "Não troque sonda por código de mistura rica/pobre: na maioria das vezes a sonda está relatando a verdade sobre outro defeito. Não desligue a bateria para apagar aprendizado sem registrar antes — você apaga a pista e pode piorar a partida. Após corrigir a causa, siga o procedimento de reaprendizado do fabricante e confirme trims voltando para perto de zero e partida a frio no dia seguinte, quando possível.",
      "Segurança: sistema de combustível é inflamável e pressurizado. Alivie pressão e trabalhe sem fonte de ignição, conforme o manual; injeção direta tem pressão muito maior e tratamento próprio na lição seguinte. Registre combustível no tanque, AF lido, trims nas duas condições e pressão medida.",
    ],
    checklist: [
      "Códigos, AF aprendido e trims registrados antes de apagar",
      "Trims lidos em marcha lenta e em rotação sustentada",
      "Combustível real comparado com o AF aprendido",
      "Pressão/vazão de combustível medidas conforme o manual",
      "Sonda testada pela resposta, não trocada por código",
      "Canister/purga e entrada falsa de ar verificados",
      "Reservatório de partida a frio/aquecimento conferidos",
      "Reaprendizado do fabricante feito e trims reconfirmados",
    ],
  },
  {
    id: "moderna-8",
    title: "Turbo e injeção direta: introdução segura, sem abrir o que não deve",
    minutes: 30,
    body: [
      "Objetivo: reconhecer o conjunto turbo + injeção direta (GDI) da frota atual, diagnosticar o básico por dado de scanner e inspeção externa — e saber onde parar. Linha de alta pressão de combustível e turbo quente não são lugar de improviso: aqui se aprende o mapa e o limite.",
      "Turbo usa os gases de escapamento para girar uma turbina que comprime o ar de admissão; mais ar permite mais combustível e mais torque em motor pequeno. A pressão de sobrealimentação (boost) é controlada pela central via válvula wastegate (ou geometria variável em alguns diesel). Intercooler resfria o ar comprimido. Vazamento em mangueira, abraçadeira ou intercooler derruba o boost e gera código de pressão baixa, perda de força e assobio diferente.",
      "Injeção direta injeta combustível dentro do cilindro, com bomba de alta pressão acionada pelo motor e rail pressurizado a valores muito acima do sistema indireto — dezenas a centenas de bar, conforme o modelo. Regra de segurança: nunca abra conexão de alta pressão, nunca teste com manômetro comum e nunca procure vazamento com a mão em sistema pressurizado. Combustível em alta pressão pode penetrar a pele e causar lesão grave. Serviço nesse circuito só com procedimento, ferramenta e despressurização do manual, por profissional treinado.",
      "Diagnóstico seguro começa no scanner: pressão de boost desejada contra a real, pressão do rail desejada contra a real, trims, códigos e dados congelados. Boost real abaixo do desejado sob carga aponta vazamento de admissão, wastegate, turbo, sensor de pressão ou restrição; rail abaixo do desejado aponta alimentação de baixa pressão, bomba de alta, sensor ou vazamento interno — sempre separando com teste, não com troca. Pressão desejada e real andando juntas indicam que o sistema está controlando; o defeito pode estar em outro lugar.",
      "Inspeção externa que resolve muito: mangueiras de admissão e intercooler rachadas ou soltas, abraçadeiras, óleo em excesso no circuito de admissão, respiro do motor (PCV) entupido ou travado gerando pressão no cárter, vazamento de óleo nas linhas do turbo, filtro de ar obstruído. Turbo se avalia com motor desligado e frio, pelo manual: folga excessiva do eixo, pá danificada e óleo onde não deve. Nunca acelere o motor para ouvir turbo com mangueira solta perto de peça girando, e nunca toque em turbo ou escapamento quente — queimadura grave é rápida e silenciosa.",
      "Óleo é vida do turbo e do GDI: especificação e troca no prazo do fabricante. Óleo errado ou vencido forma borra, desgasta o mancal do turbo e agrava carbonização. GDI também carboniza as válvulas de admissão ao longo do tempo, porque o combustível não lava a válvula como na injeção indireta: sintoma é falha em marcha lenta e perda de rendimento que não aparece como defeito elétrico. Pré-ignição em baixa rotação e alta carga (LSPI) em motor turbo pequeno é fenômeno sério ligado a óleo, combustível e calibração — código de falha de combustão nesse motor não se apaga e devolve; investiga-se.",
      "Não troque turbo por código de boost baixo sem provar vazamento, comando da wastegate e sensores. Não troque bomba de alta por código de pressão sem provar alimentação de baixa e leitura do sensor. E não prometa limpeza de carbonização ou reparo de alta pressão se a oficina não tem procedimento e ferramenta: diagnostique, registre os dados desejado contra real e encaminhe o que passar do limite seguro.",
      "Registre boost e rail desejados e reais sob a condição da falha, inspeção externa feita e nível/especificação do óleo. Dado comparativo é o que separa diagnóstico de opinião nesse conjunto.",
    ],
    checklist: [
      "Boost desejado x real e rail desejado x real registrados",
      "Mangueiras, abraçadeiras e intercooler inspecionados",
      "PCV/respiro e filtro de ar verificados",
      "Óleo: nível, especificação e prazo conferidos",
      "Turbo avaliado só desligado e frio, pelo manual",
      "Nenhuma conexão de alta pressão aberta sem procedimento",
      "Carbonização/LSPI considerados sem apagar código e devolver",
      "Limite seguro respeitado: diagnosticou e encaminhou o restante",
    ],
  },
);

export const modernaDeep: Record<string, Deep> = {
  "moderna-1": {
    symptoms: [
      ["Carro balança ao subir no elevador", "Sapata fora do ponto de apoio, braço mal ajustado ou centro de gravidade deslocado; baixe e recomece"],
      ["Cliente pede serviço em híbrido com cabo laranja no caminho", "Alta tensão reconhecida: regra de parada e encaminhamento, sem tocar"],
      ["Luz do airbag acesa após mexer na direção", "Cinta do volante possivelmente rompida ou conector do sistema; não apague para esconder"],
      ["Ventoinha liga sozinha com motor desligado", "Comando elétrico normal em muitos modelos; trate como peça viva e desligue conforme o manual"],
    ],
    causes: [
      "Ponto de apoio errado ou sapata apoiada em assoalho/tanque",
      "Capacidade do elevador menor que o peso do veículo",
      "Trabalhar sob o carro só no hidráulico, sem trava mecânica",
      "Desconhecer cabo laranja e etiqueta de alta tensão",
      "Girar coluna de direção solta e romper a cinta do volante",
      "Medir detonador de airbag com multímetro",
    ],
    dontSwap: "Não troque peça nenhuma para resolver risco de segurança. Segurança se resolve com procedimento: ponto de apoio certo, trava engatada, EPI, parada diante de alta tensão/airbag e encaminhamento. Peça nova não corrige elevador mal montado nem autoriza tocar em cabo laranja.",
    tests: [
      ["Teste de balanço a poucos centímetros do chão", "Carro firme, 4 sapatas assentadas nos pontos do fabricante", "Se balançar ou escorregar: baixe tudo, reposicione e repita; não suba assim"],
      ["Inspeção visual de alta tensão antes do serviço", "Identificar cabo laranja, etiquetas, bateria de tração e emblemas Hybrid/EV", "Reconheceu: pare, isole a área, avise o responsável e encaminhe; sem medição nem desconexão"],
      ["Conferência do sistema de airbag pelo scanner e inspeção", "Códigos lidos e registrados; nenhum teste elétrico no detonador", "Defeito presente: registre, avise o cliente por escrito e siga o manual/profissional treinado"],
    ],
    mistakes: [
      "Levantar pelo assoalho ou pela bateria de tração",
      "Entrar embaixo confiando só no hidráulico do elevador",
      "Achar que híbrido desligado e silencioso está sem energia",
      "Tentar desligar sistema de alta tensão sem treinamento e procedimento",
      "Apagar luz de airbag para entregar o carro sem avisar",
      "Usar luva solta perto de correia e ventoinha",
    ],
    safety: [
      "Travas mecânicas engatadas antes de qualquer pessoa entrar embaixo",
      "Alta tensão: reconhecer, parar, isolar e encaminhar — nenhum procedimento além disso neste curso",
      "Airbag: nunca medir resistência do detonador nem aplicar tensão no circuito",
      "Esperar o tempo de descarga do capacitor indicado no manual do modelo",
      "Óculos, luva adequada à tarefa e calçado de segurança sempre",
    ],
    tools: ["Elevador com placa de capacidade legível", "Manual do veículo (pontos de apoio e procedimentos)", "EPI: óculos, luvas por tarefa, calçado de segurança", "Scanner para leitura de códigos de airbag", "Suporte de motor/câmbio"],
    caseStudy: "Caso ilustrativo (não é caso real da rede): um híbrido entra para troca de pastilha. Ao levantar, o mecânico vê cabo laranja passando perto do ponto onde apoiaria a sapata. Ele para, baixa o carro, confere o ponto de apoio no manual e reposiciona fora do caminho do cabo. O serviço de freio segue sem tocar no sistema de alta tensão, e a parada fica registrada na ordem de serviço.",
    practice: "Em um carro no elevador (ou simulando a montagem com o instrutor): localize os pontos de apoio no manual, monte os braços, levante poucos centímetros, faça o teste de balanço, suba e engate as travas. Depois, em fotos ou em um híbrido presente sem tocar em nada, aponte cabo laranja, etiquetas e bateria de tração e diga em voz alta a regra de parada. Registre os dois exercícios.",
    practiceMinutes: 40,
    summary: "Segurança é a primeira etapa: elevador nos pontos certos com trava mecânica, EPI por tarefa, alta tensão reconhecida e intocada, airbag sem medição no detonador e cinta do volante protegida. Reconheceu o risco, parou e encaminhou: isso é procedimento correto, não atraso.",
    glossary: [
      ["Alta tensão (HV)", "Sistema de tração de híbrido/elétrico com tensão capaz de matar; cabos geralmente laranja"],
      ["Regra de parada", "Reconhecer o risco, parar o serviço, isolar e encaminhar para profissional habilitado"],
      ["Cinta do volante", "Clock spring: fita que mantém contato elétrico do airbag/comandos com o volante girando"],
      ["Trava mecânica", "Bloqueio físico do elevador que sustenta o carro sem depender do hidráulico"],
    ],
  },
  "moderna-2": {
    symptoms: [
      ["Painel acende ABS, direção e câmbio juntos", "Ponto comum de rede/alimentação, não três módulos quebrados"],
      ["Scanner não entra em nenhum módulo", "Alimentação/massa do OBD, bateria baixa ou rede derrubada"],
      ["Vários códigos U em módulos diferentes", "Conversa interrompida: fiação, conector, gateway ou módulo em curto"],
      ["Marcadores caem e voltam andando", "Intermitência de rede: conector, chicote roçado ou acessório instalado"],
    ],
    causes: [
      "Bateria fraca ou massa principal com queda de tensão",
      "Conector com água/verdete ou pino aberto no OBD",
      "Chicote da rede roçado em lataria ou suporte",
      "Alarme/rastreador/multimídia cortando fio da rede",
      "Gateway sem alimentação ou defeituoso isolando um grupo de módulos",
      "Um módulo em curto derrubando a rede inteira",
    ],
    dontSwap: "Não troque módulo por código U. O código diz quem deixou de ouvir quem, não quem quebrou. Antes de condenar qualquer central, prove alimentação e massa sob carga e sinal de rede chegando até ela.",
    tests: [
      ["Mapa de comunicação no scanner", "Lista clara de módulos que respondem e que não respondem", "Grupo inteiro fora aponta gateway/trecho; um só fora aponta alimentação/massa dele"],
      ["Alimentação e massa do módulo sob carga", "Alimentação perto da tensão da bateria e massa perto de 0 V (referência: até ~0,05–0,1 V)", "Queda alta: corrija cabo/massa/conector antes de pensar em módulo"],
      ["Resistência entre CAN-H e CAN-L, sistema desligado", "Perto de 60 Ω como referência geral (dois terminadores de 120 Ω), conforme o esquema", "Muito alto: circuito aberto/terminador faltando; muito baixo: curto entre os fios ou módulo em curto"],
      ["Forma de onda CAN-H/CAN-L no osciloscópio", "Sinais em espelho ao redor de ~2,5 V em repouso, conforme o modelo", "Travado alto/baixo ou sem espelho: curto, módulo derrubando a rede ou fiação"],
    ],
    mistakes: [
      "Apagar códigos U antes de registrar o mapa de comunicação",
      "Medir resistência em rede energizada",
      "Aplicar 12 V ou fazer ponte nos fios CAN para testar",
      "Trocar central sem provar alimentação, massa e rede",
      "Ignorar acessório instalado cortando a rede",
      "Aceitar massa de módulo com 0,3 V como normal",
    ],
    safety: [
      "Desconecte módulos/ramais só com o procedimento do manual",
      "Nunca aplique tensão externa nos fios da rede",
      "Em híbrido/EV, rede de comunicação não autoriza tocar em alta tensão: cabo laranja continua proibido",
    ],
    tools: ["Scanner com leitura de todos os módulos", "Multímetro", "Osciloscópio", "Esquema elétrico do modelo", "Backprobe"],
    caseStudy: "Caso ilustrativo (não é caso real da rede): um hatch 2019 acende ABS e direção juntos e o scanner não entra no ABS. Bateria e massas boas; o mapa mostra ABS e direção fora, motor e painel dentro. Inspeção encontra conector do ABS com verdete e um pino recuado. Limpeza, reparo do terminal e vedação restabelecem a comunicação sem trocar módulo nenhum.",
    practice: "Em um carro disponível: registre os códigos, monte o mapa de módulos que respondem, meça alimentação e massa de um módulo sob carga e, com o sistema desligado e conforme o manual, meça a resistência entre CAN-H e CAN-L no ponto indicado. Anote valores e compare com a referência geral, dizendo o que cada resultado decidiria.",
    practiceMinutes: 45,
    summary: "Código U é conversa que faltou, não peça condenada. Bateria e massa primeiro, mapa de quem responde, OBD e conectores inspecionados, rede medida desligada e em forma de onda. Módulo só se condena com alimentação, massa e rede provados.",
    glossary: [
      ["CAN-H / CAN-L", "Par de fios trançados da rede; sinais opostos em espelho"],
      ["Código U", "Código de comunicação: um módulo deixou de ouvir outro"],
      ["Terminação", "Resistores de 120 Ω nas extremidades da rede; juntos medem ~60 Ω"],
      ["Gateway", "Central que interliga redes diferentes do veículo"],
    ],
  },
  "moderna-3": {
    symptoms: [
      ["Motor gira mas não pega, luz de cadeado piscando", "Imobilizador não autorizou: chave, antena ou pareamento"],
      ["Botão de partida não reconhece a chave", "Bateria da chave fraca é a primeira suspeita"],
      ["Scanner lê códigos mas não comanda nem apaga", "Possível bloqueio de SGW a escrita/teste ativo"],
      ["Funcionava com uma chave e não com a outra", "Defeito na chave que falha, não no carro"],
    ],
    causes: [
      "Bateria da chave presencial fraca ou chave danificada",
      "Chave não cadastrada ou transponder defeituoso",
      "Antena de leitura ou seu conector/chicote",
      "BCM/ECU trocados sem pareamento e programação",
      "SGW bloqueando escrita para ferramenta sem acesso autorizado",
      "Bateria do carro fraca gerando falha de autorização",
    ],
    dontSwap: "Não troque ECU, BCM ou conjunto de módulos por chute: são pareados entre si e com as chaves, e peça sem programação pode travar o carro. Não contorne SGW nem cadastre chave sem prova de propriedade.",
    tests: [
      ["Teste com a chave reserva", "Carro autoriza e pega com a reserva", "Defeito está na primeira chave; não desmonte o carro"],
      ["Bateria da chave e leitura de reserva no botão/local do manual", "Reconhecimento volta ao encostar a chave", "Troque a bateria da chave e reteste presencial"],
      ["Estado da autorização no scanner", "Chave reconhecida ou não; partida liberada ou bloqueada, com códigos", "Não reconhecida com duas chaves boas: antena, BCM e pareamento, nessa ordem"],
      ["Teste de escrita/comando com ferramenta autorizada", "Função liberada com acesso válido; bloqueada sem ele em carro com SGW", "Bloqueio confirmado: use acesso autorizado ou encaminhe; não contorne"],
    ],
    mistakes: [
      "Desmontar coluna antes de testar a chave reserva e sua bateria",
      "Prometer codificação sem ter acesso autorizado ao SGW",
      "Instalar dispositivo para contornar gateway",
      "Cadastrar chave sem documento de propriedade",
      "Comprar módulo de desmanche achando que é só plugar",
    ],
    safety: [
      "Imobilizador e SGW são sistemas antifurto: não contornar, não cortar chicote para acessar rede",
      "Cadastro de chave só com prova de propriedade registrada",
      "Airbag da coluna/volante: serviço só pelo procedimento do manual",
    ],
    tools: ["Scanner com acesso a carroceria/imobilizador", "Baterias de chave dos tipos comuns", "Multímetro", "Ferramenta/conta autorizada quando o serviço exige escrita", "Manual do proprietário (leitura de reserva da chave)"],
    caseStudy: "Caso ilustrativo (não é caso real da rede): um SUV com chave presencial não autoriza a partida de manhã. A chave reserva funciona na hora. A bateria da chave principal estava fraca; trocada, o reconhecimento voltou. O mesmo carro, em outro serviço, lia códigos mas não aceitava teste ativo: era o SGW, e a codificação foi feita com ferramenta de acesso autorizado, com o cliente avisado antes.",
    practice: "Simule o roteiro completo em um carro com chave presencial: teste as duas chaves, confira a bateria da chave, localize no manual o ponto de leitura de reserva e leia no scanner o estado da autorização e os códigos de carroceria. Registre cada resultado e a decisão que ele tomaria.",
    practiceMinutes: 30,
    summary: "Chave reserva e bateria da chave primeiro, estado da autorização no scanner depois, antena e pareamento por último. SGW que bloqueia escrita está funcionando: acesso autorizado ou encaminhamento, nunca contorno.",
    glossary: [
      ["Transponder", "Chip na chave com código lido pela antena do imobilizador"],
      ["BCM", "Central de carroceria que confere a chave e autoriza a partida"],
      ["SGW", "Security Gateway: porteiro que bloqueia escrita/teste ativo sem acesso autorizado"],
      ["Pareamento", "Vínculo programado entre chaves, BCM e ECU; sem ele o carro não autoriza"],
    ],
  },
  "moderna-4": {
    symptoms: [
      ["Motor gira e não pega, sem pulso de injeção", "Sinal de rotação ausente ou deformado a confirmar na forma de onda"],
      ["Falha em um cilindro só sob carga", "Comparar injetor/bobina do cilindro suspeito com um bom"],
      ["Corte intermitente quente", "Captura durante a falha mostra o sinal sumindo"],
      ["Código de sincronismo após troca de correia", "Relação CKP x fase fora da referência do modelo"],
    ],
    causes: [
      "Sensor de rotação afastado, com limalha ou roda fônica danificada",
      "Conector/chicote do CKP com intermitência",
      "Injetor com bobina alterada ou travado",
      "Bobina que não carrega ou comando fraco",
      "Correia/corrente fora de ponto",
      "Bateria fraca derrubando amplitude do sensor indutivo na partida",
    ],
    dontSwap: "Não troque sensor de rotação, injetor ou bobina só por código ou por resistência medida parado. Capture a forma de onda durante a falha e compare com o cilindro/sinal bom antes de condenar.",
    tests: [
      ["CKP na partida e em marcha lenta", "Padrão regular com a falha de dentes uma vez por volta; amplitude conforme o tipo de sensor", "Dente faltando/deformado ou sinal sumindo: sensor, distância, roda fônica ou chicote"],
      ["CKP x sensor de fase", "Relação entre os sinais igual à referência do modelo", "Relação deslocada: sincronismo mecânico a conferir antes de trocar sensor"],
      ["Comando e corrente do injetor, cilindro suspeito x bom", "Tempo de injeção e rampa de corrente semelhantes entre cilindros", "Rampa diferente ou ausente: injetor ou seu circuito, não a central por chute"],
      ["Corrente do primário da bobina com pinça", "Rampa de carga e corte semelhantes entre cilindros", "Não carrega ou carrega diferente: bobina, alimentação ou comando, separados por teste"],
    ],
    mistakes: [
      "Furar isolação do fio em vez de usar backprobe",
      "Massa da ponta longa captando ruído e inventando defeito",
      "Julgar sensor Hall esperando amplitude de indutivo, ou o contrário",
      "Encostar ponta comum em secundário de ignição",
      "Capturar só em marcha lenta boa defeito que só aparece quente/sob carga",
      "Dirigir olhando a tela do osciloscópio",
    ],
    safety: [
      "Ponta e escala adequadas ao pico do primário da bobina",
      "Secundário de ignição só com adaptador próprio de captação",
      "Nunca usar osciloscópio em alta tensão de híbrido/EV neste curso",
      "Captura em movimento com ajudante dirigindo",
    ],
    tools: ["Osciloscópio automotivo", "Pinça de corrente", "Backprobe", "Esquema elétrico e referência de forma de onda do modelo", "Adaptador de secundário (quando aplicável)"],
    caseStudy: "Caso ilustrativo (não é caso real da rede): um sedã falha quente e apaga em cruzamento, sem código firme. O multímetro no CKP marcava valor plausível parado. A captura em movimento, com ajudante dirigindo, mostrou o sinal de rotação sumindo por instantes quando quente. O defeito era o sensor abrindo internamente com temperatura — provado na forma de onda antes da troca.",
    practice: "Capture e fotografe três sinais em um carro disponível: CKP em marcha lenta, comando de um injetor e corrente do primário de uma bobina, anotando escala, rotação e condição. Compare dois cilindros e escreva o que mudaria na forma de onda se cada peça estivesse defeituosa.",
    practiceMinutes: 50,
    summary: "Osciloscópio decide pelo desenho: CKP regular com sua referência, injetor e bobina comparados entre cilindros, captura durante a falha. Escala anotada, backprobe e comparação valem mais que resistência medida parado.",
    glossary: [
      ["Trigger", "Disparo que congela a forma de onda no mesmo ponto de cada ciclo"],
      ["Dwell", "Tempo em que a bobina fica carregando antes do corte que gera a faísca"],
      ["Backprobe", "Medição por trás do conector, sem furar a isolação do fio"],
      ["Sensor indutivo x Hall", "Indutivo gera tensão que cresce com a rotação; Hall entrega onda quadrada de amplitude quase constante"],
    ],
  },
};

Object.assign(modernaDeep, {
  "moderna-5": {
    symptoms: [
      ["Bateria morre depois de dois dias parado", "Dreno parasita ou bateria no fim da vida; teste os dois"],
      ["Start-stop nunca desliga o motor", "Inibição por estado de carga/condições ou IBS; leia o motivo"],
      ["Tensão de carga de 12,8 V em cruzeiro", "Pode ser carga inteligente normal; não condene o alternador só por isso"],
      ["Luz de bateria com alternador novo", "Comando da central, IBS, cabo ou registro da bateria a verificar"],
    ],
    causes: [
      "Módulo que não dorme ou acessório instalado consumindo",
      "Relé colado, luz de porta-malas acesa, fuga por diodo do alternador",
      "Bateria comum instalada em carro start-stop que exige AGM/EFB",
      "IBS desconectado/oxidado ou auxiliar ligado direto no borne",
      "Bateria nova sem registro/codificação quando o modelo exige",
      "Bateria com saúde/CCA baixos imitando dreno",
    ],
    dontSwap: "Não troque alternador por tensão fora da faixa antiga nem bateria por dreno sem medir. Prove estado da bateria, comando de carga, IBS e corrente de repouso após o sono dos módulos antes de condenar qualquer um dos dois.",
    tests: [
      ["Estado de carga e saúde/CCA da bateria", "Dentro da especificação da bateria instalada e da tecnologia exigida (AGM/EFB)", "Saúde baixa: bateria é a causa provável; recarregue e reteste ou substitua pela especificada"],
      ["Tensão/corrente de carga com comando no scanner", "Tensão variando conforme a estratégia do modelo, com corrente de carga coerente", "Sem comando ou sem corrente: circuito de comando, IBS, cabos e só então alternador"],
      ["Corrente de repouso após os módulos dormirem", "Casa de dezenas de miliampères como referência geral; valor exato no manual", "Alto após o sono: localize o circuito pela queda de tensão nos fusíveis"],
      ["Queda de tensão sobre os fusíveis em repouso", "Quase todos em ~0 mV; o circuito consumidor mostra queda mensurável", "Circuito localizado sem acordar o carro: investigue seus consumidores e acessórios"],
    ],
    mistakes: [
      "Medir dreno logo após trancar, com módulos ainda acordados",
      "Retirar fusível um a um acordando a rede e escondendo o defeito",
      "Ligar auxiliar direto no borne negativo ignorando o IBS",
      "Instalar bateria comum em start-stop e não registrar a troca",
      "Aprovar bateria só pela tensão de repouso",
      "Condenar alternador por 12,8 V em cruzeiro com bateria cheia",
    ],
    safety: [
      "Auxiliar de partida e carregador só nos pontos indicados pelo manual",
      "Multímetro em série para dreno exige escala/fusível adequados; pinça CC evita abrir o circuito",
      "Em híbrido/EV, bateria de 12 V não autoriza tocar no sistema de alta tensão",
    ],
    tools: ["Testador de bateria com CCA/estado de saúde", "Pinça amperimétrica de corrente contínua", "Multímetro", "Scanner com dados de carga/IBS/start-stop", "Carregador adequado a AGM/EFB"],
    caseStudy: "Caso ilustrativo (não é caso real da rede): um SUV start-stop descarregava em três dias. Bateria AGM com saúde boa. Após 35 minutos trancado, a corrente de repouso seguia alta; a queda de tensão nos fusíveis apontou o circuito de um rastreador instalado, que nunca dormia. Removido o acessório com autorização do cliente, o repouso voltou à casa de dezenas de miliampères.",
    practice: "Meça a corrente de repouso de um carro disponível: bateria testada antes, carro trancado, chave longe, espera registrada até o sono dos módulos. Anote o valor final e, se estiver alto, localize o circuito pela queda de tensão nos fusíveis sem retirar nenhum. Registre tempo de espera e números.",
    practiceMinutes: 60,
    summary: "Carga moderna é comandada: tensão varia e isso pode ser normal. AGM/EFB e registro da troca importam, IBS conta a corrente, start-stop inibido tem motivo legível e dreno só se mede após o sono, localizando o circuito sem acordar o carro.",
    glossary: [
      ["AGM / EFB", "Tecnologias de bateria exigidas por muitos sistemas start-stop"],
      ["IBS", "Sensor no borne que mede corrente, tensão e temperatura da bateria"],
      ["Dreno parasita", "Consumo com o carro desligado que descarrega a bateria parado"],
      ["CCA", "Corrente de partida a frio; capacidade da bateria de girar o motor"],
      ["Ripple", "Ondulação de corrente alternada sobre a tensão contínua, sinal de diodo defeituoso"],
    ],
  },
  "moderna-6": {
    symptoms: [
      ["Luz de pressão acesa fixa", "Em geral, pneu baixo de verdade; meça os quatro a frio"],
      ["Luz pisca ao ligar e depois fica fixa", "Em geral, defeito do sistema: sensor sem comunicação ou reaprendizado"],
      ["Luz volta dias depois de calibrar", "Vazamento lento: válvula, aro, furo pequeno ou sensor"],
      ["Luz acesa após rodízio com pneus calibrados", "Posições/IDs não reaprendidos"],
    ],
    causes: [
      "Pressão realmente baixa, inclusive estepe com sensor",
      "Bateria do sensor direto no fim da vida",
      "Sensor quebrado na desmontagem do pneu",
      "ID não cadastrado ou posições não reaprendidas após rodízio",
      "Vazamento pela válvula/vedação do sensor",
      "Calibração do sistema indireto não executada após calibrar",
    ],
    dontSwap: "Não troque sensor sem ler os quatro com a ferramenta e medir as pressões a frio. Sensor que responde à ferramenta mas não ao carro é reaprendizado/receptor; luz fixa costuma ser pneu baixo, não sensor morto.",
    tests: [
      ["Pressão dos quatro pneus a frio contra a etiqueta", "Pressão da etiqueta da porta/tampa para a carga do veículo", "Baixo: calibre, procure vazamento e reteste; não apague luz sem corrigir"],
      ["Leitura dos sensores com ferramenta TPMS", "ID, pressão e estado de cada sensor respondendo", "Um sem responder: sensor; todos respondem mas luz persiste: reaprendizado/receptor"],
      ["Reaprendizado de posições/IDs pelo manual/scanner", "Luz apaga após o procedimento e rodagem indicada", "Não aprende: ID incompatível, sensor errado ou defeito de recepção"],
      ["Teste de vazamento lento (água e sabão/válvula)", "Sem bolha em válvula, aro e banda de rodagem", "Bolha localizada: repare a causa e recalibre a frio"],
    ],
    mistakes: [
      "Calibrar pela pressão máxima escrita no pneu",
      "Medir pressão com pneu quente e aprovar pneu baixo",
      "Esquecer o estepe com sensor",
      "Quebrar o sensor descolando o talão na posição errada",
      "Entregar com luz acesa sem avisar nem registrar",
    ],
    safety: [
      "Pressão baixa afeta frenagem e estabilidade: nunca esconda a luz",
      "Torque da porca do sensor e kit de válvula conforme o fabricante",
      "Localize o sensor antes de desmontar o pneu",
    ],
    tools: ["Manômetro confiável calibrado", "Ferramenta leitora/ativadora de TPMS", "Scanner para reaprendizado quando exigido", "Kit de reparo de válvula do sensor", "Torquímetro adequado"],
    caseStudy: "Caso ilustrativo (não é caso real da rede): um sedã voltava toda semana com a luz de pressão. Os quatro pneus estavam na etiqueta, mas o estepe com sensor estava quase vazio. Calibrado o estepe e confirmado o reaprendizado, a luz apagou e não voltou. Nenhum sensor foi trocado.",
    practice: "Em um carro disponível: identifique direto ou indireto, meça os quatro pneus a frio contra a etiqueta, leia os sensores com a ferramenta (ou execute a calibração do indireto pelo manual) e registre pressões, IDs e resultado da luz.",
    practiceMinutes: 30,
    summary: "Meça a frio contra a etiqueta, saiba se é direto ou indireto, leia os sensores antes de trocar e reaprenda posições após rodízio. Luz de TPMS é aviso de segurança, não enfeite para apagar.",
    glossary: [
      ["TPMS direto", "Sensor dentro de cada roda medindo pressão e transmitindo por rádio"],
      ["TPMS indireto", "Infere pneu murcho pela rotação das rodas no ABS, sem sensor na roda"],
      ["Reaprendizado", "Procedimento que ensina ao carro os IDs/posições dos sensores"],
      ["Pressão a frio", "Pressão medida antes de rodar; pneu quente marca mais"],
    ],
  },
  "moderna-7": {
    symptoms: [
      ["Não pega de manhã no etanol, pega depois", "Partida a frio, AF aprendido, vela/bobina ou pressão a separar"],
      ["Falha e luz de injeção após abastecer", "Aprendizagem de AF em curso ou gravada errada; leia trims e AF"],
      ["Consumo alto com trim negativo grande", "Central retirando combustível: canister, bico vazando ou AF errado"],
      ["Trim positivo alto em marcha lenta que melhora acelerando", "Entrada falsa de ar clássica"],
    ],
    causes: [
      "AF aprendido incompatível com o combustível no tanque",
      "Reservatório de partida a frio vazio/com gasolina velha ou aquecimento inoperante",
      "Entrada falsa de ar, pressão/vazão de combustível baixa, bico sujo",
      "Válvula de purga do canister travada aberta",
      "Sonda lenta ou defeituosa contaminando o aprendizado",
      "Vela/bobina fracas aparecendo na partida fria com etanol",
    ],
    dontSwap: "Não troque sonda por código de mistura rica/pobre: ela costuma estar relatando outro defeito. Leia trims nas duas condições, AF aprendido e pressão de combustível antes de trocar qualquer peça da injeção.",
    tests: [
      ["STFT/LTFT em marcha lenta e em rotação sustentada", "Perto de zero como referência geral; ±10% atenção, ±20–25% defeito a investigar", "Melhora com rotação: entrada de ar; piora sob carga: falta de combustível"],
      ["AF aprendido x combustível declarado pelo cliente", "Proporção coerente com o abastecimento recente", "Incoerente: corrija a causa e faça o reaprendizado do fabricante"],
      ["Pressão e vazão de combustível conforme o manual", "Dentro da especificação do modelo em repouso e sob demanda", "Baixa: bomba, filtro, regulador ou alimentação elétrica da bomba"],
      ["Resposta da sonda pré-catalisador", "Oscilação/controle coerentes com a correção da central", "Travada/lenta com trims extremos: teste circuito e só então condene a sonda"],
      ["Partida a frio: reservatório/aquecimento e ignição", "Gasolina nova no reservatório e sistema atuando, ou aquecimento funcionando", "Vazio/velho/inoperante: corrija e confirme na partida fria seguinte"],
    ],
    mistakes: [
      "Desligar a bateria para apagar aprendizado sem registrar AF e trims",
      "Trocar sonda, bico e vela em sequência por código de mistura",
      "Ignorar o reservatório de partida a frio vazio",
      "Abastecer troca radical de combustível e rodar só metros antes de desligar",
      "Apagar código sem reaprendizado e sem confirmar trims",
    ],
    safety: [
      "Combustível é inflamável e pressurizado: alivie pressão e elimine ignição conforme o manual",
      "Injeção direta tem alta pressão e regra própria: não abra o circuito",
      "Gasolina velha do reservatório se descarta como resíduo, não no ralo",
    ],
    tools: ["Scanner com trims, AF e dados de sonda", "Manômetro/medição de pressão e vazão conforme o manual", "Multímetro/osciloscópio para sonda e ignição", "Manual do modelo (reaprendizado de AF)"],
    caseStudy: "Caso ilustrativo (não é caso real da rede): um hatch flex não pegava de manhã após trocar a bateria e abastecer etanol. Trims positivos altos, AF aprendido perto de gasolina e reservatório de partida a frio vazio. Corrigidos o reservatório, a causa dos trims e feito o reaprendizado do fabricante com rodagem adequada, a partida fria normalizou e os trims voltaram para perto de zero.",
    practice: "Em um flex disponível: registre códigos, AF aprendido, STFT/LTFT em marcha lenta e em rotação sustentada, combustível declarado e estado do sistema de partida a frio. Escreva qual causa cada combinação de trim apontaria e qual teste faria em seguida, sem trocar peça.",
    practiceMinutes: 45,
    summary: "Lambda 1 vale para qualquer proporção; quem muda é o volume injetado. Trims contam a história, AF aprendido precisa bater com o tanque, partida a frio tem sistema próprio e sonda se testa pela resposta — não se troca por código.",
    glossary: [
      ["Lambda", "Relação entre ar real e ar ideal; lambda 1 é a mistura estequiométrica"],
      ["STFT / LTFT", "Correções de combustível de curto e longo prazo, em porcentagem"],
      ["AF aprendido", "Proporção de álcool que a central aprendeu estar no tanque"],
      ["Canister", "Filtro de vapores do tanque; sua purga travada enriquece a mistura"],
    ],
  },
  "moderna-8": {
    symptoms: [
      ["Perda de força e código de boost baixo", "Vazamento de admissão, wastegate, sensor ou turbo — separar por dado"],
      ["Assobio diferente sob aceleração", "Mangueira/intercooler vazando é a primeira inspeção"],
      ["Código de pressão do rail baixa", "Alimentação de baixa, bomba de alta ou sensor; não abrir alta pressão"],
      ["Falha em marcha lenta em GDI com quilometragem alta", "Carbonização de válvulas de admissão entre as hipóteses"],
    ],
    causes: [
      "Mangueira de admissão/intercooler rachada ou abraçadeira solta",
      "Wastegate ou seu comando sem atuar como comandado",
      "Sensor de pressão de boost/rail lendo errado",
      "Alimentação de baixa pressão insuficiente para a bomba de alta",
      "Óleo fora de especificação/prazo desgastando turbo e agravando carbonização",
      "PCV entupido gerando pressão no cárter e óleo na admissão",
    ],
    dontSwap: "Não troque turbo por código de boost baixo nem bomba de alta por código de pressão sem comparar desejado contra real e provar vazamento, comando e sensores. E não abra linha de alta pressão para confirmar nada.",
    tests: [
      ["Boost desejado x real sob carga", "Real acompanhando o desejado conforme a estratégia do modelo", "Real abaixo: vazamento, wastegate, turbo ou sensor, nessa ordem de inspeção"],
      ["Pressão do rail desejada x real no scanner", "Real acompanhando a desejada em marcha lenta e sob demanda", "Real abaixo: prove alimentação de baixa e leitura do sensor antes da bomba de alta"],
      ["Inspeção externa de admissão/intercooler/PCV", "Mangueiras íntegras, abraçadeiras firmes, sem óleo em excesso", "Vazamento achado: corrija e repita o teste de boost desejado x real"],
      ["Óleo: nível, especificação e prazo", "Dentro da especificação do fabricante e do intervalo", "Fora: corrija e registre; investigue consequência em turbo/carbonização"],
    ],
    mistakes: [
      "Abrir conexão de alta pressão ou medir com manômetro comum",
      "Procurar vazamento de alta pressão com a mão",
      "Trocar turbo sem provar vazamento e comando da wastegate",
      "Apagar código de falha de combustão em turbo/GDI e devolver sem investigar",
      "Tocar em turbo/escapamento quente ou acelerar com mangueira solta",
      "Ignorar especificação e prazo do óleo nesse conjunto",
    ],
    safety: [
      "Alta pressão de combustível pode penetrar a pele: nunca abra nem teste sem procedimento e ferramenta do fabricante",
      "Turbo e escapamento quentes causam queimadura grave: só avaliar frio e desligado",
      "Despressurização e reparo de alta pressão são de profissional treinado; diagnostique e encaminhe",
    ],
    tools: ["Scanner com boost e rail desejado x real", "Inspeção visual e teste de vazamento de admissão conforme o manual", "Manual do modelo", "Registro de óleo/especificação"],
    caseStudy: "Caso ilustrativo (não é caso real da rede): um hatch turbo flex perdia força em subida com código de boost baixo. No scanner, o boost real ficava bem abaixo do desejado sob carga. A inspeção externa achou mangueira do intercooler rachada junto à abraçadeira. Trocada a mangueira, boost real voltou a acompanhar o desejado. O turbo nunca foi condenado.",
    practice: "Em um turbo/GDI disponível, sem abrir nenhum circuito de combustível: registre boost e rail desejados e reais em marcha lenta e sob carga leve, inspecione mangueiras, abraçadeiras, intercooler e PCV, e confira nível/especificação do óleo. Escreva a decisão que cada divergência desejado x real tomaria.",
    practiceMinutes: 40,
    summary: "Turbo/GDI se diagnostica por desejado contra real e inspeção externa. Alta pressão não se abre, turbo quente não se toca, óleo certo é parte do sistema e código de boost não condena turbo sem prova.",
    glossary: [
      ["Boost", "Pressão de sobrealimentação gerada pelo turbo na admissão"],
      ["Wastegate", "Válvula que controla quanto gás passa pela turbina e, assim, o boost"],
      ["GDI", "Injeção direta: combustível injetado dentro do cilindro, com bomba de alta pressão"],
      ["Rail", "Tubo distribuidor de alta pressão que alimenta os injetores diretos"],
      ["LSPI", "Pré-ignição em baixa rotação e alta carga em motor turbo pequeno; fenômeno sério a investigar"],
    ],
  },
});

export const modernaExam: ExamQuestion[] = [
  {"id":"moderna-q01","q":"Um híbrido entra para troca de pastilha e você vê cabo laranja passando perto de onde apoiaria a sapata do elevador. Qual é a conduta correta?","options":["Parar, baixar o carro, conferir o ponto de apoio no manual e só seguir fora do sistema de alta tensão; se o serviço exigir tocar nele, encaminhar","Desconectar o cabo laranja com luva comum e seguir o serviço","Medir a tensão do cabo com multímetro para confirmar se está desligado","Cobrir o cabo com pano e apoiar a sapata sobre ele"],"answer":0,"explain":"Alta tensão neste curso é reconhecer, parar e encaminhar. Serviço comum só continua fora do sistema, pelo manual, sem tocar nem medir cabo laranja."},
  {"id":"moderna-q02","q":"O carro subiu no elevador e está na altura de trabalho, sustentado só pelo hidráulico. O que falta antes de entrar embaixo?","options":["Colocar um macaco sob o assoalho como reforço","Baixar um pouco até as travas mecânicas engatarem","Desligar o motor do elevador","Acelerar o carro para assentar as sapatas"],"answer":1,"explain":"Quem sustenta o carro é a trava mecânica, não o óleo hidráulico. Macaco sob assoalho não é ponto de apoio."},
  {"id":"moderna-q03","q":"Após mexer na caixa de direção girando a coluna solta, a luz do airbag acendeu. A causa mais provável criada no serviço é:","options":["Bateria fraca","Sonda lambda lenta","Cinta do volante rompida pelo giro sem trava","Sensor de rotação afastado"],"answer":2,"explain":"Girar a coluna solta rompe a cinta do volante. O volante deve ser travado reto; a luz não se apaga para esconder o defeito."},
  {"id":"moderna-q04","q":"Para testar um detonador de airbag, o procedimento correto nesta formação é:","options":["Medir a resistência com multímetro em escala baixa","Aplicar 12 V com lâmpada de teste em série","Desconectar e reconectar com a bateria ligada para ver se apaga","Não medir o detonador: ler códigos, seguir o manual e deixar o circuito para profissional treinado"],"answer":3,"explain":"Nunca se mede resistência do detonador nem se aplica tensão no circuito do airbag. É explosivo controlado."},
  {"id":"moderna-q05","q":"Painel acende ABS, direção elétrica e câmbio juntos, com vários códigos U. A interpretação mais provável é:","options":["Um ponto comum de alimentação, massa ou rede interrompeu a comunicação","Três módulos quebraram ao mesmo tempo","O painel está defeituoso e deve ser trocado primeiro","Falta de combustível gerando códigos"],"answer":0,"explain":"Vários códigos U juntos apontam causa comum. Trocar módulo por código U é o erro que a lição combate."},
  {"id":"moderna-q06","q":"Com o sistema desligado e conforme o esquema, a resistência entre CAN-H e CAN-L mediu cerca de 60 Ω. Isso indica, como referência geral:","options":["Curto franco entre os fios","Os dois terminadores de 120 Ω em paralelo, valor esperado da rede","Rede sem nenhum terminador","Módulo gateway queimado"],"answer":1,"explain":"Dois resistores de 120 Ω em paralelo medem ~60 Ω. Resistência de rede só se mede desligada, conforme o manual."},
  {"id":"moderna-q07","q":"Um módulo não comunica e sua massa, medida sob carga, marca 0,35 V. A decisão correta é:","options":["Aceitar: massa até 0,5 V é normal em módulo","Trocar o módulo, pois ele não comunica","Corrigir cabo/massa/conector antes de condenar o módulo","Apagar os códigos e entregar"],"answer":2,"explain":"Massa de módulo deve ficar perto de zero, referência até ~0,05–0,1 V sob carga. 0,35 V já é defeito de alimentação."},
  {"id":"moderna-q08","q":"O scanner não entra em nenhum módulo. Antes de condenar a rede, confira:","options":["Pressão dos pneus","AF aprendido","Folga do turbo","Alimentação e massas do conector OBD e tensão da bateria"],"answer":3,"explain":"OBD sem alimentação/massa ou bateria baixa imita rede morta. Básico primeiro."},
  {"id":"moderna-q09","q":"Carro com chave presencial não autoriza a partida com a chave principal, mas funciona com a reserva. O próximo passo é:","options":["Verificar/trocar a bateria da chave principal","Trocar o BCM","Cadastrar as duas chaves de novo sem testar nada","Trocar a antena de leitura"],"answer":0,"explain":"Se a reserva funciona, o defeito está na primeira chave — bateria fraca é a causa número um."},
  {"id":"moderna-q10","q":"Em um carro com SGW, o scanner lê códigos e dados, mas não comanda atuador nem apaga certos códigos. Isso significa, em geral:","options":["Scanner quebrado, troque o equipamento","Gateway de segurança bloqueando escrita sem acesso autorizado","Rede CAN em curto","Bateria do carro fraca"],"answer":1,"explain":"O SGW deixa ler e bloqueia escrita/teste ativo sem ferramenta e conta autorizadas. Não se contorna o gateway."},
  {"id":"moderna-q11","q":"Motor gira, não pega e a luz de cadeado pisca com as duas chaves boas. A ordem de investigação é:","options":["Trocar ECU e BCM por um conjunto de desmanche","Trocar bomba de combustível","Estado da autorização no scanner, antena/conector e pareamento","Desligar a bateria por uma hora"],"answer":2,"explain":"Com chaves boas, lê-se a autorização e investiga-se antena e pareamento. Módulo de desmanche sem programação pode travar o carro."},
  {"id":"moderna-q12","q":"Um cliente pede cadastro de chave nova sem apresentar documento do veículo. A conduta correta é:","options":["Cadastrar e cobrar mais caro pelo risco","Cadastrar só a presencial, não a reserva","Clonar a chave existente sem registro","Não cadastrar sem prova de propriedade registrada"],"answer":3,"explain":"Cadastro de chave exige prova de propriedade e registro. Imobilizador é sistema antifurto."},
  {"id":"moderna-q13","q":"No osciloscópio, o CKP indutivo na partida mostra amplitude muito baixa e o motor de partida gira lento. Antes de trocar o sensor, confira:","options":["Bateria e rotação de partida, pois a amplitude do indutivo cresce com a rotação","Pressão do rail","Trims de combustível","Reaprendizado do TPMS"],"answer":0,"explain":"Sensor indutivo gera tensão proporcional à rotação. Partida lenta derruba a amplitude com sensor bom."},
  {"id":"moderna-q14","q":"A forma de onda do CKP mostra um espaço maior e regular uma vez por volta. Isso é:","options":["Dente quebrado da roda fônica","A falha de dentes de referência do virabrequim, padrão normal","Curto do CAN-H com massa","Bobina sem dwell"],"answer":1,"explain":"A falha de dentes marca a referência do virabrequim e aparece regularmente. Irregularidade fora desse ponto é que é defeito."},
  {"id":"moderna-q15","q":"Um cilindro falha sob carga. Com pinça de corrente, a rampa do primário da bobina dele é bem diferente das demais. A decisão é:","options":["Trocar as quatro bobinas","Apagar o código e rodar até voltar","Investigar bobina, alimentação e comando daquele cilindro, separados por teste","Trocar a sonda lambda"],"answer":2,"explain":"Comparação entre cilindros localiza o defeito. Troca-se o que o teste provar, não o conjunto."},
  {"id":"moderna-q16","q":"Para capturar defeito que só aparece quente em movimento, o procedimento seguro é:","options":["Dirigir olhando a tela do osciloscópio","Furar os fios para ligar mais rápido","Medir o secundário com ponta comum","Ajudante dirige, técnico observa o equipamento e captura durante a falha"],"answer":3,"explain":"Captura durante a falha, com ajudante dirigindo, backprobe e ponta adequada ao circuito."},
  {"id":"moderna-q17","q":"Em cruzeiro com bateria cheia, um carro com carga inteligente marca 12,8 V com motor ligado. A interpretação correta é:","options":["Pode ser estratégia normal de carga; avalie comando, corrente e estado da bateria","Alternador condenado, troque","Bateria em curto, troque os dois","IBS deve ser desligado"],"answer":0,"explain":"A faixa fixa antiga não vale para carga inteligente. Tensão varia conforme a estratégia do modelo."},
  {"id":"moderna-q18","q":"Carro start-stop recebeu bateria comum no lugar da AGM especificada e o sistema parou de atuar. A correção é:","options":["Desligar o start-stop no scanner e entregar","Instalar a tecnologia especificada e registrar/codificar a troca quando o modelo exige","Aumentar a tensão do alternador","Trocar o motor de partida"],"answer":1,"explain":"Start-stop exige AGM/EFB conforme especificação, e alguns modelos exigem registro da bateria nova."},
  {"id":"moderna-q19","q":"Ao dar auxiliar de partida em carro com IBS, o negativo deve ir:","options":["Direto no borne negativo, sobre o sensor","No borne positivo","No ponto de massa do veículo indicado pelo manual, para a corrente passar pelo IBS","Em qualquer parafuso do motor, sem conferir o manual"],"answer":2,"explain":"A corrente precisa passar pelo sensor para ser contada. O ponto certo é o do manual do modelo."},
  {"id":"moderna-q20","q":"Dreno parasita: logo após trancar, a corrente marca 800 mA; após 35 minutos, cai para 35 mA. A conclusão é:","options":["Dreno confirmado de 800 mA, localize o circuito","Bateria condenada","Alternador com diodo em curto confirmado","Os módulos estavam acordados; 35 mA após o sono é a leitura válida, na casa de dezenas de mA como referência"],"answer":3,"explain":"Dreno só se mede após o sono dos módulos. Medir logo após trancar condena carro bom."},
  {"id":"moderna-q21","q":"Com dreno confirmado após o sono, a forma de localizar o circuito sem acordar o carro é:","options":["Medir a queda de tensão sobre cada fusível em milivolts","Retirar fusível um a um rapidamente","Desligar a bateria e medir resistência do chicote","Trocar o módulo de carroceria"],"answer":0,"explain":"A queda sobre o fusível indica o circuito consumidor sem retirar fusível nem despertar módulos."},
  {"id":"moderna-q22","q":"Luz de TPMS fixa e um pneu a frio marca bem abaixo da etiqueta da porta. A conduta é:","options":["Trocar o sensor daquela roda","Calibrar pela etiqueta, procurar vazamento e retestar","Calibrar pela pressão máxima do pneu","Apagar a luz com scanner e entregar"],"answer":1,"explain":"Luz fixa em geral é pneu baixo de verdade. Pressão é a da etiqueta, medida a frio."},
  {"id":"moderna-q23","q":"Após rodízio, pneus calibrados na etiqueta e luz de TPMS acesa. Sensores respondem à ferramenta. O passo que faltou provavelmente é:","options":["Troca dos quatro sensores","Troca do módulo ABS","Reaprendizado de posições/IDs","Calibração pela pressão máxima"],"answer":2,"explain":"Sensor respondendo à ferramenta com luz acesa após rodízio aponta reaprendizado pendente."},
  {"id":"moderna-q24","q":"Luz de TPMS pisca ao ligar e depois fica fixa, com pressões corretas a frio. Isso aponta, em geral:","options":["Pneu baixo","Estepe calibrado demais","Combustível errado","Defeito do sistema, como sensor sem comunicação"],"answer":3,"explain":"Piscar e depois fixar costuma indicar defeito do sistema. Confirme o significado no manual e leia os sensores."},
  {"id":"moderna-q25","q":"LTFT em +24% em marcha lenta, caindo para +6% em rotação sustentada. A hipótese principal é:","options":["Entrada falsa de ar","Bomba de combustível fraca sob carga","Canister travado aberto","Sonda travada em rico"],"answer":0,"explain":"Trim positivo alto em lenta que melhora com rotação é assinatura de entrada falsa de ar."},
  {"id":"moderna-q26","q":"LTFT em −22% e o carro falha após abastecer. Entre as causas a testar está:","options":["Entrada falsa de ar","Válvula de purga do canister travada aberta enriquecendo a mistura","Pressão de combustível baixa","Sensor de rotação afastado"],"answer":1,"explain":"Trim negativo grande é a central retirando combustível: canister aberto, bico vazando, pressão alta ou AF errado."},
  {"id":"moderna-q27","q":"Flex abastecido com etanol não pega de manhã fria; AF aprendido está perto de gasolina e o reservatório de partida a frio está vazio. A conduta é:","options":["Trocar a sonda lambda","Desligar a bateria para apagar o aprendizado","Corrigir o sistema de partida a frio e a causa dos trims, depois fazer o reaprendizado de AF do fabricante","Trocar os quatro bicos"],"answer":2,"explain":"AF incoerente com o tanque mais partida a frio inoperante explicam o sintoma. Apagar aprendizado sem registrar piora."},
  {"id":"moderna-q28","q":"Lambda 1 em um flex significa:","options":["Mistura certa só para gasolina","Mistura rica em etanol","Sonda defeituosa","Mistura estequiométrica para qualquer proporção; o que muda é o volume injetado"],"answer":3,"explain":"Lambda 1 vale para gasolina, etanol ou mistura. Etanol exige mais volume injetado para o mesmo ar."},
  {"id":"moderna-q29","q":"Código de boost baixo e, sob carga, boost real bem abaixo do desejado. A primeira inspeção é:","options":["Mangueiras, abraçadeiras e intercooler procurando vazamento","Trocar o turbo","Abrir a linha de alta pressão","Trocar a bomba de alta"],"answer":0,"explain":"Vazamento de admissão é causa frequente e externa. Turbo só se condena com vazamento, comando e sensores provados."},
  {"id":"moderna-q30","q":"Pressão do rail real abaixo da desejada em um GDI. O que nunca se faz para confirmar?","options":["Ler dados desejado x real no scanner","Abrir conexão de alta pressão ou medir com manômetro comum","Provar alimentação de baixa pressão","Testar a leitura do sensor"],"answer":1,"explain":"Alta pressão pode penetrar a pele. Diagnóstico por scanner e baixa pressão; abrir o circuito só com procedimento do fabricante."},
  {"id":"moderna-q31","q":"GDI com quilometragem alta falha em marcha lenta, sem defeito elétrico provado. Uma hipótese própria desse sistema é:","options":["Cinta do volante rompida","TPMS sem reaprendizado","Carbonização das válvulas de admissão","IBS desconectado"],"answer":2,"explain":"Na injeção direta o combustível não lava a válvula de admissão, que carboniza com o tempo."},
  {"id":"moderna-q32","q":"Motor turbo pequeno com código de falha de combustão em baixa rotação e alta carga. A conduta correta é:","options":["Apagar o código e devolver para observar","Trocar o turbo preventivamente","Desligar o start-stop","Investigar, considerando LSPI, óleo, combustível e calibração, sem simplesmente apagar e devolver"],"answer":3,"explain":"LSPI é fenômeno sério nesse conjunto. Código apagado sem investigação devolve o risco ao cliente."},
];

export const modernaSection = {
  id: "moderna",
  title: "Elétrica moderna e injeção flex — frota brasileira 2015–2026",
  intro:
    "Segurança como módulo e regra de parada para alta tensão e airbag; rede CAN, imobilizador e SGW; osciloscópio; carga inteligente e dreno parasita; TPMS; injeção flex e turbo/GDI introdutório seguro. Valores são referência geral: confira o manual do modelo antes de condenar peça.",
  lessons: modernaLessons,
  deep: modernaDeep,
  exam: modernaExam,
};

export default modernaSection;
