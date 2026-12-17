/**
 * Perspectiva de aprendizado de cada seção do curso completo
 * "OficIA - da recepção à entrega", na ordem das 15 seções.
 * Cada introdução situa a seção no fluxo da oficina, diz o que o
 * aluno vai saber fazer, por que importa, o erro que ela evita e
 * como saber que aprendeu. Curso livre: sem promessa de diploma.
 */
export type SectionIntro = {
  /** Onde a seção entra no fluxo recepção -> entrega. */
  perspectiva: string;
  /** O que o aluno vai saber fazer ao final da seção. */
  competencias: string[];
  /** Por que importa para cliente, oficina, dinheiro e confiança. */
  importancia: string;
  /** O que vem antes e o que vem depois na cadeia. */
  fluxo: string;
  /** Erro que esta seção evita. */
  erroEvita: string;
  /** Como saber que aprendeu: prática + avaliação nota mínima 60. */
  comoSaber: string;
};

export const SECTION_INTROS: SectionIntro[] = [
  { // 1 Recepção e atendimento
    perspectiva: 'É a primeira porta do fluxo: o carro ainda não foi tocado, mas é aqui que nasce (ou se perde) a prova de como ele entrou e do que o cliente relatou.',
    competencias: ['Registrar placa, KM e fotos guiadas da entrada em poucos minutos', 'Ouvir o relato com a condição do defeito: quando acontece, desde quando, o que já foi trocado', 'Confirmar com o cliente o resumo da entrada antes de o carro ir para a triagem'],
    importancia: 'Entrada bem registrada evita discussão de avaria, dá matéria-prima para o diagnóstico e mostra profissionalismo logo no primeiro contato — confiança que depois aprova orçamento.',
    fluxo: 'Antes: o cliente chega com um problema. Depois: a triagem recebe relato e registro completos, sem precisar adivinhar nada.',
    erroEvita: 'Carro que entra sem foto nem relato vira o clássico "já estava assim" na entrega.',
    comoSaber: 'Você faz uma entrada completa, com fotos na ordem e relato utilizável, e aprova na avaliação da seção com nota mínima 60.',
  },
  { // 2 Triagem e diagnóstico
    perspectiva: 'Aqui o relato vira plano: antes de desmontar qualquer coisa, você decide o que testar, em que ordem e com que prioridade.',
    competencias: ['Transformar sintoma e condição em plano de teste escrito', 'Separar prioridade: segurança primeiro, depois carro imobilizado, depois o agendável', 'Combinar prazo e valor do diagnóstico antes de começar'],
    importancia: 'Triagem boa economiza bancada e prazo: ninguém desmonta o carro inteiro atrás de um defeito que um teste simples provava. E diagnóstico orçado é serviço pago, não favor.',
    fluxo: 'Antes: a recepção entregou relato e registro. Depois: elétrica, scanner e os sistemas recebem um plano, não um palpite.',
    erroEvita: 'Prometer prazo e preço sem triar — o caminho mais curto para atraso e discussão com o cliente.',
    comoSaber: 'Diante de um relato novo, você escreve sintoma, condição e teste que prova a causa antes de pegar a chave, e tira nota mínima 60 na avaliação.',
  },
  { // 3 Elétrica base
    perspectiva: 'É a base que decide quase todo diagnóstico elétrico: alimentação, massa e conexão vêm antes de qualquer componente acusado.',
    competencias: ['Medir tensão da bateria em repouso e com o motor carregando', 'Medir queda de tensão no positivo e na massa com o circuito trabalhando', 'Inspecionar conector e chicote: pino recuado, oxidação, fio rompido'],
    importancia: 'Boa parte dos defeitos elétricos mora no caminho, não na peça. Quem mede o caminho não troca alternador, sensor ou módulo à toa — e não paga a peça do próprio bolso no retorno.',
    fluxo: 'Antes: a triagem apontou onde testar. Depois: o scanner e a injeção são lidos sobre uma base elétrica conferida.',
    erroEvita: 'Condenar a peça acusada sem conferir se ela recebe alimentação e massa boas.',
    comoSaber: 'Você registra valor medido × valor esperado do manual e aponta onde está a queda, com nota mínima 60 na avaliação da seção.',
  },
  { // 4 Scanner e injeção
    perspectiva: 'O scanner entra como testemunha, não como juiz: o código de falha aponta onde testar, e a medição do sinal decide.',
    competencias: ['Salvar código, freeze frame e condição do defeito antes de apagar qualquer coisa', 'Medir sinal de sensor e atuador conferindo alimentação e massa dele', 'Explicar o código em linguagem de balcão: o que ele diz e o que ele não diz'],
    importancia: 'Código tratado como sentença gera troca em cascata: sensor novo, defeito igual, cliente desconfiado. Código tratado como pista gera diagnóstico que acerta de primeira.',
    fluxo: 'Antes: a base elétrica foi conferida. Depois: a causa provável, já testada, segue para a prova da peça.',
    erroEvita: 'Apagar o código e trocar o sensor acusado sem medir nada.',
    comoSaber: 'Você pega um código qualquer e monta o teste que confirma ou descarta a causa, com nota mínima 60 na avaliação.',
  },
  { // 5 Freios: diagnóstico
    perspectiva: 'Freio é segurança: esta seção ensina a diagnosticar o sistema inteiro antes de orçar qualquer troca.',
    competencias: ['Ler o sintoma: pedal, ruído, vibração, puxada e luz de aviso', 'Conferir fluido, mangueiras e vazamento — nível baixo é sintoma, não diagnóstico', 'Medir pastilha e disco e registrar com foto'],
    importancia: 'Diagnóstico de freio bem feito protege o cliente na rua e a oficina na garantia. Medição registrada também aprova o serviço sem discussão.',
    fluxo: 'Antes: a triagem colocou freio como prioridade de segurança. Depois: a próxima seção executa o serviço com prova.',
    erroEvita: 'Completar o fluido sem descobrir por que baixou, ou trocar pastilha sem medir o disco.',
    comoSaber: 'Você fecha um diagnóstico de freio com medição e foto da peça gasta, e aprova na avaliação com nota mínima 60.',
  },
  { // 6 Freios: serviço e prova
    perspectiva: 'Aqui o diagnóstico vira serviço: troca bem montada, sangria certa e prova de que o freio voltou a frear como deve.',
    competencias: ['Trocar pastilha e disco com limpeza, lubrificação certa e torque', 'Fazer a sangria na ordem do manual até o pedal ficar firme', 'Provar o serviço: medição antiga × nova, teste de rua e peça velha etiquetada'],
    importancia: 'Serviço de freio sem prova volta fazendo ruído ou com pedal estranho — e retorno de freio destrói confiança. Prova registrada fecha a entrega.',
    fluxo: 'Antes: o diagnóstico mediu e fotografou. Depois: a prova alimenta a aprovação do cliente e a entrega.',
    erroEvita: 'Entregar sem teste e sem medição, torcendo para o pedal estar bom.',
    comoSaber: 'Pedal firme provado no teste, medição registrada e nota mínima 60 na avaliação da seção.',
  },
  { // 7 Suspensão e direção: encontrar
    perspectiva: 'Ruído e folga se provam antes de levantar o carro: reproduzir a condição do barulho é metade do diagnóstico.',
    competencias: ['Reproduzir o ruído na condição em que ele aparece, com o cliente junto se precisar', 'Demonstrar a folga com medição ou vídeo curto, não com chute', 'Separar o que é segurança do que é conforto e pode agendar'],
    importancia: 'Suspensão condenada no palpite troca conjunto inteiro e o barulho continua. Folga demonstrada aprova a peça certa e só ela.',
    fluxo: 'Antes: freios fecharam o outro sistema de segurança. Depois: a troca e a entrega usam o defeito já provado.',
    erroEvita: 'Condenar amortecedor por um barulho que era de bieleta, coxim ou terminal.',
    comoSaber: 'Você mostra a folga ou o ruído de um jeito que o cliente entende em segundos, com nota mínima 60 na avaliação.',
  },
  { // 8 Suspensão e direção: troca e entrega
    perspectiva: 'Troca de suspensão e direção se avalia em conjunto e se entrega com geometria conferida — não é só apertar parafuso.',
    competencias: ['Avaliar amortecedor, mola, coxim e batente como conjunto', 'Diagnosticar direção conferindo caixa, terminal e, na elétrica, alimentação e massa antes de condenar', 'Entregar com alinhamento e prova de antes/depois'],
    importancia: 'Conjunto avaliado evita retorno por peça vizinha morta; alinhamento provado evita pneu gasto e volante torto, que o cliente percebe no primeiro quarteirão.',
    fluxo: 'Antes: o defeito foi encontrado e demonstrado. Depois: motor e câmbio entram como os sistemas pesados do curso.',
    erroEvita: 'Entregar sem geometria, ou condenar caixa de direção elétrica sem olhar a alimentação dela.',
    comoSaber: 'Você entrega o carro alinhado, com antes/depois registrado, e tira nota mínima 60 na avaliação.',
  },
  { // 9 Motor e câmbio
    perspectiva: 'São as decisões mais caras da oficina. Esta seção dá as noções essenciais para testar antes de abrir — e para saber o seu limite.',
    competencias: ['Ler compressão, fumaça, ruído e vazamento antes de orçar abertura de motor', 'Conferir pressão de óleo, arrefecimento e sincronismo pelo manual', 'Separar embreagem de câmbio manual e, no automático/CVT, conferir fluido, códigos e adaptações antes de condenar a caixa'],
    importancia: 'Retífica ou caixa condenada sem teste é a troca sem necessidade mais cara que existe. Noção essencial bem aplicada protege o cliente, o caixa da oficina e a sua reputação.',
    fluxo: 'Antes: os sistemas de segurança foram fechados. Depois: tudo o que foi diagnosticado passa pelo método da prova da peça.',
    erroEvita: 'Orçar retífica ou câmbio novo no palpite, sem um único teste registrado.',
    comoSaber: 'Você separa suspeita de prova em motor e câmbio e sabe dizer o próximo teste — com nota mínima 60 na avaliação.',
  },
  { // 10 Prova da peça
    perspectiva: 'É o coração do método OficIA: peça só é condenada com prova — medição, foto ou teste. Sem prova, é suspeita declarada.',
    competencias: ['Classificar cada peça do orçamento: suspeita a confirmar ou condenada com prova', 'Descartar as causas baratas primeiro: conector, massa, fusível, relé, chicote', 'Etiquetar a peça velha e registrar o destino dela na retirada'],
    importancia: 'É aqui que a oficina ganha o que o mercado perdeu: confiança verificável. Cliente que vê a prova aprova, paga e indica — e a oficina para de bancar troca errada.',
    fluxo: 'Antes: todos os diagnósticos do curso chegam aqui. Depois: a prova pronta alimenta a aprovação do cliente.',
    erroEvita: 'Orçar peça cara como se estivesse condenada, pulando a causa barata que resolvia.',
    comoSaber: 'Cada peça do seu orçamento tem prova anexada ou o aviso honesto de suspeita, com nota mínima 60 na avaliação.',
  },
  { // 11 Aprovação do cliente
    perspectiva: 'Prova boa merece apresentação boa: o cliente aprova vendo o que foi medido, quanto custa cada parte e o que acontece se não fizer.',
    competencias: ['Montar a aprovação com prova, peça e mão de obra separadas e prazo claro', 'Registrar o aceite do cliente com data e hora, sem depender de telefonema', 'Ler o placar de acerto da oficina e tratar retorno como aprendizado, não vergonha'],
    importancia: 'Aprovação clara destrava o serviço, o Pix e a agenda. E placar honesto vira argumento de venda: oficina que prova não precisa baixar preço para convencer.',
    fluxo: 'Antes: a prova da peça ficou pronta. Depois: serviço aprovado anda para a execução por setores.',
    erroEvita: 'Pedir aprovação só pelo preço, sem prova — o cliente liga desconfiado ou some.',
    comoSaber: 'Você monta uma aprovação que o cliente entende sozinho no celular, com nota mínima 60 na avaliação da seção.',
  },
  { // 12 Execução e logística reversa
    perspectiva: 'Serviço aprovado precisa andar: cada carro com setor, responsável e prazo — e cada peça velha com destino certo.',
    competencias: ['Executar por setores com controle de qualidade antes da entrega', 'Classificar a peça velha por tipo e registrar na fila de coleta', 'Dar baixa com comprovante e crédito de casco confirmado, com transparência para o cliente'],
    importancia: 'Carro parado sem dono é atraso e cliente ligando. Peça velha com destino certo é meio ambiente, crédito que abate do cliente e o fechamento honesto da prova da peça.',
    fluxo: 'Antes: o cliente aprovou com prova. Depois: a entrega confere tudo com o cliente.',
    erroEvita: 'Peça velha no lixo comum, sem etiqueta nem baixa — e carro esquecido no pátio.',
    comoSaber: 'Conferência final registrada e fila de coleta baixada com comprovante, com nota mínima 60 na avaliação.',
  },
  { // 13 Entrega, pós-venda e fechar o caso
    perspectiva: 'A entrega fecha o serviço, mas o caso fechado é o que faz a oficina aprender: o que era de verdade fica registrado.',
    competencias: ['Entregar conferindo item a item, com a peça velha ou o destino dela', 'Explicar e registrar a garantia e o que observar nos primeiros dias', 'Fechar o caso com a causa real, custo e tempo — e agendar o pós-venda'],
    importancia: 'Cliente bem entregue volta e indica. Caso bem fechado vira memória: o próximo carro com o mesmo sintoma é diagnosticado mais rápido e com mais acerto.',
    fluxo: 'Antes: a execução terminou com qualidade conferida. Depois: o caso provado vira vídeo e indicador de gestão.',
    erroEvita: 'Entregar sem conferir e fechar sem registrar a causa — o aprendizado se perde e o retorno vira discussão.',
    comoSaber: 'Você entrega, explica a garantia e fecha o caso completo, com nota mínima 60 na avaliação da seção.',
  },
  { // 14 Vídeo e marketing
    perspectiva: 'A prova que você já produz no serviço vira o melhor anúncio da oficina — desde que com consentimento e sem expor o cliente.',
    competencias: ['Gravar só com consentimento, escondendo placa, rosto e documento', 'Montar roteiro curto de 30 a 60 segundos mostrando sintoma, medição e prova', 'Escrever legenda e publicar nas redes sem dado do cliente'],
    importancia: 'Vídeo de prova traz cliente que já chega confiando, sem gastar com anúncio. É o trabalho bem feito vendendo o próximo serviço.',
    fluxo: 'Antes: o caso foi fechado com prova. Depois: cliente novo entra pela recepção — o ciclo recomeça, agora com reputação.',
    erroEvita: 'Filmar placa ou rosto sem consentimento, ou postar vídeo longo que nunca mostra a prova.',
    comoSaber: 'Você produz um vídeo curto, publicável e com a prova na tela, com nota mínima 60 na avaliação.',
  },
  { // 15 Administração, finanças e gestão
    perspectiva: 'Fecha o curso olhando a empresa inteira: oficina tecnicamente boa também precisa de preço, caixa e equipe sob controle.',
    competencias: ['Calcular a hora da oficina e precificar com margem sobre o preço de venda', 'Somar custo fixo, montar o fluxo de caixa e achar o ponto de equilíbrio', 'Controlar estoque de giro, indicadores, retorno de garantia e formação da equipe'],
    importancia: 'Oficina quebra por caixa, não por falta de serviço: preço copiado do vizinho vende prejuízo com a agenda cheia. Gestão simples mantém a empresa viva para o método funcionar.',
    fluxo: 'Antes: todas as etapas do serviço foram aprendidas. Depois: você volta à recepção com preço e prazo que a empresa sustenta.',
    erroEvita: 'Pátio cheio e caixa vazio no fim do mês, sem saber em que número a oficina empata.',
    comoSaber: 'Você calcula hora, margem e ponto de equilíbrio com números de treino — e depois com os da sua oficina — tirando nota mínima 60 na avaliação e partindo para a prova final.',
  },
  { // 16 Comercial e jurídico (auditoria dos doutores)
    perspectiva: 'Depois de aprender a fazer e a provar, esta seção fecha o lado que protege a oficina: garantia dentro da lei, documento certo, agenda que cabe e negociação sem empurrar serviço.',
    competencias: ['Aplicar a garantia legal do CDC sem prometer menos que a lei', 'Emitir e guardar os documentos do serviço conforme o regime da oficina', 'Dimensionar agenda e capacidade antes de prometer prazo', 'Negociar objeção com prova e fazer follow-up de orçamento'],
    importancia: 'Termo de garantia menor que o legal não protege ninguém, e prazo prometido sem capacidade vira discussão. Comercial bem feito é dinheiro diário e risco jurídico fechado.',
    fluxo: 'Antes: gestão, preço e caixa. Depois: elétrica moderna, a frota que entra hoje na oficina.',
    erroEvita: 'Cliente perdido por falta de retorno e garantia combinada no grito, sem registro.',
    comoSaber: 'Você monta termo, agenda e roteiro de follow-up com o kit de implantação, com nota mínima 60 na avaliação sorteada da seção.',
  },
  { // 17 Elétrica moderna e injeção flex (auditoria dos doutores)
    perspectiva: 'A frota brasileira de 2015 a 2026 vive de rede CAN, chave presencial, carga inteligente e flex. Esta seção forma para o carro que entra hoje, com segurança primeiro.',
    competencias: ['Reconhecer alta tensão de híbrido/EV, parar e encaminhar', 'Diagnosticar falta de comunicação em rede CAN sem trocar módulo no palpite', 'Usar osciloscópio em rotação, injetor e bobina', 'Ler trims, lambda e aprendizagem de AF no flex', 'Entender turbo e injeção direta sem procedimento perigoso'],
    importancia: 'Quem só conhece elétrica convencional para no primeiro carro que não comunica. Elétrica moderna é onde a oficina perde dinheiro hoje.',
    fluxo: 'Antes: comercial e jurídico fechados. Depois: sistemas completos e operação da equipe.',
    erroEvita: 'Condenar módulo, alternador ou bateria bons por não conhecer carga inteligente e rede.',
    comoSaber: 'Você entrega prática com evidência e tira nota mínima 60 na avaliação sorteada da seção.',
  },
  { // 18 Sistemas e operação (auditoria dos doutores)
    perspectiva: 'Fecha o curso completando sistemas e operação: freio com EPB e ABS/ESP, ar-condicionado seguro, motor e câmbio por tipo, equipe, pós-venda e compras com rotina.',
    competencias: ['Serviço de freio completo com modo de serviço do EPB e calibrações', 'Diagnosticar ar-condicionado sem abrir circuito sem recolhimento', 'Separar automático, CVT, DSG e automatizado antes de condenar', 'Contratar, treinar e dar feedback com método', 'Rodar pós-venda D+2/D+30 e indicadores com rotina'],
    importancia: 'Sistema completo sem operação vira retrabalho; operação sem sistema vira promessa. Esta seção amarra os dois antes da prova final.',
    fluxo: 'Antes: elétrica moderna e injeção. Depois: prova final integradora e certificado.',
    erroEvita: 'Forçar êmbolo de EPB, abrir circuito de refrigerante sem equipamento e equipe sem onboarding.',
    comoSaber: 'Você conclui as práticas com evidência e tira nota mínima 60 na avaliação sorteada da seção, partindo para a prova final.',
  },
];
