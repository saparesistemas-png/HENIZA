/**
 * Avaliações do curso de gestão para clínicas de estética SANTÉ —
 * gabarito só no servidor. 5 questões por seção, nota mínima 60;
 * prova final de 10 questões, nota mínima 60, libera o certificado
 * de conclusão (curso livre; não habilita procedimento).
 */
import type { ExamQuestion } from './courseExams.js';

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

export const ESTETICA_SECTION_EXAMS: ExamQuestion[][] = [
  [
    q('s01', 'estetica-1', 'A jornada da clínica, neste curso, começa onde?', 'No portão: chegada, acesso e recepção', ['Na maca, quando o procedimento começa', 'No anúncio da rede social', 'No caixa, ao fechar o pacote'], 'Chegada acessível e recepção discreta são o primeiro cuidado.'),
    q('s02', 'estetica-1', 'Acessibilidade na clínica significa o quê?', 'Todas as pessoas completarem o caminho de chegada e uso', ['Ter uma rampa decorativa na fachada', 'Atender só quem chega de carro', 'Favor para cliente conhecido'], 'Acessibilidade é condição de uso do espaço por todos.'),
    q('s03', 'estetica-2', 'Na recepção, o que quebra o sigilo do cliente?', 'Anunciar nome completo e procedimento na sala de espera', ['Confirmar o horário por tela', 'Indicar onde esperar em voz baixa', 'Informar atraso com honestidade'], 'Procedimento de cliente não se anuncia em área comum.'),
    q('s04', 'estetica-2', 'Cadastro, documento e pagamento devem ser tratados onde?', 'Em ponto reservado, fora do alcance da espera', ['Gritando por cima do balcão', 'Na frente de quem chegou depois', 'Por mensagem no grupo da equipe'], 'Privacidade começa no balcão.'),
    q('s05', 'estetica-1', 'Regra de acessibilidade e funcionamento que varia por cidade se confere onde?', 'Na fonte oficial local, registrando a consulta', ['No grupo de mensagens de clínicas', 'Na clínica concorrente', 'Na memória do dono'], 'Quem não confere a fonte oficial inventa regra.'),
  ],
  [
    q('s06', 'estetica-3', 'Tempo de vaga na agenda deve incluir o quê?', 'Procedimento, preparo, limpeza, registro e margem', ['Só o tempo do procedimento', 'Só o tempo que o concorrente anuncia', 'O tempo até o próximo cliente reclamar'], 'Grade pelo ciclo completo evita atraso em cascata.'),
    q('s07', 'estetica-3', 'Agenda lotada até a borda, sem margem, produz o quê?', 'Atraso em cascata e limpeza pela metade', ['Mais segurança', 'Equipe mais descansada', 'Cliente mais pontual'], 'Imprevisto sem margem vira cascata.'),
    q('s08', 'estetica-4', 'Política de falta e cancelamento justa é aquela que:', 'O cliente conhece antes da compra, por escrito', ['O dono inventa na hora do conflito', 'Nunca é comunicada', 'Pune sem aviso prévio'], 'Regra surpresa gera revolta e processo.'),
    q('s09', 'estetica-4', 'Encaixe em vaga liberada nunca pode pular o quê?', 'Triagem, anamnese e consentimento', ['A foto para rede social', 'A venda do pacote maior', 'O cafezinho da recepção'], 'Vaga aproveitada não atropela segurança.'),
    q('s10', 'estetica-3', 'Como se descobre o tempo real de um serviço?', 'Cronometrando o ciclo completo, da recepção ao registro', ['Perguntando ao fornecedor', 'Copiando a grade do vizinho', 'Chutando um número redondo'], 'Tempo medido, não tempo anunciado.'),
  ],
  [
    q('s11', 'estetica-5', 'Anamnese completa pergunta, entre outras coisas:', 'Alergias, medicamentos, condições e histórico de reação', ['Só o nome e o telefone', 'Só quanto a cliente quer gastar', 'Apenas o procedimento desejado'], 'Anamnese decide se pode atender.'),
    q('s12', 'estetica-5', 'Cliente conhecido, de anos, precisa de anamnese atualizada?', 'Sim: medicamento e condição mudam', ['Não, a ficha antiga protege', 'Só se trocar de profissional', 'Só uma vez na vida'], 'Ficha antiga não protege ninguém.'),
    q('s13', 'estetica-5', 'Diante de sinal de alerta na triagem, a conduta é:', 'Pausar, avaliar com profissional habilitado e encaminhar se preciso', ['Atender rápido antes que piore', 'Vender um pacote maior', 'Ignorar para não perder a vaga'], 'Triagem boa sabe dizer hoje não.'),
    q('s14', 'estetica-6', 'Consentimento informado de verdade exige:', 'Entender risco, alternativa, cuidado e direito de desistir', ['Assinar rápido no balcão', 'Termo genérico da internet', 'Só a assinatura, sem conversa'], 'Sem entendimento, não houve consentimento.'),
    q('s15', 'estetica-6', 'A alternativa que sempre deve ser apresentada é:', 'Inclusive não fazer o procedimento', ['Fazer o mais caro', 'Fazer hoje sem pensar', 'Trazer uma amiga para o pacote'], 'Não fazer também é alternativa legítima.'),
  ],
  [
    q('s16', 'estetica-7', 'Registro de sessão completo inclui:', 'Data, profissional, produto e lote, parâmetros e intercorrência', ['Só o valor pago', 'Só o nome da cliente', 'Uma frase de memória no fim do dia'], 'Prontuário é memória oficial do cuidado.'),
    q('s17', 'estetica-7', 'Correção em prontuário se faz como?', 'Com nova anotação datada, sem apagar a original', ['Com corretivo sobre o erro', 'Apagando a página', 'Reescrevendo o prontuário inteiro'], 'Prontuário adulterado perde credibilidade.'),
    q('s18', 'estetica-8', 'Foto para prontuário e foto para divulgação são:', 'Autorizações diferentes, separadas', ['A mesma assinatura serve para tudo', 'Divulgação liberada se cortar o rosto', 'Assunto só do marketing'], 'Dado sensível exige autorização específica.'),
    q('s19', 'estetica-8', 'Foto clínica em celular pessoal de profissional é:', 'Vazamento esperando acontecer: deve morar no sistema da clínica', ['Arquivo oficial da clínica', 'Permitida se o celular for novo', 'Boa para o grupo da equipe'], 'Imagem clínica tem arquivo controlado.'),
    q('s20', 'estetica-8', 'Pela LGPD, dado de saúde e imagem são:', 'Dados pessoais sensíveis, com proteção reforçada', ['Dados livres para compartilhar', 'Propriedade da clínica para sempre', 'Assunto apenas de empresa grande'], 'Finalidade, minimização, segurança e direitos do titular.'),
  ],
  [
    q('s21', 'estetica-9', 'Avaliação bem feita pode terminar em:', 'Dizer não, adiar ou encaminhar', ['Sempre vender o pacote', 'Prometer resultado de foto editada', 'Ignorar a queixa da pessoa'], 'Avaliar é também reconhecer limite.'),
    q('s22', 'estetica-9', 'Expectativa desalinhada se corrige quando?', 'Na avaliação, antes de vender', ['Depois da terceira sessão', 'Na reclamação da rede social', 'Nunca, cliente sempre tem razão'], 'Faixa realista de resultado protege os dois lados.'),
    q('s23', 'estetica-10', 'Plano de tratamento completo inclui:', 'Etapas, intervalo, custo, reavaliação e critério de parada', ['Só número de sessões do pacote', 'Só o desconto do mês', 'Garantia de resultado'], 'Pacote sem plano é venda disfarçada.'),
    q('s24', 'estetica-10', 'Se não houver resposta esperada ao plano, a conduta é:', 'Pausar, mudar ou encerrar, com registro e conversa', ['Vender mais sessões iguais', 'Culpar o corpo da cliente', 'Esconder a evolução'], 'Critério de parada faz parte do plano.'),
    q('s25', 'estetica-9', 'Achado fora do escopo ou sinal de doença pede:', 'Encaminhamento para profissional ou serviço adequado', ['Tratar na clínica mesmo assim', 'Ignorar e seguir o pacote', 'Fotografar para divulgar'], 'Estética não trata doença.'),
  ],
  [
    q('s26', 'estetica-11', 'Fluxo limpo-sujo significa:', 'Caminhos separados do material limpo e do usado', ['Sala com cheiro de produto de limpeza', 'Limpar só no fim do dia', 'Material limpo sobre a maca usada'], 'Cruzamento de fluxo contamina sem aparecer.'),
    q('s27', 'estetica-11', 'Bancada de preparo não deve receber:', 'Bolsa, celular, copo e instrumental usado', ['Material limpo e protegido', 'Produto fechado e identificado', 'Descartável novo'], 'Bancada de preparo é área protegida.'),
    q('s28', 'estetica-12', 'Desinfetante de superfície funciona quando:', 'Usado na diluição e no tempo de contato do rótulo', ['Borrifado e seco na hora', 'Diluído no olho', 'Vencido, mas com cheiro forte'], 'Tempo de ação ignorado anula o processo.'),
    q('s29', 'estetica-12', 'Entre um cliente e outro, a troca inclui:', 'Retirar resíduo, desinfetar superfícies, trocar barreiras e higienizar as mãos', ['Só trocar o lençol', 'Nada, se o próximo já chegou', 'Passar perfume na sala'], 'Intervalo entre atendimentos é segurança.'),
    q('s30', 'estetica-11', 'Recipiente de resíduo deve ficar:', 'Perto de onde o resíduo nasce, longe da bancada limpa', ['Do outro lado da clínica', 'Sobre a bancada de preparo', 'Escondido no banheiro do cliente'], 'Segregação que atravessa a sala está desenhada errada.'),
  ],
  [
    q('s31', 'estetica-13', 'Higiene das mãos deve acontecer:', 'Antes e depois de cada cliente e nos momentos certos da tarefa', ['Só no início do turno', 'Só quando a mão parece suja', 'Uma vez por dia'], 'É a barreira que mais trabalha.'),
    q('s32', 'estetica-13', 'Com sujeira visível nas mãos, o correto é:', 'Água e sabão', ['Só preparação alcoólica', 'Luva por cima', 'Papel seco'], 'Sujidade aparente pede água e sabão.'),
    q('s33', 'estetica-14', 'Luva de procedimento deve ser:', 'Trocada a cada cliente, com higiene das mãos antes e depois', ['Usada o turno inteiro', 'Reaproveitada se não rasgar', 'Usada para pegar celular e maçaneta'], 'Luva não substitui higiene das mãos.'),
    q('s34', 'estetica-14', 'EPI se escolhe por:', 'Risco da tarefa: fluido, respingo, aerossol', ['Costume da equipe', 'Preço mais barato', 'Foto que fica bonita'], 'EPI pelo risco, sem teatro e sem falta.'),
    q('s35', 'estetica-14', 'Retirar EPI sem se contaminar exige:', 'Não tocar a face externa na pele e higienizar as mãos depois', ['Tirar rápido de qualquer jeito', 'Guardar para reutilizar', 'Tirar só no fim do dia'], 'Retirada também contamina quem não sabe.'),
  ],
  [
    q('s36', 'estetica-15', 'Limpar, desinfetar e esterilizar são:', 'Três processos diferentes, um não substitui o outro', ['Sinônimos do mesmo ato', 'Todos feitos com álcool', 'Opcionais conforme a pressa'], 'O contato do artigo manda no processo.'),
    q('s37', 'estetica-15', 'Artigo de uso único, como agulha e lâmina:', 'Nunca se reprocessa nem se reaproveita', ['Pode lavar e usar de novo', 'Guarda-se para o próximo cliente', 'Esteriliza-se para economizar'], 'Descartável é descartável.'),
    q('s38', 'estetica-16', 'Pacote estéril molhado, rasgado ou vencido deve:', 'Voltar ao processo inteiro de esterilização', ['Ser usado mesmo assim', 'Secar no sol e guardar', 'Ser aberto para conferir e fechado'], 'Barreira rompida não é estéril.'),
    q('s39', 'estetica-16', 'Esterilização que se prova tem:', 'Indicador em cada pacote e registro do ciclo', ['Só a palavra de quem fez', 'Autoclave ligada todo dia', 'Pacote bonito e fechado'], 'Sem registro, não se demonstra.'),
    q('s40', 'estetica-15', 'Artigo que penetra pele ou toca tecido estéril exige:', 'Esterilização', ['Só limpeza com pano', 'Álcool passado rápido', 'Nenhum processo'], 'Classificação pelo contato define o nível.'),
  ],
  [
    q('s41', 'estetica-17', 'Produto que entra na clínica se confere:', 'Nota, procedência, lote, validade e embalagem', ['Só o preço', 'Só a cor da caixa', 'Nada, o fornecedor é conhecido'], 'Recebimento conferido é o primeiro elo do rastreio.'),
    q('s42', 'estetica-17', 'Girar estoque significa:', 'Usar primeiro o que vence primeiro', ['Comprar sempre o mais barato', 'Guardar o novo na frente', 'Misturar vencido com bom'], 'Giro pela validade evita perda e risco.'),
    q('s43', 'estetica-17', 'Produto vencido deve ser:', 'Segregado, identificado e com destino registrado', ['Usado em cliente conhecido', 'Doado para uso em pele', 'Misturado ao estoque bom'], 'Validade não se negocia.'),
    q('s44', 'estetica-18', 'Rastreabilidade responde em minutos:', 'Qual lote foi usado em quem, quando e por quem', ['Quanto a clínica faturou', 'Quem é o melhor cliente', 'Qual anúncio rendeu mais'], 'Lote registrado no prontuário a cada sessão.'),
    q('s45', 'estetica-18', 'Produto sem lote identificável:', 'Não deve ser usado em cliente', ['Pode usar se for barato', 'Serve para amostra em pele', 'Rastreia-se de memória depois'], 'Sem rastreio, sem defesa.'),
  ],
  [
    q('s46', 'estetica-19', 'Equipamento da clínica precisa de:', 'Inventário, manual acessível, responsável e histórico', ['Só estar ligado na tomada', 'Vídeo de internet para operar', 'Nenhum registro'], 'Aparelho sem história é caixa-preta sobre corpo.'),
    q('s47', 'estetica-20', 'Calibração garante que:', 'O parâmetro do painel é o que o corpo recebe', ['O aparelho fica mais bonito', 'A agenda fica cheia', 'O produto rende mais'], 'Dose errada machuca sem sinal visível.'),
    q('s48', 'estetica-20', 'Equipamento com defeito deve:', 'Ser interditado até reparo e teste registrados', ['Continuar até o fim do dia', 'Ser usado com parâmetro menor', 'Ser escondido da fiscalização'], 'Agenda não vale intercorrência.'),
    q('s49', 'estetica-19', 'Antes de comprar equipamento, confere-se:', 'Procedência, regularidade sanitária e assistência técnica', ['Só o desconto do mês', 'Só a cor do aparelho', 'Só o que o concorrente comprou'], 'Regularidade faz parte da compra.'),
    q('s50', 'estetica-20', 'Manutenção preventiva segue:', 'O plano do fabricante, com laudo guardado', ['A quebra do aparelho', 'A memória do técnico', 'O calendário de promoções'], 'Preventiva programada, não corretiva desesperada.'),
  ],
  [
    q('s51', 'estetica-21', 'Escopo profissional é:', 'O limite legal do que cada profissão pode fazer', ['O que a pessoa aprendeu em vídeo', 'O que o cliente pede', 'O que o concorrente faz'], 'Curso livre não amplia escopo de ninguém.'),
    q('s52', 'estetica-21', 'Este curso de gestão habilita a executar procedimento?', 'Não: é curso livre de gestão, sem habilitação clínica', ['Sim, qualquer procedimento', 'Sim, com certificado impresso', 'Sim, se tiver prática'], 'Certificado de gestão não é habilitação.'),
    q('s53', 'estetica-22', 'Responsável técnico de verdade é quem:', 'Define protocolo, supervisiona, treina e responde pelo serviço', ['Só assina o papel', 'Aparece na fiscalização', 'É o dono, sempre'], 'Nome no papel sem presença é fraude.'),
    q('s54', 'estetica-22', 'Antes do atendimento solo, o profissional precisa:', 'Treinamento com competência observada e registrada', ['Assistir a uma demonstração', 'Ter agenda cheia', 'Comprar o próprio material'], 'Competência se demonstra, não se presume.'),
    q('s55', 'estetica-21', 'Dúvida sobre limite de escopo se resolve:', 'Antes do atendimento, conferindo conselho e vigilância', ['Durante o procedimento', 'Perguntando ao cliente', 'Copiando outra clínica'], 'Dúvida de limite não se resolve na maca.'),
  ],
  [
    q('s56', 'estetica-23', 'Preço do procedimento nasce de:', 'Custo completo: insumo, tempo, sala, resíduo, imposto e margem', ['Preço do concorrente', 'Valor que o cliente aceita pagar', 'Desconto do fornecedor'], 'Item esquecido vira prejuízo silencioso.'),
    q('s57', 'estetica-23', 'Margem se calcula sobre:', 'O preço de venda', ['O custo, sempre', 'O aluguel', 'O pacote vendido'], 'Confundir margem com acréscimo quebra a conta.'),
    q('s58', 'estetica-23', 'Pacote vendido é:', 'Obrigação futura de entregar sessões já pagas', ['Dinheiro livre para gastar', 'Lucro garantido', 'Assunto só do marketing'], 'Saldo de pacote se registra por cliente.'),
    q('s59', 'estetica-24', 'Contrato de pacote deve escrever:', 'Sessões, validade, falta, remarcação e reembolso', ['Só o valor total', 'Promessa de resultado', 'Letra miúda escondida'], 'Letra clara protege os dois lados.'),
    q('s60', 'estetica-24', 'Caixa da clínica deve ser:', 'Separado do bolso do dono, conciliado todo dia', ['Misturado com conta pessoal', 'Conferido uma vez por ano', 'Guardado de memória'], 'Clínica quebra por caixa com agenda cheia.'),
  ],
  [
    q('s61', 'estetica-25', 'Marketing ético de estética nunca faz:', 'Prometer resultado ou garantir prazo de efeito', ['Explicar como o procedimento funciona', 'Informar quem não pode fazer', 'Publicar preço real com condição'], 'Verdade também vende.'),
    q('s62', 'estetica-25', 'Antes de publicar anúncio, confere-se:', 'A norma de publicidade do conselho da profissão', ['O anúncio do concorrente', 'Só o alcance da postagem', 'A opinião do grupo de mensagens'], 'Regra conferida antes evita apagar depois.'),
    q('s63', 'estetica-26', 'Antes-e-depois só se publica com:', 'Autorização específica de divulgação, separada e revogável', ['Autorização de prontuário', 'Rosto cortado da foto', 'Consentimento verbal antigo'], 'Imagem de corpo identifica mesmo sem rosto.'),
    q('s64', 'estetica-26', 'Comparação honesta de antes-e-depois usa:', 'Mesma luz, distância e posição, sem filtro', ['Luz melhor no depois', 'Filtro que suaviza a pele', 'Ângulo que esconde o problema'], 'Montagem que exagera é publicidade enganosa.'),
    q('s65', 'estetica-26', 'Cliente revogou a autorização de imagem. A clínica deve:', 'Retirar o material dos canais e registrar a retirada', ['Manter porque já rendeu curtida', 'Cobrar pela retirada', 'Ignorar o pedido'], 'Direito de imagem não termina na publicação.'),
  ],
  [
    q('s66', 'estetica-27', 'Primeira conduta diante de sinal de alerta é:', 'Interromper o procedimento e proteger a pessoa', ['Terminar a sessão rápido', 'Tranquilizar de longe sem olhar', 'Vender um produto calmante'], 'Continuar transforma intercorrência em dano maior.'),
    q('s67', 'estetica-27', 'Plano de emergência precisa de:', 'Kit conferido, telefones, rota de urgência e papéis treinados', ['Só boa vontade', 'Um cartaz bonito', 'Celular de alguém da equipe'], 'Emergência ensaiada é rápida.'),
    q('s68', 'estetica-28', 'Intercorrência deve ser registrada com:', 'Horário, sinal, conduta, lote, parâmetro e evolução', ['Uma frase genérica', 'Nada, para não comprometer', 'Só se a cliente reclamar'], 'Esconder intercorrência transforma acidente em culpa.'),
    q('s69', 'estetica-28', 'Comunicação com a pessoa após intercorrência deve ser:', 'Direta e humana, com orientação, alerta e acompanhamento', ['Minimizar o fato', 'Culpar o corpo da cliente', 'Sumir no pós-atendimento'], 'Transparência mantém confiança no problema.'),
    q('s70', 'estetica-28', 'Notificação de evento adverso segue:', 'A norma aplicável, com prazo cumprido e protocolo guardado', ['A vontade da clínica', 'Só quando a fiscalização pede', 'O costume do bairro'], 'Notificar é cuidado coletivo.'),
  ],
  [
    q('s71', 'estetica-29', 'Orientação pós-procedimento deve ser:', 'Escrita, específica, com esperado, cuidados e sinais de alerta', ['Só falada na saída', 'Igual para todo procedimento', 'Guardada na clínica'], 'Orientação falada se perde no caminho de casa.'),
    q('s72', 'estetica-29', 'Canal de dúvida do pós precisa:', 'Ser respondido em horário combinado, com registro', ['Existir só no cartão de visita', 'Ser o grupo da equipe', 'Responder quando der, sem prazo'], 'Canal que ninguém lê cria falsa cobertura.'),
    q('s73', 'estetica-30', 'Retorno se programa por:', 'Plano e reavaliação com evidência', ['Meta de vendas do mês', 'Pacote que vence', 'Pressão da agenda'], 'Sessão sem reavaliação é desconfiança amanhã.'),
    q('s74', 'estetica-30', 'Cliente que falta ao retorno pede:', 'Busca ativa registrada e investigação do motivo', ['Esquecimento imediato', 'Cobrança automática sem contato', 'Venda de pacote novo'], 'Quem some pode estar com intercorrência silenciosa.'),
    q('s75', 'estetica-30', 'Alta do ciclo se comunica com:', 'Resumo do feito, resultado observado e manutenção orientada', ['Pacote infinito obrigatório', 'Silêncio', 'Promessa de resultado eterno'], 'Encerrar bem gera indicação espontânea.'),
  ],
  [
    q('s76', 'estetica-31', 'Resíduo de serviço de saúde se segrega:', 'Na origem, por grupo, no momento do descarte', ['No fim do dia, tudo misturado', 'Só quando a coleta chega', 'Conforme a pressa'], 'Misturar na origem contamina o todo.'),
    q('s77', 'estetica-31', 'Perfurocortante vai para:', 'Recipiente rígido, identificado, até o limite marcado', ['Garrafa PET', 'Caixa de papelão', 'Lixo comum com cuidado'], 'Agulha no lixo comum fere o coletor.'),
    q('s78', 'estetica-31', 'Resíduo químico vencido:', 'Não vai ao ralo nem ao lixo comum sem orientação da norma', ['Despeja-se na pia com água', 'Mistura-se ao comum', 'Doa-se para uso caseiro'], 'Destino conforme plano e característica do produto.'),
    q('s79', 'estetica-32', 'PGRSS é:', 'Plano de gerenciamento de resíduos de serviços de saúde da clínica', ['Cartaz na parede da copa', 'Contrato com a coleta apenas', 'Documento só de hospital grande'], 'Plano vivo, correspondente à realidade.'),
    q('s80', 'estetica-32', 'Coleta de resíduo se comprova com:', 'Documento de cada retirada: quantidade, grupo, data e destino', ['Recibo de pagamento apenas', 'Palavra do coletor', 'Foto do caminhão'], 'Sem comprovante, para a fiscalização não coletou.'),
  ],
  [
    q('s81', 'estetica-33', 'Mapa de licenças da clínica registra:', 'Órgão, número, validade e condição de cada licença', ['Só o alvará da parede', 'O que o contador lembra', 'Licença de outra cidade'], 'Calendário de vencimento evita surpresa.'),
    q('s82', 'estetica-33', 'Serviço novo ou mudança de endereço pede:', 'Atualização formal da licença antes de operar', ['Começar e regularizar depois', 'Avisar só os clientes', 'Nenhuma providência'], 'Regularizar antes é a ordem que a norma espera.'),
    q('s83', 'estetica-34', 'Receber fiscalização com organização significa:', 'Apresentar documento, anotar exigência e corrigir com evidência', ['Esconder sala e produto', 'Fechar a clínica no dia', 'Discutir com o fiscal'], 'Vistoria vira conferência rápida.'),
    q('s84', 'estetica-34', 'Norma que muda se acompanha:', 'Conferindo fonte oficial e registrando o que mudou', ['Pelo boato do concorrente', 'Uma vez na abertura', 'Só quando autuado'], 'Método de conferir atravessa mudança de regra.'),
    q('s85', 'estetica-34', 'Regra ambígua ou conflitante pede:', 'Orientação formal ao órgão competente, guardando a resposta', ['Decisão pelo costume', 'Cópia da clínica vizinha', 'Ignorar a regra'], 'Orientação escrita protege a decisão.'),
  ],
  [
    q('s86', 'estetica-35', 'Painel de indicadores da clínica deve medir:', 'Segurança, agenda, cuidado, caixa e operação', ['Só faturamento e seguidores', 'Só número de curtidas', 'Tudo, sem revisar nada'], 'Poucos indicadores, revisados sempre.'),
    q('s87', 'estetica-35', 'Quase-erro registrado significa:', 'Cultura madura que avisa antes do dano', ['Fracasso da equipe', 'Motivo para punir quem registrou', 'Número para esconder'], 'Quase-erro é alerta gratuito.'),
    q('s88', 'estetica-36', 'Auditoria interna se faz com:', 'Checklist e evidência, não impressão', ['Opinião do dono', 'Clínica maquiada para o dia', 'Lista sem correção'], 'Achado com evidência vira correção.'),
    q('s89', 'estetica-36', 'Plano de correção prioriza:', 'O que ameaça cliente e equipe, com responsável e prazo', ['O mais fácil primeiro', 'O mais bonito para a foto', 'O que o marketing pede'], 'Risco primeiro, organização na fila com data.'),
    q('s90', 'estetica-36', 'A auditoria seguinte começa:', 'Conferindo a correção da auditoria anterior', ['Procurando problema novo apenas', 'Do zero, esquecendo o passado', 'Com festa de encerramento'], 'Ciclo que fecha e recomeça melhor.'),
  ],
];

