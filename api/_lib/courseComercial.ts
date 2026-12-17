// HENIZA EDUCA — Fase 1 comercial (auditoria dos doutores, 17/12/2026)
// Curso: "OficIA — da recepção à entrega"
// Categoria honesta: curso livre de aperfeiçoamento em método e processo de
// oficina. Não é diploma, não é formação técnica e não tem reconhecimento
// do MEC. Os casos são ilustrativos e fictícios, rotulados como tal.
//
// Conteúdo novo, pronto para integração, no padrão existente do curso:
// lessons {id, title, minutes, body, checklist},
// deep por id {symptoms, causes, dontSwap, tests, mistakes, safety, tools,
// caseStudy, practice, practiceMinutes, summary, glossary} e
// exam da seção {id, q, options[4], answer, explain}.
//
// Precisão jurídica: este material ensina o piso legal e o método de
// registro. Não é parecer jurídico nem contábil. Termo de garantia, nota
// fiscal e documentos devem ser validados com advogado e contador da
// oficina, conforme o regime tributário e o município/estado de atuação.

export interface ComercialLesson {
  id: string;
  title: string;
  minutes: number;
  body: string[];
  checklist: string[];
}

export interface ComercialDeep {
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
}

export interface ComercialExamQuestion {
  id: string;
  q: string;
  options: [string, string, string, string];
  answer: number; // índice da alternativa correta (0–3)
  explain: string;
}

export const comercialSection = {
  id: "comercial",
  title: "Comercial, garantia e agenda — o dinheiro e a lei da oficina",
  intro:
    "Recepção que só registra não enche agenda nem protege a oficina. " +
    "Esta seção fecha o buraco comercial apontado na auditoria: garantia " +
    "legal e termo de garantia, nota fiscal e documentos do serviço, " +
    "agenda e capacidade real, negociação sem empurrar serviço e " +
    "follow-up de orçamento com venda de revisão preventiva. " +
    "Competências observáveis: explicar o prazo legal de garantia sem " +
    "prometer além dele, montar o pacote de documentos de um serviço, " +
    "calcular quantas horas vendáveis cabem no dia, responder a uma " +
    "objeção de preço com opções honestas e conduzir um follow-up que " +
    "respeita o cliente e a LGPD.",
} as const;

