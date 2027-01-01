/**
 * HENIZA EDUCA — segmentos por profissão/nicho (pedido do Tael,
 * 2027-01-01): cada segmento tem sua vitrine própria, sem misturar
 * mecânico com gestor, IA com música, arte com Santé. Infantil e
 * Finanças aparecem como segmentos em revisão, sem venda e sem
 * link para piloto escondido atrás de login.
 */
export type EducaSegment = {
  slug: string;
  label: string;
  audience: string;
  color: string;
  badge: string;
  productIds: string[];
  /** Segmento só informativo: em revisão, ainda sem venda. */
  info?: string;
  /** Ofícios futuros só no banco de desejo: sem venda, sem preço. */
  wishItems?: { id: string; title: string; hook: string }[];
};

export const EDUCA_SEGMENTS: EducaSegment[] = [
  {
    slug: 'oficina-mecanico',
    label: 'Oficina · Mecânico',
    audience: 'Para quem trabalha no carro: diagnóstico, elétrica, scanner, freios, suspensão, motor e câmbio.',
    color: '#00FF66',
    badge: 'à venda',
    productIds: ['oficia-mecanica-eletrica'],
  },
  {
    slug: 'oficina-gestor-recepcao',
    label: 'Oficina · Gestor, dono e recepção',
    audience: 'Para quem recebe o cliente e toca a oficina: recepção, aprovação, execução, entrega, finanças e gestão. A opção completa junta técnica + gestão.',
    color: '#4ADE80',
    badge: 'à venda',
    productIds: ['oficia-gestao-sem-tecnica', 'turma-fundadora'],
  },
  {
    slug: 'ia',
    label: 'IA · Inteligência artificial',
    audience: 'Para quem quer usar IA no trabalho e nos projetos, do primeiro passo à arquitetura e governança.',
    color: '#38BDF8',
    badge: 'à venda',
    productIds: [
      'ia-tech-comecando-sem-mito',
      'ia-tech-do-prompt-ao-projeto',
      'ia-tech-arquitetura-e-governanca',
      'combo-trilha-ia',
    ],
  },
  {
    slug: 'musica',
    label: 'Música · Teoria e instrumentos',
    audience: 'Teoria e lançamento de um lado; violão, cavaquinho, piano e viola caipira do outro — cada instrumento no seu curso.',
    color: '#E879F9',
    badge: 'à venda',
    productIds: [
      'musica-cult-da-ideia-ao-lancamento',
      'teoria-musical-cult-do-som-ao-arranjo',
      'violao-cult-da-madeira-ao-som',
      'cavaquinho-cult-da-madeira-a-roda',
      'piano-cult-da-madeira-ao-som',
      'viola-caipira-cult-da-madeira-ao-som',
      'combo-trilha-cult',
    ],
  },
  {
    slug: 'arte',
    label: 'Arte · Visual e manual',
    audience: 'Pintura e fotografia no visual; bordado e crochê no manual — técnica, acabamento, precificação e venda.',
    color: '#FB923C',
    badge: 'à venda',
    productIds: [
      'pintura-art-do-olhar-a-obra',
      'fotografia-art-do-olhar-ao-portfolio',
      'bordado-art-do-risco-a-peca',
      'croche-art-do-fio-a-peca',
      'combo-trilha-art',
    ],
  },
  {
    slug: 'sante',
    label: 'Santé · Clínicas e estética',
    audience: 'Gestão para clínicas de estética, por profissão. Venda só depois de revisor real nomeado de cada área.',
    color: '#2DD4BF',
    badge: 'em revisão',
    productIds: ['gestao-clinicas-estetica-sante-do-portao-ao-lixo'],
  },
  {
    slug: 'infantil',
    label: 'Infantil · 4 a 6 anos',
    audience: 'Apostilas e AVA infantil com o Hênio mascote, para criança aprender brincando com um adulto junto.',
    color: '#FACC15',
    badge: 'em revisão pedagógica',
    productIds: [],
    info: 'Em revisão pedagógica real — ainda não está à venda.',
  },
  {
    slug: 'financas',
    label: 'Finanças · Pessoal e empresarial',
    audience: 'Gestão financeira pessoal/familiar e empresarial, em trilhas separadas para pessoa e para empresa.',
    color: '#A3E635',
    badge: 'em revisão',
    productIds: [],
    info: 'Em revisão de economista/gestor de finanças — ainda não está à venda.',
  },
  {
    slug: 'novos-oficios',
    label: 'Novos ofícios · chegando',
    audience: 'Profissões que quase ninguém ensina online — e que pagam bem para quem sabe fazer. Ainda não estão à venda: entre no banco de desejo e ajude a decidir qual abre primeiro.',
    color: '#FACC15',
    badge: 'banco de desejo',
    productIds: [],
    info: 'Você vota com o desejo: o ofício mais pedido entra na frente da fila de produção, com revisor real da área antes de qualquer venda.',
    wishItems: [
      { id: 'joalheria-ourives', title: 'Joalheria · Ourives', hook: 'Criar e consertar joias em prata e ouro, do desenho ao acabamento — e montar seu ateliê.' },
      { id: 'relojoaria', title: 'Relojoaria', hook: 'Reparar relógios que ninguém mais conserta: mecânica fina, troca de peças e revisão completa.' },
      { id: 'chaveiro', title: 'Chaveiro', hook: 'Cópias, fechaduras, abertura sem dano e chave codificada — serviço que a cidade pede todo dia.' },
      { id: 'vidraceiro', title: 'Vidraceiro', hook: 'Box, espelho, janela e fachada: medir, cortar, temperar e instalar com segurança.' },
      { id: 'serralheiro', title: 'Serralheiro', hook: 'Portão, grade e estrutura em metal: corte, solda, acabamento e orçamento que fecha.' },
      { id: 'tecnico-celular', title: 'Técnico de celular', hook: 'Troca de tela, bateria, placa e diagnóstico — a bancada que nunca fica sem cliente.' },
      { id: 'eletroeletronicos', title: 'Eletroeletrônicos', hook: 'Consertar TV, som, fonte e placa: diagnóstico com multímetro e reparo que volta a funcionar.' },
      { id: 'culinaria-empresarial', title: 'Culinária empresarial', hook: 'Cozinha que vende: cardápio, custo por prato, produção e delivery sem perder dinheiro.' },
      { id: 'cuidador-animais', title: 'Cuidador de animais', hook: 'Pet sitter, banho, passeio e hospedagem: cuidar bem e cobrar pelo serviço.' },
      { id: 'cuidador-criancas', title: 'Cuidador de crianças', hook: 'Cuidar com segurança, rotina e brincadeira — profissão de confiança para as famílias.' },
      { id: 'cuidador-idosos', title: 'Cuidador de idosos', hook: 'Acompanhar, medicar na hora certa e dar autonomia com respeito — demanda que só cresce.' },
      { id: 'funilaria-pintura-autos-caminhoes', title: 'Funilaria e pintura · autos e caminhões', hook: 'Desamassar, preparar e pintar carro e caminhão com acabamento de fábrica.' },
      { id: 'pedreiro', title: 'Pedreiro', hook: 'Do alicerce ao acabamento: leitura de projeto, orçamento e obra entregue no prazo.' },
      { id: 'marceneiro', title: 'Marceneiro', hook: 'Móvel sob medida que encaixa: corte, montagem, acabamento e preço certo.' },
      { id: 'churrasqueiro', title: 'Churrasqueiro', hook: 'Fogo, ponto da carne e evento completo — do churrasco de família ao contrato de festa.' },
      { id: 'eletricista', title: 'Eletricista', hook: 'Instalação, quadro, chuveiro e manutenção com segurança e norma — serviço pedido toda semana.' },
      { id: 'encanador', title: 'Encanador', hook: 'Vazamento, entupimento e instalação hidráulica sem quebrar a casa inteira.' },
      { id: 'ar-condicionado', title: 'Ar-condicionado', hook: 'Instalar, limpar e consertar split: o técnico que o verão inteiro procura.' },
      { id: 'energia-solar', title: 'Energia solar', hook: 'Dimensionar e instalar sistema solar residencial — o mercado que mais cresce no telhado.' },
      { id: 'estetica-automotiva', title: 'Estética automotiva', hook: 'Polimento, vitrificação e higienização: deixar o carro novo de novo e cobrar por isso.' },
      { id: 'barbeiro', title: 'Barbeiro', hook: 'Corte, barba e degradê com técnica — e a barbearia própria saindo do papel.' },
    ],
  },
  {
    slug: 'redes-sociais-negocios',
    label: 'Redes sociais · para negócios',
    audience: 'Instagram, TikTok e Facebook separados por nicho — nada de curso genérico: cada negócio aprende a postar, anunciar e vender do seu jeito.',
    color: '#F472B6',
    badge: 'banco de desejo',
    productIds: [],
    info: 'Ainda não estão à venda: entre no banco de desejo do seu nicho e ajude a decidir qual abre primeiro. Perfil que vende, conteúdo, vídeo, anúncio local, WhatsApp, Google e medir vendas.',
    wishItems: [
      { id: 'instagram-para-oficina', title: 'Instagram para oficina', hook: 'Perfil que vende, vídeo da dor do cliente, antes e depois, anúncio local e WhatsApp lotado de orçamento.' },
      { id: 'instagram-para-clinica-beleza', title: 'Instagram para clínica, beleza e estética', hook: 'Agenda cheia sem prometer resultado: conteúdo de confiança, bastidores, prova social e agendamento pelo WhatsApp.' },
      { id: 'instagram-para-loja-comercio', title: 'Instagram para loja e comércio', hook: 'Vitrine no celular: foto que vende, stories de oferta, catálogo, anúncio local e venda no WhatsApp.' },
      { id: 'tiktok-para-negocios-locais', title: 'TikTok para negócios locais', hook: 'Vídeo curto que o bairro inteiro vê: gancho nos 3 primeiros segundos, bastidor real e cliente chamando no WhatsApp.' },
      { id: 'tiktok-para-oficina-estetica-automotiva', title: 'TikTok para oficina e estética automotiva', hook: 'Diagnóstico, polimento e antes/depois em vídeo: transformar serviço em conteúdo que traz carro pra dentro.' },
      { id: 'facebook-para-negocios-locais', title: 'Facebook para negócios locais', hook: 'Página, grupos do bairro e anúncio local bem mirado: alcançar quem mora perto e compra de verdade.' },
    ],
  },
  {
    slug: 'videogames',
    label: 'Videogames · por jogo',
    audience: 'Cada jogo tem seu curso próprio, separado: aprender a jogar melhor, do básico ao avançado, sem misturar um jogo com outro.',
    color: '#A78BFA',
    badge: 'banco de desejo',
    productIds: [],
    info: 'Ainda não estão à venda: entre no banco de desejo do seu jogo e ajude a decidir qual abre primeiro. Curso livre da HENIZA EDUCA, sem vínculo com os fabricantes dos jogos.',
    wishItems: [
      { id: 'videogame-minecraft', title: 'Minecraft', hook: 'Sobreviver, construir e automatizar: do primeiro abrigo às construções grandes, redstone e servidor com amigos.' },
      { id: 'videogame-efootball', title: 'eFootball', hook: 'Montar o time, dominar a tática e parar de perder online: formação, marcação, ataque e leitura de jogo.' },
      { id: 'videogame-gran-turismo', title: 'Gran Turismo', hook: 'Pilotar rápido sem sair da pista: freada, traçado, ajuste do carro e corrida limpa do começo ao pódio.' },
    ],
  },
  {
    slug: 'habilidades-que-vendem',
    label: 'Habilidades que vendem · chegando',
    audience: 'O que o mercado pede todo dia: vídeo, planilha, inglês, vendas, foto e drone — para trabalhar melhor, vender mais ou prestar serviço.',
    color: '#38BDF8',
    badge: 'banco de desejo',
    productIds: [],
    info: 'Ainda não estão à venda: entre no banco de desejo e ajude a decidir qual abre primeiro, com revisor real da área antes de qualquer venda.',
    wishItems: [
      { id: 'youtube-para-negocios', title: 'YouTube para negócios', hook: 'Canal que traz cliente: vídeo que o Google encontra, título que clica e assunto que o seu bairro procura.' },
      { id: 'edicao-de-video-celular', title: 'Edição de vídeo no celular', hook: 'Cortar, legendar e deixar o vídeo profissional só com o celular — para postar todo dia sem travar.' },
      { id: 'excel-para-trabalho-e-negocios', title: 'Excel para trabalho e negócios', hook: 'Planilha sem medo: controle de caixa, estoque, orçamento e relatório que o chefe e o cliente entendem.' },
      { id: 'ingles-para-trabalho-e-viagem', title: 'Inglês para trabalho e viagem', hook: 'Falar o essencial sem travar: atendimento, entrevista, viagem e reunião — do zero ao uso real.' },
      { id: 'vendas-e-atendimento-no-whatsapp', title: 'Vendas e atendimento no WhatsApp', hook: 'Responder rápido, não perder orçamento e fechar venda: roteiro de conversa, catálogo e follow-up sem ser chato.' },
      { id: 'fotografia-com-celular-para-negocios', title: 'Fotografia com celular para negócios', hook: 'Foto de produto, serviço e antes/depois que vende — luz, ângulo e edição só com o celular.' },
      { id: 'drone-pilotagem-e-filmagem', title: 'Drone · pilotagem e filmagem', hook: 'Voar com segurança e dentro das regras, filmar imóvel, obra e evento — e transformar voo em serviço pago.' },
    ],
  },
  {
    slug: 'futuro-chegando',
    label: 'Futuro chegando · tecnologia e cuidado',
    audience: 'Os temas que estão chegando na rua e na casa das pessoas: IA no ofício, robótica, impressão 3D, carro elétrico, casa inteligente e cuidado digital.',
    color: '#34D399',
    badge: 'banco de desejo',
    productIds: [],
    info: 'Ainda não estão à venda: entre no banco de desejo e ajude a decidir qual abre primeiro, com revisor real da área e segurança em primeiro lugar antes de qualquer venda.',
    wishItems: [
      { id: 'ia-para-oficios', title: 'IA para ofícios', hook: 'Usar IA no serviço de todo dia: orçamento, atendimento, anúncio e organização — sem perder o toque humano.' },
      { id: 'robotica-aplicada', title: 'Robótica aplicada', hook: 'Montar, programar e consertar robôs e automações simples: sensores, motores e projetos que funcionam.' },
      { id: 'impressao-3d', title: 'Impressão 3D', hook: 'Modelar e imprimir peça, protótipo e produto sob encomenda: do arquivo à peça vendida.' },
      { id: 'manutencao-veiculos-eletricos', title: 'Manutenção de veículos elétricos', hook: 'O carro elétrico chegou na oficina: diagnóstico, bateria e segurança em alta tensão, com revisor real da área.' },
      { id: 'cuidador-digital', title: 'Cuidador digital', hook: 'Ajudar idoso e família no celular, banco e internet com paciência — e proteger contra golpe.' },
      { id: 'agro-urbano', title: 'Agro urbano', hook: 'Horta, hidroponia e produção de alimento na cidade: plantar, colher e vender perto de casa.' },
      { id: 'casa-inteligente', title: 'Casa inteligente', hook: 'Instalar e configurar luz, câmera, fechadura e automação: conforto e segurança que o cliente paga.' },
      { id: 'baterias-e-armazenamento-de-energia', title: 'Baterias e armazenamento de energia', hook: 'Bateria de lítio, nobreak e energia guardada do sol: montar, testar e manter com segurança.' },
      { id: 'reciclagem-eletronica', title: 'Reciclagem eletrônica', hook: 'Desmontar, reaproveitar e descartar eletrônico do jeito certo: renda com o que ia pro lixo.' },
      { id: 'acessibilidade-digital', title: 'Acessibilidade digital', hook: 'Deixar site, vídeo e atendimento acessíveis para todo mundo: legenda, leitura fácil e inclusão que vende.' },
    ],
  },
];

