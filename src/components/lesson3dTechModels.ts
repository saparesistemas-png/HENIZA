/**
 * Modelos 3D animados da HENIZA Tech (Onda 4 da reconstrução EDUCA):
 * rede neural em camadas de esferas ligadas por linhas, com pulso
 * atravessando e explosão por camada (iniciante, reusada maior no
 * intermediário com RAG/agente/API/custo) e arquitetura em camadas
 * empilhadas com raio-X (avançado). Arte 100% em código, custo zero.
 * Registrados no motor em Lesson3D.tsx; ligados às lições via
 * LESSON_EXTRA (api/_lib/courseCatalog.ts). Modelo didático: rede
 * de verdade tem milhões de parâmetros, não dezenas de esferas.
 */
import type {
  Lesson3DModel, Lesson3DPart, Lesson3DPartLabel, Lesson3DShape, V3,
} from './Lesson3D';

const L = (name: string, where: string, fn: string, difficulty: string, tip: string): Lesson3DPartLabel =>
  ({ name, where, fn, difficulty, tip });

const HINT = 'Arraste para girar, pinça para zoom, toque nos números. Separe as peças para explodir por camada.';
const NOTE_REDE = 'Modelo didático: a rede real tem milhões de parâmetros ajustados no treino, não dezenas de esferas.';
const NOTE_ARQ = 'Modelo didático de arquitetura: camadas e fronteiras, não o desenho de um sistema específico.';

/* ---------------- rede neural ----------------
 * Camadas de esferas (entrada → ocultas → saída) ligadas por linhas
 * (pesos). A animação pulsa camada a camada, da esquerda para a
 * direita, e esferas douradas atravessam a rede como o sinal.
 * Separar peças explode por camada ao longo do eixo x. */
type LayerSpec = { count: number; label: Lesson3DPartLabel; color: string };

function neuralParts(layers: LayerSpec[], extra: Lesson3DPart[] = []): Lesson3DPart[] {
  const xs = layers.map((_, i) => -1.55 + (3.1 * i) / Math.max(1, layers.length - 1));
  const pos = layers.map((layer, li) =>
    Array.from({ length: layer.count }, (_, i) => {
      const y = layer.count === 1 ? 0 : 0.95 - (1.9 * i) / (layer.count - 1);
      const z = Math.sin(i * 1.7 + li) * 0.16;
      return [xs[li], y, z] as V3;
    }));
  const connections: Lesson3DShape[] = [];
  for (let li = 0; li < layers.length - 1; li++) {
    for (const a of pos[li]) for (const b of pos[li + 1]) {
      connections.push({ k: 'line', a, b, r: 0.011 });
    }
  }
  const parts: Lesson3DPart[] = [
    {
      label: L('Conexões e pesos', 'Entre uma camada e a seguinte',
        'Cada linha carrega um peso ajustado no treino: é neles que o padrão aprendido mora',
        'Achar que o conhecimento está nas esferas, não nas ligações entre elas',
        'Abra o raio-X: as conexões somem e sobram só as camadas de esferas'),
      color: '#3f6212', shell: true, explode: [0, 0, -0.55], anchor: [0, 1.1, 0],
      shapes: connections,
    },
    ...layers.map((layer, li): Lesson3DPart => ({
      label: layer.label,
      color: layer.color,
      explode: [(li - (layers.length - 1) / 2) * 0.62, 0, 0],
      anchor: [xs[li], 1.08, 0],
      shapes: pos[li].map((c, i) => ({
        k: 'sphere' as const, c, r: 0.135,
        anim: {
          kind: 'move' as const, axis: 'z' as const, amp: 0.07, speed: 2.4,
          phase: li * 0.95 + i * 0.18, mode: 'pulse' as const,
        },
      })),
    })),
    {
      label: L('Pulso do sinal', 'Atravessando a rede, da entrada à saída',
        'O sinal entra, é transformado camada a camada e vira a resposta gerada',
        'Imaginar resposta pronta guardada, em vez de cálculo que atravessa a rede',
        'Acompanhe a esfera dourada: cada camada pulsa quando o sinal passa por ela'),
      color: '#ffc53d', explode: [0, 1.05, 0.35], anchor: [0, -1.16, 0.2],
      shapes: [-0.45, 0, 0.45].map((y, i) => ({
        k: 'sphere' as const, c: [0, y, 0.34] as V3, r: 0.075,
        anim: {
          kind: 'move' as const, axis: 'x' as const, amp: 1.55, speed: 1.35,
          phase: i * 0.85,
        },
      })),
    },
    ...extra,
  ];
  return parts;
}