export const comercialLessons: ComercialLesson[] = [
  {
    id: "comercial-1",
    title: "Garantia legal (CDC) e termo de garantia: o piso que ninguém pode baixar",
    minutes: 14,
    body: [
      "Garantia não é favor da oficina nem peça de marketing: é obrigação legal. Pelo Código de Defesa do Consumidor (CDC, art. 26), o prazo para o consumidor reclamar de vício aparente ou de fácil constatação em produto ou serviço durável é de 90 dias. Peça de automóvel e serviço de oficina são, em regra, tratados como duráveis — portanto, um termo de garantia que prometa só 30 dias para o serviço não protege a oficina: o piso legal de 90 dias continua valendo, e o papel menor que a lei só gera conflito e desconfiança quando o cliente volta no dia 60. Se o vício for oculto — aquele que só aparece com o uso, como uma vedação que começa a vazar semanas depois — o prazo começa a contar quando o defeito fica evidenciado, não na data da entrega. Isso não significa 'tudo grátis por 90 dias aconteça o que acontecer': a garantia cobre vício do serviço executado e da peça fornecida, não desgaste natural, mau uso, acidente, falta de manutenção ou defeito de outro sistema que não foi mexido. Separar essas coisas, com registro, é o trabalho desta lição.",
      "Quando o serviço apresenta vício, o CDC (art. 20) dá ao consumidor o direito de exigir, à sua escolha, a reexecução do serviço sem custo adicional, a restituição imediata do valor pago (atualizado, sem prejuízo de perdas e danos) ou o abatimento proporcional do preço. Na prática da oficina, a reexecução bem feita e rápida costuma ser o caminho que preserva o cliente — mas quem escolhe entre as alternativas legais é o consumidor, não a oficina. Também é importante não confundir vício com dano: se o defeito do serviço causar um prejuízo maior (por exemplo, um vazamento que funde o motor), entra a responsabilidade pelo fato do serviço, com prazo de prescrição de cinco anos para reparação de danos (art. 27). É por isso que garantia se trata com seriedade técnica e documental, e não com 'traz aqui que a gente vê'.",
      "Acima do piso legal, a oficina pode oferecer garantia contratual — por exemplo, 12 meses em determinado serviço — e aí ela vira promessa que obriga (art. 50): a garantia contratual é complementar à legal e deve ser dada por termo escrito, com o que cobre, o que não cobre, prazo, condições e como o cliente aciona. Prometer além do que a operação sustenta é prejuízo certo: cada retorno em garantia consome hora de elevador, peça e reputação. Antes de anunciar prazo maior, provisione: separe uma fração de cada serviço para cobrir retornos e meça sua taxa real de retorno. E nunca use a garantia contratual para esconder a legal: dizer 'garantia de 30 dias' quando a lei garante 90 é informação enganosa. O termo certo diz o prazo legal, diz o prazo contratual se houver, e explica as exclusões com linguagem simples.",
      "O termo de garantia só funciona se vier acompanhado de prova do que foi feito: ordem de serviço com diagnóstico, peças aplicadas (marca, código e lote quando houver), quilometragem de entrada e saída, data de entrega, nota fiscal e a assinatura ou aceite do cliente. Sem isso, qualquer discussão vira palavra contra palavra — e, na relação de consumo, quem tem o dever de informar e documentar é o fornecedor. Peça trazida pelo cliente merece registro expresso: a oficina responde pela mão de obra executada, mas a peça que ela não forneceu não ganha garantia da oficina; isso precisa estar escrito e aceito antes do serviço, não descoberto depois. Este conteúdo é orientação de método, não parecer jurídico: antes de adotar o modelo de termo do kit de implantação, valide o texto com um advogado, porque detalhes mudam conforme o tipo de serviço e a prática local do Procon.",
    ],
    checklist: [
      "Termo de garantia informa o prazo legal de 90 dias (serviço/peça durável) sem tentar reduzi-lo",
      "Garantia contratual maior que a legal, se oferecida, está por escrito, com cobertura, exclusões e forma de acionamento",
      "Exclusões são de vício alheio ao serviço (desgaste, mau uso, outro sistema), nunca uma lista para fugir do próprio defeito",
      "Ordem de serviço registra diagnóstico, peças (marca/código), KM de entrada e saída e data de entrega",
      "Peça trazida pelo cliente tem registro expresso de que a garantia da oficina é só da mão de obra",
      "Taxa de retorno em garantia é medida e provisionada no preço, não tratada como surpresa",
      "Modelo de termo validado com advogado antes de entrar em uso",
    ],
  },
  {
    id: "comercial-2",
    title: "Nota fiscal e documentos do serviço: o pacote que prova o que foi feito",
    minutes: 13,
    body: [
      "Documento não é burocracia: é a memória da oficina quando a memória das pessoas falha. O pacote mínimo de um serviço bem fechado tem cinco peças que se amarram: orçamento prévio aprovado, ordem de serviço (OS) com o relato do cliente e o diagnóstico, registro da execução (peças aplicadas, KM, fotos quando fizer sentido), nota fiscal e termo de garantia/entrega. O CDC (art. 40) obriga o fornecedor a entregar orçamento prévio discriminando mão de obra, materiais e equipamentos, condições de pagamento e datas de início e término; salvo estipulação em contrário, o valor orçado vale por dez dias contados do recebimento pelo consumidor. Serviço executado sem aprovação do orçamento, ou item cobrado que não estava no aprovado, é o tipo de economia de cinco minutos que vira reclamação no Procon, chargeback no cartão e cliente perdido. Aprovou a mais no meio do caminho? Registra a nova aprovação antes de executar, com o mesmo cuidado da primeira.",
      "Nota fiscal de oficina tem uma particularidade que confunde muita gente: mão de obra é serviço, tributado pelo ISS municipal, e peça vendida é mercadoria, tributada pelo ICMS estadual. Dependendo do município, do estado e do regime tributário da empresa (MEI, Simples Nacional, lucro presumido etc.), a emissão pode envolver nota fiscal de serviço eletrônica (NFS-e) para a mão de obra e nota fiscal eletrônica de mercadoria (NF-e) para as peças, ou arranjos locais específicos. Não existe uma regra única nacional que este curso possa ensinar sem inventar: quem define o desenho certo é o contador da oficina, considerando onde ela está, como está enquadrada e se vende peça separada ou só aplica no serviço. O que o curso afirma sem medo é o princípio: todo serviço e toda peça cobrados precisam de documento fiscal correspondente, emitido no ato, com valores que batem com o orçamento aprovado e com o pagamento. 'Sem nota sai mais barato' é sonegação, expõe a empresa e o cliente, e destrói a prova de garantia dos dois lados.",
      "Documento bom também protege o caixa. A OS fechada com forma de pagamento, parcelas e vencimentos alimenta o contas a receber; a nota emitida alimenta a contabilidade e o imposto certo; o registro de peças aplicadas alimenta o estoque e o custo real do serviço. Quando esses três não conversam — nota de um valor, OS de outro, pagamento de um terceiro — a oficina perde o controle da margem e ainda cria risco fiscal. Guarde os documentos pelo prazo que o contador orientar (em regra, anos, não meses), com cópia digital organizada por placa/OS, e trate os dados do cliente conforme a LGPD: colete só o necessário, não exponha placa e documento em foto de rede social e não use a base de clientes para disparo sem base legal e opção de sair.",
      "Na entrega, o cliente recebe: nota(s) fiscal(is), termo de garantia, relação do que foi feito e, quando aplicável, as peças substituídas ou a oferta de mostrá-las antes do descarte — prática que evita a suspeita clássica de 'trocaram peça boa'. Se o cliente recusar algum serviço recomendado (por exemplo, rodar com pneu no limite), registre a recomendação e a recusa com aceite dele: isso protege a oficina e, mais importante, deixa claro para o cliente o risco que ele assumiu. Documento, aqui, não é desconfiança: é o que permite à oficina dizer 'está tudo aqui, confira' — e é essa transparência que faz o cliente voltar e indicar.",
    ],
    checklist: [
      "Orçamento prévio discriminado (mão de obra, peças, pagamento, prazos) entregue e aprovado antes de executar",
      "Validade do orçamento informada (regra do CDC: 10 dias, salvo estipulação diversa registrada)",
      "Serviço extra descoberto no meio só executa com nova aprovação registrada",
      "Nota fiscal emitida para mão de obra e peças conforme regime e município, com desenho validado pelo contador",
      "Valores de orçamento, OS, nota e pagamento conferem entre si antes da entrega",
      "Cliente recebe nota, termo de garantia e relação do serviço; peças substituídas são mostradas/oferecidas",
      "Recusa de serviço recomendado registrada com aceite do cliente",
      "Documentos arquivados (digital, por placa/OS) pelo prazo orientado pelo contador, com cuidado de LGPD",
    ],
  },
  {
    id: "comercial-3",
    title: "Agenda e capacidade: quantos carros cabem amanhã, de verdade",
    minutes: 14,
    body: [
      "Fila priorizada sem capacidade é promessa quebrada com método. Capacidade é a conta que responde 'quantos carros cabem amanhã?' antes de a recepção prometer horário. A unidade certa não é carro, é hora vendável: some as horas de trabalho dos mecânicos produtivos, desconte o tempo que não vira serviço vendido (pausas, organização, espera de peça, retrabalho, atendimento) e você tem as horas que podem ser prometidas. Exemplo: dois mecânicos em jornada de 8 horas, com 75% de aproveitamento produtivo realista, entregam 12 horas vendáveis por dia — não 16. Se os serviços agendados somam 15 horas estimadas, o dia já nasceu atrasado, e nenhum esforço de recepção conserta isso: alguém vai receber o carro de volta sem terminar ou vai esperar além do prometido. Medir o aproveitamento real por duas semanas, sem chute, é o primeiro passo; oficina que agenda pela jornada cheia vive apagando incêndio.",
      "Capacidade também tem gargalo: o recurso mais escasso manda no ritmo. Pode ser o elevador (três mecânicos e dois elevadores = capacidade de dois), o alinhador único, o scanner, o eletricista que só um sabe fazer, ou a peça que demora dois dias. Agendar serviço de alinhamento além das horas do alinhador, ou diagnóstico elétrico além das horas do único eletricista, cria fila invisível dentro da oficina. A agenda boa enxerga o gargalo e agenda por ele: serviços que disputam o mesmo recurso raro entram em fila própria, com prazo honesto. E toda estimativa de tempo precisa de margem: diagnóstico não é serviço fechado, é investigação com teto autorizado — prometa a entrega do diagnóstico, não a do conserto que ainda não foi diagnosticado.",
      "Agenda saudável não é agenda lotada a 100%. Carro que quebra na rua, retorno em garantia e serviço que revela defeito escondido acontecem toda semana; se não houver folga planejada, cada imprevisto rouba o horário de um cliente que agendou certo. Uma prática comum é reservar uma fração da capacidade (por exemplo, 10–20% das horas vendáveis) para urgências e retornos, liberando a folga no fim do dia anterior se nada aparecer — o número exato cada oficina calibra com seu histórico, não existe percentual mágico. O outro lado é o buraco: hora vendável vazia não volta. Por isso a agenda trabalha com lista de espera ativa (clientes que aceitam ser chamados se abrir vaga) e com confirmação no dia anterior, que reduz a falta sem aviso — o famoso no-show que deixa elevador parado com fila na porta.",
      "Promessa de prazo é venda de confiança. Ao agendar, diga três coisas: quando o carro entra, quando você dá retorno com diagnóstico/orçamento e qual é a previsão de entrega condicionada à aprovação e à peça. Se atrasar, avise antes do prazo vencer, com novo prazo realista — cliente perdoa atraso avisado, não perdoa descobrir sozinho. No fim do dia, compare o prometido com o entregue: quantas horas foram vendidas, quantas foram produzidas, onde vazou tempo. Esse placar simples, revisado toda semana, é o que transforma agenda de caderno de recados em instrumento de gestão — e é ele que diz se a oficina precisa de mais um mecânico, de um elevador, ou só de parar de prometer o que não cabe.",
    ],
    checklist: [
      "Horas vendáveis do dia calculadas a partir do aproveitamento produtivo medido, não da jornada cheia",
      "Gargalo identificado (elevador, alinhador, especialista, peça) e agenda feita pelo recurso escasso",
      "Diagnóstico agendado como investigação com teto autorizado, sem prometer prazo do conserto ainda desconhecido",
      "Folga planejada para urgência e retorno em garantia, calibrada pelo histórico da oficina",
      "Confirmação no dia anterior e lista de espera ativa para preencher vaga de falta",
      "Cliente sabe entrada, retorno do diagnóstico e previsão condicionada à aprovação/peça",
      "Atraso é avisado antes de o prazo vencer, com novo prazo realista",
      "Placar semanal: horas prometidas × produzidas e onde o tempo vazou",
    ],
  },
  {
    id: "comercial-4",
    title: "Negociação e objeções sem empurrar serviço: vender o certo, do jeito certo",
    minutes: 14,
    body: [
      "Negociar não é vencer o cliente: é chegar a um acordo que o cliente entende, pode pagar e não se arrepende depois. A base é separar o orçamento em três prateleiras honestas: segurança (o que coloca o carro e as pessoas em risco se não fizer — freio, direção, pneu estrutural), funcionamento (o que faz o carro falhar ou parar — partida, arrefecimento, vazamento que piora) e preventivo/conforto (o que pode programar — revisão por tempo/km, itens de desgaste ainda dentro do limite). Com essa separação, a conversa muda: o cliente que não pode fazer tudo hoje escolhe com informação, e a oficina nunca precisa 'empurrar' o pacote inteiro nem fingir que item de segurança é opcional. Mostrar a peça gasta, a foto, a medição e o limite do fabricante vale mais que qualquer discurso: prova vende sem pressão.",
      "Objeção de preço ('está caro', 'na outra oficina é metade') quase nunca é só sobre o número: é sobre valor percebido e confiança. A resposta ruim é baixar o preço na hora, sem mexer no escopo — isso ensina o cliente que o primeiro preço era inflado e corrói a margem. A resposta boa é destrinchar: o que está incluído (peça de qual marca, garantia legal e contratual, mão de obra, teste final), o que a comparação talvez não inclua e quais opções existem mexendo no escopo de verdade — fazer agora só a prateleira de segurança, programar o preventivo, parcelar nas condições da casa. Desconto, quando houver, tem alçada: quem atende sabe até onde pode ir sem chamar o dono, e sabe o custo do parcelamento antes de oferecer 'sem juros' que a oficina paga. Exemplo de conta: num serviço de R$ 2.000 com margem de R$ 300, um desconto de 10% (R$ 200) consome dois terços da margem — desconto não é gentileza, é decisão financeira.",
      "Há pedidos que a oficina deve recusar com educação e registro: desligar luz de airbag sem consertar, 'só apagar o código' de falha de freio ABS para vender o carro, montar peça incompatível trazida pelo cliente, assinar laudo do que não foi verificado. Executar gambiarra a pedido do cliente não transfere a responsabilidade: quem executou responde pelo serviço, e o risco volta em forma de acidente, garantia e reputação. A recusa certa explica o risco, oferece a alternativa segura (diagnóstico, reparo correto, ou não mexer e registrar a recomendação e a recusa do cliente) e não humilha ninguém. Do mesmo modo, nunca invente defeito, nunca troque peça boa e nunca use medo como técnica de venda: além de antiético, é o caminho mais curto para o cliente nunca mais voltar — e oficina vive de recompra.",
      "Cliente difícil também se atende com método: escute sem interromper, repita o problema com as palavras dele para confirmar entendimento, separe a pessoa do problema e traga fatos (fotos, medições, documentos). Se a conversa esquentar, baixe o tom, ofereça pausa e envolva o responsável antes de virar discussão na frente de outros clientes. E feche toda negociação com o acordo registrado: escopo aprovado, preço, prazo, forma de pagamento e o que ficou programado para depois. Negociação boa termina com os dois lados sabendo exatamente o que foi combinado — é isso que evita a frase mais cara da oficina: 'mas eu entendi que estava incluído'.",
    ],
    checklist: [
      "Orçamento separado em segurança, funcionamento e preventivo/conforto, com prova (foto, medição, limite)",
      "Objeção de preço respondida destrinchando escopo e opções, não baixando preço sem mexer no escopo",
      "Desconto dentro de alçada conhecida, com custo do parcelamento calculado antes de oferecer",
      "Pedido inseguro ou desonesto recusado com explicação, alternativa segura e registro",
      "Nenhum defeito inventado, nenhuma peça boa trocada, nenhum medo como técnica de venda",
      "Cliente difícil atendido com escuta, fatos e responsável envolvido antes de virar cena",
      "Acordo final registrado: escopo, preço, prazo, pagamento e o que ficou para depois",
    ],
  },
  {
    id: "comercial-5",
    title: "Follow-up de orçamento e venda de revisão preventiva: a agenda que se enche sozinha",
    minutes: 13,
    body: [
      "Orçamento sem resposta não é orçamento perdido: é orçamento sem follow-up. Boa parte dos clientes não responde porque estava ocupado, comparando, esperando o salário ou com uma dúvida que não perguntou — não porque disse não. Follow-up é o contato combinado para retomar a conversa sem pressionar: ao entregar o orçamento, já combine o retorno ('posso te chamar amanhã à tarde para saber o que decidiu?') e cumpra. Uma cadência simples e respeitosa pode ser: contato no dia seguinte para tirar dúvida, novo contato em poucos dias com uma informação útil (validade do orçamento, disponibilidade de peça/agenda) e um último contato educado encerrando sem ressentimento, deixando a porta aberta. Cada contato precisa agregar algo — repetir 'e aí, vai fazer?' três vezes é pressão; ajudar a decidir é serviço. Registre cada tentativa e a resposta: quem pediu para não ser chamado, não é chamado de novo.",
      "Mensagem também tem regra. WhatsApp e ligação para cliente que já tem relação com a oficina, sobre orçamento que ele mesmo pediu, é contato esperado; disparo em massa para base comprada ou para quem nunca autorizou é spam, fere a LGPD e queima a marca. Mantenha a base de clientes limpa (nome, carro, placa, histórico, consentimento e opção de sair), identifique-se na mensagem, seja breve e nunca exponha dado sensível. O roteiro do kit de implantação traz textos prontos de follow-up para adaptar — modelo a validar com a realidade da oficina, não texto mágico. Meça o funil: quantos orçamentos foram entregues, quantos aprovados, em quanto tempo. Se de 40 orçamentos 10 aprovam, a conversão é 25%; melhorar o follow-up e a clareza do orçamento costuma valer mais que baixar preço para todo mundo.",
      "Revisão preventiva é o serviço que enche a agenda futura com trabalho programado, em vez de viver de emergência. A venda honesta dela nasce do histórico e do manual do fabricante: intervalos por quilometragem e por tempo — o que vencer primeiro — variam por modelo, motorização e uso (severo, urbano, estrada), então não existe um 'a cada 10 mil km para todo carro' que este curso possa decretar. O método é: na entrega de qualquer serviço, informe o que foi feito, o que foi inspecionado e está bom, o que está perto do limite e quando o carro deve voltar (km ou data), e registre isso na OS e no lembrete ao cliente. Inspeção que só procura defeito para vender destrói confiança; inspeção que também diz 'isso aqui está bom, não precisa mexer' constrói a autoridade que vende a próxima revisão.",
      "Pós-venda fecha o ciclo: contato curto poucos dias depois da entrega para saber se o carro ficou bom (e capturar qualquer retorno em garantia cedo, quando é barato resolver), lembrete de revisão na data/km combinados e reativação educada de quem sumiu há muito tempo, sempre com opção de sair. Cada um desses contatos é também coleta de informação: cliente que voltou, cliente que indicou, cliente que reclamou e foi bem atendido. Oficina que faz follow-up e pós-venda com método para de depender de carro quebrado na porta: a agenda passa a ter base programada, a capacidade fica previsível e a negociação fica mais fácil, porque quem confia não pede desconto — pede horário.",
    ],
    checklist: [
      "Retorno combinado já na entrega do orçamento, com dia e canal que o cliente aceitou",
      "Cadência curta e respeitosa, cada contato agregando informação útil, sem pressão repetida",
      "Tentativas e respostas registradas; quem pediu para parar de receber, para de receber",
      "Contato só com quem tem relação/pediu orçamento, identificado, breve e com opção de sair (LGPD)",
      "Funil medido: orçamentos entregues × aprovados × tempo de decisão",
      "Próxima revisão informada por km e data conforme manual do fabricante e histórico, registrada na OS",
      "Inspeção comunica também o que está bom e não precisa de serviço",
      "Pós-venda poucos dias após a entrega e lembrete de revisão na data combinada",
    ],
  },
];

