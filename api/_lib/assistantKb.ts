// Assistente OficIA — base de conhecimento oficial do sistema.
// Arquivo puro (sem dependência de servidor) para ser usado na tela
// (resposta instantânea, custo zero) e no servidor (fundamento do Gemini).
// Só descreve o que existe de verdade no OficIA/Universidade.

export type AssistantShortcut = { label: string; action: string };
export type AssistantEntry = {
  id: string;
  sectors: string[];
  keywords: string[];
  question: string;
  answer: string;
  shortcut?: AssistantShortcut;
};

export const ASSISTANT_SECTORS = [
  'recepcao', 'triagem', 'diagnostico', 'orcamento', 'execucao', 'entrega',
  'gestor', 'plataforma', 'universidade',
] as const;

const ALL = ['recepcao', 'triagem', 'diagnostico', 'orcamento', 'execucao', 'entrega', 'gestor'];

export const ASSISTANT_KB: AssistantEntry[] = [
  {
    id: 'setores',
    sectors: ALL,
    keywords: ['setor', 'setores', 'passar o carro', 'passagem', 'proximo setor', 'fila', 'patio', 'onde esta o carro', 'fluxo'],
    question: 'Como o carro anda pelos setores?',
    answer:
      'O carro anda em cadeia: Recepção → Triagem → Diagnóstico → Orçamento → Execução → Entrega/Pós.\n' +
      '1. No pátio por setores, toque no carro da sua fila.\n' +
      '2. Faça o trabalho do seu setor nos painéis abaixo.\n' +
      '3. Toque em "Passar para o próximo setor" — o próximo setor recebe e o histórico guarda quem passou e quando.\n' +
      'Carro travado aparece em vermelho com o motivo. Cada setor só mexe no carro que está com ele; o gestor vê tudo.',
  },
  {
    id: 'devolver-bloquear',
    sectors: ALL,
    keywords: ['devolver', 'bloquear', 'desbloquear', 'travado', 'carro travado', 'aguardando peca', 'voltar o carro', 'motivo'],
    question: 'Como devolvo ou bloqueio um carro?',
    answer:
      'No pátio por setores, com o carro selecionado:\n' +
      '• Devolver: volta o carro ao setor anterior — o sistema pede o motivo (ex.: faltou foto, relato incompleto).\n' +
      '• Bloquear: marca o carro travado em vermelho com o motivo (ex.: aguardando peça, aguardando cliente).\n' +
      '• Desbloquear: quando o motivo acabar, libere e passe adiante.\n' +
      'Tudo fica no histórico do carro, com quem fez e quando.',
  },
  {
    id: 'recepcao-rapida',
    sectors: ['recepcao', 'gestor'],
    keywords: ['recepcao rapida', 'entrada do carro', 'registrar entrada', 'receber carro', 'abrir os', 'ordem de servico', 'foto da placa', 'foto do painel', 'avaria', 'combustivel'],
    question: 'Como registro a entrada de um carro?',
    answer:
      'Na tela Recepção, painel "Recepção rápida · entrada do carro":\n' +
      '1. Placa digitada ou botão "Foto da placa" (lê sozinho e mostra se o carro já veio antes).\n' +
      '2. Nome e WhatsApp do cliente, modelo/ano conferidos.\n' +
      '3. KM digitado ou "Foto do painel", combustível, estado geral, avarias que já existiam e itens deixados no carro.\n' +
      '4. Fotos guiadas: frente, traseira, laterais, interior/painel e avaria.\n' +
      '5. Relato do cliente digitado ou ditado e autorização de teste de rua.\n' +
      '6. "Registrar entrada" cria a OS, leva placa/KM/relato para o diagnóstico e gera o resumo para o cliente confirmar no WhatsApp.',
    shortcut: { label: 'Ir para a Recepção', action: 'sector:recepcao' },
  },
  {
    id: 'placa',
    sectors: ['recepcao', 'triagem', 'diagnostico', 'gestor'],
    keywords: ['placa', 'buscar dados da placa', 'fipe', 'consulta por placa', 'dados do veiculo'],
    question: 'Como funciona a busca por placa?',
    answer:
      'Em Recepção ou Triagem/Diagnóstico, com a placa completa (7 caracteres), toque em "Buscar dados da placa".\n' +
      'Preenche marca, modelo, versão, ano, cor, combustível, cidade/UF, situação e FIPE — tudo editável, com o rótulo da fonte.\n' +
      'Placa que a oficina já consultou volta do cadastro da própria oficina, sem gastar consulta nova. "Atualizar consulta" só quando quiser dado novo.\n' +
      'Se aparecer "consulta ainda não ativada", preencha na mão por enquanto: a ativação é do gestor/HENIZA. A busca traz dado do veículo, nunca dono, CPF ou endereço.',
    shortcut: { label: 'Ir para a Recepção', action: 'sector:recepcao' },
  },
  {
    id: 'cpf',
    sectors: ['recepcao', 'gestor'],
    keywords: ['cpf', 'buscar cliente', 'cadastro do cliente', 'cliente ja cadastrado', 'nota fiscal'],
    question: 'Dá para buscar cliente por CPF?',
    answer:
      'Buscar dado pessoal em base de terceiros, não — isso é invasivo e o OficIA não faz.\n' +
      'O caminho certo está na Recepção: campo de CPF opcional (só para nota), com validação dos dígitos e exibição mascarada. O botão "Buscar no cadastro" encontra o cliente já cadastrado na sua própria oficina e preenche nome, WhatsApp, placa e carro.\n' +
      'CPF nunca aparece no link do cliente nem nas estatísticas.',
    shortcut: { label: 'Ir para a Recepção', action: 'sector:recepcao' },
  },
  {
    id: 'diagnostico',
    sectors: ['triagem', 'diagnostico', 'gestor'],
    keywords: ['diagnostico', 'fechar diagnostico', 'codigo do scanner', 'dtc', 'sintoma', 'causas provaveis', 'pode rodar'],
    question: 'Como fecho um diagnóstico?',
    answer:
      'Na tela Triagem/Diagnóstico:\n' +
      '1. Confira placa, marca (todas as marcas, digite livre) e modelo.\n' +
      '2. Escreva o que o carro apresenta e/ou o código do scanner; pode anexar foto, áudio ou vídeo de evidência.\n' +
      '3. Toque em "Fechar diagnóstico".\n' +
      'Volta em linguagem de oficina: causas prováveis em ordem com chance e motivo, testes de confirmação com valor esperado e o que fazer se não bater, peças prováveis, tempo de serviço, "pode rodar assim?" e texto pronto para o cliente.\n' +
      'Especificação de modelo específico é sempre "conferir no manual" — o sistema não inventa valor.',
    shortcut: { label: 'Ir para o Diagnóstico', action: 'sector:diagnostico' },
  },
  {
    id: 'foto-scanner',
    sectors: ['triagem', 'diagnostico', 'gestor'],
    keywords: ['foto do scanner', 'ler codigo', 'foto da tela', 'scanner', 'obd'],
    question: 'Posso mandar foto da tela do scanner?',
    answer:
      'Pode. Na tela de Diagnóstico, anexe a foto da tela do scanner no campo de evidência e toque em "Fechar diagnóstico" — o sistema lê o código e o texto da tela e cruza com o relato e o histórico do carro.\n' +
      'Foto ilegível volta com aviso claro: aproxime, tire o reflexo e tente de novo. Também dá para ditar o relato por áudio.',
    shortcut: { label: 'Ir para o Diagnóstico', action: 'sector:diagnostico' },
  },
  {
    id: 'prova-peca',
    sectors: ['diagnostico', 'orcamento', 'execucao', 'gestor'],
    keywords: ['prova da peca', 'condenar peca', 'suspeita', 'condenada com prova', 'medicao', 'etiqueta', 'peca velha', 'troca sem necessidade'],
    question: 'Como funciona a prova da peça?',
    answer:
      'É o coração do OficIA: peça só é condenada com prova.\n' +
      '1. Depois do diagnóstico, abra o painel "Prova da peça".\n' +
      '2. Confira primeiro as causas baratas: conector, aterramento, fusível/relé, chicote e alimentação.\n' +
      '3. Cada peça do orçamento começa SUSPEITA — CONFIRMAR. Vira CONDENADA COM PROVA só com medição registrada (medido × esperado), foto do dano ou teste descrito com resultado.\n' +
      '4. A peça velha ganha etiqueta (ex.: PV-XXXXXX), foto e destino: devolvida ao cliente, guardada até uma data ou descartada com aceite.\n' +
      'Sem prova, o link do cliente avisa honestamente: "suspeita — se não confirmar, não troca".',
    shortcut: { label: 'Ir para o Diagnóstico', action: 'sector:diagnostico' },
  },
  {
    id: 'link-cliente',
    sectors: ['orcamento', 'entrega', 'gestor'],
    keywords: ['link do cliente', 'aprovacao do cliente', 'mandar orcamento', 'whatsapp do cliente', 'cliente aprova', 'validade do link'],
    question: 'Como mando o orçamento para o cliente aprovar?',
    answer:
      'Depois do diagnóstico, no painel "Link do cliente · aprovação + Pix":\n' +
      '1. Confira peças e mão de obra separados, total e prazo.\n' +
      '2. Gere o link e mande para o cliente (WhatsApp/e-mail).\n' +
      '3. O cliente abre sem login, vê achados, foto de evidência e a prova da peça, e aprova ou recusa com mensagem — fica registrado com data e hora.\n' +
      'O link vale 72 horas. Serviço extra gera uma nova versão do link, sem apagar a aprovação anterior.',
    shortcut: { label: 'Ir para o Orçamento', action: 'sector:orcamento' },
  },
  {
    id: 'pix',
    sectors: ['orcamento', 'entrega', 'gestor'],
    keywords: ['pix', 'comprovante', 'confirmar recebimento', 'confirmo', 'pagou', 'chave pix', 'pagamento'],
    question: 'Como funciona o Pix no link do cliente?',
    answer:
      'Depois que o cliente aprova no link, aparece o bloco Pix com a chave da oficina para copiar, o valor e o botão de enviar o comprovante.\n' +
      'A chave e o recebedor vêm do cadastro da oficina — só o gestor edita, em Minha oficina. Cada oficina cuida dos seus recebimentos.\n' +
      'A baixa é manual: o cliente manda o comprovante e você toca em "Confirmar recebimento do Pix". Não há cobrança automática nem integração com banco; nada é cobrado sem o cliente aprovar.',
    shortcut: { label: 'Ir para o Orçamento', action: 'sector:orcamento' },
  },
  {
    id: 'modelo-2porcento',
    sectors: ['orcamento', 'gestor'],
    keywords: ['2%', 'dois por cento', 'mensalidade', 'quanto custa', 'preco do oficia', 'extrato', 'heniza cobra', 'teto mensal', 'comissao'],
    question: 'Como a HENIZA cobra pelo OficIA?',
    answer:
      'Sem mensalidade: a HENIZA cobra 2% do que passar pelo OficIA.\\n' +
      'Só entra na conta a OS aprovada pelo cliente, paga e entregue — com teto mensal por porte, valor do piloto a definir.\\n' +
      'Você recebe no Pix da sua oficina; a HENIZA não fica com o dinheiro do serviço.\\n' +
      'O extrato fica na Gestão e no Financeiro, OS por OS, com peças e mão de obra separados. ' +
      'No fim do mês a HENIZA fecha a competência e você paga no Pix da HENIZA que aparece no extrato, até o dia 10 do mês seguinte.\\n' +
      'Cancelamento, recusa e retorno com garantia estornam a cobrança daquela OS. Se não passar nada, não paga nada.',
    shortcut: { label: 'Ir para a Gestão', action: 'sector:gestor' },
  },
  {
    id: 'teto',
    sectors: ['orcamento', 'gestor'],
    keywords: ['teto', 'aprova na hora', 'limite de aprovacao', 'conferencia do gestor'],
    question: 'O que é o teto de aprovação?',
    answer:
      'É o valor até onde o orçamento "aprova na hora", sem travar no balcão — o padrão é R$ 800 e cada oficina define o seu no cadastro da oficina (gestor, em Minha oficina); o servidor trava o envio acima do teto sem conferência do gestor.\n' +
      'Acima do teto, o sistema pede conferência do gestor antes de mexer no carro. O teto não aprova nada sozinho: quem aprova é o cliente, no link.',
    shortcut: { label: 'Ir para o Orçamento', action: 'sector:orcamento' },
  },
  {
    id: 'execucao',
    sectors: ['execucao', 'gestor'],
    keywords: ['execucao', 'executar servico', 'trocar a peca', 'servico aprovado'],
    question: 'O que faço na Execução?',
    answer:
      'Na Execução chega o carro com orçamento aprovado pelo cliente.\n' +
      '1. Execute só o que foi aprovado; achou serviço extra, volte para Orçamento e gere nova versão do link.\n' +
      '2. Ao tirar a peça velha, registre etiqueta, foto e destino no painel "Prova da peça" — ela entra na logística reversa.\n' +
      '3. Terminou, passe para Entrega/Pós.',
    shortcut: { label: 'Ir para a Execução', action: 'sector:execucao' },
  },
  {
    id: 'entrega',
    sectors: ['entrega', 'gestor'],
    keywords: ['entrega', 'entregar carro', 'pos-venda', 'fechar o caso', 'o que era de verdade', 'retorno', 'garantia'],
    question: 'Como fecho a entrega e o caso?',
    answer:
      'Na Entrega/Pós:\n' +
      '1. Confirme Pix/comprovante e entregue o carro com a peça velha ou o destino registrado.\n' +
      '2. Feche o caso em "Memória da oficina": "O que era de verdade?" — causa confirmada em um toque, o que resolveu, custo e tempo reais.\n' +
      '3. Se o carro voltar em garantia, marque o retorno no caso: isso pesa no próximo diagnóstico parecido.\n' +
      'Fechar o caso é o que faz a plataforma aprender com a sua oficina.',
    shortcut: { label: 'Ir para a Entrega', action: 'sector:entrega' },
  },
  {
    id: 'memoria',
    sectors: ALL,
    keywords: ['memoria', 'aprendizado', 'aprende', 'casos parecidos', 'base da rede', 'estatistica'],
    question: 'Como o OficIA aprende com os diagnósticos?',
    answer:
      'Cada caso fechado ("o que era de verdade", custo/tempo reais, retorno) entra na memória privada da sua oficina.\n' +
      'Num diagnóstico novo, o sistema busca casos parecidos por código, modelo e sintoma e mostra em linguagem de balcão: "Aqui na oficina: 4 casos parecidos — 3 eram aterramento". Com poucos casos, ele avisa honestamente que ainda está aprendendo.\n' +
      'Só oficinas que consentem explicitamente contribuem casos fechados anonimizados (sem placa, cliente ou nome da oficina) para a base da rede OficIA, da HENIZA. Sem consentimento, nada sai da sua oficina.',
  },
  {
    id: 'logistica-reversa',
    sectors: ['execucao', 'entrega', 'gestor'],
    keywords: ['logistica reversa', 'descarte', 'descarto', 'descartar', 'casco', 'bateria velha', 'oleo usado', 'pneu', 'catalisador', 'coleta', 'credito de casco'],
    question: 'Como funciona a logística reversa?',
    answer:
      'Quando o cliente aprova a troca, cada peça aprovada já entra prevista na fila como "A aplicar logística reversa" — sem duplicar.\n' +
      '1. Ao tirar a peça velha, classifique em um toque: casco remanufaturável, bateria, óleo/filtro/pneu, catalisador, eletrônico, sucata ou descarte comum.\n' +
      '2. Escolha o destino: devolvida ao cliente, casco para fornecedor com crédito estimado, coletor/reciclador, guardada aguardando coleta ou descarte correto.\n' +
      '3. No painel "Logística reversa · peças usadas", a fila agrupa por destino/fornecedor, destaca vencidos em vermelho e dá baixa com foto do recibo e crédito confirmado.\n' +
      'Crédito de casco só abate do total depois de confirmado — antes disso é "a confirmar" no link do cliente.',
    shortcut: { label: 'Ir para a Execução', action: 'sector:execucao' },
  },
  {
    id: 'fornecedores',
    sectors: ['orcamento', 'execucao', 'gestor'],
    keywords: ['fornecedor', 'cotar', 'cotacao', 'comprar peca', 'fornecedor de pecas'],
    question: 'Como cadastro e coto com fornecedor?',
    answer:
      'No painel de fornecedores há dois cadastros: fornecedor de peças (WhatsApp/e-mail, marcas/linhas, prazo de entrega, condições como crédito de casco e desconto) e fornecedor de logística reversa por tipo de descarte (contato, área, coleta ou entrega, prazo).\n' +
      'Referências nacionais já vêm semeadas e editáveis (bateria via distribuidor/IBER, pneu Reciclanip, óleo com coletor autorizado ANP, embalagem Jogue Limpo) — complete com o contato local da sua cidade.\n' +
      '"Cotar com fornecedor de peças" monta a mensagem pronta (peça, veículo, placa mascarada, estoque/preço/prazo/casco) e abre o WhatsApp dele; quem envia é você.',
    shortcut: { label: 'Ir para o Orçamento', action: 'sector:orcamento' },
  },
  {
    id: 'modo-video',
    sectors: ['entrega', 'execucao', 'gestor'],
    keywords: ['video', 'modo video', 'tiktok', 'instagram', 'gravar servico', 'roteiro', 'teleprompter'],
    question: 'Como funciona o Modo Vídeo?',
    answer:
      'Depois do diagnóstico/prova, abra "Modo vídeo · gravar o serviço".\n' +
      '1. Consentimento primeiro: sem autorização do cliente, placa, nome e rosto ficam ocultos — e a placa fica oculta mesmo com autorização.\n' +
      '2. O roteiro sai do caso real em linhas curtas: gancho, sintoma, medição/prova, peça condenada ou honestamente suspeita, peça velha/destino e chamada da oficina. Escolha o tom: direto, didático ou bastidor.\n' +
      '3. Teleprompter em tela cheia: toque para avançar a linha enquanto grava.\n' +
      '4. Legenda, hashtags, título e descrição prontos para copiar; botões de TikTok, Instagram, Facebook, X, LinkedIn e WhatsApp.\n' +
      'O vídeo fica no seu celular; o sistema guarda só os dados do registro. Postagem automática não é prometida: no TikTok/Instagram você sobe o arquivo no app.',
    shortcut: { label: 'Ir para a Entrega', action: 'sector:entrega' },
  },
  {
    id: 'equipe-logins',
    sectors: ['gestor', 'plataforma'],
    keywords: ['equipe', 'pes', 'login da equipe', 'cadastrar usuario', 'senha do funcionario', 'desativar usuario', 'redefinir senha', 'escala', 'cobertura', 'convidar pessoa', 'quem esta em cada setor', 'presenca', 'falta', 'ferias', 'ficha da pessoa', 'epi', 'trilha de decisoes'],
    question: 'Como cadastro a equipe e os logins?',
    answer:
      'Gestor: na tela de setores do OficIA, botão "Equipe" (agente PES).\n' +
      'Lá você registra a presença de hoje (presente, folga, férias, atestado ou falta, só categoria e datas), vê a cobertura real da fila — login ativo de quem está ausente não cobre setor —, a ficha de cada pessoa (função, admissão, turno, EPI entregue e curso EDUCA exigido com progresso real) e a trilha de decisões do PES. Gera convite de uso único por tela (Gestão pede confirmação reforçada) e cadastra nome, e-mail, setor e senha própria de cada pessoa. Cada um entra com o seu login e só mexe no carro do seu setor; você, gestor, vê tudo. O PES sugere convite, reativação com contexto ou mensagem pronta — nada muda sem o seu toque, e aprovar/recusar fica registrado.\n' +
      'Trocar setor, redefinir senha ou desativar derruba a sessão antiga na hora. Usuário desativado não entra nem no OficIA nem na EDUCA. Foto/áudio para o PES pede confirmação de LGPD: não manda CPF, atestado ou salário.',
  },
  {
    id: 'convites-oficinas',
    sectors: ['plataforma'],
    keywords: ['convite', 'convido', 'convidar', 'cadastrar oficina', 'oficina nova', 'nova oficina', 'suspender oficina', 'ativar oficina', 'plataforma heniza', 'oficinas'],
    question: 'Como convido e gerencio oficinas na plataforma?',
    answer:
      'HENIZA administradora: botão "Plataforma HENIZA" no topo do OficIA (ou atalho "Convites e oficinas" do portal).\n' +
      '• Gerar convite de uso único: a oficina se cadastra na tela de login em "Cadastrar oficina", com o gestor dela, e entra em teste.\n' +
      '• Criar oficina direto já ativa, ou mudar status: ativa, teste ou suspensa (suspensa é recusada pelo sistema; a oficina principal não suspende).\n' +
      'Cada oficina tem gestor, equipe e dados isolados; você vê a lista, os status e os números da base da rede, sem ver cliente/placa de ninguém.',
    shortcut: { label: 'Abrir Plataforma HENIZA', action: 'painel' },
  },
  {
    id: 'minha-oficina',
    sectors: ['gestor'],
    keywords: ['minha oficina', 'dados da oficina', 'trocar pix da oficina', 'consentimento', 'contribuir base'],
    question: 'Onde ajusto os dados da minha oficina?',
    answer:
      'Gestor: botão "Minha oficina" no topo do OficIA — dados da oficina e o consentimento de contribuir casos anonimizados para a base da rede (oficina nova entra sem consentir; desligar para contribuições futuras).\n' +
      'A chave Pix, o recebedor e os contatos do link vêm do cadastro da oficina — só o gestor edita, em Minha oficina. O link nasce da OS na tela do Financeiro e a decisão do cliente move a mesma OS. Equipe e logins ficam na tela Equipe (PES), nos setores do OficIA.',
    shortcut: { label: 'Abrir Minha oficina', action: 'painel' },
  },
  {
    id: 'universidade',
    sectors: [...ALL, 'universidade'],
    keywords: ['universidade', 'curso', 'ava', 'aula', 'apostila', 'estudar'],
    question: 'Como entro na HENIZA EDUCA?',
    answer:
      'Pelo botão da HENIZA EDUCA no OficIA, ou direto em educa.heniza.com.\n' +
      'Entre com o mesmo e-mail e senha do seu usuário da oficina — a sessão do AVA é separada da operação.\n' +
      'O curso da Oficina é "OficIA — da recepção à entrega", curso livre de aperfeiçoamento em método e processo de oficina: 16,7h de conteúdo online (carga registrada no certificado após a prova final) + até 28,9h de prática guiada evidenciada e autoavaliada à parte, não supervisionada, com apostila ilustrada em PDF para baixar dentro do curso.',
    shortcut: { label: 'Abrir a EDUCA', action: 'universidade' },
  },
  {
    id: 'certificado',
    sectors: [...ALL, 'universidade'],
    keywords: ['certificado', 'diploma', 'mec', 'nota minima', 'avaliacao', 'prova final', 'reprovou', 'tirar o certificado', 'pegar o certificado'],
    question: 'Como funciona avaliação e certificado?',
    answer:
      'Cada seção tem avaliação com nota mínima 60 para avançar — a próxima seção fica travada até aprovar. Reprovou, o sistema mostra quais aulas revisar e libera refazer.\n' +
      'No fim, avaliação final (mínimo 60) depois de todas as aulas e seções aprovadas. Aí sai um certificado único, só no final do curso, imprimível/PDF com código verificável publicamente.\n' +
      'É curso livre: o certificado comprova conclusão/qualificação, não é diploma técnico nem reconhecimento do MEC.',
    shortcut: { label: 'Abrir a EDUCA', action: 'universidade' },
  },
  {
    id: 'login-senha',
    sectors: [...ALL, 'universidade'],
    keywords: ['senha', 'esqueci', 'nao consigo entrar', 'login', 'acesso negado', 'suspensa'],
    question: 'Não consigo entrar. E agora?',
    answer:
      'Confira e-mail e senha do seu usuário da oficina (o mesmo login vale para OficIA e EDUCA, em sessões separadas).\n' +
      'Esqueceu a senha ou foi desativado: peça ao gestor da oficina para redefinir/reativar em "Equipe e logins". Oficina suspensa é recusada pelo sistema — nesse caso, o gestor fala com a HENIZA.\n' +
      'Nunca compartilhe sua senha: cada setor tem login próprio e o histórico registra quem fez cada passagem.',
  },
  {
    id: 'marcas',
    sectors: ['recepcao', 'triagem', 'diagnostico', 'gestor'],
    keywords: ['marca', 'marcas', 'modelo nao aparece', 'outra marca'],
    question: 'E se a marca/modelo não estiver na lista?',
    answer:
      'Todas as marcas são aceitas: o campo de marca é pesquisável e livre — digite qualquer marca vendida no Brasil, atual ou da frota antiga, e o modelo também é texto livre.\n' +
      'Onde há conhecimento específico da marca, ele entra no diagnóstico; nas demais, vale o diagnóstico geral forte e "conferir no manual" para especificação. Sem logo de montadora nem parceria inventada.',
    shortcut: { label: 'Ir para o Diagnóstico', action: 'sector:diagnostico' },
  },
];