const camadaEntrada = (fn: string): Lesson3DPartLabel => L(
  'Camada de entrada', 'Primeira coluna de esferas, à esquerda', fn,
  'Achar que a IA recebe o mundo como a gente percebe', 'Entrada é número: texto vira token, imagem vira pixel, som vira amostra');
const camadaOculta = (n: string, fn: string): Lesson3DPartLabel => L(
  `Camada oculta ${n}`, 'Colunas do meio da rede', fn,
  'Querer enxergar regra escrita onde só há padrão aprendido',
  'Separe as peças: cada camada transforma o sinal um pouco mais');
const camadaSaida = (fn: string): Lesson3DPartLabel => L(
  'Camada de saída', 'Última coluna, à direita', fn,
  'Confundir a saída mais provável com a verdade garantida',
  'Saída é probabilidade: confira fato importante fora da rede');

function neuralModel(
  key: string, title: string, layers: LayerSpec[], extra: Lesson3DPart[] = [],
): Lesson3DModel {
  return { key, title, hint: HINT, note: NOTE_REDE, parts: neuralParts(layers, extra) };
}

const VERDE = '#00e065'; const CIANO = '#00c2ff'; const VIOLETA = '#a78bfa';
const DOURADO = '#ffc53d'; const ROSA = '#f472b6'; const AZUL = '#38bdf8';

/* ---------------- arquitetura em camadas ----------------
 * Lajes empilhadas (interface → operação) dentro de uma casca que
 * some no raio-X, revelando o núcleo de cada camada. Separar peças
 * explode a pilha na vertical; o pulso sobe e desce atravessando
 * as fronteiras como uma requisição de verdade. */
type SlabSpec = { label: Lesson3DPartLabel; color: string; core: string };

function stackParts(slabs: SlabSpec[], extra: Lesson3DPart[] = []): Lesson3DPart[] {
  const ys = slabs.map((_, i) => 1.0 - (2.0 * i) / Math.max(1, slabs.length - 1));
  const parts: Lesson3DPart[] = [
    {
      color: '#134e4a', shell: true, explode: [0, 0, -0.9],
      shapes: [
        { k: 'box', c: [-1.24, 0, 0], s: [0.09, 2.5, 1.55] },
        { k: 'box', c: [1.24, 0, 0], s: [0.09, 2.5, 1.55] },
        { k: 'box', c: [0, 1.3, 0], s: [2.56, 0.09, 1.55] },
        { k: 'box', c: [0, -1.3, 0], s: [2.56, 0.09, 1.55] },
      ],
    },
    ...slabs.map((slab, i): Lesson3DPart => ({
      label: slab.label,
      color: slab.color,
      explode: [0, (1.0 - ys[i]) * 0.5, 0],
      anchor: [0.92, ys[i] + 0.1, 0.48],
      anim: { kind: 'move', axis: 'z', amp: 0.035, speed: 1.8, phase: i * 0.8, mode: 'pulse' },
      shapes: [
        { k: 'box', c: [0, ys[i], 0], s: [2.2, 0.27, 1.35] },
        { k: 'box', c: [-0.62, ys[i], 0.72], s: [0.46, 0.15, 0.09] },
        { k: 'box', c: [0, ys[i], 0.72], s: [0.46, 0.15, 0.09] },
        { k: 'box', c: [0.62, ys[i], 0.72], s: [0.46, 0.15, 0.09] },
      ],
    })),
    ...slabs.map((slab, i): Lesson3DPart => ({
      color: slab.core,
      explode: [0, (1.0 - ys[i]) * 0.5, 0.65],
      shapes: [
        { k: 'cyl', c: [-0.55, ys[i], 0], r: 0.17, h: 0.34, axis: 'y' },
        { k: 'sphere', c: [0.45, ys[i], 0], r: 0.16 },
        { k: 'line', a: [-0.38, ys[i], 0], b: [0.3, ys[i], 0], r: 0.03 },
      ],
    })),
    {
      label: L('Requisição atravessando as camadas', 'Subindo e descendo pela pilha',
        'Cada fronteira atravessada é um contrato: formato, permissão e registro conferidos',
        'Achar que a requisição vai direto ao modelo, sem passar por regra nenhuma',
        'Abra o raio-X e siga a esfera dourada: ela para em cada camada, não pula nenhuma'),
      color: DOURADO, explode: [1.05, 0, 0.45], anchor: [-1.08, 0, 0.55],
      shapes: [-0.42, 0.42].map((x, i) => ({
        k: 'sphere' as const, c: [x, 0, 0.84] as V3, r: 0.08,
        anim: {
          kind: 'move' as const, axis: 'y' as const, amp: 1.02, speed: 1.25,
          phase: i * 1.7,
        },
      })),
    },
    ...extra,
  ];
  return parts;
}