export const comercialDeep: Record<string, ComercialDeep> = {
  "comercial-1": {
    symptoms: [
      ["Cliente volta no dia 60 e ouve 'garantia era 30 dias'", "Termo abaixo do piso legal de 90 dias; conflito evitável e risco no Procon"],
      ["Retorno em garantia vira discussão sem documento", "OS sem peças, KM ou data de entrega; palavra contra palavra"],
      ["Oficina promete 12 meses de tudo e quebra no retorno", "Garantia contratual sem provisão nem medição de taxa de retorno"],
      ["Peça do cliente falha e ele cobra peça nova da oficina", "Falta de registro expresso de que a garantia era só da mão de obra"],
    ],
    causes: [
      "Termo de garantia copiado de modelo genérico, sem conferir o CDC",
      "Confundir garantia legal (obrigação) com garantia contratual (promessa opcional)",
      "Não registrar diagnóstico, peças aplicadas e KM na OS",
      "Prometer prazo maior por marketing, sem provisionar o custo do retorno",
      "Tratar todo retorno como 'favor', sem separar vício do serviço de desgaste/mau uso/outro sistema",
    ],
    dontSwap:
      "Não troque o piso legal por um papel menor: termo de 30 dias não reduz os 90 dias do CDC para serviço/peça durável. E não prometa garantia contratual maior do que a operação e a provisão sustentam — promessa escrita obriga.",
    tests: [
      ["Teste do termo", "Leia o termo como cliente: prazo legal, prazo contratual, cobertura, exclusões e como acionar estão claros?", "Se qualquer item falta ou o prazo legal aparece reduzido, o termo não entra em uso"],
      ["Teste da OS", "Pegue a última OS fechada: diagnóstico, peças com marca/código, KM entrada/saída e data de entrega estão registrados?", "Sem esses quatro itens, um retorno em garantia vira discussão sem prova"],
      ["Teste da provisão", "Calcule retornos em garantia dos últimos 6 meses ÷ serviços entregues e o custo médio por retorno", "Se não há fração do preço separada para retorno, garantia longa é prejuízo anunciado"],
    ],
    mistakes: [
      "Escrever garantia de 30 dias achando que o papel vale mais que a lei",
      "Dizer 'garantia total' sem definir cobertura e exclusões",
      "Negar retorno sem inspecionar e sem registrar o motivo técnico",
      "Aceitar peça do cliente sem registrar que a garantia é só da mão de obra",
      "Prometer prazo contratual longo sem medir taxa de retorno nem provisionar",
    ],
    safety: [
      "Retorno com sintoma de segurança (freio, direção, vazamento de combustível) é prioridade imediata, não fila comum",
      "Nunca libere carro com defeito de segurança conhecido sem registrar recomendação e recusa do cliente",
      "Este conteúdo não é parecer jurídico: valide o termo com advogado antes de usar",
    ],
    tools: [
      "Modelo de termo de garantia (kit de implantação, a validar com advogado)",
      "Ordem de serviço completa com KM, peças e datas",
      "Planilha simples de retornos em garantia e provisão",
      "Arquivo digital por placa/OS com nota, termo e aceite do cliente",
    ],
    caseStudy:
      "Caso ilustrativo (fictício, para treino): uma oficina entregava termo de '30 dias de garantia' copiado da internet. Um cliente voltou no dia 58 com vazamento na vedação trocada e ouviu que a garantia tinha acabado; reclamou no Procon e a oficina refez o serviço, pagou a peça e ainda perdeu o cliente e as indicações dele. Com termo correto (90 dias legais informados, OS com peça e KM registrados), o mesmo retorno seria resolvido na hora, como reexecução prevista — custo parecido, reputação oposta.",
    practice:
      "Pegue o termo de garantia atual da oficina (ou monte um a partir do modelo do kit) e audite: prazo legal de 90 dias informado sem redução, garantia contratual se houver, cobertura, exclusões honestas e forma de acionamento. Depois, confira 5 OS fechadas recentes e marque quais têm diagnóstico, peças com marca/código, KM e data de entrega. Entregue a lista de correções — sem publicar o termo novo antes da validação com advogado.",
    practiceMinutes: 40,
    summary:
      "Garantia legal de 90 dias para serviço/peça durável é piso do CDC, não escolha da oficina; vício oculto conta da evidência. Garantia contratual maior é promessa escrita que obriga e precisa de provisão. Termo claro + OS completa transformam retorno em reexecução rápida, não em briga.",
    glossary: [
      ["Garantia legal", "Prazo mínimo que a lei garante ao consumidor para reclamar de vício; no CDC, 90 dias para produto/serviço durável"],
      ["Garantia contratual", "Prazo adicional que o fornecedor promete por escrito; complementar à legal e obrigatória depois de prometida"],
      ["Vício", "Defeito que torna o serviço/peça impróprio ou diminui seu valor, sem necessariamente causar dano maior"],
      ["Vício oculto", "Defeito que só aparece com o uso; o prazo de reclamação conta de quando ele fica evidenciado"],
      ["Reexecução", "Refazer o serviço sem custo adicional, uma das alternativas legais do consumidor diante de vício do serviço"],
    ],
  },
  "comercial-2": {
    symptoms: [
      ["Cliente diz 'esse item eu não aprovei'", "Serviço executado sem orçamento aprovado ou sem nova aprovação registrada"],
      ["Nota de um valor, OS de outro, pagamento de um terceiro", "Documentos que não conversam: margem desconhecida e risco fiscal"],
      ["'Sem nota sai mais barato' na recepção", "Sonegação proposta como desconto; expõe empresa e cliente e apaga a prova de garantia"],
      ["Cliente desconfia que trocaram peça boa", "Peças substituídas não foram mostradas nem registradas"],
    ],
    causes: [
      "Orçamento verbal, sem discriminação de mão de obra, peças e prazos",
      "Desenho fiscal nunca validado com contador para o regime e o município da oficina",
      "Fechamento da OS sem conferir orçamento × nota × pagamento",
      "Arquivo de documentos solto, sem organização por placa/OS e sem prazo de guarda",
    ],
    dontSwap:
      "Não troque documento por 'confiança': orçamento aprovado, OS, nota fiscal e termo são a prova dos dois lados. E não invente regra fiscal única — NFS-e de serviço e NF-e de peça dependem de regime, município e estado; quem fecha o desenho é o contador.",
    tests: [
      ["Teste do pacote", "Pegue um serviço entregue e monte o pacote: orçamento aprovado, OS, registro de execução, nota e termo", "Faltou uma peça, o pacote está incompleto e a próxima discussão nasce daí"],
      ["Teste dos três valores", "Compare valor do orçamento aprovado, da nota emitida e do pagamento recebido", "Os três precisam bater; diferença sem registro é erro de caixa ou risco fiscal"],
      ["Teste do contador", "Pergunte ao contador, por escrito: quais notas emitir para mão de obra e peças no seu regime/município e por quanto tempo guardar", "Sem essa resposta registrada, a oficina está emitindo no chute"],
    ],
    mistakes: [
      "Executar serviço extra descoberto no meio sem nova aprovação registrada",
      "Emitir nota só de parte do valor ou oferecer desconto sem nota",
      "Não informar validade do orçamento (regra do CDC: 10 dias, salvo estipulação diversa)",
      "Descartar peça substituída sem mostrar/oferecer ao cliente",
      "Guardar documento só no papel, sem cópia digital organizada",
    ],
    safety: [
      "Dados do cliente (documento, placa, endereço) seguem a LGPD: colete o mínimo, proteja o arquivo, não exponha em rede social",
      "Recusa de serviço de segurança recomendada deve ficar registrada com aceite do cliente",
      "Este conteúdo não é orientação fiscal: valide emissão e prazos com o contador da oficina",
    ],
    tools: [
      "Modelo de orçamento prévio discriminado e OS completa",
      "Sistema ou planilha que amarra orçamento, OS, nota e pagamento",
      "Arquivo digital por placa/OS com prazo de guarda definido pelo contador",
      "Checklist de entrega: nota, termo, relação do serviço e peças substituídas",
    ],
    caseStudy:
      "Caso ilustrativo (fictício, para treino): no meio de uma troca de embreagem, a oficina achou o volante danificado, trocou sem ligar para o cliente e cobrou R$ 600 a mais na entrega. O cliente pagou discutindo, contestou no cartão e nunca voltou. O conserto técnico estava certo; faltou a nova aprovação registrada antes de executar — uma ligação de dois minutos com foto pelo WhatsApp teria transformado surpresa em confiança.",
    practice:
      "Audite 5 serviços entregues recentes (anonimize os dados): cada um tem orçamento aprovado, OS completa, nota emitida e termo entregue? Os valores batem entre orçamento, nota e pagamento? Liste as falhas encontradas e monte o checklist de fechamento que a recepção passará a usar antes de liberar qualquer carro.",
    practiceMinutes: 40,
    summary:
      "Orçamento prévio aprovado (CDC art. 40, validade de 10 dias salvo estipulação diversa), OS, nota fiscal e termo formam o pacote que prova o serviço. Mão de obra é serviço (ISS municipal) e peça é mercadoria (ICMS estadual); o desenho de emissão depende de regime e município e quem valida é o contador — sem inventar regra única e sem desconto sem nota.",
    glossary: [
      ["Orçamento prévio", "Documento discriminando mão de obra, materiais, pagamento e prazos, entregue antes do serviço (CDC art. 40)"],
      ["NFS-e", "Nota fiscal de serviço eletrônica, em regra municipal, para a mão de obra"],
      ["NF-e", "Nota fiscal eletrônica de mercadoria, em regra estadual, para peças vendidas"],
      ["OS (ordem de serviço)", "Registro do relato, diagnóstico, execução, peças, KM e valores do serviço"],
      ["LGPD", "Lei Geral de Proteção de Dados: regras para coletar, guardar e usar dados pessoais do cliente"],
    ],
  },
  "comercial-3": {
    symptoms: [
      ["Todo dia termina com carro prometido sem terminar", "Agenda feita pela jornada cheia, sem descontar tempo não produtivo"],
      ["Elevador livre e fila de alinhamento parada", "Gargalo ignorado: agenda por carro, não pelo recurso escasso"],
      ["Urgência e retorno em garantia roubam horário de quem agendou", "Sem folga planejada na capacidade"],
      ["Elevador parado de manhã com fila na porta", "Falta sem aviso (no-show) sem confirmação nem lista de espera"],
    ],
    causes: [
      "Capacidade nunca medida: ninguém sabe as horas vendáveis reais do dia",
      "Prometer prazo de conserto antes do diagnóstico",
      "Agendar 100% da capacidade, sem reserva para imprevisto",
      "Não confirmar agendamento nem manter lista de espera ativa",
    ],
    dontSwap:
      "Não troque capacidade real por otimismo: dois mecânicos de 8 horas a 75% de aproveitamento são 12 horas vendáveis, não 16. Prometer 15 horas nesse dia é fabricar atraso — agenda se faz pela hora vendável e pelo gargalo, não pelo desejo da recepção.",
    tests: [
      ["Teste das horas vendáveis", "Some as horas dos mecânicos produtivos e multiplique pelo aproveitamento medido (ex.: 2 × 8 h × 75% = 12 h)", "Esse é o teto de horas que podem ser prometidas no dia"],
      ["Teste do gargalo", "Liste elevadores, alinhador, scanner e especialistas; compare horas disponíveis × horas agendadas de cada um", "O recurso que estoura primeiro é quem manda na agenda"],
      ["Teste do placar", "No fim do dia, compare horas prometidas, horas produzidas e carros entregues no prazo", "Repetido por uma semana, o placar mostra onde o tempo vaza"],
    ],
    mistakes: [
      "Agendar pela jornada cheia dos mecânicos, sem medir aproveitamento",
      "Prometer entrega do conserto antes de diagnosticar",
      "Lotar 100% da agenda e tratar urgência como surpresa diária",
      "Não avisar atraso antes de o prazo vencer",
      "Aceitar carro sem dizer entrada, retorno do diagnóstico e previsão condicionada",
    ],
    safety: [
      "Pressa de agenda nunca autoriza pular teste final, torque ou item de segurança",
      "Retorno em garantia com sintoma de segurança entra na folga planejada com prioridade, não no fim da fila",
      "Mecânico sobrecarregado por agenda impossível é risco de acidente e de erro; capacidade também é segurança do trabalho",
    ],
    tools: [
      "Planilha ou sistema de agenda por horas vendáveis e por gargalo",
      "Checklist de agenda/capacidade (kit de implantação, modelo a validar)",
      "Lista de espera ativa e confirmação no dia anterior",
      "Placar semanal de horas prometidas × produzidas",
    ],
    caseStudy:
      "Caso ilustrativo (fictício, para treino): uma oficina com dois mecânicos agendava 'o que coubesse' e entregava atrasado quase todo dia. Ao medir, descobriu 12 horas vendáveis reais e uma média de 15 horas prometidas. Cortou a promessa para 10–11 horas com folga para urgência, passou a confirmar na véspera e a avisar atraso antes do prazo. Em um mês, o atraso virou exceção — sem contratar ninguém, só parando de prometer o que não cabia.",
    practice:
      "Calcule a capacidade da sua oficina: horas dos mecânicos produtivos, aproveitamento medido ou estimado com honestidade, horas vendáveis por dia e o gargalo principal. Monte a agenda de amanhã só com o que cabe, reservando folga para urgência/retorno, e registre no fim do dia o placar prometido × produzido.",
    practiceMinutes: 45,
    summary:
      "Capacidade é hora vendável medida, limitada pelo gargalo (elevador, alinhador, especialista, peça). Agenda boa reserva folga para urgência e retorno, confirma na véspera, mantém lista de espera e avisa atraso antes do prazo. Fila sem capacidade é promessa quebrada com método.",
    glossary: [
      ["Hora vendável", "Hora de trabalho que pode ser prometida e cobrada, já descontado o tempo não produtivo"],
      ["Aproveitamento produtivo", "Fração da jornada que vira serviço vendido; mede-se, não se chuta"],
      ["Gargalo", "Recurso mais escasso que limita o ritmo da oficina inteira"],
      ["No-show", "Cliente que agenda e não aparece nem avisa, deixando capacidade parada"],
      ["Lista de espera ativa", "Clientes que aceitam ser chamados se abrir vaga, para preencher falta e buraco"],
    ],
  },
  "comercial-4": {
    symptoms: [
      ["Cliente pede desconto e a recepção baixa na hora", "Preço sem alçada e sem mexer no escopo; margem corroída e confiança abalada"],
      ["'Na outra oficina é metade do preço'", "Comparação sem destrinchar o que cada orçamento inclui"],
      ["Cliente pede para só apagar a luz do airbag/ABS", "Pedido inseguro que a oficina não pode executar nem registrar como serviço"],
      ["'Eu entendi que estava incluído'", "Acordo fechado sem escopo, preço e prazo registrados"],
    ],
    causes: [
      "Orçamento em pacote único, sem separar segurança, funcionamento e preventivo",
      "Venda por discurso, sem prova: foto, medição e limite do fabricante",
      "Desconto e parcelamento oferecidos sem conhecer margem e custo do parcelamento",
      "Medo de perder o cliente levando a aceitar gambiarra ou inventar defeito",
    ],
    dontSwap:
      "Não troque escopo por desconto silencioso: baixar preço sem mexer no serviço ensina que o primeiro preço era inflado. Mexa no escopo com honestidade (agora a segurança, depois o preventivo), dentro da alçada — e nunca troque a segurança do carro por um 'sim' do cliente a uma gambiarra.",
    tests: [
      ["Teste das três prateleiras", "Reescreva um orçamento separando segurança, funcionamento e preventivo/conforto, com prova de cada item", "Se o cliente não consegue escolher por prioridade, o orçamento está em pacote opaco"],
      ["Teste da conta do desconto", "Num serviço de R$ 2.000 com margem de R$ 300, calcule o efeito de 10% de desconto (R$ 200 = dois terços da margem)", "Quem negocia precisa saber esse número antes de oferecer"],
      ["Teste da recusa segura", "Simule o pedido 'só apaga a luz do ABS': explique o risco, ofereça diagnóstico/reparo e registre a recusa se ele insistir", "Recusar com educação e registro protege cliente, oficina e reputação"],
    ],
    mistakes: [
      "Baixar preço sem mexer no escopo, fora de qualquer alçada",
      "Oferecer parcelamento 'sem juros' sem saber quanto a oficina paga por ele",
      "Usar medo ou defeito inventado como técnica de venda",
      "Executar gambiarra a pedido do cliente achando que a responsabilidade é dele",
      "Fechar negociação sem registrar escopo, preço, prazo e pagamento",
    ],
    safety: [
      "Item de segurança (freio, direção, pneu, airbag) não vira opcional na negociação: recomenda-se, registra-se a recusa, não se maquia",
      "Nunca desligue luz de advertência, desative sistema de segurança ou monte peça incompatível a pedido do cliente",
      "Discussão com cliente difícil não acontece na frente de outros clientes nem com o carro refém: fato, documento e responsável",
    ],
    tools: [
      "Orçamento em três prateleiras com foto/medição de cada item",
      "Tabela de alçada de desconto e custo de parcelamento conhecida pela recepção",
      "Registro de recomendação e recusa com aceite do cliente",
      "Resumo do acordo fechado: escopo, preço, prazo, pagamento e programado para depois",
    ],
    caseStudy:
      "Caso ilustrativo (fictício, para treino): diante de um orçamento de freio + suspensão + revisão, o cliente disse que só tinha metade do valor. Em vez de dar desconto no pacote, a recepção separou: pastilha e disco no limite (segurança, fazer agora), amortecedor cansado mas sem risco imediato (programar em 60 dias) e revisão (agendar). O cliente fez a segurança no dia, voltou para o resto e indicou o vizinho — a oficina vendeu o mesmo total, sem empurrar e sem corroer margem.",
    practice:
      "Pegue um orçamento real recente (anonimizado) e reescreva nas três prateleiras, com a prova de cada item. Depois, treine em voz alta, com um colega fazendo o cliente, três objeções: 'está caro', 'na outra é metade' e 'só apaga a luz'. Registre onde travou e ajuste as respostas dentro da alçada de desconto da casa.",
    practiceMinutes: 40,
    summary:
      "Negociar sem empurrar é separar segurança, funcionamento e preventivo com prova, responder objeção destrinchando escopo e opções, descontar só dentro da alçada sabendo o custo, recusar gambiarra com registro e fechar com acordo escrito. Confiança vende mais que pressão — e sustenta a recompra.",
    glossary: [
      ["Objeção", "Resistência do cliente à proposta (preço, prazo, confiança) que precisa ser entendida, não vencida"],
      ["Alçada de desconto", "Limite até onde quem atende pode descontar sem chamar o responsável"],
      ["Escopo", "Conjunto exato do que está incluído no serviço aprovado — e do que não está"],
      ["Margem", "O que sobra do preço depois dos custos diretos; desconto sai dela, não do ar"],
      ["Venda consultiva", "Vender a partir do diagnóstico e da prioridade do cliente, com prova e opções honestas"],
    ],
  },
  "comercial-5": {
    symptoms: [
      ["Orçamentos entregues e nunca mais respondidos", "Sem retorno combinado nem cadência de follow-up"],
      ["Cliente só volta quando o carro quebra", "Sem lembrete de revisão nem pós-venda; agenda refém de emergência"],
      ["Mensagem de promoção gera reclamação e bloqueio", "Disparo sem relação/consentimento, spam que fere a LGPD e a marca"],
      ["Ninguém sabe quantos orçamentos viram serviço", "Funil não medido; decisão de preço tomada no escuro"],
    ],
    causes: [
      "Follow-up tratado como insistência, não como ajuda para decidir",
      "Base de clientes sem histórico, consentimento ou opção de sair",
      "Revisão vendida com intervalo genérico, sem manual do fabricante nem histórico do carro",
      "Inspeção que só aponta defeito e nunca diz o que está bom",
    ],
    dontSwap:
      "Não troque follow-up por pressão nem revisão por pacote empurrado: contato repetido sem informação útil vira spam, e intervalo de revisão inventado ('10 mil km para todo carro') ignora manual, motorização e uso. Retorno combinado, cadência curta e lembrete por km/data do fabricante é o método.",
    tests: [
      ["Teste do funil", "Conte orçamentos entregues e aprovados no último mês (ex.: 10 de 40 = 25% de conversão)", "Sem esse número, não dá para saber se o problema é preço, clareza ou follow-up"],
      ["Teste da cadência", "Revise os orçamentos abertos: cada um tem retorno combinado, tentativas registradas e próximo passo?", "Orçamento aberto sem próximo passo está abandonado, não 'aguardando cliente'"],
      ["Teste do lembrete", "Pegue 5 carros entregues: a próxima revisão está registrada por km e data conforme manual e histórico?", "Sem registro na entrega, o lembrete futuro não existe"],
    ],
    mistakes: [
      "Repetir 'e aí, vai fazer?' sem agregar informação",
      "Disparar mensagem para base comprada ou sem consentimento",
      "Continuar chamando quem pediu para não receber contato",
      "Vender revisão com intervalo único para qualquer carro e uso",
      "Não fazer pós-venda e descobrir retorno em garantia pela reclamação pública",
    ],
    safety: [
      "Mensagem identifica a oficina, é breve, não expõe dado sensível e oferece opção de sair (LGPD)",
      "Lembrete de item de segurança recusado é informação de risco, não ameaça comercial",
      "Nunca use dado do cliente (placa, endereço, histórico) fora da relação de serviço sem base legal",
    ],
    tools: [
      "Roteiro de follow-up de orçamento (kit de implantação, modelo a validar)",
      "Base de clientes com carro, histórico, consentimento e opção de sair",
      "Planilha/sistema de funil: orçamentos, aprovações e tempo de decisão",
      "Lembrete de revisão por km/data registrado na OS e na entrega",
    ],
    caseStudy:
      "Caso ilustrativo (fictício, para treino): uma oficina entregava cerca de 40 orçamentos por mês e aprovava 10, sem nenhum retorno programado. Passou a combinar o retorno na entrega, ligar no dia seguinte tirando dúvida e mandar uma mensagem útil em poucos dias (validade e vaga na agenda). No mês seguinte aprovou 16 dos 42 orçamentos, sem baixar preço — o ganho veio de ajudar o cliente a decidir, não de desconto.",
    practice:
      "Liste os orçamentos abertos dos últimos 30 dias e monte a cadência de follow-up de cada um usando o roteiro do kit, registrando tentativas e respostas. Em paralelo, pegue 5 entregas recentes e confira se a próxima revisão ficou registrada por km e data. Calcule a conversão do mês e anote o que o follow-up revelou (dúvida, preço, prazo ou silêncio).",
    practiceMinutes: 40,
    summary:
      "Follow-up combinado e respeitoso, com cada contato agregando informação, converte orçamento sem baixar preço — e respeita LGPD e o 'não' do cliente. Revisão preventiva se vende pelo manual do fabricante (km ou tempo, o que vencer primeiro) e pelo histórico, com inspeção que também diz o que está bom. Pós-venda fecha o ciclo e programa a agenda.",
    glossary: [
      ["Follow-up", "Retorno combinado para retomar uma conversa aberta, como um orçamento sem resposta"],
      ["Cadência", "Sequência planejada e curta de contatos, cada um com um motivo útil"],
      ["Conversão", "Fração de orçamentos entregues que viram serviço aprovado"],
      ["Revisão preventiva", "Manutenção programada por km/tempo conforme o fabricante, antes de virar defeito"],
      ["Pós-venda", "Contato após a entrega para confirmar resultado, capturar retorno cedo e programar a próxima revisão"],
    ],
  },
};

