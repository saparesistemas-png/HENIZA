/**
 * Traduções da HENIZA (PT / EN / ES).
 *
 * Os botões PT·EN·ES do cabeçalho existiam, mas o idioma só era
 * passado ao workspace da OficIA — Holding, Tech e as filhas nunca
 * recebiam o `lang`, então nada mudava na tela (reclamação do Natan
 * em 2026-12-18: "tem os botões en es, mas nao funcionam").
 *
 * Correção: camada única de tradução aplicada à tela inteira.
 * - Dicionário PT -> [EN, ES] com os textos das telas públicas
 *   (Holding, Tech, Cult, Art, SANTÉ, EDUCA, cabeçalho, rodapé,
 *   portões de login, parceiro, instruções e modais).
 * - A escolha é lembrada em cookie do domínio .heniza.com (vale em
 *   todas as filhas) + localStorage como reserva.
 * - MutationObserver reaplica ao trocar de tela/modal; o texto
 *   original em português fica guardado e volta intacto no PT.
 * - Nomes próprios (HENIZA, OficIA, OricIA, PredicIA, TrindIA,
 *   Sonora, pessoas, e-mails, domínios) não são traduzidos.
 * - Conteúdo digitado pelo usuário não é tocado: só textos exatos
 *   do dicionário e atributos placeholder/title/aria-label/alt.
 */

export type HenizaLang = 'pt' | 'en' | 'es';

const STORAGE_KEY = 'heniza_lang';

