// HENIZA EDUCA — Fase 3 da auditoria dos doutores (17/12/2026)
// Conteúdo novo: sistemas completos e operação (PES/GES, pós-venda, compras).
// Curso livre de aperfeiçoamento em método e processo de oficina — sem diploma/MEC.
// Casos são ilustrativos e rotulados; nenhum caso real da rede é afirmado aqui.
// Valores de procedimento seguem o manual do fabricante de cada modelo.
// Pronto para integração: lessons + deep por id + exam (caso/medição).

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

export const sistemasOperacaoSection = {
  id: "sistemas-operacao",
  title: "Sistemas completos e operação",
  intro:
    "Freio completo com EPB e calibrações, ar-condicionado seguro, motor e câmbio por tipo — e a operação que sustenta a oficina: equipe, pós-venda e compras com número.",
};

export const sistemasOperacaoLessons: Lesson[] = [
  {
    "id": "sistemas-1",
    "title": "Freio completo: tambor, EPB, ABS/ESP e calibrações",
    "minutes": 55,
    "body": [
      "Freio não se diagnostica começando pelo teste de rua. Com o carro parado e seguro, confira nível e aspecto do fluido, vazamentos, pedal (curso, firmeza e se afunda sob pressão constante), luzes do painel e códigos. Só depois, se não houver vazamento nem pedal inseguro, faça teste controlado. Essa ordem protege o cliente e separa defeito hidráulico de defeito de atrito ou de controle eletrônico.",
      "No tambor traseiro, o conjunto é um sistema: lonas, molas de retorno, ajustador automático, cilindro de roda, cabo do freio de estacionamento e o próprio tambor. Lona nova em tambor ovalizado ou com sulco profundo não assenta; cilindro com coifa úmida não é 'suor normal'; ajustador travado deixa pedal longo mesmo com lona boa. Meça diâmetro interno e ovalização e compare com o limite gravado no tambor ou no manual — não decore limite de outro modelo.",
      "EPB (freio de estacionamento elétrico) muda o procedimento: a pinça tem motor e mecanismo interno. Antes de recolher o êmbolo, coloque o sistema em modo de serviço com scanner compatível, com mantenedor de bateria ligado, e confirme no procedimento do fabricante. REGRA DE PARADA: sem modo de serviço confirmado, sem scanner compatível ou com código ativo no EPB, pare — não force o êmbolo girando, empurrando ou ligando 12 V direto no motor, porque isso pode destruir a pinça e gerar código que só sai com calibração. Ao terminar, saia do modo de serviço, faça o ajuste/aprendizado previsto e teste a aplicação dos dois lados.",
      "Ao recolher êmbolo (disco ou EPB, conforme procedimento), abra o sangrador e direcione o fluido velho para recipiente, em vez de empurrá-lo de volta para o modulador ABS; controle também o nível no reservatório para não transbordar sobre pintura e componentes. Feche, complete com fluido da especificação correta e sangre na sequência do manual. Fluido é higroscópico: cor escura e teor de água alto pedem troca, não só completar.",
      "ABS evita o travamento modulando pressão por roda; ESP compara direção pretendida (ângulo do volante) com o giro real do carro (sensor de guinada/yaw e aceleração lateral) e freia roda individual. Por isso troca de caixa de direção, alinhamento, sensor de ângulo, modulador ou até bateria desligada podem exigir calibração do ângulo de direção e, em alguns modelos, dos sensores de guinada/pressão. Luz acesa após serviço não se apaga 'rodando para ver': leia o código, corrija a causa e calibre em piso plano com rodas retas.",
      "Sangria com ABS/ESP nem sempre é só pedal e sangrador: alguns sistemas guardam ar no modulador e exigem rotina de sangria por scanner intercalada com sangria convencional. Sensor de roda se testa com sinal e entreferro/anel dentado ou magnético limpo e íntegro — rolamento com anel magnético invertido ou danificado gera falha que nenhum sensor novo resolve. Registre antes/depois: códigos, espessuras, medidas do tambor e resultado do teste final."
    ],
    "checklist": [
      "Parado primeiro: nível, vazamento, pedal e códigos antes de rodar",
      "Tambor medido (diâmetro/ovalização) e ajustador, molas, cilindro e cabo conferidos",
      "EPB em modo de serviço por scanner, com mantenedor de bateria — sem forçar êmbolo",
      "Sangrador aberto ao recolher êmbolo; fluido velho não volta ao modulador ABS",
      "Sangria na sequência do manual; rotina por scanner quando prevista",
      "Calibrações feitas (ângulo de direção/guinda/pressão) e luzes apagadas por correção, não por sorte",
      "Teste final controlado e medidas registradas na ordem de serviço"
    ]
  },
  {
    "id": "sistemas-2",
    "title": "Ar-condicionado automotivo: diagnóstico seguro",
    "minutes": 50,
    "body": [
      "Ar-condicionado se diagnostica por medição, não por 'completar gás'. Comece pelo relato e pelo básico: correia e polia, ventoinhas, filtro de cabine, condensador obstruído por sujeira, códigos e se o compressor acopla (ou, em compressor de deslocamento variável sem embreagem, se há comando e variação). Temperatura de saída sem temperatura ambiente, umidade, rotação e posição dos comandos não prova nada.",
      "Identifique o refrigerante na etiqueta do veículo (por exemplo R-134a ou R-1234yf) e nunca misture refrigerantes nem óleos incompatíveis. REGRA DE PARADA: sem máquina de recolhimento/reciclagem e sem identificação do refrigerante, não abra o circuito nem descarte gás na atmosfera — recolha com equipamento apropriado, por profissional habilitado conforme a regulamentação aplicável, e encaminhe se a oficina não tiver estrutura. Refrigerante sob pressão causa queimadura por frio e lesão ocular; luva e óculos são parte do serviço, não enfeite.",
      "Pressões de alta e baixa só se interpretam juntas, com temperatura ambiente, rotação e carga térmica, comparadas à tabela do fabricante para aquele refrigerante. Pressão 'boa' isolada pode esconder carga errada: a carga correta é por massa (gramas na etiqueta/manual), pesada na máquina — não por pressão nem por 'gelou, está bom'. Excesso de carga eleva pressão, força o compressor e piora o desempenho em dia quente.",
      "Vazamento se prova: detector eletrônico apropriado ao refrigerante, nitrogênio com regulador para teste de pressão (nunca ar comprimido da rede nem oxigênio), vácuo sustentado como triagem — vácuo que segura não garante vedação sob pressão positiva. Corante UV só quando previsto e registrado, porque contamina e confunde diagnósticos futuros se usado sem critério. Repare a causa (mangueira, vedação, condensador, válvula de serviço) antes de recarregar; recarregar vazando é vender o mesmo serviço duas vezes.",
      "Depois do reparo: recolha, troque o que o procedimento manda (por exemplo filtro secador/acumulador quando exposto), faça vácuo pelo tempo previsto para remover umidade, carregue a massa exata e o óleo do tipo e quantidade corretos, e valide com pressões, temperatura de saída, ventoinhas e dreno de água do evaporador. Cheiro de mofo e água no carpete são dreno/evaporador, não falta de gás."
    ],
    "checklist": [
      "Refrigerante identificado na etiqueta; nada de misturar gás ou óleo",
      "Sem recolhimento e identificação: não abrir o circuito (regra de parada)",
      "Básico conferido: filtro de cabine, condensador, ventoinhas, correia, códigos",
      "Pressões lidas juntas, com ambiente/rotação, contra tabela do fabricante",
      "Vazamento provado (detector/nitrogênio) e causa reparada antes da carga",
      "Vácuo, massa exata em gramas e óleo correto registrados",
      "Validação final: saída de ar, pressões, ventoinhas e dreno"
    ]
  },
  {
    "id": "sistemas-3",
    "title": "Motor a fundo: correia, sincronismo e arrefecimento",
    "minutes": 55,
    "body": [
      "Correia dentada é item de prazo por quilometragem E por tempo — o que vencer primeiro, conforme o manual daquele motor. Carro que roda pouco também vence correia por idade, calor e contaminação por óleo. Na inspeção, procure trinca, dente faltando, brilho/vitrificação, desalinhamento e vazamento de retentor ou bomba d'água molhando a correia; correia contaminada se troca com a causa, não se limpa e devolve.",
      "Sincronismo se faz por marcas e, quando o motor exige, por ferramentas de travamento de comando/virabrequim — nunca 'no olho' nem marcando correia velha para transferir ponto sem conferir as referências do fabricante. Em motor de interferência, erro de um dente pode entortar válvula; girar o motor à mão, devagar, duas voltas completas do virabrequim após tensionar, e reconferir as marcas é a prova barata antes da partida. Se travar no giro manual, pare: não force nem dê partida para 'ver se pega'.",
      "Troque o kit que o procedimento prevê: correia, tensor, polias guia e, quando acionada pela dentada ou com vida útil casada, a bomba d'água. Tensor reaproveitado é economia que cobra motor. Tensão se ajusta pelo método do fabricante (ponteiro, torquímetro ou frequência), não por torcer a correia com os dedos. Registre quilometragem, data e próxima troca na ordem e no adesivo do cofre.",
      "Arrefecimento se diagnostica como sistema de pressão: tampa que não segura pressão ferve 'sem defeito', válvula termostática travada fechada superaquece e travada aberta faz motor trabalhar frio e gastar mais. Teste pressão do sistema e da tampa com bomba manual até o valor da tampa/manual, procure vazamento a frio e a quente, confira concentração do aditivo com refratômetro (não pela cor) e sangria de ar após qualquer abertura — bolha de ar imita junta queimada.",
      "Ventoinha tem estágios e comando: teste acionamento, relés/módulo, sensor de temperatura com valor plausível no scanner e queda de tensão sob carga. Superaquecimento só em trânsito aponta fluxo de ar (ventoinha, defletores, radiador obstruído por fora); só em estrada/carga aponta fluxo de líquido ou troca térmica (termostática, bomba, radiador obstruído por dentro). Suspeita de junta de cabeçote se prova com teste de gases de combustão no líquido, compressão/leak-down bem executados e histórico de perda — não se condena cabeçote por bolha no reservatório.",
      "Nunca abra tampa de reservatório/radiador quente e pressurizado. Complete com líquido da especificação e concentração corretas misturado conforme o fabricante; água de torneira sozinha corrói e ferve antes. Depois do reparo, rode ciclo completo até ventoinha acionar, confira nível a frio no dia seguinte ou oriente retorno — nível que baixa de novo é vazamento ou ar saindo, e os dois precisam de registro."
    ],
    "checklist": [
      "Correia avaliada por km E tempo; contaminação por óleo/água investigada",
      "Marcas e travamentos do fabricante; giro manual de duas voltas e reconferência",
      "Kit completo conforme procedimento (tensor/polias/bomba quando previsto)",
      "Pressão do sistema e da tampa testadas; concentração medida no refratômetro",
      "Termostática, ventoinha/estágios e sensor testados com valor plausível",
      "Sangria de ar feita e nível reconferido a frio",
      "Data/km e próxima troca registrados"
    ]
  },
  {
    "id": "sistemas-4",
    "title": "Câmbio por tipo: automático, CVT, DSG, automatizado e bimassa",
    "minutes": 55,
    "body": [
      "'Câmbio automático' não é um sistema só. Automático convencional usa conversor de torque e engrenagens planetárias; CVT varia relação por polias e correia/corrente metálica; DSG (dupla embreagem) é, em essência, dois câmbios manuais com embreagens e mecatrônica; automatizado de uma embreagem (tipo Dualogic/i-Motion) é câmbio manual com atuadores. Cada um tem fluido, intervalo, aprendizado e defeito típico próprios — procedimento de um aplicado ao outro destrói o conjunto.",
      "Comece identificando o tipo e o código do câmbio, nível e estado do fluido pelo método daquele modelo (muitos não têm vareta e o nível se faz por temperatura do fluido e bujão de nível). Fluido errado ou nível errado imita defeito interno. Leia códigos do câmbio e do motor: falha de motor, ABS ou tensão baixa faz câmbio entrar em emergência e trocar mal sem defeito mecânico. Não condene câmbio com bateria fraca ou código de motor ativo.",
      "No automático convencional, tranco e patinação pedem separar comando (solenoides, corpo de válvulas, aprendizado) de desgaste (embreagens internas, conversor). No CVT, zumbido que acompanha velocidade, patinação sob carga e fluido degradado pedem cuidado: troca de fluido é manutenção preventiva no prazo, não ressurreição de correia/polias desgastadas, e 'flush' agressivo sem previsão do fabricante pode soltar resíduo e piorar. Em qualquer tipo, fluido muito escuro com limalha e sintoma antigo exige conversa honesta sobre risco antes de vender só a troca.",
      "No DSG, separe embreagem seca de banhada a óleo: fluido, intervalo e comportamento em manobra diferem. Trepidação em saída, atraso de engate e código de mecatrônica pedem adaptação/aprendizado quando previsto após troca de embreagem ou mecatrônica — sem adaptação, peça nova trabalha com valores velhos. No automatizado de uma embreagem, atuador hidráulico/elétrico, acumulador de pressão, sensor de posição e aprendizado do ponto de acoplamento da embreagem são o coração do diagnóstico; embreagem gasta sem aprendizado novo volta reclamando.",
      "Volante bimassa (dual mass) amortece vibração entre motor e câmbio, comum em manual e DSG. Ruído metálico em marcha lenta que muda ao pisar na embreagem, vibração em baixa rotação e folga angular/axial fora do limite do fabricante indicam desgaste. Meça a folga pelo método previsto em vez de condenar pelo barulho, e avalie embreagem e atuador no mesmo desmonte: abrir duas vezes para trocar uma peça de cada vez cobra a mão de obra do cliente em dobro.",
      "Regra comercial e técnica: orçamento de câmbio separa diagnóstico, manutenção (fluido/filtro/aprendizado) e reparo interno, com risco escrito quando o sintoma já indica desgaste. Teste de rua registrado antes e depois — marcha, rotação, temperatura e condição em que falha — vale mais que 'achei que melhorou'."
    ],
    "checklist": [
      "Tipo e código do câmbio identificados antes de qualquer procedimento",
      "Nível/fluido pelo método e temperatura do modelo; especificação conferida",
      "Códigos de câmbio, motor e ABS lidos; tensão de alimentação conferida",
      "Diagnóstico separado por tipo: comando, desgaste, aprendizado",
      "Adaptação/aprendizado feito quando previsto (DSG/automatizado)",
      "Bimassa medido (folga) e embreagem/atuador avaliados no mesmo desmonte",
      "Risco e etapas do orçamento escritos; teste antes/depois registrado"
    ]
  },
  {
    "id": "sistemas-5",
    "title": "Equipe e liderança: contratar, onboarding, comissão, feedback e escala",
    "minutes": 50,
    "body": [
      "Esta é a lição do currículo de PES (pessoas) e GES (gestão): oficina não quebra só por falta de cliente; quebra por contratar no desespero, treinar no improviso e pagar comissão que premia o comportamento errado. Liderança aqui é método repetível, não carisma: vaga definida, entrada acompanhada, regra de pagamento clara, conversa de correção registrada e escala que respeita capacidade.",
      "Contratar começa antes do anúncio: escreva o que a função entrega (por exemplo, mecânico de suspensão que diagnostica, registra medição e cumpre prazo), o que é inegociável (segurança, honestidade, registro) e o que se ensina em 90 dias. Entrevista com prova prática curta e roteiro igual para todos compara melhor que 'gostei dele'. Confira referências e combine período de experiência e critérios por escrito, com orientação de contador/advogado para o vínculo escolhido — esta lição não substitui assessoria trabalhista.",
      "Onboarding de 30-60-90 dias: nos primeiros 30, método da casa, segurança, onde ficam ferramentas e como registrar; até 60, serviços acompanhados com revisão; até 90, autonomia com indicadores. Cada etapa tem responsável nomeado (padrinho) e lista de conferência assinada. Quem entra sem onboarding aprende o atalho de quem estiver do lado — inclusive o atalho errado.",
      "Comissão mal desenhada compra retrabalho: pagar só sobre valor faturado premia trocar peça; pagar só sobre hora premia demorar. Desenhe sobre margem ou produção com trava de qualidade: retrabalho dentro da garantia reduz ou anula a comissão daquele serviço, conforme regra escrita e conhecida antes. Simule a conta com números reais da oficina e mostre ao time como se ganha — regra que ninguém consegue calcular não motiva, gera desconfiança. Encargos e forma de pagamento se validam com contador.",
      "Feedback é conversa curta, específica e registrada: fato observado, impacto no cliente/oficina, combinado e prazo de revisão. 'Você é desorganizado' não corrige; 'nas últimas três ordens faltou a foto da peça velha, isso gera discussão na entrega; a partir de hoje foto antes de fechar, revisamos sexta' corrige. Elogio também é específico e público quando merecido; correção é privada e sem plateia.",
      "Escala se monta pela capacidade real: horas produtivas por pessoa descontadas de pausa, retrabalho e tarefas internas, cruzadas com a agenda. Escala que promete mais carro do que a equipe entrega fabrica atraso e hora extra crônica. Folga, férias e cobertura de falta entram no planejamento mensal, não no improviso de segunda-feira. Indicadores de pessoas — produtividade, retrabalho por executor, pontualidade e conclusão de treinamento — se leem para apoiar e treinar antes de punir."
    ],
    "checklist": [
      "Vaga com entrega, inegociáveis e o que se ensina em 90 dias, por escrito",
      "Prova prática e roteiro iguais para candidatos; critérios de experiência claros",
      "Onboarding 30-60-90 com padrinho nomeado e listas assinadas",
      "Comissão sobre margem/produção com trava de retrabalho, simulada e explicada",
      "Feedback específico (fato, impacto, combinado, revisão) e registrado",
      "Escala pela capacidade real, com folga/férias/cobertura planejadas",
      "Vínculo, encargos e pagamento validados com contador/advogado"
    ]
  },
  {
    "id": "sistemas-6",
    "title": "Pós-venda e recompra: cadência D+2 e D+30",
    "minutes": 40,
    "body": [
      "Pós-venda não é ligar para vender; é fechar o ciclo do serviço e ser lembrado na hora certa. A cadência simples que funciona: D+2 (dois dias após a entrega) para saber se o carro está como o combinado e capturar problema cedo, ainda pequeno; D+30 (trinta dias) para conferir adaptação, lembrar o que foi programado e abrir a próxima manutenção com base no que foi registrado — não com oferta genérica.",
      "No D+2, três perguntas bastam: o sintoma sumiu, surgiu algum ruído/luz/vazamento, ficou alguma dúvida do que foi feito? Resposta negativa vira agendamento de retorno com prioridade e registro, não discussão por mensagem. É nesse contato que a oficina descobre o parafuso frouxo antes de virar avaliação pública ou garantia cara. Quem fez o serviço não precisa ser quem liga; quem liga precisa ter a ordem na tela.",
      "No D+30, use o histórico: item que ficou em observação (pastilha com vida estimada, correia perto do prazo, pneu no limite), revisão por quilometragem/tempo e convite concreto com janela de agenda. Recompra nasce de previsão registrada na entrega — 'daqui a 5.000 km conferimos X' — e não de desconto desesperado para quem nunca voltou. Cliente de frota ou de serviço grande pode pedir cadência própria combinada.",
      "Base de contato se trata com consentimento e saída fácil: use o canal que o cliente aceitou, identifique a oficina, não compre lista, não insista após pedido de parar e guarde o registro do contato e da resposta. Isso é respeito e também proteção de dados pessoais (LGPD) na prática do balcão. Mensagem em massa igual para todos treina o cliente a ignorar; mensagem com o carro, o serviço e o próximo passo dele é serviço.",
      "Meça a cadência: quantos D+2 foram feitos, quantos problemas foram capturados, quantos D+30 viraram agendamento e quantos clientes voltaram em 6/12 meses. Sem medir, pós-venda vira tarefa de quem sobra tempo — ou seja, de ninguém. Coloque dono, horário na rotina e lista diária gerada das entregas, não da memória."
    ],
    "checklist": [
      "Lista diária de D+2 e D+30 gerada das entregas, com dono e horário",
      "D+2 com três perguntas e retorno prioritário se houver problema",
      "D+30 usando item em observação e prazo registrado na entrega",
      "Contato com consentimento, identificação e saída fácil respeitada",
      "Resposta registrada na ficha do cliente/veículo",
      "Indicadores medidos: contatos feitos, problemas capturados, retornos"
    ]
  },
  {
    "id": "sistemas-7",
    "title": "Compras, estoque e indicadores com rotina",
    "minutes": 50,
    "body": [
      "Estoque é dinheiro parado na prateleira e, ao mesmo tempo, o que evita carro esperando peça. Comprar bem é equilibrar os dois com número: o que gira, quanto tempo dura e quanto tempo o fornecedor leva. Peça que falta toda semana e peça encalhada há um ano são o mesmo defeito de gestão com sinais opostos.",
      "Classifique por curva ABC de giro/margem: A é o pouco item que responde pela maior parte do movimento (filtros, pastilhas, óleo dos modelos que você atende) e nunca pode faltar; C é o item raro, que talvez nem deva morar na prateleira se o fornecedor entrega no mesmo dia. Cobertura em dias = estoque atual dividido pelo consumo médio diário. Ponto de pedido = consumo médio diário × prazo de entrega em dias + estoque de segurança. Com esses dois números, compra deixa de ser 'achei que estava acabando'.",
      "Compras com rotina: fornecedor homologado por item crítico, cotação registrada para compra relevante, conferência de recebimento (código, quantidade, avaria) antes de guardar, e devolução/garantia de peça com processo e prazo — peça defeituosa esquecida na prateleira é prejuízo duplo. Peça do cliente, quando aceita, tem regra escrita de garantia e responsabilidade; sem regra, a oficina herda o defeito da peça que não vendeu.",
      "Indicadores poucos e lidos toda semana valem mais que painel bonito nunca aberto: conversão de orçamento, ticket médio, margem por ordem, prazo médio de entrega, retrabalho/garantia, horas vendidas × horas disponíveis (produtividade/eficiência) e cobertura de estoque dos itens A. Cada indicador tem dono, meta e ação quando sai da faixa; indicador sem ação é enfeite.",
      "Rotina que sustenta: diária (agenda × capacidade, carros parados por peça, caixa), semanal (indicadores, compras e ponto de pedido, retrabalhos), mensal (margem, estoque parado, comissão e escala). Reunião curta com número na mesa e decisão registrada; reunião longa sem número vira desabafo. Feche o mês sabendo quanto sobrou e por quê — faturamento alto com margem baixa é só movimento."
    ],
    "checklist": [
      "Curva ABC definida; item A com cobertura e ponto de pedido calculados",
      "Cobertura em dias e prazo do fornecedor conhecidos por item crítico",
      "Recebimento conferido; devolução/garantia de peça com processo e prazo",
      "Regra escrita para peça trazida pelo cliente",
      "Indicadores semanais com dono, meta e ação fora da faixa",
      "Rotina diária/semanal/mensal cumprida e decisões registradas",
      "Estoque parado revisado no mês, com destino decidido"
    ]
  }
];