function stackModel(
  key: string, title: string, slabs: SlabSpec[], extra: Lesson3DPart[] = [],
): Lesson3DModel {
  return {
    key, title, hint: HINT, note: NOTE_ARQ, xrayDefault: false,
    parts: stackParts(slabs, extra),
  };
}

const laje = (
  name: string, where: string, fn: string, difficulty: string, tip: string,
  color: string, core: string,
): SlabSpec => ({ label: L(name, where, fn, difficulty, tip), color, core });

export const TECH_3D_MODELS: Lesson3DModel[] = [
  /* ---------- iniciante ---------- */
  neuralModel('rede-neural', 'Rede neural em 3D — camadas que reconhecem padrão', [
    { count: 4, color: CIANO, label: camadaEntrada('Recebe o pedido já transformado em números: palavras, pixels ou amostras de som') },
    { count: 6, color: VERDE, label: camadaOculta('1', 'Combina os números da entrada e começa a reconhecer pedaços de padrão') },
    { count: 5, color: VIOLETA, label: camadaOculta('2', 'Junta os pedaços em padrões maiores, aprendidos de milhões de exemplos') },
    { count: 3, color: DOURADO, label: camadaSaida('Entrega a resposta mais provável: próxima palavra, classe ou imagem gerada') },
  ]),
  neuralModel('rede-treino', 'Como a rede aprende — exemplos ajustando os pesos', [
    { count: 5, color: CIANO, label: camadaEntrada('Recebe os exemplos do treino: texto, imagem e áudio em quantidade enorme') },
    { count: 7, color: VERDE, label: camadaOculta('1', 'No treino, cada erro ajusta um pouco os pesos das conexões') },
    { count: 6, color: VIOLETA, label: camadaOculta('2', 'Depois de milhões de ajustes, o padrão aparece sem regra escrita à mão') },
    { count: 4, color: DOURADO, label: camadaSaida('No uso, prevê a continuação mais provável — acerta o comum, tropeça no raro') },
  ], [{
    label: L('Dados de treino', 'Discos entrando pela esquerda, antes da rede',
      'Exemplos que ensinam o padrão: qualidade, variedade e data deles mandam no resultado',
      'Achar que quantidade de dado, sozinha, garante verdade',
      'Dado velho ou com viés ensina padrão velho e enviesado'),
    color: ROSA, explode: [-0.85, 0.55, 0.3], anchor: [-1.85, 1.02, 0.3],
    anim: { kind: 'spin', axis: 'z', speed: 0.8, center: [-1.95, 0.55, 0.3] },
    shapes: [
      { k: 'disc', c: [-1.95, 0.72, 0.3], r: 0.34, hole: 0.12, t: 0.09, axis: 'z' },
      { k: 'disc', c: [-1.95, 0.38, 0.3], r: 0.34, hole: 0.12, t: 0.09, axis: 'z' },
      { k: 'line', a: [-1.62, 0.55, 0.3], b: [-1.45, 0.3, 0.1], r: 0.035 },
    ],
  }]),
  neuralModel('rede-token', 'Prevendo o próximo pedaço — token a token', [
    { count: 4, color: CIANO, label: camadaEntrada('Recebe o texto até aqui, quebrado em tokens: palavras ou pedaços delas') },
    { count: 6, color: VERDE, label: camadaOculta('1', 'Pesa o contexto: o que veio antes muda o que provavelmente vem depois') },
    { count: 6, color: VIOLETA, label: camadaOculta('2', 'Compara continuações possíveis pelo padrão de milhões de textos') },
    { count: 3, color: DOURADO, label: camadaSaida('Escolhe um token, junta ao texto e repete — é assim que a frase nasce') },
  ], [{
    label: L('Probabilidades da continuação', 'Barras à direita da saída',
      'Cada barra é uma continuação possível; a maior costuma vencer, sem garantia de fato',
      'Confundir a barra maior com a verdade confirmada',
      'Fato inventado também pode ter barra alta: confira fora da rede'),
    color: AZUL, explode: [0.8, -0.5, 0.3], anchor: [1.95, 0.95, 0.3],
    shapes: [0.85, 0.55, 0.3].map((h, i) => ({
      k: 'box' as const, c: [1.82 + i * 0.24, -0.95 + h / 2, 0.3] as V3,
      s: [0.16, h, 0.16] as V3,
      anim: { kind: 'move' as const, axis: 'y' as const, amp: 0.05, speed: 2.2, phase: i * 0.7, mode: 'pulse' as const },
    })),
  }]),
  neuralModel('rede-agente', 'Agente em 3D — rede que planeja e usa ferramentas', [
    { count: 4, color: CIANO, label: camadaEntrada('Recebe o objetivo e o contexto da tarefa que você aprovou') },
    { count: 6, color: VERDE, label: camadaOculta('1', 'Quebra o objetivo em etapas e decide a próxima ação') },
    { count: 5, color: VIOLETA, label: camadaOculta('2', 'Observa o retorno de cada etapa e corrige a rota se precisar') },
    { count: 3, color: DOURADO, label: camadaSaida('Entrega o resultado para sua aprovação antes de qualquer envio') },
  ], [{
    label: L('Ferramentas do agente', 'Caixas abaixo da rede, ligadas à saída',
      'Buscar, calcular, consultar e preparar: cada ferramenta tem escopo e limite',
      'Deixar o agente agir sozinho no que importa, sem aprovação',
      'Envio, pagamento e publicação param esperando você aprovar'),
    color: ROSA, explode: [0.3, -0.95, 0.35], anchor: [0.9, -1.55, 0.35],
    shapes: [-0.75, 0, 0.75].map((x, i) => ({
      k: 'box' as const, c: [x, -1.5, 0.35] as V3, s: [0.52, 0.34, 0.4] as V3,
      anim: { kind: 'move' as const, axis: 'y' as const, amp: 0.06, speed: 2.0, phase: i * 0.9, mode: 'pulse' as const },
    })),
  }]),

  /* ---------- intermediário (rede reusada, maior) ---------- */
  neuralModel('rede-rag', 'RAG em 3D — busca na base antes de responder', [
    { count: 5, color: CIANO, label: camadaEntrada('Recebe a pergunta e o trecho buscado na sua base de conhecimento') },
    { count: 8, color: VERDE, label: camadaOculta('1', 'Cruza pergunta e trecho: a resposta nasce da fonte, não da memória genérica') },
    { count: 7, color: VIOLETA, label: camadaOculta('2', 'Organiza a resposta citando documento, seção e data da fonte usada') },
    { count: 4, color: DOURADO, label: camadaSaida('Entrega resposta com fonte — ou admite que não encontrou na base') },
  ], [{
    label: L('Base de conhecimento', 'Cilindro de dados abaixo, ligado à entrada',
      'Documentos cortados por seção, com metadados, vigência e dono de atualização',
      'Base contraditória e vencida gerando resposta misturada e confiante',
      'Documento aposentado sai da busca: histórico não responde como regra'),
    color: AZUL, explode: [-0.4, -1.0, 0.3], anchor: [-1.15, -1.62, 0.3],
    anim: { kind: 'spin', axis: 'y', speed: 0.7, center: [-1.15, -1.35, 0.3] },
    shapes: [
      { k: 'cyl', c: [-1.15, -1.35, 0.3], r: 0.42, h: 0.62, axis: 'y' },
      { k: 'disc', c: [-1.15, -1.02, 0.3], r: 0.42, hole: 0.3, t: 0.07, axis: 'y' },
      { k: 'line', a: [-1.15, -1.02, 0.3], b: [-1.5, -0.35, 0.1], r: 0.035 },
      { k: 'box', c: [0.15, -1.5, 0.3], s: [0.62, 0.42, 0.08] },
      { k: 'box', c: [0.95, -1.5, 0.3], s: [0.62, 0.42, 0.08] },
    ],
  }]),
  neuralModel('rede-agente-ferramentas', 'Agente com ferramentas — planejar, agir, observar', [
    { count: 5, color: CIANO, label: camadaEntrada('Recebe objetivo, contexto e as ferramentas permitidas para a tarefa') },
    { count: 8, color: VERDE, label: camadaOculta('1', 'Planeja etapas nomeadas e escolhe a ferramenta de cada uma') },
    { count: 7, color: VIOLETA, label: camadaOculta('2', 'Observa o retorno, registra o ciclo e corrige a rota quando falha') },
    { count: 4, color: DOURADO, label: camadaSaida('Entrega com fontes e pendências declaradas, para sua aprovação') },
  ], [{
    label: L('Ferramentas com contrato', 'Caixas abaixo, cada uma com escopo e limite',
      'Buscar, consultar, calcular e preparar: entrada, saída, erro e permissão declarados',
      'Ferramenta poderosa sem limite, aprovação nem registro de chamada',
      'Fora da lista permitida, a ferramenta não existe para o agente'),
    color: ROSA, explode: [0.2, -1.0, 0.35], anchor: [1.15, -1.6, 0.35],
    shapes: [-1.05, -0.35, 0.35, 1.05].map((x, i) => ({
      k: 'box' as const, c: [x, -1.55, 0.35] as V3, s: [0.52, 0.36, 0.42] as V3,
      anim: { kind: 'move' as const, axis: 'y' as const, amp: 0.06, speed: 2.1, phase: i * 0.8, mode: 'pulse' as const },
    })),
  }]),
  neuralModel('pipeline-api', 'API em 3D — payload, modelo e resposta com uso', [
    { count: 4, color: CIANO, label: camadaEntrada('Recebe o payload: modelo, mensagens e limite de resposta declarados') },
    { count: 7, color: VERDE, label: camadaOculta('1', 'Processa o pedido no servidor, onde a chave de acesso fica guardada') },
    { count: 6, color: VIOLETA, label: camadaOculta('2', 'Gera a resposta e conta tokens de entrada e saída da chamada') },
    { count: 3, color: DOURADO, label: camadaSaida('Devolve JSON com resposta, motivo de parada e uso registrado') },
  ], [{
    label: L('Porta da API e chave no servidor', 'Anel à esquerda, antes da entrada',
      'A requisição entra autenticada; a chave nunca aparece no navegador do cliente',
      'Chave no código visível, copiada e gastando sua conta por terceiros',
      'Vazou, revogue e troque na hora, sem discutir culpa primeiro'),
    color: DOURADO, explode: [-0.85, 0.6, 0.3], anchor: [-1.9, 1.02, 0.3],
    anim: { kind: 'spin', axis: 'z', speed: 0.9, center: [-2.0, 0.55, 0.3] },
    shapes: [
      { k: 'torus', c: [-2.0, 0.55, 0.3], R: 0.34, r: 0.09, axis: 'z' },
      { k: 'box', c: [-2.0, -0.35, 0.3], s: [0.66, 0.44, 0.1] },
      { k: 'line', a: [-1.68, 0.4, 0.3], b: [-1.45, 0.25, 0.1], r: 0.035 },
    ],
  }]),
  neuralModel('rede-custo', 'A conta da IA — tokens entrando e saindo', [
    { count: 5, color: CIANO, label: camadaEntrada('Tokens de entrada: prompt, contexto e exemplos que você envia') },
    { count: 7, color: VERDE, label: camadaOculta('1', 'Processamento que transforma entrada em resposta, chamada a chamada') },
    { count: 6, color: VIOLETA, label: camadaOculta('2', 'Prompt enxuto e cache do repetido cortam custo sem cortar qualidade') },
    { count: 4, color: DOURADO, label: camadaSaida('Tokens de saída: a resposta gerada, cobrada junto com a entrada') },
  ], [{
    label: L('Medidor de custo por tarefa', 'Barras abaixo da rede, crescendo com o uso',
      'Cada tarefa soma entrada e saída; limite com alerta avisa antes de travar',
      'Descobrir o custo só na fatura, sem saber qual tarefa gastou',
      'Registre uso por tarefa e enxugue o prompt mais usado primeiro'),
    color: ROSA, explode: [0.25, -1.0, 0.35], anchor: [1.25, -1.05, 0.35],
    shapes: [0.4, 0.65, 0.95].map((h, i) => ({
      k: 'box' as const, c: [0.55 + i * 0.42, -1.62 + h / 2, 0.35] as V3,
      s: [0.3, h, 0.3] as V3,
      anim: { kind: 'move' as const, axis: 'y' as const, amp: 0.05, speed: 1.9, phase: i * 0.75, mode: 'pulse' as const },
    })),
  }]),

  /* ---------- avançado (arquitetura em camadas + raio-X) ---------- */
  stackModel('arquitetura-camadas', 'Arquitetura em camadas — fronteiras e contratos', [
    laje('Interface', 'Laje do topo da pilha',
      'Recebe e mostra: tela, canal e experiência de quem usa o sistema',
      'Regra de negócio escondida na tela, impossível de reaproveitar',
      'Interface pede; quem decide regra e permissão é a aplicação', CIANO, '#e0f2fe'),
    laje('Aplicação e permissão', 'Segunda laje da pilha',
      'Guarda regra de negócio, permissão e decisão auditável do sistema',
      'Permissão decidida dentro do prompt, contornável por insistência',
      'Modelo sugere dentro do autorizado; aplicação decide o acesso', VERDE, '#bbf7d0'),
    laje('Orquestração', 'Laje do meio da pilha',
      'Monta contexto, chama o modelo, coordena ferramentas e limites',
      'Modelo acoplado a tudo: trocar fornecedor vira cirurgia geral',
      'Isolar o modelo aqui compra liberdade de troca depois', VIOLETA, '#ddd6fe'),
    laje('Dados e base', 'Quarta laje da pilha',
      'Recupera fonte, registra estado e guarda o que precisa persistir',
      'Base sem dono, vencida e contraditória respondendo como regra',
      'Documento com vigência, dono e proveniência registrada', AZUL, '#bae6fd'),
    laje('Modelo e ferramentas', 'Laje da base da pilha',
      'Infere e age no mundo: peça substituível, contida pelas camadas acima',
      'Tratar modelo como sistema inteiro, sem fronteira nem limite',
      'Abra o raio-X: o núcleo de cada camada aparece dentro da casca', DOURADO, '#fde68a'),
  ]),
  stackModel('arquitetura-agente', 'Arquitetura do agente — estado, ferramentas e limite', [
    laje('Objetivo e escopo', 'Laje do topo da pilha',
      'Define o que o agente trata, recusa e encaminha para humano',
      'Escopo aberto respondendo qualquer assunto que chegar',
      'Fronteira escrita em uma página, conhecida pela equipe', CIANO, '#e0f2fe'),
    laje('Plano e estado persistido', 'Segunda laje da pilha',
      'Etapas nomeadas e estado fora da conversa: pausar, retomar e auditar',
      'Estado só no histórico, perdido na primeira queda do processo',
      'Pendência declarada vale mais que entrega inventada', VERDE, '#bbf7d0'),
    laje('Ferramentas com contrato', 'Laje do meio da pilha',
      'Entrada, saída, erro, permissão e limite de cada ferramenta chamada',
      'Ferramenta poderosa sem fronteira, aprovação nem registro',
      'Fora da lista permitida, a ferramenta não existe para o agente', ROSA, '#fbcfe8'),
    laje('Observação e correção', 'Quarta laje da pilha',
      'Confere retorno de cada etapa, registra o ciclo e corrige a rota',
      'Agir sem observar e inventar o dado que a ferramenta não deu',
      'Falha repetida sem correção é sinal de parar e escalar', VIOLETA, '#ddd6fe'),
    laje('Aprovação e entrega', 'Laje da base da pilha',
      'Efeito externo espera aprovação humana; entrega declara fontes e limites',
      'Enviar, cobrar e alterar cadastro sem ninguém aprovar',
      'Autonomia por risco: preparo flui, compromisso freia', DOURADO, '#fde68a'),
  ]),
  stackModel('arquitetura-mlops', 'MLOps em camadas — versão, implantação e rollback', [
    laje('Versões registradas', 'Laje do topo da pilha',
      'Prompt, base, modelo, adapter e eval com número, dono e aprovador',
      'Produção como estado desconhecido que ninguém consegue repetir',
      'Versão sem eval correspondente não entra em produção', CIANO, '#e0f2fe'),
    laje('Eval como portão', 'Segunda laje da pilha',
      'Conjunto estratificado com linha vermelha decidindo a entrada da versão',
      'Lançar primeiro e avaliar depois, como justificativa retroativa',
      'Tolerância declarada antes do resultado, sem ajuste oportunista', VERDE, '#bbf7d0'),
    laje('Implantação gradual', 'Laje do meio da pilha',
      'Fração do tráfego observando qualidade, custo e latência antes de abrir geral',
      'Lançar para todo mundo e descobrir regressão pela reclamação geral',
      'Critério de parada escrito antes de subir a primeira fração', VIOLETA, '#ddd6fe'),
    laje('Observabilidade e custo', 'Quarta laje da pilha',
      'Trace por tarefa, métrica de qualidade e custo por tarefa com alerta',
      'Monitorar só servidor e descobrir qualidade pelo cliente',
      'Cauda cara e lenta aparece no trace, não na média do painel', AZUL, '#bae6fd'),
    laje('Rollback provado', 'Laje da base da pilha',
      'Voltar à versão anterior em minutos, testado antes da emergência',
      'Descobrir na crise que voltar atrás nunca foi testado',
      'Rollback cronometrado e executável por quem está de plantão', DOURADO, '#fde68a'),
  ], [{
    label: L('Discos de versão', 'Ao lado da pilha, girando devagar',
      'Cada disco é uma versão provada: prompt, base, modelo e eval juntos',
      'Versionar só o modelo e esquecer base e prompt que mudam o comportamento',
      'O conjunto inteiro anda versionado, ou a produção é irrepetível'),
    color: ROSA, explode: [1.05, 0.65, 0.3], anchor: [1.8, 1.08, 0.3],
    anim: { kind: 'spin', axis: 'z', speed: 0.7, center: [1.95, 0.75, 0.3] },
    shapes: [
      { k: 'disc', c: [1.95, 0.95, 0.3], r: 0.36, hole: 0.13, t: 0.09, axis: 'z' },
      { k: 'disc', c: [1.95, 0.55, 0.3], r: 0.36, hole: 0.13, t: 0.09, axis: 'z' },
    ],
  }]),
  stackModel('arquitetura-governanca', 'Governança em camadas — risco, controle, dono, evidência', [
    laje('Riscos mapeados', 'Laje do topo da pilha',
      'Vazamento, promessa proibida, ação indevida e custo sem teto nomeados',
      'Risco genérico listado sem ligação com controle nenhum',
      'Risco bom tem nome, cenário e dano possível descritos', ROSA, '#fbcfe8'),
    laje('Controles em camadas', 'Segunda laje da pilha',
      'Guardrails de entrada, saída e ação segurando cada risco mapeado',
      'Controle só no prompt, contornável por insistência do usuário',
      'Defesa em profundidade: uma camada falha, a próxima segura', VERDE, '#bbf7d0'),
    laje('Donos nomeados', 'Laje do meio da pilha',
      'Quem responde por erro, vazamento, custo e ação diante do cliente',
      'Responsabilidade difusa empurrada ao fornecedor do modelo',
      'Quem vende o produto responde por ele, com nome e substituto', CIANO, '#e0f2fe'),
    laje('Evidência recente', 'Quarta laje da pilha',
      'Prova de que o controle funciona: teste, registro e reteste datados',
      'Evidência produzida só por quem deveria ser controlado',
      'Controle sem prova recente é declaração de intenção', VIOLETA, '#ddd6fe'),
    laje('Revisão e decisão registrada', 'Laje da base da pilha',
      'Rotina que reexamina risco quando modelo, dado ou uso mudam',
      'Risco aceito sem registro, prazo nem dono para rever',
      'Exceção com aprovador, justificativa e data para rever', DOURADO, '#fde68a'),
  ], [{
    label: L('Escudo da governança', 'Anel ao lado da pilha, sobre as camadas',
      'A cadeia risco, controle, dono e evidência rodando toda semana',
      'Documento bonito de governança com nenhum controle testado',
      'Abra o raio-X: governança boa enxerga dentro de cada camada'),
    color: DOURADO, explode: [1.05, 0.7, 0.3], anchor: [1.8, 1.08, 0.3],
    anim: { kind: 'spin', axis: 'z', speed: 0.6, center: [1.95, 0.7, 0.3] },
    shapes: [
      { k: 'torus', c: [1.95, 0.7, 0.3], R: 0.4, r: 0.1, axis: 'z' },
      { k: 'sphere', c: [1.95, 0.7, 0.3], r: 0.16 },
    ],
  }]),
];