export function loadLang(): HenizaLang {
  if (typeof window === 'undefined') return 'pt';
  try {
    const cookie = document.cookie
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${STORAGE_KEY}=`));
    const fromCookie = cookie?.split('=')[1];
    if (fromCookie === 'pt' || fromCookie === 'en' || fromCookie === 'es') return fromCookie;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'pt' || saved === 'en' || saved === 'es') return saved;
  } catch {
    /* armazenamento indisponível: fica no português */
  }
  return 'pt';
}

export function saveLang(lang: HenizaLang) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* segue só com o cookie */
  }
  try {
    const host = window.location.hostname;
    const domain = host === 'heniza.com' || host.endsWith('.heniza.com') ? '; domain=.heniza.com' : '';
    document.cookie = `${STORAGE_KEY}=${lang}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax${domain}`;
  } catch {
    /* cookie bloqueado: localStorage já guardou */
  }
}

/** PT -> [EN, ES] */
const DICT: Record<string, [string, string]> = {
  'Sem mensalidade.': ['No monthly fee.', 'Sin mensualidad.'],
  '2% do que passar pelo OficIA.': ['2% of what goes through OficIA.', '2% de lo que pase por OficIA.'],
  'OficIA sem mensalidade · 2% do que passar': ['OficIA with no monthly fee · 2% of what goes through', 'OficIA sin mensualidad · 2% de lo que pase'],
  'Passou pelo OficIA': ['Went through OficIA', 'Pasó por OficIA'],
  '2% do mês': ['2% this month', '2% del mes'],
  'Devido': ['Due', 'Debido'],
  'Nenhuma OS cobrável nesta competência ainda. Só entra OS aprovada, paga e entregue.': ['No chargeable work order this month yet. Only approved, paid and delivered orders count.', 'Ninguna orden cobrable este mes todavía. Solo cuentan las aprobadas, pagadas y entregadas.'],
  'Caixa HENIZA · OficIA sem mensalidade, 2% do que passar': ['HENIZA cash · OficIA with no monthly fee, 2% of what goes through', 'Caja HENIZA · OficIA sin mensualidad, 2% de lo que pase'],
  'Fechar competência': ['Close month', 'Cerrar el mes'],
  'Registrar baixa do Pix': ['Record Pix payment', 'Registrar pago Pix'],
  'Salvar configuração': ['Save settings', 'Guardar configuración'],
  // Cabeçalho, navegação e rodapé
  'TECNOLOGIA QUE CONECTA. SOLUÇÕES QUE TRANSFORMAM.': [
    'TECHNOLOGY THAT CONNECTS. SOLUTIONS THAT TRANSFORM.',
    'TECNOLOGÍA QUE CONECTA. SOLUCIONES QUE TRANSFORMAN.',
  ],
  'Início': ['Home', 'Inicio'],
  'Painel Admin': ['Admin Panel', 'Panel Admin'],
  'Sair': ['Sign out', 'Salir'],
  'Entrar': ['Sign in', 'Entrar'],
  'Instalar': ['Install', 'Instalar'],
  'no Celular': ['on Phone', 'en el Celular'],
  'Diagnóstico': ['Diagnosis', 'Diagnóstico'],
  'Instruções': ['Instructions', 'Instrucciones'],
  'Ser Parceiro': ['Become a Partner', 'Ser Socio'],
  'Seja um parceiro': ['Become a partner', 'Sea un socio'],
  'Como usar': ['How to use', 'Cómo usar'],
  'Instalar no celular': ['Install on your phone', 'Instalar en el celular'],
  'Diagnóstico Automotivo': ['Automotive Diagnosis', 'Diagnóstico Automotriz'],
  'Instruções de Uso': ['Instructions for Use', 'Instrucciones de Uso'],
  'Seja um Parceiro': ['Become a Partner', 'Sea un Socio'],
  'Dúvidas?': ['Questions?', '¿Dudas?'],
  'Ver Instruções': ['See Instructions', 'Ver Instrucciones'],
  'Setores': ['Departments', 'Sectores'],
  'Voltar à Tela Inicial': ['Back to Home', 'Volver a la Pantalla Inicial'],
  'Clique para ir à Tela Inicial': ['Click to go to Home', 'Haga clic para ir a la Pantalla Inicial'],
  'Voltar ao Início': ['Back to Home', 'Volver al Inicio'],
  'Abrir Painel de Autorizações e Pedidos de Acesso': [
    'Open Authorizations and Access Requests Panel',
    'Abrir Panel de Autorizaciones y Solicitudes de Acceso',
  ],
  'Sair / Encerrar sessão': ['Sign out / End session', 'Salir / Cerrar sesión'],
  'Instalar no Smartphone da Oficina (QR Code & Guia)': [
    'Install on the Workshop Smartphone (QR Code & Guide)',
    'Instalar en el Smartphone del Taller (QR y Guía)',
  ],
  'Modo Offline (Dados Locais)': ['Offline Mode (Local Data)', 'Modo Offline (Datos Locales)'],
  'Modo Online (Conectado)': ['Online Mode (Connected)', 'Modo Online (Conectado)'],
  'Online': ['Online', 'Online'],
  'Offline': ['Offline', 'Offline'],
  'Fechar': ['Close', 'Cerrar'],
  'pendente': ['pending', 'pendiente'],
  'pendentes': ['pending', 'pendientes'],

  // Portões de login (diagnóstico e instruções)
  'Recepção, Oficina e Financeiro da sua oficina, cada setor com seu login e seu agente especialista. Entre com o usuário da sua oficina ou cadastre a oficina com o código de convite da HENIZA.': [
    'Reception, Workshop and Finance for your shop, each department with its own login and specialist agent. Sign in with your workshop user or register the workshop with the HENIZA invite code.',
    'Recepción, Taller y Finanzas de su taller, cada sector con su login y su agente especialista. Entre con el usuario de su taller o registre el taller con el código de invitación de HENIZA.',
  ],
  'Entrar na minha oficina': ['Sign in to my workshop', 'Entrar a mi taller'],
  'Cadastrar minha oficina': ['Register my workshop', 'Registrar mi taller'],
  'Acesso Restrito às Instruções': ['Restricted Access to Instructions', 'Acceso Restringido a las Instrucciones'],
  'O manual operacional e as orientações técnicas são exclusivos para operadores e oficinas credenciadas. Faça login para continuar.': [
    'The operating manual and technical guidance are exclusive to credentialed operators and workshops. Sign in to continue.',
    'El manual operativo y las orientaciones técnicas son exclusivos para operadores y talleres acreditados. Inicie sesión para continuar.',
  ],
  'Fazer Login Agora': ['Sign In Now', 'Iniciar Sesión Ahora'],

  // Holding (atual e nova tela inicial)
  'Conectar para': ['Connect to', 'Conectar para'],
  'Transformar': ['Transform', 'Transformar'],
  'Conectar para Transformar': ['Connect to Transform', 'Conectar para Transformar'],
  'Conectar para transformar': ['Connect to transform', 'Conectar para transformar'],
  'A HENIZA Holding é a empresa parceira da tecnologia, da cultura e da arte. Dentro dela vivem as filhas Tech, Cult, Art, SANTÉ e EDUCA — cada uma com a sua porta, o seu logo e a sua cor.': [
    'HENIZA Holding is the partner company for technology, culture and art. Inside it live the daughters Tech, Cult, Art, SANTÉ and EDUCA — each with its own door, logo and color.',
    'HENIZA Holding es la empresa socia de la tecnología, la cultura y el arte. Dentro de ella viven las filiales Tech, Cult, Art, SANTÉ y EDUCA — cada una con su puerta, su logo y su color.',
  ],
  'Portal HENIZA': ['HENIZA Portal', 'Portal HENIZA'],
  'Base operacional • acesso restrito por login • portal.heniza.com': [
    'Operational base • restricted login access • portal.heniza.com',
    'Base operativa • acceso restringido por login • portal.heniza.com',
  ],
  'Empresas': ['Companies', 'Empresas'],
  'Como construímos': ['How we build', 'Cómo construimos'],
  'é uma holding brasileira em estruturação que reúne': [
    'is a Brazilian holding company being structured, bringing together',
    'es un holding brasileño en estructuración que reúne',
  ],
  'tecnologia, cultura, arte, saúde e educação': [
    'technology, culture, art, health and education',
    'tecnología, cultura, arte, salud y educación',
  ],
  'sob uma mesma identidade. Cada empresa do grupo desenvolve soluções próprias, conectadas por conhecimento, método e responsabilidade.': [
    'under a single identity. Each company in the group develops its own solutions, connected by knowledge, method and responsibility.',
    'bajo una misma identidad. Cada empresa del grupo desarrolla soluciones propias, conectadas por conocimiento, método y responsabilidad.',
  ],
  'Estamos construindo esse ecossistema passo a passo: produtos, conteúdos e ferramentas criados dentro de casa, com transparência sobre o que já está no ar e o que ainda está em desenvolvimento.': [
    'We are building this ecosystem step by step: products, content and tools created in-house, with transparency about what is already live and what is still in development.',
    'Estamos construyendo este ecosistema paso a paso: productos, contenidos y herramientas creados en casa, con transparencia sobre lo que ya está en línea y lo que aún está en desarrollo.',
  ],
  'Conhecer as empresas →': ['Meet the companies →', 'Conocer las empresas →'],
  'Uma identidade · cinco frentes conectadas': [
    'One identity · five connected fronts',
    'Una identidad · cinco frentes conectados',
  ],
  'Uma identidade · cinco frentes conectadas — toque num sinal para entrar': [
    'One identity · five connected fronts — tap a sign to enter',
    'Una identidad · cinco frentes conectados — toca una señal para entrar',
  ],
  'Estrutura do grupo': ['Group structure', 'Estructura del grupo'],
  'Uma holding,': ['One holding,', 'Un holding,'],
  'cinco frentes.': ['five fronts.', 'cinco frentes.'],
  'Cada empresa tem identidade, endereço e responsabilidade próprios. A Holding conecta as frentes, preserva o padrão HENIZA e faz o conhecimento circular entre elas.': [
    'Each company has its own identity, address and responsibility. The Holding connects the fronts, preserves the HENIZA standard and makes knowledge circulate among them.',
    'Cada empresa tiene identidad, dirección y responsabilidad propias. El Holding conecta los frentes, preserva el estándar HENIZA y hace circular el conocimiento entre ellos.',
  ],
  'No ar': ['Live', 'En línea'],
  'no ar': ['live', 'en línea'],
  'Em desenvolvimento': ['In development', 'En desarrollo'],
  'em breve': ['coming soon', 'pronto'],
  'Tecnologia aplicada à operação': ['Technology applied to operations', 'Tecnología aplicada a la operación'],
  'Plataforma de ferramentas próprias, com o ecossistema TrindIA e a OficIA para diagnóstico, orçamento e gestão da oficina.': [
    'Platform of proprietary tools, with the TrindIA ecosystem and OficIA for workshop diagnosis, estimates and management.',
    'Plataforma de herramientas propias, con el ecosistema TrindIA y OficIA para diagnóstico, presupuesto y gestión del taller.',
  ],
  'Música, livros e Sonora': ['Music, books and Sonora', 'Música, libros y Sonora'],
  'Frente cultural da HENIZA: obras de Tael Strong e o Sonora, estúdio próprio de criação musical assistida por tecnologia.': [
    'HENIZA’s cultural front: works by Tael Strong and Sonora, our own studio for technology-assisted music creation.',
    'Frente cultural de HENIZA: obras de Tael Strong y Sonora, estudio propio de creación musical asistida por tecnología.',
  ],
  'Expressão que transforma': ['Expression that transforms', 'Expresión que transforma'],
  'Artesanato e trabalhos autorais em estruturação, com técnica, presença e identidade própria. Catálogo ainda não lançado.': [
    'Handcrafts and authorial work being structured, with technique, presence and its own identity. Catalog not launched yet.',
    'Artesanía y trabajos autorales en estructuración, con técnica, presencia e identidad propia. Catálogo aún no lanzado.',
  ],
  'Tecnologia em prol da saúde': ['Technology for health', 'Tecnología en pro de la salud'],
  'Frente em estruturação para organizar informação, rastreabilidade e apoio à decisão, sem promessas antes da entrega.': [
    'Front being structured to organize information, traceability and decision support, with no promises before delivery.',
    'Frente en estructuración para organizar información, trazabilidad y apoyo a la decisión, sin promesas antes de la entrega.',
  ],
  'Formação no padrão HENIZA': ['Training in the HENIZA standard', 'Formación en el estándar HENIZA'],
  'Cursos livres, trilhas práticas, peças vivas e certificado próprio para formar pessoas dentro e fora do grupo.': [
    'Open courses, practical tracks, living parts and our own certificate to train people inside and outside the group.',
    'Cursos libres, rutas prácticas, piezas vivas y certificado propio para formar personas dentro y fuera del grupo.',
  ],
  'Contato': ['Contact', 'Contacto'],
  'Falar com a HENIZA Holding': ['Talk to HENIZA Holding', 'Hablar con HENIZA Holding'],
  'Para entrar numa frente, toque num sinal no topo. Para falar com a Holding, escreva para:': [
    'To enter a front, tap a sign at the top. To talk to the Holding, write to:',
    'Para entrar en un frente, toca una señal arriba. Para hablar con el Holding, escribe a:',
  ],
  'Método HENIZA': ['HENIZA Method', 'Método HENIZA'],
  'Construir com': ['Build with', 'Construir con'],
  'responsabilidade.': ['responsibility.', 'responsabilidad.'],
  'Sem pressa e sem fachada: cada frente nasce de uma necessidade real, ganha ferramenta própria e só é apresentada como pronta quando pode ser conferida.': [
    'No hurry and no facade: each front is born from a real need, gains its own tool and is only presented as ready when it can be checked.',
    'Sin prisa y sin fachada: cada frente nace de una necesidad real, gana su propia herramienta y solo se presenta como listo cuando puede comprobarse.',
  ],
  'Ferramentas próprias': ['Proprietary tools', 'Herramientas propias'],
  'Desenvolvemos nossos sistemas e conteúdos para depender menos de terceiros e manter o controle sobre qualidade, dados e evolução.': [
    'We develop our own systems and content to depend less on third parties and keep control over quality, data and evolution.',
    'Desarrollamos nuestros sistemas y contenidos para depender menos de terceros y mantener el control sobre calidad, datos y evolución.',
  ],
  'Conhecimento conectado': ['Connected knowledge', 'Conocimiento conectado'],
  'O que uma frente aprende fortalece as outras: a tecnologia alimenta a formação, e a prática devolve conhecimento para o produto.': [
    'What one front learns strengthens the others: technology feeds training, and practice returns knowledge to the product.',
    'Lo que un frente aprende fortalece a los demás: la tecnología alimenta la formación, y la práctica devuelve conocimiento al producto.',
  ],
  'Transparência de estágio': ['Stage transparency', 'Transparencia de etapa'],
  'Dizemos o que está no ar, o que está em desenvolvimento e quais são os limites de cada entrega. Confiança também é infraestrutura.': [
    'We say what is live, what is in development and what the limits of each delivery are. Trust is infrastructure too.',
    'Decimos lo que está en línea, lo que está en desarrollo y cuáles son los límites de cada entrega. La confianza también es infraestructura.',
  ],

  // Filhas (cartões da Holding)
  'Soluções que funcionam': ['Solutions that work', 'Soluciones que funcionan'],
  'OficIA e tecnologia aplicada à manutenção: diagnóstico, prova da peça e operação da oficina.': [
    'OficIA and technology applied to maintenance: diagnosis, part proof and workshop operations.',
    'OficIA y tecnología aplicada al mantenimiento: diagnóstico, prueba de la pieza y operación del taller.',
  ],
  'Conteúdo que conecta': ['Content that connects', 'Contenido que conecta'],
  'Produtora e gravadora. Música e livros que ficam.': [
    'Production company and record label. Music and books that stay.',
    'Productora y discográfica. Música y libros que quedan.',
  ],
  'Em desenvolvimento. Artesanatos e correlatos, peças com história, técnica e presença.': [
    'In development. Handcrafts and related work, pieces with history, technique and presence.',
    'En desarrollo. Artesanías y afines, piezas con historia, técnica y presencia.',
  ],
  'À venda: ficha por profissão, agenda, contrato, página própria e catálogo. R$ 49/mês nos 3 primeiros meses, depois R$ 99/mês.': [
    'For sale: form by profession, scheduling, contract, your own page and catalog. R$ 49/month for the first 3 months, then R$ 99/month.',
    'A la venta: ficha por profesión, agenda, contrato, página propia y catálogo. R$ 49/mes los 3 primeros meses, luego R$ 99/mes.',
  ],
  'Sistema para clínicas e consultórios': ['System for clinics and practices', 'Sistema para clínicas y consultorios'],
  'À venda': ['For sale', 'A la venta'],
  'Ficha por profissão, agenda, contrato e página própria com catálogo. R$ 49/mês nos 3 primeiros meses, depois R$ 99/mês.': [
    'Form by profession, scheduling, contract and your own page with catalog. R$ 49/month for the first 3 months, then R$ 99/month.',
    'Ficha por profesión, agenda, contrato y página propia con catálogo. R$ 49/mes los 3 primeros meses, luego R$ 99/mes.',
  ],
  'Ficha por profissão, agenda, contrato e página própria com catálogo para clínicas e consultórios.': [
    'Form by profession, scheduling, contract and your own page with catalog for clinics and practices.',
    'Ficha por profesión, agenda, contrato y página propia con catálogo para clínicas y consultorios.',
  ],
  'Formar gente é o negócio': ['Training people is the business', 'Formar gente es el negocio'],
  'Forma, treina e certifica no padrão HENIZA — para todas as portas e para quem vem de fora.': [
    'Trains and certifies in the HENIZA standard — for every door and for those who come from outside.',
    'Forma, entrena y certifica en el estándar HENIZA — para todas las puertas y para quien viene de fuera.',
  ],
};

const DICT2: Record<string, [string, string]> = {
  // Páginas das filhas (Cult, Art, SANTÉ)
  'Produtora · Gravadora. Música e livros que ficam.': [
    'Production company · Record label. Music and books that stay.',
    'Productora · Discográfica. Música y libros que quedan.',
  ],
  'O que fazemos': ['What we do', 'Qué hacemos'],
  'Criamos e registramos arte sonora e literária: álbuns publicados no Spotify e livros na Amazon. O Sonora, nosso estúdio de música com IA, está em desenvolvimento e ainda não publica nas plataformas. Do estúdio ao ouvinte. Da página ao leitor.': [
    'We create and register sound and literary art: albums published on Spotify and books on Amazon. Sonora, our AI music studio, is in development and does not publish to platforms yet. From the studio to the listener. From the page to the reader.',
    'Creamos y registramos arte sonoro y literario: álbumes publicados en Spotify y libros en Amazon. Sonora, nuestro estudio de música con IA, está en desarrollo y aún no publica en las plataformas. Del estudio al oyente. De la página al lector.',
  ],
  'Falar com a Cult': ['Talk to Cult', 'Hablar con Cult'],
  'Em desenvolvimento. Artesanatos e correlatos. Peças com história, técnica e presença.': [
    'In development. Handcrafts and related work. Pieces with history, technique and presence.',
    'En desarrollo. Artesanías y afines. Piezas con historia, técnica y presencia.',
  ],
  'O que oferecemos': ['What we offer', 'Qué ofrecemos'],
  'Selecionamos e desenvolvemos objetos artesanais e correlatos com rigor de qualidade. Cada peça carrega intenção, matéria e tempo.': [
    'We select and develop handcrafted and related objects with quality rigor. Each piece carries intention, material and time.',
    'Seleccionamos y desarrollamos objetos artesanales y afines con rigor de calidad. Cada pieza lleva intención, materia y tiempo.',
  ],
  'A HENIZA Art está em desenvolvimento. Catálogo e coleções serão anunciados quando estiverem prontos.': [
    'HENIZA Art is in development. Catalog and collections will be announced when they are ready.',
    'HENIZA Art está en desarrollo. El catálogo y las colecciones se anunciarán cuando estén listos.',
  ],
  'Falar com a Art': ['Talk to Art', 'Hablar con Art'],
  'Tecnologia em prol da saúde. Precisão, rastreabilidade e decisão baseada em dados.': [
    'Technology for health. Precision, traceability and data-based decisions.',
    'Tecnología en pro de la salud. Precisión, trazabilidad y decisión basada en datos.',
  ],
  'A SANTÉ nasce para colocar tecnologia a favor de quem cuida e de quem é cuidado: clareza de informação, rastreabilidade e suporte à decisão, sem prometer o que ainda não foi entregue.': [
    'SANTÉ was born to put technology in favor of those who care and those who are cared for: clear information, traceability and decision support, without promising what has not yet been delivered.',
    'SANTÉ nace para poner la tecnología a favor de quien cuida y de quien es cuidado: claridad de información, trazabilidad y apoyo a la decisión, sin prometer lo que aún no se ha entregado.',
  ],
  'A HENIZA SANTÉ está em desenvolvimento. Produtos e pilotos serão anunciados quando estiverem prontos para uso real.': [
    'HENIZA SANTÉ is in development. Products and pilots will be announced when they are ready for real use.',
    'HENIZA SANTÉ está en desarrollo. Los productos y pilotos se anunciarán cuando estén listos para uso real.',
  ],
  'Falar com a HENIZA Santé': ['Talk to HENIZA Santé', 'Hablar con HENIZA Santé'],
  'Ficha, agenda, contrato e página própria para a sua clínica ou consultório — num sistema só.': [
    'Form, scheduling, contract and your own page for your clinic or practice — in a single system.',
    'Ficha, agenda, contrato y página propia para tu clínica o consultorio — en un solo sistema.',
  ],
  'Quero entrar / cadastrar minha clínica': ['I want in / register my clinic', 'Quiero entrar / registrar mi clínica'],
  'Ver catálogo': ['See catalog', 'Ver catálogo'],
  'Preço — sem taxa de instalação': ['Price — no setup fee', 'Precio — sin tasa de instalación'],
  'nos 3 primeiros meses, depois R$ 99/mês': ['for the first 3 months, then R$ 99/month', 'los 3 primeros meses, luego R$ 99/mes'],
  'À venda • R$ 49/mês nos 3 primeiros meses, depois R$ 99/mês': [
    'For sale • R$ 49/month for the first 3 months, then R$ 99/month',
    'A la venta • R$ 49/mes los 3 primeros meses, luego R$ 99/mes',
  ],
  'Ver a ficha de exemplo': ['See the sample form', 'Ver la ficha de ejemplo'],
  'Ver a agenda de exemplo': ['See the sample schedule', 'Ver la agenda de ejemplo'],
  'Ver uma página de cliente: Estética Renata Frenhan': ['See a client page: Estética Renata Frenhan', 'Ver una página de cliente: Estética Renata Frenhan'],
  'Para clínicas e consultórios: ficha, agenda e página própria': ['For clinics and practices: form, scheduling and your own page', 'Para clínicas y consultorios: ficha, agenda y página propia'],
  'Base + trilhas por profissão, na HENIZA EDUCA': ['Base + tracks by profession, at HENIZA EDUCA', 'Base + rutas por profesión, en HENIZA EDUCA'],
  'Voltar para a entrada da Santé': ['Back to the Santé entrance', 'Volver a la entrada de Santé'],
  'Cursos da Santé': ['Santé courses', 'Cursos de Santé'],
  '← Voltar para a HENIZA Holding': ['← Back to HENIZA Holding', '← Volver a HENIZA Holding'],
  'filha da HENIZA Holding': ['a HENIZA Holding daughter', 'filial de HENIZA Holding'],
  '• filha da HENIZA Holding •': ['• a HENIZA Holding daughter •', '• filial de HENIZA Holding •'],
  'Cursos da Art na EDUCA': ['Art courses at EDUCA', 'Cursos de Art en EDUCA'],
  'Curso de pintura': ['Painting course', 'Curso de pintura'],
  'Pintura Art — do olhar à obra': ['Art Painting — from looking to the work', 'Pintura Art — de la mirada a la obra'],
  'Curso livre completo na HENIZA EDUCA: olhar e desenho, materiais baratos e segurança, cor, luz e valor, composição, pincelada, aquarela, acrílica, óleo, paisagem, natureza-morta, retrato, fotografia da obra, precificação, venda, exposição e direitos.': [
    'Complete open course at HENIZA EDUCA: looking and drawing, inexpensive materials and safety, color, light and value, composition, brushwork, watercolor, acrylic, oil, landscape, still life, portrait, photographing the work, pricing, selling, exhibiting and rights.',
    'Curso libre completo en HENIZA EDUCA: mirada y dibujo, materiales económicos y seguridad, color, luz y valor, composición, pincelada, acuarela, acrílica, óleo, paisaje, naturaleza muerta, retrato, fotografía de la obra, precios, venta, exposición y derechos.',
  ],
  'Curso de fotografia': ['Photography course', 'Curso de fotografía'],
  'Fotografia Art — do olhar ao portfólio': ['Art Photography — from looking to the portfolio', 'Fotografía Art — de la mirada al portafolio'],
  'Curso livre completo na HENIZA EDUCA: olhar e composição, luz, celular e câmera, exposição e foco, retrato, rua e documental, foto de produto para oficina e artesanato, edição honesta, cor, narrativa, portfólio, direitos de imagem, precificação e venda.': [
    'Complete open course at HENIZA EDUCA: looking and composition, light, phone and camera, exposure and focus, portrait, street and documentary, product photography for workshops and handcrafts, honest editing, color, narrative, portfolio, image rights, pricing and selling.',
    'Curso libre completo en HENIZA EDUCA: mirada y composición, luz, celular y cámara, exposición y enfoque, retrato, calle y documental, foto de producto para taller y artesanía, edición honesta, color, narrativa, portafolio, derechos de imagen, precios y venta.',
  ],
  'Curso de bordado': ['Embroidery course', 'Curso de bordado'],
  'Bordado Art — do risco à peça': ['Art Embroidery — from sketch to piece', 'Bordado Art — del boceto a la pieza'],
  'Curso livre completo na HENIZA EDUCA: materiais, risco e desenho, pontos essenciais, bordado livre, ponto cruz, cor e linha, acabamento, peças vendáveis, fotografia da peça, precificação, encomenda e direitos.': [
    'Complete open course at HENIZA EDUCA: materials, sketching and drawing, essential stitches, free embroidery, cross-stitch, color and thread, finishing, sellable pieces, photographing the piece, pricing, commissions and rights.',
    'Curso libre completo en HENIZA EDUCA: materiales, boceto y dibujo, puntos esenciales, bordado libre, punto cruz, color e hilo, acabado, piezas vendibles, fotografía de la pieza, precios, encargos y derechos.',
  ],
  'Curso de crochê': ['Crochet course', 'Curso de crochet'],
  'Crochê Art — do fio à peça': ['Art Crochet — from yarn to piece', 'Crochet Art — del hilo a la pieza'],
  'Curso livre completo na HENIZA EDUCA: materiais, fios e agulhas, correntinha e pontos base, leitura de receita e gráfico, aumentos e diminuições, peças planas e circulares, amigurumi, acabamento, precificação, encomenda e fotografia da peça.': [
    'Complete open course at HENIZA EDUCA: materials, yarns and hooks, chain stitch and base stitches, reading patterns and charts, increases and decreases, flat and circular pieces, amigurumi, finishing, pricing, commissions and photographing the piece.',
    'Curso libre completo en HENIZA EDUCA: materiales, hilos y agujas, cadeneta y puntos base, lectura de patrón y gráfico, aumentos y disminuciones, piezas planas y circulares, amigurumi, acabado, precios, encargos y fotografía de la pieza.',
  ],
  'Prova final e certificado de conclusão — curso livre, sem diploma.': [
    'Final exam and completion certificate — open course, no diploma.',
    'Examen final y certificado de finalización — curso libre, sin diploma.',
  ],
  'HENIZA EDUCA • trilha Art • no ar': ['HENIZA EDUCA • Art track • live', 'HENIZA EDUCA • ruta Art • en línea'],
  'HENIZA EDUCA • trilha SANTÉ • no ar': ['HENIZA EDUCA • SANTÉ track • live', 'HENIZA EDUCA • ruta SANTÉ • en línea'],
  'HENIZA EDUCA • trilha Cult • no ar': ['HENIZA EDUCA • Cult track • live', 'HENIZA EDUCA • ruta Cult • en línea'],
  'Começar o curso — educa.heniza.com': ['Start the course — educa.heniza.com', 'Comenzar el curso — educa.heniza.com'],
  'Curso da SANTÉ na EDUCA': ['SANTÉ course at EDUCA', 'Curso de SANTÉ en EDUCA'],
  'A HENIZA SANTÉ está em desenvolvimento. A Santé Clínica, abaixo, é o produto em construção; ainda não está à venda.': [
    'HENIZA SANTÉ is in development. Santé Clínica, below, is the product under construction; it is not for sale yet.',
    'HENIZA SANTÉ está en desarrollo. Santé Clínica, abajo, es el producto en construcción; aún no está a la venta.',
  ],
  'Integração de documentos e agenda para clínicas e estéticas.': [
    'Document and scheduling integration for clinics and aesthetic practices.',
    'Integración de documentos y agenda para clínicas y estéticas.',
  ],
  'Tudo é um só: anamnese e documentos, agenda, boneco 3D e agente de estética na mesma plataforma.': [
    'It is all one: anamnesis and documents, scheduling, the 3D figure and the aesthetics agent on the same platform.',
    'Todo es uno solo: anamnesis y documentos, agenda, muñeco 3D y agente de estética en la misma plataforma.',
  ],
  'Anamnese e documentos': ['Anamnesis and documents', 'Anamnesis y documentos'],
  'Sua página, sua logomarca': ['Your page, your logo', 'Tu página, tu logotipo'],
  'Quem entra sobe a própria logomarca e os próprios dados e ganha o endereço sante.heniza.com/seu-nome, com agenda e fichas só suas.': [
    'Whoever joins uploads their own logo and their own details and gets the address sante.heniza.com/your-name, with scheduling and forms that are theirs alone.',
    'Quien entra sube su propio logotipo y sus propios datos y obtiene la dirección sante.heniza.com/tu-nombre, con agenda y fichas solo suyas.',
  ],
  Agenda: ['Scheduling', 'Agenda'],
  'Fichas facial, corporal, pós-operatório e criolipólise, contrato, consentimento e histórico de atendimento da cliente.': [
    'Facial, body, post-operative and cryolipolysis forms, contract, consent and the client’s care history.',
    'Fichas facial, corporal, postoperatorio y criolipólisis, contrato, consentimiento e historial de atención de la clienta.',
  ],
  'Cliente agenda pelo link e o horário livre já entra confirmado, com confirmação e lembrete automáticos.': [
    'The client books through the link and a free slot is confirmed right away, with automatic confirmation and reminder.',
    'La clienta agenda por el enlace y el horario libre ya entra confirmado, con confirmación y recordatorio automáticos.',
  ],
  'Agenda Beleza': ['Beauty Scheduling', 'Agenda Belleza'],
  'Somente agenda para cabeleireiros, manicures, barbearias e afins — separada da Santé Clínica completa, sem anamnese.': [
    'Scheduling only, for hairdressers, manicurists, barbershops and the like — separate from the full Santé Clínica, with no anamnesis.',
    'Solo agenda para peluqueros, manicuristas, barberías y afines — separada de la Santé Clínica completa, sin anamnesis.',
  ],
  'A cliente agenda pelo link, o horário livre já entra confirmado e a confirmação e o lembrete vão automáticos.': [
    'The client books through the link, a free slot is confirmed right away, and confirmation and reminder go out automatically.',
    'La clienta agenda por el enlace, el horario libre ya entra confirmado y la confirmación y el recordatorio van automáticos.',
  ],
  'Ver a Agenda Beleza': ['See Beauty Scheduling', 'Ver la Agenda Belleza'],
  "Curso da SANTÉ na EDUCA: base + trilhas por profissão": ["The SANTÉ course at EDUCA: base + tracks by profession", "Curso de la SANTÉ en la EDUCA: base + rutas por profesión"],
  "Um curso só, em duas partes: a base comum que serve para todas as profissões e a trilha da sua profissão por cima. Não é um curso diferente para cada frente nem um curso genérico que não serve para ninguém.": ["One course only, in two parts: the common base that serves every profession and your profession's track on top. Not a different course for each front, nor a generic course that serves no one.", "Un solo curso, en dos partes: la base común que sirve para todas las profesiones y la ruta de tu profesión encima. No es un curso diferente para cada frente ni un curso genérico que no sirve para nadie."],
  "Base comum": ["Common base", "Base común"],
  "Agenda: horário livre já confirmado, confirmação e lembrete automáticos": ["Scheduling: free slot already confirmed, automatic confirmation and reminder", "Agenda: horario libre ya confirmado, confirmación y recordatorio automáticos"],
  "Ficha e anamnese antes: a pessoa preenche em casa e chega só para atender": ["Form and anamnesis beforehand: the person fills it in at home and arrives just to be seen", "Ficha y anamnesis antes: la persona la completa en casa y llega solo para ser atendida"],
  "Documentos: contrato, consentimento, prontuário e LGPD": ["Documents: contract, consent, records and data protection (LGPD)", "Documentos: contrato, consentimiento, historia clínica y protección de datos (LGPD)"],
  "Histórico de atendimento por cliente, com busca por nome e CPF": ["Care history per client, searchable by name and CPF", "Historial de atención por cliente, con búsqueda por nombre y CPF"],
  "Agente de dúvidas: rascunho para aprovar, sem diagnosticar nem prometer resultado": ["Questions agent: a draft for you to approve, with no diagnosis and no promised result", "Agente de dudas: borrador para aprobar, sin diagnosticar ni prometer resultado"],
  "Gestão: equipe e escopos, precificação, marketing ético, licenças e indicadores": ["Management: team and scopes, pricing, ethical marketing, licenses and indicators", "Gestión: equipo y alcances, precios, marketing ético, licencias e indicadores"],
  "Trilhas por profissão": ["Tracks by profession", "Rutas por profesión"],
  "Estética — a trilha que já roda no AVA: Gestão para Clínicas de Estética SANTÉ, do portão ao lixo": ["Aesthetics — the track already running in the learning environment: SANTÉ Management for Aesthetic Clinics, from the gate to the waste", "Estética — la ruta que ya funciona en el aula virtual: Gestión para Clínicas de Estética SANTÉ, de la puerta a los residuos"],
  "Beleza — cabeleireiros, manicures e barbearias: agenda, falta e remarcação sem virar secretária do WhatsApp": ["Beauty — hairdressers, manicurists and barbershops: scheduling, no-shows and rescheduling without becoming a WhatsApp secretary", "Belleza — peluqueros, manicuristas y barberías: agenda, faltas y reprogramación sin convertirse en secretaria de WhatsApp"],
  "Médicos — anamnese pré-consulta, medicamentos, alergias e foto de exames": ["Doctors — pre-consultation anamnesis, medication, allergies and exam photos", "Médicos — anamnesis previa a la consulta, medicamentos, alergias y foto de exámenes"],
  "Odonto — dor, anticoagulante, alergia a anestésico e gestação antes da cadeira": ["Dentistry — pain, anticoagulant, anesthetic allergy and pregnancy before the chair", "Odontología — dolor, anticoagulante, alergia a anestésico y embarazo antes del sillón"],
  "Psicologia — acolhimento, contrato terapêutico e sigilo; agente só administrativo": ["Psychology — intake, therapeutic contract and confidentiality; agent for admin only", "Psicología — acogida, contrato terapéutico y sigilo; agente solo administrativo"],
  "Fisioterapia — dor, lesão, cirurgia e medicamentos, com histórico de evolução": ["Physiotherapy — pain, injury, surgery and medication, with progress history", "Fisioterapia — dolor, lesión, cirugía y medicamentos, con historial de evolución"],
  "Fonoaudiologia — voz, fala, audição e deglutição, com responsável quando é menor": ["Speech therapy — voice, speech, hearing and swallowing, with a guardian when a minor", "Fonoaudiología — voz, habla, audición y deglución, con responsable cuando es menor"],
  "Terapia ocupacional — rotina, autonomia e metas de cada atendimento": ["Occupational therapy — routine, autonomy and goals for each session", "Terapia ocupacional — rutina, autonomía y metas de cada atención"],
  "Nutrição — hábitos, restrições, exames e histórico, sem promessa de resultado": ["Nutrition — habits, restrictions, exams and history, with no promised result", "Nutrición — hábitos, restricciones, exámenes e historial, sin promesa de resultado"],
  "Terapias — massoterapia, acupuntura e quiropraxia: contraindicações antes da sessão": ["Therapies — massage therapy, acupuncture and chiropractic: contraindications before the session", "Terapias — masoterapia, acupuntura y quiropraxia: contraindicaciones antes de la sesión"],
  "Podologia — diabetes, circulação, anticoagulante e alergias antes do atendimento": ["Podiatry — diabetes, circulation, anticoagulant and allergies before care", "Podología — diabetes, circulación, anticoagulante y alergias antes de la atención"],
  "Personal — prontidão para o exercício, lesões e histórico de evolução": ["Personal training — exercise readiness, injuries and progress history", "Entrenador personal — aptitud para el ejercicio, lesiones e historial de evolución"],
  "Cada trilha só entra à venda depois da revisão de um profissional real e nomeado daquela área — avaliação simulada não assina revisão. Curso livre, sem diploma, sem habilitar procedimento e sem substituir responsável técnico, conselho profissional ou licença. Por enquanto, introdução gratuita e lista de espera.": ["Each track only goes on sale after review by a real, named professional from that field — a simulated review does not sign off. A free course, with no diploma, no procedure qualification and no substitute for a technical lead, professional council or license. For now, a free introduction and a waitlist.", "Cada ruta solo sale a la venta después de la revisión de un profesional real y nombrado de esa área — una evaluación simulada no firma la revisión. Curso libre, sin diploma, sin habilitar procedimientos y sin sustituir al responsable técnico, consejo profesional o licencia. Por ahora, introducción gratuita y lista de espera."],
  "HENIZA EDUCA • curso base + trilhas • em desenvolvimento • ainda não está à venda": ["HENIZA EDUCA • base course + tracks • in development • not on sale yet", "HENIZA EDUCA • curso base + rutas • en desarrollo • aún no está a la venta"],
  "SANTÉ · Curso base + trilhas por profissão": ["SANTÉ · Base course + tracks by profession", "SANTÉ · Curso base + rutas por profesión"],
  "SANTÉ — curso base + trilhas por profissão": ["SANTÉ — base course + tracks by profession", "SANTÉ — curso base + rutas por profesión"],
  "Este catálogo é da HENIZA Santé e reúne os profissionais e clínicas clientes que forem entrando — médicos, dentistas, terapeutas, estética, beleza e mais. Cada clínica é uma cliente da plataforma, com logomarca, dados, endereço e agenda próprios; nenhuma clínica é dona do catálogo.": ["This catalog belongs to HENIZA Santé and brings together the professionals and clinics that join as clients — doctors, dentists, therapists, aesthetics, beauty and more. Each clinic is a platform client with its own logo, details, address and schedule; no clinic owns the catalog.", "Este catálogo es de HENIZA Santé y reúne a los profesionales y clínicas clientes que se vayan sumando — médicos, dentistas, terapeutas, estética, belleza y más. Cada clínica es una cliente de la plataforma, con logotipo, datos, dirección y agenda propios; ninguna clínica es dueña del catálogo."],
  "🔎 Catálogo HENIZA Santé": ["🔎 HENIZA Santé Catalog", "🔎 Catálogo HENIZA Santé"],
  "📇 Sou profissional, quero entrar": ["📇 I am a professional, I want to join", "📇 Soy profesional, quiero entrar"],
  "Catálogo de profissionais por especialidade": ["Catalog of professionals by specialty", "Catálogo de profesionales por especialidad"],
  "Sistemas": ["Systems", "Sistemas"],
  "Cursos": ["Courses", "Cursos"],
  "Sistemas por categoria": ["Systems by category", "Sistemas por categoría"],
  "Toque numa categoria — dentistas, médicos, estéticas e as demais — e dentro dela escolha a especialidade.": ["Tap a category — dentists, doctors, aesthetics and the rest — and inside it choose the specialty.", "Toca una categoría — dentistas, médicos, estéticas y las demás — y dentro de ella elige la especialidad."],
  "Especialidades": ["Specialties", "Especialidades"],
  "Por enquanto a ficha e a agenda são as da categoria; a ficha própria de cada especialidade entra depois da revisão de um profissional real da área.": ["For now the form and scheduling are the category ones; each specialty’s own form comes after review by a real professional in the field.", "Por ahora la ficha y la agenda son las de la categoría; la ficha propia de cada especialidad entra después de la revisión de un profesional real del área."],
  "Estéticas": ["Aesthetics", "Estéticas"],
  "Beleza": ["Beauty", "Belleza"],
  "Médicos": ["Doctors", "Médicos"],
  "Dentistas": ["Dentists", "Dentistas"],
  "Psicologia": ["Psychology", "Psicología"],
  "Fisioterapia": ["Physiotherapy", "Fisioterapia"],
  "Nutrição": ["Nutrition", "Nutrición"],
  "Terapias": ["Therapies", "Terapias"],
  "Fonoaudiologia": ["Speech therapy", "Fonoaudiología"],
  "Terapia ocupacional": ["Occupational therapy", "Terapia ocupacional"],
  "Podologia": ["Podiatry", "Podología"],
  "Personal": ["Personal training", "Entrenador personal"],
  "Facial": ["Facial", "Facial"],
  "Corporal": ["Body", "Corporal"],
  "Pós-operatório": ["Post-operative", "Postoperatorio"],
  "Criolipólise": ["Cryolipolysis", "Criolipólisis"],
  "Cabeleireiros": ["Hairdressers", "Peluqueros"],
  "Manicures": ["Manicurists", "Manicuristas"],
  "Pedicures": ["Pedicurists", "Pedicuristas"],
  "Barbearias": ["Barbershops", "Barberías"],
  "Sobrancelha e maquiagem": ["Brows and makeup", "Cejas y maquillaje"],
  "Clínica geral": ["General practice", "Clínica general"],
  "Pediatria": ["Pediatrics", "Pediatría"],
  "Ginecologia": ["Gynecology", "Ginecología"],
  "Cardiologia": ["Cardiology", "Cardiología"],
  "Dermatologia": ["Dermatology", "Dermatología"],
  "Ortopedia": ["Orthopedics", "Ortopedia"],
  "Clínica geral odontológica": ["General dentistry", "Clínica general odontológica"],
  "Ortodontia": ["Orthodontics", "Ortodoncia"],
  "Implantes": ["Implants", "Implantes"],
  "Endodontia": ["Endodontics", "Endodoncia"],
  "Odontopediatria": ["Pediatric dentistry", "Odontopediatría"],
  "Prótese": ["Prosthetics", "Prótesis"],
  "Adultos": ["Adults", "Adultos"],
  "Crianças e adolescentes": ["Children and adolescents", "Niños y adolescentes"],
  "Casais e família": ["Couples and family", "Parejas y familia"],
  "Avaliação psicológica": ["Psychological assessment", "Evaluación psicológica"],
  "Ortopédica": ["Orthopedic", "Ortopédica"],
  "Neurológica": ["Neurological", "Neurológica"],
  "Respiratória": ["Respiratory", "Respiratoria"],
  "Pélvica": ["Pelvic", "Pélvica"],
  "Esportiva": ["Sports", "Deportiva"],
  "Nutrição clínica": ["Clinical nutrition", "Nutrición clínica"],
  "Nutrição esportiva": ["Sports nutrition", "Nutrición deportiva"],
  "Materno-infantil": ["Maternal and child", "Materno-infantil"],
  "Restrições alimentares": ["Dietary restrictions", "Restricciones alimentarias"],
  "Massoterapia": ["Massage therapy", "Masoterapia"],
  "Acupuntura": ["Acupuncture", "Acupuntura"],
  "Quiropraxia": ["Chiropractic", "Quiropraxia"],
  "Drenagem": ["Drainage", "Drenaje"],
  "Reflexologia": ["Reflexology", "Reflexología"],
  "Voz": ["Voice", "Voz"],
  "Fala e linguagem": ["Speech and language", "Habla y lenguaje"],
  "Audição": ["Hearing", "Audición"],
  "Deglutição": ["Swallowing", "Deglución"],
  "Motricidade orofacial": ["Orofacial motor skills", "Motricidad orofacial"],
  "Infantil": ["Children", "Infantil"],
  "Adulto": ["Adult", "Adulto"],
  "Idoso": ["Older adults", "Adulto mayor"],
  "Reabilitação física": ["Physical rehabilitation", "Rehabilitación física"],
  "Saúde mental": ["Mental health", "Salud mental"],
  "Unhas": ["Nails", "Uñas"],
  "Calosidades": ["Calluses", "Callosidades"],
  "Pé diabético": ["Diabetic foot", "Pie diabético"],
  "Podologia preventiva": ["Preventive podiatry", "Podología preventiva"],
  "Musculação": ["Strength training", "Musculación"],
  "Pilates": ["Pilates", "Pilates"],
  "Treino funcional": ["Functional training", "Entrenamiento funcional"],
  "Corrida": ["Running", "Carrera"],
  "Treino para idosos": ["Training for older adults", "Entrenamiento para adultos mayores"],
  "Estética e beleza": ["Aesthetics and beauty", "Estética y belleza"],
  "Consultório e clínica": ["Office and clinic", "Consultorio y clínica"],
  "Saúde mental e reabilitação": ["Mental health and rehabilitation", "Salud mental y rehabilitación"],
  "Corpo e bem-estar": ["Body and well-being", "Cuerpo y bienestar"],
  "Para clínicas e estéticas.": ["For clinics and aesthetic practices.", "Para clínicas y estéticas."],
  "Anamnese e documentos, agenda, boneco 3D e agente de estética, tudo um só. Detalhe na seção Santé Clínica, abaixo.": ["Anamnesis and documents, scheduling, the 3D figure and the aesthetics agent, all in one. Details in the Santé Clínica section below.", "Anamnesis y documentos, agenda, muñeco 3D y agente de estética, todo en uno. Detalle en la sección Santé Clínica, abajo."],
  "Para cabeleireiros, manicures, barbearias e afins.": ["For hairdressers, manicurists, barbershops and the like.", "Para peluqueros, manicuristas, barberías y afines."],
  "Somente agenda, sem anamnese: cliente agenda pelo link e o horário livre já entra confirmado. Detalhe na seção Agenda Beleza, abaixo.": ["Scheduling only, with no anamnesis: the client books through the link and a free slot is confirmed right away. Details in the Agenda Beleza section below.", "Solo agenda, sin anamnesis: la clienta agenda por el enlace y el horario libre ya entra confirmado. Detalle en la sección Agenda Beleza, abajo."],
  "Cada clínica ou profissional com login e link próprios, sem misturar dados.": ["Each clinic or professional with their own login and link, without mixing data.", "Cada clínica o profesional con login y enlace propios, sin mezclar datos."],
  "Quem se cadastra sobe a própria logomarca e os próprios dados e ganha o endereço sante.heniza.com/seu-nome: a página é dela, e a agenda e as fichas ficam só na área dela, com a senha dela. Conforme os profissionais forem entrando, o cliente procura o seu na lista por nome, especialidade ou cidade e agenda direto na página dele.": ["Whoever signs up uploads their own logo and their own details and gets the address sante.heniza.com/your-name: the page is theirs, and scheduling and forms stay only in their area, with their password. As professionals join, clients find theirs in the list by name, specialty or city and book right on their page.", "Quien se registra sube su propio logotipo y sus propios datos y obtiene la dirección sante.heniza.com/tu-nombre: la página es suya, y la agenda y las fichas quedan solo en su área, con su contraseña. Conforme los profesionales se vayan sumando, el cliente busca el suyo en la lista por nombre, especialidad o ciudad y agenda directo en su página."],
  "Sistema para clínicas e consultórios, com ficha e agenda por profissão: a pessoa preenche a ficha antes, agenda o horário livre já confirmado e o profissional só atende.": ["System for clinics and practices, with form and scheduling by profession: the person fills in the form beforehand, books a free slot already confirmed, and the professional just provides care.", "Sistema para clínicas y consultorios, con ficha y agenda por profesión: la persona completa la ficha antes, agenda el horario libre ya confirmado y el profesional solo atiende."],
  "Mesma base em todas: ficha própria da profissão, agenda, documentos e consentimento, histórico e agente de dúvidas sem diagnosticar.": ["Same base in all of them: the profession’s own form, scheduling, documents and consent, history and a questions agent that does not diagnose.", "Misma base en todas: ficha propia de la profesión, agenda, documentos y consentimiento, historial y agente de dudas sin diagnosticar."],
  "Para consultórios médicos.": ["For medical offices.", "Para consultorios médicos."],
  "Anamnese pré-consulta preenchida antes: queixa, medicamentos, alergias, doenças, cirurgias e foto de exames. Chega e só atende, sem ficha na recepção.": ["Pre-consultation anamnesis filled in beforehand: complaint, medication, allergies, conditions, surgeries and photos of exams. They arrive and you just provide care, with no form at reception.", "Anamnesis previa a la consulta completada antes: motivo, medicamentos, alergias, enfermedades, cirugías y foto de exámenes. Llega y solo atiende, sin ficha en recepción."],
  "Para dentistas e clínicas odontológicas.": ["For dentists and dental clinics.", "Para dentistas y clínicas odontológicas."],
  "Anamnese odontológica antes: dor, sangramento, anticoagulante, alergia a anestésico, diabetes, gestação e tratamentos anteriores, com consentimento e histórico.": ["Dental anamnesis beforehand: pain, bleeding, anticoagulant, anesthetic allergy, diabetes, pregnancy and previous treatments, with consent and history.", "Anamnesis odontológica antes: dolor, sangrado, anticoagulante, alergia a anestésico, diabetes, embarazo y tratamientos anteriores, con consentimiento e historial."],
  "Para psicólogos.": ["For psychologists.", "Para psicólogos."],
  "Ficha inicial de acolhimento, agenda de sessões, contrato terapêutico e histórico de presença, com sigilo. Agente só para dúvidas administrativas, sem terapia nem diagnóstico.": ["Initial intake form, session scheduling, therapeutic contract and attendance history, with confidentiality. Agent only for administrative questions, with no therapy or diagnosis.", "Ficha inicial de acogida, agenda de sesiones, contrato terapéutico e historial de presencia, con sigilo. Agente solo para dudas administrativas, sin terapia ni diagnóstico."],
  "Para fisioterapeutas.": ["For physiotherapists.", "Para fisioterapeutas."],
  "Anamnese da dor e da limitação, cirurgias e foto de exames antes da primeira sessão, agenda de sessões e histórico de evolução.": ["Anamnesis of pain and limitation, surgeries and photos of exams before the first session, session scheduling and progress history.", "Anamnesis del dolor y la limitación, cirugías y foto de exámenes antes de la primera sesión, agenda de sesiones e historial de evolución."],
  "Para nutricionistas.": ["For nutritionists.", "Para nutricionistas."],
  "Anamnese alimentar, rotina, alergias e restrições, medicamentos e foto de exames antes da consulta, agenda de retornos e histórico.": ["Food anamnesis, routine, allergies and restrictions, medication and photos of exams before the consultation, follow-up scheduling and history.", "Anamnesis alimentaria, rutina, alergias y restricciones, medicamentos y foto de exámenes antes de la consulta, agenda de controles e historial."],
  "Para terapeutas, massoterapeutas, acupuntura e quiropraxia.": ["For therapists, massage therapists, acupuncture and chiropractic.", "Para terapeutas, masoterapeutas, acupuntura y quiropraxia."],
  "Ficha de contraindicações, áreas de atenção, gestação e medicamentos antes da sessão, agenda, consentimento e histórico.": ["Form covering contraindications, areas of attention, pregnancy and medication before the session, scheduling, consent and history.", "Ficha de contraindicaciones, áreas de atención, embarazo y medicamentos antes de la sesión, agenda, consentimiento e historial."],
  "Para fonoaudiólogos.": ["For speech therapists.", "Para fonoaudiólogos."],
  "Ficha de voz, fala, audição e deglutição, foto de exames e dados do responsável quando é menor, agenda e histórico de evolução.": ["Form covering voice, speech, hearing and swallowing, photos of exams and guardian details for minors, scheduling and progress history.", "Ficha de voz, habla, audición y deglución, foto de exámenes y datos del responsable cuando es menor, agenda e historial de evolución."],
  "Para terapeutas ocupacionais.": ["For occupational therapists.", "Para terapeutas ocupacionales."],
  "Ficha de rotina e autonomia, dados do responsável, agenda de sessões e histórico das metas de cada atendimento.": ["Form covering routine and autonomy, guardian details, session scheduling and history of each session’s goals.", "Ficha de rutina y autonomía, datos del responsable, agenda de sesiones e historial de las metas de cada atención."],
  "Para podólogos.": ["For podiatrists.", "Para podólogos."],
  "Ficha com diabetes, circulação, anticoagulante e alergias, foto do pé opcional antes, agenda, consentimento e histórico.": ["Form covering diabetes, circulation, anticoagulant and allergies, optional photo of the foot beforehand, scheduling, consent and history.", "Ficha con diabetes, circulación, anticoagulante y alergias, foto opcional del pie antes, agenda, consentimiento e historial."],
  "Para personal trainers, pilates e educadores físicos.": ["For personal trainers, Pilates and physical education professionals.", "Para entrenadores personales, pilates y educadores físicos."],
  "Ficha de prontidão para o exercício, lesões e medicamentos antes do primeiro treino, agenda de treinos e histórico de evolução, sem promessa de resultado.": ["Exercise readiness form, injuries and medication before the first workout, workout scheduling and progress history, with no promise of results.", "Ficha de aptitud para el ejercicio, lesiones y medicamentos antes del primer entrenamiento, agenda de entrenamientos e historial de evolución, sin promesa de resultados."],
  'Boneco 3D': ['3D figure', 'Muñeco 3D'],
  'Avaliação pós-atendimento com regiões clicáveis, girando para todos os lados.': [
    'Post-care evaluation with clickable regions, rotating to every side.',
    'Evaluación post-atención con regiones clicables, girando hacia todos los lados.',
  ],
  'Agente de estética': ['Aesthetics agent', 'Agente de estética'],
  'Responde dúvidas num campo só, sem diagnosticar nem prometer resultado; a profissional aprova, ajusta ou recusa antes de usar.': [
    'Answers questions in a single field, without diagnosing or promising results; the professional approves, adjusts or rejects before using it.',
    'Responde dudas en un solo campo, sin diagnosticar ni prometer resultados; la profesional aprueba, ajusta o rechaza antes de usarlo.',
  ],
  'Produto HENIZA SANTÉ • em desenvolvimento • ainda não está à venda': [
    'HENIZA SANTÉ product • in development • not for sale yet',
    'Producto HENIZA SANTÉ • en desarrollo • aún no está a la venta',
  ],
  'Curso de gestão para clínicas de estética': ['Management course for aesthetic clinics', 'Curso de gestión para clínicas de estética'],
  'Gestão para Clínicas de Estética SANTÉ — do portão ao lixo: curso livre completo na HENIZA EDUCA, com chegada e acessibilidade, agenda, triagem e anamnese, consentimento, prontuário e LGPD, avaliação sem promessa, salas e fluxo limpo-sujo, biossegurança, esterilização, estoque e rastreabilidade, equipamentos, equipe e escopos, precificação e contratos, marketing ético, intercorrências, pós-atendimento, resíduos de saúde e PGRSS, licenças e indicadores. Prova final e certificado de conclusão — curso livre, sem diploma, sem habilitar procedimento e sem substituir responsável técnico, conselho profissional ou licença.': [
    'Management for Aesthetic Clinics SANTÉ — from the gate to the waste: complete open course at HENIZA EDUCA, with arrival and accessibility, scheduling, screening and anamnesis, consent, records and data protection, evaluation without promises, rooms and clean-dirty flow, biosafety, sterilization, stock and traceability, equipment, team and scopes, pricing and contracts, ethical marketing, complications, aftercare, health waste management, licenses and indicators. Final exam and completion certificate — open course, no diploma, does not qualify procedures and does not replace a technical lead, professional council or license.',
    'Gestión para Clínicas de Estética SANTÉ — de la puerta a los residuos: curso libre completo en HENIZA EDUCA, con llegada y accesibilidad, agenda, triaje y anamnesis, consentimiento, historial y protección de datos, evaluación sin promesas, salas y flujo limpio-sucio, bioseguridad, esterilización, stock y trazabilidad, equipos, equipo y alcances, precios y contratos, marketing ético, complicaciones, post-atención, residuos de salud, licencias e indicadores. Examen final y certificado de finalización — curso libre, sin diploma, sin habilitar procedimientos y sin sustituir responsable técnico, consejo profesional o licencia.',
  ],
  'O estúdio de música da HENIZA Cult: música completa com IA em português — letra automática, arranjo humanizado por gênero e produção profissional HENIZA, com 3 músicas completas grátis por mês. É aqui dentro da Cult que o Sonora vive.': [
    'HENIZA Cult’s music studio: complete AI songs in Portuguese — automatic lyrics, humanized arrangement by genre and HENIZA professional production, with 3 complete songs free per month. Sonora lives here, inside Cult.',
    'El estudio de música de HENIZA Cult: canciones completas con IA en portugués — letra automática, arreglo humanizado por género y producción profesional HENIZA, con 3 canciones completas gratis por mes. Es aquí dentro de Cult donde vive Sonora.',
  ],
  'Produto HENIZA Cult • no ar': ['HENIZA Cult product • live', 'Producto HENIZA Cult • en línea'],
  'Abrir o Sonora — sonora.heniza.com': ['Open Sonora — sonora.heniza.com', 'Abrir Sonora — sonora.heniza.com'],
  'Curso de música': ['Music course', 'Curso de música'],
  'Música Cult — da ideia ao lançamento: curso livre completo na HENIZA EDUCA, com ouvido, harmonia, letra, arranjo humanizado, produção no Sonora, voz, mix/master, direitos e carreira. Prova final e certificado de conclusão.': [
    'Cult Music — from idea to release: complete open course at HENIZA EDUCA, with ear training, harmony, lyrics, humanized arrangement, production in Sonora, voice, mix/master, rights and career. Final exam and completion certificate.',
    'Música Cult — de la idea al lanzamiento: curso libre completo en HENIZA EDUCA, con oído, armonía, letra, arreglo humanizado, producción en Sonora, voz, mezcla/master, derechos y carrera. Examen final y certificado de finalización.',
  ],
  'Curso de teoria musical': ['Music theory course', 'Curso de teoría musical'],
  'Teoria Musical Cult — do som ao arranjo: curso livre completo e separado do Música Cult prático, na HENIZA EDUCA, com som e notas, ritmo, intervalos, escalas, acordes, cadências, melodia, leitura essencial, ouvido e harmonia brasileira aplicada ao Sonora. Prova final e certificado de conclusão.': [
    'Cult Music Theory — from sound to arrangement: complete open course, separate from the practical Cult Music, at HENIZA EDUCA, with sound and notes, rhythm, intervals, scales, chords, cadences, melody, essential reading, ear training and Brazilian harmony applied to Sonora. Final exam and completion certificate.',
    'Teoría Musical Cult — del sonido al arreglo: curso libre completo y separado del Música Cult práctico, en HENIZA EDUCA, con sonido y notas, ritmo, intervalos, escalas, acordes, cadencias, melodía, lectura esencial, oído y armonía brasileña aplicada a Sonora. Examen final y certificado de finalización.',
  ],
  'Músicas de Tael Strong': ['Music by Tael Strong', 'Músicas de Tael Strong'],
  'Tael Strong é o nome artístico de Natanael Souza. Crédito legal dos álbuns e livros nas plataformas: Natanael Souza.': [
    'Tael Strong is the stage name of Natanael Souza. Legal credit for the albums and books on the platforms: Natanael Souza.',
    'Tael Strong es el nombre artístico de Natanael Souza. Crédito legal de los álbumes y libros en las plataformas: Natanael Souza.',
  ],
  'Álbuns no Spotify.': ['Albums on Spotify.', 'Álbumes en Spotify.'],
  'Perfil do artista': ['Artist profile', 'Perfil del artista'],
  'Ouvir': ['Listen', 'Escuchar'],
  'Livros de Tael Strong': ['Books by Tael Strong', 'Libros de Tael Strong'],
  'Livro • Amazon': ['Book • Amazon', 'Libro • Amazon'],
  'Livro de Tael Strong na Amazon': ['Book by Tael Strong on Amazon', 'Libro de Tael Strong en Amazon'],
  'Ver na Amazon': ['View on Amazon', 'Ver en Amazon'],
  'Álbum': ['Album', 'Álbum'],

  // HENIZA TECH
  'HENIZA Holding · plataforma filha': ['HENIZA Holding · daughter platform', 'HENIZA Holding · plataforma filial'],
  'A HENIZA TECH é a plataforma de tecnologia da HENIZA: ela constrói as ferramentas próprias do grupo, organizadas em ecossistemas — cada um com seus produtos, para quem trabalha neles todos os dias.': [
    'HENIZA TECH is HENIZA’s technology platform: it builds the group’s proprietary tools, organized into ecosystems — each with its own products, for the people who work with them every day.',
    'HENIZA TECH es la plataforma de tecnología de HENIZA: construye las herramientas propias del grupo, organizadas en ecosistemas — cada uno con sus productos, para quienes trabajan con ellos todos los días.',
  ],
  'HENIZA EDUCA · trilha Tech': ['HENIZA EDUCA · Tech track', 'HENIZA EDUCA · ruta Tech'],
  'Cursos livres de inteligência artificial': ['Open artificial intelligence courses', 'Cursos libres de inteligencia artificial'],
  'Uma escada completa, do primeiro uso à arquitetura: prática guiada, avaliação por seção com nota mínima 60, prova final e certificado de conclusão só no final. Curso livre, sem diploma.': [
    'A complete ladder, from first use to architecture: guided practice, section assessment with a minimum grade of 60, final exam and completion certificate only at the end. Open course, no diploma.',
    'Una escalera completa, del primer uso a la arquitectura: práctica guiada, evaluación por sección con nota mínima 60, examen final y certificado de finalización solo al final. Curso libre, sin diploma.',
  ],
  'Iniciante': ['Beginner', 'Principiante'],
  'IA Tech — começando sem mito': ['AI Tech — starting without myths', 'IA Tech — empezando sin mitos'],
  'O que é IA, prompts que funcionam, texto, imagem, áudio, vídeo, privacidade e verificação.': [
    'What AI is, prompts that work, text, image, audio, video, privacy and verification.',
    'Qué es la IA, prompts que funcionan, texto, imagen, audio, video, privacidad y verificación.',
  ],
  'Intermediário': ['Intermediate', 'Intermedio'],
  'IA Tech — do prompt ao projeto': ['AI Tech — from prompt to project', 'IA Tech — del prompt al proyecto'],
  'Avaliação de respostas, bases de conhecimento, agentes, APIs, custo, segurança e projeto aplicado.': [
    'Evaluating answers, knowledge bases, agents, APIs, cost, security and an applied project.',
    'Evaluación de respuestas, bases de conocimiento, agentes, APIs, costo, seguridad y proyecto aplicado.',
  ],
  'Avançado': ['Advanced', 'Avanzado'],
  'IA Tech — arquitetura e governança': ['AI Tech — architecture and governance', 'IA Tech — arquitectura y gobernanza'],
  'Arquitetura, evals, RAG avançado, guardrails, MLOps, segurança, produto e governança.': [
    'Architecture, evals, advanced RAG, guardrails, MLOps, security, product and governance.',
    'Arquitectura, evals, RAG avanzado, guardrails, MLOps, seguridad, producto y gobernanza.',
  ],
  'Entrar na EDUCA': ['Enter EDUCA', 'Entrar a EDUCA'],
  'Ecossistema': ['Ecosystem', 'Ecosistema'],
  'Tudo da TrindIA está aqui dentro: os três papéis, o modelo de uso e a TrindIA Mecânica.': [
    'Everything TrindIA is in here: the three roles, the usage model and TrindIA Mechanics.',
    'Todo lo de TrindIA está aquí dentro: los tres roles, el modelo de uso y TrindIA Mecánica.',
  ],
  'Toque para abrir: tudo relacionado à TrindIA está dentro do Ecossistema TrindIA.': [
    'Tap to open: everything related to TrindIA is inside the TrindIA Ecosystem.',
    'Toque para abrir: todo lo relacionado con TrindIA está dentro del Ecosistema TrindIA.',
  ],
  'Novos ecossistemas virão': ['New ecosystems will come', 'Nuevos ecosistemas vendrán'],
  'HENIZA TECH · ecossistema': ['HENIZA TECH · ecosystem', 'HENIZA TECH · ecosistema'],
  'Três inteligências que trabalham juntas em qualquer área de operação: um gestor comercial flexível, que muda de nome conforme a operação; a OricIA, receptáculo que acumula o conhecimento adquirido e observável e alimenta o ecossistema; e a PredicIA, que age nas probabilidades e na estatística em prol do usuário e do ecossistema. A TrindIA opera em qualquer área mudando apenas o gestor comercial.': [
    'Three intelligences working together in any area of operation: a flexible commercial manager that changes name according to the operation; OricIA, the receptacle that accumulates acquired and observable knowledge and feeds the ecosystem; and PredicIA, which acts on probabilities and statistics for the user and the ecosystem. TrindIA operates in any area by changing only the commercial manager.',
    'Tres inteligencias que trabajan juntas en cualquier área de operación: un gestor comercial flexible, que cambia de nombre según la operación; OricIA, receptáculo que acumula el conocimiento adquirido y observable y alimenta el ecosistema; y PredicIA, que actúa en las probabilidades y la estadística en pro del usuario y del ecosistema. TrindIA opera en cualquier área cambiando solo el gestor comercial.',
  ],
  'Gestor comercial': ['Commercial manager', 'Gestor comercial'],
  'Flexível: muda de nome conforme a operação': ['Flexible: changes name according to the operation', 'Flexible: cambia de nombre según la operación'],
  'Conhecimento acumulado': ['Accumulated knowledge', 'Conocimiento acumulado'],
  'O receptáculo que alimenta o ecossistema': ['The receptacle that feeds the ecosystem', 'El receptáculo que alimenta el ecosistema'],
  'Probabilidade a favor': ['Probability in your favor', 'Probabilidad a favor'],
  'Estatística trabalhando pelo usuário': ['Statistics working for the user', 'Estadística trabajando por el usuario'],
  'Mecânica': ['Mechanics', 'Mecánica'],
  'Tudo da oficina está aqui dentro: OficIA, setores, agentes, vídeos e treinamento.': [
    'Everything about the workshop is in here: OficIA, departments, agents, videos and training.',
    'Todo lo del taller está aquí dentro: OficIA, sectores, agentes, videos y entrenamiento.',
  ],
  'Toque para abrir: a operação da TrindIA na mecânica, com tudo relacionado a oficina.': [
    'Tap to open: TrindIA’s operation in mechanics, with everything workshop-related.',
    'Toque para abrir: la operación de TrindIA en la mecánica, con todo lo relacionado al taller.',
  ],
  'HENIZA TECH · Ecossistema TrindIA · operação': ['HENIZA TECH · TrindIA Ecosystem · operation', 'HENIZA TECH · Ecosistema TrindIA · operación'],
  'O TrindIA pode operar em qualquer área mudando apenas o gestor comercial. Na mecânica, ele se chama OficIA — e dentro da TrindIA Mecânica ficam o OficIA, a OricIA, a PredicIA e a animação da passagem do carro pelas 7 etapas da oficina: Recepção → Diagnóstico → Orçamento → Aprovação do cliente → Execução → Pagamento → Entrega.': [
    'TrindIA can operate in any area by changing only the commercial manager. In mechanics, it is called OficIA — and inside TrindIA Mechanics are OficIA, OricIA, PredicIA and the animation of the car passing through the 7 workshop stages: Reception → Diagnosis → Estimate → Customer approval → Execution → Payment → Delivery.',
    'TrindIA puede operar en cualquier área cambiando solo el gestor comercial. En la mecánica, se llama OficIA — y dentro de TrindIA Mecánica están OficIA, OricIA, PredicIA y la animación del paso del coche por las 7 etapas del taller: Recepción → Diagnóstico → Presupuesto → Aprobación del cliente → Ejecución → Pago → Entrega.',
  ],
  'Gestor comercial · operação oficina': ['Commercial manager · workshop operation', 'Gestor comercial · operación taller'],
  'O gestor comercial do TrindIA é flexível e muda de nome conforme a operação. Aqui ele se chama OficIA porque a operação é a oficina: Recepção, Oficina, Financeiro, Equipe e Gestão, cada setor com sua tela e seu agente especialista — REC, OFI, FIN, PES e GES — e o carro passando por diagnóstico, orçamento, aprovação do cliente, execução e pagamento até a entrega, sem pular etapa. Em outra área, outro nome, mesma função.': [
    'TrindIA’s commercial manager is flexible and changes name according to the operation. Here it is called OficIA because the operation is the workshop: Reception, Workshop, Finance, Team and Management, each department with its own screen and specialist agent — REC, OFI, FIN, PES and GES — and the car going through diagnosis, estimate, customer approval, execution and payment until delivery, without skipping a stage. In another area, another name, same function.',
    'El gestor comercial de TrindIA es flexible y cambia de nombre según la operación. Aquí se llama OficIA porque la operación es el taller: Recepción, Taller, Finanzas, Equipo y Gestión, cada sector con su pantalla y su agente especialista — REC, OFI, FIN, PES y GES — y el coche pasando por diagnóstico, presupuesto, aprobación del cliente, ejecución y pago hasta la entrega, sin saltar etapas. En otra área, otro nombre, misma función.',
  ],
  'Entrar na OficIA': ['Enter OficIA', 'Entrar a OficIA'],
  'Acesso com login da sua oficina, por setor.': ['Access with your workshop login, by department.', 'Acceso con login de su taller, por sector.'],
  'gestão da oficina por setores': ['workshop management by departments', 'gestión del taller por sectores'],
  'Conheça a OficIA em 18 segundos': ['Meet OficIA in 18 seconds', 'Conozca OficIA en 18 segundos'],
  'Assistir ao vídeo institucional da OficIA': ['Watch the OficIA institutional video', 'Ver el video institucional de OficIA'],
  'Receptáculo de conhecimento': ['Knowledge receptacle', 'Receptáculo de conocimiento'],
  'O receptáculo do ecossistema: acumula o conhecimento adquirido e observável da oficina e alimenta a TrindIA Mecânica com ele — procedimento, especificação e referência, com as fontes para conferir.': [
    'The ecosystem’s receptacle: it accumulates the workshop’s acquired and observable knowledge and feeds TrindIA Mechanics with it — procedures, specifications and references, with sources to check.',
    'El receptáculo del ecosistema: acumula el conocimiento adquirido y observable del taller y alimenta TrindIA Mecánica con él — procedimiento, especificación y referencia, con las fuentes para comprobar.',
  ],
  'Abrir a OricIA': ['Open OricIA', 'Abrir OricIA'],
  'Probabilidades e estatística': ['Probabilities and statistics', 'Probabilidades y estadística'],
  'Age nas probabilidades e na estatística em prol do usuário e do ecossistema: lê os sinais da oficina para antecipar o que vem — e fica mais certeira com os dados reais.': [
    'Acts on probabilities and statistics for the user and the ecosystem: it reads the workshop’s signals to anticipate what is coming — and gets more accurate with real data.',
    'Actúa en las probabilidades y la estadística en pro del usuario y del ecosistema: lee las señales del taller para anticipar lo que viene — y se vuelve más certera con los datos reales.',
  ],
  'Abrir a PredicIA': ['Open PredicIA', 'Abrir PredicIA'],
  'Recepção': ['Reception', 'Recepción'],
  'Oficina': ['Workshop', 'Taller'],
  'Financeiro': ['Finance', 'Finanzas'],
  'Equipe': ['Team', 'Equipo'],
  'Gestão': ['Management', 'Gestión'],
  'agente': ['agent', 'agente'],
  'Cada setor com sua tela e seu agente especialista — inclusive Equipe/PES, que cuida de quem está em cada setor e dos logins, e Gestão/GES, que lê a oficina inteira.': [
    'Each department with its own screen and specialist agent — including Team/PES, which looks after who is in each department and the logins, and Management/GES, which reads the whole workshop.',
    'Cada sector con su pantalla y su agente especialista — incluido Equipo/PES, que cuida de quién está en cada sector y de los logins, y Gestión/GES, que lee todo el taller.',
  ],
  'Quem está em cada setor, cobertura da fila e logins': ['Who is in each department, queue coverage and logins', 'Quién está en cada sector, cobertura de la fila y logins'],
  'agente da Equipe': ['Team agent', 'agente del Equipo'],
  'Perguntar para o PES': ['Ask PES', 'Preguntar al PES'],
  'Cobertura': ['Coverage', 'Cobertura'],
  'Convidar pessoa da equipe': ['Invite a team member', 'Invitar a una persona del equipo'],
  'Gerar convite': ['Generate invite', 'Generar invitación'],
  'Logins da equipe — um por pessoa, cada um no seu setor': ['Team logins — one per person, each in their department', 'Logins del equipo — uno por persona, cada uno en su sector'],
  'Cadastrar / atualizar login': ['Create / update login', 'Registrar / actualizar login'],
  'Redefinir senha': ['Reset password', 'Restablecer contraseña'],
  'Desativar': ['Deactivate', 'Desactivar'],
  'Reativar': ['Reactivate', 'Reactivar'],
  'Setor com fila e sem cobertura': ['Department with a queue and no coverage', 'Sector con fila y sin cobertura'],
  'Presente': ['Present', 'Presente'],
  'Folga': ['Day off', 'Día libre'],
  'Férias': ['Vacation', 'Vacaciones'],
  'Atestado': ['Medical leave', 'Licencia médica'],
  'Falta': ['Absent', 'Falta'],
  'Registrar': ['Record', 'Registrar'],
  'Salvar ficha': ['Save record', 'Guardar ficha'],
  'Ficha da pessoa — função, turno, EPI e curso EDUCA': ['Person record — role, shift, PPE and EDUCA course', 'Ficha de la persona — función, turno, EPI y curso EDUCA'],
  'Matriz função × curso exigido': ['Role × required course matrix', 'Matriz función × curso exigido'],
  'Trilha de decisões do PES': ['PES decision trail', 'Registro de decisiones del PES'],
  'Aprovado': ['Approved', 'Aprobado'],
  'Recusado': ['Rejected', 'Rechazado'],
  'Ajuste': ['Adjustment', 'Ajuste'],
  'Cobertura só conta quem está presente. Folga, férias, atestado e falta guardam só a categoria e as datas — sem detalhe de saúde.': [
    'Coverage only counts who is present. Day off, vacation, medical leave and absence store only the category and dates — no health details.',
    'La cobertura solo cuenta a quien está presente. Día libre, vacaciones, licencia médica y falta guardan solo la categoría y las fechas — sin detalles de salud.',
  ],
  'Sem CPF e sem salário aqui: isso fica na folha, com o contador. O curso exigido lê o progresso real da EDUCA com o login da pessoa.': [
    'No tax ID and no salary here: that stays in payroll, with the accountant. The required course reads real EDUCA progress from the person’s login.',
    'Sin documento ni salario aquí: eso queda en la nómina, con el contador. El curso exigido lee el progreso real de EDUCA con el login de la persona.',
  ],
  'Trocar setor, redefinir senha ou desativar derruba a sessão antiga na hora — a pessoa entra de novo com o acesso novo.': [
    'Changing department, resetting the password or deactivating ends the old session immediately — the person signs in again with the new access.',
    'Cambiar de sector, restablecer la contraseña o desactivar cierra la sesión anterior al instante — la persona entra de nuevo con el acceso nuevo.',
  ],
  'sozinha': ['alone', 'sola'],
  'sozinho': ['alone', 'solo'],
  'Administrar o negócio': ['Run the business', 'Administrar el negocio'],
  'Recursos limitados e limite claro: sem IA — os agentes OFI, REC e FIN não entram — e sem diagnóstico. O que ela entrega é organização: as telas dos setores, Recepção, Oficina e Financeiro, cada pessoa na sua tela, e o carro passando por orçamento, aprovação do cliente, execução e pagamento até a entrega.': [
    'Limited resources and a clear limit: no AI — the OFI, REC and FIN agents are not included — and no diagnosis. What it delivers is organization: the department screens, Reception, Workshop and Finance, each person on their own screen, and the car going through estimate, customer approval, execution and payment until delivery.',
    'Recursos limitados y límite claro: sin IA — los agentes OFI, REC y FIN no entran — y sin diagnóstico. Lo que entrega es organización: las pantallas de los sectores, Recepción, Taller y Finanzas, cada persona en su pantalla, y el coche pasando por presupuesto, aprobación del cliente, ejecución y pago hasta la entrega.',
  ],
  'Treinamento da equipe': ['Team training', 'Entrenamiento del equipo'],
  'HENIZA EDUCA · trilha Tech/Oficina': ['HENIZA EDUCA · Tech/Workshop track', 'HENIZA EDUCA · ruta Tech/Taller'],
  'A formação de quem trabalha na oficina fica na HENIZA EDUCA, filha da Holding: lições da recepção à entrega, com o conhecimento da OricIA alimentando o conteúdo.': [
    'Training for those who work in the workshop lives at HENIZA EDUCA, a Holding daughter: lessons from reception to delivery, with OricIA’s knowledge feeding the content.',
    'La formación de quienes trabajan en el taller está en HENIZA EDUCA, filial del Holding: lecciones de la recepción a la entrega, con el conocimiento de OricIA alimentando el contenido.',
  ],
  'Abrir a HENIZA EDUCA': ['Open HENIZA EDUCA', 'Abrir HENIZA EDUCA'],
  'Como a empresa usa': ['How the company uses it', 'Cómo lo usa la empresa'],
  'Juntos, formam a': ['Together, they form', 'Juntos, forman'],
  '. Separados, também funcionam.': ['. Separately, they also work.', '. Por separado, también funcionan.'],
  'O gestor comercial, a OricIA e a PredicIA juntos são o ecossistema completo, com todos os recursos e benefícios. Mas nada impede a empresa de querer um só — e completar depois, sem trocar de sistema.': [
    'The commercial manager, OricIA and PredicIA together are the complete ecosystem, with all resources and benefits. But nothing stops the company from wanting just one — and completing later, without changing systems.',
    'El gestor comercial, OricIA y PredicIA juntos son el ecosistema completo, con todos los recursos y beneficios. Pero nada impide que la empresa quiera uno solo — y completar después, sin cambiar de sistema.',
  ],
  'Ecossistema completo': ['Complete ecosystem', 'Ecosistema completo'],
  'completa': ['complete', 'completa'],
  'O gestor comercial administra a operação, com agentes especialistas por setor. E há o benefício que só existe no conjunto: o conhecimento acumulado pela OricIA alimenta as decisões, e a PredicIA avisa antes de o problema virar custo. É a operação inteira trabalhando com as três inteligências ao mesmo tempo — na mecânica, isso é a TrindIA Mecânica, logo acima, dentro deste ecossistema.': [
    'The commercial manager runs the operation, with specialist agents per department. And there is the benefit that only exists together: the knowledge accumulated by OricIA feeds decisions, and PredicIA warns before the problem becomes a cost. It is the entire operation working with the three intelligences at the same time — in mechanics, that is TrindIA Mechanics, just above, inside this ecosystem.',
    'El gestor comercial administra la operación, con agentes especialistas por sector. Y está el beneficio que solo existe en el conjunto: el conocimiento acumulado por OricIA alimenta las decisiones, y PredicIA avisa antes de que el problema se convierta en costo. Es la operación entera trabajando con las tres inteligencias al mismo tiempo — en la mecánica, eso es TrindIA Mecánica, justo arriba, dentro de este ecosistema.',
  ],
  'Gestor comercial · gestão da operação': ['Commercial manager · operation management', 'Gestor comercial · gestión de la operación'],
  'OricIA · conhecimento': ['OricIA · knowledge', 'OricIA · conocimiento'],
  'PredicIA · probabilidade': ['PredicIA · probability', 'PredicIA · probabilidad'],
  'Gestor comercial sozinho': ['Commercial manager alone', 'Gestor comercial solo'],
  'Recursos limitados e limite claro: sem IA e sem os agentes especialistas. O que ele entrega é organização — as telas dos setores da operação, cada pessoa na sua tela, e o trabalho andando do início à entrega. Na mecânica, esse gestor se chama OficIA e está dentro da TrindIA Mecânica.': [
    'Limited resources and a clear limit: no AI and no specialist agents. What it delivers is organization — the operation’s department screens, each person on their own screen, and work moving from start to delivery. In mechanics, this manager is called OficIA and lives inside TrindIA Mechanics.',
    'Recursos limitados y límite claro: sin IA y sin los agentes especialistas. Lo que entrega es organización — las pantallas de los sectores de la operación, cada persona en su pantalla, y el trabajo avanzando del inicio a la entrega. En la mecánica, este gestor se llama OficIA y está dentro de TrindIA Mecánica.',
  ],
  'Conselheira de negócio': ['Business advisor', 'Consejera de negocio'],
  'Um conselheiro que aprende com a empresa: documentos, casos e decisões viram conhecimento consultável, com as fontes para conferir. Ela aconselha com base no que a operação já aprendeu — quem decide e executa é a pessoa.': [
    'An advisor that learns with the company: documents, cases and decisions become consultable knowledge, with sources to check. It advises based on what the operation has already learned — the person decides and executes.',
    'Un consejero que aprende con la empresa: documentos, casos y decisiones se convierten en conocimiento consultable, con las fuentes para comprobar. Aconseja con base en lo que la operación ya aprendió — quien decide y ejecuta es la persona.',
  ],
  'Antecipar com dados': ['Anticipate with data', 'Anticipar con datos'],
  'Probabilidades e estatística a favor da empresa: organizar rotas, usar a previsão do tempo para antecipar o impacto na operação, prever revés financeiro com base em dados e fatos. Previsão boa pede dado bom — por isso ela mostra a base e a confiança de cada previsão.': [
    'Probabilities and statistics in the company’s favor: organizing routes, using the weather forecast to anticipate impact on the operation, predicting financial setbacks based on data and facts. Good forecasts need good data — that is why it shows the basis and confidence of each forecast.',
    'Probabilidades y estadística a favor de la empresa: organizar rutas, usar el pronóstico del tiempo para anticipar el impacto en la operación, prever reveses financieros con base en datos y hechos. Una buena previsión pide buenos datos — por eso muestra la base y la confianza de cada previsión.',
  ],
  'A empresa começa pelo que precisa hoje e soma os demais quando fizer sentido. Condições e implantação são combinadas caso a caso, conforme a operação.': [
    'The company starts with what it needs today and adds the rest when it makes sense. Conditions and implementation are agreed case by case, according to the operation.',
    'La empresa empieza por lo que necesita hoy y suma los demás cuando tenga sentido. Las condiciones y la implantación se acuerdan caso por caso, según la operación.',
  ],
  'HENIZA TECH · tech.heniza.com · suporte e parcerias:': [
    'HENIZA TECH · tech.heniza.com · support and partnerships:',
    'HENIZA TECH · tech.heniza.com · soporte y alianzas:',
  ],
  'A passagem do carro pela oficina': ['The car’s journey through the workshop', 'El paso del coche por el taller'],
  'Recepção · Diagnóstico · Orçamento · Aprovação · Execução · Pagamento · Entrega': [
    'Reception · Diagnosis · Estimate · Approval · Execution · Payment · Delivery',
    'Recepción · Diagnóstico · Presupuesto · Aprobación · Ejecución · Pago · Entrega',
  ],
  'Animação em quadro branco · 90 segundos · com narração': [
    'Whiteboard animation · 90 seconds · with narration',
    'Animación en pizarra · 90 segundos · con narración',
  ],
  'Assistir à animação em quadro branco da passagem do carro pela oficina': [
    'Watch the whiteboard animation of the car’s journey through the workshop',
    'Ver la animación en pizarra del paso del coche por el taller',
  ],
};

const DICT3: Record<string, [string, string]> = {
  // EDUCA (apresentação)
  'Formar gente é o': ['Training people is the', 'Formar gente es el'],
  'negócio': ['business', 'negocio'],
  'A HENIZA EDUCA é a filha da Holding que forma pessoas para todas as portas — Tech, Cult, Art e SANTÉ — e também para quem vem de fora. Ela forma, treina e certifica no padrão HENIZA. Não é universidade formal e não emite diploma: entrega aperfeiçoamento com certificado de conclusão verificável.': [
    'HENIZA EDUCA is the Holding daughter that trains people for every door — Tech, Cult, Art and SANTÉ — and also for those who come from outside. It trains and certifies in the HENIZA standard. It is not a formal university and does not issue diplomas: it delivers improvement with a verifiable completion certificate.',
    'HENIZA EDUCA es la filial del Holding que forma personas para todas las puertas — Tech, Cult, Art y SANTÉ — y también para quien viene de fuera. Forma, entrena y certifica en el estándar HENIZA. No es una universidad formal y no emite diploma: entrega perfeccionamiento con certificado de finalización verificable.',
  ],
  'Quem já é da rede entra com o mesmo login HENIZA.': [
    'Those already in the network sign in with the same HENIZA login.',
    'Quien ya es de la red entra con el mismo login HENIZA.',
  ],
  'Trilhas por porta': ['Tracks by door', 'Rutas por puerta'],
  'Tech · Oficina e IA': ['Tech · Workshop and AI', 'Tech · Taller e IA'],
  'Quatro cursos livres: OficIA — da recepção à entrega (aperfeiçoamento em método e processo de oficina, 16,7h de conteúdo online, carga registrada no certificado após a prova final, + prática guiada evidenciada à parte) e a escada de inteligência artificial IA Tech — começando sem mito (iniciante), do prompt ao projeto (intermediário) e arquitetura e governança (avançado), com prova final e certificado de conclusão.': [
    'Four open courses: OficIA — from reception to delivery (improvement in workshop method and process, 16.7 hours of online content, workload recorded on the certificate after the final exam, + evidenced guided practice separately) and the artificial intelligence ladder AI Tech — starting without myths (beginner), from prompt to project (intermediate) and architecture and governance (advanced), with final exam and completion certificate.',
    'Cuatro cursos libres: OficIA — de la recepción a la entrega (perfeccionamiento en método y proceso de taller, 16,7 h de contenido online, carga registrada en el certificado tras el examen final, + práctica guiada evidenciada aparte) y la escalera de inteligencia artificial IA Tech — empezando sin mitos (principiante), del prompt al proyecto (intermedio) y arquitectura y gobernanza (avanzado), con examen final y certificado de finalización.',
  ],
  'Cult · Música e Teoria': ['Cult · Music and Theory', 'Cult · Música y Teoría'],
  'Dois cursos livres: Música Cult — da ideia ao lançamento (harmonia, letra, arranjo humanizado, produção no Sonora, voz, mix/master, direitos e carreira) e Teoria Musical Cult — do som ao arranjo (notas, ritmo, intervalos, escalas, acordes, cadências, leitura, ouvido e harmonia brasileira aplicada ao Sonora), com prova final e certificado de conclusão.': [
    'Two open courses: Cult Music — from idea to release (harmony, lyrics, humanized arrangement, production in Sonora, voice, mix/master, rights and career) and Cult Music Theory — from sound to arrangement (notes, rhythm, intervals, scales, chords, cadences, reading, ear training and Brazilian harmony applied to Sonora), with final exam and completion certificate.',
    'Dos cursos libres: Música Cult — de la idea al lanzamiento (armonía, letra, arreglo humanizado, producción en Sonora, voz, mezcla/master, derechos y carrera) y Teoría Musical Cult — del sonido al arreglo (notas, ritmo, intervalos, escalas, acordes, cadencias, lectura, oído y armonía brasileña aplicada a Sonora), con examen final y certificado de finalización.',
  ],
  'Art · Pintura, Fotografia, Bordado e Crochê': ['Art · Painting, Photography, Embroidery and Crochet', 'Art · Pintura, Fotografía, Bordado y Crochet'],
  'Quatro cursos livres: Pintura Art — do olhar à obra, Fotografia Art — do olhar ao portfólio, Bordado Art — do risco à peça e Crochê Art — do fio à peça. Técnica, acabamento, fotografia da peça, precificação, venda e direitos, com prova final e certificado de conclusão.': [
    'Four open courses: Art Painting — from looking to the work, Art Photography — from looking to the portfolio, Art Embroidery — from sketch to piece and Art Crochet — from yarn to piece. Technique, finishing, photographing the piece, pricing, selling and rights, with final exam and completion certificate.',
    'Cuatro cursos libres: Pintura Art — de la mirada a la obra, Fotografía Art — de la mirada al portafolio, Bordado Art — del boceto a la pieza y Crochet Art — del hilo a la pieza. Técnica, acabado, fotografía de la pieza, precios, venta y derechos, con examen final y certificado de finalización.',
  ],
  'SANTÉ · Gestão de clínicas de estética': ['SANTÉ · Aesthetic clinic management', 'SANTÉ · Gestión de clínicas de estética'],
  'Um curso livre: Gestão para Clínicas de Estética SANTÉ — do portão ao lixo (chegada e acessibilidade, agenda, triagem e anamnese, prontuário e LGPD, salas e biossegurança, estoque, equipe e escopos, precificação, marketing ético, intercorrências, pós-atendimento, resíduos e PGRSS, licenças e indicadores), com prova final e certificado de conclusão. Não habilita procedimento nem substitui responsável técnico ou licença.': [
    'One open course: Management for Aesthetic Clinics SANTÉ — from the gate to the waste (arrival and accessibility, scheduling, screening and anamnesis, records and data protection, rooms and biosafety, stock, team and scopes, pricing, ethical marketing, complications, aftercare, waste management, licenses and indicators), with final exam and completion certificate. It does not qualify procedures nor replace a technical lead or license.',
    'Un curso libre: Gestión para Clínicas de Estética SANTÉ — de la puerta a los residuos (llegada y accesibilidad, agenda, triaje y anamnesis, historial y protección de datos, salas y bioseguridad, stock, equipo y alcances, precios, marketing ético, complicaciones, post-atención, residuos, licencias e indicadores), con examen final y certificado de finalización. No habilita procedimientos ni sustituye responsable técnico o licencia.',
  ],
  'Ver cursos da trilha': ['See track courses', 'Ver cursos de la ruta'],
  'Material complementar da Oficina': ['Complementary Workshop material', 'Material complementario del Taller'],
  'Dentro da trilha Tech · Oficina: em quadro branco, com narração, como o carro passa pelas 7 etapas da oficina até a entrega, e observações de bancada por marca.': [
    'Inside the Tech · Workshop track: on a whiteboard, with narration, how the car goes through the 7 workshop stages until delivery, and bench notes by brand.',
    'Dentro de la ruta Tech · Taller: en pizarra, con narración, cómo el coche pasa por las 7 etapas del taller hasta la entrega, y observaciones de banco por marca.',
  ],
  'Conhecimento que alimenta': ['Knowledge that feeds', 'Conocimiento que alimenta'],
  'Cada trilha organiza seus cursos, práticas e avaliações no mesmo padrão: perspectiva por seção, prova final e certificado só no final.': [
    'Each track organizes its courses, practices and assessments in the same standard: section perspective, final exam and certificate only at the end.',
    'Cada ruta organiza sus cursos, prácticas y evaluaciones en el mismo estándar: perspectiva por sección, examen final y certificado solo al final.',
  ],
  'Para quem é': ['Who it is for', 'Para quién es'],
  'Equipes das portas HENIZA e gente de fora que quer se aperfeiçoar no padrão da casa, escolhendo a trilha Tech, Cult, Art ou SANTÉ.': [
    'Teams from the HENIZA doors and people from outside who want to improve in the house standard, choosing the Tech, Cult, Art or SANTÉ track.',
    'Equipos de las puertas HENIZA y gente de fuera que quiere perfeccionarse en el estándar de la casa, eligiendo la ruta Tech, Cult, Art o SANTÉ.',
  ],
  'Certificado honesto': ['Honest certificate', 'Certificado honesto'],
  'Certificado de conclusão de curso livre, verificável por código. Sem promessa de diploma técnico nem reconhecimento que não existe.': [
    'Open-course completion certificate, verifiable by code. No promise of a technical diploma or recognition that does not exist.',
    'Certificado de finalización de curso libre, verificable por código. Sin promesa de diploma técnico ni reconocimiento que no existe.',
  ],
  'HENIZA EDUCA · uma filha da HENIZA Holding · educa.heniza.com': [
    'HENIZA EDUCA · a HENIZA Holding daughter · educa.heniza.com',
    'HENIZA EDUCA · una filial de HENIZA Holding · educa.heniza.com',
  ],

  // Parceiro
  'PILOTO FUNDADOR • INTERESSE DE PARCERIA': ['FOUNDING PILOT • PARTNER INTEREST', 'PILOTO FUNDADOR • INTERÉS DE ALIANZA'],
  'Programa de Parceiros OficIA': ['OficIA Partner Program', 'Programa de Socios OficIA'],
  'Conecte sua oficina mecânica ou funilaria ao OficIA e organize diagnóstico, orçamento e entrega com laudo técnico e prova registrada (medição, foto ou teste).': [
    'Connect your mechanical workshop or body shop to OficIA and organize diagnosis, quoting and delivery with a technical report and recorded proof (measurement, photo or test).',
    'Conecte su taller mecánico o chapistería a OficIA y organice diagnóstico, presupuesto y entrega con informe técnico y prueba registrada (medición, foto o prueba).',
  ],
  'Laudo com prova registrada': ['Report with recorded proof', 'Informe con prueba registrada'],
  'Emita laudo técnico gerado pela sua oficina, com medição, foto ou teste registrados junto ao diagnóstico — sem chancela de terceiros.': [
    'Issue a technical report generated by your workshop, with measurement, photo or test recorded alongside the diagnosis — no third-party endorsement.',
    'Emita un informe técnico generado por su taller, con medición, foto o prueba registrados junto al diagnóstico, sin aval de terceros.',
  ],
  'Suporte para Carros Elétricos': ['Support for Electric Cars', 'Soporte para Coches Eléctricos'],
  'Treinamento e procedimentos de segurança para reparo em modelos híbridos e 100% elétricos (BYD, GWM, etc).': [
    'Training and safety procedures for repairing hybrid and 100% electric models (BYD, GWM, etc.).',
    'Entrenamiento y procedimientos de seguridad para reparación en modelos híbridos y 100% eléctricos (BYD, GWM, etc.).',
  ],
  'Cotação de peças na OS': ['Parts quoting on the work order', 'Cotización de piezas en la orden'],
  'Cadastre seus fornecedores e cote peças pelo fluxo da oficina, com preço e prazo registrados na OS.': [
    'Register your suppliers and quote parts through the workshop flow, with price and lead time recorded on the work order.',
    'Registre a sus proveedores y cotice piezas por el flujo del taller, con precio y plazo registrados en la orden.',
  ],
  'Solicitação de Parceria Recebida!': ['Partnership Request Received!', '¡Solicitud de Alianza Recibida!'],
  'Obrigado por manifestar interesse no piloto fundador do OficIA. Nossa equipe entrará em contato via WhatsApp/Telefone.': [
    'Thank you for your interest in the OficIA founding pilot. Our team will contact you via WhatsApp/Phone.',
    'Gracias por manifestar interés en el piloto fundador de OficIA. Nuestro equipo se pondrá en contacto vía WhatsApp/Teléfono.',
  ],
  'Enviar nova solicitação': ['Send a new request', 'Enviar nueva solicitud'],
  'Formulário de Interesse de Parceiro': ['Partner Interest Form', 'Formulario de Interés de Socio'],
  'Preencha os dados abaixo para manifestar interesse no piloto fundador do OficIA.': [
    'Fill in the details below to express interest in the OficIA founding pilot.',
    'Complete los datos abajo para manifestar interés en el piloto fundador de OficIA.',
  ],
  'Nome da Oficina / Empresa *': ['Workshop / Company Name *', 'Nombre del Taller / Empresa *'],
  'Responsável Técnico / Contato *': ['Technical Lead / Contact *', 'Responsable Técnico / Contacto *'],
  'Telefone / WhatsApp *': ['Phone / WhatsApp *', 'Teléfono / WhatsApp *'],
  'Cidade e Estado (UF)': ['City and State', 'Ciudad y Estado'],
  'Segmento de Atuação': ['Business Segment', 'Segmento de Actuación'],
  'Oficina Mecânica Multimarcas': ['Multi-brand Mechanical Workshop', 'Taller Mecánico Multimarca'],
  'Autoelétrica e Eletrônica Embarcada': ['Auto Electrical and Embedded Electronics', 'Autoeléctrica y Electrónica Embarcada'],
  'Especializada em Veículos Elétricos e Híbridos': ['Specialized in Electric and Hybrid Vehicles', 'Especializada en Vehículos Eléctricos e Híbridos'],
  'Funilaria e Pintura Express': ['Express Bodywork and Painting', 'Chapistería y Pintura Exprés'],
  'Distribuidora de Peças Automotivas': ['Automotive Parts Distributor', 'Distribuidora de Piezas Automotrices'],
  'Mensagem Adicional (Opcional)': ['Additional Message (Optional)', 'Mensaje Adicional (Opcional)'],
  'Email direto:': ['Direct email:', 'Email directo:'],
  'Enviar Solicitação de Parceria': ['Send Partnership Request', 'Enviar Solicitud de Alianza'],

  // Instruções
  'MANUAL OPERACIONAL OFICIAL': ['OFFICIAL OPERATING MANUAL', 'MANUAL OPERATIVO OFICIAL'],
  'Instruções de Uso — Sistema OficIA': ['Instructions for Use — OficIA System', 'Instrucciones de Uso — Sistema OficIA'],
  'Passo a passo simples e direto para realizar diagnósticos precisos e emitir laudos técnicos.': [
    'Simple, direct step by step to perform accurate diagnoses and issue technical reports.',
    'Paso a paso simple y directo para realizar diagnósticos precisos y emitir informes técnicos.',
  ],
  'Ir para Diagnóstico': ['Go to Diagnosis', 'Ir a Diagnóstico'],
  'Preencha os dados do veículo': ['Fill in the vehicle details', 'Complete los datos del vehículo'],
  'No topo do console de diagnóstico, informe a': ['At the top of the diagnosis console, enter the', 'En la parte superior de la consola de diagnóstico, informe la'],
  'Placa': ['License plate', 'Patente'],
  '(padrão Mercosul ou antigo) e o': ['(Mercosur or old format) and the', '(formato Mercosur o antiguo) y el'],
  'Chassi (VIN com 17 dígitos)': ['Chassis (17-digit VIN)', 'Chasis (VIN de 17 dígitos)'],
  '. Selecione a': ['. Select the', '. Seleccione la'],
  'Montadora': ['Automaker', 'Fabricante'],
  'e o': ['and the', 'y el'],
  'Modelo': ['Model', 'Modelo'],
  '💡 Dica: O sistema decodifica automaticamente o ano, país de fabricação e planta através do Chassi (VIN).': [
    '💡 Tip: The system automatically decodes the year, country of manufacture and plant from the Chassis (VIN).',
    '💡 Consejo: El sistema decodifica automáticamente el año, país de fabricación y planta a través del Chasis (VIN).',
  ],
  'Descreva os sintomas ou anexe mídia': ['Describe the symptoms or attach media', 'Describa los síntomas o adjunte medios'],
  'Relate os sintomas percebidos (ex: falha ao acelerar, luz de injeção acesa, barulho metálico). Você pode:': [
    'Report the perceived symptoms (e.g., hesitation when accelerating, check-engine light on, metallic noise). You can:',
    'Relate los síntomas percibidos (ej.: falla al acelerar, luz de inyección encendida, ruido metálico). Usted puede:',
  ],
  'Digitar livremente ou ditar por voz pelo microfone.': [
    'Type freely or dictate by voice through the microphone.',
    'Escribir libremente o dictar por voz por el micrófono.',
  ],
  'Gravar áudio do motor em funcionamento para análise acústica de ruídos.': [
    'Record audio of the running engine for acoustic noise analysis.',
    'Grabar audio del motor en funcionamiento para análisis acústico de ruidos.',
  ],
  'Anexar fotos ou vídeos curtos de componentes vazando, desgastados ou do painel.': [
    'Attach photos or short videos of leaking or worn components, or of the dashboard.',
    'Adjuntar fotos o videos cortos de componentes con fugas, desgastados o del tablero.',
  ],
  'Fechar o diagnóstico e o orçamento': ['Close the diagnosis and the estimate', 'Cerrar el diagnóstico y el presupuesto'],
  'Toque no botão verde. O sistema cruza sintoma, código, foto, áudio, histórico do carro e dados do scanner para montar a ordem de serviço.': [
    'Tap the green button. The system cross-checks symptom, code, photo, audio, car history and scanner data to build the service order.',
    'Toque el botón verde. El sistema cruza síntoma, código, foto, audio, historial del coche y datos del escáner para armar la orden de servicio.',
  ],
  '📋 Sai pronto: causa provável, o que medir para confirmar, peças e mão de obra, tempo de serviço, risco de rodar assim e texto para o cliente aprovar.': [
    '📋 It comes out ready: probable cause, what to measure to confirm, parts and labor, service time, risk of driving like this and text for the customer to approve.',
    '📋 Sale listo: causa probable, qué medir para confirmar, piezas y mano de obra, tiempo de servicio, riesgo de circular así y texto para que el cliente apruebe.',
  ],
  'Veículos Elétricos (EV) & Frotas de Locadoras': ['Electric Vehicles (EV) & Rental Fleets', 'Vehículos Eléctricos (EV) y Flotas de Alquiler'],
  'Para veículos elétricos (BYD, GWM, Volvo, etc.) ou frotas de locadoras (Polo Track, Onix):': [
    'For electric vehicles (BYD, GWM, Volvo, etc.) or rental fleets (Polo Track, Onix):',
    'Para vehículos eléctricos (BYD, GWM, Volvo, etc.) o flotas de alquiler (Polo Track, Onix):',
  ],
  'Diagnóstico EV sem scanner:': ['EV diagnosis without scanner:', 'Diagnóstico EV sin escáner:'],
  'acesse os menus de engenharia na multimídia e verifique o isolamento com megômetro a 500V antes de manusear a trava de serviço (MSD).': [
    'access the engineering menus on the multimedia system and check insulation with a 500V megohmmeter before handling the service disconnect (MSD).',
    'acceda a los menús de ingeniería en la multimedia y verifique el aislamiento con megóhmetro a 500V antes de manipular la traba de servicio (MSD).',
  ],
  'Frotas:': ['Fleets:', 'Flotas:'],
  'use os presets rápidos e gere checklists preventivos específicos para locadoras e devoluções.': [
    'use the quick presets and generate preventive checklists specific to rentals and returns.',
    'use los presets rápidos y genere checklists preventivos específicos para alquileres y devoluciones.',
  ],
  'Iniciar Diagnóstico Agora': ['Start Diagnosis Now', 'Iniciar Diagnóstico Ahora'],

  // Modal de autenticação
  'OficIA — plataforma para oficinas': ['OficIA — platform for workshops', 'OficIA — plataforma para talleres'],
  'Recepção, diagnóstico, orçamento e entrega da sua oficina, cada setor com seu login. Para acessar': [
    'Reception, diagnosis, estimate and delivery for your workshop, each department with its own login. To access',
    'Recepción, diagnóstico, presupuesto y entrega de su taller, cada sector con su login. Para acceder',
  ],
  ', entre com o usuário da sua oficina.': [', sign in with your workshop user.', ', entre con el usuario de su taller.'],
  'Tenho convite': ['I have an invite', 'Tengo invitación'],
  'O gestor da sua oficina te convidou para um setor. Usa o código aqui, cria seu login e você cai direto na sua tela.': [
    'Your workshop manager invited you to a department. Use the code here, create your login and you land right on your screen.',
    'El gestor de su taller lo invitó a un sector. Use el código aquí, cree su login y cae directo en su pantalla.',
  ],
  'E-mail de acesso': ['Access email', 'Email de acceso'],
  'Senha': ['Password', 'Contraseña'],
  'Entrando…': ['Signing in…', 'Entrando…'],
  'Sua oficina ainda não está no OficIA?': ['Is your workshop not on OficIA yet?', '¿Su taller aún no está en OficIA?'],
  'O cadastro pede o código de convite enviado pela HENIZA.': [
    'Registration asks for the invite code sent by HENIZA.',
    'El registro pide el código de invitación enviado por HENIZA.',
  ],
  'Com o': ['With the', 'Con el'],
  'código de convite da HENIZA': ['HENIZA invite code', 'código de invitación de HENIZA'],
  'você cadastra a oficina e o gestor agora. Depois é só entrar e montar os logins de cada setor.': [
    'you register the workshop and the manager now. Then just sign in and set up each department’s logins.',
    'usted registra el taller y el gestor ahora. Después es solo entrar y armar los logins de cada sector.',
  ],
  'Código de convite da HENIZA *': ['HENIZA invite code *', 'Código de invitación de HENIZA *'],
  'Dados da oficina': ['Workshop details', 'Datos del taller'],
  'Gestor da oficina (quem entra primeiro)': ['Workshop manager (who signs in first)', 'Gestor del taller (quien entra primero)'],
  'Cadastrando oficina…': ['Registering workshop…', 'Registrando taller…'],
  'Cadastrar oficina e entrar': ['Register workshop and sign in', 'Registrar taller y entrar'],
  'Cada oficina vê só a própria operação.': ['Each workshop sees only its own operation.', 'Cada taller ve solo su propia operación.'],
  'Cole ou digite o código recebido': ['Paste or type the code received', 'Pegue o escriba el código recibido'],

  // Modal de instalação
  'Como Instalar o OficIA no Smartphone': ['How to Install OficIA on Your Smartphone', 'Cómo Instalar OficIA en el Smartphone'],
  'PWA Nativo': ['Native PWA', 'PWA Nativo'],
  'Acesse como aplicativo direto na tela inicial sem precisar de lojas de apps.': [
    'Access it as an app right from the home screen, no app stores needed.',
    'Acceda como aplicación directo en la pantalla inicial sin necesidad de tiendas de apps.',
  ],
  'Link do Sistema para os Mecânicos:': ['System Link for Mechanics:', 'Enlace del Sistema para los Mecánicos:'],
  'Copiado!': ['Copied!', '¡Copiado!'],
  'Copiar Link': ['Copy Link', 'Copiar Enlace'],
  'Abrir': ['Open', 'Abrir'],
  'Passo a Passo no Android (Google Chrome)': ['Step by Step on Android (Google Chrome)', 'Paso a Paso en Android (Google Chrome)'],
  'Passo 1: Abrir': ['Step 1: Open', 'Paso 1: Abrir'],
  'Abra o navegador': ['Open the browser', 'Abra el navegador'],
  'no celular e acesse o link enviado ou aponte a câmera para o': [
    'on your phone and open the link sent, or point the camera at the',
    'en el celular y acceda al enlace enviado o apunte la cámara al',
  ],
  'Passo 2: Menu': ['Step 2: Menu', 'Paso 2: Menú'],
  'Toque no botão de': ['Tap the', 'Toque el botón de'],
  '3 pontinhos (⋮)': ['3 dots (⋮)', '3 puntitos (⋮)'],
  'no canto superior direito da tela do Chrome.': [
    'in the top right corner of the Chrome screen.',
    'en la esquina superior derecha de la pantalla de Chrome.',
  ],
  'Passo 3: Instalar': ['Step 3: Install', 'Paso 3: Instalar'],
  'Selecione': ['Select', 'Seleccione'],
  '"Instalar aplicativo"': ['"Install app"', '"Instalar aplicación"'],
  'ou': ['or', 'o'],
  '"Adicionar à tela inicial"': ['"Add to home screen"', '"Agregar a la pantalla inicial"'],
  'e confirme.': ['and confirm.', 'y confirme.'],
  'Resultado no Celular:': ['Result on the Phone:', 'Resultado en el Celular:'],
  'O ícone oficial do': ['The official icon of', 'El ícono oficial de'],
  'ficará na área de trabalho do smartphone. Ao clicar nele, o sistema abre em': [
    'will stay on the smartphone home screen. Tapping it, the system opens in',
    'quedará en la pantalla del smartphone. Al tocarlo, el sistema abre en',
  ],
  'tela cheia (sem barra de URL do navegador)': [
    'full screen (no browser URL bar)',
    'pantalla completa (sin barra de URL del navegador)',
  ],
  ', funcionando com desempenho ultra rápido como um app nativo.': [
    ', running ultra fast like a native app.',
    ', funcionando con desempeño ultra rápido como una app nativa.',
  ],
  'Passo a Passo no iPhone (Navegador Safari)': ['Step by Step on iPhone (Safari Browser)', 'Paso a Paso en iPhone (Navegador Safari)'],
  'Passo 1: Safari': ['Step 1: Safari', 'Paso 1: Safari'],
  'Abra o link obrigatoriamente no navegador oficial da Apple (': [
    'Open the link necessarily in Apple’s official browser (',
    'Abra el enlace obligatoriamente en el navegador oficial de Apple (',
  ],
  'Passo 2: Compartilhar': ['Step 2: Share', 'Paso 2: Compartir'],
  'Toque no botão central de': ['Tap the central', 'Toque el botón central de'],
  'Compartilhar': ['Share', 'Compartir'],
  '(ícone do quadrado com a seta para cima': ['(square icon with the arrow pointing up', '(ícono del cuadrado con la flecha hacia arriba'],
  'no rodapé).': ['at the bottom).', 'en el pie).'],
  'Passo 3: Adicionar': ['Step 3: Add', 'Paso 3: Agregar'],
  'Role a lista para baixo e toque em': ['Scroll the list down and tap', 'Desplace la lista hacia abajo y toque'],
  '"Adicionar à Tela de Início"': ['"Add to Home Screen"', '"Agregar a la Pantalla de Inicio"'],
  '. Depois toque em': ['. Then tap', '. Después toque'],
  'Adicionar': ['Add', 'Agregar'],
  'Experiência no iOS:': ['iOS Experience:', 'Experiencia en iOS:'],
  'O ícone do OficIA aparecerá junto aos seus outros aplicativos. Ele aproveita a tela completa do iPhone com transições fluidas e acesso instantâneo.': [
    'The OficIA icon will appear alongside your other apps. It uses the iPhone’s full screen with fluid transitions and instant access.',
    'El ícono de OficIA aparecerá junto a sus otras aplicaciones. Aprovecha la pantalla completa del iPhone con transiciones fluidas y acceso instantáneo.',
  ],
  'Aponte a Câmera do Smartphone para o QR Code': ['Point the Smartphone Camera at the QR Code', 'Apunte la Cámara del Smartphone al Código QR'],
  'Qualquer smartphone Android ou iPhone com leitor de QR Code na câmera abrirá o OficIA imediatamente.': [
    'Any Android or iPhone smartphone with a QR Code reader in the camera will open OficIA immediately.',
    'Cualquier smartphone Android o iPhone con lector de QR en la cámara abrirá OficIA inmediatamente.',
  ],
  'Escaneie e faça login com seu e-mail de administrador ou técnico.': [
    'Scan and sign in with your administrator or technician email.',
    'Escanee e inicie sesión con su email de administrador o técnico.',
  ],
  'Funciona Online & Offline na oficina': ['Works Online & Offline in the workshop', 'Funciona Online y Offline en el taller'],
  'Login seguro com autorização prévia': ['Secure login with prior authorization', 'Login seguro con autorización previa'],
  'Sem custo de download ou lojas de apps': ['No download cost or app stores', 'Sin costo de descarga ni tiendas de apps'],
  'Entendido': ['Got it', 'Entendido'],

  // Painel admin
  'Painel do Administrador • Pedidos de Acesso': ['Administrator Panel • Access Requests', 'Panel del Administrador • Solicitudes de Acceso'],
  'Administrador:': ['Administrator:', 'Administrador:'],
  'Pendentes': ['Pending', 'Pendientes'],
  'Autorizados': ['Authorized', 'Autorizados'],
  'Todos': ['All', 'Todos'],
  'Nenhum pedido encontrado nesta categoria.': ['No requests found in this category.', 'Ninguna solicitud encontrada en esta categoría.'],
  'Quando novos técnicos ou mecânicos se cadastrarem, o pedido aparecerá aqui para sua autorização.': [
    'When new technicians or mechanics register, the request will appear here for your authorization.',
    'Cuando nuevos técnicos o mecánicos se registren, la solicitud aparecerá aquí para su autorización.',
  ],
  'Aguardando Autorização': ['Awaiting Authorization', 'Esperando Autorización'],
  'Acesso Autorizado': ['Access Authorized', 'Acceso Autorizado'],
  'Recusado': ['Refused', 'Rechazado'],
  'Autorizar Acesso': ['Authorize Access', 'Autorizar Acceso'],
  'Recusar': ['Refuse', 'Rechazar'],
  'Suspender Acesso': ['Suspend Access', 'Suspender Acceso'],
  'Reativar & Autorizar': ['Reactivate & Authorize', 'Reactivar y Autorizar'],
  'Os técnicos autorizados recebem liberação imediata para login com sua senha.': [
    'Authorized technicians get immediate release to sign in with their password.',
    'Los técnicos autorizados reciben liberación inmediata para iniciar sesión con su contraseña.',
  ],
  'Atualizar lista': ['Refresh list', 'Actualizar lista'],
  'Buscar por nome ou oficina...': ['Search by name or workshop...', 'Buscar por nombre o taller...'],
  'Excluir do sistema': ['Delete from the system', 'Excluir del sistema'],

  // Títulos de página e relatório impresso
  'HENIZA Holding — Tech, Cult, Art, SANTÉ e EDUCA': [
    'HENIZA Holding — Tech, Cult, Art, SANTÉ and EDUCA',
    'HENIZA Holding — Tech, Cult, Art, SANTÉ y EDUCA',
  ],
  'HENIZA TECH — plataforma de tecnologia da HENIZA': [
    'HENIZA TECH — HENIZA’s technology platform',
    'HENIZA TECH — plataforma de tecnología de HENIZA',
  ],
  'HENIZA Cult — Conteúdo que conecta': ['HENIZA Cult — Content that connects', 'HENIZA Cult — Contenido que conecta'],
  'HENIZA Art — Expressão que transforma, em desenvolvimento': [
    'HENIZA Art — Expression that transforms, in development',
    'HENIZA Art — Expresión que transforma, en desarrollo',
  ],
  'HENIZA Santé — Sistema para clínicas e consultórios': ['HENIZA Santé — System for clinics and practices', 'HENIZA Santé — Sistema para clínicas y consultorios'],
  'OficIA — Oficina por setores': ['OficIA — Workshop by departments', 'OficIA — Taller por sectores'],
  'OficIA™ — Laudo Técnico Automotivo': ['OficIA™ — Automotive Technical Report', 'OficIA™ — Informe Técnico Automotriz'],
  'Diagnóstico Assistido por IA & Manuais Mundiais de Serviço': [
    'AI-Assisted Diagnosis & Worldwide Service Manuals',
    'Diagnóstico Asistido por IA y Manuales Mundiales de Servicio',
  ],
  'Data de Emissão:': ['Issue Date:', 'Fecha de Emisión:'],
  'Laudo técnico gerado pela oficina, com prova registrada (medição, foto ou teste).': [
    'Technical report generated by the workshop, with recorded proof (measurement, photo or test).',
    'Informe técnico generado por el taller, con prueba registrada (medición, foto o prueba).',
  ],
  '(Holding HENIZA)': ['(HENIZA Holding)', '(Holding HENIZA)'],
};

const ALL: Record<string, [string, string]> = { ...DICT, ...DICT2, ...DICT3 };

/** Frases dinâmicas comuns (com número/nome no meio). */
const PATTERNS: { re: RegExp; en: string; es: string }[] = [
  { re: /^Capa do álbum (.+)$/, en: 'Album cover $1', es: 'Portada del álbum $1' },
  { re: /^Capa do livro (.+)$/, en: 'Book cover $1', es: 'Portada del libro $1' },
  { re: /^Álbum • (\d{4}) • Spotify$/, en: 'Album • $1 • Spotify', es: 'Álbum • $1 • Spotify' },
];

export function translateString(original: string, lang: HenizaLang): string {
  if (lang === 'pt') return original;
  const trimmed = original.trim();
  if (!trimmed) return original;
  const idx = lang === 'en' ? 0 : 1;
  const hit = ALL[trimmed];
  let translated: string | null = hit ? hit[idx] : null;
  if (!translated) {
    for (const p of PATTERNS) {
      if (p.re.test(trimmed)) {
        translated = trimmed.replace(p.re, lang === 'en' ? p.en : p.es);
        break;
      }
    }
  }
  if (!translated || translated === trimmed) return original;
  const lead = original.match(/^\s*/)?.[0] ?? '';
  const trail = original.match(/\s*$/)?.[0] ?? '';
  return `${lead}${translated}${trail}`;
}

const originalText = new WeakMap<Text, { original: string; applied: string }>();
const originalAttr = new WeakMap<Element, Map<string, { original: string; applied: string }>>();
const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT']);

function isSkipped(node: Node): boolean {
  let el: Element | null = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  while (el) {
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.classList?.contains('notranslate') || el.getAttribute?.('translate') === 'no') return true;
    if ((el as HTMLElement).dataset?.noTranslate !== undefined) return true;
    el = el.parentElement;
  }
  return false;
}

function applyTo(root: ParentNode, lang: HenizaLang) {
  const walker = document.createTreeWalker(root as Node, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  let current: Node | null;
  while ((current = walker.nextNode())) texts.push(current as Text);
  for (const node of texts) {
    if (isSkipped(node)) continue;
    const currentValue = node.nodeValue ?? '';
    let saved = originalText.get(node);
    if (!saved) {
      // Primeira visita: o texto ainda está em português.
      saved = { original: currentValue, applied: currentValue };
      originalText.set(node, saved);
    } else if (currentValue !== saved.applied && currentValue !== saved.original) {
      // O React trocou o texto por um novo em português: adota o novo.
      // (Texto igual ao último aplicado é tradução nossa, não original.)
      saved.original = currentValue;
    }
    const next = translateString(saved.original, lang);
    saved.applied = next;
    if (node.nodeValue !== next) node.nodeValue = next;
  }

  const elements = (root as Element).querySelectorAll
    ? (root as Element).querySelectorAll('*')
    : [];
  elements.forEach((el) => {
    if (isSkipped(el)) return;
    for (const attr of ATTRS) {
      const value = el.getAttribute(attr);
      if (!value) continue;
      let saved = originalAttr.get(el);
      if (!saved) {
        saved = new Map();
        originalAttr.set(el, saved);
      }
      let entry = saved.get(attr);
      if (!entry) {
        entry = { original: value, applied: value };
        saved.set(attr, entry);
      } else if (value !== entry.applied && value !== entry.original) {
        entry.original = value;
      }
      const next = translateString(entry.original, lang);
      entry.applied = next;
      if (value !== next) el.setAttribute(attr, next);
    }
  });
}

/**
 * Aplica o idioma à tela inteira e mantém aplicado quando a tela
 * muda (troca de página, modal, lista). Devolve função de limpeza.
 */
export function applyLanguage(lang: HenizaLang): () => void {
  if (typeof document === 'undefined') return () => {};
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
  // PT é o idioma nativo: zero varredura, zero observer no celular.
  if (lang === 'pt') return () => {};
  let applying = false;
  let scheduled = false;
  const run = () => {
    if (applying) return;
    applying = true;
    try {
      applyTo(document.body, lang);
      if (document.title) {
        const translatedTitle = translateString(document.title, lang);
        if (translatedTitle !== document.title) document.title = translatedTitle;
      }
    } finally {
      applying = false;
    }
  };
  run();
  const observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; run(); });
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRS,
  });
  return () => observer.disconnect();
}