export const sistemasOperacaoDeep: Record<string, Deep> = {
  "sistemas-1": {
    "symptoms": [
      [
        "Pedal longo, melhora bombeando",
        "Ar no circuito, ajustador do tambor travado ou lona afastada"
      ],
      [
        "Pedal afunda devagar parado no semáforo",
        "Vazamento interno do cilindro mestre ou externo pequeno"
      ],
      [
        "Luz ABS/ESP acesa após alinhamento",
        "Ângulo de direção fora de calibração ou sensor de roda"
      ],
      [
        "EPB não solta de um lado / código de atuador",
        "Motor/mecanismo da pinça, chicote ou modo de serviço interrompido"
      ],
      [
        "Freio traseiro arrastando e esquentando",
        "Cabo do estacionamento preso, ajustador excessivo ou cilindro travado"
      ],
      [
        "Vibração ao frear",
        "Disco com variação de espessura ou tambor ovalizado"
      ]
    ],
    "causes": [
      "Ajustador automático do tambor travado ou montado invertido",
      "Cilindro de roda vazando sob a coifa",
      "EPB forçado sem modo de serviço",
      "Ar no modulador ABS após abertura do circuito",
      "Sensor de roda/anel magnético danificado ou invertido",
      "Fluido velho com água e corrosão interna"
    ],
    "dontSwap": "Não troque pinça de EPB, modulador ABS ou cilindro mestre antes de provar com código, medição e teste hidráulico parado. Pinça de EPB condenada sem modo de serviço costuma ser defeito criado no procedimento, não defeito que chegou.",
    "tests": [
      [
        "Pedal parado sob pressão constante + inspeção de vazamento",
        "Pedal firme e estável, sem queda de nível",
        "Se afunda: isole cilindro mestre de vazamento externo antes de trocar peça"
      ],
      [
        "Diâmetro e ovalização do tambor com paquímetro/micrômetro interno",
        "Dentro do limite gravado/manual e sem ovalização relevante",
        "Fora do limite: retífica só se prevista e dentro da medida; senão tambor novo"
      ],
      [
        "Scanner: códigos ABS/ESP/EPB + dados de sensores de roda e ângulo de direção",
        "Velocidades coerentes entre rodas e ângulo próximo de zero com rodas retas",
        "Divergência aponta sensor/anel ou calibração; corrija e calibre em piso plano"
      ]
    ],
    "mistakes": [
      "Começar por teste de rua com pedal inseguro ou vazamento",
      "Forçar êmbolo de EPB sem modo de serviço ou com 12 V direto",
      "Recolher êmbolo sem abrir sangrador, empurrando fluido velho ao ABS",
      "Apagar luz ABS/ESP sem corrigir causa nem calibrar",
      "Montar lona nova em tambor ovalizado e culpar a lona pelo ruído"
    ],
    "safety": [
      "REGRA DE PARADA EPB: sem modo de serviço confirmado por scanner compatível, não recolha nem force o êmbolo",
      "Carro em elevador/cavaletes nos pontos do fabricante, rodas calçadas; nunca só no macaco",
      "Fluido de freio ataca pintura e olhos: óculos, luva e descarte como resíduo, nunca no ralo",
      "Teste de rua só com pedal firme, sem vazamento e em local controlado"
    ],
    "tools": [
      "Scanner com funções ABS/ESP/EPB e calibrações",
      "Mantenedor de bateria",
      "Ferramenta de recolher êmbolo (e adaptadores do modelo)",
      "Paquímetro/micrômetro para tambor e disco",
      "Sangrador a vácuo/pressão e recipiente para fluido velho",
      "Testador de teor de água do fluido"
    ],
    "caseStudy": "Caso ilustrativo (não é caso real da rede): hatch com pedal longo após troca de lonas em outra oficina. Medição mostrou tambor dentro do limite, mas ajustador montado invertido e cilindro de roda úmido sob a coifa. Corrigido o ajustador, trocado o cilindro, sangrado o circuito: pedal firme sem trocar cilindro mestre, que era o orçamento inicial.",
    "practice": "Em um carro do pátio (com autorização), registre: estado do pedal parado, códigos ABS/EPB, medida de um tambor ou espessura de disco/pastilha e se o modelo exige modo de serviço e calibração de ângulo. Não desmonte EPB sem scanner compatível — a prática é levantar o procedimento correto antes de tocar.",
    "practiceMinutes": 45,
    "summary": "Freio completo é hidráulica, atrito e eletrônica juntos: parado primeiro, tambor medido, EPB só em modo de serviço, fluido velho fora do ABS e calibração após o serviço. Quem pula a ordem troca peça boa e cria defeito novo.",
    "glossary": [
      [
        "EPB",
        "Freio de estacionamento elétrico, acionado por motor na pinça ou por cabos motorizados"
      ],
      [
        "Modo de serviço",
        "Posição comandada por scanner que recolhe o EPB para manutenção segura"
      ],
      [
        "ESP",
        "Controle de estabilidade que freia roda individual ao detectar derrapagem/giro"
      ],
      [
        "Ovalização",
        "Diferença entre maior e menor diâmetro interno do tambor"
      ],
      [
        "Sensor de guinada",
        "Mede a rotação do carro em torno do eixo vertical (yaw)"
      ]
    ]
  },
  "sistemas-2": {
    "symptoms": [
      [
        "Gela parado, esquenta no trânsito",
        "Ventoinha/condensador sem fluxo de ar ou carga excessiva"
      ],
      [
        "Não gela e compressor não acopla",
        "Comando, pressão fora da faixa, fusível/relé ou sensor"
      ],
      [
        "Gela pouco e pressão alta dos dois lados",
        "Excesso de carga, condensador obstruído ou ar/umidade no circuito"
      ],
      [
        "Gela e depois para, volta após desligar",
        "Congelamento do evaporador, sensor ou pressão caindo por vazamento"
      ],
      [
        "Água no carpete do passageiro",
        "Dreno do evaporador entupido"
      ],
      [
        "Cheiro de mofo ao ligar",
        "Evaporador/filtro de cabine contaminado, não falta de gás"
      ]
    ],
    "causes": [
      "Vazamento lento em vedação, mangueira ou condensador",
      "Carga errada por completar sem pesar",
      "Condensador sujo ou ventoinha sem estágio",
      "Filtro de cabine saturado restringindo fluxo",
      "Válvula de expansão/orifício com restrição",
      "Umidade no circuito por vácuo mal feito"
    ],
    "dontSwap": "Não troque compressor nem 'complete o gás' antes de identificar refrigerante, medir pressões com ambiente e provar vazamento. Compressor condenado com condensador entupido de sujeira volta igual com compressor novo.",
    "tests": [
      [
        "Pressões alta/baixa com manômetro, ambiente e rotação registrados",
        "Valores dentro da tabela do fabricante para aquele refrigerante",
        "Fora da tabela: interprete o par de pressões antes de abrir o circuito"
      ],
      [
        "Detector eletrônico de vazamento no refrigerante correto + inspeção de óleo nas conexões",
        "Sem alarme repetido no mesmo ponto",
        "Alarme repetido localiza o reparo; recarregar sem reparar é proibido pelo método"
      ],
      [
        "Temperatura de saída no difusor central, comando no máximo frio e recirculação",
        "Queda consistente em relação ao ambiente, conforme referência do modelo",
        "Sem queda com pressões normais: investigue mistura de ar/portinholas e filtro"
      ]
    ],
    "mistakes": [
      "Completar gás por pressão ou 'até gelar', sem pesar a massa",
      "Misturar refrigerante ou óleo incompatível",
      "Abrir circuito sem recolher o refrigerante",
      "Usar ar comprimido ou oxigênio para testar vazamento",
      "Condenar compressor sem testar comando, ventoinha e condensador"
    ],
    "safety": [
      "REGRA DE PARADA: sem recolhimento, identificação do refrigerante e profissional/equipamento adequados, não abra o circuito",
      "Óculos e luvas: refrigerante líquido causa queimadura por frio e lesão ocular",
      "Nunca oxigênio nem ar da rede sob pressão no circuito; teste com nitrogênio regulado",
      "Não descarte refrigerante na atmosfera; recolha e destine conforme regulamentação"
    ],
    "tools": [
      "Máquina de recolhimento/reciclagem e balança",
      "Manômetros compatíveis com o refrigerante",
      "Detector eletrônico de vazamento",
      "Nitrogênio com regulador e bomba de vácuo com vacuômetro",
      "Termômetro de difusor e scanner",
      "Óculos e luvas de proteção"
    ],
    "caseStudy": "Caso ilustrativo (não é caso real da rede): sedã que gelava na estrada e esquentava no trânsito. Pressões subiam paradas e caíam com o carro em movimento; inspeção achou condensador obstruído por sujeira e ventoinha sem o estágio alto. Limpeza e reparo do comando resolveram sem tocar na carga, que estava na massa correta.",
    "practice": "Sem abrir circuito: identifique o refrigerante na etiqueta de um carro, registre ambiente, temperatura de saída, estado de filtro de cabine/condensador/ventoinhas e escreva qual seria o próximo teste e por quê. Se houver máquina e habilitação, acompanhe uma leitura de pressões comparada à tabela.",
    "practiceMinutes": 40,
    "summary": "Ar-condicionado é medição e segurança: refrigerante identificado, vazamento provado, carga por massa e pressão interpretada em par com o ambiente. Completar gás sem diagnóstico é o serviço que volta.",
    "glossary": [
      [
        "R-134a / R-1234yf",
        "Refrigerantes automotivos distintos; não se misturam"
      ],
      [
        "Recolhimento",
        "Retirada do refrigerante com máquina apropriada, sem liberar na atmosfera"
      ],
      [
        "Carga por massa",
        "Quantidade em gramas definida pelo fabricante, pesada na máquina"
      ],
      [
        "Vácuo",
        "Evacuação do circuito para remover ar e umidade antes da carga"
      ],
      [
        "Condensador",
        "Trocador dianteiro que rejeita calor; sujeira nele derruba o desempenho"
      ]
    ]
  },
  "sistemas-3": {
    "symptoms": [
      [
        "Superaquece só no trânsito",
        "Ventoinha, defletores ou radiador obstruído por fora"
      ],
      [
        "Superaquece em estrada/carga",
        "Termostática, bomba ou radiador obstruído por dentro"
      ],
      [
        "Motor trabalha frio e consome mais",
        "Termostática travada aberta"
      ],
      [
        "Perde líquido sem poça",
        "Vazamento a quente, tampa ou junta; provar com pressão"
      ],
      [
        "Ruído na frente do motor que muda com rotação",
        "Tensor/polias da correia ou bomba d'água"
      ],
      [
        "Falha após troca de correia",
        "Sincronismo fora, tensão errada ou conector/sensor esquecido"
      ]
    ],
    "causes": [
      "Correia vencida por tempo, contaminada por óleo ou tensionada errada",
      "Tensor/polias reaproveitados além da vida útil",
      "Tampa do reservatório sem segurar pressão",
      "Termostática travada ou de temperatura errada",
      "Ar preso no circuito após abertura",
      "Ventoinha sem estágio ou sensor lendo errado"
    ],
    "dontSwap": "Não troque junta de cabeçote, bomba d'água ou radiador antes de testar pressão do sistema e da tampa, concentração, termostática e ventoinha. E não troque só a correia deixando tensor no fim da vida: o kit é o serviço.",
    "tests": [
      [
        "Pressão do sistema e da tampa com bomba manual",
        "Segura a pressão especificada sem queda nem vazamento visível",
        "Queda localiza vazamento; tampa que não segura se troca antes de condenar junta"
      ],
      [
        "Concentração com refratômetro + sensor de temperatura no scanner",
        "Concentração na faixa do fabricante e leitura plausível subindo com o motor",
        "Fora da faixa: corrija mistura; leitura implausível: teste sensor e chicote"
      ],
      [
        "Após tensionar correia: giro manual de duas voltas do virabrequim",
        "Giro livre e marcas reconferidas alinhadas",
        "Travou ou marca saiu: pare, não dê partida, refaça o sincronismo"
      ]
    ],
    "mistakes": [
      "Trocar correia sem tensor/polias previstos",
      "Transferir ponto marcando a correia velha sem conferir referências",
      "Tensionar 'no dedo' em vez do método do fabricante",
      "Abrir tampa quente e pressurizada",
      "Completar só com água de torneira e ignorar concentração"
    ],
    "safety": [
      "Nunca abra reservatório/radiador quente; vapor e líquido sob pressão queimam",
      "Motor de interferência: giro manual antes da partida; se travar, pare",
      "Correia e ventoinha: mãos e roupas longe com motor girando; ventoinha pode partir sozinha",
      "Líquido de arrefecimento é tóxico e resíduo: recolha, não descarte no ralo"
    ],
    "tools": [
      "Ferramentas de travamento de sincronismo do modelo",
      "Torquímetro e método de tensão do fabricante",
      "Bomba manual de pressão com adaptadores de tampa",
      "Refratômetro",
      "Scanner para temperatura e ventoinhas",
      "Recipiente para líquido usado"
    ],
    "caseStudy": "Caso ilustrativo (não é caso real da rede): carro de baixa quilometragem com correia 'nova' pela quilometragem, mas vencida por tempo e molhada de óleo do retentor do comando. Trocados kit completo e retentor, com marcas conferidas após giro manual. O dono entendeu o prazo por tempo porque a data da última troca estava registrada — e vencida.",
    "practice": "Levante em um modelo atendido: intervalo da correia por km e tempo, se o motor é de interferência, o que entra no kit e se a bomba d'água é acionada pela dentada. Depois teste pressão e concentração de um carro do pátio e registre os valores.",
    "practiceMinutes": 45,
    "summary": "Correia vence por tempo e quilometragem, sincronismo se prova no giro manual e arrefecimento se diagnostica por pressão, concentração e fluxo — ar ou líquido, conforme o sintoma. Cabeçote é conclusão de teste, não de bolha.",
    "glossary": [
      [
        "Motor de interferência",
        "Válvula e pistão ocupam o mesmo espaço em tempos diferentes; erro de sincronismo entorta válvula"
      ],
      [
        "Sincronismo",
        "Relação exata entre virabrequim e comando(s) de válvulas"
      ],
      [
        "Refratômetro",
        "Mede concentração do aditivo pela refração da luz"
      ],
      [
        "Termostática",
        "Válvula que regula a passagem do líquido ao radiador por temperatura"
      ],
      [
        "Sangria de ar",
        "Retirada do ar preso no circuito após abertura"
      ]
    ]
  },
  "sistemas-4": {
    "symptoms": [
      [
        "Tranco em trocas e luz de emergência",
        "Código de câmbio/motor, tensão baixa ou comando de solenoides"
      ],
      [
        "Patina sob carga, rotação sobe sem andar",
        "Desgaste interno, nível/fluido errado ou embreagem (DSG/automatizado)"
      ],
      [
        "Zumbido que acompanha a velocidade (CVT)",
        "Polias/correia metálica ou rolamento; separar por teste"
      ],
      [
        "Trepidação na saída (DSG/automatizado)",
        "Embreagem, bimassa ou ponto de acoplamento sem aprendizado"
      ],
      [
        "Atraso para engatar ré/drive a frio",
        "Nível/fluido, pressão interna ou adaptação"
      ],
      [
        "Ruído em lenta que muda ao pisar na embreagem",
        "Volante bimassa ou rolamento de embreagem"
      ]
    ],
    "causes": [
      "Fluido errado, nível errado ou troca fora do prazo",
      "Código de motor/ABS forçando emergência do câmbio",
      "Mecatrônica/atuadores sem adaptação após reparo",
      "Embreagem gasta em DSG seco ou automatizado",
      "Bimassa com folga fora do limite",
      "Tensão de alimentação baixa ou massa ruim"
    ],
    "dontSwap": "Não venda troca de fluido como cura de patinação com limalha, nem condene câmbio inteiro antes de identificar o tipo, ler códigos de todos os módulos e conferir nível/fluido pelo método do modelo. Em DSG/automatizado, não troque embreagem sem aprendizado previsto.",
    "tests": [
      [
        "Scanner em câmbio, motor e ABS + tensão de alimentação",
        "Sem código que force emergência; alimentação estável",
        "Corrija motor/tensão primeiro e reteste antes de abrir câmbio"
      ],
      [
        "Nível e estado do fluido pelo método/temperatura do modelo",
        "Nível correto e fluido sem limalha excessiva",
        "Limalha e sintoma antigo: orçamento com risco escrito, não só troca de fluido"
      ],
      [
        "Teste de rua registrado: marcha, rotação, temperatura e condição da falha",
        "Falha reproduzível na condição anotada",
        "Sem reproduzir, não condene; entregue plano de monitoramento registrado"
      ]
    ],
    "mistakes": [
      "Tratar CVT, DSG e automático convencional com o mesmo procedimento",
      "Conferir nível sem temperatura/método do modelo",
      "Flush agressivo sem previsão do fabricante",
      "Trocar embreagem/mecatrônica sem adaptação",
      "Abrir para bimassa e não avaliar embreagem/atuador no mesmo desmonte"
    ],
    "safety": [
      "Fluido quente e câmbio em teste: carro apoiado corretamente e área livre",
      "Teste de rua com acompanhante registrando; motorista só dirige",
      "Descarte fluido e filtro como resíduo contaminado",
      "Embreagem/bimassa pesados: apoio e ferramenta adequados no desmonte"
    ],
    "tools": [
      "Scanner com módulos de câmbio e adaptações",
      "Termômetro/scanner para temperatura do fluido no nível",
      "Bomba de abastecimento de fluido do modelo",
      "Relógio comparador/método do fabricante para folga do bimassa",
      "Recipiente graduado para fluido drenado",
      "Ficha de teste de rua antes/depois"
    ],
    "caseStudy": "Caso ilustrativo (não é caso real da rede): automatizado trepidando na saída após troca de embreagem em outra oficina, sem aprendizado do ponto de acoplamento. Códigos limpos, atuador respondendo; feito o aprendizado previsto e teste de rua registrado, a trepidação sumiu sem trocar peça. O defeito era procedimento incompleto.",
    "practice": "Classifique três carros do pátio por tipo de câmbio e anote, para cada um: fluido/especificação, como se confere nível, se há adaptação após reparo e um defeito típico. Não drene nada nesta prática.",
    "practiceMinutes": 35,
    "summary": "Cada câmbio é um sistema: identificar o tipo manda no fluido, no nível, no aprendizado e no defeito típico. Bimassa se mede, embreagem se aprende e troca de fluido não ressuscita desgaste.",
    "glossary": [
      [
        "CVT",
        "Câmbio de variação contínua por polias e correia/corrente metálica"
      ],
      [
        "DSG",
        "Dupla embreagem: dois conjuntos de marchas com mecatrônica"
      ],
      [
        "Automatizado",
        "Câmbio manual com embreagem e trocas por atuadores"
      ],
      [
        "Mecatrônica",
        "Módulo que comanda embreagens e trocas no DSG"
      ],
      [
        "Bimassa",
        "Volante em duas massas que amortece vibração torsional"
      ]
    ]
  },
  "sistemas-5": {
    "symptoms": [
      [
        "Contrata e a pessoa sai em 60 dias",
        "Vaga mal definida ou onboarding inexistente"
      ],
      [
        "Comissão alta e retrabalho alto juntos",
        "Regra premia faturar, não acertar"
      ],
      [
        "Agenda cheia e entrega sempre atrasada",
        "Escala acima da capacidade real"
      ],
      [
        "Correção vira discussão pessoal",
        "Feedback sem fato, impacto e combinado"
      ],
      [
        "Um funcionário 'segura' a oficina",
        "Sem padrão nem cobertura: conhecimento só na cabeça dele"
      ]
    ],
    "causes": [
      "Contratar no desespero sem prova prática nem critério",
      "Novo aprendendo atalho com quem estiver do lado",
      "Comissão só sobre faturamento, sem trava de qualidade",
      "Feedback acumulado e despejado de uma vez",
      "Escala montada por desejo de agenda, não por horas reais"
    ],
    "dontSwap": "Não troque a pessoa antes de trocar o processo: vaga, onboarding, regra de comissão e escala explicam boa parte do 'funcionário ruim'. Demitir sem corrigir o sistema só agenda o mesmo problema com outro nome.",
    "tests": [
      [
        "Capacidade: horas produtivas reais da equipe × horas vendidas na semana",
        "Horas vendidas dentro da capacidade com folga para imprevisto",
        "Acima da capacidade: corte agenda ou reforce equipe antes de prometer prazo"
      ],
      [
        "Comissão simulada com três ordens reais (boa, com retrabalho, com desconto)",
        "Regra calculável pela equipe e retrabalho penalizado conforme escrito",
        "Ninguém consegue calcular: simplifique e reapresente antes de valer"
      ],
      [
        "Onboarding: lista 30-60-90 assinada por padrinho e funcionário",
        "Etapas concluídas com evidência, não só tempo passado",
        "Etapa vencida sem evidência: autonomia ainda não liberada"
      ]
    ],
    "mistakes": [
      "Anunciar vaga genérica 'mecânico com experiência' sem entrega definida",
      "Pagar comissão que ninguém sabe calcular",
      "Corrigir em público e elogiar nunca",
      "Montar escala sem folga, férias e cobertura",
      "Prometer vínculo/pagamento sem validar com contador/advogado"
    ],
    "safety": [
      "Segurança é inegociável na contratação e no onboarding, não item de cartaz",
      "Correção privada, sem humilhação; assédio não é liderança",
      "Escala com descanso conforme regra aplicável; fadiga causa acidente e retrabalho"
    ],
    "tools": [
      "Descrição de vaga com entrega e inegociáveis",
      "Roteiro de entrevista e prova prática curta",
      "Lista de onboarding 30-60-90",
      "Planilha de simulação de comissão",
      "Ficha de feedback (fato, impacto, combinado, revisão)",
      "Quadro de capacidade × agenda"
    ],
    "caseStudy": "Caso ilustrativo (não é caso real da rede): oficina com retrabalho alto pagava comissão só sobre faturamento. Ao simular a regra com ordens reais, a equipe viu que trocar peça rendia mais que diagnosticar. Nova regra sobre margem com trava de retrabalho, apresentada e assinada, reduziu a troca sem teste — porque o incentivo mudou, não porque houve discurso.",
    "practice": "Escreva a vaga de uma função real da oficina (entrega, inegociáveis, o que se ensina em 90 dias) e monte a lista de onboarding 30-60-90 com padrinho. Depois simule a comissão atual em três ordens e anote o comportamento que ela premia.",
    "practiceMinutes": 50,
    "summary": "PES/GES em método: contratar por entrega, entrar com onboarding, pagar pelo comportamento certo, corrigir com fato e escalar pela capacidade. Liderança é o sistema que funciona quando o dono não está olhando.",
    "glossary": [
      [
        "Onboarding",
        "Entrada acompanhada do novo funcionário, com etapas e responsáveis"
      ],
      [
        "Padrinho",
        "Quem acompanha e assina as etapas do onboarding"
      ],
      [
        "Trava de qualidade",
        "Regra que reduz comissão de serviço que volta em garantia"
      ],
      [
        "Capacidade",
        "Horas produtivas reais disponíveis para vender"
      ],
      [
        "Feedback",
        "Conversa específica de correção ou reconhecimento, com combinado"
      ]
    ]
  },
  "sistemas-6": {
    "symptoms": [
      [
        "Cliente só volta quando quebra",
        "Sem cadência nem previsão registrada na entrega"
      ],
      [
        "Reclamação pública sem aviso prévio",
        "Faltou D+2 para capturar o problema pequeno"
      ],
      [
        "Orçamento de revisão esquecido",
        "Item em observação não virou contato D+30"
      ],
      [
        "Mensagem ignorada em massa",
        "Oferta genérica sem carro, serviço nem próximo passo"
      ]
    ],
    "causes": [
      "Entrega sem registrar item em observação e prazo",
      "Pós-venda sem dono, horário nem lista diária",
      "Contato só para vender, nunca para conferir",
      "Base sem consentimento e insistência após pedido de parar"
    ],
    "dontSwap": "Não troque pós-venda por desconto: cliente que não volta por falta de contato não se recupera com promoção genérica. Primeiro cadência e registro; oferta depois, se fizer sentido.",
    "tests": [
      [
        "Lista de entregas de dois dias atrás × contatos D+2 feitos",
        "Todos contatados ou com tentativa registrada",
        "Faltou contato: ajuste dono/horário antes de culpar a equipe"
      ],
      [
        "Itens em observação vencendo × contatos D+30 feitos",
        "Convite concreto gerado para cada item vencendo",
        "Sem item registrado na entrega, D+30 não tem o que dizer"
      ],
      [
        "Retorno em 6/12 meses dos clientes contatados",
        "Taxa conhecida e acompanhada mês a mês",
        "Sem medir, não dá para saber se a cadência funciona"
      ]
    ],
    "mistakes": [
      "Ligar no D+2 já vendendo outro serviço",
      "Discutir problema por mensagem em vez de agendar retorno",
      "Comprar lista ou insistir após pedido de parar",
      "Mensagem igual para todos, sem o carro e o serviço do cliente"
    ],
    "safety": [
      "Use dados do cliente só para a finalidade combinada e guarde com acesso controlado",
      "Respeite pedido de parar contato imediatamente",
      "Problema de segurança relatado no D+2 vira retorno prioritário, não fila comum"
    ],
    "tools": [
      "Lista diária D+2/D+30 gerada das entregas",
      "Roteiro curto de três perguntas do D+2",
      "Ficha do cliente com item em observação e prazo",
      "Registro de consentimento e de cada contato",
      "Quadro simples de indicadores de retorno"
    ],
    "caseStudy": "Caso ilustrativo (não é caso real da rede): no D+2, cliente relatou ruído novo após troca de amortecedores. Retorno no mesmo dia achou coxim mal assentado, corrigido sem custo e com registro. O que seria avaliação negativa virou confiança — porque a oficina perguntou antes de o cliente reclamar.",
    "practice": "Monte a lista de entregas dos últimos dois dias e de trinta dias atrás, faça os contatos com o roteiro e registre respostas e próximos passos. Se não houver base, simule com três ordens antigas e escreva as mensagens.",
    "practiceMinutes": 40,
    "summary": "D+2 captura problema pequeno, D+30 transforma previsão registrada em recompra. Pós-venda com dono, lista e medição é a agenda do mês que vem sendo construída hoje.",
    "glossary": [
      [
        "D+2 / D+30",
        "Contatos dois e trinta dias após a entrega"
      ],
      [
        "Item em observação",
        "Peça/serviço com vida estimada registrada para retorno programado"
      ],
      [
        "Recompra",
        "Cliente voltar para novo serviço por confiança e previsão"
      ],
      [
        "Consentimento",
        "Aceite do cliente para ser contatado naquele canal"
      ]
    ]
  },
  "sistemas-7": {
    "symptoms": [
      [
        "Carro parado esperando filtro comum",
        "Item A sem ponto de pedido"
      ],
      [
        "Prateleira cheia e caixa vazio",
        "Estoque C encalhado comprado sem giro"
      ],
      [
        "Compra urgente toda semana com frete caro",
        "Sem rotina de compras nem cobertura calculada"
      ],
      [
        "Faturamento sobe e sobra não aparece",
        "Margem, retrabalho e desconto sem indicador"
      ],
      [
        "Peça defeituosa esquecida na prateleira",
        "Devolução/garantia sem processo nem prazo"
      ]
    ],
    "causes": [
      "Comprar por sensação, sem consumo médio nem prazo do fornecedor",
      "Não classificar ABC nem revisar estoque parado",
      "Recebimento sem conferência de código e quantidade",
      "Indicador sem dono, meta nem ação",
      "Peça do cliente aceita sem regra escrita"
    ],
    "dontSwap": "Não troque de fornecedor nem encha a prateleira antes de calcular cobertura e ponto de pedido dos itens A. Falta de peça comum é defeito de conta, não de sorte.",
    "tests": [
      [
        "Cobertura dos itens A: estoque ÷ consumo médio diário",
        "Cobertura maior que o prazo do fornecedor mais segurança",
        "Cobertura menor: pedido já está atrasado; ajuste ponto de pedido"
      ],
      [
        "Ponto de pedido: consumo diário × prazo de entrega + segurança",
        "Pedido disparado ao atingir o ponto, sem depender de memória",
        "Sem ponto calculado, a compra volta a ser emergência"
      ],
      [
        "Margem por ordem e retrabalho da semana",
        "Dentro da meta definida pela oficina",
        "Fora da meta: ação nomeada (preço, desconto, processo) com dono e prazo"
      ]
    ],
    "mistakes": [
      "Comprar item raro para 'ter de tudo' e travar o caixa",
      "Não conferir recebimento e descobrir erro na hora do serviço",
      "Olhar só faturamento e ignorar margem e retrabalho",
      "Reunião longa sem número nem decisão registrada"
    ],
    "safety": [
      "Peça de segurança (freio, direção, suspensão) só de fornecedor confiável e procedência registrada",
      "Estoque de químicos e baterias com armazenamento e descarte adequados",
      "Regra escrita para peça do cliente protege cliente e oficina"
    ],
    "tools": [
      "Planilha/sistema com curva ABC e consumo médio",
      "Cálculo de cobertura e ponto de pedido por item A",
      "Ficha de conferência de recebimento",
      "Quadro semanal de indicadores com dono e meta",
      "Agenda de rotina diária/semanal/mensal"
    ],
    "caseStudy": "Caso ilustrativo (não é caso real da rede): oficina perdia serviço por falta de filtro dos modelos mais atendidos e tinha prateleira cheia de peça rara. Calculados cobertura e ponto de pedido dos itens A e decidido o destino do estoque parado, a compra urgente caiu e o caixa respirou — sem trocar de fornecedor.",
    "practice": "Escolha cinco itens A, calcule consumo médio diário, cobertura e ponto de pedido com o prazo real do fornecedor. Depois liste os cinco indicadores da semana com dono e meta.",
    "practiceMinutes": 45,
    "summary": "Estoque com conta: ABC, cobertura e ponto de pedido; compras com conferência e devolução; indicadores poucos, semanais e com ação. Rotina curta e registrada sustenta o que a boa intenção não sustenta.",
    "glossary": [
      [
        "Curva ABC",
        "Classificação por giro/margem: A crítico, C raro"
      ],
      [
        "Cobertura",
        "Dias que o estoque atual dura no consumo médio"
      ],
      [
        "Ponto de pedido",
        "Estoque mínimo que dispara a compra"
      ],
      [
        "Ticket médio",
        "Faturamento dividido pelo número de ordens"
      ],
      [
        "Margem por ordem",
        "O que sobra da ordem após custos diretos do serviço"
      ]
    ]
  }
};