// Prova da seção comercial: 15 questões (3 por lição), com distratores
// plausíveis e questões de caso/cálculo, conforme a auditoria (banco
// mínimo por seção, aplicação em vez de decoreba).
export const comercialExam: ComercialExamQuestion[] = [
  {
    id: "comercial-q01",
    q: "Caso: o termo da oficina diz 'garantia de 30 dias'. Um cliente volta no dia 58 com vazamento na vedação que a oficina trocou. Qual é a conduta correta?",
    options: [
      "Negar, porque o termo assinado pelo cliente vale mais que a lei",
      "Reconhecer que o piso legal do CDC para serviço/peça durável é de 90 dias e tratar o retorno como garantia, inspecionando e corrigindo o vício",
      "Cobrar metade do serviço, como meio-termo entre o termo e a lei",
      "Refazer só se o cliente comprar outra peça na oficina",
    ],
    answer: 1,
    explain:
      "O prazo legal de reclamação por vício em produto/serviço durável é de 90 dias (CDC art. 26) e não pode ser reduzido por termo da oficina. O papel menor que a lei não protege; o retorno deve ser tratado como garantia.",
  },
  {
    id: "comercial-q02",
    q: "Um defeito oculto de um serviço só fica evidenciado 5 meses depois da entrega, sem sinal anterior. Como conta o prazo legal de reclamação?",
    options: [
      "Conta da data da entrega, então o prazo já acabou",
      "Não existe prazo para vício oculto, a oficina responde para sempre por qualquer coisa",
      "Conta de quando o defeito fica evidenciado, por ser vício oculto",
      "Conta da data da nota fiscal, mas só vale se o cliente guardar a caixa da peça",
    ],
    answer: 2,
    explain:
      "Para vício oculto, o prazo do CDC art. 26 começa quando o defeito fica evidenciado. Isso não é garantia eterna: cobre o vício do serviço/peça, não desgaste, mau uso ou outro sistema.",
  },
  {
    id: "comercial-q03",
    q: "A oficina quer anunciar '12 meses de garantia' num serviço. O que precisa existir antes do anúncio?",
    options: [
      "Termo escrito com cobertura, exclusões e como acionar, mais provisão e medição da taxa de retorno para sustentar a promessa",
      "Só um banner bonito, porque garantia contratual é marketing",
      "Autorização do fabricante do carro para qualquer garantia acima de 90 dias",
      "Nada, porque garantia maior que a legal não obriga a oficina",
    ],
    answer: 0,
    explain:
      "Garantia contratual é complementar à legal e deve ser dada por termo escrito (CDC art. 50); depois de prometida, obriga. Sem provisão e sem medir retorno, o prazo longo vira prejuízo.",
  },
  {
    id: "comercial-q04",
    q: "Sobre nota fiscal de mão de obra e de peça numa oficina, qual afirmação é honesta?",
    options: [
      "Existe uma nota única nacional que resolve serviço e peça em qualquer cidade",
      "Oficina no Simples Nacional está dispensada de emitir nota para pessoa física",
      "Nota só é necessária acima de um valor mínimo definido pelo CDC",
      "Mão de obra é serviço (ISS municipal) e peça é mercadoria (ICMS estadual); o desenho de emissão depende de regime e município/estado e deve ser validado com o contador",
    ],
    answer: 3,
    explain:
      "Não há regra única nacional: NFS-e de serviço e NF-e de peça variam conforme regime tributário e município/estado. Quem fecha o desenho é o contador; o princípio fixo é documentar tudo o que foi cobrado.",
  },
  {
    id: "comercial-q05",
    q: "Caso: no meio da troca de embreagem, o mecânico encontra o volante danificado e troca sem falar com o cliente, cobrando R$ 600 a mais na entrega. Qual foi o erro de método?",
    options: [
      "Nenhum, quem achou o defeito tem o dever de consertar na hora",
      "Não ter cobrado também a mão de obra da ligação para o cliente",
      "Executar serviço extra sem nova aprovação registrada do orçamento antes de executar",
      "Ter mostrado a peça velha ao cliente na entrega",
    ],
    answer: 2,
    explain:
      "O CDC art. 40 exige orçamento prévio aprovado; item novo descoberto no meio só executa com nova aprovação registrada. O conserto podia estar tecnicamente certo e mesmo assim gerar contestação.",
  },
  {
    id: "comercial-q06",
    q: "O orçamento prévio foi entregue hoje e nada foi estipulado sobre validade. Pela regra do CDC, qual é a validade do valor orçado?",
    options: [
      "10 dias contados do recebimento pelo consumidor, salvo estipulação em contrário",
      "24 horas, porque preço de peça muda todo dia",
      "30 dias, igual ao prazo de garantia de qualquer serviço",
      "Sem validade: o valor vale até o cliente decidir, sem limite",
    ],
    answer: 0,
    explain:
      "CDC art. 40: salvo estipulação em contrário, o valor orçado tem validade de dez dias contados do recebimento pelo consumidor. Se a oficina quer outro prazo, registra no orçamento.",
  },
  {
    id: "comercial-q07",
    q: "Cálculo: dois mecânicos produtivos, jornada de 8 horas, aproveitamento produtivo medido de 75%. Quantas horas vendáveis cabem no dia?",
    options: [
      "16 horas, a soma das jornadas",
      "8 horas, porque só um elevador conta",
      "20 horas, contando a hora extra que sempre aparece",
      "12 horas (2 × 8 h × 75%)",
    ],
    answer: 3,
    explain:
      "Hora vendável desconta o tempo não produtivo: 2 × 8 × 0,75 = 12 horas. Agendar 15 horas nesse dia fabrica atraso, mesmo com todo mundo trabalhando bem.",
  },
  {
    id: "comercial-q08",
    q: "A oficina tem três mecânicos, dois elevadores e um alinhador. Amanhã há 6 horas de alinhamento pedidas e o alinhador rende 5 horas úteis. Qual é a decisão de agenda correta?",
    options: [
      "Aceitar tudo, porque mecânico sobrando compensa alinhador faltando",
      "Agendar pelo gargalo: no máximo as 5 horas do alinhador, com o restante em fila/prazo honesto e lista de espera",
      "Comprar outro alinhador na hora para não perder venda",
      "Fazer alinhamento sem equipamento nos carros mais simples",
    ],
    answer: 1,
    explain:
      "Capacidade é limitada pelo recurso escasso. Agendar além das horas do alinhador cria fila invisível e promessa quebrada; o excedente entra em prazo honesto ou lista de espera.",
  },
  {
    id: "comercial-q09",
    q: "Por que uma agenda saudável não lota 100% das horas vendáveis todos os dias?",
    options: [
      "Porque mecânico precisa de folga para rede social",
      "Porque agenda cheia assusta cliente novo",
      "Porque urgência, retorno em garantia e defeito escondido acontecem toda semana; sem folga planejada, o imprevisto rouba o horário de quem agendou certo",
      "Não há motivo: 100% lotado é sempre o ideal",
    ],
    answer: 2,
    explain:
      "Folga planejada (calibrada pelo histórico, por exemplo 10–20%) absorve urgência e retorno sem quebrar promessa. Se nada aparecer, a folga é liberada para a lista de espera.",
  },
  {
    id: "comercial-q10",
    q: "Caso: orçamento com freio no limite, amortecedor cansado e revisão. O cliente diz que só tem metade do valor. Qual resposta vende sem empurrar e sem corroer margem?",
    options: [
      "Separar em segurança, funcionamento e preventivo: fazer o freio agora, programar o resto com prazo e registrar o acordo",
      "Dar 50% de desconto no pacote inteiro para não perder o cliente",
      "Dizer que, se não fizer tudo, o carro não sai da oficina",
      "Tirar o freio do orçamento e fazer só a revisão, que é mais barata",
    ],
    answer: 0,
    explain:
      "Mexer no escopo por prioridade mantém segurança, margem e confiança. Desconto sem mexer no escopo ensina que o primeiro preço era inflado; reter o carro ou adiar item de segurança é inaceitável.",
  },
  {
    id: "comercial-q11",
    q: "Cálculo: serviço de R$ 2.000 com margem de R$ 300. O cliente pede 10% de desconto. O que acontece com a margem?",
    options: [
      "Cai 10%, de R$ 300 para R$ 270",
      "Nada, desconto sai do preço da peça do fornecedor",
      "A margem sobe, porque cliente satisfeito indica outros",
      "O desconto de R$ 200 consome dois terços da margem, que cai para R$ 100",
    ],
    answer: 3,
    explain:
      "10% de R$ 2.000 são R$ 200, e a margem era R$ 300: sobram R$ 100. Desconto é decisão financeira e precisa de alçada conhecida por quem negocia.",
  },
  {
    id: "comercial-q12",
    q: "O cliente pede: 'só apaga a luz do ABS para eu vender o carro, eu assumo a responsabilidade'. Qual é a conduta correta?",
    options: [
      "Apagar e registrar que foi a pedido do cliente, o que transfere a responsabilidade",
      "Apagar cobrando mais caro, pelo risco",
      "Recusar a gambiarra com educação, explicar o risco, oferecer diagnóstico/reparo correto e registrar recomendação e recusa se ele insistir",
      "Desligar a luz e também o módulo, para não acender de novo",
    ],
    answer: 2,
    explain:
      "Pedido do cliente não transfere a responsabilidade de quem executa, e mascarar falha de sistema de segurança coloca pessoas em risco. Recusa explicada, alternativa segura e registro é o método.",
  },
  {
    id: "comercial-q13",
    q: "Cálculo de funil: no mês, a oficina entregou 40 orçamentos e 10 viraram serviço. Qual é a conversão e a primeira alavanca a testar?",
    options: [
      "40% de conversão; baixar preço de tudo",
      "25% de conversão; melhorar follow-up combinado e clareza do orçamento antes de baixar preço",
      "10% de conversão; parar de entregar orçamento por escrito",
      "Não dá para calcular conversão sem saber o lucro",
    ],
    answer: 1,
    explain:
      "10 ÷ 40 = 25%. Boa parte do orçamento sem resposta é dúvida ou esquecimento, não 'não': follow-up respeitoso e orçamento claro costumam valer mais que desconto geral.",
  },
  {
    id: "comercial-q14",
    q: "Sobre vender revisão preventiva, qual afirmação é honesta?",
    options: [
      "Intervalo é por km e por tempo, o que vencer primeiro, conforme manual do fabricante, motorização, uso e histórico do carro",
      "Todo carro deve revisar a cada 10 mil km, sem exceção",
      "Revisão só se vende quando o carro quebra, para não parecer empurrada",
      "Quem define o intervalo é a meta de vendas do mês",
    ],
    answer: 0,
    explain:
      "Não existe intervalo único para toda a frota. O método é manual do fabricante + histórico, registrado por km e data na entrega, com inspeção que também diz o que está bom.",
  },
  {
    id: "comercial-q15",
    q: "Caso: a oficina comprou uma lista de telefones e quer disparar promoção de revisão para todos. Qual é o problema?",
    options: [
      "Nenhum, se a promoção for boa",
      "O problema é só o horário do disparo",
      "Lista comprada só pode ser usada uma vez por mês",
      "Disparo sem relação nem consentimento é spam, fere a LGPD e queima a marca; contato certo é com quem tem relação/pediu orçamento, identificado e com opção de sair",
    ],
    answer: 3,
    explain:
      "Base comprada não tem base legal nem relação com a oficina. Follow-up e lembrete legítimos nascem do orçamento pedido e do histórico do cliente, com identificação e opção de sair.",
  },
];