export const ESTETICA_FINAL_EXAM: ExamQuestion[] = [
  q('sf01', 'estetica-5', 'Cliente pede procedimento, mas a anamnese mostra sinal de alerta. A gestão correta é:', 'Pausar, avaliar com habilitado e encaminhar se preciso, mesmo perdendo a venda', ['Atender porque a agenda está cheia', 'Cobrar mais caro pelo risco', 'Pedir para assinar um termo maior'], 'Segurança do paciente acima da venda.'),
  q('sf02', 'estetica-14', 'A mesma luva atendeu, pegou celular e abriu a porta. O erro é:', 'Luva contaminada espalhando o que devia conter', ['Nenhum, luva protege tudo', 'Faltou perfume na sala', 'A porta estava fechada'], 'Luva se troca a cada cliente, com higiene das mãos.'),
  q('sf03', 'estetica-18', 'Recall de um lote usado na clínica. Quem responde rápido é quem:', 'Registrou lote no prontuário de cada cliente', ['Guardou a caixa vazia', 'Lembra de memória', 'Comprou sem nota'], 'Rastreabilidade é resposta em minutos.'),
  q('sf04', 'estetica-21', 'Profissional quer executar procedimento fora do escopo porque fez curso livre. A resposta é:', 'Não: curso livre não habilita; escopo é limite legal', ['Sim, com supervisão do dono', 'Sim, se o cliente autorizar', 'Sim, cobrando menos'], 'Escopo protege cliente, profissional e dono.'),
  q('sf05', 'estetica-26', 'Foto de antes-e-depois sem autorização específica de divulgação:', 'Não se publica, mesmo com rosto cortado', ['Publica-se cortando o rosto', 'Publica-se se a cliente não segue a clínica', 'Publica-se com filtro'], 'Imagem de corpo identifica e exige autorização separada.'),
  q('sf06', 'estetica-27', 'Dor desproporcional durante o procedimento pede:', 'Interromper, proteger, avaliar e acionar o responsável', ['Terminar a sessão rápido', 'Aumentar o parâmetro', 'Tranquilizar sem olhar'], 'Primeira conduta é interromper.'),
  q('sf07', 'estetica-31', 'Agulha usada vai para:', 'Recipiente rígido identificado, sem reencapar com as duas mãos', ['Lixo comum enrolada em papel', 'Garrafa PET', 'Bandeja para depois'], 'Perfurocortante mal descartado fere gente.'),
  q('sf08', 'estetica-23', 'Procedimento mais vendido, mas com preço abaixo do custo completo, deve:', 'Ser reprecificado com conta aberta e comunicação honesta', ['Vender ainda mais para compensar', 'Economizar em EPI e esterilização', 'Esconder o prejuízo no pacote'], 'Preço sem conta vende prejuízo com agenda cheia.'),
  q('sf09', 'estetica-33', 'Licença sanitária vencendo e serviço novo para lançar. A ordem certa é:', 'Renovar e atualizar a licença antes de operar o serviço novo', ['Lançar e regularizar depois', 'Anunciar sem atender', 'Usar a licença de outra clínica'], 'Regularizar antes é a ordem da norma.'),
  q('sf10', 'estetica-36', 'Auditoria interna encontrou validade vencida, resíduo misturado e prontuário falho. Prioriza-se:', 'O risco ao cliente e à equipe, com responsável, prazo e evidência', ['O item mais fácil', 'O que aparece na foto', 'Nada, arquiva-se o relatório'], 'Auditoria existe para corrigir, começando pelo risco.'),
];