export const sistemasOperacaoExam: ExamQuestion[] = [
  {
    "id": "sistemas-e01",
    "q": "Carro chega com pedal de freio afundando devagar e nível baixo. Primeiro passo correto?",
    "options": [
      "Teste de rua para sentir o freio",
      "Trocar pastilhas dianteiras",
      "Parado: nível, vazamentos, pedal sob pressão e códigos",
      "Completar fluido e liberar"
    ],
    "answer": 2,
    "explain": "Pedal inseguro não vai para a rua. Diagnóstico parado separa vazamento de defeito de atrito antes de qualquer troca."
  },
  {
    "id": "sistemas-e02",
    "q": "Tambor medido acima do limite gravado, com lona nova na mão. Decisão?",
    "options": [
      "Não montar: tambor fora do limite se substitui (retífica só se prevista e dentro da medida)",
      "Montar a lona; ela assenta com o uso",
      "Retificar sem medir de novo",
      "Apertar mais o ajustador para compensar"
    ],
    "answer": 0,
    "explain": "Lona nova em tambor fora do limite não assenta e gera pedal longo e ruído. Medida manda, não esperança."
  },
  {
    "id": "sistemas-e03",
    "q": "Troca de pastilha traseira com EPB, sem scanner compatível na oficina. O que fazer?",
    "options": [
      "Forçar o êmbolo girando com alicate",
      "Ligar 12 V direto no motor da pinça",
      "Soltar o cabo e empurrar o êmbolo",
      "Parar: sem modo de serviço confirmado, não recolher nem forçar; encaminhar ou providenciar scanner"
    ],
    "answer": 3,
    "explain": "Regra de parada do EPB: forçar destrói a pinça. Modo de serviço por scanner, com mantenedor de bateria, é pré-requisito."
  },
  {
    "id": "sistemas-e04",
    "q": "Ao recolher êmbolo, por que abrir o sangrador?",
    "options": [
      "Para esvaziar todo o sistema",
      "Para o fluido velho sair em vez de voltar ao modulador ABS e transbordar o reservatório",
      "Para entrar ar e facilitar",
      "Não há motivo; é opcional"
    ],
    "answer": 1,
    "explain": "Fluido contaminado empurrado de volta atinge o ABS. Sangrador aberto direciona o fluido velho para recipiente."
  },
  {
    "id": "sistemas-e05",
    "q": "Luz ESP acesa logo após alinhamento, sem código de sensor de roda. Suspeita e ação?",
    "options": [
      "Trocar o modulador ABS",
      "Apagar a luz e rodar para ver",
      "Calibração do ângulo de direção em piso plano, rodas retas, após ler códigos",
      "Trocar as quatro pastilhas"
    ],
    "answer": 2,
    "explain": "ESP compara ângulo do volante com o giro do carro. Alinhamento pode exigir calibração do ângulo de direção."
  },
  {
    "id": "sistemas-e06",
    "q": "Ar-condicionado: etiqueta indica R-1234yf e a oficina só tem máquina para R-134a. Conduta?",
    "options": [
      "Completar com R-134a, é parecido",
      "Misturar metade de cada",
      "Soltar o gás e recarregar do zero",
      "Não abrir o circuito: refrigerante não se mistura; encaminhar a quem tem equipamento adequado"
    ],
    "answer": 3,
    "explain": "Refrigerantes e óleos incompatíveis não se misturam, e sem recolhimento adequado não se abre o circuito."
  },
  {
    "id": "sistemas-e07",
    "q": "Pressões do AC fora da tabela e suspeita de vazamento lento. Próximo passo?",
    "options": [
      "Provar vazamento com detector apropriado/nitrogênio regulado e reparar a causa antes da carga",
      "Completar gás até gelar",
      "Trocar o compressor",
      "Usar ar comprimido da rede para testar"
    ],
    "answer": 0,
    "explain": "Recarregar vazando vende o mesmo serviço duas vezes. Vazamento se prova e se repara; carga é por massa."
  },
  {
    "id": "sistemas-e08",
    "q": "Etiqueta pede 450 g e foram carregados 650 g 'para gelar mais'. Efeito provável?",
    "options": [
      "Melhora sempre",
      "Pressão alta, compressor forçado e pior desempenho em dia quente",
      "Nenhum, excesso sai sozinho",
      "Só aumenta o consumo de combustível"
    ],
    "answer": 1,
    "explain": "Carga correta é por massa. Excesso eleva pressão e piora o desempenho justamente no calor."
  },
  {
    "id": "sistemas-e09",
    "q": "Correia dentada com 40.000 km, mas 6 anos, e manual manda trocar com 60.000 km ou 5 anos. Decisão?",
    "options": [
      "Esperar os 60.000 km",
      "Só inspecionar visualmente e liberar por mais um ano",
      "Trocar só se fizer ruído",
      "Trocar: prazo por tempo venceu primeiro"
    ],
    "answer": 3,
    "explain": "Correia vence por quilometragem ou tempo, o que vier primeiro. Idade e calor degradam mesmo rodando pouco."
  },
  {
    "id": "sistemas-e10",
    "q": "Após tensionar a correia em motor de interferência, antes da partida:",
    "options": [
      "Dar partida rápida para assentar",
      "Acelerar em ponto morto",
      "Girar à mão duas voltas do virabrequim e reconferir marcas; se travar, parar",
      "Confiar nas marcas feitas na correia velha"
    ],
    "answer": 2,
    "explain": "Giro manual prova o sincronismo sem entortar válvula. Travou, para — não se força nem se dá partida."
  },
  {
    "id": "sistemas-e11",
    "q": "Superaquece só no trânsito; em estrada, normal. Direção do diagnóstico?",
    "options": [
      "Fluxo de ar: ventoinha/estágios, defletores e radiador obstruído por fora",
      "Fluxo de líquido: bomba e radiador interno primeiro",
      "Junta de cabeçote, trocar direto",
      "Termostática travada aberta"
    ],
    "answer": 0,
    "explain": "Parado, quem move o ar é a ventoinha. Sintoma só no trânsito aponta fluxo de ar antes de fluxo de líquido."
  },
  {
    "id": "sistemas-e12",
    "q": "Tampa do reservatório não segura a pressão especificada no teste. Conclusão?",
    "options": [
      "Cabeçote condenado",
      "Trocar a tampa e retestar: sem pressão, o líquido ferve antes e imita defeito maior",
      "Radiador entupido",
      "Bomba d'água sem palheta"
    ],
    "answer": 1,
    "explain": "Sistema de arrefecimento é sistema de pressão. Tampa fraca ferve 'sem defeito' e se prova com bomba manual."
  },
  {
    "id": "sistemas-e13",
    "q": "CVT patinando, fluido muito escuro com limalha. Vender só a troca de fluido como cura é:",
    "options": [
      "Correto, fluido novo resolve desgaste",
      "Correto se fizer flush agressivo",
      "Incorreto: há indicação de desgaste; orçamento separa manutenção de reparo, com risco escrito",
      "Correto se usar fluido de automático convencional"
    ],
    "answer": 2,
    "explain": "Troca de fluido é manutenção, não ressurreição de polias/correia. Limalha e patinação pedem conversa de risco."
  },
  {
    "id": "sistemas-e14",
    "q": "DSG com trepidação na saída após troca de embreagem sem adaptação. Primeiro passo?",
    "options": [
      "Trocar a mecatrônica",
      "Trocar o fluido por outro tipo",
      "Condenar o bimassa pelo barulho",
      "Fazer o aprendizado/adaptação previsto e testar de forma registrada"
    ],
    "answer": 3,
    "explain": "Peça nova com valores velhos trepida. Adaptação prevista faz parte do serviço em DSG e automatizado."
  },
  {
    "id": "sistemas-e15",
    "q": "Ruído em lenta que muda ao pisar na embreagem. Para condenar o bimassa:",
    "options": [
      "Basta o barulho",
      "Medir folga angular/axial pelo método do fabricante e avaliar embreagem/atuador no mesmo desmonte",
      "Trocar primeiro o rolamento da roda",
      "Apertar os parafusos do volante"
    ],
    "answer": 1,
    "explain": "Bimassa se mede contra limite, não se condena pelo ouvido. E o desmonte avalia o conjunto inteiro."
  },
  {
    "id": "sistemas-e16",
    "q": "Comissão só sobre faturamento, retrabalho subindo. Leitura correta?",
    "options": [
      "A regra premia trocar peça, não diagnosticar e acertar; redesenhar sobre margem/produção com trava de retrabalho",
      "Equipe preguiçosa",
      "Aumentar a comissão resolve",
      "Cortar a comissão sem regra nova"
    ],
    "answer": 0,
    "explain": "Incentivo errado compra comportamento errado. Simule a regra com ordens reais e mostre como se ganha."
  },
  {
    "id": "sistemas-e17",
    "q": "Equipe entrega 120 h vendidas/semana, capacidade real de 100 h. Escala/agenda devem:",
    "options": [
      "Prometer 120 h e cobrar hora extra crônica",
      "Cortar pausas para caber",
      "Ignorar, capacidade é teoria",
      "Limitar agenda à capacidade ou reforçar equipe; prometer acima fabrica atraso"
    ],
    "answer": 3,
    "explain": "Escala se monta pela capacidade real. Acima dela, atraso e fadiga são resultado do planejamento, não da equipe."
  },
  {
    "id": "sistemas-e18",
    "q": "No D+2 o cliente relata ruído novo após o serviço. Conduta?",
    "options": [
      "Esperar o D+30",
      "Discutir por mensagem que é normal",
      "Agendar retorno prioritário e registrar; capturar o problema ainda pequeno",
      "Oferecer desconto no próximo serviço"
    ],
    "answer": 2,
    "explain": "D+2 existe para descobrir cedo. Problema relatado vira retorno prioritário, não debate."
  },
  {
    "id": "sistemas-e19",
    "q": "Item A: estoque de 60 filtros, consumo médio de 3 por dia. Cobertura?",
    "options": [
      "3 dias",
      "20 dias",
      "60 dias",
      "180 dias"
    ],
    "answer": 1,
    "explain": "Cobertura = estoque ÷ consumo médio diário = 60 ÷ 3 = 20 dias."
  },
  {
    "id": "sistemas-e20",
    "q": "Consumo de 2 pastilhas/dia, fornecedor entrega em 4 dias, segurança de 4 unidades. Ponto de pedido?",
    "options": [
      "4 unidades",
      "8 unidades",
      "16 unidades",
      "12 unidades"
    ],
    "answer": 3,
    "explain": "Ponto de pedido = 2 × 4 + 4 = 12 unidades. Ao atingir 12, compra-se sem depender de memória."
  },
  {
    "id": "sistemas-e21",
    "q": "Faturamento subiu 20% e a sobra caiu. Indicadores para olhar primeiro?",
    "options": [
      "Margem por ordem, retrabalho/garantia e desconto concedido",
      "Só ticket médio",
      "Número de seguidores",
      "Quantidade de carros no pátio"
    ],
    "answer": 0,
    "explain": "Movimento não é lucro. Margem, retrabalho e desconto explicam faturar mais e sobrar menos."
  }
];

export const conteudoSistemasOperacaoFase3 = {
  section: sistemasOperacaoSection,
  lessons: sistemasOperacaoLessons,
  deep: sistemasOperacaoDeep,
  exam: sistemasOperacaoExam,
};

export default conteudoSistemasOperacaoFase3;
