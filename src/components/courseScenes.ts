/**
 * Cenas da Universidade OficIA: arte técnica própria (render 3D
 * gerado para a HENIZA, sem imagem de terceiros) com pontos
 * tocáveis identificando peças e locais. x/y em % da arte.
 */
export type ScenePart = {
  name: string; where: string; fn: string; difficulty: string; tip: string;
  x: number; y: number;
};
export type CourseScene = { title: string; subtitle: string; image: string; parts: ScenePart[] };

export const COURSE_SCENES: Record<string, CourseScene> = {
  motor: {
    title: 'Cofre do motor — elétrica e injeção',
    subtitle: 'Toque nos pontos para identificar peça, local, dificuldade e dica.',
    image: '/cursos/motor.svg',
    parts: [
      { name: 'Bateria', where: 'Cofre do motor, lateral', fn: 'Fonte de energia e referência de tensão', difficulty: 'Borne oxidado rouba tensão e imita defeito maior', tip: 'Meça no borne, não no terminal solto', x: 17, y: 42 },
      { name: 'Alternador', where: 'Frente do motor, acionado por correia', fn: 'Carrega a bateria com motor ligado', difficulty: 'Condenado sem medir queda de tensão no cabo', tip: '12,1V carregando pede medição do caminho antes da troca', x: 40, y: 60 },
      { name: 'Caixa de fusíveis e relés', where: 'Cofre do motor ou sob o painel', fn: 'Protege e comanda circuitos', difficulty: 'Relé com contato queimado falha intermitente', tip: 'Troque relé por outro igual para testar, registrando', x: 17, y: 63 },
      { name: 'Módulo de injeção (ECU)', where: 'Cofre do motor ou cabine', fn: 'Comanda injeção, ignição e atuadores', difficulty: 'Condenado sem conferir alimentação e massa', tip: 'ECU sem massa boa imita defeito de sensor', x: 34, y: 29 },
      { name: 'Sensor de rotação', where: 'Bloco/câmbio, perto da roda fônica', fn: 'Informa rotação e posição do virabrequim', difficulty: 'Chicote roçando corta o sinal com vibração', tip: 'Movimente o chicote com motor ligado e observe', x: 53, y: 84 },
      { name: 'Bobina e velas', where: 'Cabeçote do motor', fn: 'Geram a faísca da combustão', difficulty: 'Falha de ignição imita defeito de injeção', tip: 'Código de falha de cilindro pede teste de ignição e compressão', x: 56, y: 31 },
      { name: 'Massa do motor', where: 'Cabo entre motor e carroceria/bateria', fn: 'Retorno de corrente de todo o sistema', difficulty: 'Massa ruim causa sintomas elétricos variados', tip: 'Meça queda de tensão no retorno, não só no positivo', x: 20, y: 84 },
      { name: 'Conector do chicote', where: 'Ao longo do chicote do motor', fn: 'Liga sensores e atuadores ao módulo', difficulty: 'Pino recuado ou oxidado corta sinal', tip: 'Puxe fio a fio com leveza para revelar pino solto', x: 24, y: 67 },
    ],
  },
  freio: {
    title: 'Roda e freio — vista do conjunto',
    subtitle: 'Toque nos pontos para identificar peça, local, dificuldade e dica.',
    image: '/cursos/freio.svg',
    parts: [
      { name: 'Disco de freio', where: 'No cubo da roda, gira com ela', fn: 'Superfície de atrito da frenagem', difficulty: 'Empeno/variação causa vibração no pedal', tip: 'Meça espessura e compare ao mínimo do manual', x: 47, y: 28 },
      { name: 'Pastilha', where: 'Dentro da pinça, dos dois lados do disco', fn: 'Material de atrito que aperta o disco', difficulty: 'Trocada sem medir e sem foto da prova', tip: 'Foto com paquímetro é a prova para o cliente', x: 70, y: 50 },
      { name: 'Pinça', where: 'Sobre o disco, fixa na manga de eixo', fn: 'Aperta as pastilhas contra o disco', difficulty: 'Pino deslizante travado desgasta irregular', tip: 'Pino limpo e lubrificado evita retorno', x: 78, y: 48 },
      { name: 'Mangueira flexível', where: 'Entre tubo rígido e pinça', fn: 'Leva fluido sob pressão à roda', difficulty: 'Ressecada/trincada é risco de segurança', tip: 'Inspecione com roda esterçada, dos dois lados', x: 68, y: 15 },
      { name: 'Cilindro mestre e reservatório', where: 'Parede corta-fogo, cofre do motor', fn: 'Gera pressão e guarda o fluido', difficulty: 'Nível baixo escondendo vazamento', tip: 'Descubra por que baixou antes de completar', x: 11, y: 20 },
      { name: 'Sensor ABS', where: 'Na manga de eixo, lendo a roda fônica', fn: 'Informa velocidade da roda ao ABS', difficulty: 'Sujeira/folga gera código intermitente', tip: 'Limpe e confira fixação antes de condenar', x: 81, y: 72 },
      { name: 'Cubo e rolamento', where: 'Centro da roda', fn: 'Gira a roda e sustenta o disco', difficulty: 'Cubo sujo/empenado causa vibração pós-troca', tip: 'Limpe o cubo antes de montar disco novo', x: 59, y: 54 },
    ],
  },
  suspensao: {
    title: 'Suspensão e direção — canto da roda',
    subtitle: 'Toque nos pontos para identificar peça, local, dificuldade e dica.',
    image: '/cursos/suspensao.svg',
    parts: [
      { name: 'Amortecedor', where: 'Entre manga de eixo e carroceria', fn: 'Controla o movimento da mola', difficulty: 'Avaliado só pelo teste de balanço', tip: 'Vazamento, rua e coxins entram na avaliação', x: 43, y: 48 },
      { name: 'Mola', where: 'Ao redor ou ao lado do amortecedor', fn: 'Sustenta o peso e absorve impacto', difficulty: 'Quebrada na ponta passa despercebida', tip: 'Inspecione as extremidades da mola', x: 46, y: 27 },
      { name: 'Coxim e batente', where: 'Topo do amortecedor, na carroceria', fn: 'Isola ruído e limita curso', difficulty: 'Coxim morto faz ruído ao esterçar parado', tip: 'Ruído no esterço parado olha coxim primeiro', x: 48, y: 8 },
      { name: 'Bandeja e buchas', where: 'Embaixo, ligando roda ao subchassi', fn: 'Guia a roda e absorve vibração', difficulty: 'Bucha trincada condenada sem demonstração', tip: 'Alavanca + vídeo da folga é a prova', x: 47, y: 87 },
      { name: 'Pivô', where: 'Entre bandeja e manga de eixo', fn: 'Articulação que gira e sustenta', difficulty: 'Folga sem demonstração vira troca à toa', tip: 'Compare com o outro lado', x: 37, y: 79 },
      { name: 'Terminal de direção', where: 'Ponta da barra de direção, na manga', fn: 'Transmite o esterço à roda', difficulty: 'Folga aqui muda alinhamento e come pneu', tip: 'Depois de trocar, geometria conferida', x: 65, y: 68 },
      { name: 'Bieleta', where: 'Ligando barra estabilizadora ao amortecedor/bandeja', fn: 'Transmite força da estabilizadora', difficulty: 'Ruído em lombada é clássico de bieleta', tip: 'Reproduza em lombada antes de levantar', x: 61, y: 37 },
      { name: 'Caixa de direção', where: 'Subchassi, atrás do motor', fn: 'Transforma giro do volante em esterço', difficulty: 'Elétrica condenada sem olhar alimentação', tip: 'Código, alimentação e massa antes da caixa', x: 74, y: 50 },
    ],
  },
  bancada: {
    title: 'Bancada da prova — peça, medição e destino',
    subtitle: 'Toque nos pontos para identificar cada etapa da prova da peça.',
    image: '/cursos/bancada.svg',
    parts: [
      { name: 'Peça suspeita', where: 'No carro, ainda instalada', fn: 'Nasce suspeita em todo orçamento', difficulty: 'Orçada como condenada sem prova', tip: 'Suspeita se escreve suspeita', x: 21, y: 65 },
      { name: 'Multímetro / medição', where: 'Na bancada e no carro', fn: 'Mede tensão, resistência e sinal', difficulty: 'Medição sem esperado do manual não prova', tip: 'Anote medido × esperado lado a lado', x: 50, y: 56 },
      { name: 'Foto da prova', where: 'Celular do mecânico', fn: 'Registra dano, medição e peça velha', difficulty: 'Foto sem contexto não convence', tip: 'Medição e peça no mesmo enquadramento', x: 78, y: 58 },
      { name: 'Etiqueta PV', where: 'Na peça velha retirada', fn: 'Rastreia a peça até a baixa', difficulty: 'Etiquetar só no fim do dia mistura peças', tip: 'Etiqueta na hora da retirada', x: 36, y: 80 },
      { name: 'Casco / crédito', where: 'Fornecedor ou remanufaturador', fn: 'Peça velha com valor de retorno', difficulty: 'Prometer crédito estimado ao cliente', tip: 'Só abate depois de confirmado', x: 91, y: 82 },
      { name: 'Link do cliente', where: 'Celular do cliente', fn: 'Mostra prova, preço e aprovação', difficulty: 'Link sem prova gera ligação desconfiada', tip: 'Prova anexada aprova sem telefonema', x: 78, y: 80 },
      { name: 'Placar de acerto', where: 'Painel da oficina no OficIA', fn: 'Mostra prova que resolveu e retornos', difficulty: 'Esconder retorno e não aprender', tip: 'Placar honesto vende e treina', x: 79, y: 31 },
    ],
  },
  recepcao: {
    title: 'Recepção — entrada do carro e vídeo',
    subtitle: 'Toque nos pontos para identificar cada etapa da recepção.',
    image: '/cursos/recepcao.svg',
    parts: [
      { name: 'Placa', where: 'Frente e traseira do carro', fn: 'Identifica e busca dados do veículo', difficulty: 'Foto tremida lê placa errada', tip: 'Confira a leitura antes de buscar dados', x: 19, y: 72 },
      { name: 'Painel / KM', where: 'Quadro de instrumentos', fn: 'Registra quilometragem de entrada', difficulty: 'KM anotado de memória gera discussão', tip: 'Foto do painel na entrada', x: 47, y: 36 },
      { name: 'Fotos guiadas', where: 'Frente, trás, lados e interior', fn: 'Registram estado e avarias anteriores', difficulty: 'Foto faltando vira discussão de avaria', tip: 'Mesma ordem sempre: frente, trás, lados, painel', x: 63, y: 55 },
      { name: 'Checklist de entrada', where: 'Celular da recepção', fn: 'Combustível, itens, estado geral', difficulty: 'Checklist pulado por pressa', tip: 'Um minuto de checklist economiza uma hora de discussão', x: 80, y: 85 },
      { name: 'Relato do cliente', where: 'Balcão / WhatsApp', fn: 'Condição do defeito para a triagem', difficulty: 'Relato vago: "tá fazendo barulho"', tip: 'Quando acontece, desde quando, o que já trocou?', x: 71, y: 90 },
      { name: 'Câmera / vídeo', where: 'Celular do mecânico', fn: 'Mostra a prova do serviço nas redes', difficulty: 'Gravar placa/rosto sem consentimento', tip: 'Consentimento primeiro, placa escondida', x: 88, y: 77 },
    ],
  },
};

export const sceneForCourse = (courseId: string): string =>
  courseId.startsWith('eletrica') || courseId.startsWith('diagnostico') ? 'motor'
  : courseId.startsWith('freios') ? 'freio'
  : courseId.startsWith('suspensao') ? 'suspensao'
  : courseId.startsWith('prova') ? 'bancada'
  : 'recepcao';
