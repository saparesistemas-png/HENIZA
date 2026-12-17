/**
 * Avaliações do curso inicial de IA da HENIZA Tech — gabarito só no servidor.
 * 5 questões por seção, nota mínima 60; prova final de 10 questões,
 * nota mínima 60, libera o certificado de conclusão (curso livre).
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

export const IA_BASIC_SECTION_EXAMS: ExamQuestion[][] = [
  [
    q('ib01', 'ia-bas-1', 'Inteligência artificial, sem mito, é?', 'Um programa que aprende padrões de muitos exemplos e gera respostas prováveis', ['Um robô com vontade e sentimentos próprios', 'Uma mente perfeita que sabe toda a verdade', 'Uma pessoa escondida respondendo no chat'], 'IA reconhece padrão; não quer, não sente e não garante verdade.'),
    q('ib02', 'ia-bas-1', 'Ao falar da resposta da IA, o jeito certo de pensar é?', 'Ela gerou uma resposta provável, que eu confiro', ['Ela sabe, então está certo', 'Ela decidiu por mim', 'Ela sentiu que era isso'], 'Trocar "sabe" por "gerou" mantém você no controle.'),
    q('ib03', 'ia-bas-2', 'A IA que existe e usamos hoje é chamada de estreita porque?', 'Faz bem uma tarefa ou grupo de tarefas, sem entender o mundo como gente', ['É pequena e cabe no celular', 'Só funciona em país estreito', 'Não aprende padrão nenhum'], 'IA geral de filme não é produto que se possa usar.'),
    q('ib04', 'ia-bas-2', 'Qual destes já é uso de IA no dia a dia?', 'Filtro de spam, corretor, mapa com trânsito e recomendação de vídeo', ['Só robô de fábrica', 'Só computador de laboratório', 'Nenhum, IA ainda não saiu do papel'], 'A IA invisível já mora nos aplicativos que você usa.'),
    q('ib05', 'ia-bas-2', 'Diante de propaganda que promete milagre com IA, o certo é?', 'Separar recurso real de exagero e perguntar se existe como produto hoje', ['Assinar correndo antes que acabe', 'Acreditar porque a frase é bonita', 'Ignorar toda tecnologia para sempre'], 'Nem pânico nem milagre: olhar o que a ferramenta realmente faz.'),
  ],
  [
    q('ib06', 'ia-bas-3', 'Como um modelo de IA aprende?', 'Por muitos exemplos no treino, ajustando números internos até reconhecer o padrão', ['Decorando regras escritas à mão para cada caso', 'Consultando uma biblioteca de respostas prontas', 'Copiando a resposta de outro usuário na hora'], 'O padrão emerge dos exemplos, sem regra escrita caso a caso.'),
    q('ib07', 'ia-bas-3', 'A qualidade da resposta da IA depende principalmente de?', 'Da qualidade e variedade dos dados de treino', ['Da cor do aplicativo', 'Do tamanho da tela', 'Da sorte do dia'], 'Dado de treino manda na força e no limite do modelo.'),
    q('ib08', 'ia-bas-4', 'Um modelo de linguagem gera texto como?', 'Prevendo, pedaço por pedaço, a continuação mais provável', ['Buscando a frase exata num banco de verdades', 'Pensando e conferindo cada fato antes', 'Traduzindo pensamento de uma pessoa'], 'Previsão de padrão gera fluência, não garantia de fato.'),
    q('ib09', 'ia-bas-4', 'Frase bem escrita e confiante da IA significa que?', 'O padrão foi bem aprendido; o fato ainda precisa de conferência', ['Está certamente certa', 'Foi revisada por especialista', 'Veio de fonte oficial'], 'Fluência não é prova de verdade.'),
    q('ib10', 'ia-bas-4', 'A regra de ouro diante de fato importante vindo da IA é?', 'Conferir fora da IA, em fonte confiável', ['Repassar rápido para não perder tempo', 'Confiar se a frase for longa', 'Pedir de novo e aceitar a segunda'], 'Quanto mais importante o fato, mais se confere fora.'),
  ],
  [
    q('ib11', 'ia-bas-5', 'Pedido completo para a IA tem quais três partes?', 'Tarefa, contexto e formato da resposta', ['Senha, nome e endereço', 'Preço, prazo e desconto', 'Foto, vídeo e áudio'], 'Tarefa diz o quê, contexto situa, formato entrega do seu jeito.'),
    q('ib12', 'ia-bas-5', 'Contexto no pedido serve para?', 'A resposta sair ajustada ao seu público, objetivo e limites', ['Encher o texto sem função', 'Esconder o que você quer', 'Fazer a IA demorar mais'], 'Sem contexto, a resposta sai genérica.'),
    q('ib13', 'ia-bas-6', 'Dar um exemplo do resultado desejado ajuda porque?', 'Mostra o tom e o formato melhor que descrever por muitas linhas', ['Dispensa qualquer revisão depois', 'Faz a IA virar pessoa', 'Apaga o limite do plano gratuito'], 'Exemplo concreto orienta o padrão da resposta.'),
    q('ib14', 'ia-bas-6', 'A primeira resposta da IA deve ser tratada como?', 'Rascunho para ajustar em rodadas de conversa', ['Produto final intocável', 'Prova de que a IA não presta', 'Texto para publicar sem ler'], 'Quem conversa e revisa colhe muito mais.'),
    q('ib15', 'ia-bas-6', 'Quando a IA erra um detalhe, o melhor caminho é?', 'Apontar o erro exato e pedir a correção daquele trecho', ['Desistir da ferramenta para sempre', 'Recomeçar sem dizer o que errou', 'Aceitar o erro para não brigar'], 'Correção dirigida economiza tempo e acerta o rumo.'),
  ],
  [
    q('ib16', 'ia-bas-7', 'Para estrear a IA no trabalho, as tarefas mais seguras são?', 'Linguagem e organização: resumir, escrever rascunho, montar lista', ['Decisão de preço sem conferência', 'Diagnóstico final sem teste', 'Assinatura de contrato sem leitura'], 'Ganho rápido e erro fácil de enxergar na revisão.'),
    q('ib17', 'ia-bas-7', 'O fluxo simples de trabalho com IA é?', 'Você traz a matéria bruta, a IA organiza, você revisa e decide', ['A IA decide tudo e você assina', 'Você espera a IA adivinhar a tarefa', 'Ninguém revisa para ganhar tempo'], 'A decisão final continua sendo humana.'),
    q('ib18', 'ia-bas-8', 'Na oficina, diagnóstico sugerido por IA é?', 'Hipótese de trabalho, a confirmar com teste antes de trocar peça', ['Sentença de troca imediata', 'Prova suficiente para o orçamento', 'Ordem que o mecânico obedece'], 'Peça só é condenada com prova: medição, foto ou teste.'),
    q('ib19', 'ia-bas-8', 'Provar antes de trocar a peça protege quem?', 'O cliente, do gasto inútil, e a oficina, do retorno e da desconfiança', ['Só o fornecedor de peças', 'Ninguém, é perda de tempo', 'Só quem vende scanner'], 'Teste antes da troca separa serviço profissional de chute.'),
    q('ib20', 'ia-bas-8', 'O lugar certo da IA no diagnóstico é?', 'Organizar hipóteses, testes e explicação, com o juízo do mecânico mandando', ['Substituir o mecânico', 'Fechar orçamento sozinha', 'Esconder a hipótese do cliente'], 'Ferramenta amplia o profissional; não substitui o profissional.'),
  ],
  [
    q('ib21', 'ia-bas-9', 'Para o texto com IA manter sua voz, você deve?', 'Trazer ideia, fatos e exemplos do seu jeito, e reescrever o que importa', ['Pedir texto genérico e assinar', 'Copiar de outro autor', 'Não ler o resultado'], 'Texto sem dono sai correto e com cara de todo mundo.'),
    q('ib22', 'ia-bas-9', 'Antes de usar resumo ou revisão feitos pela IA, é obrigatório?', 'Ler o resultado inteiro e conferir números e compromissos', ['Enviar direto para ganhar tempo', 'Confiar porque ficou curto', 'Apagar o original sem olhar'], 'A IA pode trocar número e inventar detalhe.'),
    q('ib23', 'ia-bas-10', 'Descrição boa para gerar imagem inclui?', 'Assunto, cenário, estilo, luz e enquadramento', ['Só uma palavra vaga', 'Senha da conta', 'Preço que você quer pagar'], 'Descrição concreta chega mais perto do imaginado.'),
    q('ib24', 'ia-bas-10', 'Antes de publicar imagem gerada, confira ampliando?', 'Mãos, letras em placas, cantos e objetos fundidos', ['Só a cor do fundo', 'Nada, imagem gerada é perfeita', 'Só o tamanho do arquivo'], 'Detalhe errado entrega descuido.'),
    q('ib25', 'ia-bas-10', 'Sobre direitos na imagem gerada, o certo é?', 'Não imitar artista vivo para vender nem usar rosto real sem permissão', ['Tudo que a IA gera é livre de qualquer regra', 'Rosto de famoso pode usar sempre', 'Crédito nunca importa'], 'A ferramenta muda; o respeito a direitos não.'),
  ],
  [
    q('ib26', 'ia-bas-11', 'Transcrição e legenda com IA servem principalmente para?', 'Transformar áudio em texto pesquisável e tornar vídeo acessível', ['Esconder o que foi falado', 'Apagar a gravação original', 'Substituir quem apresenta'], 'Acessibilidade e busca rápida são o ganho direto.'),
    q('ib27', 'ia-bas-11', 'Clonar a voz de uma pessoa só pode ser feito?', 'Com consentimento claro do dono da voz', ['Quando a voz é famosa', 'Se for para vender música', 'Sem avisar, se ficar parecido'], 'Voz é identidade e direito.'),
    q('ib28', 'ia-bas-12', 'O uso seguro da IA em vídeo para iniciante é?', 'Ajudar no roteiro, legenda e capa do seu próprio material, conferindo tudo', ['Gerar vídeo inteiro e publicar sem assistir', 'Imitar apresentador conhecido', 'Repassar vídeo de terceiros como seu'], 'Você produz; a IA assiste a produção.'),
    q('ib29', 'ia-bas-12', 'Chegou pedido urgente de dinheiro com voz de parente. O certo é?', 'Não transferir e confirmar por outro canal, no número que você já tem', ['Transferir rápido para ajudar', 'Clicar no link enviado junto', 'Repassar para a família decidir'], 'Voz imitada por IA já é golpe real.'),
    q('ib30', 'ia-bas-12', 'Sinais de vídeo falso incluem?', 'Boca fora de sincronia, piscar estranho, fundo deformado e pedido urgente', ['Legenda bem feita', 'Áudio limpo', 'Roteiro organizado'], 'Produzir e desconfiar são as duas metades da aula.'),
  ],
  [
    q('ib31', 'ia-bas-13', 'O que nunca deve ser colado numa IA?', 'Senha, documento, cartão e dado pessoal de cliente', ['Uma dúvida de português', 'Um pedido de resumo de texto público', 'Uma ideia de anúncio sem dado pessoal'], 'Dado colado não tem botão de descolar.'),
    q('ib32', 'ia-bas-13', 'Para usar a IA sem expor ninguém, o truque é?', 'Trocar identidade por descrição genérica da situação', ['Colar tudo e apagar depois', 'Usar conta de outra pessoa', 'Mandar foto do documento'], 'A IA precisa do padrão do problema, não da identidade.'),
    q('ib33', 'ia-bas-14', 'A LGPD protege o quê?', 'Dados pessoais, com finalidade clara, guarda segura e direitos da pessoa', ['Só empresas grandes', 'Só dados de papel', 'Nada que interesse a pequeno negócio'], 'Quem trata dado de cliente responde por ele.'),
    q('ib34', 'ia-bas-14', 'São direitos da pessoa dona do dado?', 'Saber o que foi guardado, corrigir, pedir exclusão e saber do compartilhamento', ['Nenhum depois de entregar o dado', 'Só pagar para apagar', 'Só reclamar na rede social'], 'Consentimento e direitos são o coração da LGPD.'),
    q('ib35', 'ia-bas-14', 'Nas ferramentas de IA que você usa, vale localizar?', 'Onde apagar conversas e ajustar o que é guardado ou usado para treino', ['Onde esconder a senha dos outros', 'Como burlar o limite do plano', 'Como apagar dado de outra pessoa'], 'Conhecer os controles é usar IA com responsabilidade.'),
  ],
  [
    q('ib36', 'ia-bas-15', 'Alucinação da IA é?', 'Fato inventado com total confiança, como livro ou lei que não existe', ['A IA sonhando acordada', 'Erro de digitação seu', 'Falha de internet'], 'É consequência da previsão de padrão, e toda IA pode alucinar.'),
    q('ib37', 'ia-bas-15', 'Sinal de alerta numa resposta da IA é?', 'Número muito específico sem fonte, nome estranho e link que não abre', ['Frase curta e simples', 'Resposta em lista', 'Tom educado'], 'Quanto mais perfeito e conveniente, mais merece conferência.'),
    q('ib38', 'ia-bas-16', 'Verificar uma resposta da IA começa por?', 'Separar afirmações em fato, opinião e sugestão', ['Repassar para o grupo', 'Pedir a mesma coisa de novo', 'Confiar na fonte citada sem abrir'], 'Fato se confere; opinião se avalia; sugestão se testa.'),
    q('ib39', 'ia-bas-16', 'A fonte citada pela IA só vale quando?', 'Você abre e lê o trecho que sustenta a afirmação', ['O nome da fonte parece importante', 'A IA cita com confiança', 'O link é comprido'], 'A IA pode inventar a fonte também.'),
    q('ib40', 'ia-bas-16', 'Em decisão de dinheiro, saúde ou lei, a IA pode?', 'Organizar as perguntas; a resposta final vem de documento oficial ou profissional', ['Decidir sozinha por você', 'Substituir o profissional sempre', 'Assinar no seu lugar'], 'Acelerar a preparação não é entregar a decisão.'),
  ],
  [
    q('ib41', 'ia-bas-17', 'Agente de IA é?', 'Programa que recebe objetivo, quebra em etapas, usa ferramentas e executa a sequência', ['Pessoa que vende plano de IA', 'Chat que só responde pergunta', 'Robô com vontade própria'], 'Encadear etapas é o poder e o risco do agente.'),
    q('ib42', 'ia-bas-17', 'A forma segura de começar com automação é?', 'Pequena, reversível e com aprovação humana no que importa', ['Automatizar pagamento sem conferência', 'Deixar enviar para cliente sem revisão', 'Começar pelo processo mais crítico'], 'O agente prepara; você confere e autoriza.'),
    q('ib43', 'ia-bas-18', 'Limite de plano gratuito significa?', 'Uso sem pagar até certo número ou recurso; é o preço de começar sem gastar', ['Defeito que deve ser burlado', 'Que a ferramenta não presta', 'Que você deve criar conta falsa'], 'Limite conhecido permite organizar o uso.'),
    q('ib44', 'ia-bas-18', 'Plano pago de IA só vale a pena quando?', 'O uso real no seu trabalho justifica e o gratuito já aperta de verdade', ['A propaganda manda assinar', 'Todo mundo assinou', 'Você quer parecer moderno'], 'Assinatura esquecida vira gasto silencioso.'),
    q('ib45', 'ia-bas-18', 'Sobre burlar limite de plano gratuito, a posição do curso é?', 'Não fazer: organizar o uso ou pagar quando valer, sem atalho', ['Fazer com conta falsa discreta', 'Fazer só no fim do mês', 'Ensinar o truque para os amigos'], 'Atalho quebra regra da ferramenta e arrisca banimento.'),
  ],
  [
    q('ib46', 'ia-bas-19', 'Direito autoral com IA no meio continua valendo porque?', 'Texto, imagem e música de quem criou seguem protegidos, mesmo com IA ajudando', ['IA apaga qualquer direito', 'Só vale para livro impresso', 'Internet é terra sem lei'], 'A ferramenta muda; a regra de respeito não.'),
    q('ib47', 'ia-bas-19', 'Viés na resposta da IA é?', 'Preconceito ou estereótipo vindo dos dados, que você percebe e corrige', ['Opinião pessoal da máquina', 'Erro de ortografia', 'Sinal de que a IA pensa'], 'Perceber viés faz parte da conferência.'),
    q('ib48', 'ia-bas-19', 'Transparência no uso da IA significa?', 'Dizer que houve IA no processo quando isso importa para quem recebe', ['Esconder sempre para parecer autor único', 'Contar só se perguntarem duas vezes', 'Assinar o trabalho de outro'], 'Confiança se constrói com honestidade.'),
    q('ib49', 'ia-bas-20', 'Um bom projeto final deste curso é?', 'Entrega pequena, completa e de uso real, com conferência em cada etapa', ['Projeto gigante para impressionar, sem terminar', 'Cópia do trabalho de outra pessoa', 'Só apertar gerar e entregar a primeira versão'], 'O tamanho importa menos que o método.'),
    q('ib50', 'ia-bas-20', 'Ao entregar o projeto, a revisão final confere?', 'Dado protegido, fato conferido, autoria respeitada e transparência onde importa', ['Só se ficou bonito', 'Nada, a IA já conferiu', 'Só o preço de venda'], 'A assinatura final é sua, com as listas do curso.'),
  ],
];

export const IA_BASIC_FINAL_EXAM: ExamQuestion[] = [
  q('ibf01', 'ia-bas-1', 'A frase que resume o curso inteiro é?', 'IA é ferramenta de padrão, poderosa e falível, sob o seu juízo', ['IA é mente perfeita que decide por você', 'IA é ameaça da qual fugir sempre', 'IA dispensa conferência humana'], 'Sem mito e sem medo: ferramenta sob controle de quem usa.'),
  q('ibf02', 'ia-bas-4', 'Por que a IA erra com confiança?', 'Ela prevê a continuação provável, sem sinal interno de verdade', ['Ela quer enganar você', 'Ela está cansada', 'Ela copia erro de propósito'], 'Fluência não é prova de fato.'),
  q('ibf03', 'ia-bas-5', 'Pedido que funciona reúne?', 'Tarefa, contexto, formato, exemplo e revisão em rodadas', ['Duas palavras vagas', 'Senha e dado pessoal', 'Pressa e confiança cega'], 'Pedido claro é metade do resultado.'),
  q('ibf04', 'ia-bas-8', 'Na oficina e no trabalho, a regra de ouro é?', 'Hipótese se prova antes de virar decisão ou troca de peça', ['Primeira sugestão vira ordem', 'Cliente não precisa de prova', 'Teste é perda de tempo'], 'Prova antes da decisão protege cliente e profissional.'),
  q('ibf05', 'ia-bas-10', 'Texto, imagem, áudio e vídeo com IA exigem sempre?', 'Conferência humana do resultado antes de publicar ou enviar', ['Publicação imediata sem olhar', 'Esconder qualquer revisão', 'Aceitar a primeira versão'], 'Detalhe errado e fato inventado se pegam na conferência.'),
  q('ibf06', 'ia-bas-13', 'A proteção de dados no uso da IA se faz?', 'Limpando o texto antes de colar e nunca expondo senha ou cliente', ['Colando tudo e apagando depois', 'Usando conta de outra pessoa', 'Confiando que ninguém guarda nada'], 'A IA precisa do problema, não da identidade.'),
  q('ibf07', 'ia-bas-16', 'Verificação bem feita é?', 'Separar afirmações, conferir em fonte independente e testar em pequena escala', ['Pedir de novo e aceitar', 'Confiar na fonte citada sem abrir', 'Repassar e ver no que dá'], 'Método simples transforma risco em ferramenta confiável.'),
  q('ibf08', 'ia-bas-17', 'Automação e agente seguros têm?', 'Aprovação humana nos pontos que importam e erro reversível', ['Liberdade total para pagar e publicar', 'Nenhum freio, para ser moderno', 'Começo pelo processo mais crítico'], 'O agente prepara; você autoriza.'),
  q('ibf09', 'ia-bas-18', 'Com ferramentas gratuitas e custo, o caminho honesto é?', 'Conhecer o limite, organizar o uso e pagar só quando valer, sem burlar', ['Conta falsa para fugir do limite', 'Assinar tudo por impulso', 'Esquecer assinatura ativa'], 'Começar de graça e crescer com controle.'),
  q('ibf10', 'ia-bas-20', 'O projeto final prova que?', 'Você sabe pedir, produzir, conferir e assumir a entrega com método', ['A IA fez tudo sozinha', 'Certificado substitui prática', 'Curso livre promete emprego e renda'], 'Curso livre de qualificação: método seu, sem promessa milagrosa.'),
];
