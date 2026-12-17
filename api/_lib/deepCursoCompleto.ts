/**
 * Conteúdo aprofundado das aulas novas da Universidade OficIA:
 * triagem, motor, câmbio, execução, entrega e gestão.
 * Chaves sem prefixo; courseDeep.ts adiciona `curso:`.
 * Tipo definido localmente para não criar ciclo de importação.
 */
type LessonDeep = {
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

export const DEEP_CURSO_COMPLETO: Record<string, LessonDeep> = {
  'triagem-1': {
    symptoms: [
      ['Cliente diz: o carro falha, mas não sei explicar direito', 'Tradução: falta a condição do defeito. Pergunte se falha frio ou quente, parado ou andando, acelerando ou soltando o pé, com tanque cheio ou baixo. Sem condição, o teste vira chute.'],
      ['Cliente diz: acendeu uma luz e o carro ficou fraco', 'Tradução: pode ser proteção do sistema, o chamado modo de emergência. Anote qual luz, se piscou ou ficou acesa e o que o carro deixou de fazer. Não apague o código antes de ler e registrar.'],
      ['Cliente diz: já troquei vela, filtro e bomba e continua igual', 'Tradução: peça trocada sem teste não é diagnóstico. Liste o que já foi trocado e quando, para não repetir troca e para desconfiar do que nunca foi medido.'],
    ],
    causes: [
      'Relato incompleto: sintoma anotado sem condição, sem desde quando e sem o que já foi mexido.',
      'Código de falha lido como sentença. Código aponta o circuito ou a condição, não prova sozinho qual peça morreu.',
      'Inspeção visual pulada: mangueira solta, conector oxidado, nível baixo e vazamento aparecem antes de qualquer aparelho caro.',
      'Hipótese única travada na cabeça. Quem decide a peça antes do teste só procura prova do próprio palpite.',
    ],
    dontSwap: 'Não troque peça pelo relato nem pelo código sozinho. Primeiro reproduza o defeito ou meça o circuito suspeito. Troca sem teste custa a peça, o tempo e a confiança do cliente quando o defeito volta.',
    tests: [
      ['Reproduza o defeito na condição relatada: mesma temperatura, mesma rotação, mesma situação de uso, com segurança.', 'O defeito aparece e você consegue ligar o sintoma a uma condição clara.', 'Se não aparecer, não condene peça. Registre que não reproduziu, combine com o cliente como observar e o que anotar quando acontecer.'],
      ['Faça a inspeção visual e de níveis antes do scanner: mangueiras, conectores, aterramentos, vazamentos, óleo, água e combustível.', 'Tudo no lugar, sem trinca, sem folga e com níveis dentro do indicado; conferir especificação no manual.', 'Se achar algo solto, quebrado ou baixo, corrija o básico e teste de novo. Defeito simples imita defeito caro.'],
      ['Leia o scanner e salve códigos, dados congelados e parâmetros antes de apagar qualquer coisa.', 'Código registrado com a condição em que foi gravado, como temperatura e rotação daquele momento.', 'Se não houver código, siga pelo sintoma e pela medição. Ausência de código não significa ausência de defeito.'],
      ['Monte o plano de teste em ordem: do mais barato e provável para o mais caro e demorado, um passo por vez.', 'Cada passo tem resultado esperado e decisão clara se não bater.', 'Se um passo condenar uma peça, confirme com uma segunda medição quando der. Uma medição só, mal feita, condena peça boa.'],
    ],
    mistakes: [
      'Anotar a conclusão do cliente no lugar do sintoma. Escreva o que ele sente e, separado, o que ele acha que é.',
      'Apagar códigos para ver se volta, sem salvar nada. Você apaga justamente a pista que o carro guardou.',
      'Começar pelo teste mais caro ou pela desmontagem maior, quando o básico ainda nem foi olhado.',
    ],
    safety: [
      'Teste de rua só com o carro em condição segura de freio, direção e pneu. Se o relato indicar risco, não saia para reproduzir defeito.',
      'Relato e foto do carro são dados do cliente. Guarde junto do serviço e não espalhe em grupo ou rede social; é cuidado de privacidade e LGPD.',
      'Motor ligado em local fechado acumula gás de escape. Ventile o ambiente ou use extrator.',
    ],
    tools: [
      'Scanner de diagnóstico',
      'Multímetro',
      'Lanterna de inspeção',
      'Checklist de triagem, no sistema ou em papel',
      'Câmera do celular para registrar o estado de entrada',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): um carro falha só de manhã, nos primeiros minutos. Em vez de trocar vela e bomba de novo, a triagem registra a condição e agenda o teste com o motor frio. Na manhã seguinte, a falha aparece, a medição aponta queda de alimentação num conector oxidado e a limpeza resolve. O plano certo nasceu do relato bem feito, não da peça trocada.',
    practice: 'Pegue três relatos reais ou inventados para treino. Para cada um, escreva sintoma, condição, desde quando e o que já foi trocado. Depois monte três hipóteses em ordem, da mais barata para a mais cara, e o primeiro teste de cada uma, com resultado esperado. Mostre para um colega e veja se ele entende o plano sem você explicar.',
    practiceMinutes: 25,
    summary: 'Triagem boa transforma relato solto em plano de teste: sintoma com condição, inspeção básica, código salvo e hipóteses ordenadas do barato para o caro. Quem pula a triagem troca peça no escuro e paga duas vezes, em dinheiro e em confiança.',
    glossary: [
      ['Triagem', 'Primeira organização do defeito: ouvir, registrar e decidir o que testar primeiro.'],
      ['Reproduzir o defeito', 'Fazer o problema acontecer na oficina, na mesma condição que o cliente relatou.'],
      ['Dados congelados', 'Foto dos parâmetros do motor no momento em que o código de falha foi gravado.'],
      ['Hipótese', 'Explicação possível do defeito, que ainda precisa de teste para virar certeza.'],
    ],
  },

  'triagem-2': {
    symptoms: [
      ['Cliente diz: preciso do carro hoje, de qualquer jeito', 'Tradução: prazo virou parte do serviço. Antes de prometer, confirme diagnóstico, peça disponível e tempo de bancada. Promessa sem peça na mão é discussão marcada.'],
      ['Cliente diz: quanto fica, mais ou menos?', 'Tradução: ele quer um número, mas o defeito ainda não foi provado. Separe orçamento de diagnóstico do orçamento de reparo, e deixe o teto autorizado por escrito.'],
      ['Cliente diz: pode mexer, depois a gente vê o preço', 'Tradução: autorização vaga é risco para os dois lados. Combine até onde pode ir sem nova aprovação e registre o aceite.'],
    ],
    causes: [
      'Tratar todo carro na mesma fila, sem separar risco de segurança, carro parado e defeito que pode esperar.',
      'Prometer prazo antes de confirmar peça, fornecedor e tempo real de diagnóstico.',
      'Misturar diagnóstico com reparo num preço só. Se a peça não for a culpada, o cliente acha que pagou à toa.',
      'Começar serviço caro sem teto autorizado e sem registrar quem aprovou o quê.',
    ],
    dontSwap: 'Não prometa preço fechado nem prazo fechado antes do teste. O que se vende primeiro é o diagnóstico, com valor e tempo combinados. Reparo só entra depois da causa provada e do orçamento aprovado.',
    tests: [
      ['Classifique a prioridade: segurança primeiro, depois carro que não anda, depois defeito que piora com o uso, por último conforto e estética.', 'Cada carro da fila tem um motivo claro para estar naquela posição.', 'Se surgir risco de segurança no meio do caminho, pare, avise o cliente e reordene a fila registrando o motivo.'],
      ['Confirme peça e prazo com o fornecedor antes de prometer a entrega: código da peça, disponibilidade e tempo de chegada.', 'Peça certa confirmada ou prazo de chegada anotado com nome de quem informou.', 'Se a peça não estiver disponível, ofereça data real ou alternativa aprovada pelo cliente. Não prometa torcendo para chegar.'],
      ['Monte o orçamento em duas partes: diagnóstico, com valor e o que ele cobre; reparo, só depois da causa provada, com peça, mão de obra e prazo.', 'Cliente entende o que paga agora e o que só paga se aprovar o reparo.', 'Se o diagnóstico mostrar causa diferente da imaginada, monte orçamento novo. Não emende valor por cima do combinado.'],
      ['Registre o teto autorizado e peça aceite claro antes de desmontar ou encomendar peça.', 'Aceite guardado junto do serviço, com valor, prazo estimado e condição combinada.', 'Se o serviço passar do teto, pare e peça nova aprovação. Passar do combinado sem avisar quebra a confiança mesmo com o serviço certo.'],
    ],
    mistakes: [
      'Dar preço de reparo pelo telefone, sem ver o carro. O cliente guarda o número e cobra depois.',
      'Aceitar todo serviço urgente e atrasar todos. Fila sem prioridade vira promessa quebrada em série.',
      'Encomendar peça cara sem sinal ou aceite registrado, e ficar com a peça encalhada se o cliente desistir.',
    ],
    safety: [
      'Carro com defeito de freio, direção ou pneu não deve ser liberado como se fosse defeito comum. Avise o risco por escrito e registre o aviso.',
      'Orçamento e aceite guardam dados e valores do cliente. Mantenha no registro do serviço, sem expor em grupo ou rede social; é cuidado de privacidade e LGPD.',
      'Sinal e pagamento antecipado precisam de registro claro: valor, forma e a que serviço se refere. Dinheiro sem registro vira desentendimento.',
    ],
    tools: [
      'Agenda ou quadro de fila da oficina',
      'Tabela de tempos e preços de diagnóstico',
      'Contato de fornecedores para confirmar peça e prazo',
      'Modelo de orçamento com teto autorizado',
      'Sistema ou caderno de registro de aceite',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): dois carros chegam no mesmo dia, um com luz de freio acesa e pedal baixo, outro com barulho leve de acabamento. A triagem coloca o freio na frente, avisa o segundo cliente do prazo real e combina só o diagnóstico do primeiro. No fim do dia, um carro seguro sai pronto e o outro cliente, avisado com honestidade, espera sem reclamar.',
    practice: 'Monte uma fila fictícia com cinco carros: um com risco de segurança, um que não pega, um que falha às vezes, um de revisão e um de estética. Ordene a fila, escreva o motivo de cada posição e o que você diria a cada cliente sobre prazo e orçamento de diagnóstico. Depois troque com um colega e critique as promessas.',
    practiceMinutes: 20,
    summary: 'Prioridade se decide por segurança e urgência real, prazo só se promete com peça confirmada e orçamento se separa em diagnóstico e reparo, com teto autorizado e aceite registrado. Isso protege o cliente, a oficina e a agenda do dia.',
    glossary: [
      ['Orçamento de diagnóstico', 'Valor combinado para testar e achar a causa, antes de falar em reparo.'],
      ['Teto autorizado', 'Limite de valor que o cliente aprovou sem precisar de nova ligação.'],
      ['Prioridade', 'Ordem da fila decidida por segurança, urgência e prazo combinado.'],
      ['Aceite registrado', 'Aprovação do cliente guardada junto do serviço, com valor e condição.'],
    ],
  },

  'motor-1': {
    symptoms: [
      ['Cliente diz: sai fumaça azul quando acelero', 'Tradução: fumaça azulada costuma indicar óleo queimando na câmara. Anote se é na partida, acelerando ou soltando o pé, e confira nível e consumo de óleo antes de condenar o motor.'],
      ['Cliente diz: o motor bate e perdeu força', 'Tradução: batida pode ser de parte interna, de ignição ou de acessório. Não acelere para ouvir melhor sem antes conferir nível e pressão de óleo; batida com falta de lubrificação destrói rápido.'],
      ['Cliente diz: baixa água e sai fumaça branca pelo escape', 'Tradução: vapor branco constante com perda de líquido pode indicar líquido entrando na câmara, como junta de cabeçote. Diferencie do vapor leve da manhã fria, que some ao aquecer.'],
    ],
    causes: [
      'Respiro do motor ou válvula de ventilação do cárter entupida, empurrando óleo para a admissão. Barato de conferir, imita motor cansado.',
      'Vela, bobina ou injetor falhando num cilindro, gerando falha, fumaça preta de mistura rica e perda de força.',
      'Retentores de válvula ou anéis gastos, deixando óleo passar para a câmara, com consumo e fumaça azul.',
      'Junta de cabeçote ou trinca, misturando líquido de arrefecimento, óleo e compressão entre cilindros.',
    ],
    dontSwap: 'Não abra o motor nem condene anéis ou cabeçote só pela cor da fumaça ou pelo barulho. Fumaça orienta, quem condena é medição: compressão, vazamento de cilindro e inspeção das velas. Abrir sem medir transforma diagnóstico em aposta cara.',
    tests: [
      ['Inspecione velas, níveis e respiro do motor, e observe a fumaça em três situações: partida, aceleração e desaceleração.', 'Velas com leitura parecida entre cilindros e sem óleo encharcando uma só; níveis dentro do indicado, conferir no manual.', 'Vela encharcada de óleo ou muito diferente das outras aponta o cilindro doente. Siga a medição nele e nos vizinhos para comparar.'],
      ['Meça a compressão de todos os cilindros, com motor na condição indicada e borboleta aberta, conforme o procedimento do manual.', 'Valores próximos entre cilindros e dentro da faixa do manual daquele motor.', 'Cilindro baixo pede o teste seguinte. Compressão baixa sozinha não diz se o vazamento é anel, válvula ou junta.'],
      ['Repita a compressão do cilindro baixo com um pouco de óleo na câmara, o chamado teste molhado.', 'Se a compressão subir bastante, a suspeita vai para anéis e parede do cilindro.', 'Se quase não subir, a suspeita vai para válvulas ou junta. Confirme com o teste de vazamento antes de abrir.'],
      ['Faça o teste de vazamento de cilindro (leak-down) do jeito válido: cilindro testado no PMS de compressão (ponto morto superior, válvulas fechadas), virabrequim travado para o ar não girar o motor, ar comprimido regulado aplicado e leitura do percentual de vazamento; escute onde o ar escapa: admissão, escape, respiro do óleo ou reservatório de água. Fora do PMS de compressão o teste não vale.', 'Percentual de vazamento pequeno e parecido entre cilindros, dentro do aceitável para aquele motor; conferir referência no manual.', 'Ar no escape indica válvula de escape; na admissão, válvula de admissão; no respiro, anéis; borbulhando na água, junta ou trinca. Cada caminho manda um reparo diferente.'],
    ],
    mistakes: [
      'Medir compressão com bateria fraca ou borboleta fechada e condenar motor bom com número errado.',
      'Comparar o valor medido com número decorado de outro motor. Especificação é do modelo; conferir no manual.',
      'Acelerar motor batendo para mostrar o barulho ao cliente, agravando o dano a cada acelerada.',
    ],
    safety: [
      'Motor quente queima e o sistema de arrefecimento guarda pressão. Não abra tampa de reservatório com motor quente.',
      'Ao medir compressão, desative ignição e injeção conforme o manual, para o motor não pegar nem jogar combustível.',
      'Escape em local fechado acumula gás tóxico. Ventile ou use extrator, principalmente em teste com motor ligado.',
    ],
    tools: [
      'Medidor de compressão',
      'Testador de vazamento de cilindro',
      'Scanner de diagnóstico',
      'Estetoscópio mecânico ou chave longa para escutar ruído',
      'Boroscópio para olhar dentro do cilindro, quando disponível',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): um carro chega com fumaça azul e orçamento de retífica já dado por outra oficina. A inspeção mostra respiro entupido e velas uniformes; a compressão vem pareja entre cilindros. Limpando o respiro e trocando a válvula de ventilação, a fumaça some. A medição evitou abrir um motor que não precisava.',
    practice: 'Num motor de treino ou num carro com permissão, faça a leitura das velas e anote cilindro por cilindro. Depois meça a compressão de todos, anote os valores lado a lado e, no cilindro que destoar, faça o leak-down com ele no PMS de compressão e o virabrequim travado, anotando o percentual de vazamento e por onde o ar escapa. Escreva a conclusão e compare com a de um colega antes de qualquer desmontagem.',
    practiceMinutes: 30,
    summary: 'Fumaça, ruído e perda de força são pistas, não sentença. Inspeção de velas e respiro, compressão comparada entre cilindros e teste de vazamento dizem onde o motor perde vedação, e só então se fala em abrir.',
    glossary: [
      ['Compressão', 'Pressão que o cilindro gera ao comprimir a mistura; baixa indica perda de vedação.'],
      ['Teste de vazamento', 'Ar comprimido dentro do cilindro parado para descobrir por onde a vedação escapa.'],
      ['Respiro do motor', 'Passagem que alivia a pressão interna do cárter; entupido, empurra óleo para onde não deve.'],
      ['Fumaça azul', 'Sinal clássico de óleo queimando na câmara de combustão.'],
    ],
  },

  'motor-2': {
    symptoms: [
      ['Cliente diz: acende a luz do óleo quando esquenta', 'Tradução: pode ser nível baixo, óleo errado ou gasto, sensor mentindo ou pressão de verdade caindo. Luz de óleo acesa com motor ligado é pare e confira, não é continue andando.'],
      ['Cliente diz: o ponteiro da temperatura sobe na subida', 'Tradução: o sistema de arrefecimento não está dando conta da carga. Anote se sobe parado, andando ou só com ar-condicionado, e se a ventoinha arma.'],
      ['Cliente diz: depois da troca da correia o carro ficou fraco', 'Tradução: desconfie do sincronismo. Um dente fora do ponto muda o comportamento do motor inteiro e, em motor de interferência, pode entortar válvula.'],
    ],
    causes: [
      'Nível baixo, óleo fora da especificação ou vencido, e filtro saturado, derrubando a pressão de lubrificação.',
      'Tampa do reservatório sem vedar, termostática travada ou ventoinha que não arma, fazendo a temperatura subir.',
      'Bomba de óleo gasta, pescador entupido ou folga interna grande, com pressão baixa mesmo com óleo certo.',
      'Correia ou corrente fora do ponto, tensionador cansado ou marca de sincronismo lida errada na montagem.',
    ],
    dontSwap: 'Não troque bomba de óleo, termostática ou sensor no palpite, e nunca rode com luz de óleo acesa para ver se apaga. Pressão de óleo e temperatura se medem com instrumento; sincronismo se confere nas marcas do manual. Peça trocada sem medição pode esconder o defeito real até o motor travar.',
    tests: [
      ['Confira nível, estado e especificação do óleo e do líquido de arrefecimento, com motor frio e carro nivelado.', 'Níveis nas marcas e fluidos com aspecto normal; especificação conforme o manual do modelo.', 'Nível baixo pede achar o vazamento ou o consumo antes de só completar. Completar sem causa é adiar o defeito.'],
      ['Meça a pressão de óleo com manômetro no lugar do sensor, com motor quente, em marcha lenta e na rotação indicada.', 'Pressão dentro da faixa do manual nas duas condições.', 'Pressão baixa confirmada no manômetro é defeito real de lubrificação: investigue pescador, bomba e folgas. Se o manômetro marcar bem, o defeito é sensor ou chicote.'],
      ['Teste o arrefecimento: pressão do sistema com bomba de teste, abertura da termostática e acionamento da ventoinha acompanhando a temperatura no scanner.', 'Sistema segura pressão sem cair, termostática abre na temperatura do manual e ventoinha arma e desarma no ponto certo.', 'Pressão caindo indica vazamento; temperatura subindo sem ventoinha indica comando elétrico; ventoinha armada e temperatura subindo indica circulação ou troca de calor deficiente.'],
      ['Confira o sincronismo pelas marcas de referência do virabrequim e do comando, girando o motor à mão no sentido correto.', 'Marcas alinhadas ao mesmo tempo, conforme o desenho do manual daquele motor.', 'Marca fora do ponto: corrija e gire à mão duas voltas conferindo de novo antes de dar partida. Em motor de interferência, partida fora do ponto pode danificar válvulas.'],
    ],
    mistakes: [
      'Confiar só na luz do painel ou só no sensor, sem manômetro. Luz apagada não prova pressão boa e luz acesa não prova bomba ruim.',
      'Trocar a termostática e entregar sem testar ventoinha, tampa e vazamento. Temperatura alta raramente tem uma causa só conferida.',
      'Montar correia contando dentes de memória, sem alinhar as marcas e sem girar à mão para conferir.',
    ],
    safety: [
      'Nunca abra a tampa do reservatório com motor quente: o líquido sob pressão pode jorrar e queimar gravemente.',
      'Correia e ventoinha podem partir ou armar de surpresa. Mantenha mãos, roupa e cabelo longe de partes móveis.',
      'Óleo e líquido de arrefecimento usados são resíduo contaminante. Recolha em recipiente fechado e destine corretamente, nunca no ralo ou no chão.',
    ],
    tools: [
      'Manômetro de pressão de óleo',
      'Bomba de teste de pressão do arrefecimento',
      'Scanner para acompanhar temperatura e ventoinha',
      'Torquímetro para apertos do sincronismo',
      'Lanterna e espelho de inspeção para marcas e vazamentos',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): um carro acende a luz do óleo só quente, em marcha lenta. Em vez de trocar a bomba direto, a oficina mede com manômetro e a pressão vem dentro do manual; o defeito era o sensor. Outro carro, com o mesmo sintoma, mede pressão baixa de verdade e o pescador está entupido de borra. Mesmo sintoma, reparos opostos: quem decide é o manômetro.',
    practice: 'Num carro com permissão, confira níveis a frio e anote. Com o scanner, acompanhe a temperatura subindo e registre quando a termostática abre e quando a ventoinha arma, comparando com o manual. Escreva o que você concluiria se a temperatura passasse do ponto sem a ventoinha armar.',
    practiceMinutes: 25,
    summary: 'Lubrificação se prova com manômetro, arrefecimento com teste de pressão e temperatura acompanhada, e sincronismo com marcas conferidas à mão. Luz de painel orienta; instrumento decide.',
    glossary: [
      ['Pressão de óleo', 'Força com que o óleo circula para lubrificar o motor; baixa demais destrói peças.'],
      ['Pescador', 'Tubo com tela dentro do cárter que capta o óleo para a bomba; entupido, falta óleo.'],
      ['Termostática', 'Válvula que controla a passagem do líquido para o radiador conforme a temperatura.'],
      ['Sincronismo', 'Alinhamento entre virabrequim e comando de válvulas; fora do ponto, o motor perde força ou quebra.'],
    ],
  },

  'cambio-1': {
    symptoms: [
      ['Cliente diz: acelero, o giro sobe e o carro não anda junto', 'Tradução: embreagem patinando, ou seja, o disco não está grudando por completo. Anote se acontece mais em marcha alta e subida, onde o esforço é maior.'],
      ['Cliente diz: arranha para engatar a ré e a primeira', 'Tradução: a embreagem pode não estar soltando por completo, ou há desgaste de sincronizador. Arranhar com motor desligado conta uma história; só com motor ligado, conta outra.'],
      ['Cliente diz: faz barulho quando piso na embreagem', 'Tradução: ruído que nasce ao pisar aponta para rolamento de encosto trabalhando sob carga. Ruído que some ao pisar aponta mais para o câmbio girando solto.'],
    ],
    causes: [
      'Cabo desregulado, atuador hidráulico com ar ou vazamento, e pedal sem curso completo, impedindo a embreagem de soltar ou de grudar direito.',
      'Trambulador, buchas e articulações com folga, deixando a marcha mal engatada e arranhando.',
      'Disco gasto, contaminado de óleo por retentor vazando, ou platô cansado, fazendo a embreagem patinar.',
      'Óleo do câmbio baixo, errado ou vencido, e sincronizador gasto, dificultando o engate de uma marcha específica.',
    ],
    dontSwap: 'Não troque o kit de embreagem sem antes testar cabo ou hidráulica, curso do pedal e trambulador. Muita embreagem nova já foi condenada por atuador com ar. E não abra o câmbio por arranhado sem separar defeito de embreagem de defeito de sincronizador.',
    tests: [
      ['Confira curso e folga do pedal e o acionamento: cabo regulado ou hidráulica sem vazamento e sem ar, conforme o sistema do modelo.', 'Pedal com curso completo e folga dentro do manual; acionamento firme, sem afundar devagar.', 'Pedal mole, afundando ou sem curso pede sangria, regulagem ou reparo do atuador antes de condenar disco.'],
      ['Teste o engate com motor desligado e depois ligado, parado, em todas as marchas.', 'Engata macio nos dois casos, sem arranhar e sem precisar forçar a alavanca.', 'Engata desligado e arranha ligado: a embreagem não solta por completo. Arranha numa marcha só nos dois casos: desconfie de sincronizador ou trambulador.'],
      ['Faça o teste de patinagem com segurança, em local adequado: marcha alta, aceleração firme e observação do giro contra a velocidade.', 'Giro e velocidade sobem juntos, sem o giro disparar sozinho.', 'Giro sobe e velocidade não acompanha: embreagem patinando. Antes de trocar, procure óleo contaminando o disco e confirme o acionamento.'],
      ['Inspecione vazamentos, nível e estado do óleo do câmbio e folgas do trambulador, com o carro elevado e apoiado com segurança.', 'Sem vazamento ativo, óleo no nível e na especificação do manual, articulações sem folga exagerada.', 'Óleo baixo ou errado se corrige e se testa de novo antes de abrir câmbio. Folga no trambulador se resolve fora da caixa.'],
    ],
    mistakes: [
      'Trocar só o disco e manter platô, rolamento e retentor velhos, pagando a mesma mão de obra duas vezes em pouco tempo.',
      'Montar disco ao contrário ou sem alinhar, e descobrir só com o câmbio já no lugar.',
      'Regular cabo apertando demais para a embreagem ficar alta, deixando o disco patinando e queimando em semanas.',
    ],
    safety: [
      'Carro elevado só com cavaletes ou elevador travado, nunca só no macaco. Câmbio é pesado: use suporte adequado na retirada.',
      'Teste de patinagem em local seguro e permitido, sem manobra arriscada no trânsito.',
      'Óleo de câmbio usado é resíduo contaminante: recolha em recipiente fechado e destine corretamente.',
    ],
    tools: [
      'Elevador ou cavaletes com travas',
      'Suporte de câmbio ou macaco de transmissão',
      'Centralizador de disco de embreagem',
      'Torquímetro para platô e volante',
      'Lanterna para inspeção de vazamento e trambulador',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): um carro arranha a ré e a primeira, e o cliente já chega pedindo troca de embreagem. O teste mostra engate macio com motor desligado e arranhado com motor ligado; o pedal está mole e o atuador vaza. Trocado o atuador e feita a sangria, o engate volta ao normal sem abrir o câmbio. O teste separou hidráulica de disco.',
    practice: 'Num carro com permissão, confira curso e folga do pedal e teste o engate desligado e ligado, anotando marcha por marcha. Depois inspecione o trambulador procurando folga e escreva sua conclusão: o problema parece de acionamento, de disco ou de dentro do câmbio, e qual teste prova isso.',
    practiceMinutes: 20,
    summary: 'Embreagem se diagnostica pelo acionamento, pelo engate desligado e ligado e pelo teste de patinagem, antes de qualquer troca. Separar cabo, hidráulica, disco e sincronizador evita abrir câmbio à toa.',
    glossary: [
      ['Patinar', 'Disco escorregando sem transmitir toda a força; o giro sobe e o carro não acompanha.'],
      ['Rolamento de encosto', 'Peça que empurra o platô quando você pisa no pedal; gasto, faz ruído ao pisar.'],
      ['Sincronizador', 'Mecanismo que iguala a rotação das engrenagens para a marcha engatar sem arranhar.'],
      ['Trambulador', 'Conjunto de cabos ou hastes que liga a alavanca ao câmbio.'],
    ],
  },

  'cambio-2': {
    symptoms: [
      ['Cliente diz: dá um tranco quando engata o D', 'Tradução: pode ser coxim, pressão de linha alta, adaptação perdida ou desgaste interno. Anote se o tranco é frio ou quente e se também acontece nas trocas andando.'],
      ['Cliente diz: demora para andar depois que engato', 'Tradução: engate atrasado aponta nível ou pressão de fluido, vedação interna ou comando de solenoide. Não acelere forte para o carro sair no tranco.'],
      ['Cliente diz: acendeu luz e o carro só anda numa marcha', 'Tradução: modo de emergência do câmbio, que trava numa marcha para proteger o conjunto. O código gravado é a primeira pista; apagar sem ler é jogar a pista fora.'],
    ],
    causes: [
      'Nível de fluido baixo ou alto, fluido errado ou muito degradado, alterando pressão e atrito das embreagens internas.',
      'Bateria fraca, aterramento ruim ou conector oxidado, bagunçando o comando eletrônico e os solenoides.',
      'Solenoide travado ou chicote com defeito, impedindo a pressão certa chegar à embreagem certa.',
      'Desgaste interno de embreagens, conversor de torque ou, no CVT, correia e polias, com patinagem e contaminação do fluido.',
    ],
    dontSwap: 'Não troque fluido por um genérico qualquer, não faça troca completa sem diagnóstico e não condene corpo de válvulas ou câmbio inteiro sem testar alimentação, códigos e pressão. Fluido de câmbio automático e CVT tem especificação própria; conferir no manual. Fluido errado cria o defeito que você foi chamado para resolver.',
    tests: [
      ['Leia o scanner do câmbio: códigos, temperatura do fluido, marchas comandadas e reais, e salve tudo antes de apagar.', 'Sem código ativo e marcha real acompanhando a comandada, sem patinagem registrada.', 'Código de solenoide ou de relação de marcha manda testar circuito e pressão antes de abrir qualquer coisa.'],
      ['Confira nível e estado do fluido pelo procedimento do modelo, na temperatura indicada, pois muitos câmbios medem nível só quente e com motor ligado.', 'Nível dentro da faixa do procedimento e fluido sem cheiro forte de queimado nem partículas grandes.', 'Nível fora do ponto se corrige com fluido da especificação do manual e se testa de novo. Partícula metálica grande aponta desgaste interno.'],
      ['Meça a pressão de linha com manômetro na tomada indicada, nas condições do manual, comparando com a tabela daquele câmbio.', 'Pressão dentro da faixa em D, R e nas trocas, sem queda brusca.', 'Pressão baixa geral aponta bomba, nível ou vedação; pressão certa com defeito numa marcha aponta circuito daquela embreagem ou seu solenoide.'],
      ['Teste solenoides por comando no scanner e por resistência e alimentação no conector, conforme os valores do manual.', 'Solenoide responde ao comando, com resistência e alimentação dentro do especificado.', 'Sem alimentação, o defeito é chicote, fusível ou módulo. Com alimentação e sem resposta, o defeito é o solenoide. Só então se fala em abrir.'],
    ],
    mistakes: [
      'Completar ou trocar fluido sem saber a especificação, misturando produtos e mudando o atrito interno.',
      'Medir nível a frio num câmbio que exige temperatura certa, e deixar o nível errado achando que conferiu.',
      'Apagar códigos e resetar adaptações sem corrigir a causa, mascarando o defeito por alguns dias.',
    ],
    safety: [
      'Fluido quente queima e o câmbio guarda pressão. Espere a temperatura indicada e use proteção nos olhos e nas mãos.',
      'Teste de engate e pressão com freio acionado, rodas calçadas e ninguém na frente ou atrás do carro.',
      'Fluido usado é resíduo contaminante: recolha, armazene fechado e destine corretamente, nunca no ralo.',
    ],
    tools: [
      'Scanner com acesso ao módulo do câmbio',
      'Manômetro de pressão de câmbio com adaptadores',
      'Multímetro para solenoides e alimentação',
      'Termômetro ou leitura de temperatura pelo scanner',
      'Recipiente limpo para amostra do fluido',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): um automático entra com tranco e modo de emergência, e o cliente teme troca do câmbio. O scanner aponta circuito de um solenoide; a medição no conector mostra alimentação caindo por aterramento oxidado. Limpo o aterramento e refeito o teste de pressão, o câmbio volta a trocar macio. O defeito era elétrico, não interno.',
    practice: 'Num carro com permissão ou em material de treino, leia os dados do câmbio no scanner e anote temperatura, marcha comandada e real. Depois escreva o procedimento correto de nível daquele modelo consultando o manual, passo a passo, e o que aconteceria se o nível fosse medido a frio.',
    practiceMinutes: 25,
    summary: 'Câmbio automático e CVT se diagnostica por código salvo, fluido na especificação e no nível certo, pressão medida e solenoide testado. Só depois dessa fila se fala em abrir ou trocar conjunto.',
    glossary: [
      ['Solenoide', 'Válvula elétrica que comanda a pressão do fluido para aplicar embreagens e trocas.'],
      ['Pressão de linha', 'Pressão principal do fluido que o câmbio usa para aplicar suas embreagens.'],
      ['Conversor de torque', 'Peça que liga motor e câmbio automático pelo fluido, no lugar da embreagem comum.'],
      ['CVT', 'Câmbio de variação contínua, com correia e polias em vez de marchas fixas.'],
    ],
  },

  'exec-1': {
    symptoms: [
      ['Cliente diz: voltou o mesmo defeito uma semana depois', 'Tradução: retrabalho. Pode ser diagnóstico errado, peça defeituosa ou montagem sem conferência. Registre a volta ligada ao serviço original, sem culpar o cliente de saída.'],
      ['Cliente diz: ficou um parafuso sobrando no porta-malas', 'Tradução: controle de qualidade falhou. Parafuso sobrando pode ser de acabamento ou de peça de segurança; trate como defeito até provar o contrário.'],
      ['Cliente diz: o carro saiu daqui com outra luz acesa', 'Tradução: faltou teste final e conferência de painel antes da entrega. Luz nova na entrega vira desconfiança sobre todo o serviço.'],
    ],
    causes: [
      'Serviço sem dono claro: todo mundo mexe, ninguém responde pelo resultado final daquele carro.',
      'Peça conferida só depois de desmontar, descobrindo código errado com o carro já aberto no elevador.',
      'Aperto no sentimento, sem torquímetro nem sequência, em peça que exige torque especificado.',
      'Entrega sem teste de função e sem volta de conferência, pulando a última chance de achar o erro dentro da oficina.',
    ],
    dontSwap: 'Não pule o controle de qualidade por pressa e não entregue carro sem teste final. Pressa na entrega transforma erro pequeno, que se corrige em minutos na bancada, em retrabalho, garantia e cliente perdido.',
    tests: [
      ['Antes de desmontar, confira a peça nova contra a antiga e contra o código do catálogo: lado, conector, medida e aplicação.', 'Peça idêntica na função e no encaixe, pronta para montar sem adaptação improvisada.', 'Peça diferente: pare antes de abrir o carro e troque com o fornecedor. Desmontar primeiro e descobrir depois trava o elevador.'],
      ['Monte seguindo torque e sequência do manual nas peças que exigem, marcando o que já foi apertado.', 'Todos os apertos conferidos e marcados, sem parafuso sobrando na bandeja.', 'Sobrou parafuso ou faltou aperto: reabra a conferência daquele conjunto antes de fechar acabamento.'],
      ['Teste a função do sistema reparado parado: luzes do painel, vazamento, ruído, nível e funcionamento completo.', 'Sistema funcionando, sem vazamento e sem luz de falha acesa.', 'Algo fora do esperado volta para a bancada na hora, com o defeito registrado. Não entregue para o cliente testar por você.'],
      ['Faça a volta de teste em condição parecida com a do relato e reconfira vazamento e nível na volta.', 'Defeito original não aparece e nada vazou, soltou ou acendeu no caminho.', 'Defeito voltou no teste: o carro não está pronto. Registre o que aconteceu e reabra o diagnóstico, não a desculpa.'],
    ],
    mistakes: [
      'Misturar parafuso de vários conjuntos na mesma bandeja e montar com o que couber.',
      'Assinar a conferência sem olhar, só para fechar o papel. Checklist assinado sem teste é pior que nenhum.',
      'Esconder erro pequeno achado no teste final, torcendo para o cliente não perceber.',
    ],
    safety: [
      'Elevador travado, cavalete quando indicado e área livre embaixo do carro. Controle de qualidade também é segurança de quem trabalha.',
      'Foto de prova do serviço não deve expor placa, rosto ou documento do cliente em rede social; é cuidado de privacidade e LGPD.',
      'Volta de teste com cinto, em trajeto seguro e respeitando o trânsito. Teste não é corrida.',
    ],
    tools: [
      'Ordem de serviço com setor e responsável definidos',
      'Checklist de montagem e de teste final',
      'Torquímetro calibrado',
      'Bandejas separadas por conjunto desmontado',
      'Scanner para conferência final de falhas',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): numa troca de freio, o teste final parado mostra pedal mais baixo que o normal. Em vez de entregar, o mecânico reabre a conferência e acha uma sangria incompleta. Dez minutos depois o pedal está firme. O controle de qualidade achou dentro da oficina o que o cliente acharia na primeira esquina.',
    practice: 'Escolha um serviço simples e monte o checklist dele em três blocos: antes de desmontar, montagem e teste final. Execute seguindo o papel, marcando cada item só depois de conferir de verdade. No fim, anote o que o checklist pegou que a memória teria deixado passar.',
    practiceMinutes: 20,
    summary: 'Execução por setores com dono, peça conferida antes de desmontar, torque do manual e teste final parado e andando. Controle de qualidade é a última chance de corrigir barato, ainda dentro da oficina.',
    glossary: [
      ['Controle de qualidade', 'Conferência planejada do serviço antes da entrega, com teste de função.'],
      ['Retrabalho', 'Serviço que volta para refazer por erro de diagnóstico, peça ou montagem.'],
      ['Torque', 'Força de aperto especificada para um parafuso; conferir no manual do modelo.'],
      ['Ordem de serviço', 'Registro do que foi combinado, executado, testado e entregue naquele carro.'],
    ],
  },

  'exec-2': {
    symptoms: [
      ['Cliente diz: pode ficar com a peça velha, não quero isso em casa', 'Tradução: a peça velha virou responsabilidade da oficina. Ela precisa de destino registrado, não de canto de pátio nem de lixo comum.'],
      ['Cliente diz: a bateria velha vale algum desconto?', 'Tradução: muitas peças têm crédito na devolução, como bateria e casco remanufaturável. Só prometa crédito depois de confirmar valor e condição com o fornecedor.'],
      ['Cliente diz: joga esse óleo fora em qualquer lugar', 'Tradução: óleo usado é resíduo contaminante e tem coleta própria. Jogar no ralo ou no terreno é crime ambiental e risco para a oficina.'],
    ],
    causes: [
      'Peça velha sem etiqueta, misturada no pátio, sem saber de qual carro saiu nem qual o destino dela.',
      'Crédito prometido ao cliente sem confirmar com o fornecedor se aquela peça entra na devolução e por quanto.',
      'Óleo, fluido e filtro usados guardados em recipiente aberto, vazando e contaminando o piso e o solo.',
      'Saída de sucata e catalisador sem registro, sem comprovante de quem levou e para onde foi.',
    ],
    dontSwap: 'Não jogue peça velha, óleo ou bateria no lixo comum e não venda sucata sem registro. Também não prometa crédito de devolução sem confirmar antes. Destino errado custa multa, contamina e ainda pode virar acusação de peça trocada sem prova.',
    tests: [
      ['Identifique o tipo de resíduo ou peça: bateria, pneu, óleo e filtro, casco remanufaturável, catalisador, sucata ou eletrônico.', 'Cada item separado por tipo, em local próprio, longe de ralo e de área de cliente.', 'Item misturado se separa na hora. Mistura de resíduo contamina o lote inteiro e pode impedir a coleta.'],
      ['Etiquete a peça velha com placa ou número do serviço, data e destino previsto, e fotografe junto do registro.', 'Peça rastreável: dá para provar de qual carro saiu e para onde vai.', 'Peça sem etiqueta volta para identificação antes de sair. Sem rastreio, não há prova nem crédito.'],
      ['Confirme com o fornecedor ou coletor: aceita a peça, qual o crédito, qual o prazo e que documento ele entrega.', 'Crédito e prazo confirmados por escrito ou mensagem guardada, antes de prometer ao cliente.', 'Fornecedor não aceita ou não paga: ajuste o orçamento e avise o cliente. Não segure peça esperando milagre.'],
      ['Registre a saída: quem levou, quando, quantidade e comprovante de destino ou de crédito lançado.', 'Saída registrada e crédito conferido no financeiro, sem peça sumida no pátio.', 'Faltou comprovante: cobre do coletor e não libere a próxima carga sem documento.'],
    ],
    mistakes: [
      'Guardar bateria velha deitada ou quebrada, vazando ácido no piso e perto de ralo.',
      'Descontar crédito no orçamento do cliente e depois não devolver a peça, perdendo o valor e a confiança.',
      'Acumular pneu velho a céu aberto, juntando água e mosquito, esperando um dia resolver.',
    ],
    safety: [
      'Ácido de bateria queima pele e olho. Manuseie com luva e óculos, mantenha a bateria em pé e longe de chama.',
      'Óleo usado irrita a pele e contamina água e solo. Recolha em recipiente fechado, identificado e sobre piso protegido.',
      'Etiqueta com placa identifica o cliente. Use só o necessário para o rastreio interno e não exponha foto com placa; é cuidado de privacidade e LGPD.',
    ],
    tools: [
      'Etiquetas e caneta resistente a óleo',
      'Recipientes fechados e identificados por resíduo',
      'Área separada e coberta para peças de devolução',
      'Registro de saída, no sistema ou em planilha',
      'Contatos de fornecedores e coletores de cada tipo de resíduo',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): uma oficina etiqueta cada bateria e casco de alternador com o número do serviço e confirma o crédito antes de fechar o orçamento. No fim do mês, devolve o lote de uma vez, com comprovante, e o crédito lançado bate com o prometido aos clientes. A peça velha deixou de ser entulho e virou valor rastreado.',
    practice: 'Faça um inventário rápido do pátio: liste cada peça velha e resíduo guardado, o tipo, há quanto tempo está lá e qual deveria ser o destino. Etiquete o que estiver sem identificação e anote três coletores ou fornecedores para confirmar crédito e coleta nesta semana.',
    practiceMinutes: 20,
    summary: 'Peça velha tem dono, destino e às vezes crédito. Separar por tipo, etiquetar, confirmar crédito antes de prometer e registrar a saída protege o ambiente, o caixa e a prova do serviço feito.',
    glossary: [
      ['Logística reversa', 'Caminho de volta da peça velha para reaproveitamento, remanufatura ou descarte correto.'],
      ['Casco', 'Peça velha devolvida ao fornecedor para ser remanufaturada, geralmente com crédito.'],
      ['Crédito de devolução', 'Valor abatido ou devolvido quando a peça velha entra no programa do fornecedor.'],
      ['Comprovante de destino', 'Documento de quem coletou o resíduo e para onde ele foi.'],
    ],
  },

  'entrega-1': {
    symptoms: [
      ['Cliente diz: tá pronto? Só me dá a chave que estou com pressa', 'Tradução: entrega corrida apaga a explicação do serviço e a chance de mostrar a peça velha e o teste feito. Dois minutos de entrega bem feita evitam retorno por dúvida.'],
      ['Cliente diz: e se voltar o defeito, vocês cobrem?', 'Tradução: ele quer saber a garantia com clareza. Responda com prazo, o que cobre e o que não cobre, do jeito que está registrado, sem promessa vaga de balcão.'],
      ['Cliente diz: depois do serviço apareceu outro barulho', 'Tradução: pós-venda começa ouvindo sem defensiva. Agende a conferência, compare com o registro de entrada e teste junto, antes de concluir se é retorno ou defeito novo.'],
    ],
    causes: [
      'Entregar sem explicar o que foi feito, o que foi testado e o que merece observação nos próximos dias.',
      'Garantia só falada, sem prazo e cobertura escritos, gerando entendimento diferente de cada lado.',
      'Valor final diferente do aprovado, descoberto pelo cliente só no caixa, sem aviso durante o serviço.',
      'Nenhum contato depois da entrega: o cliente só volta quando o problema já virou reclamação.',
    ],
    dontSwap: 'Não entregue correndo, não prometa garantia verbal vaga e não esconda valor que mudou. Entrega é parte do serviço: explicar, mostrar, testar junto quando der e deixar garantia e próximos cuidados por escrito.',
    tests: [
      ['Confira o carro antes de chamar o cliente: serviço testado, níveis, painel sem luz nova, interior limpo do serviço e peças velhas separadas.', 'Carro pronto de verdade, com peça velha identificada para mostrar ou devolver.', 'Achou pendência: resolva antes da entrega ou avise com prazo. Não deixe o cliente descobrir sozinho.'],
      ['Explique em linguagem simples o que era o defeito, o que foi trocado ou reparado e qual teste provou o conserto.', 'Cliente consegue repetir com as palavras dele o que foi feito.', 'Se ele não entendeu, explique de outro jeito, mostrando a peça velha. Entendimento na entrega evita desconfiança depois.'],
      ['Confira valores com o orçamento aprovado, item a item, antes de apresentar a conta.', 'Total igual ao aprovado, ou diferença já aprovada e registrada durante o serviço.', 'Diferença sem aprovação não se cobra no susto: reconheça, ajuste conforme o combinado e registre para não repetir.'],
      ['Entregue a garantia por escrito e combine o pós-venda: prazo, cobertura, o que fazer se o defeito voltar e quando é a próxima revisão ou conferência.', 'Cliente sai sabendo prazo, cobertura e próximo passo, com registro guardado dos dois lados.', 'Se o cliente relatar sintoma novo no pós-venda, agende conferência e compare com o registro. Não diagnostique retorno por telefone.'],
    ],
    mistakes: [
      'Jogar a peça velha fora antes da entrega, perdendo a prova mais simples do serviço feito.',
      'Prometer garantia total de tudo, para sempre, só para agradar no balcão.',
      'Tratar retorno como favor ou como culpa do cliente, sem abrir o registro e testar.',
    ],
    safety: [
      'Entregue a chave só para o cliente ou pessoa autorizada por ele, conferindo quando houver dúvida.',
      'Dados, valores e histórico do cliente ficam no registro do serviço, sem exposição em grupo ou rede social; é cuidado de privacidade e LGPD.',
      'Pagamento conferido e registrado com forma e valor. Entrega com pendência financeira só com combinado claro e escrito.',
    ],
    tools: [
      'Ordem de serviço fechada com itens e valores',
      'Peça velha etiquetada para mostrar ao cliente',
      'Termo ou registro de garantia com prazo e cobertura',
      'Checklist de entrega',
      'Agenda de pós-venda e próxima revisão',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): na entrega de um serviço de freio, o mecânico mostra as pastilhas velhas, explica o teste de pedal feito e entrega a garantia escrita com o prazo de conferência. Dias depois, a oficina liga para saber se está tudo bem. O cliente, que chegou desconfiado, volta para a revisão e indica um vizinho. A entrega vendeu o próximo serviço.',
    practice: 'Monte um roteiro de entrega de dois minutos: o que era, o que foi feito, o teste que provou, garantia e próximo cuidado. Treine com um colega fazendo o papel de cliente apressado e depois de cliente desconfiado. Ajuste as frases até ficarem simples e sem promessa vaga.',
    practiceMinutes: 15,
    summary: 'Entrega boa explica o defeito e o conserto, mostra a peça velha, confere valores com o aprovado e deixa garantia escrita e pós-venda combinado. É na entrega que o serviço vira confiança e próximo retorno.',
    glossary: [
      ['Garantia', 'Compromisso escrito de corrigir defeito do serviço ou da peça dentro de prazo e condições combinados.'],
      ['Pós-venda', 'Contato e acompanhamento depois da entrega, para conferir o resultado e cuidar do cliente.'],
      ['Retorno', 'Volta do carro pelo mesmo defeito dentro da garantia; se registra e se testa.'],
      ['Peça velha', 'Peça retirada do carro, prova simples do que foi trocado.'],
    ],
  },

  'gestao-1': {
    symptoms: [
      ['Dono diz: trabalho o mês inteiro e não sobra nada', 'Tradução: preço pode estar cobrindo a peça e o dia, mas não o custo da oficina. Hora vendida precisa pagar custo fixo, imposto, taxa e ainda deixar margem.'],
      ['Dono diz: o concorrente cobra metade, vou igualar', 'Tradução: preço do outro não conhece seu aluguel, sua equipe nem sua garantia. Igualar sem conta é comprar serviço para perder dinheiro.'],
      ['Cliente diz: só a peça já custa isso tudo?', 'Tradução: ele está vendo preço de peça sem entender margem, garantia e responsabilidade de quem fornece e monta. Explique o que está incluído, sem abrir seu custo.'],
    ],
    causes: [
      'Confundir margem com acréscimo: somar um percentual sobre o custo não é o mesmo que ganhar aquele percentual sobre o preço de venda.',
      'Esquecer taxa de cartão, imposto, frete e garantia no preço, tratando tudo como se fosse lucro.',
      'Cobrar mão de obra pelo tempo que levou, mesmo quando o serviço demorou por falta de ferramenta ou retrabalho interno.',
      'Dar desconto no total sem saber de onde ele sai, cortando justamente a margem que pagaria o mês.',
    ],
    dontSwap: 'Não copie preço de concorrente nem monte preço só somando peça e um valor de cabeça. Preço se constrói: custo da peça, margem, tempo do serviço, valor da hora, taxas e impostos. Exemplo simples, só para treino: peça que custa R$ 200 com margem de 30% sobre a venda sai por cerca de R$ 286, e não R$ 260. Quem confunde as duas contas perde em toda venda achando que ganhou.',
    tests: [
      ['Calcule o valor da sua hora: some os custos mensais da oficina e divida pelas horas que você realmente consegue vender no mês. Exemplo de treino: custo de R$ 18.000 e 120 horas vendáveis dão R$ 150 por hora só para empatar.', 'Você sabe quanto custa a hora antes de vender qualquer serviço.', 'Se a hora de empate já passa do que o mercado aceita, o problema é custo ou horas vendáveis, não é desconto. Ataque a causa.'],
      ['Precifique a peça pela margem sobre a venda: preço igual a custo dividido por um menos a margem. Exemplo de treino: custo R$ 200 e margem de 30% geram preço perto de R$ 286.', 'Margem planejada aparece de verdade no preço final.', 'Se você só somou 30% sobre o custo, refaça a conta. A diferença parece pequena numa peça e vira o mês inteiro no conjunto.'],
      ['Monte a mão de obra pelo tempo padrão do serviço vezes o valor da hora vendida. Exemplo de treino: serviço de 2 horas a R$ 150 a hora vendida soma R$ 300 de mão de obra.', 'Mão de obra com tempo e hora definidos, igual para cliente igual.', 'Serviço demorou além do padrão por erro interno: o prejuízo é da oficina, não do cliente. Registre e corrija o processo.'],
      ['Some peça, mão de obra, taxas e impostos e confira o total antes de passar o orçamento, com validade combinada.', 'Orçamento fecha a conta e o cliente sabe até quando aquele preço vale.', 'Total não fecha: ajuste margem, prazo ou escopo com o cliente. Não feche no prejuízo torcendo para compensar depois.'],
    ],
    mistakes: [
      'Achar que tudo que entra no caixa é lucro, esquecendo que peça, imposto e taxa saem dali também.',
      'Dar desconto maior que a margem para fechar o serviço e comemorar a venda que deu prejuízo.',
      'Cobrar a mesma mão de obra para serviço simples e serviço que exige desmontagem grande e risco.',
    ],
    safety: [
      'Preço e condição combinados ficam registrados no orçamento aprovado. Valor só falado vira discussão na entrega.',
      'Não prometa lucro nem resultado ao cliente ou à equipe com base em exemplo de treino. Exemplo ensina a conta, não garante o mês.',
      'Dados financeiros e de clientes ficam restritos a quem precisa deles; é cuidado de privacidade e LGPD também na gestão.',
    ],
    tools: [
      'Planilha ou sistema de orçamento',
      'Tabela de tempos padrão por serviço',
      'Calculadora de margem sobre a venda',
      'Lista de custos mensais da oficina',
      'Tabela de taxas de cartão e impostos aplicáveis',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): uma oficina vendia peça somando 30% sobre o custo e achava que tinha 30% de margem. Ao refazer a conta pela margem sobre a venda, percebeu que ganhava menos em cada peça e que o desconto de balcão comia o resto. Ajustou a fórmula, manteve o atendimento e o mesmo volume passou a deixar sobra. Não foi vender mais; foi precificar certo.',
    practice: 'Pegue três peças reais da sua prateleira ou de um catálogo e precifique cada uma dos dois jeitos: somando percentual sobre o custo e pela margem sobre a venda. Compare os preços e a sobra de cada um. Depois monte um orçamento completo de treino com peça, tempo padrão, hora vendida, taxa e imposto.',
    practiceMinutes: 25,
    summary: 'Preço certo nasce da conta: hora que paga o custo da oficina, margem sobre a venda na peça, tempo padrão na mão de obra e taxas incluídas. Exemplo numérico ensina o método; o valor da sua oficina sai dos seus custos reais.',
    glossary: [
      ['Margem', 'Parte do preço de venda que sobra depois do custo direto da peça ou do serviço.'],
      ['Hora vendida', 'Valor cobrado por hora de mão de obra, calculado a partir dos custos da oficina.'],
      ['Tempo padrão', 'Tempo de referência para executar um serviço, usado para montar a mão de obra.'],
      ['Custo direto', 'Gasto ligado àquele serviço, como peça, insumo e taxa da venda.'],
    ],
  },

  'gestao-2': {
    symptoms: [
      ['Dono diz: vendi bem esse mês, mas a conta está vazia', 'Tradução: venda não é caixa. Cartão a prazo, cliente que paga depois e peça comprada à vista desencontram entrada e saída.'],
      ['Dono diz: pago o aluguel com o dinheiro da peça do cliente', 'Tradução: sinal de cliente misturado com caixa da oficina. Quando a peça chega, o dinheiro já foi embora e o serviço trava.'],
      ['Dono diz: não sei quantos carros preciso fazer para empatar', 'Tradução: falta o ponto de equilíbrio. Sem ele, meta vira torcida e desconto vira hábito.'],
    ],
    causes: [
      'Misturar conta pessoal com conta da oficina, sem salário definido para o dono.',
      'Tratar todo gasto igual, sem separar custo fixo, que existe mesmo sem carro, de custo variável, que nasce com cada serviço.',
      'Comprar peça à vista e vender a prazo sem planejar o intervalo entre pagar e receber.',
      'Não reservar para imposto, manutenção de equipamento e mês fraco, gastando o mês bom inteiro.',
    ],
    dontSwap: 'Não use dinheiro de peça encomendada pelo cliente para pagar conta da oficina e não confunda faturamento com sobra. Caixa se controla por data de entrada e saída, não pelo valor vendido no papel.',
    tests: [
      ['Some o custo fixo mensal: aluguel, salários, energia, internet, sistema, contador e demais gastos que existem mesmo sem serviço.', 'Você conhece o valor que precisa cobrir todo mês antes de sobrar qualquer coisa.', 'Se algum gasto some da lista todo mês, ele não é surpresa, é custo fixo mal anotado. Inclua e refaça.'],
      ['Calcule a margem de contribuição média por serviço: preço menos custos diretos daquele serviço, como peça, insumo e taxa. Exemplo de treino: serviço de R$ 1.000 com R$ 600 de custo direto deixa R$ 400 de contribuição.', 'Você sabe quanto cada serviço ajuda a pagar o custo fixo.', 'Contribuição negativa ou quase zero indica preço ou custo direto errado. Vender mais disso só aumenta o buraco.'],
      ['Divida o custo fixo pela contribuição média para achar o ponto de equilíbrio. Exemplo de treino: fixo de R$ 12.000 dividido por contribuição de R$ 400 dá 30 serviços no mês para empatar.', 'Meta mínima do mês em número de serviços, clara para toda a equipe.', 'Meta impossível com a estrutura atual pede reduzir custo fixo, melhorar margem ou aumentar horas vendáveis. Não se resolve com desconto.'],
      ['Monte o fluxo de caixa das próximas quatro semanas: o que entra e o que sai, por data, incluindo cartão a receber e peça a pagar.', 'Você enxerga a semana do aperto antes dela chegar e pode negociar prazo ou venda.', 'Semana negativa prevista pede ação agora: cobrar recebível, renegociar vencimento ou adiar compra não urgente.'],
    ],
    mistakes: [
      'Olhar só o saldo de hoje e esquecer os boletos e recebíveis das próximas semanas.',
      'Retirar dinheiro da oficina sem registro, como se fosse sobra, antes de pagar custo e imposto.',
      'Achar que mês de faturamento alto autoriza compra grande, sem conferir o caixa por data.',
    ],
    safety: [
      'Sinal e adiantamento de cliente têm dono e destino: registre valor, serviço e uso. Misturar esse dinheiro quebra caixa e confiança.',
      'Acesso a conta e sistema financeiro só para quem precisa, com senha própria. É segurança do dinheiro e dos dados, no espírito da LGPD.',
      'Exemplo numérico de treino não promete resultado. Ponto de equilíbrio real sai dos seus custos e da sua margem reais.',
    ],
    tools: [
      'Planilha ou sistema de fluxo de caixa por data',
      'Lista de custos fixos mensais',
      'Controle de recebíveis de cartão e a prazo',
      'Conta separada para a oficina',
      'Reserva para imposto e mês fraco',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): uma oficina faturava bem, mas toda segunda semana do mês faltava dinheiro para peça. Ao montar o fluxo por data, o dono viu que comprava à vista e recebia no cartão semanas depois. Negociou prazo com o fornecedor, separou o sinal dos clientes e passou a enxergar o aperto antes dele chegar. O faturamento era o mesmo; o caixa parou de surpreender.',
    practice: 'Liste os custos fixos de um mês real ou fictício e some. Depois pegue cinco serviços típicos, calcule a contribuição de cada um e a média. Divida o fixo pela média e anote quantos serviços empatam o mês. Por fim, desenhe as entradas e saídas das próximas quatro semanas.',
    practiceMinutes: 30,
    summary: 'Fluxo de caixa mostra o dinheiro por data, custo fixo mostra o peso do mês e ponto de equilíbrio transforma os dois em meta de serviços. Separar contas e respeitar o sinal do cliente mantém a oficina de pé no mês fraco.',
    glossary: [
      ['Custo fixo', 'Gasto que existe todo mês, com ou sem carro na oficina, como aluguel e salário.'],
      ['Margem de contribuição', 'O que sobra do preço depois dos custos diretos, para ajudar a pagar o custo fixo.'],
      ['Ponto de equilíbrio', 'Quantidade de serviços ou faturamento em que a oficina empata, sem lucro nem prejuízo.'],
      ['Fluxo de caixa', 'Mapa de entradas e saídas de dinheiro por data, para enxergar aperto antes dele chegar.'],
    ],
  },

  'gestao-3': {
    symptoms: [
      ['Dono diz: a prateleira está cheia e sempre falta a peça certa', 'Tradução: estoque sem giro é dinheiro parado, e falta do item certo trava elevador. Estoque bom é o que gira, não o que enche prateleira.'],
      ['Dono diz: a equipe está sempre ocupada e o serviço atrasa', 'Tradução: ocupação não é resultado. Sem indicador de prazo, retrabalho e conversão de orçamento, ninguém sabe onde o tempo está vazando.'],
      ['Dono diz: posto promoção toda semana e não entra cliente novo', 'Tradução: desconto repetido vira preço normal e não constrói confiança. Marketing de oficina vende prova: serviço bem feito, avaliação e indicação.'],
    ],
    causes: [
      'Comprar estoque por promoção do fornecedor, sem olhar giro nem aplicação nos carros que a oficina atende.',
      'Não medir nada: sem ticket médio, retrabalho e prazo de entrega, a gestão vira opinião.',
      'Equipe sem treinamento nem padrão, cada um executando do seu jeito e o retrabalho comendo a margem.',
      'Marketing só de preço, sem mostrar qualidade, garantia e cuidado, atraindo só quem procura o mais barato.',
    ],
    dontSwap: 'Não encha estoque por promoção sem giro comprovado e não baixe preço como única forma de marketing. Peça parada é caixa preso; desconto sem conta é margem jogada fora. Primeiro meça, depois compre e anuncie.',
    tests: [
      ['Faça inventário amostral: escolha uma prateleira, conte o físico e compare com o registro, anotando divergência e item sem giro.', 'Registro batendo com a prateleira e lista clara do que gira e do que está parado.', 'Divergência repetida indica saída sem registro. Corrija o processo de baixa antes de comprar mais.'],
      ['Calcule indicadores simples do mês. Exemplo de treino: faturamento de R$ 30.000 em 100 ordens dá ticket médio de R$ 300. Junte retrabalhos, prazo médio de entrega e orçamentos aprovados sobre orçamentos passados.', 'Quatro números que mostram saúde da oficina sem achismo.', 'Indicador piorando pede causa, não bronca genérica. Retrabalho alto, por exemplo, volta para diagnóstico, peça ou montagem.'],
      ['Defina estoque mínimo e máximo dos itens que giram, com ponto de reposição antes de acabar.', 'Item de giro não falta no meio do serviço e item parado não se repete na compra.', 'Faltou item de giro: ajuste o mínimo. Sobrou item parado: pare de repor e negocie devolução ou venda casada honesta.'],
      ['Acompanhe a origem de cada cliente novo: indicação, busca na internet, passagem na rua ou retorno, e registre junto do cadastro.', 'Você sabe qual canal traz cliente de verdade e onde vale investir tempo e dinheiro.', 'Canal que não traz ninguém depois de teste justo perde investimento. Reforce o que traz cliente e cuide da avaliação de quem já veio.'],
    ],
    mistakes: [
      'Medir só faturamento e ignorar retrabalho, que devolve serviço, peça e reputação.',
      'Treinar equipe só quando sobra tempo, ou seja, nunca, e cobrar padrão que ninguém ensinou.',
      'Postar foto de carro de cliente com placa visível para divulgar serviço, sem consentimento.',
    ],
    safety: [
      'Foto e depoimento de cliente só com consentimento e sem placa, documento ou rosto de criança. É cuidado de privacidade e LGPD também no marketing.',
      'Dados da equipe e dos clientes no sistema com acesso por função: cada um vê o que precisa para trabalhar.',
      'Estoque de produto químico e inflamável longe de chama e identificado, com ficha de segurança acessível.',
    ],
    tools: [
      'Controle de estoque com mínimo, máximo e giro',
      'Painel simples de indicadores do mês',
      'Registro de origem do cliente novo',
      'Perfil da oficina atualizado em mapa e busca, com avaliações respondidas',
      'Plano de treinamento curto e contínuo da equipe',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): uma oficina media só faturamento e vivia comprando peça em promoção. Ao inventariar, achou prateleira cheia de item sem giro e falta constante de filtro e pastilha dos modelos que mais atende. Trocou a compra por giro, definiu mínimo dos itens certos e passou a acompanhar retrabalho e origem do cliente. O elevador parou de esperar peça e o dinheiro saiu da prateleira para o caixa.',
    practice: 'Escolha dez itens do estoque e classifique cada um: gira rápido, gira devagar ou está parado. Calcule o ticket médio de um mês real ou fictício e anote retrabalhos do período. Depois escreva uma ação para cada frente: estoque, indicador, equipe e marketing, com prazo de uma semana.',
    practiceMinutes: 25,
    summary: 'Estoque se compra pelo giro, oficina se gere por poucos indicadores honestos, equipe melhora com padrão e treinamento, e marketing que funciona mostra prova e cuidado, não só desconto. Medir pouco e sempre vale mais que medir tudo uma vez.',
    glossary: [
      ['Giro de estoque', 'Velocidade com que a peça sai da prateleira; giro alto é dinheiro trabalhando.'],
      ['Ticket médio', 'Faturamento dividido pelo número de ordens de serviço no período.'],
      ['Indicador', 'Número acompanhado sempre do mesmo jeito para saber se a oficina melhora ou piora.'],
      ['Conversão de orçamento', 'Parte dos orçamentos passados que viram serviço aprovado.'],
    ],
  },
};
