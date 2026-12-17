// Universidade OficIA — conteúdo aprofundado: Suspensão/Direção e Prova da Peça/Confiança.
// Curso livre. Linguagem de bancada. Sem especificação de modelo: torque, medida e limite são do manual do veículo.
export const DEEP_SUSPENSAO_PROVA: Record<string, {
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
}> = {
  'susp-1': {
    symptoms: [
      ['Bate seco quando passo em buraco ou lombada.', 'Ruído de impacto ligado ao curso da suspensão. Pense em folga, batente, bieleta, bucha ou fixação solta. Anote lado, velocidade e tipo de piso.'],
      ['Range ou estala quando viro o volante parado ou devagar.', 'Ruído ligado ao giro da direção. Pense em coxim do amortecedor, rolamento do coxim, terminal, pivô ou mola girando fora do assento.'],
      ['Faz toc-toc em rua de paralelepípedo, mas no asfalto liso some.', 'Ruído de vibração rápida e curso curto. Pense em bieleta, bucha da barra estabilizadora, pastilha solta ou proteção encostando. Não feche só pelo som.'],
    ],
    causes: [
      'Item solto ou encostando: proteção, escapamento, estepe, ferramenta no porta-malas, para-lama ou suporte. Barato de conferir e muito confundido com suspensão.',
      'Bieleta, bucha da barra estabilizadora ou batente gasto. Costuma bater em piso irregular e pode não aparecer com o carro parado no elevador.',
      'Folga em pivô, terminal de direção, braço axial ou bucha de bandeja. Precisa de alavanca e olho na junta, não só mão na roda.',
      'Amortecedor, coxim, rolamento do coxim ou mola com problema. Mais caro. Só condene depois de reproduzir o ruído e isolar o ponto.',
    ],
    dontSwap: 'Não troque amortecedor só porque bate. Batida é sintoma, não peça condenada. Primeiro reproduza, localize o lado e o ponto. Se não reproduziu, não prometa que resolveu.',
    tests: [
      ['1. Pergunte e anote: quando bate, em que piso, virando ou reto, freando ou soltando, com peso ou vazio. 2. Faça teste de rua curto com o cliente ou gravando áudio. 3. Repita o mesmo trecho duas vezes.', 'O ruído aparece na mesma condição e dá para dizer lado e momento. Isso vira sua condição de prova para o fim do serviço.', 'Se não reproduzir, não desmonte no escuro. Peça vídeo do cliente, mude o trecho com segurança ou agende retorno. Registre que não reproduziu.'],
      ['1. No elevador, confira visual: vazamento, coifa rasgada, bucha rachada, batente solto, mola quebrada, parafuso marcado. 2. Compare esquerdo e direito. 3. Fotografe o que achar.', 'Um lado diferente do outro aponta o caminho. Coifa rasgada e graxa fora pedem teste de folga naquela junta.', 'Visual bonito não prova peça boa. Bieleta e bucha podem bater só com carga. Siga para alavanca e teste com carga.'],
      ['1. Com o carro apoiado com segurança, use alavanca curta perto da junta suspeita. 2. Um mexe, outro olha e põe a mão na peça. 3. Teste bieleta, pivô, terminal e buchas uma por uma.', 'Você sente o tranco no ponto certo e vê o movimento na junta. Ruído e folga batem no mesmo lugar.', 'Se mexe tudo junto, apoie melhor e isole. Movimento da borracha não é folga de junta. Na dúvida, compare com o outro lado.'],
      ['1. Desligue fontes falsas: retire ou firme estepe e objetos soltos. 2. Balance escapamento e proteções com a mão, com motor frio. 3. Repita a condição do ruído.', 'Se o ruído some ou muda, era encosto ou item solto, não suspensão condenada.', 'Se continua igual, volte ao ponto isolado. Não troque duas peças juntas para descobrir depois qual era.'],
    ],
    mistakes: [
      'Trocar o par de amortecedores por batida sem reproduzir o ruído antes.',
      'Testar só no elevador, sem carga, e liberar carro que só bate na rua.',
      'Confundir ruído de freio, escapamento ou porta-malas com suspensão e cobrar peça errada.',
    ],
    safety: [
      'Teste de rua: cinto, trecho conhecido, velocidade baixa e sem mexer no celular dirigindo. Quem grava é o acompanhante.',
      '⛔ Parada — elevador: confira capacidade, pontos de apoio do modelo e travas engatadas antes de subir, área livre embaixo e cavalete quando for embaixo. Nunca confie só no macaco para alavancar suspensão.',
    ],
    tools: [
      'Lanterna forte e espelho de inspeção',
      'Alavanca curta de suspensão, sem tubo de força improvisado',
      'Estetoscópio mecânico ou chave longa encostada com cuidado para ouvir o ponto',
      'Celular para áudio e vídeo curto da condição do ruído',
      'Proibido: sacudir o carro no elevador alto para forçar ruído',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): cliente reclamava de batida na frente em paralelepípedo. No elevador, tudo firme. No teste de rua, o toc-toc vinha da direita em curso curto. Com alavanca na bieleta direita, o tranco apareceu na mão. Trocou só a bieleta provada, repetiu o mesmo trecho e o ruído sumiu. O amortecedor ficou.',
    practice: 'Pegue um carro da oficina ou de estudo. Anote uma reclamação de ruído em 4 linhas: piso, lado, manobra e velocidade. Reproduza em trecho curto e seguro. Depois, no elevador, teste bieleta, bucha da barra e terminal com alavanca, um por um. Escreva qual ponto você provou e qual só suspeitou.',
    practiceMinutes: 30,
    summary: 'Ruído sem reprodução é chute. Anote a condição, repita na rua, isole o ponto com alavanca e mão na peça. Só condene onde ruído, folga e visual batem juntos. No fim, repita a mesma condição para provar.',
    glossary: [
      ['Reproduzir', 'Fazer o defeito aparecer de novo, na mesma condição que o cliente descreveu.'],
      ['Curso curto', 'Movimento pequeno e rápido da roda, comum em paralelepípedo e remendo de asfalto.'],
      ['Bieleta', 'Ligação pequena entre barra estabilizadora e suspensão. Folga nela bate muito em piso irregular.'],
      ['Isolar o ponto', 'Testar uma junta por vez até o ruído ou a folga aparecer num lugar só.'],
    ],
  },
  'susp-2': {
    symptoms: [
      ['O volante tem uma folguinha antes de o carro responder.', 'Folga no caminho da direção: terminal, braço axial, caixa, coluna ou fixação. Meça onde o movimento se perde.'],
      ['A roda balança quando empurro em cima e embaixo.', 'Pode ser rolamento, pivô, bucha ou fixação. A direção do balanço ajuda, mas quem decide é o olho na junta.'],
      ['Bate e o pneu está comendo de um lado só.', 'Folga muda a geometria andando. Alinhar sem tirar a folga é maquiar. Primeiro folga, depois alinhamento.'],
    ],
    causes: [
      'Parafuso de roda, cubo ou fixação de bandeja/amortecedor solto. Confira antes de condenar junta. Torque é do manual.',
      'Terminal de direção ou braço axial com folga. Aparece balançando a roda na horizontal e olhando a junta.',
      'Pivô ou bucha de bandeja gastos. Aparece com alavanca e carga certa, conforme o tipo de suspensão.',
      'Rolamento de roda ou caixa de direção com folga. Mais caro e com risco. Prove com medição e comparação, não com achismo.',
    ],
    dontSwap: 'Não condene caixa de direção nem rolamento só balançando a roda. Roda balança por vários motivos. Aponte a junta que mexe, mostre a folga e meça do jeito do manual quando houver limite.',
    tests: [
      ['1. Carro no elevador travado, roda livre. 2. Segure a roda em 3 e 9 horas e balance curto. 3. Outra pessoa olha terminal, braço axial e coifa. 4. Repita do outro lado.', 'Se a junta mexe antes de a roda acompanhar, ali está a folga. Lado bom serve de comparação.', 'Se mexe tudo, trave o volante ou segure a outra roda e repita. Sem isolar, não condene.'],
      ['1. Segure em 12 e 6 horas e balance curto. 2. Olhe pivô, bucha e rolamento. 3. Peça para alguém pisar no freio e repita.', 'Se a folga some com o freio pisado, suspeite mais de rolamento. Se continua, olhe pivô e buchas.', 'Freio ajuda a separar, mas não fecha diagnóstico sozinho. Confirme com alavanca e visual na junta.'],
      ['1. Use alavanca perto do pivô e das buchas, com apoio firme. 2. Mexa pouco, várias vezes. 3. Mão na junta para sentir o tranco. 4. Compare com o outro lado.', 'Tranco seco e movimento na junta, maior que no lado bom, é prova forte de folga.', 'Borracha flexiona e volta. Folga bate e tem curso livre. Se não separar, busque o procedimento e o limite no manual.'],
      ['1. Com relógio comparador ou método do manual, meça a folga quando houver especificação. 2. Anote valor, lado e método. 3. Fotografe a montagem da medição.', 'Número anotado vale mais que opinião. Dentro do limite do manual, não condene por sensação.', 'Sem especificação do modelo, não invente limite. Descreva o movimento, compare lados e peça decisão com prova visual.'],
    ],
    mistakes: [
      'Alinhar carro com terminal ou pivô folgado e entregar comendo pneu de novo.',
      'Balançar a roda com força bruta e chamar flexão de borracha de folga.',
      'Trocar rolamento quando a folga era de pivô, porque ninguém olhou a junta.',
    ],
    safety: [
      'Folga de direção e pivô é item de segurança. Se a folga é grande, avise por escrito e não incentive rodar até o reparo.',
      'Alavanca com carro em cavalete ou elevador travado. Mão fora do ponto de esmagamento entre bandeja e agregado.',
    ],
    tools: [
      'Alavanca curta própria para suspensão',
      'Relógio comparador com base magnética, quando o manual pedir medição',
      'Lanterna e marcador para apontar a junta no vídeo',
      'Torquímetro para conferir fixação no valor do manual',
      'Proibido: tubo longo na alavanca para forçar folga que não existe',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): roda esquerda balançava em 12 e 6 horas e a primeira suspeita foi rolamento. Com o freio pisado, a folga continuou. Com alavanca, o tranco estava no pivô inferior e o lado direito estava firme. Trocou o pivô provado, conferiu o rolamento e só depois alinhou.',
    practice: 'Em um carro levantado com segurança, faça os dois balanços: 3 e 9 horas, depois 12 e 6 horas, nos dois lados. Para cada movimento, escreva qual junta você viu mexer. Repita 12 e 6 com freio pisado. Termine com uma frase: folga provada onde, e o que ainda é só suspeita.',
    practiceMinutes: 25,
    summary: 'Folga se prova na junta, não na roda. Balance na horizontal e na vertical, use freio para separar rolamento, alavanque perto da peça e compare lados. Limite e torque são do manual. Sem folga tirada, não alinhe.',
    glossary: [
      ['Folga', 'Curso livre antes de a peça começar a trabalhar. Bate seco, diferente de borracha flexionando.'],
      ['Pivô', 'Articulação que liga bandeja e manga de eixo e permite virar e subir/descer a roda.'],
      ['Braço axial', 'Barra interna da direção, dentro da coifa, que liga caixa ao terminal.'],
      ['Relógio comparador', 'Instrumento que mede movimento pequeno. Serve para transformar sensação em número.'],
    ],
  },
  'susp-3': {
    symptoms: [
      ['O carro balança muito depois da lombada, igual barco.', 'Amortecedor não segura a mola. Pode ser amortecedor fraco, mas confira também mola, batente e carga do carro.'],
      ['Está baixo de um lado e bate no fim do curso.', 'Altura caída pede olhar mola quebrada ou cansada, assento, batente e coxim. Amortecedor sozinho nem sempre segura altura.'],
      ['Estala virando e a frente range em manobra.', 'Coxim e rolamento do coxim travando fazem a mola girar aos trancos. Também confira terminal e pivô antes de condenar.'],
    ],
    causes: [
      'Batente, guarda-pó ou assento de mola gasto, solto ou fora do lugar. Barato e bate como amortecedor ruim.',
      'Coxim rachado ou rolamento do coxim travado. Range e estala virando, e pode mudar a altura da frente.',
      'Amortecedor vazando, sem ação ou com haste danificada. Vazamento forte e falta de resistência provam melhor que empurrão no para-lama.',
      'Mola quebrada, cansada ou errada para o modelo. Quebra na ponta é fácil de perder no visual rápido.',
    ],
    dontSwap: 'Não troque amortecedor só pelo teste de empurrar o para-lama. Esse teste ajuda, mas não condena. Junte vazamento, comportamento na rua, altura, batente, coxim e mola. E não monte mola sem ferramenta certa.',
    tests: [
      ['1. Meça a altura dos quatro cantos do jeito simples e igual dos dois lados. 2. Anote diferença. 3. Olhe mola inteira com lanterna, inclusive as pontas.', 'Lado baixo com mola quebrada ou assento danificado explica batida de fim de curso.', 'Altura igual não libera amortecedor. Siga para vazamento e teste de rua. Diferença sem causa visível pede manual e comparação de peças.'],
      ['1. Limpe a área do amortecedor. 2. Rode trecho curto e seguro. 3. Volte e olhe se molhou de óleo de novo. 4. Fotografe.', 'Óleo novo escorrendo depois de limpar é prova de vazamento. Só sujeira antiga não condena.', 'Névoa leve pode ser antiga ou de outro ponto. Não condene só por mancha sem limpar e retestar.'],
      ['1. Em trecho seguro, passe lombada devagar. 2. Sinta quantas vezes a frente balança até parar. 3. Compare com o comportamento esperado e com a traseira.', 'Balanço que continua várias vezes mostra falta de controle da mola.', 'Pneu murcho, carga pesada e mola errada mudam a sensação. Confira pressão pelo manual/etiqueta e carga antes de fechar.'],
      ['1. Com ajudante virando o volante devagar, mão leve no coxim e olho na mola. 2. Ouça estalo. 3. Compare os dois lados.', 'Mola girando aos trancos e estalo no coxim apontam rolamento do coxim travado.', 'Se o estalo vem de baixo, volte para terminal e pivô. Não troque coxim por ruído que nasce em outra junta.'],
    ],
    mistakes: [
      'Trocar só amortecedor e reaproveitar batente e coxim destruídos, com a batida voltando.',
      'Cortar ou esquentar mola para ajustar altura. Isso muda a peça e cria risco.',
      'Apertar porca central do amortecedor no impacto sem segurar a haste do jeito certo.',
    ],
    safety: [
      'Mola comprimida guarda muita força. Use compressor de mola próprio, bem preso, e nunca solte a porca central sem a mola contida.',
      'Conjunto pesado e desajeitado: peça ajuda, use bancada firme e luva. Nada de segurar amortecedor montado só com uma mão.',
    ],
    tools: [
      'Compressor de mola próprio e em bom estado',
      'Trena ou fita para conferir altura dos cantos',
      'Lanterna para ver ponta de mola, batente e vazamento',
      'Torquímetro e ferramenta de segurar a haste, conforme o modelo',
      'Proibido: arame, cinta plástica ou morsa improvisada para conter mola',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): frente batia em lombada e a suspeita era amortecedor. A altura estava igual e não havia vazamento novo após limpar e rodar. Ao desmontar com compressor próprio, o batente estava desmanchado e o guarda-pó solto. Trocou o kit de batente e coxim provado pelo visual, manteve o amortecedor testado e a batida sumiu no mesmo trecho.',
    practice: 'Meça a altura dos quatro cantos de um carro e anote. Limpe um amortecedor suspeito, rode trecho curto seguro e confira vazamento novo. Com ajudante, vire o volante devagar e ouça o coxim dos dois lados. Escreva: o que é prova, o que é suspeita e o que você não trocaria ainda.',
    practiceMinutes: 30,
    summary: 'Amortecedor controla, mola sustenta, coxim apoia e gira. Altura, vazamento novo, balanço na rua e estalo virando separam as peças. Mola comprimida exige ferramenta própria. Batente e coxim gastos fazem serviço voltar.',
    glossary: [
      ['Coxim', 'Apoio de borracha e metal do amortecedor na carroceria. Rachado, bate e range.'],
      ['Batente', 'Borracha que limita o fim do curso. Desmanchado, a suspensão bate seco.'],
      ['Fim de curso', 'Ponto em que a suspensão não sobe mais. Bater ali com frequência indica problema ou excesso de carga.'],
      ['Compressor de mola', 'Ferramenta que contém a mola com segurança para desmontar o conjunto. Sem ele, não desmonte.'],
    ],
  },
  'susp-4': {
    symptoms: [
      ['Volante pesado para um lado e leve para o outro.', 'Assistência ou geometria trabalhando desigual. Pense em pressão de pneu, alinhamento, caixa, coluna ou assistência hidráulica/elétrica.'],
      ['Bate no volante em rua ruim e tem folga no centro.', 'Folga no caminho: terminal, axial, caixa, cruzeta da coluna ou fixação. Localize onde o movimento se perde.'],
      ['Vaza óleo e faz barulho quando viro até o fim.', 'Em hidráulica, nível baixo, mangueira, bomba ou caixa vazando. Em elétrica, barulho pode ser mecânico. Identifique o sistema antes.'],
    ],
    causes: [
      'Pressão de pneu errada, pneu deformado ou roda empenada. Barato de conferir e muda peso e retorno do volante.',
      'Terminal ou braço axial com folga, ou coifa rasgada com sujeira dentro. Bate e deixa folga no centro.',
      'Cruzeta, coluna ou fixação da caixa solta. O volante mexe e a caixa demora a responder.',
      'Caixa de direção, bomba hidráulica ou motor/sensor da assistência elétrica com defeito. Caro. Prove sistema, nível, vazamento, alimentação e folga antes.',
    ],
    dontSwap: 'Não troque caixa de direção por volante pesado sem conferir pneu, alinhamento, nível e tipo de assistência. Caixa é cara e nem sempre é ela. E nunca rode sem assistência funcionando se o esforço ficou perigoso.',
    tests: [
      ['1. Identifique o sistema: hidráulica, elétrica ou sem assistência. 2. Confira pressão dos pneus pela etiqueta/manual. 3. Em hidráulica, confira nível e cor do fluido do jeito do manual.', 'Pneu murcho ou nível baixo explicam peso e barulho sem condenar caixa.', 'Nível certo não libera bomba nem caixa. Fluido errado ou vazamento pede achar o ponto antes de completar e entregar.'],
      ['1. Rodas no chão, ajudante balança o volante curto no centro. 2. Você olha terminal, axial pela coifa, caixa e cruzeta. 3. Mão leve em cada ponto para sentir o tranco.', 'O ponto que recebe movimento e não passa adiante é onde a folga mora.', 'Com roda levantada a folga muda. Se não isolou no chão, repita no elevador e compare lados. Sem isolar, não condene caixa.'],
      ['1. Limpe caixa, mangueiras e bomba. 2. Vire o volante devagar, sem forçar no fim de curso. 3. Volte e procure vazamento novo com lanterna.', 'Óleo novo mostra o ponto: mangueira, conexão, retentor ou caixa.', 'Não segure o volante forçado no fim de curso para caçar vazamento. Isso esquenta e força o sistema. Vazamento antigo sem óleo novo pede reteste.'],
      ['1. Em assistência elétrica, confira bateria, cabos e fusível do sistema. 2. Leia falhas com scanner quando houver. 3. Anote código e condição, sem apagar antes de registrar.', 'Tensão baixa e mau contato derrubam assistência e imitam caixa ruim.', 'Código não é peça condenada. Ele aponta caminho. Confirme alimentação, conector e parte mecânica antes de trocar motor ou caixa.'],
    ],
    mistakes: [
      'Completar fluido hidráulico e entregar sem achar o vazamento.',
      'Forçar volante no fim de curso por muito tempo durante o teste.',
      'Trocar terminal sem marcar posição e sem alinhar depois, deixando volante torto.',
    ],
    safety: [
      'Direção é segurança direta. Folga grande, travamento ou perda de assistência: avise por escrito e não libere como se estivesse normal.',
      'Fluido hidráulico quente e sob pressão queima e injeta na pele. Não abra conexão com sistema pressurizado e use proteção nos olhos.',
    ],
    tools: [
      'Calibrador de pneu e lanterna',
      'Scanner compatível para assistência elétrica, quando houver',
      'Multímetro para bateria e alimentação da assistência',
      'Pano e desengraxante para limpar e achar vazamento novo',
      'Proibido: virar a roda na mão com o carro no elevador forçando a caixa para testar peso',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): volante pesado e barulho virando. A suspeita inicial era caixa. O sistema era hidráulico, nível baixo e mangueira molhada depois de limpar e virar devagar. Trocou a mangueira provada, completou com o fluido do manual, tirou o ar pelo procedimento do modelo e o peso normalizou. A caixa ficou.',
    practice: 'Identifique o tipo de assistência de um carro e anote. Confira pressão dos pneus e, se for hidráulica, o nível do fluido. Com ajudante, balance o volante curto e observe terminal, cruzeta e caixa. Escreva onde o movimento se perde ou se não há folga provada.',
    practiceMinutes: 25,
    summary: 'Direção pesada ou folgada pede ordem: pneu, sistema de assistência, nível ou alimentação, depois folga ponto a ponto. Caixa só condena com prova. Vazamento se acha limpando e retestando, sem forçar fim de curso.',
    glossary: [
      ['Caixa de direção', 'Conjunto que transforma giro do volante em movimento das rodas. Pode ser hidráulica ou elétrica.'],
      ['Terminal de direção', 'Junta externa que liga a barra de direção à manga de eixo. Folga bate e desalinhar.'],
      ['Cruzeta da coluna', 'Junta articulada da coluna do volante. Folga nela aparece como batida e atraso no centro.'],
      ['Fim de curso', 'Limite do giro do volante. Forçar ali por tempo força bomba, caixa e mangueiras.'],
    ],
  },
  'susp-5': {
    symptoms: [
      ['Puxa para um lado na reta e preciso segurar o volante.', 'Pode ser alinhamento, pneu, freio prendendo ou folga. Não alinhe antes de separar pneu e freio de geometria.'],
      ['Volante torto andando reto, mas o carro vai reto.', 'Convergência fora ou terminal montado sem centro. Também pode ser traseira desalinhada empurrando o carro.'],
      ['Pneu comendo por dentro ou por fora bem rápido.', 'Geometria, folga, pressão ou uso. O desenho do desgaste conta a história. Fotografe antes de trocar pneu.'],
    ],
    causes: [
      'Pressão errada, pneu diferente, deformado ou gasto desigual. Trocar pneu de lado, quando o desenho permite, ajuda a separar pneu de alinhamento.',
      'Folga em terminal, pivô, bucha ou rolamento. Alinhar com folga é número bonito parado e errado andando.',
      'Convergência, câmber ou cáster fora do manual, por batida, peça trocada ou ajuste errado.',
      'Agregado, bandeja ou manga empenados após impacto. Se não chega no valor do manual, procure peça torta, não force ajuste.',
    ],
    dontSwap: 'Não venda alinhamento como cura de puxada sem conferir pneu, freio, pressão e folga. E não entregue só com a folha do aparelho: prova é rua reta, volante no centro e retorno normal.',
    tests: [
      ['1. Confira pressão pela etiqueta/manual e medidas dos pneus. 2. Olhe desgaste e deformação. 3. Rode em rua reta e plana, com segurança, e anote para onde puxa.', 'Puxada repetida na mesma rua vira condição de prova. Pressão corrigida pode mudar tudo.', 'Rua com caimento puxa qualquer carro. Repita em outro trecho ou nos dois sentidos antes de condenar geometria.'],
      ['1. Levante com segurança e gire as rodas na mão. 2. Compare resistência e calor depois de rodar curto. 3. Confira folgas de direção e suspensão.', 'Roda prendendo ou quente aponta freio. Folga provada manda consertar antes de alinhar.', 'Se freio e folga estão bons, siga para geometria. Se há folga, alinhamento agora é dinheiro jogado fora.'],
      ['1. Monte o alinhador do jeito do equipamento. 2. Meça antes de ajustar e guarde os valores. 3. Compare com a faixa do manual do modelo. 4. Ajuste só o que o modelo permite ajustar.', 'Valores antes e depois mostram o que mudou e se entrou na faixa do manual.', 'Fora da faixa sem ajuste possível pede procurar peça empenada ou montagem errada. Não invente valor nem dobre peça para chegar no número.'],
      ['1. Depois do ajuste, aperte tudo no torque do manual. 2. Rode na mesma rua reta da prova inicial. 3. Confira volante no centro, puxada e retorno após curva.', 'Carro reto, volante centrado e retorno normal fecham o serviço com prova.', 'Se ainda puxa, volte para pneu e freio antes de mexer de novo no ajuste. Registre o que mudou e o que falta.'],
    ],
    mistakes: [
      'Alinhar com pneu murcho, carga errada ou folga na direção.',
      'Ajustar só a frente quando a traseira desalinhada está empurrando o carro.',
      'Entregar sem teste de rua e descobrir volante torto na reclamação do cliente.',
    ],
    safety: [
      'Teste de puxada em rua reta, tranquila e com as duas mãos prontas. Nada de soltar o volante em trânsito para provar.',
      'Depois de mexer em terminal ou bandeja, confira aperto antes de rodar. Peça de direção solta não tem segunda chance.',
    ],
    tools: [
      'Alinhador calibrado e valores do manual do modelo',
      'Calibrador de pneu',
      'Torquímetro para fixações de direção e suspensão',
      'Lanterna para desgaste de pneu e folgas',
      'Proibido: ajustar convergência no olho contando rosca e entregar sem medir',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): carro puxava para a direita e o pedido era alinhamento. Pressão estava certa, mas a roda direita dianteira girava pesada e esquentava mais após trecho curto. Era freio prendendo. Corrigido o freio, a puxada sumiu na mesma rua. O alinhamento foi conferido depois, dentro da faixa do manual, sem ajuste forçado.',
    practice: 'Confira pressão e desgaste dos quatro pneus de um carro e fotografe. Rode trecho reto seguro e anote puxada e posição do volante. Levante e gire as rodas comparando resistência. Escreva a ordem certa: o que conferir antes de alinhar e por quê.',
    practiceMinutes: 20,
    summary: 'Alinhamento é o fim, não o começo. Pressão, pneu, freio e folga vêm antes. Meça antes e depois contra o manual, aperte no torque e prove na mesma rua: reto, volante no centro e retorno normal.',
    glossary: [
      ['Convergência', 'Ângulo das rodas vistas de cima, apontando para dentro ou para fora. Fora da faixa, come pneu.'],
      ['Câmber', 'Inclinação da roda vista de frente. Fora da faixa, gasta um ombro do pneu.'],
      ['Cáster', 'Inclinação do eixo de direção vista de lado. Influencia retorno e estabilidade.'],
      ['Geometria', 'Conjunto dos ângulos da suspensão e direção. Valor certo é o do manual do modelo.'],
    ],
  },
  'prova-1': {
    symptoms: [
      ['Acho que é o amortecedor, troca logo para ver.', 'Suspeita do cliente ou da bancada. Ainda não é prova. Transforme em teste antes de virar orçamento fechado.'],
      ['No scanner deu o código, então é aquela peça.', 'Código aponta caminho, não condena peça. Sensor pode estar certo e o defeito estar em fio, conector ou causa mecânica.'],
      ['Da outra vez era isso, deve ser de novo.', 'Histórico ajuda a começar, mas cada carro pede prova própria. Repetir troca sem testar é como nasce retorno.'],
    ],
    causes: [
      'Pressa e pressão para entregar. Suspeita vira troca porque testar parece demorar mais que trocar.',
      'Sintoma parecido com defeitos diferentes. Batida, falha e luz acesa têm várias causas possíveis.',
      'Falta de registro do teste. Sem anotar condição e resultado, a memória inventa certeza depois.',
      'Peça cara ou de segurança no caminho. Quanto maior o custo e o risco, maior precisa ser a prova.',
    ],
    dontSwap: 'Não condene peça por suspeita, código ou costume. Condenada é a peça com teste que mostra o defeito nela, ou com causa barata eliminada e prova visual, medição ou reprodução registrada.',
    tests: [
      ['1. Escreva a reclamação com as palavras do cliente. 2. Escreva sua suspeita separada. 3. Escreva o teste que separa suspeita de prova.', 'Três linhas claras evitam misturar sintoma, opinião e fato.', 'Se não sabe que teste separa, não orce a peça como certa. Orce diagnóstico ou peça ajuda antes de trocar.'],
      ['1. Reproduza o defeito ou meça o ponto suspeito. 2. Anote condição e resultado. 3. Fotografe ou grave vídeo curto quando der.', 'Defeito reproduzido ou medido vira prova que cliente e oficina enxergam igual.', 'Se não reproduziu, diga isso com todas as letras. Trocar no escuro precisa de autorização ciente do risco.'],
      ['1. Elimine a causa barata ligada à suspeita: conector, fusível, nível, pressão, fixação. 2. Reteste na mesma condição. 3. Anote o que mudou.', 'Se resolveu na causa barata, a peça cara estava inocente.', 'Se nada mudou, a suspeita ganhou força, mas ainda precisa de prova direta quando a peça é cara ou de segurança.'],
      ['1. Antes de trocar, responda: que prova eu tenho, que foto eu mostro, que teste repito depois. 2. Se faltar resposta, volte um passo.', 'Quem sabe como vai provar depois, diagnostica certo antes.', 'Sem prova de antes, não há prova de depois. O retorno vira discussão de opinião.'],
    ],
    mistakes: [
      'Orçar peça cara como certeza e depois dizer que era outra coisa.',
      'Apagar código ou desmontar antes de registrar a condição do defeito.',
      'Trocar duas ou três peças juntas e nunca saber qual resolveu.',
    ],
    safety: [
      'Peça de freio, direção e suspensão pede prova reforçada. Suspeita nesses sistemas não vira liberação nem troca no chute.',
      'Se a suspeita envolve risco de rodar, avise por escrito o que foi provado, o que falta e a recomendação.',
    ],
    tools: [
      'Ordem de serviço ou ficha com reclamação, suspeita e teste separados',
      'Celular para foto e vídeo curto da prova',
      'Scanner, multímetro ou alavanca conforme o sistema, sem trocar peça para testar',
      'Caneta para marcar peça e anotar condição do teste',
      'Proibido: peça nova como ferramenta de teste sem combinar antes quem paga se não for ela',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): batida na frente e suspeita de amortecedor. Antes de orçar, a equipe reproduziu o ruído em paralelepípedo e isolou o tranco na bieleta com alavanca. A foto e o vídeo foram para o cliente. Trocou a peça provada e o mesmo trecho ficou silencioso. O amortecedor suspeito continuou no carro.',
    practice: 'Pegue um serviço real ou de estudo. Escreva em três linhas: reclamação do cliente, sua suspeita e o teste que prova ou derruba a suspeita. Faça o teste ou descreva como faria com segurança. Termine dizendo: condeno, não condeno ainda, ou preciso de mais prova. Justifique em uma frase.',
    practiceMinutes: 15,
    summary: 'Suspeita orienta, prova decide. Separe reclamação, suspeita e teste. Reproduza ou meça, elimine causa barata e só condene com foto, número ou defeito mostrado. Sem prova de antes, não há prova de depois.',
    glossary: [
      ['Suspeita', 'Hipótese inicial. Serve para escolher o teste, não para fechar orçamento de peça.'],
      ['Condenada', 'Peça com defeito provado por teste, medição, reprodução ou dano visível registrado.'],
      ['Reproduzir', 'Fazer o defeito aparecer na condição reclamada, para testar e depois conferir a cura.'],
      ['Retorno', 'Carro que volta com o mesmo defeito. Quase sempre nasce de troca sem prova.'],
    ],
  },
  'prova-2': {
    symptoms: [
      ['Já troquei a peça cara e o defeito continua igual.', 'A causa barata ficou para trás: conector, fio, fusível, nível, pressão ou fixação. Volte ao básico com método.'],
      ['Funciona quando mexe no chicote, depois para de novo.', 'Mau contato intermitente. Trocar sensor ou módulo sem provar alimentação e terra é gastar à toa.'],
      ['Depois da revisão começou o barulho ou a luz acendeu.', 'Serviço recente muda o caminho: conector mal encaixado, mangueira solta, nível errado ou peça fora do lugar. Confira o que foi mexido.'],
    ],
    causes: [
      'Conector oxidado, pino recuado, trava quebrada ou chicote roçando. Barato de olhar, caro de ignorar.',
      'Fusível, relé, bateria fraca, cabo de terra solto ou oxidado. Sistema sem alimentação imita peça morta.',
      'Nível, pressão ou fluido errado: óleo, arrefecimento, direção, pneu. Básico fora do lugar cria sintoma grande.',
      'Fixação solta, mangueira de vácuo rachada, filtro entupido ou item solto encostando. Só depois pense em peça cara.',
    ],
    dontSwap: 'Não troque módulo, caixa, bomba ou sensor caro antes de provar alimentação, terra, conector e nível. Peça nova em circuito ruim continua ruim, e a culpa cai na oficina.',
    tests: [
      ['1. Liste as causas baratas do sintoma em ordem: nível, pressão, fusível, conector, fixação. 2. Confira uma por vez. 3. Reteste a condição após cada correção.', 'Resolver no básico economiza peça e tempo. Uma correção por vez mostra qual era a causa.', 'Mexer em tudo junto resolve sem ensinar nada. Na próxima, o chute volta. Anote cada passo.'],
      ['1. Com o defeito presente, meça alimentação e terra no conector da peça suspeita, do jeito do manual. 2. Mexa o chicote devagar observando mudança. 3. Anote valores e condição.', 'Alimentação e terra bons com defeito presente fortalecem a suspeita na peça. Faltando um deles, o defeito é do caminho.', 'Valor de referência é do manual do modelo. Não invente tensão ou resistência de cabeça para condenar.'],
      ['1. Inspecione conector: trava, pino, oxidação, água e fio quebrado na entrada. 2. Limpe e encaixe até travar. 3. Repita a condição do defeito.', 'Defeito que some com conector refeito estava no contato, não na peça.', 'Limpar sem achar pino frouxo só adia o retorno. Se o terminal está largo ou quebrado, repare do jeito certo.'],
      ['1. Confira o que foi mexido por último no carro. 2. Refaça visual de mangueiras, conectores e fixações da área. 3. Compare com foto de antes, se houver.', 'Defeito novo depois de serviço costuma morar perto do serviço.', 'Não acuse o serviço anterior sem prova. Mostre o ponto, corrija e reteste na mesma condição.'],
    ],
    mistakes: [
      'Começar pelo módulo porque o scanner citou o sistema, sem medir alimentação.',
      'Trocar sensor sem olhar conector oxidado a poucos centímetros dele.',
      'Completar nível ou trocar fusível sem procurar por que baixou ou queimou.',
    ],
    safety: [
      'Mexer em chicote com motor ligado pede cuidado com correia, ventoinha e partes quentes. Desligue quando o teste permitir.',
      'Fusível queimado repetido é aviso de curto. Não coloque fusível maior para aguentar. Ache a causa.',
    ],
    tools: [
      'Multímetro e lâmpada de teste adequada ao circuito',
      'Lanterna e espelho para conector e chicote escondido',
      'Limpa-contato próprio e escova pequena, sem lixar pino até afinar',
      'Manual ou diagrama do modelo para alimentação, terra e fusível',
      'Proibido: fio direto improvisado ligando peça para testar sem proteção e sem saber o circuito',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): luz de assistência acesa e suspeita de motor da direção elétrica. Antes de orçar, mediram bateria e alimentação no conector: terra frouxo e oxidado. Limparam, apertaram no ponto certo e a assistência voltou no teste de manobra. Nenhuma peça cara foi trocada e o registro mostrou a causa barata.',
    practice: 'Escolha um sintoma comum, como luz acesa, falha ou barulho. Liste 4 causas baratas em ordem e o teste de cada uma. Faça pelo menos duas conferências reais em um carro: nível ou pressão e um conector ou fusível. Anote resultado e o que você ainda não condenaria.',
    practiceMinutes: 20,
    summary: 'Causa barata primeiro: nível, pressão, fusível, conector, terra e fixação. Meça alimentação antes de condenar peça eletrônica. Uma correção por vez, reteste na mesma condição e registro do que resolveu.',
    glossary: [
      ['Causa barata', 'Item simples e de baixo custo que imita defeito de peça cara. Confere-se primeiro.'],
      ['Terra', 'Retorno elétrico para a bateria. Terra ruim derruba sistema inteiro.'],
      ['Mau contato', 'Ligação que funciona às vezes e falha com vibração, calor ou umidade.'],
      ['Intermitente', 'Defeito que aparece e some. Pede teste na hora em que está presente.'],
    ],
  },
  'prova-3': {
    symptoms: [
      ['Cadê a peça que vocês trocaram? Quero ver.', 'Cliente quer prova. Peça velha etiquetada e guardada responde sem discussão.'],
      ['Trocaram e o defeito continua. Era essa peça mesmo?', 'Sem peça velha e sem teste registrado, a oficina fica sem defesa. Etiqueta e foto protegem os dois lados.'],
      ['Essa peça velha ainda serve? Posso levar?', 'Destino da peça é do cliente, salvo descarte combinado ou peça de troca com casco. Combine antes, não depois.'],
    ],
    causes: [
      'Peça jogada no monte sem etiqueta. No fim do dia ninguém sabe de qual carro era.',
      'Foto só da peça nova montada. Sem foto da velha e do defeito, a prova fica incompleta.',
      'Destino não combinado: cliente quer levar, casco tem crédito ou descarte é perigoso. Cada caso pede registro.',
      'Peça de segurança ou contaminada tratada como lixo comum. Óleo, bateria, pneu e airbag pedem destino certo.',
    ],
    dontSwap: 'Não descarte a peça velha antes da entrega e da concordância do cliente, salvo risco ou regra de descarte registrada. Peça velha é prova do serviço e, em geral, pertence ao cliente.',
    tests: [
      ['1. Ao tirar a peça, etiquete na hora: placa ou ordem, data, peça e lado. 2. Fotografe a peça velha ao lado da etiqueta. 3. Guarde em caixa ou saco identificado.', 'Peça identificada pode ser mostrada, comparada e devolvida sem confusão.', 'Etiqueta depois, de memória, erra carro e lado. Se já misturou, assuma e não invente origem.'],
      ['1. Mostre o defeito na peça velha: folga, trinca, vazamento, desgaste ou medição. 2. Compare com a nova quando ajudar. 3. Anote que foi mostrado.', 'Cliente que vê o defeito entende a troca e confia na próxima.', 'Defeito interno nem sempre aparece. Nesse caso mostre o teste registrado, não force a peça para provar.'],
      ['1. Pergunte o destino: levar, deixar para descarte ou casco para crédito. 2. Registre a escolha na ordem. 3. Se for casco, anote valor e condição combinados.', 'Destino combinado antes evita briga na entrega e perda de crédito de casco.', 'Sem registro, não presuma que pode descartar ou ficar com a peça. Pergunte e anote.'],
      ['1. Para óleo, bateria, pneu, filtro e peça contaminada, separe no local certo da oficina. 2. Use coletor e logística reversa quando houver. 3. Não misture com lixo comum.', 'Descarte certo protege pessoas, ambiente e a oficina.', 'Peça com óleo escorrendo na caixa do cliente cria problema. Se ele levar, embale e avise do cuidado.'],
    ],
    mistakes: [
      'Jogar a peça velha fora e depois tentar explicar a troca só com palavras.',
      'Etiquetar com apelido que ninguém entende, sem placa nem ordem de serviço.',
      'Ficar com casco de valor sem combinar crédito ou devolução com o cliente.',
    ],
    safety: [
      'Peça pesada, cortante ou com mola e pressão pede manuseio com luva e apoio. Etiqueta não vale um corte.',
      'Bateria, óleo e produto químico longe de calor e de criança. Guarde em local próprio até o destino final.',
    ],
    tools: [
      'Etiquetas ou fita crepe larga e caneta que não apaga com óleo',
      'Caixas ou sacos resistentes identificados por ordem de serviço',
      'Celular para foto da peça velha com etiqueta',
      'Área separada para casco, descarte e peça aguardando cliente',
      'Proibido: guardar peça velha solta no chão da oficina até virar tropeço e mistura',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): cliente voltou dizendo que a batida continuava e duvidou da troca da bieleta. A peça velha estava etiquetada com placa e data, e a foto mostrava a coifa rasgada. Na bancada, a folga da velha apareceu na mão. O ruído novo vinha de outro ponto, provado em teste, e a conversa foi técnica, sem briga.',
    practice: 'Monte o padrão da sua bancada: etiqueta com placa, data, peça e lado. Etiquete uma peça velha de estudo, fotografe e guarde em caixa identificada. Escreva na ordem simulada o destino escolhido e como você mostraria o defeito ao cliente em uma frase simples.',
    practiceMinutes: 15,
    summary: 'Peça velha etiquetada é prova e respeito. Etiquete ao tirar, fotografe, mostre o defeito e combine o destino: levar, casco com crédito ou descarte certo. Sem etiqueta, a prova vira opinião.',
    glossary: [
      ['Casco', 'Peça velha que volta ao fornecedor para remanufatura, às vezes com crédito.'],
      ['Logística reversa', 'Caminho de volta da peça ou resíduo para reciclagem ou descarte correto.'],
      ['Etiqueta de peça', 'Identificação com placa ou ordem, data, peça e lado, feita na hora da retirada.'],
      ['Prova da peça', 'Conjunto de teste, foto e peça velha que mostra por que a troca foi feita.'],
    ],
  },
  'prova-4': {
    symptoms: [
      ['Manda foto para eu aprovar, não estou na oficina.', 'Cliente longe precisa ver prova clara: defeito, peça, preço e prazo, sem termo difícil.'],
      ['Aprovei pelo telefone, mas não era esse valor.', 'Aprovação sem registro vira discussão. Link com orçamento e aceite registrado protege os dois.'],
      ['Pode fazer tudo, depois a gente vê.', 'Autorização aberta é risco. Separe o aprovado do que ainda depende de diagnóstico ou preço.'],
    ],
    causes: [
      'Foto escura, tremida ou sem referência. Cliente não enxerga o defeito e não aprova com confiança.',
      'Orçamento misturado: peça, mão de obra e item opcional juntos, sem separar o urgente do que pode esperar.',
      'Aceite só de boca, sem data, valor e escopo. Memória de cada lado conta uma história.',
      'Link ou mensagem com dado a mais do cliente ou de outro carro. Privacidade também é confiança.',
    ],
    dontSwap: 'Não execute serviço fora do aprovado no link ou na ordem. Achou outro defeito, pare, prove, orce e peça novo aceite. Surpresa na conta destrói a confiança que a prova construiu.',
    tests: [
      ['1. Fotografe o defeito com luz, de perto e de longe para dar referência. 2. Aponte o ponto com dedo ou marcador. 3. Grave vídeo curto se houver folga, vazamento ou ruído.', 'Cliente enxerga onde é e o que está errado, mesmo sem entender de mecânica.', 'Foto que só mecânico entende não aprova serviço. Refaça com referência e frase simples antes de enviar.'],
      ['1. Monte a mensagem ou link: reclamação, prova, peça e mão de obra separados, total, prazo e o que pode esperar. 2. Diga o risco de não fazer quando houver.', 'Cliente decide com preço e consequência claros, sem pressão escondida.', 'Total sem separar item opcional gera recusa de tudo. Separe urgente, recomendado e opcional.'],
      ['1. Peça aceite registrado no link ou resposta clara na mensagem. 2. Confira valor e escopo aceitos. 3. Só então libere peça e serviço.', 'Aceite com data e valor fecha o combinado e evita discussão na entrega.', 'Aceite vago, como um joinha sem contexto, pede confirmação escrita do valor e do serviço.'],
      ['1. Ao terminar, envie foto da peça velha etiquetada e do serviço pronto. 2. Repita o teste de prova quando der. 3. Deixe o registro junto da ordem.', 'Cliente vê começo, meio e fim. A entrega vira conferência, não surpresa.', 'Não envie foto de outro carro nem dado de outro cliente. Confira placa e ordem antes de mandar.'],
    ],
    mistakes: [
      'Mandar foto do defeito sem preço, ou preço sem prova do defeito.',
      'Começar o serviço antes do aceite porque o cliente sempre aprova.',
      'Incluir serviço extra achado no caminho sem novo aceite registrado.',
    ],
    safety: [
      'Item de segurança recusado pelo cliente: registre a recusa, o risco explicado e a recomendação. Não libere como se estivesse resolvido.',
      'Não envie link ou foto com documento, endereço ou dado pessoal que o serviço não precisa mostrar.',
    ],
    tools: [
      'Celular com câmera limpa e lanterna para foto nítida',
      'Link do cliente ou mensagem com orçamento e aceite registrado',
      'Marcador ou dedo apontando o defeito na foto',
      'Ordem de serviço ligada ao aceite, com valor e escopo',
      'Proibido: foto de banco de imagem ou de outro carro para ilustrar defeito do cliente',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): cliente no trabalho recebeu vídeo curto da folga do terminal, foto da coifa rasgada e orçamento separado em urgente e opcional. Aprovou o urgente pelo link e adiou o opcional. Na entrega, recebeu foto da peça velha etiquetada e o teste de rua registrado. Pagou sem discussão porque viu cada passo.',
    practice: 'Monte uma aprovação simulada: foto ou descrição da prova, frase simples do defeito, peça e mão de obra separados, total, prazo e risco de não fazer. Peça para alguém ler e dizer se aprovaria e o que faltou. Ajuste até ficar claro para quem não é mecânico.',
    practiceMinutes: 20,
    summary: 'Link do cliente é prova com preço e aceite. Foto clara, orçamento separado, risco explicado e aceite registrado antes de executar. Achou mais defeito, novo aceite. No fim, foto da peça velha e teste repetido.',
    glossary: [
      ['Link do cliente', 'Página ou mensagem onde o cliente vê prova, orçamento e registra o aceite.'],
      ['Aceite registrado', 'Aprovação guardada com valor, escopo e data. Vale mais que combinado de boca.'],
      ['Escopo', 'O que está incluído no serviço aprovado. Fora do escopo pede novo aceite.'],
      ['Item opcional', 'Serviço que pode esperar sem risco imediato, separado do urgente no orçamento.'],
    ],
  },
  'prova-5': {
    symptoms: [
      ['A gente acerta quase sempre, não precisa anotar.', 'Sem placar, a memória lembra dos acertos e esquece dos retornos. Número simples mostra a verdade.'],
      ['Voltou o mesmo defeito, mas foi azar.', 'Retorno repetido no mesmo sistema é padrão, não azar. Placar por sistema mostra onde treinar e testar melhor.'],
      ['Trocamos a peça e resolveu, então o diagnóstico estava certo.', 'Resolver trocando não prova que era só aquilo, nem que a prova foi boa. Placar separa acerto com prova de acerto no chute.'],
    ],
    causes: [
      'Falta de registro de suspeita, teste e resultado. Sem antes, não dá para medir depois.',
      'Retorno tratado como serviço novo, sem ligar ao serviço anterior do mesmo carro.',
      'Pressa que pula causa barata e prova. O placar mostra em qual passo o erro nasce.',
      'Vergonha de anotar erro. Sem erro anotado, a equipe repete o mesmo caminho.',
    ],
    dontSwap: 'Não use placar para punir pessoa. Use para achar passo fraco do processo: reprodução, causa barata, medição ou prova final. Placar que vira castigo para de ser preenchido e perde a verdade.',
    tests: [
      ['1. Para cada serviço, anote: reclamação, suspeita, teste feito, peça trocada e resultado na prova final. 2. Marque se houve prova antes da troca.', 'Registro curto e sempre igual permite comparar serviços e aprender.', 'Ficha longa demais ninguém preenche. Poucos campos, preenchidos sempre, valem mais.'],
      ['1. Quando o carro voltar pelo mesmo defeito, ligue o retorno ao serviço anterior. 2. Anote sistema e causa achada. 3. Não apague o registro antigo.', 'Retorno ligado mostra se errou diagnóstico, peça, montagem ou prova final.', 'Tratar retorno como azar esconde padrão. Três retornos iguais pedem mudança de processo.'],
      ['1. Uma vez por semana ou por mês, conte: serviços, retornos, trocas sem prova e causas baratas que resolveram. 2. Olhe por sistema: suspensão, freio, elétrica.', 'Placar simples mostra onde a oficina acerta e onde perde dinheiro e confiança.', 'Não invente meta de fora. Compare a oficina com ela mesma ao longo do tempo.'],
      ['1. Escolha um passo fraco do placar. 2. Mude uma coisa só: checklist, foto obrigatória ou teste final. 3. Meça no período seguinte se melhorou.', 'Melhoria pequena e medida vira hábito. Mudar tudo junto não ensina o que funcionou.', 'Se não melhorou, revise o passo, não culpe a equipe de cara. Processo ruim derrota gente boa.'],
    ],
    mistakes: [
      'Anotar só os acertos e esconder retorno para o placar ficar bonito.',
      'Contar troca que resolveu como diagnóstico provado, mesmo sem teste antes.',
      'Mudar processo toda semana sem medir se a mudança anterior funcionou.',
    ],
    safety: [
      'Retorno em freio, direção ou suspensão entra no placar como alerta máximo e pede revisão imediata do processo.',
      'Placar nunca deve apressar liberação de carro inseguro para melhorar número de entrega.',
    ],
    tools: [
      'Planilha ou caderno simples com poucos campos fixos',
      'Ordem de serviço ligada ao retorno do mesmo carro',
      'Foto e teste final registrados para conferir acerto com prova',
      'Reunião curta de bancada para olhar o placar sem culpa',
      'Proibido: apagar ou reescrever retorno antigo para melhorar o placar',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): ao anotar por um mês, a oficina viu retornos de batida na frente sempre que a troca foi feita sem reproduzir o ruído. Mudaram um passo só: teste de rua e foto da folga antes de orçar suspensão. No período seguinte, os retornos desse tipo caíram e a equipe passou a confiar no registro.',
    practice: 'Monte um placar simples com 5 colunas: reclamação, suspeita, teste, peça trocada e resultado. Preencha com 5 serviços reais ou de estudo, marcando se houve prova antes da troca. Conte acertos com prova, acertos no chute e retornos. Escolha um passo para melhorar.',
    practiceMinutes: 25,
    summary: 'Placar de acerto transforma memória em aprendizado. Anote suspeita, teste, troca e resultado, ligue retorno ao serviço anterior e olhe por sistema. Melhore um passo por vez e meça. Erro anotado sem culpa vira processo melhor.',
    glossary: [
      ['Placar de acerto', 'Contagem simples de acertos, retornos e trocas sem prova, para melhorar o processo.'],
      ['Acerto com prova', 'Serviço em que o defeito foi provado antes da troca e conferido depois.'],
      ['Acerto no chute', 'Troca que resolveu sem prova antes. Resolveu, mas não ensina nem protege.'],
      ['Padrão de retorno', 'Mesmo tipo de volta repetido. Indica passo fraco do processo, não azar.'],
    ],
  },
};