// Kit de implantação — textos prontos para adaptar.
// MODELOS A VALIDAR: o termo de garantia deve ser validado com advogado e
// os procedimentos fiscais/documentais com o contador da oficina, conforme
// regime tributário e município/estado. Não usar como parecer jurídico ou
// contábil.
export const kitImplantacaoComercial = {
  aviso:
    "Modelos a validar: adapte à realidade da oficina e valide o termo de " +
    "garantia com advogado e os procedimentos de nota fiscal/documentos " +
    "com contador antes de usar. Este kit é método de implantação, não " +
    "parecer jurídico nem contábil.",

  termoGarantiaModelo: [
    "TERMO DE GARANTIA — [NOME DA OFICINA] (modelo a validar com advogado)",
    "",
    "Cliente: [nome] · Veículo: [modelo/ano] · Placa: [placa] · OS nº: [número]",
    "KM de entrada: [km] · KM de saída: [km] · Data de entrega: [data]",
    "Serviços executados: [descrever] · Peças aplicadas: [peça, marca e código]",
    "",
    "1. Garantia legal. Nos termos do Código de Defesa do Consumidor, o prazo",
    "para reclamar de vício aparente ou de fácil constatação neste serviço e",
    "nas peças fornecidas pela oficina é de 90 (noventa) dias, contados da",
    "entrega. Em caso de vício oculto, o prazo conta de quando o defeito",
    "ficar evidenciado.",
    "",
    "2. Garantia contratual (se houver). Além da garantia legal, a oficina",
    "oferece [prazo, ex.: 12 meses] para [serviço/peça específica], nas",
    "condições deste termo. [Se não houver garantia contratual, apagar este",
    "item — nunca anunciar prazo que não será cumprido.]",
    "",
    "3. O que a garantia cobre. Vício do serviço executado e da peça fornecida",
    "pela oficina, com reexecução do serviço sem custo adicional ou outra",
    "alternativa prevista em lei, a critério do consumidor.",
    "",
    "4. O que não cobre. Desgaste natural, mau uso, acidente, falta de",
    "manutenção, defeito de sistema não mexido neste serviço e peça trazida",
    "pelo cliente (neste caso, a garantia da oficina é apenas da mão de obra",
    "executada, conforme registro na OS).",
    "",
    "5. Como acionar. Procure a oficina com este termo e a nota fiscal, ou",
    "pelo telefone/WhatsApp [número]. Sintoma de segurança (freio, direção,",
    "vazamento de combustível) deve ser comunicado imediatamente e o veículo",
    "não deve rodar até avaliação.",
    "",
    "6. Recomendações não executadas. [Listar itens recomendados e recusados",
    "pelo cliente, com aceite.] Próxima revisão recomendada: [km] ou [data],",
    "conforme manual do fabricante e histórico do veículo.",
    "",
    "Assinatura da oficina: __________________  Aceite do cliente: __________________",
  ].join("\n"),

  checklistAgendaCapacidade: [
    "Checklist de agenda e capacidade (modelo a validar com a rotina da oficina)",
    "1. Calcular as horas vendáveis do dia: mecânicos produtivos × jornada × aproveitamento medido.",
    "2. Identificar o gargalo do dia (elevador, alinhador, scanner, especialista, peça) e agendar por ele.",
    "3. Separar diagnóstico (investigação com teto autorizado) de conserto (só agenda prazo depois do diagnóstico).",
    "4. Reservar folga para urgência e retorno em garantia, calibrada pelo histórico (ex.: 10–20% das horas).",
    "5. Confirmar os agendamentos do dia seguinte e manter lista de espera ativa para preencher falta.",
    "6. Para cada carro, dizer ao cliente: entrada, retorno do diagnóstico e previsão condicionada à aprovação e à peça.",
    "7. Atrasou? Avisar antes de o prazo vencer, com novo prazo realista e motivo.",
    "8. No fim do dia, registrar o placar: horas prometidas × produzidas, entregas no prazo e onde o tempo vazou.",
    "9. Revisar o placar toda semana: a oficina precisa de gente, equipamento ou só de prometer o que cabe?",
  ],

  roteiroFollowUp: [
    {
      momento: "Na entrega do orçamento",
      texto:
        "“[Nome], o orçamento ficou em [valor], válido até [data]. " +
        "Posso te chamar [amanhã à tarde] para saber o que decidiu e tirar " +
        "qualquer dúvida?” (combinar canal e horário; registrar o combinado)",
    },
    {
      momento: "Dia seguinte (dúvida, não pressão)",
      texto:
        "“Oi, [Nome], aqui é [seu nome], da [oficina]. Ficou alguma dúvida " +
        "sobre o orçamento do [carro]? Se o valor pesar, dá para fazer " +
        "primeiro o item de segurança e programar o restante — te explico " +
        "as opções sem compromisso.”",
    },
    {
      momento: "Em poucos dias (informação útil)",
      texto:
        "“[Nome], só para te atualizar: o orçamento vale até [data] e " +
        "tenho vaga na agenda [dia/horário]. Quer que eu reserve esse " +
        "horário para você ou prefere programar para outra data?”",
    },
    {
      momento: "Encerramento educado",
      texto:
        "“[Nome], vou encerrar esse orçamento por aqui para não ficar te " +
        "chamando. Se decidir fazer depois ou surgir qualquer sintoma no " +
        "[carro], é só me chamar que a gente reavalia. Obrigado pela confiança.”",
    },
    {
      momento: "Pós-venda (poucos dias após a entrega)",
      texto:
        "“Oi, [Nome], aqui é [seu nome], da [oficina]. Como ficou o " +
        "[carro] depois do serviço? Qualquer barulho, luz ou vazamento, " +
        "me avisa na hora que a gente avalia dentro da garantia.”",
    },
    {
      momento: "Lembrete de revisão preventiva",
      texto:
        "“[Nome], pela quilometragem/tempo do seu [carro], a próxima " +
        "revisão recomendada pelo manual é agora ([km]/[data]). Quer que " +
        "eu reserve um horário? Se preferir não receber esses lembretes, " +
        "é só responder SAIR.”",
    },
  ],
} as const;

export const conteudoComercialFase1 = {
  section: comercialSection,
  lessons: comercialLessons,
  deep: comercialDeep,
  exam: comercialExam,
  kitImplantacao: kitImplantacaoComercial,
} as const;

export default conteudoComercialFase1;