export function normalizeAssistantText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findAssistantAnswer(question: string): AssistantEntry | null {
  const q = ` ${normalizeAssistantText(question)} `;
  let best: AssistantEntry | null = null;
  let bestScore = 0;
  for (const entry of ASSISTANT_KB) {
    let score = 0;
    for (const kw of entry.keywords) {
      const k = normalizeAssistantText(kw);
      if (q.includes(` ${k} `) || q.includes(k)) score += k.includes(' ') ? 3 : 1;
    }
    // Pergunta sugerida tocada: casa exato com a pergunta da base.
    if (normalizeAssistantText(question) === normalizeAssistantText(entry.question)) score += 10;
    if (score > bestScore) { bestScore = score; best = entry; }
  }
  return bestScore >= 1 ? best : null;
}

const SYSTEM_TERMS = [
  'oficia', 'sistema', 'tela', 'botao', 'painel', 'setor', 'recepcao', 'triagem',
  'diagnostico', 'orcamento', 'execucao', 'entrega', 'gestor', 'cliente', 'link',
  'pix', 'peca', 'carro', 'os', 'placa', 'cpf', 'universidade', 'curso',
  'certificado', 'login', 'senha', 'equipe', 'oficina', 'convite', 'fornecedor',
  'video', 'memoria', 'logistica', 'aprovacao', 'teto', 'cadastro', 'usuario',
];

