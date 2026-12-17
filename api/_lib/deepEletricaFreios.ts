// Universidade OficIA — conteúdo aprofundado das lições de Elétrica e Freios.
// Curso livre, linguagem de bancada. Valores citados são referência geral:
// confira sempre o manual do modelo antes de condenar qualquer peça.

export const DEEP_ELETRICA_FREIOS: Record<string, {
  symptoms: [string, string][]; // [cliente diz, tradução técnica] 3 itens
  causes: string[]; // ordenadas, barata primeiro, 4 itens
  dontSwap: string; // o que NÃO trocar de cara
  tests: [string, string, string][]; // [teste passo a passo onde medir, valor esperado, se não bater/decisão] 4 itens
  mistakes: string[]; // erros comuns/retrabalho, 3
  safety: string[]; // 2
  tools: string[]; // ferramentas + improviso proibido quando couber, 4-5
  caseStudy: string;
  practice: string; // prática guiada na bancada/carro, passo curto
  practiceMinutes: number; // tempo realista da prática 15-40
  summary: string; // resumo de 1 minuto, 2-3 frases
  glossary: [string, string][]; // [termo, significado simples] 4
}> = {
  'eletrica-1': {
    symptoms: [
      ['De manhã ele gira pesado e às vezes nem pega.', 'Partida lenta: pode faltar tensão no motor de partida, não necessariamente bateria morta.'],
      ['A luz do painel apaga quando dou a partida.', 'Queda forte de tensão sob carga: borne, cabo ou massa com resistência alta.'],
      ['Troquei a bateria mês passado e o problema voltou.', 'Sistema de carga ou consumo parado descarregando; ou queda no caminho até o consumidor.'],
    ],
    causes: [
      'Borne sujo, frouxo ou com zinabre (sulfatação) entre borne e terminal.',
      'Cabo de massa motor/carroceria oxidado, solto ou com fio partido por dentro da capa.',
      'Bateria descarregada ou no fim da vida; alternador carregando pouco.',
      'Motor de partida pesado (bucha, escova) ou consumo elétrico com o carro desligado.',
    ],
    dontSwap: 'Não troque bateria nem motor de partida de cara. Primeiro prove onde a tensão se perde: na fonte, no caminho ou no consumidor. Peça nova em cabo ruim continua falhando.',
    tests: [
      [
        'Bateria em repouso: carro desligado há pelo menos alguns minutos, faróis desligados. Multímetro em volts DC, ponta vermelha no borne positivo e preta no borne negativo, direto no chumbo do borne, não no terminal.',
        'Referência geral, confira o manual: cerca de 12,4 a 12,7 V em repouso é bateria carregada.',
        'Abaixo disso: carregue e reteste antes de condenar. Se não segurar carga, aí sim teste a bateria com carga ou troque com prova registrada.',
      ],
      [
        'Tensão de carga: motor ligado, sem acelerador preso, meça de novo nos bornes. Depois ligue farol e ventilador e meça outra vez.',
        'Referência geral de sistema convencional, confira o manual: cerca de 13,8 a 14,4 V com motor ligado. Carro com carga inteligente, start-stop, bateria AGM/EFB e sensor IBS pode variar a tensão de propósito — faixa fixa não condena alternador nem bateria nesses modelos.',
        'Se ficar perto da tensão de repouso ou cair com os consumidores: investigue correia, conexões do alternador e o próprio alternador, nessa ordem. Em carga inteligente, compare com a estratégia do manual antes de condenar.',
      ],
      [
        'Queda de tensão no positivo: multímetro entre o borne positivo da bateria e o terminal positivo do motor de partida. Peça para alguém dar a partida e observe a leitura durante o giro.',
        'Referência geral: queda ideal abaixo de cerca de 0,2 a 0,3 V nesse trecho.',
        'Queda maior: o problema está no caminho (terminal, cabo, conexão). Limpe, aperte ou repare o trecho e repita o teste antes de trocar qualquer peça.',
      ],
      [
        'Queda de tensão na massa: multímetro entre o borne negativo da bateria e uma parte limpa do bloco do motor. Dê a partida e observe. Repita entre borne negativo e carroceria.',
        'Referência geral: queda ideal abaixo de cerca de 0,2 a 0,3 V por lado.',
        'Queda maior no bloco: massa do motor ruim. Na carroceria: massa da carroceria ruim. Corrija a massa e confirme com o mesmo teste. E some as quedas: positivo + massa é a perda total no caminho — aprovar cada lado sozinho pode esconder soma alta demais.',
      ],
    ],
    mistakes: [
      'Medir só na bateria, ver 12 V e declarar tudo bem: a queda mora no caminho, e só aparece sob carga.',
      'Medir no terminal solto em vez do borne: você mede o terminal, não a bateria.',
      'Trocar a bateria sem testar carga: a nova descarrega igual e volta como garantia.',
    ],
    safety: [
      '⛔ Parada — híbrido, elétrico ou 48 V: cabo ou conector laranja é alta tensão. Reconheça e não toque: não solte conector, não meça e não desmonte sem formação e procedimento do fabricante. Este curso é do sistema 12 V convencional.',
      'Bateria: nada de ferramenta solta sobre os bornes e nada de encostar chave entre positivo e carroceria. Curto em bateria queima fio, mão e olho. Tire anel e relógio de metal.',
      'Ao desconectar, solte primeiro o negativo e isole o terminal. Na partida para teste, câmbio em neutro ou P, freio de mão puxado e ninguém na frente do carro.',
    ],
    tools: [
      'Multímetro digital com pontas finas e em bom estado.',
      'Escova de aço ou lixa fina para borne e terminal.',
      'Chaves de boca no tamanho dos terminais, sem forçar com alicate.',
      'Carregador de bateria adequado, quando disponível.',
      'Proibido: testar faísca encostando fio no borne ou fechar curto para ver se tem força.',
    ],
    caseStudy: 'Exemplo real: Onix com código P0562 (tensão baixa do sistema) e medição de 12,1 V contra 13,8-14,4 V esperados com o motor ligado. A lição do caso: código de tensão baixa pede medição primeiro — alternador/regulador ou massa do motor entram como suspeitos, e qualquer outro diagnóstico eletrônico fica suspeito até a alimentação ficar firme.',
    practice: 'Em um carro da oficina: meça a bateria em repouso, depois com motor ligado, depois com farol e ventilador ligados. Anote os três valores. Em seguida faça a queda de tensão do lado positivo e do lado da massa durante a partida, anote cada uma e some as duas — a soma é a perda total. Compare com as referências gerais e escreva a decisão em uma frase.',
    practiceMinutes: 25,
    summary: 'Tensão boa na bateria não garante tensão boa no consumidor. Meça em repouso, carregando e sob carga, e procure a queda no caminho: borne, cabo e massa. Quem mede o caminho não troca peça à toa.',
    glossary: [
      ['Tensão (V)', 'A força que empurra a corrente. Sem tensão suficiente, nada trabalha direito.'],
      ['Massa', 'O caminho de volta da corrente até a bateria. Massa ruim é defeito, não detalhe.'],
      ['Queda de tensão', 'Tensão perdida no caminho por resistência: sujeira, folga ou fio danificado.'],
      ['Sob carga', 'Com o circuito trabalhando de verdade, por exemplo durante a partida. É aí que o defeito aparece.'],
    ],
  },

  'eletrica-2': {
    symptoms: [
      ['Falha só quando passa em buraco ou lombada.', 'Intermitente por vibração: conector frouxo, pino recuado ou fio partido por dentro.'],
      ['Mexeu no chicote e o carro voltou ao normal.', 'Contato que volta ao mexer: o defeito está ali, não foi consertado, só escondido.'],
      ['Depois da chuva ou da lavagem, acende a luz da injeção.', 'Água entrando em conector sem vedação ou com trava quebrada.'],
    ],
    causes: [
      'Conector mal encaixado, trava quebrada ou pino recuado para dentro do conector.',
      'Terminal oxidado, esverdeado ou com folga no encaixe (pino fêmea aberto).',
      'Fio partido por dentro da capa, perto do conector ou onde o chicote dobra e vibra.',
      'Chicote roçando em lata, parafuso ou parte quente, com isolamento gasto.',
    ],
    dontSwap: 'Não troque sensor, módulo ou chicote inteiro antes de provar o conector. Muita peça boa volta na garantia porque o defeito era um pino. Conector se prova com olho, mão e multímetro.',
    tests: [
      [
        'Olho e mão primeiro: desligue a ignição, solte o conector e olhe os pinos de frente. Procure pino recuado, torto, esverdeado ou com água. Depois encaixe até ouvir ou sentir a trava.',
        'Todos os pinos na mesma altura, limpos, secos e conector travado sem folga.',
        'Pino recuado ou oxidado: corrija o terminal antes de qualquer troca. Água dentro: seque, ache por onde entrou e confira a vedação.',
      ],
      [
        'Teste do puxão leve: com o conector solto, puxe cada fio de leve, um por um, segurando o conector. Não é força, é só conferir se o terminal está preso.',
        'Nenhum fio sai nem recua para dentro do conector.',
        'Fio que sai ou recua denuncia terminal solto: recoloque ou troque o terminal e repita o puxão.',
      ],
      [
        'Teste de mexer com o motor ligado (wiggle test): com o sintoma monitorado no scanner ou no ouvido, mexa o chicote por trechos, sem puxar forte. Um trecho de cada vez.',
        'O sintoma não muda ao mexer em trecho sadio.',
        'Se falhar ao mexer num trecho, você achou a região. Pare ali, abra, inspecione fio a fio e repare. Não condene a peça da ponta.',
      ],
      [
        'Continuidade como triagem, não como prova final: com a bateria desligada e as duas pontas do circuito soltas, meça continuidade do fio de ponta a ponta mexendo o chicote ao mesmo tempo. Um filamento só já bipa e cai sob carga.',
        'Continuidade firme, sem piscar no multímetro enquanto mexe — e, para provar, queda de tensão pequena com o circuito trabalhando.',
        'Se piscar ou abrir ao mexer: fio partido por dentro. Repare o trecho com emenda bem feita e isolada, ou troque o trecho. Bipou mas cai sob carga: também é fio/conector ruim.',
      ],
    ],
    mistakes: [
      'Encaixar o conector sem ouvir a trava e entregar o carro: a vibração solta de novo na rua.',
      'Espetar ponta grossa de multímetro no terminal fêmea e abrir o pino: você cria o defeito que veio caçar.',
      'Emenda torcida com fita isolante frouxa em área quente ou molhada: volta oxidada em semanas.',
    ],
    safety: [
      '⛔ Parada — airbag e pré-tensionador: não mexa, não meça resistência, não solte conector com a bateria ligada e respeite o tempo de descarga do capacitor e a cinta do volante indicados no manual. Sem preparo e procedimento do modelo, não toque.',
      'Antes de soltar conector de módulo ou sensor, ignição desligada. Em circuito de partida e alternador, cuidado com curto do positivo na carroceria.',
    ],
    tools: [
      'Multímetro com pontas finas ou agulhas de teste próprias para terminal.',
      'Limpa-contato adequado para eletrônica, sem encharcar.',
      'Lanterna boa e espelho de inspeção para ver pino escondido.',
      'Terminais, alicate de crimpar correto e termorretrátil para reparo de fio.',
      'Proibido: fio desencapado espetado no conector como gambiarra permanente.',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): carro falhava só em rua esburacada e o scanner apontava sensor. No teste de mexer o chicote por trechos, a falha apareceu ao tocar perto do conector. Um pino estava recuado. Recolocado o terminal, a falha sumiu sem trocar sensor nenhum.',
    practice: 'Escolha um conector acessível do cofre. Desligue a ignição, solte, fotografe os pinos, faça o puxão leve fio a fio e reencaixe até travar. Depois, com o motor ligado e em local seguro, mexa o chicote por trechos curtos e observe se algo muda. Anote o que viu.',
    practiceMinutes: 30,
    summary: 'Conector é peça, e das que mais falham. Olhe o pino, puxe o fio de leve, mexa o chicote por trechos e use a continuidade só como triagem: a prova é a queda de tensão sob carga. Só condene a peça da ponta depois que o caminho estiver provado.',
    glossary: [
      ['Pino recuado', 'Terminal que escapou para dentro do conector e não encosta no outro lado.'],
      ['Intermitente', 'Defeito que aparece e some, geralmente com vibração, calor ou umidade.'],
      ['Continuidade', 'Triagem de que o fio conduz de ponta a ponta. Um filamento bipa; a prova final é queda de tensão sob carga.'],
      ['Chicote', 'Conjunto de fios que liga sensores, atuadores e módulos do carro.'],
    ],
  },

  'eletrica-3': {
    symptoms: [
      ['A luz da injeção acendeu, mas o carro anda normal.', 'Código gravado sem sintoma forte: pode ser intermitente, histórico ou defeito no começo.'],
      ['O scanner falou que é o sensor, troca logo.', 'Cliente quer trocar a peça do nome do código. Código aponta circuito e condição, não peça condenada.'],
      ['Apagaram o código e a luz voltou no dia seguinte.', 'Apagar não conserta. Sem achar a causa, o código volta quando a condição se repete.'],
    ],
    causes: [
      'Alimentação ou massa fraca do circuito que o código cita.',
      'Conector ou fio do circuito com mau contato, curto ou fio partido.',
      'Sensor ou atuador realmente fora do valor, depois de provado o caminho.',
      'Causa mecânica ou de outro sistema que o módulo enxerga como falha elétrica.',
    ],
    dontSwap: 'Não troque a peça que dá nome ao código só porque o scanner mostrou o código. DTC é ponto de partida do diagnóstico, não sentença de troca.',
    tests: [
      [
        'Leia e salve antes de apagar: anote código, descrição e freeze frame (foto da tela serve). Freeze frame é a foto das condições quando a falha gravou: rotação, temperatura, tensão, velocidade.',
        'Registro completo salvo antes de qualquer apagamento.',
        'Sem esse registro, você perde a melhor pista. Se já apagaram, rode nas condições parecidas e espere gravar de novo, sem chutar peça.',
      ],
      [
        'Confira a alimentação do sistema: bateria em repouso e tensão de carga, como na lição de tensão e massa.',
        'Referência geral, confira o manual: repouso cerca de 12,4 a 12,7 V e carga cerca de 13,8 a 14,4 V em sistema convencional (carga inteligente/start-stop/AGM pode variar de propósito; confira o manual).',
        'Tensão baixa gera código em cascata. Corrija a alimentação primeiro e só então releia os códigos.',
      ],
      [
        'Reproduza a condição: use o freeze frame para repetir a situação (frio, quente, carga, rotação) e observe dados ao vivo do circuito citado.',
        'O valor ao vivo sai do esperado justo na condição do freeze frame.',
        'Se não reproduzir, trate como intermitente: inspecione conector e chicote e combine retorno com registro, sem trocar peça no escuro.',
      ],
      [
        'Prove o circuito antes da peça: no conector do componente citado, confira alimentação, massa e sinal conforme o tipo de circuito, sem espetar terminal com ponta grossa.',
        'Alimentação e massa firmes e sinal coerente com a condição do motor.',
        'Falta alimentação ou massa: o defeito é do caminho. Sinal errado com caminho bom: aí sim o componente entra como suspeito forte.',
      ],
    ],
    mistakes: [
      'Apagar o código antes de salvar freeze frame e condição: a pista some junto.',
      'Trocar a peça do nome do código e devolver o carro sem teste de confirmação.',
      'Ignorar código de tensão baixa e diagnosticar sensor com a alimentação caindo.',
    ],
    safety: [
      'Teste de rua para reproduzir falha: só com carro seguro para rodar, cinto, trajeto conhecido e sem ficar olhando para a tela do scanner dirigindo. Quem dirige, dirige; outro anota.',
      'Dados ao vivo com motor ligado: cuidado com correia, ventoinha que liga sozinha e partes quentes ao passar cabo de scanner e multímetro.',
    ],
    tools: [
      'Scanner que leia código, freeze frame e dados ao vivo do modelo atendido.',
      'Multímetro para provar alimentação, massa e sinal no conector.',
      'Celular ou ficha para foto da tela e registro do caso.',
      'Manual ou esquema elétrico do modelo quando disponível.',
      'Proibido: apagar código para entregar o carro com a luz apagada sem causa achada.',
    ],
    caseStudy: 'Exemplo real: Gol com código P0300, que indica falha de combustão aleatória em mais de um cilindro. A lição do caso: P0300 não diz qual peça trocar. Ele manda investigar o que afeta todos os cilindros juntos, como alimentação, ignição comum, combustível e entrada falsa de ar, antes de condenar peça de um cilindro só.',
    practice: 'Em um carro com código gravado, ou simulando com o instrutor: leia o código, fotografe a tela com freeze frame, anote a condição e escreva três hipóteses ordenadas da mais barata para a mais cara. Só depois apague, reproduza a condição e veja se volta.',
    practiceMinutes: 20,
    summary: 'Código de falha é pista, não sentença. Salve código e freeze frame, confira a alimentação, reproduza a condição e prove o circuito antes da peça. Apagar sem causa só adia o retorno.',
    glossary: [
      ['DTC', 'Código de falha gravado pelo módulo quando ele vê algo fora do esperado.'],
      ['Freeze frame', 'Foto das condições do motor no momento em que a falha gravou.'],
      ['Dados ao vivo', 'Valores que o módulo está vendo agora, com o motor funcionando.'],
      ['Intermitente', 'Falha que aparece só em certa condição e some nas outras.'],
    ],
  },

  'eletrica-4': {
    symptoms: [
      ['O marcador de temperatura sobe de uma vez, mas o motor não ferveu.', 'Sinal do sensor pulando: pode ser sensor, conector ou massa, não necessariamente superaquecimento.'],
      ['Falha na aceleração e consumo aumentou junto.', 'Sensor informando errado faz o módulo dosar errado: mistura e ponto sofrem juntos.'],
      ['Às vezes morre na lenta e pega de novo na hora.', 'Sinal de rotação ou posição sumindo por instantes: sensor, fio ou conector intermitente.'],
    ],
    causes: [
      'Alimentação do sensor faltando ou fraca, e massa do sensor com queda.',
      'Conector oxidado, pino recuado ou fio do sinal partido ou em curto.',
      'Sensor fora de valor, lento ou travado em um valor só.',
      'Atuador travado, sujo ou sem alimentação, recebendo comando e não respondendo.',
    ],
    dontSwap: 'Não condene sensor sem conferir alimentação e massa dele, e não troque atuador sem confirmar que o comando chega. Sensor sem alimentação boa informa mentira com peça nova também.',
    tests: [
      [
        'Alimentação do sensor: identifique os fios pelo manual ou esquema. Com ignição ligada, meça entre o fio de alimentação e a massa do próprio sensor, no conector, sem abrir terminal com ponta grossa.',
        'Referência geral, confira o manual: muitos sensores usam referência de 5 V; outros usam 12 V. O valor certo é o do modelo.',
        'Sem alimentação ou com valor caindo: o defeito está no caminho ou no módulo que alimenta. Não troque o sensor ainda.',
      ],
      [
        'Massa do sensor: meça a queda entre a massa do sensor e o borne negativo da bateria, com o circuito trabalhando. Não confunda com cabo de partida: massa de sensor é referência fina.',
        'Referência geral: queda ideal de no máximo cerca de 0,05 a 0,1 V na massa de sensor (0,2–0,3 V é tolerância de cabo de partida, não de sensor).',
        'Queda maior: massa ruim desloca o sinal e o módulo lê errado. Corrija a massa e releia o sinal.',
      ],
      [
        'Sinal ao vivo: no scanner, observe o valor do sensor mudando a condição aos poucos (acelerar devagar, aquecer, girar a direção, conforme o sensor). O valor deve acompanhar sem pulo nem trava.',
        'Valor muda de forma suave e coerente com a condição real.',
        'Pulo, trava ou valor impossível com alimentação e massa boas: sensor suspeito forte. Valor errado com caminho ruim: volte ao caminho.',
      ],
      [
        'Comando e resposta do atuador: confirme no scanner ou no conector que o comando chega (alimentação e acionamento) e observe se o atuador responde, por som, movimento ou efeito no motor.',
        'Comando presente e resposta visível ou audível coerente.',
        'Comando chega e não responde: atuador ou sua mecânica. Comando não chega: circuito, fusível, relé ou módulo, nessa ordem de prova.',
      ],
    ],
    mistakes: [
      'Trocar sensor porque o valor no scanner está estranho, sem medir alimentação e massa dele.',
      'Comparar valor com tabela de outro modelo: referência sem manual vira chute.',
      'Limpar ou trocar atuador sem confirmar comando: peça nova parada do mesmo jeito.',
    ],
    safety: [
      'Sensor perto de parte quente ou girando: motor desligado para soltar conector e cuidado com ventoinha que pode ligar sozinha com ignição ligada.',
      'Não faça ponte nem alimente atuador direto da bateria sem saber o tipo de comando. Atuador comandado por módulo pode queimar com ligação errada.',
    ],
    tools: [
      'Scanner com dados ao vivo e, quando houver, teste de atuador.',
      'Multímetro com pontas finas para medir no conector sem danificar terminal.',
      'Manual ou esquema elétrico do modelo para identificar cada fio.',
      'Lanterna e espelho para conector escondido.',
      'Proibido: espetar fio desencapado no terminal para medir, abrindo o pino fêmea.',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): marcador de temperatura pulava e o sensor já tinha sido trocado uma vez. Alimentação estava firme, mas a massa do sensor tinha queda alta por terminal oxidado. Limpa a massa, o sinal ficou estável e o sensor novo antigo, na verdade, estava bom.',
    practice: 'Escolha um sensor acessível, como temperatura ou posição de borboleta. Com o manual ou ajuda do instrutor, identifique alimentação, massa e sinal. Meça os três, observe o valor ao vivo mudando a condição devagar e anote se acompanha suave. Escreva a conclusão em uma frase.',
    practiceMinutes: 35,
    summary: 'Sensor só informa bem com alimentação e massa firmes, e atuador só responde com comando chegando. Meça os três fios e veja o sinal ao vivo acompanhar a condição. Sinal errado com caminho bom condena a peça; caminho ruim condena o caminho.',
    glossary: [
      ['Sensor', 'Quem mede e informa: temperatura, pressão, posição, rotação.'],
      ['Atuador', 'Quem executa o comando: bico, bobina, válvula, motorzinho de lenta.'],
      ['Referência de 5 V', 'Alimentação estável que muitos sensores recebem do módulo. Referência geral, confira o manual.'],
      ['Sinal', 'A resposta do sensor para o módulo, em tensão ou frequência, conforme o tipo.'],
    ],
  },

  'eletrica-5': {
    symptoms: [
      ['Já trocaram duas peças e continua igual.', 'Diagnóstico pulou o barato e foi direto para a peça cara. O defeito mora antes.'],
      ['O orçamento ficou alto e não tenho certeza.', 'Sem prova das causas baratas, orçamento vira aposta com dinheiro do cliente.'],
      ['Falha de vez em quando, ninguém acha.', 'Intermitente pede inspeção de conector, massa e alimentação antes de peça.'],
    ],
    causes: [
      'Bateria fraca, borne sujo ou massa com queda derrubando o sistema inteiro.',
      'Fusível, relé ou conector com mau contato no circuito citado.',
      'Filtro, mangueira, entrada falsa de ar ou item de manutenção vencido afetando a leitura.',
      'Sensor ou atuador realmente defeituoso, depois de provado todo o resto.',
    ],
    dontSwap: 'Não comece pela peça cara nem pelo módulo. Módulo é o último suspeito, não o primeiro. Quem pula o barato paga duas vezes: a peça e o retorno.',
    tests: [
      [
        'Checklist de alimentação: bateria em repouso, tensão de carga e queda nas massas principais, como nas lições anteriores.',
        'Referência geral, confira o manual: repouso cerca de 12,4 a 12,7 V, carga cerca de 13,8 a 14,4 V em sistema convencional (carga inteligente pode variar; confira o manual), queda ideal nas massas principais abaixo de cerca de 0,2 a 0,3 V por lado.',
        'Fora disso: corrija a base primeiro. Metade dos códigos estranhos nasce de alimentação fraca.',
      ],
      [
        'Fusível e relé do circuito: confira o fusível certo pelo manual, medindo dos dois lados com ignição ligada quando aplicável, e ouça ou sinta o relé atuar. Troca de relé só por um idêntico conhecido bom, para teste.',
        'Tensão dos dois lados do fusível e relé atuando com alimentação chegando ao circuito.',
        'Fusível queimado de novo é sintoma de curto: ache o curto, não aumente o fusível. Nunca.',
      ],
      [
        'Conector e chicote do circuito citado: olho nos pinos, puxão leve fio a fio e teste de mexer por trechos com o sintoma monitorado.',
        'Pinos firmes, limpos, sem mudança de sintoma ao mexer.',
        'Mudou ao mexer: o defeito é do caminho. Repare e confirme antes de orçar peça.',
      ],
      [
        'Manutenção e básico mecânico ligado ao sintoma: filtro de ar e combustível, mangueiras, entrada falsa de ar, velas e cabos quando o sintoma combina, sempre com inspeção antes da troca.',
        'Itens dentro do prazo e sem dano visível, ou trocados com prova do estado.',
        'Item vencido ou danificado entra no orçamento com foto. Só depois desse básico o sensor ou atuador vira suspeito principal.',
      ],
    ],
    mistakes: [
      'Orçar módulo ou peça cara sem provar alimentação, massa, fusível e conector.',
      'Aumentar fusível que queima: você transforma curto em incêndio de chicote.',
      'Trocar peça por eliminação sem registrar o que já foi provado: o próximo mecânico começa do zero.',
    ],
    safety: [
      'Fusível maior que o especificado é proibido. Curto com fusível errado derrete chicote e pode pegar fogo.',
      'Teste de relé e ponte só com conhecimento do circuito. Ponte errada alimenta o que não devia e queima módulo.',
    ],
    tools: [
      'Multímetro e scanner com dados ao vivo.',
      'Caixa de fusíveis e relés corretos para teste, nos valores do manual.',
      'Checklist impresso ou na ficha do caso, para marcar o que já foi provado.',
      'Lanterna para inspeção de mangueira, conector e chicote.',
      'Proibido: trocar peça cara para testar, sem prova, esperando o cliente pagar o experimento.',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): carro com falha intermitente já tinha sensor novo e orçamento de módulo na mesa. O checklist mostrou massa do motor com queda alta durante a partida e conector com pino recuado. Corrigidos os dois, a falha sumiu e o módulo nunca foi o problema.',
    practice: 'Pegue um caso real ou simulado da oficina e monte a lista de causas da mais barata para a mais cara, com o teste de cada uma ao lado. Execute os três primeiros testes, marque o resultado e só então decida o próximo passo. Guarde a lista na ficha.',
    practiceMinutes: 20,
    summary: 'Causa barata primeiro não é economia, é método. Alimentação, massa, fusível, conector e manutenção se provam em minutos. Peça cara só entra com o caminho provado, e módulo é o último da fila.',
    glossary: [
      ['Causa barata', 'Item simples e barato de provar: borne, massa, fusível, conector, filtro.'],
      ['Checklist', 'Lista de conferência marcada item a item, para não pular etapa.'],
      ['Curto', 'Corrente pegando atalho indevido, queimando fusível e podendo derreter fio.'],
      ['Prova', 'Medição ou inspeção registrada que sustenta a decisão de trocar ou não trocar.'],
    ],
  },

  'eletrica-6': {
    symptoms: [
      ['Ficou bom, pode entregar?', 'Cliente quer o carro. Entregar sem confirmar a correção é devolver o problema com data marcada.'],
      ['Era o sensor mesmo?', 'Pergunta que só se responde com a causa real registrada, não com a peça trocada.'],
      ['Se voltar, vocês cobrem?', 'Garantia se sustenta com prova: o que foi medido, trocado e confirmado no teste final.'],
    ],
    causes: [
      'Correção feita sem repetir a condição que gerava a falha.',
      'Código apagado sem rodar o ciclo que faz o módulo testar de novo.',
      'Peça trocada sem guardar a velha nem registrar a medição que a condenou.',
      'Causa real não registrada: o caso fecha, mas o aprendizado se perde.',
    ],
    dontSwap: 'Não feche o caso trocando mais uma peça por precaução. Fechar caso é confirmar a correção na mesma condição da falha e registrar a causa real. Peça a mais sem prova vira custo e dúvida.',
    tests: [
      [
        'Repita a condição da falha: use o freeze frame e a queixa do cliente para reproduzir frio, quente, carga ou trajeto parecido, em teste seguro.',
        'Sintoma ausente na mesma condição que antes falhava.',
        'Se voltar, o caso não fechou: volte ao diagnóstico com o registro do que já foi provado, sem trocar peça no escuro.',
      ],
      [
        'Releia os códigos depois do teste: scanner conectado, leia falhas gravadas e pendentes quando o modelo mostrar.',
        'Nenhum código do defeito original retornando após a condição repetida.',
        'Código de volta é informação, não vergonha: salve o novo freeze frame e compare com o antigo antes de decidir.',
      ],
      [
        'Confira os valores que estavam errados: repita a medição que condenou a causa, por exemplo tensão, queda ou sinal ao vivo, e anote o valor novo ao lado do antigo.',
        'Valor dentro da referência geral ou do manual, estável na condição testada.',
        'Valor ainda fora: a correção foi parcial. Não entregue como resolvido; explique e siga o diagnóstico.',
      ],
      [
        'Entrega com prova: mostre ao cliente a peça velha etiquetada quando houver troca, explique a causa em frase simples e registre no caso: sintoma, medição, causa, correção e confirmação.',
        'Cliente entende o que era, e a ficha sustenta a garantia.',
        'Sem registro, qualquer retorno vira discussão. Trinta segundos de registro valem mais que meia hora de explicação depois.',
      ],
    ],
    mistakes: [
      'Entregar só porque a luz apagou, sem repetir a condição da falha.',
      'Jogar a peça velha fora antes da entrega e perder a prova da troca.',
      'Registrar só a peça trocada, sem a causa real: o próximo caso igual começa do zero.',
    ],
    safety: [
      'Teste de confirmação em rua: carro seguro, trajeto conhecido, cinto e atenção total na direção. Scanner se lê parado ou com acompanhante anotando.',
      'Antes de entregar, confira o básico que você mexeu: terminais apertados, conectores travados, ferramentas fora do cofre e nada solto perto de correia e ventoinha.',
    ],
    tools: [
      'Scanner para reler códigos após o teste de confirmação.',
      'Multímetro para repetir a medição que condenou a causa.',
      'Etiqueta e saco para a peça velha, com placa e data.',
      'Ficha do caso para registrar sintoma, medição, causa e confirmação.',
      'Proibido: apagar código na entrega para a luz sair apagada sem confirmação.',
    ],
    caseStudy: 'Exemplo real: no caso do Onix com P0562 e medição de 12,1 V contra 13,8-14,4 V esperados, fechar o caso é mais que apagar o código. É corrigir a alimentação, repetir a medição com valores firmes, rodar na condição da falha e reler o scanner sem o código voltar. Só aí o caso está fechado de verdade.',
    practice: 'Pegue um caso encerrado ou simulado e monte o fechamento completo: condição repetida, código relido, medição antes e depois, peça velha etiquetada e causa real em uma frase. Se faltar um item, escreva o que faria antes de entregar.',
    practiceMinutes: 15,
    summary: 'Fechar caso é provar que a falha não volta na mesma condição. Repita a condição, releia o código, compare a medição antes e depois e registre a causa real. Luz apagada sozinha não é conserto.',
    glossary: [
      ['Causa real', 'O defeito de verdade que gerava o sintoma, provado por medição ou inspeção.'],
      ['Confirmação', 'Teste final na mesma condição da falha, mostrando que ela não volta.'],
      ['Peça velha', 'Peça retirada, etiquetada e guardada para prova até a entrega.'],
      ['Registro do caso', 'Sintoma, medição, causa, correção e confirmação escritos na ficha.'],
    ],
  },

  'freios-1': {
    symptoms: [
      ['Faz barulho quando piso no freio.', 'Ruído ao frear: pastilha no fim, disco riscado, sujeira ou peça solta. Barulho é aviso, não diagnóstico.'],
      ['O pedal está baixo e o carro demora a parar.', 'Pedal baixo ou esponjoso: ar, vazamento, fluido velho ou desgaste grande. Isso é segurança, prioridade total.'],
      ['O volante treme quando freio na estrada.', 'Vibração ao frear: disco com variação de espessura ou empeno, cubo sujo ou folga de suspensão e rolamento.'],
    ],
    causes: [
      'Pastilha gasta, cristalizada ou contaminada, e disco riscado ou abaixo da espessura mínima do manual.',
      'Pinça com pino guia travado ou êmbolo preso, gastando um lado só.',
      'Ar no sistema, fluido velho ou vazamento baixando a pressão.',
      'Folga em rolamento, suspensão ou direção aparecendo só na frenagem.',
    ],
    dontSwap: 'Não troque pastilha só pelo barulho e não condene disco só pela tremida. Meça pastilha e disco, olhe os dois lados e confira pinça e folgas. Sintoma aponta a região; medição decide a peça.',
    tests: [
      [
        'Entrevista e teste parado: pergunte quando faz (frio, quente, leve, forte, em que velocidade) e, com o carro parado e seguro, pise no pedal com o motor desligado e depois ligado, sentindo altura e firmeza.',
        'Pedal firme, com altura coerente, sem afundar devagar sob pressão constante.',
        'Pedal afundando parado indica vazamento interno ou externo: não rode para testar. Ache o vazamento primeiro.',
      ],
      [
        'Inspeção visual com a roda fora e o carro bem apoiado: pastilha dos dois lados, disco, pinça, mangueira e sinais de vazamento. Fotografe com a medição aparecendo.',
        'Desgaste parecido dos dois lados, sem vazamento, sem mangueira trincada ou inchada.',
        'Um lado muito mais gasto: pinça ou pino travado. Vazamento ou mangueira danificada: corrija antes de qualquer teste de rua.',
      ],
      [
        'Medição de pastilha e disco: paquímetro ou micrômetro na espessura do disco em mais de um ponto e avaliação da espessura útil da pastilha, comparando com o mínimo do manual do modelo.',
        'Disco acima da espessura mínima do manual e pastilha com material útil suficiente.',
        'Abaixo do mínimo: troca com prova registrada. Perto do mínimo com pastilha nova: explique ao cliente que o disco não dura o próximo jogo.',
      ],
      [
        'Teste de rua curto e seguro, só com pedal firme e sem vazamento: frenagens leves e progressivas em local seguro, observando ruído, tremida, puxada para um lado e distância de parada.',
        'Carro para reto, sem ruído anormal, sem tremida e com pedal firme.',
        'Puxando para um lado: pinça, mangueira ou desgaste desigual. Tremendo: volte à medição do disco e às folgas. Não entregue sem explicar.',
      ],
    ],
    mistakes: [
      'Trocar pastilha sem medir disco e sem foto: o cliente não vê prova e o ruído volta.',
      'Olhar só o lado de fora da pastilha: o lado interno costuma gastar mais com pino travado.',
      'Fazer teste de rua com pedal baixo ou vazamento: sintoma de freio não se testa no risco.',
    ],
    safety: [
      'Carro levantado sempre em cavalete ou elevador travado, nunca só no macaco. Roda fora e corpo embaixo sem apoio é acidente anunciado.',
      'Pedal baixo, vazamento ou luz de freio acesa: carro não sai para teste nem é entregue rodando. Freio é o sistema que não aceita talvez.',
    ],
    tools: [
      'Paquímetro ou micrômetro para espessura de disco.',
      'Lanterna boa para inspeção de pinça, mangueira e vazamento.',
      'Cavaletes ou elevador com trava, e calço de roda.',
      'Celular para foto da medição ao lado da peça.',
      'Proibido: apoiar o carro só no macaco para tirar roda e inspecionar.',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): cliente reclamava de barulho e já pedia pastilha nova. Na inspeção, a pastilha externa tinha material, mas a interna estava no ferro e o pino guia estava travado. O conserto certo foi pastilha, limpeza e pino livre, com foto da medição. Só a pastilha teria voltado com o mesmo barulho.',
    practice: 'Em um carro no elevador ou cavalete: faça a entrevista de sintoma com um colega, teste o pedal parado, tire uma roda com segurança, inspecione os dois lados da pastilha e meça o disco. Fotografe a medição e escreva a decisão: troca, mantém ou investiga mais.',
    practiceMinutes: 25,
    summary: 'Cada sintoma de freio aponta uma região: ruído, pedal, tremida e puxada têm causas diferentes. Meça pastilha e disco, olhe os dois lados e confira pinça e vazamento. Sintoma orienta, medição decide.',
    glossary: [
      ['Pastilha', 'Peça de atrito que aperta o disco para frear. Gasta com o uso.'],
      ['Disco', 'Peça girando com a roda, apertada pelas pastilhas. Tem espessura mínima no manual.'],
      ['Pinça', 'Conjunto que empurra as pastilhas contra o disco quando você pisa no pedal.'],
      ['Pedal esponjoso', 'Pedal macio e baixo, geralmente por ar ou problema hidráulico no sistema.'],
    ],
  },

  'freios-2': {
    symptoms: [
      ['A luz do freio acendeu e o nível está baixo.', 'Nível baixo é sintoma: pastilha gasta ou vazamento. Completar sem achar a causa esconde o defeito.'],
      ['Tem mancha molhada perto da roda.', 'Possível vazamento em pinça, mangueira ou cilindro. Fluido de freio vaza e a pressão vai junto.'],
      ['O pedal ficou macio depois que o carro esquentou.', 'Fluido velho com água ferve mais fácil e forma vapor: pedal macio no calor é sinal clássico.'],
    ],
    causes: [
      'Pastilha gasta fazendo o nível descer no reservatório, sem vazamento.',
      'Vazamento em mangueira flexível, pinça, cilindro de roda ou conexões.',
      'Fluido velho, escuro e com umidade, fora do prazo do manual.',
      'Mangueira trincada, inchada ou roçando, prestes a romper.',
    ],
    dontSwap: 'Não complete o fluido e entregue como resolvido, e não troque mangueira ou pinça sem provar o vazamento. Nível baixo pede causa: desgaste ou vazamento. Completar é o último passo, não o conserto.',
    tests: [
      [
        'Nível e estado do fluido: com o carro em piso plano, confira nível entre mínimo e máximo e a cor do fluido no reservatório. Anote antes de completar qualquer coisa.',
        'Nível coerente com o desgaste das pastilhas e fluido claro, dentro do prazo do manual.',
        'Nível baixo com pastilha boa: procure vazamento. Fluido escuro ou velho: programe a troca completa, não só completar.',
      ],
      [
        'Procura de vazamento com pressão: um pisa firme no pedal com o carro parado e seguro, outro inspeciona reservatório, cilindro mestre, mangueiras, pinças e rodas por dentro com lanterna.',
        'Nenhum ponto molhado, nenhuma gota formando sob pressão.',
        'Ponto molhado localizado é a causa: repare ou troque o item provado, depois sangria e teste de pedal.',
      ],
      [
        'Mangueiras flexíveis: dobre de leve com a mão e olhe trincas, bolhas, inchaço e roçamento, com a direção virada para os dois lados nas rodas dianteiras.',
        'Mangueira flexível, sem trinca, sem bolha e sem roçar em nada.',
        'Trinca, bolha ou inchaço: troca antes de romper. Mangueira que incha sob pressão também rouba pedal e pode travar a pinça.',
      ],
      [
        'Pedal sob pressão constante: motor ligado, pise firme e segure por alguns segundos sentindo se o pedal desce devagar.',
        'Pedal parado na mesma altura enquanto segura a pressão.',
        'Descendo devagar sem vazamento externo: suspeita de vazamento interno no cilindro mestre. Não entregue; siga o diagnóstico pelo manual.',
      ],
    ],
    mistakes: [
      'Completar fluido sem descobrir por que baixou e apagar a luz como se fosse conserto.',
      'Misturar fluido de especificação errada ou usar fluido de frasco aberto há muito tempo.',
      'Deixar fluido cair na pintura e não lavar na hora: fluido de freio ataca a pintura.',
    ],
    safety: [
      'Fluido de freio é tóxico e irrita pele e olho: luva, óculos e nada de reutilizar fluido drenado. Descarte pelo caminho correto da oficina, nunca no ralo.',
      'Vazamento confirmado ou pedal descendo: carro não roda. Empurre ou reboke até o reparo; freio sem pressão não se testa na rua.',
    ],
    tools: [
      'Lanterna para inspeção sob pressão.',
      'Fluido novo lacrado, na especificação do manual do modelo.',
      'Pano limpo e produto para limpar vazamento sem espalhar sujeira.',
      'Recipiente próprio para fluido velho e descarte correto.',
      'Proibido: completar com fluido qualquer que estiver aberto na prateleira.',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): nível baixo foi completado duas vezes em outro lugar e a luz voltava. Na inspeção sob pressão, a mangueira flexível de uma roda estava molhada na conexão. Trocada a mangueira provada, feita a sangria e o nível parou de baixar.',
    practice: 'Confira nível e cor do fluido, anote, e faça a inspeção sob pressão com um colega no pedal: reservatório, mangueiras e pinças com lanterna. Dobre as mangueiras de leve procurando trinca. Escreva a causa provável do nível encontrado, sem completar nada.',
    practiceMinutes: 20,
    summary: 'Nível baixo é sintoma, não diagnóstico. Pode ser pastilha gasta ou vazamento, e só a inspeção sob pressão separa os dois. Fluido certo, novo e lacrado; completar é o fim do serviço, não o começo.',
    glossary: [
      ['Fluido de freio', 'Líquido que leva a força do pedal até as rodas. Absorve água com o tempo e envelhece.'],
      ['Mangueira flexível', 'Trecho de borracha que leva fluido à pinça e acompanha o movimento da roda.'],
      ['Cilindro mestre', 'Peça acionada pelo pedal que gera a pressão do sistema.'],
      ['Sangria', 'Retirada do ar do sistema hidráulico para o pedal voltar firme.'],
    ],
  },

  'freios-3': {
    symptoms: [
      ['Pastilha no fim e disco riscado.', 'Conjunto gasto junto: trocar só a pastilha em disco ruim gera ruído e desgaste rápido.'],
      ['Freio novo fazendo barulho na primeira semana.', 'Montagem sem limpeza, pino seco, cubo sujo ou pastilha sem assentamento correto.'],
      ['Um lado gastou bem mais que o outro.', 'Pinça ou pino guia travado trabalhando torto: peça nova no mesmo defeito gasta igual.'],
    ],
    causes: [
      'Pastilha e disco no fim da vida, medidos abaixo ou perto do mínimo do manual.',
      'Pino guia seco ou travado e coifa rasgada deixando entrar sujeira.',
      'Cubo com ferrugem ou sujeira fazendo o disco assentar torto.',
      'Êmbolo da pinça preso ou retornando mal, arrastando a pastilha.',
    ],
    dontSwap: 'Não troque só a pastilha se o disco estiver abaixo do mínimo ou muito riscado, e não monte peça nova com pino travado. Troca sem limpar cubo, pinos e apoio é retrabalho marcado.',
    tests: [
      [
        'Antes de desmontar: meça disco e pastilha, fotografe e confira o mínimo no manual. Decida o conjunto com prova, não com pressa.',
        'Decisão registrada: troca pastilha, disco ou os dois, com medição na foto.',
        'Disco abaixo do mínimo com pastilha nova é economia falsa: explique e orce o conjunto certo.',
      ],
      [
        'Antes de recolher: identifique o tipo de pinça. Traseira com freio de estacionamento eletrônico (EPB) exige modo de serviço pelo scanner conforme o modelo, e êmbolo rosqueado gira ao recolher com a ferramenta própria — forçar reto destrói atuador e pinça. Desmontagem com o carro bem apoiado: solte a pinça sem deixar pendurada pela mangueira; apoie com arame ou suporte. Para recolher o êmbolo, abra o sangrador com mangueira para recipiente e deixe o fluido velho sair por ali, em vez de empurrá-lo de volta para o modulador ABS; feche o sangrador ao fim e confira o nível do reservatório, retirando o excesso.',
        'Pinça apoiada sem forçar a mangueira, êmbolo recolhendo suave pelo procedimento do tipo de pinça, sem travar nem rasgar coifa, e fluido velho saindo pelo sangrador.',
        'Êmbolo duro, coifa rasgada ou EPB sem modo de serviço disponível: pare. Pinça precisa de reparo, troca provada ou procedimento do modelo. Forçar na marreta estraga mais.',
      ],
      [
        'Limpeza e movimento: limpe cubo, apoio da pastilha e pinos guia. Confira se os pinos deslizam livres e lubrifique com o produto próprio para freio, pouco e no lugar certo, longe do material de atrito.',
        'Pinos deslizando livres, cubo limpo e plano, sem graxa na pastilha ou no disco.',
        'Pino travado ou coifa rasgada: corrija agora. Graxa no atrito contamina a pastilha e o freio perde eficiência.',
      ],
      [
        'Montagem e prova parado: monte pastilha e disco limpos, aperte parafusos no torque do manual quando houver especificação, monte a roda e pise no pedal várias vezes até firmar, antes de mover o carro.',
        'Pedal firme ainda parado, roda girando sem arrasto forte e sem folga estranha.',
        'Pedal baixo após a troca: não mova o carro. Confira vazamento, nível e necessidade de sangria antes de qualquer teste.',
      ],
    ],
    mistakes: [
      'Deixar a pinça pendurada pela mangueira, forçando a conexão até vazar depois.',
      'Montar disco sobre cubo sujo ou enferrujado: nasce a tremida que volta como garantia.',
      'Sair com o carro sem bombear o pedal até firmar: a primeira pisada vai até o fundo.',
    ],
    safety: [
      '⛔ Parada — elevador: confira capacidade, pontos de apoio do modelo e travas engatadas antes de subir, com área livre embaixo. Nunca trabalhe com o carro só no macaco, e confira o apoio antes de tirar a roda.',
      'Poeira de freio não se sopra com ar comprimido na cara: limpe com produto próprio e pano, com máscara quando houver poeira. E pedal firme confirmado antes de mover o carro.',
    ],
    tools: [
      'Paquímetro ou micrômetro e torquímetro para aperto conforme o manual.',
      'Ferramenta de recolher êmbolo adequada ao tipo de pinça (com giro, se rosqueado) e scanner com modo de serviço, se houver EPB.',
      'Escova de aço, limpa-freios e lubrificante próprio para pinos e apoios.',
      'Suporte ou arame para apoiar a pinça sem forçar a mangueira.',
      'Proibido: marreta no êmbolo, graxa comum em pino e pinça pendurada na mangueira.',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): freio recém-trocado voltou com ruído e tremida leve. Ao abrir, o cubo estava com ferrugem e um pino guia seco. Limpeza do cubo, pino livre e remontagem resolveram sem trocar peça nova de novo. A peça era boa; a montagem é que não era.',
    practice: 'Acompanhe ou execute uma troca completa com supervisão: medição e foto antes, tipo de pinça identificado (EPB/rosqueado/comum), pinça apoiada, êmbolo recolhido pelo procedimento certo com o sangrador aberto para o fluido velho sair, cubo e pinos limpos, montagem com aperto correto e pedal bombeado até firmar ainda parado. Anote cada etapa marcada.',
    practiceMinutes: 40,
    summary: 'Trocar pastilha e disco é metade do serviço; a outra metade é limpeza, pino livre, cubo limpo e pedal firme antes de mover. Meça antes, monte limpo e prove parado. É isso que separa troca de retrabalho.',
    glossary: [
      ['Pino guia', 'Pino onde a pinça desliza para apertar os dois lados por igual. Seco, ele trava.'],
      ['Êmbolo', 'Peça da pinça que empurra a pastilha contra o disco.'],
      ['Cubo', 'Base onde o disco e a roda assentam. Sujo, o disco gira torto.'],
      ['Assentamento', 'Primeiras frenagens suaves que adaptam pastilha nova ao disco.'],
    ],
  },

  'freios-4': {
    symptoms: [
      ['Pedal macio, parece esponja.', 'Ar dentro do sistema hidráulico: ar comprime, fluido não. Pedal esponjoso é ar ou vazamento.'],
      ['Precisa bombear para o freio pegar.', 'Bombear melhora porque comprime o ar ou compensa vazamento: defeito presente, não característica.'],
      ['Depois da troca de peça, o pedal não firmou.', 'Sistema aberto na troca deixou entrar ar, ou a sangria foi feita fora da ordem do manual.'],
    ],
    causes: [
      'Ar entrado ao abrir o sistema, trocar peça ou deixar o reservatório esvaziar.',
      'Sangria incompleta ou fora da sequência indicada no manual do modelo.',
      'Vazamento pequeno sugando ar e perdendo fluido aos poucos.',
      'Fluido velho com vapor formado no calor, amolecendo o pedal.',
    ],
    dontSwap: 'Não troque cilindro mestre nem pinça só porque o pedal está macio. Primeiro sangria correta, com fluido certo e ordem do manual, e prova de vazamento. Peça hidráulica se condena com teste, não com sensação.',
    tests: [
      [
        'Antes de sangrar: confira nível, especificação do fluido no manual e procure vazamento sob pressão. Sangrar sistema vazando é enxugar gelo.',
        'Sem vazamento, reservatório cheio com fluido novo lacrado da especificação certa.',
        'Vazamento achado: repare primeiro. Reservatório que esvazia durante a sangria coloca ar de volta.',
      ],
      [
        'Sangria na ordem do manual: siga a sequência de rodas do modelo, com mangueira transparente no sangrador mergulhada em fluido limpo no recipiente. Um pisa e segura, outro abre e fecha o sangrador, sem soltar o pedal com o sangrador aberto.',
        'Fluido saindo sem bolhas em cada roda, na ordem indicada.',
        'Bolha que não acaba em uma roda: ar entrando por vazamento ou sangrador danificado. Pare e ache a entrada.',
      ],
      [
        'Nível vigiado o tempo todo: complete o reservatório durante o processo para nunca deixar esvaziar, usando só fluido novo da especificação certa.',
        'Nível sempre acima do mínimo durante toda a sangria.',
        'Se esvaziar, o ar entrou pelo começo e a sangria recomeça. Sem atalho aqui.',
      ],
      [
        'Prova do pedal: terminada a sangria, pise firme com motor desligado e depois ligado, segure a pressão e sinta altura e firmeza. Só então teste de rua curto e seguro, com frenagens leves e progressivas.',
        'Pedal alto, firme, sem afundar sob pressão e carro parando reto no teste.',
        'Pedal ainda macio: repita a sangria conferindo ordem e vazamento. Persistindo, investigue cilindro mestre pelo manual, sem entregar assim.',
      ],
    ],
    mistakes: [
      'Soltar o pedal com o sangrador aberto: o sistema suga ar de volta na hora.',
      'Deixar o reservatório esvaziar no meio da sangria e ter que começar tudo de novo.',
      'Sangrar fora da ordem do manual e deixar ar escondido no circuito.',
    ],
    safety: [
      'Carro bem apoiado em cavalete ou elevador durante a sangria, com rodas calçadas quando estiver no chão.',
      'Fluido de freio longe de olho, pele e pintura; luva e óculos. E teste de rua só com pedal firme provado parado, em local seguro.',
    ],
    tools: [
      'Chave de sangrador no tamanho certo, sem espanar a porca.',
      'Mangueira transparente e recipiente com um pouco de fluido limpo.',
      'Fluido novo lacrado, na especificação do manual, em quantidade suficiente.',
      'Ajudante para o pedal ou equipamento de sangria adequado, quando houver.',
      'Proibido: reaproveitar fluido drenado e completar com especificação diferente.',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): após troca de pinça, o pedal ficou esponjoso e já se falava em cilindro mestre. A sangria refeita na ordem do manual, com nível vigiado, tirou ar de duas rodas e o pedal firmou. O cilindro estava bom; faltava sangria completa.',
    practice: 'Com supervisão, faça a sangria completa de um carro: confira vazamento e nível, siga a ordem do manual, mangueira transparente no recipiente, nível sempre vigiado e prova do pedal parado no fim. Anote em qual roda saiu mais ar.',
    practiceMinutes: 35,
    summary: 'Pedal esponjoso é ar, vazamento ou fluido velho, e se resolve com método: sem vazamento, ordem do manual, nível vigiado e prova parado. Sangria bem feita firma o pedal; sangria apressada devolve o carro.',
    glossary: [
      ['Sangrador', 'Parafusinho na pinça ou cilindro por onde o ar e o fluido velho saem.'],
      ['Ordem de sangria', 'Sequência de rodas indicada no manual para tirar o ar por completo.'],
      ['Ar no sistema', 'Bolhas no circuito hidráulico que comprimem e amolecem o pedal.'],
      ['Pedal firme', 'Pedal alto e duro sob pressão, sem afundar: sinal de sistema sem ar.'],
    ],
  },

  'freios-5': {
    symptoms: [
      ['Cadê a pastilha velha que trocaram?', 'Cliente quer ver a prova. Peça velha etiquetada responde sem discussão.'],
      ['Trocaram mesmo ou só cobraram?', 'Sem foto, medição e peça velha, a confiança depende só da palavra. Prova protege os dois lados.'],
      ['E esse disco velho, vai para onde?', 'Peça retirada tem destino: cliente, sucata ou logística reversa, nunca lixo comum sem critério.'],
    ],
    causes: [
      'Peça retirada jogada fora antes da entrega, sem etiqueta nem foto.',
      'Medição não registrada: ninguém prova que a peça estava no fim.',
      'Peças de vários carros misturadas na bancada, sem placa nem data.',
      'Descarte sem destino definido, acumulando peça velha sem controle.',
    ],
    dontSwap: 'Não troque peça de freio sem guardar a velha etiquetada até a entrega, e não descarte antes de o cliente ver ou autorizar. Prova não é desconfiança: é o recibo visual do serviço.',
    tests: [
      [
        'Foto antes de desmontar: pastilha e disco no lugar, com a medição aparecendo quando der. Foto com placa do carro no enquadramento ajuda a identificar depois.',
        'Foto nítida mostrando estado e medição da peça que será trocada.',
        'Sem foto, a decisão fica na palavra. Volte e registre antes de soltar a peça.',
      ],
      [
        'Etiqueta na hora da retirada: placa, data, posição da peça (dianteira esquerda, por exemplo) e serviço feito. Etiquete ao retirar, não no fim do dia.',
        'Cada peça velha identificada e separada por carro.',
        'Peça sem etiqueta vira sucata anônima e não prova nada para ninguém.',
      ],
      [
        'Entrega com a peça velha: mostre o desgaste comparado com a peça nova ou com a medição registrada e explique em frase simples por que trocou.',
        'Cliente vê a prova e entende a troca sem precisar acreditar só na palavra.',
        'Cliente quer levar a peça: entregue. Não quer: registre a autorização de descarte e dê o destino certo.',
      ],
      [
        'Destino registrado: peça velha vai para o cliente, para sucata ou para a fila de logística reversa da oficina, conforme o tipo de peça e a regra local. Anote o destino na ficha.',
        'Nenhuma peça velha sem destino anotado ao fechar o caso.',
        'Acúmulo sem controle vira bagunça e risco. Destino certo também é parte do serviço bem feito.',
      ],
    ],
    mistakes: [
      'Jogar a peça velha no tambor antes da entrega e não ter o que mostrar.',
      'Etiquetar no fim do dia de memória e trocar a peça de um carro pela de outro.',
      'Fotografar só a peça nova montada: prova de troca é a velha medida, não a nova brilhando.',
    ],
    safety: [
      'Peça velha de freio tem poeira e fluido: manuseie com luva, guarde em saco ou caixa e lave as mãos depois. Nada de soprar poeira de freio.',
      'Disco e pastilha velhos são pesados e cortantes nas bordas: caixa firme no chão, longe da passagem, nunca empilhados na bancada alta.',
    ],
    tools: [
      'Etiquetas, caneta e sacos ou caixas para separar por carro.',
      'Celular para foto da medição e da peça retirada.',
      'Paquímetro para registrar a espessura na ficha.',
      'Ficha do caso com campo de destino da peça velha.',
      'Proibido: misturar peça velha de vários carros no mesmo tambor antes da entrega.',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): cliente voltou dias depois duvidando da troca de pastilhas. A oficina mostrou a foto da medição, a pastilha velha etiquetada com placa e data e o registro na ficha. A conversa acabou em minutos, sem desgaste para nenhum lado.',
    practice: 'Em um serviço de freio real ou simulado: fotografe a medição antes, etiquete cada peça ao retirar com placa, data e posição, monte a explicação de entrega em uma frase e registre o destino da peça velha na ficha.',
    practiceMinutes: 15,
    summary: 'Prova fecha o serviço: foto da medição, peça velha etiquetada, explicação simples e destino registrado. Quem prova a troca não discute garantia. Etiqueta na hora da retirada, nunca de memória.',
    glossary: [
      ['Peça velha', 'Peça retirada do carro, guardada etiquetada como prova até a entrega.'],
      ['Etiqueta', 'Identificação com placa, data e posição, feita na hora da retirada.'],
      ['Logística reversa', 'Caminho de volta da peça usada para descarte ou reaproveitamento correto.'],
      ['Ficha do caso', 'Registro do serviço: sintoma, medição, troca, prova e destino da peça.'],
    ],
  },
};
