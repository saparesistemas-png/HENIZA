export const DEEP_RECEPCAO: Record<string, {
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
  'recep-1': {
    symptoms: [
      ['Cliente chega com pressa e diz: depois eu mando a foto', 'Tradução: a foto tem que ser agora, na entrada. Depois o carro já andou, lavou ou mexeu. Registre placa, KM, combustível e fotos antes de encostar no elevador.'],
      ['Cliente fala: o carro está do mesmo jeito que eu deixei', 'Tradução: ele está confiando na memória. A oficina precisa de prova com data. Fotografe frente, trás, os dois lados, painel com KM e qualquer risco, amassado ou trinca que já exista.'],
      ['Na entrega aparece um risco e o cliente diz: isso não estava aqui', 'Tradução: sem foto de entrada, vira palavra contra palavra. Com foto de entrada, vocês olham juntos, com calma, e resolvem sem briga.'],
    ],
    causes: [
      'Pular a entrada porque a oficina está cheia. É justamente no dia cheio que a confusão nasce.',
      'Fotografar só o defeito e esquecer o resto do carro. O risco discutido quase sempre é o que ninguém fotografou.',
      'Anotar KM de cabeça ou copiar do serviço passado. KM errado bagunça garantia, revisão e troca de óleo.',
      'Foto tremida, escura ou de longe demais. Foto que não dá para ler não serve como registro.',
    ],
    dontSwap: 'Não comece o serviço antes da entrada fechar. Não é trocar peça, mas é o mesmo erro: mexer antes de registrar. Primeiro placa, KM e fotos. Depois a chave vai para a bancada.',
    tests: [
      ['Confira a placa letra por letra com o carro na frente, não pela memória nem pela conversa antiga do WhatsApp.', 'Placa do registro igual à placa do carro, sem trocar letra parecida, como O por 0 ou I por 1.', 'Se não bater, pare e corrija na hora. Placa errada mistura dois carros e dois clientes no mesmo histórico.'],
      ['Fotografe o painel aceso, com KM e nível de combustível legíveis na mesma foto.', 'KM lido na foto igual ao KM anotado no checklist.', 'Se a foto ficar ilegível, tire outra antes de desligar. Não chute o número.'],
      ['Faça a volta completa sempre na mesma ordem: frente, lado do motorista, traseira, lado do passageiro, teto se der, e detalhes de avaria.', 'Quatro lados registrados, mais foto aproximada de cada avaria antiga, com o dedo ou uma moeda ao lado para dar tamanho.', 'Se faltar um lado, volte e complete. Entrada pela metade protege pela metade.'],
      ['Mostre ou envie o resumo da entrada ao cliente e peça um ok simples.', 'Cliente viu placa, KM e fotos, e confirmou que é o carro dele naquele estado.', 'Se ele apontar algo que faltou, fotografe na hora e acrescente. Corrigir na entrada é barato; corrigir na entrega é discussão.'],
    ],
    mistakes: [
      'Fotografar depois que o carro já foi lavado ou já subiu no elevador. A foto perde o valor de entrada.',
      'Guardar as fotos só no celular pessoal, sem ligar ao cadastro do carro. Na hora da dúvida, ninguém acha.',
      'Anotar sem avarias sem olhar de verdade. Escreva o que viu: risco na porta, trinca no para-brisa, roda ralada. Vazio não é registro.',
    ],
    safety: [
      'Foto de entrada é registro interno do serviço. Não poste foto com placa em rede social. Placa é dado que identifica o dono e entra no cuidado com privacidade e LGPD.',
      'Não fotografe documento, rosto de criança ou interior com objetos pessoais sem necessidade. Fotografe o carro e o painel, só o que o serviço pede.',
    ],
    tools: [
      'Celular com câmera limpa e espaço livre',
      'Checklist de entrada, no sistema ou em papel',
      'Lanterna pequena para foto em local escuro',
      'Pano para limpar a lente antes de fotografar',
      'Etiqueta ou prancheta para ligar foto, placa e ordem de serviço',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): um carro entra para freio em dia cheio. Na volta de fotos, a recepção registra um ralado na roda traseira e um risco no para-choque. Na entrega, o cliente aponta o risco achando que foi na oficina. A recepção abre a foto de entrada, com data e hora, e mostra o risco já lá. A conversa dura um minuto e termina com obrigado, em vez de virar desconto forçado ou cliente perdido.',
    practice: 'Pegue um carro da oficina ou de um conhecido, com permissão. Faça a entrada completa cronometrando: placa, KM, combustível e volta de fotos na ordem fixa. Depois peça para outra pessoa conferir só pelas fotos e dizer o estado do carro. Se ela conseguir, a entrada está boa. Repita até fechar em cerca de um minuto sem pular lado nenhum.',
    practiceMinutes: 20,
    summary: 'Entrada em um minuto é placa conferida, KM fotografado e volta completa de fotos, sempre na mesma ordem. Isso protege o cliente e a oficina, evita discussão de avaria e deixa o histórico do carro confiável para o próximo serviço.',
    glossary: [
      ['Checklist de entrada', 'Lista curta do que conferir quando o carro chega: placa, KM, combustível, avarias e fotos.'],
      ['KM', 'Quilometragem do carro no painel. Serve para revisão, garantia e histórico.'],
      ['Avaria anterior', 'Risco, amassado ou trinca que já estava no carro antes do serviço.'],
      ['Registro com data', 'Foto ou anotação guardada com dia e hora, que mostra como o carro entrou.'],
    ],
  },

  'recep-2': {
    symptoms: [
      ['Cliente diz: está fazendo um barulho estranho', 'Tradução: falta a condição. Pergunte onde parece, quando acontece, se é andando, freando, virando ou parado, e desde quando começou. Barulho sem condição vira caça ao tesouro na bancada.'],
      ['Cliente diz: às vezes não pega, mas agora está pegando', 'Tradução: defeito intermitente, que aparece e some. Registre se é de manhã, com motor quente ou frio, depois de chuva, com tanque baixo. É essa pista que ajuda o mecânico a reproduzir o defeito.'],
      ['Cliente diz: já troquei um monte de coisa e não resolveu', 'Tradução: peça a lista do que já foi trocado, onde e quando. Isso evita trocar de novo o que já é novo e aponta que o defeito talvez nunca foi testado, só chutado.'],
    ],
    causes: [
      'Anotar só a conclusão do cliente, tipo troca a bomba, em vez do sintoma que ele sente. Quem diagnostica é a oficina.',
      'Não perguntar desde quando. Defeito que começou depois de um serviço ou de uma batida conta outra história.',
      'Misturar relato com orçamento. Cliente ouve um valor solto no balcão e entende como preço fechado.',
      'Confiar na memória e escrever o relato só no fim do dia, quando os detalhes já sumiram.',
    ],
    dontSwap: 'Não aceite o diagnóstico pronto do cliente como ordem de troca. Anote o que ele sente e o que ele acha, separados. A troca só vem depois do teste. Relato bom não promete peça nem preço.',
    tests: [
      ['Faça as quatro perguntas sempre: o que acontece, quando acontece, desde quando, o que já foi trocado ou mexido.', 'Relato com sintoma, condição, tempo e histórico, em frases curtas.', 'Se faltar uma resposta, pergunte de outro jeito com exemplo: acontece mais de manhã ou depois que esquenta? Não deixe em branco sem tentar.'],
      ['Leia o resumo de volta para o cliente, com as palavras dele.', 'Cliente confirma: é isso mesmo, ou corrige um detalhe na hora.', 'Se ele corrigir, ajuste o texto antes de salvar. Resumo confirmado evita a frase eu não falei isso na entrega.'],
      ['Separe no registro o que é fato, o que é sensação e o que é palpite. Exemplo: fato, luz acesa; sensação, carro fraco na subida; palpite do cliente, acho que é vela.', 'Mecânico lê e sabe o que testar primeiro, sem confundir palpite com prova.', 'Se estiver tudo misturado, reescreva em três linhas curtas. Leva um minuto e economiza hora de bancada.'],
      ['Envie o resumo ao cliente pelo canal combinado e guarde o aceite dele.', 'Cliente respondeu ok ou corrigiu, e isso ficou registrado junto do serviço.', 'Se não responder, registre que foi enviado e siga só com o combinado no balcão. Não amplie o serviço sem novo aceite.'],
    ],
    mistakes: [
      'Escrever só cliente reclama de barulho. Isso não ajuda ninguém a achar o defeito.',
      'Interromper o cliente para já dar a solução. Primeiro escute inteiro, depois pergunte. Quem interrompe perde a pista boa.',
      'Usar palavra técnica que o cliente não entende e ele só acena com a cabeça. Fale simples: quando pisa no freio, quando vira a direção, quando liga de manhã.',
    ],
    safety: [
      'Relato pode trazer dado pessoal, como endereço, rotina e telefone. Guarde só o que o serviço precisa e não repasse em grupo ou rede social. É cuidado básico de privacidade e LGPD.',
      'Se o relato indicar risco, como freio falhando, direção dura ou cheiro forte de combustível, avise o cliente com clareza e registre o aviso. Não libere como se fosse defeito comum.',
    ],
    tools: [
      'Roteiro curto de perguntas colado no balcão',
      'Campo de relato no sistema ou folha de ordem de serviço',
      'Celular para gravar áudio do relato, só com permissão do cliente',
      'WhatsApp da oficina para enviar o resumo e guardar o aceite',
      'Caneta e bloco para anotar na hora, sem depender da memória',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): o cliente chega dizendo que o carro falha. Com as quatro perguntas, a recepção descobre que falha só na primeira partida da manhã, começou depois da troca do filtro em outro lugar e piora com tanque baixo. O mecânico já começa testando pressão de combustível na partida fria, em vez de trocar vela e cabo no chute. O relato de dois minutos encurtou o diagnóstico.',
    practice: 'Treine com um colega fazendo papel de cliente vago. Ele só diz está estranho. Você faz as quatro perguntas, escreve o resumo em três linhas e lê de volta. Troquem os papéis com outro defeito. Repita até o resumo sair completo sem você prometer peça nem preço.',
    practiceMinutes: 25,
    summary: 'Relato bom tem sintoma, condição, desde quando e o que já foi mexido, confirmado pelo cliente. Isso é triagem de verdade: o mecânico testa certo, a oficina não troca no chute e a entrega não vira discussão.',
    glossary: [
      ['Relato', 'O que o cliente conta que sente no carro, com as palavras dele.'],
      ['Condição do defeito', 'Quando o problema aparece: frio, quente, andando, freando, virando, de manhã.'],
      ['Intermitente', 'Defeito que aparece e some. Precisa de pista boa para ser reproduzido no teste.'],
      ['Triagem', 'Primeira separação do caso na recepção, para o mecânico começar pelo teste certo.'],
    ],
  },

  'recep-3': {
    symptoms: [
      ['Cliente diz: pode filmar, sem problema, só falando no balcão', 'Tradução: consentimento falado some. Registre o sim por escrito ou em mensagem, dizendo o que será mostrado: o serviço, sem placa, sem rosto e sem nome, ou com o que ele autorizar.'],
      ['Cliente diz: filma, mas não mostra minha placa', 'Tradução: ele autorizou o serviço, não a identificação. Enquadre só a peça e a mão do mecânico, confira o fundo e a legenda antes de publicar.'],
      ['Um colega diz: o carro ficou bonito, posta aí com a placa mesmo', 'Tradução: placa identifica o dono e mostra onde o carro esteve. Sem autorização clara para isso, não posta. Por padrão, placa fica fora do vídeo.'],
    ],
    causes: [
      'Gravar primeiro e pedir permissão depois. Depois de publicado, tirar do ar não apaga cópia nem print.',
      'Achar que consentimento para o serviço vale para propaganda. São coisas diferentes: consertar o carro é uma autorização, usar a imagem é outra.',
      'Esquecer o fundo do vídeo: placa de outro carro, rosto de cliente esperando, documento no balcão, endereço na fachada.',
      'Guardar vídeo e foto de cliente em celular pessoal sem controle, misturado com foto de família e grupo de conversa.',
    ],
    dontSwap: 'Não publique nada de cliente sem consentimento registrado antes da gravação. E mesmo com consentimento, não mostre placa por padrão. A prova do serviço vende sem expor ninguém.',
    tests: [
      ['Antes de ligar a câmera, pergunte e registre: posso gravar o serviço do seu carro para mostrar o trabalho da oficina, sem placa, sem seu rosto e sem seu nome?', 'Cliente responde sim ou não, e a resposta fica guardada junto do serviço, com data.', 'Se disser não, não grave para publicar. Foto interna de entrada e de prova para ele mesmo continuam valendo, porque são do serviço dele.'],
      ['Confira o enquadramento antes de gravar: o que aparece atrás da peça, dos lados e no reflexo?', 'Só peça, ferramenta e bancada na tela. Sem placa, rosto, documento ou outro cliente.', 'Se aparecer algo que identifica, mude o ângulo ou cubra. Não conte com editar depois se dá para evitar agora.'],
      ['Assista ao vídeo inteiro antes de publicar, pausando no começo, no meio e no fim.', 'Nenhum quadro mostra placa, rosto sem autorização, nome na ordem de serviço ou endereço do cliente.', 'Se escapar um quadro, corte, borre ou regrave aquele trecho. Publicar e torcer não é método.'],
      ['Confira legenda, capa e áudio com a mesma atenção do vídeo.', 'Legenda fala de modelo, defeito e cidade, sem nome do cliente, sem placa e sem apelido que identifique.', 'Se o áudio citou nome ou placa, regrave a narração ou corte o trecho antes de subir.'],
    ],
    mistakes: [
      'Pedir consentimento de um jeito que pressiona: todo mundo deixa, só você não. Cliente constrangido diz sim e depois se arrepende.',
      'Usar foto antiga de outro serviço achando que a autorização vale para sempre e para tudo. Autorização tem limite do que foi combinado.',
      'Responder comentário contando dado do cliente, como nome, bairro ou quanto ele pagou. Comentário público não é lugar de dado pessoal.',
    ],
    safety: [
      'Placa, rosto, nome, telefone e endereço são dados pessoais. A LGPD pede cuidado: coletar só o necessário, usar só para o fim combinado e guardar com acesso controlado. Na dúvida, esconda.',
      'Se o cliente pedir para apagar vídeo ou foto dele, apague e confirme para ele. Consentimento pode ser retirado, e respeitar isso protege a confiança e a oficina.',
    ],
    tools: [
      'Texto curto de consentimento no sistema, papel ou mensagem',
      'Fita ou pano para cobrir placa quando o carro aparece de fundo',
      'Editor simples no celular para cortar e borrar trecho',
      'Pasta separada e organizada para mídia autorizada',
      'Checklist de conferência antes de publicar',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): a oficina grava a troca de uma pastilha no fim da vida, com consentimento registrado e sem placa. Na conferência antes de publicar, percebem o reflexo da placa no para-choque brilhando. Cortam dois segundos e mudam a capa. O vídeo sobe limpo, mostra a prova e nenhum cliente é exposto. A conferência de um minuto evitou o problema.',
    practice: 'Escreva a frase de pedido de consentimento com suas palavras, curta e sem pressão. Depois grave um vídeo de treino de 20 segundos de uma peça na bancada e faça a conferência completa: fundo, reflexo, áudio e legenda. Peça para um colega procurar qualquer dado que identifique alguém. Se ele não achar, o treino passou.',
    practiceMinutes: 20,
    summary: 'Consentimento vem antes da câmera, fica registrado e tem limite claro. Placa, rosto e nome ficam fora por padrão. Privacidade não atrapalha o marketing da oficina; ela é parte da confiança que faz o cliente voltar.',
    glossary: [
      ['Consentimento', 'Permissão clara do cliente para um uso específico, como gravar e publicar o serviço.'],
      ['Dado pessoal', 'Informação que identifica uma pessoa: nome, placa, rosto, telefone, endereço.'],
      ['LGPD', 'Lei brasileira de proteção de dados pessoais. Pede usar dado só para o fim combinado e guardar com cuidado.'],
      ['Enquadramento', 'O que a câmera mostra na tela, incluindo fundo e reflexo.'],
    ],
  },

  'recep-4': {
    symptoms: [
      ['Você grava e fala: hoje a gente vai estar fazendo aqui um serviço nesse carro que chegou para a gente', 'Tradução: começo fraco, ninguém fica. Comece pelo sintoma ou pela prova: essa pastilha acabou e o disco já está riscando. Frase curta, direto ao ponto.'],
      ['O vídeo tem três minutos de explicação e a peça aparece só no fim', 'Tradução: a prova tem que aparecer cedo. Mostre medição, folga ou peça gasta nos primeiros segundos e depois explique. Quem assiste decide rápido se continua.'],
      ['Você termina o vídeo sem dizer onde fica a oficina nem o que fazer', 'Tradução: faltou a chamada. Feche simples: se o seu faz esse barulho, traz para a gente testar antes de trocar. Nome da oficina e cidade, sem expor o cliente.'],
    ],
    causes: [
      'Gravar sem roteiro, falando o que vem na cabeça. Sai longo, repetido e sem prova.',
      'Querer explicar tudo do sistema em um vídeo só. Um vídeo, um defeito, uma prova.',
      'Filmar de longe, com barulho da oficina por cima da voz. Quem não entende, sai do vídeo.',
      'Mostrar só a peça nova na caixa. Peça nova qualquer um mostra; a prova é a velha condenada e a medição.',
    ],
    dontSwap: 'Não grave vídeo de achismo: acho que era isso, trocamos e resolveu. Mostre a prova antes da troca: multímetro na tela, folga na mão, pastilha no fim, vazamento aparecendo. Sem prova, é só propaganda vazia.',
    tests: [
      ['Monte o roteiro em cinco frases curtas: gancho, sintoma, prova, peça condenada, chamada da oficina.', 'Cada frase cabe em uma respiração e o total fecha entre 30 e 60 segundos falando normal.', 'Se passar do tempo, corte explicação, nunca a prova. Vídeo curto e claro vale mais que aula longa.'],
      ['Leia o roteiro em voz alta cronometrando, antes de gravar.', 'Leitura natural, sem correr, dentro do tempo combinado.', 'Se travar em palavra difícil, troque pela palavra de balcão que você usa com cliente.'],
      ['Grave a prova de perto, com a tela do instrumento ou a folga bem visível, e confira o som com fone.', 'Dá para ver o número ou o movimento e entender cada palavra.', 'Se não der para ver ou ouvir, regrave só esse trecho. Prova ilegível não prova nada.'],
      ['Mostre a peça velha ao lado da nova e diga, em uma frase, por que ela condenou.', 'Quem assiste entende o motivo da troca sem precisar ser mecânico.', 'Se a frase ficar confusa, simplifique: gastou até o fim, quebrou aqui, vazava por aqui.'],
    ],
    mistakes: [
      'Começar com logo longa e música alta. O sintoma e a prova são o começo; a marca fecha o vídeo.',
      'Falar preço fechado de serviço no vídeo. Preço depende do carro e do teste. Convide para diagnosticar, não prometa valor.',
      'Gravar na vertical um dia, na horizontal no outro, sem padrão. Para rede social de celular, grave na vertical e enquadre a peça no centro.',
    ],
    safety: [
      'Só grave para publicar com consentimento registrado, sem placa, sem rosto e sem nome do cliente, como na lição anterior. Confira fundo e reflexo antes de apertar o botão.',
      'Não grave com o carro em movimento, no elevador subindo ou com a mão perto de parte girando só para fazer cena bonita. Segurança primeiro, vídeo depois.',
    ],
    tools: [
      'Celular na vertical, lente limpa',
      'Tripé simples ou apoio firme na bancada',
      'Roteiro curto no papel ou teleprompter no celular',
      'Instrumento da prova: multímetro, relógio comparador ou a própria peça',
      'Fone para conferir o áudio antes de publicar',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): roteiro de freio em cinco frases. Gancho: esse barulho ao frear tem motivo. Sintoma: cliente ouvia raspando. Prova: pastilha sem material, mostrada de perto ao lado da nova. Peça condenada: gastou até o ferro e começou a riscar o disco. Chamada: ouviu raspando, traz para testar antes de trocar. Gravado em menos de um minuto, com consentimento e sem placa, o vídeo explica o serviço para o cliente e ainda serve de vitrine honesta da oficina.',
    practice: 'Escolha um serviço simples já feito ou uma peça velha guardada. Escreva as cinco frases, leia cronometrando e grave na vertical mostrando a prova de perto. Assista com fone e anote onde cortaria. Regrave uma vez só, mais curto e mais claro. Guarde como treino, sem publicar se não tiver consentimento de cliente envolvido.',
    practiceMinutes: 35,
    summary: 'Vídeo bom de oficina tem 30 a 60 segundos, cinco frases curtas e a prova na tela. Gancho, sintoma, medição, peça velha e chamada. É marketing que nasce do serviço bem feito, sem expor o cliente.',
    glossary: [
      ['Gancho', 'Primeira frase do vídeo, que faz a pessoa continuar assistindo.'],
      ['Prova', 'Medição, folga, vazamento ou peça gasta mostrada na tela, que justifica a troca.'],
      ['Teleprompter', 'Texto do roteiro rolando na tela do celular para ler enquanto grava.'],
      ['Chamada', 'Frase final que diz o próximo passo: trazer para testar, com nome e cidade da oficina.'],
    ],
  },

  'recep-5': {
    symptoms: [
      ['A legenda sai assim: serviço feito, obrigado pela preferência', 'Tradução: legenda fraca não diz nada. Escreva modelo do carro, defeito e cidade: freio raspando resolvido, pastilha no fim, oficina na sua cidade. Quem procura esse defeito precisa se reconhecer.'],
      ['Você coloca vinte hashtags de tudo que é assunto', 'Tradução: hashtag demais vira bagunça. Use poucas e ligadas ao serviço: o defeito, a peça, a cidade e o nome da oficina. Qualidade antes de quantidade.'],
      ['Nos comentários perguntam: quanto custa para o meu carro?', 'Tradução: não feche preço no comentário. Responda com método: depende do teste, traz que a gente mede e mostra a prova antes de trocar. Convide para o canal da oficina.'],
    ],
    causes: [
      'Publicar com pressa, sem reler legenda, capa e áudio. É aí que escapa placa, nome ou palavra errada.',
      'Copiar legenda de outro vídeo e esquecer de trocar modelo e defeito. Legenda errada quebra a confiança.',
      'Postar e sumir. Comentário sem resposta esfria o cliente que estava interessado.',
      'Prometer que o sistema posta sozinho em todas as redes. O caminho honesto é preparar legenda e arquivo, e subir no aplicativo de cada rede escolhida.',
    ],
    dontSwap: 'Não publique antes da conferência final de privacidade e legenda. E não troque a prova por promessa: nada de garantimos o menor preço ou resolvemos qualquer defeito. Mostre o método e convide para testar.',
    tests: [
      ['Monte a legenda em três partes: defeito e modelo, o que a prova mostrou, chamada com oficina e cidade.', 'Quem lê entende o serviço em poucos segundos, sem dado do cliente.', 'Se a legenda falar só da oficina e não do defeito, reescreva começando pelo problema que o cliente sente.'],
      ['Escolha poucas hashtags ligadas ao tema: peça ou defeito, tipo de serviço, cidade e oficina.', 'Hashtags que um cliente da sua cidade realmente procuraria.', 'Se tiver hashtag de assunto que não está no vídeo, tire. Atrair público errado não enche a agenda.'],
      ['Faça a conferência final: vídeo, capa, legenda, áudio e localização.', 'Sem placa, sem rosto sem autorização, sem nome de cliente e sem endereço dele. Localização, só a da oficina, se quiser marcar.', 'Se achar qualquer dado pessoal, corrija antes de publicar. Depois de publicado, apagar não garante que ninguém viu.'],
      ['Publique nas redes escolhidas subindo o arquivo no aplicativo de cada uma, com a legenda copiada e conferida.', 'Vídeo no ar com a legenda certa em cada rede, sem depender de promessa de postagem automática.', 'Se uma rede recusar o arquivo, confira formato e tamanho, ajuste e suba de novo. Registre onde foi publicado para responder comentários depois.'],
    ],
    mistakes: [
      'Marcar o cliente na publicação sem ele ter pedido. Consentimento para gravar não é consentimento para marcar.',
      'Responder comentário discutindo ou expondo outro cliente para se defender. Responda curto, com método, e leve a conversa para o canal da oficina.',
      'Apagar comentário de dúvida honesta. Dúvida respondida com prova vira confiança para quem lê depois.',
    ],
    safety: [
      'Legenda, hashtag e comentário também são dado público: nada de placa, nome, telefone ou endereço de cliente. Modelo, defeito e cidade vendem sem expor ninguém, no cuidado da LGPD.',
      'Se alguém comentar dado pessoal próprio ou de terceiro, não repita na resposta. Oriente a falar pelo canal da oficina e, se preciso, oculte o comentário conforme a regra da rede.',
    ],
    tools: [
      'Legenda pronta e revisada, copiada para cada rede',
      'Arquivo do vídeo conferido, com capa escolhida',
      'Lista curta de hashtags do serviço e da cidade',
      'Aplicativos das redes escolhidas, com login da oficina',
      'Registro simples de onde publicou e dos comentários para responder',
    ],
    caseStudy: 'Exemplo de bancada (ilustrativo): o vídeo da pastilha sobe com legenda dizendo o defeito, o modelo de forma geral e a cidade, sem nome nem placa. Nos comentários, um dono do mesmo modelo pergunta se o barulho dele pode ser igual. A oficina responde que pode ser, mas só o teste confirma, e convida para medir e ver a prova. A resposta honesta, sem preço fechado e sem promessa, transforma comentário em visita ao balcão.',
    practice: 'Pegue o vídeo de treino da lição anterior ou um serviço já autorizado. Escreva a legenda em três partes, escolha poucas hashtags e faça a conferência final em voz alta, item por item. Peça para um colega ler só a legenda e dizer qual defeito, qual serviço e qual cidade ele entendeu. Se ele acertar sem ver o vídeo, a legenda está pronta.',
    practiceMinutes: 25,
    summary: 'Publicar bem é legenda com modelo, defeito e cidade, poucas hashtags certas, conferência de privacidade e resposta aos comentários com o mesmo método da bancada: prove antes de trocar. Sem expor cliente e sem prometer o que não depende só da oficina.',
    glossary: [
      ['Legenda', 'Texto que acompanha o vídeo e explica defeito, serviço e chamada.'],
      ['Hashtag', 'Palavra com jogo da velha que ajuda a encontrar o vídeo por assunto e cidade.'],
      ['Capa', 'Imagem que aparece antes de o vídeo tocar. Deve mostrar a prova, sem placa.'],
      ['Chamada para ação', 'Convite claro no fim: trazer para testar, falar com a oficina, agendar diagnóstico.'],
    ],
  },
};