export function looksLikeSystemQuestion(question: string): boolean {
  const q = ` ${normalizeAssistantText(question)} `;
  return SYSTEM_TERMS.some((t) => q.includes(` ${t} `) || q.includes(t));
}

export const ASSISTANT_OUT_OF_SCOPE =
  'Sou o Assistente OficIA, oficial do sistema: tiro dúvida de uso do OficIA e da HENIZA EDUCA — setores, prova da peça, link do cliente/Pix, recepção, placa, logística reversa, modo vídeo, equipe, convites e curso.\n' +
  'Isso aí está fora do meu balcão. Pergunta de diagnóstico do carro é na tela de Diagnóstico; dúvida do sistema, pode perguntar aqui que eu mostro onde clicar.';

export function suggestedQuestions(sector: string, platformAdmin = false): string[] {
  const key = platformAdmin ? 'plataforma' : sector;
  const mine = ASSISTANT_KB.filter((e) => e.sectors.includes(key)).map((e) => e.question);
  const base = ['Como o carro anda pelos setores?', 'Como funciona a prova da peça?', 'Como entro na HENIZA EDUCA?'];
  return [...new Set([...mine, ...base])].slice(0, 6);
}

/** Resumo compacto para fundamentar o Gemini (só sistema, sem inventar). */
export function assistantKbSummary(): string {
  return ASSISTANT_KB.map((e) => `- ${e.question} ${e.answer.replace(/\n/g, ' ')}`).join('\n');
}