/** Combo que atravessa segmentos fica por último, fora das vitrines. */
export const EDUCA_ALL_SEGMENTS_PRODUCT_ID = 'combo-educa-completa';

export const segmentForProduct = (productId: string): EducaSegment | undefined =>
  EDUCA_SEGMENTS.find((s) => s.productIds.includes(productId));

/** Introduções gratuitas seguem o mesmo segmento do curso. */
export const segmentForIntro = (introId: string): EducaSegment | undefined =>
  introId === 'diagnostico-automotivo-essencial'
    ? EDUCA_SEGMENTS.find((s) => s.slug === 'oficina-gestor-recepcao')
    : segmentForProduct(introId);

/** Nicho fino dentro do segmento, mostrado no cartão do curso. */
export const NICHE_BY_PRODUCT: Record<string, string> = {
  'oficia-mecanica-eletrica': 'Mecânico · só técnica',
  'oficia-gestao-sem-tecnica': 'Gestor e recepção · sem técnica',
  'turma-fundadora': 'Completa · técnica + gestão',
  'musica-cult-da-ideia-ao-lancamento': 'Música · ideia ao lançamento',
  'teoria-musical-cult-do-som-ao-arranjo': 'Música · teoria',
  'violao-cult-da-madeira-ao-som': 'Instrumento · violão',
  'cavaquinho-cult-da-madeira-a-roda': 'Instrumento · cavaquinho',
  'piano-cult-da-madeira-ao-som': 'Instrumento · piano',
  'viola-caipira-cult-da-madeira-ao-som': 'Instrumento · viola caipira',
  'pintura-art-do-olhar-a-obra': 'Arte visual · pintura',
  'fotografia-art-do-olhar-ao-portfolio': 'Arte visual · fotografia',
  'bordado-art-do-risco-a-peca': 'Arte manual · bordado',
  'croche-art-do-fio-a-peca': 'Arte manual · crochê',
  'gestao-clinicas-estetica-sante-do-portao-ao-lixo': 'Santé · gestão de clínica de estética',
};
