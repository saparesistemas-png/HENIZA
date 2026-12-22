/**
 * Modelos 3D animados da HENIZA Cult (Onda 1 da reconstrução EDUCA):
 * piano (escala/arpejo/intervalo/campo), mixer/palco, microfone de
 * estúdio caseiro e banda no palco. Arte 100% em código, custo zero.
 * Registrados no motor em Lesson3D.tsx; ligados às lições via
 * LESSON_EXTRA (api/_lib/courseCatalog.ts).
 */
import type {
  Lesson3DModel, Lesson3DPart, Lesson3DPartLabel, Lesson3DShape,
} from './Lesson3D';

const L = (name: string, where: string, fn: string, difficulty: string, tip: string): Lesson3DPartLabel =>
  ({ name, where, fn, difficulty, tip });

/* ---------------- piano ----------------
 * Duas oitavas de teclas brancas (dó a dó) + pretas no padrão 2-3.
 * A animação faz a escala/arpejo "tocar" tecla a tecla (fase por
 * forma); separar peças explode por oitava. Pontos numerados marcam
 * tônica, terça, quinta e oitava (ou os graus, na variante campo). */
const WHITE_X = (i: number) => -1.61 + i * 0.23;
const BLACK_AFTER = new Set([0, 1, 3, 4, 5, 7, 8, 10, 11, 12]);

type Highlight = { idx: number; label: Lesson3DPartLabel; color: string };

function pianoModel(
  key: string, title: string, hint: string,
  highlights: Highlight[], mode: 'escala' | 'arpejo',
): Lesson3DModel {
  const highlightIdx = new Set(highlights.map((h) => h.idx));
  const whiteKeys = (from: number, to: number): Lesson3DShape[] =>
    Array.from({ length: to - from + 1 }, (_, k) => {
      const i = from + k;
      const order = mode === 'escala' ? i : [...highlightIdx].indexOf(i);
      return {
        k: 'box' as const, c: [WHITE_X(i), 0.02, 0.55] as [number, number, number],
        s: [0.21, 0.09, 1.0] as [number, number, number],
        anim: {
          kind: 'move' as const, axis: 'y' as const,
          amp: mode === 'arpejo' && !highlightIdx.has(i) ? -0.012 : -0.04,
          speed: 3.1, phase: (order >= 0 ? order : i) * 0.62, mode: 'pulse' as const,
        },
      };
    });
  const blackKeys: Lesson3DShape[] = [...BLACK_AFTER].map((i) => ({
    k: 'box' as const,
    c: [WHITE_X(i) + 0.115, 0.1, 0.34] as [number, number, number],
    s: [0.13, 0.13, 0.58] as [number, number, number],
    anim: { kind: 'move' as const, axis: 'y' as const, amp: -0.02, speed: 3.1, phase: i * 0.62 + 0.3, mode: 'pulse' as const },
  }));
  const strings: Lesson3DShape[] = Array.from({ length: 13 }, (_, i) => ({
    k: 'line' as const,
    a: [-1.5 + i * 0.25, 0.06, 0.05] as [number, number, number],
    b: [-1.5 + i * 0.25, 0.06, -0.95] as [number, number, number],
    r: 0.012,
    anim: { kind: 'move' as const, axis: 'y' as const, amp: 0.012, speed: 9, phase: i * 0.8 },
  }));

  const parts: Lesson3DPart[] = [
    { // caixa do piano (casca: some no raio-X e mostra as cordas)
      color: '#2b1038', shell: true, explode: [0, -0.55, -0.45],
      shapes: [
        { k: 'box', c: [0, -0.22, -0.3], s: [3.55, 0.46, 1.65] },
        { k: 'box', c: [-1.72, 0.05, 0.55], s: [0.14, 0.22, 1.05] },
        { k: 'box', c: [1.72, 0.05, 0.55], s: [0.14, 0.22, 1.05] },
        { k: 'box', c: [0, 0.14, -0.02], s: [3.55, 0.3, 0.16] },
      ],
    },
    {
      label: L('Cordas e caixa de ressonância', 'Dentro do piano, sob a tampa',
        'A corda vibra na altura da nota e a madeira amplia o som — é o timbre do piano',
        'Achar que a tecla produz o som sozinha; quem soa é a corda percutida',
        'No raio-X, veja as cordas: grave é corda longa e grossa, agudo é curta e fina'),
      color: '#ffd166', explode: [0, 0.35, -0.9], anchor: [-0.9, 0.28, -0.6],
      shapes: [...strings, { k: 'box', c: [0, -0.02, -0.45], s: [3.3, 0.05, 1.1] }],
    },
    {
      label: L('Tampa aberta', 'Sobre as cordas, levantada com a vareta',
        'Direciona o som para a plateia e muda o brilho do piano',
        'Tampa fechada em sala pequena abafa; aberta demais estoura o agudo',
        'Compare o mesmo acorde com a tampa aberta e fechada: é decisão de timbre'),
      color: '#3b0f45', shell: true, explode: [0, 1.05, -0.85], anchor: [1.2, 0.95, -0.95],
      shapes: [
        { k: 'box', c: [0, 0.62, -0.78], s: [3.55, 0.07, 1.25], rx: -0.62 },
        { k: 'line', a: [1.35, 0.05, -0.35], b: [1.35, 0.78, -0.85], r: 0.025 },
      ],
    },
    {
      label: L('Teclas brancas — 1ª oitava', 'Na frente, do dó ao si',
        'As sete notas naturais; os passos curtos mi–fá e si–dó são os semitons naturais',
        'Procurar semitom entre mi–fá como se houvesse tecla preta escondida',
        'Cante dó–ré–mi–fá nomeando onde o passo é curto: a mão aprende junto'),
      color: '#f8fafc', explode: [-0.75, 0.55, 0.65], anchor: [WHITE_X(3), 0.32, 0.95],
      shapes: whiteKeys(0, 6),
    },
    {
      label: L('Teclas brancas — 2ª oitava', 'Continuando, o dó se repete',
        'A mesma família de notas um andar acima: frequência dobrada, nome repetido',
        'Achar que a oitava é outra nota e não reconhecer a mesma melodia mais aguda',
        'Toque dó grave e dó agudo juntos: é a mesma nota em dois andares'),
      color: '#e2e8f0', explode: [0.75, 0.55, 0.65], anchor: [WHITE_X(11), 0.32, 0.95],
      shapes: whiteKeys(7, 14),
    },
    {
      label: L('Teclas pretas (sustenidos e bemóis)', 'Entre as brancas, em grupos de 2 e 3',
        'Os semitons que faltam: dó♯/ré♭, ré♯/mi♭, fá♯/sol♭, sol♯/lá♭, lá♯/si♭',
        'Decorar nome sem ouvir que dó♯ e ré♭ são o mesmo som no piano',
        'Os grupos de 2 e 3 são o mapa: ache o grupo de 2 e o dó está à esquerda dele'),
      color: '#111827', explode: [0, 1.0, 0.25], anchor: [WHITE_X(4) + 0.12, 0.42, 0.34],
      shapes: blackKeys,
    },
    ...highlights.map((h, order): Lesson3DPart => ({
      label: h.label, color: h.color,
      explode: [0, 0.85 + order * 0.12, 0.85],
      anchor: [WHITE_X(h.idx), 0.52, 0.82],
      shapes: [
        { k: 'box', c: [WHITE_X(h.idx), 0.085, 0.78], s: [0.2, 0.05, 0.52] },
        { k: 'sphere', c: [WHITE_X(h.idx), 0.34, 0.82], r: 0.085,
          anim: { kind: 'move', axis: 'y', amp: 0.07, speed: 3.1, phase: order * 0.62 } },
      ],
    })),
    {
      label: L('Pedais', 'Embaixo, nos pés de quem toca',
        'O da direita sustenta o som (sustain); o da esquerda amacia o timbre',
        'Pé pesado no sustain embolando a harmonia inteira',
        'Troque o pedal a cada acorde: harmonia nova, pedal novo'),
      color: '#d4a017', explode: [0, -1.0, 0.7], anchor: [0.25, -1.02, 0.55],
      shapes: [
        { k: 'box', c: [-0.22, -0.98, 0.5], s: [0.16, 0.06, 0.42] },
        { k: 'box', c: [0, -0.98, 0.5], s: [0.16, 0.06, 0.42],
          anim: { kind: 'move', axis: 'y', amp: -0.03, speed: 1.6, mode: 'pulse' } },
        { k: 'box', c: [0.22, -0.98, 0.5], s: [0.16, 0.06, 0.42],
          anim: { kind: 'move', axis: 'y', amp: -0.05, speed: 1.6, phase: 1.4, mode: 'pulse' } },
        { k: 'cyl', c: [-1.55, -0.72, 0.45], r: 0.09, h: 0.62, axis: 'y' },
        { k: 'cyl', c: [1.55, -0.72, 0.45], r: 0.09, h: 0.62, axis: 'y' },
        { k: 'cyl', c: [0, -0.72, -0.85], r: 0.09, h: 0.62, axis: 'y' },
        { k: 'box', c: [0, 0.48, -0.08], s: [1.15, 0.72, 0.05], rx: -0.28 },
      ],
    },
  ];
  return {
    key, title, hint,
    note: 'Modelo didático em código: duas oitavas para enxergar a estrutura.',
    parts,
  };
}

const TONICA = (extra: string): Lesson3DPartLabel => L('Tônica (1)', 'Primeira nota da escala, a “casa”',
  `Repouso máximo: a melodia e a harmonia querem voltar para cá. ${extra}`,
  'Não saber onde é a casa e harmonizar no chute',
  'Cante a tônica no fim de cada frase: se ela resolve, você achou a casa');
const TERCA: Lesson3DPartLabel = L('Terça (3)', 'Dois graus acima da tônica',
  'Decide o clima: terça maior abre (acorde maior), terça menor fecha (acorde menor)',
  'Um semitom aqui muda a emoção inteira e passa despercebido',
  'Compare dó–mi e dó–mi♭ cantando: a diferença de clima mora nesta tecla');
const QUINTA: Lesson3DPartLabel = L('Quinta (5)', 'Quatro graus acima da tônica',
  'Sustenta o acorde sem decidir o clima; é a nota do acorde de força (power chord)',
  'Confundir quinta com terça e não saber por que o acorde não emociona',
  'Tônica + quinta soa firme e vazio: falta a terça para dizer maior ou menor');
const OITAVA: Lesson3DPartLabel = L('Oitava (8)', 'A tônica repetida um andar acima',
  'Mesmo nome, frequência dobrada: homens e mulheres cantam a mesma melodia nela',
  'Ouvir a oitava como nota estranha e perder a referência do tom',
  'A escala sobe e pousa aqui: conte os passos curtos mi–fá e si–dó no caminho');

/* ---------------- mixer / palco ---------------- */
function mixerModel(): Lesson3DModel {
  const channels: Lesson3DShape[] = [];
  const faders: Lesson3DShape[] = [];
  const knobs: Lesson3DShape[] = [];
  for (let i = 0; i < 8; i++) {
    const x = -1.4 + i * 0.4;
    channels.push({ k: 'box', c: [x, -0.28, 0.28], s: [0.3, 0.05, 1.15], rx: 0.32 });
    faders.push({
      k: 'box', c: [x, -0.12, 0.42], s: [0.2, 0.09, 0.14],
      anim: { kind: 'move', axis: 'z', amp: 0.22, speed: 1.1 + (i % 3) * 0.35, phase: i * 0.9 },
    });
    knobs.push(
      { k: 'cyl', c: [x, 0.02, -0.08], r: 0.085, h: 0.09, axis: 'y',
        anim: { kind: 'spin', axis: 'y', speed: i % 2 ? 0.5 : -0.4, center: [x, 0.02, -0.08] } },
      { k: 'cyl', c: [x, -0.08, 0.14], r: 0.075, h: 0.08, axis: 'y' },
    );
  }
  const meterLights: Lesson3DShape[] = Array.from({ length: 10 }, (_, i) => ({
    k: 'sphere' as const, c: [-1.35 + i * 0.3, 0.42, -0.52] as [number, number, number], r: 0.055,
    anim: { kind: 'move' as const, axis: 'y' as const, amp: 0.05, speed: 4.2, phase: i * 0.55 },
  }));
  const speaker = (side: number): Lesson3DPart => ({
    ...(side < 0 ? {
      label: L('Caixa de som (monitor/PA)', 'Nas laterais, apontada para quem ouve',
        'Transforma o sinal elétrico em som no ar; o cone grande empurra o grave',
        'Mixar só no fone e a música desabar na caixa (e vice-versa)',
        'Confira a mix em três lugares: fone, celular e caixa — o que sobrevive aos três está certo'),
      anchor: [-1.85, 0.75, -0.2] as [number, number, number],
    } : {}),
    color: '#1f2937', explode: [side * 0.9, 0.5, -0.3],
    shapes: [
      { k: 'box', c: [side * 1.85, 0.35, -0.25], s: [0.72, 1.35, 0.62] },
      { k: 'cyl', c: [side * 1.85, 0.08, 0.1], r: 0.27, h: 0.12, axis: 'z',
        anim: { kind: 'move', axis: 'z', amp: 0.045, speed: 5.2, phase: side > 0 ? 0.4 : 0 } },
      { k: 'cone', c: [side * 1.85, 0.08, 0.16], r: 0.18, h: 0.16, axis: 'z',
        anim: { kind: 'move', axis: 'z', amp: 0.05, speed: 5.2, phase: side > 0 ? 0.4 : 0 } },
      { k: 'cyl', c: [side * 1.85, 0.72, 0.1], r: 0.12, h: 0.1, axis: 'z' },
      { k: 'cyl', c: [side * 1.85, -0.62, -0.25], r: 0.05, h: 0.7, axis: 'y' },
    ],
  });
  return {
    key: 'mixer-palco',
    title: 'Mixer e palco em 3D — faders, caixas e microfone',
    hint: 'Arraste para girar, separe as peças e toque nos números: os faders se movem como numa mixagem.',
    note: 'Modelo didático em código, não um equipamento específico.',
    parts: [
      { color: '#17102b', explode: [0, -0.8, 0.3],
        shapes: [{ k: 'box', c: [0, -0.98, 0.1], s: [4.3, 0.18, 2.3] },
          { k: 'box', c: [0, 0.55, -1.15], s: [4.3, 2.6, 0.12] }] },
      {
        label: L('Mesa de som (mixer)', 'No centro, entre o palco e quem ouve',
          'Cada canal recebe uma fonte (voz, violão, bateria) e entrega o conjunto equilibrado',
          'Empilhar canal sem função e perder a voz no meio da banda',
          'Um canal, uma função: se você não sabe o que o fader faz, baixe e ouça o que sumiu'),
        color: '#2b1038', shell: true, explode: [0, -0.45, 0.75], anchor: [0, -0.55, 0.95],
        shapes: [{ k: 'box', c: [0, -0.42, 0.18], s: [3.5, 0.28, 1.5], rx: 0.1 }, ...channels],
      },
      {
        label: L('Faders (volume de cada canal)', 'Na fileira da frente da mesa',
          'Sobe e desce o volume de cada instrumento — o equilíbrio da mix mora aqui',
          'Corrigir tudo no volume e nunca abrir espaço com panorama/EQ',
          'Comece pela voz no zero e traga a banda até ela, não o contrário'),
        color: '#f05bd6', explode: [0, 0.55, 1.05], anchor: [-0.6, 0.18, 0.72],
        shapes: faders,
      },
      {
        label: L('Knobs de EQ e panorama', 'Acima dos faders, em cada canal',
          'EQ recorta grave/médio/agudo; panorama posiciona o som entre esquerda e direita',
          'EQ aditivo em tudo, brigando por frequência, até a mix virar lama',
          'Corte antes de somar: tire o grave do violão para o baixo respirar'),
        color: '#8b5cf6', explode: [0, 0.95, 0.35], anchor: [0.6, 0.32, -0.08],
        shapes: knobs,
      },
      {
        label: L('Medidor de nível (VU/LED)', 'Na ponte traseira da mesa',
          'Mostra o nível do sinal: verde trabalha, amarelo avisa, vermelho distorce',
          'Gravar/mixar no vermelho achando que alto é profissional',
          'Pico saudável mora abaixo do zero: loudness se faz no master, não no clip'),
        color: '#ffd166', explode: [0, 1.25, -0.55], anchor: [0, 0.72, -0.52],
        shapes: [{ k: 'box', c: [0, 0.42, -0.58], s: [3.3, 0.3, 0.12] }, ...meterLights],
      },
      speaker(-1), speaker(1),
      {
        label: L('Microfone no pedestal', 'No palco, na altura da boca de quem canta',
          'Capta a voz e entrega o sinal ao pré-amplificador do canal',
          'Microfone longe demais: entra sala e ruído, sai presença',
          'Um palmo da boca, levemente de lado: presença sem estouro de “p”'),
        color: '#e2e8f0', explode: [0.9, 0.8, 0.9], anchor: [1.05, 0.95, 0.75],
        shapes: [
          { k: 'cyl', c: [1.05, 0.05, 0.75], r: 0.035, h: 1.5, axis: 'y' },
          { k: 'disc', c: [1.05, -0.72, 0.75], r: 0.3, hole: 0.05, t: 0.05, axis: 'y' },
          { k: 'cyl', c: [1.05, 0.82, 0.75], r: 0.09, h: 0.42, axis: 'y' },
          { k: 'sphere', c: [0.95, 1.02, 0.75], r: 0.14 },
          { k: 'line', a: [1.12, 0.65, 0.75], b: [1.45, -0.6, 0.45], r: 0.02 },
        ],
      },
      {
        label: L('Luzes do palco', 'Sobre o fundo, apontadas para a banda',
          'Criam clima e leitura visual; no vídeo, luz errada apaga o rosto de quem canta',
          'Contraluz forte sem luz de frente: silhueta bonita, artista invisível',
          'Rosto primeiro: uma luz frontal suave vale mais que dez coloridas atrás'),
        color: '#22d3ee', explode: [0, 1.5, -0.9], anchor: [-1.2, 1.55, -0.9],
        shapes: [-1.2, 0, 1.2].map((x, i) => ({
          k: 'cone' as const, c: [x, 1.25, -0.85] as [number, number, number], r: 0.42, h: 1.1,
          anim: { kind: 'move' as const, axis: 'x' as const, amp: 0.16, speed: 0.9, phase: i * 1.3 },
        })),
      },
    ],
  };
}

/* ---------------- microfone de estúdio caseiro ---------------- */
function micModel(): Lesson3DModel {
  const panels: Lesson3DShape[] = [];
  for (let i = 0; i < 5; i++) {
    panels.push({ k: 'box', c: [-1.6 + i * 0.8, 0.45, -1.05], s: [0.68, 2.1, 0.09] });
  }
  return {
    key: 'microfone-estudio',
    title: 'Gravação caseira em 3D — microfone, pop filter e fone',
    hint: 'Arraste para girar e toque nos números: distância e sala decidem a qualidade.',
    note: 'Modelo didático em código: quarto tratado com o que há em casa.',
    parts: [
      { color: '#241031', explode: [0, -0.7, -0.4],
        shapes: [{ k: 'box', c: [0, -1.05, 0], s: [4.0, 0.16, 2.4] }] },
      {
        label: L('Tratamento da sala (painéis/cobertor)', 'Atrás de quem canta',
          'Absorve o eco do quarto para a voz sair seca e presente na gravação',
          'Gravar em quarto vazio e tentar tirar o eco depois, no efeito',
          'Cobertor pesado atrás e tapete embaixo resolvem mais que plugin caro'),
        color: '#4c1d5e', explode: [0, 0.6, -1.0], anchor: [-1.6, 1.35, -1.0],
        shapes: panels,
      },
      {
        label: L('Microfone condensador', 'Na altura da boca, um palmo de distância',
          'Capta detalhe e respiração da voz; é sensível também à sala e ao ruído',
          'Longe demais (voz fina e com eco) ou colado (estouro e grave embolado)',
          'Teste três distâncias cantando a mesma frase e escolha ouvindo, não no olho'),
        color: '#334155', explode: [-0.7, 0.7, 0.7], anchor: [-0.45, 0.85, 0.35],
        shapes: [
          { k: 'cyl', c: [-0.45, 0.35, 0.35], r: 0.17, h: 0.85, axis: 'y' },
          { k: 'sphere', c: [-0.45, 0.82, 0.35], r: 0.19 },
          { k: 'torus', c: [-0.45, 0.3, 0.35], R: 0.3, r: 0.035, axis: 'y' },
          { k: 'line', a: [-0.45, -0.1, 0.35], b: [-0.1, -0.95, 0.1], r: 0.022 },
        ],
      },
      {
        label: L('Pop filter', 'Entre a boca e o microfone',
          'Segura o sopro do “p” e do “b” sem tirar o brilho da voz',
          'Gravar sem ele e descobrir o estouro só na mix',
          'Sem pop filter, cante levemente de lado do microfone: o sopro passa ao lado'),
        color: '#f05bd6', explode: [0.25, 0.9, 1.0], anchor: [-0.05, 0.75, 0.72],
        shapes: [
          { k: 'torus', c: [-0.05, 0.55, 0.72], R: 0.34, r: 0.03, axis: 'z' },
          { k: 'disc', c: [-0.05, 0.55, 0.72], r: 0.33, hole: 0.02, t: 0.015, axis: 'z' },
          { k: 'line', a: [-0.3, 0.3, 0.6], b: [-0.45, 0.05, 0.38], r: 0.02 },
        ],
      },
      {
        label: L('Pedestal e cabo', 'Sustentando o microfone sem ruído de mão',
          'Mantém a distância constante; cabo bem passado não vira ruído na tomada',
          'Segurar o microfone na mão e o volume dançar a cada movimento',
          'Marque a posição dos pés no chão: toda tomada nasce do mesmo lugar'),
        color: '#64748b', explode: [-1.0, -0.5, 0.5], anchor: [-0.45, -0.55, 0.35],
        shapes: [
          { k: 'cyl', c: [-0.45, -0.45, 0.35], r: 0.04, h: 1.1, axis: 'y' },
          { k: 'disc', c: [-0.45, -0.98, 0.35], r: 0.36, hole: 0.05, t: 0.05, axis: 'y' },
        ],
      },
      {
        label: L('Fone de retorno', 'Na cabeça de quem grava, com a base tocando',
          'Entrega a base e a própria voz sem vazar para o microfone',
          'Gravar ouvindo a base na caixa: o microfone capta a base junto',
          'Fone fechado e volume moderado: você canta melhor ouvindo a si mesmo'),
        color: '#8b5cf6', explode: [1.15, 0.75, 0.55], anchor: [1.25, 0.95, 0.3],
        shapes: [
          { k: 'torus', c: [1.25, 0.62, 0.3], R: 0.42, r: 0.055, axis: 'z' },
          { k: 'cyl', c: [0.85, 0.38, 0.3], r: 0.21, h: 0.16, axis: 'x',
            anim: { kind: 'move', axis: 'x', amp: 0.02, speed: 5.2 } },
          { k: 'cyl', c: [1.65, 0.38, 0.3], r: 0.21, h: 0.16, axis: 'x',
            anim: { kind: 'move', axis: 'x', amp: -0.02, speed: 5.2 } },
          { k: 'sphere', c: [1.25, 0.55, 0.3], r: 0.3 },
        ],
      },
      {
        label: L('Interface / celular gravando', 'Na mesa, recebendo o sinal do microfone',
          'Converte a voz em arquivo e controla o ganho de entrada',
          'Ganho alto demais clipando os picos do refrão',
          'Deixe o pico mais forte abaixo do vermelho: espaço na gravação é qualidade'),
        color: '#101820', explode: [0.9, -0.55, 0.9], anchor: [0.95, -0.45, 0.8],
        shapes: [
          { k: 'box', c: [0.95, -0.72, 0.8], s: [1.05, 0.22, 0.72] },
          { k: 'cyl', c: [0.7, -0.55, 0.8], r: 0.11, h: 0.1, axis: 'y',
            anim: { kind: 'spin', axis: 'y', speed: 0.6, center: [0.7, -0.55, 0.8] } },
          { k: 'sphere', c: [1.15, -0.55, 0.8], r: 0.05,
            anim: { kind: 'move', axis: 'y', amp: 0.03, speed: 4.2 } },
          { k: 'line', a: [0.55, -0.8, 0.65], b: [-0.2, -0.95, 0.4], r: 0.02 },
        ],
      },
    ],
  };
}

/* ---------------- banda no palco (arranjo) ---------------- */
function bandModel(): Lesson3DModel {
  const miniKeys: Lesson3DShape[] = Array.from({ length: 12 }, (_, i) => ({
    k: 'box' as const, c: [0.72 + i * 0.11, -0.28, 0.62] as [number, number, number],
    s: [0.095, 0.05, 0.34] as [number, number, number],
    anim: { kind: 'move' as const, axis: 'y' as const, amp: -0.025, speed: 3.4, phase: i * 0.5, mode: 'pulse' as const },
  }));
  return {
    key: 'palco-banda',
    title: 'Banda no palco em 3D — a função de cada instrumento',
    hint: 'Arraste para girar e toque nos números: arranjo é função, não empilhamento.',
    note: 'Modelo didático em código: cada peça é um papel no arranjo.',
    parts: [
      { color: '#17102b', explode: [0, -0.8, 0],
        shapes: [{ k: 'box', c: [0, -1.0, 0], s: [4.4, 0.18, 2.4] },
          { k: 'box', c: [0, 0.5, -1.18], s: [4.4, 2.7, 0.12] }] },
      {
        label: L('Bateria (ritmo e energia)', 'Ao fundo, no centro do palco',
          'Bumbo marca o pulso, caixa marca o contratempo, chimbal desenha a subdivisão',
          'Virada em todo compasso: energia vira ansiedade e a voz some',
          'Groove bom é repetição com intenção; virada boa anuncia a próxima seção'),
        color: '#dc2626', explode: [0, 0.9, -0.8], anchor: [0, 0.15, -0.55],
        shapes: [
          { k: 'cyl', c: [0, -0.45, -0.55], r: 0.48, h: 0.45, axis: 'z',
            anim: { kind: 'move', axis: 'z', amp: 0.03, speed: 4.4 } },
          { k: 'cyl', c: [-0.72, -0.28, -0.35], r: 0.3, h: 0.22, axis: 'y' },
          { k: 'cyl', c: [0.62, -0.18, -0.5], r: 0.32, h: 0.3, axis: 'y' },
          { k: 'disc', c: [-1.05, 0.32, -0.55], r: 0.42, hole: 0.04, t: 0.035, axis: 'y',
            anim: { kind: 'move', axis: 'y', amp: 0.035, speed: 4.4, phase: 1.2 } },
          { k: 'disc', c: [1.02, 0.42, -0.6], r: 0.46, hole: 0.04, t: 0.035, axis: 'y',
            anim: { kind: 'move', axis: 'y', amp: 0.035, speed: 4.4, phase: 2.1 } },
          { k: 'cyl', c: [-1.05, -0.3, -0.55], r: 0.03, h: 1.15, axis: 'y' },
          { k: 'cyl', c: [1.02, -0.25, -0.6], r: 0.03, h: 1.25, axis: 'y' },
        ],
      },
      {
        label: L('Baixo (fundação harmônica)', 'À esquerda, ligado ao bumbo',
          'Toca a nota fundamental do acorde e costura ritmo com harmonia',
          'Baixo passeando sem marcar a tônica: a harmonia perde o chão',
          'Bumbo e baixo conversando é o que faz o corpo dançar antes da letra'),
        color: '#b45309', explode: [-1.15, 0.45, 0.55], anchor: [-1.55, 0.15, 0.45],
        shapes: [
          { k: 'sphere', c: [-1.62, -0.35, 0.45], r: 0.42 },
          { k: 'box', c: [-1.28, 0.18, 0.45], s: [0.13, 1.15, 0.09], rz: -0.55 },
          { k: 'line', a: [-1.62, -0.3, 0.55], b: [-0.98, 0.62, 0.55], r: 0.018,
            anim: { kind: 'move', axis: 'y', amp: 0.02, speed: 8.8 } },
        ],
      },
      {
        label: L('Violão/guitarra (harmonia e cor)', 'À direita do centro, no meio do arranjo',
          'Preenche a harmonia com ritmo próprio e responde à voz nos espaços',
          'Violão batendo igual o tempo todo, competindo com a voz no mesmo ritmo',
          'Deixe buraco para a voz respirar: resposta instrumental mora no silêncio dela'),
        color: '#d97706', explode: [0.35, 0.75, 0.85], anchor: [0.35, 0.35, 0.85],
        shapes: [
          { k: 'sphere', c: [0.3, -0.42, 0.8], r: 0.44 },
          { k: 'sphere', c: [0.52, -0.12, 0.8], r: 0.34 },
          { k: 'cyl', c: [0.38, -0.3, 1.12], r: 0.16, h: 0.06, axis: 'z' },
          { k: 'box', c: [0.95, 0.22, 0.8], s: [0.12, 1.0, 0.08], rz: -0.72 },
        ],
      },
      {
        label: L('Teclado (cama e textura)', 'À direita, sustentando o clima',
          'Segura acordes longos (pad) ou desenha arpejos que dão movimento',
          'Pad alto demais o tempo todo: a música não respira nem cresce',
          'Cama boa aparece quando some: baixe até sentir falta, depois suba um fio'),
        color: '#1f2937', explode: [1.15, 0.35, 0.65], anchor: [1.35, 0.05, 0.62],
        shapes: [
          { k: 'box', c: [1.32, -0.38, 0.55], s: [1.5, 0.16, 0.55] },
          ...miniKeys,
          { k: 'line', a: [0.85, -0.45, 0.4], b: [0.7, -0.95, 0.25], r: 0.03 },
          { k: 'line', a: [1.8, -0.45, 0.4], b: [1.95, -0.95, 0.25], r: 0.03 },
        ],
      },
      {
        label: L('Voz (protagonista)', 'Na frente, no centro do palco',
          'Conta a história: tudo no arranjo existe para ela ser entendida e sentida',
          'Banda inteira no mesmo volume da voz, disputando a atenção do ouvido',
          'Se a palavra não se entende, o arranjo está errado — por mais bonito que seja'),
        color: '#e2e8f0', explode: [-0.55, 0.95, 1.0], anchor: [-0.55, 0.85, 0.95],
        shapes: [
          { k: 'cyl', c: [-0.55, -0.05, 0.95], r: 0.035, h: 1.55, axis: 'y' },
          { k: 'disc', c: [-0.55, -0.85, 0.95], r: 0.3, hole: 0.05, t: 0.05, axis: 'y' },
          { k: 'sphere', c: [-0.55, 0.85, 0.95], r: 0.15 },
          { k: 'cyl', c: [-0.55, 0.62, 0.95], r: 0.085, h: 0.4, axis: 'y' },
        ],
      },
    ],
  };
}

export const CULT_3D_MODELS: Lesson3DModel[] = [
  pianoModel('piano-escala', 'Piano em 3D — a escala tocando tecla a tecla',
    'A animação sobe a escala de dó: repare nos passos curtos mi–fá e si–dó. Separe as peças para explodir por oitava.',
    [
      { idx: 0, label: TONICA('É o dó que dá nome ao tom.'), color: '#00e065' },
      { idx: 2, label: TERCA, color: '#ffd166' },
      { idx: 4, label: QUINTA, color: '#22d3ee' },
      { idx: 7, label: OITAVA, color: '#f05bd6' },
    ], 'escala'),
  pianoModel('piano-intervalo', 'Piano em 3D — intervalos como distância cantada',
    'A escala sobe e os pontos marcam as distâncias que o ouvido precisa reconhecer.',
    [
      { idx: 0, label: TONICA('Toda distância se mede a partir dela.'), color: '#00e065' },
      { idx: 2, label: L('Terça maior (dó–mi)', 'Quatro semitons acima da tônica',
        'O intervalo que abre o acorde maior e soa como “sol” em muitas melodias',
        'Cantar terça menor no lugar e desafinar o clima da frase',
        'Associe a um começo de música que você conhece e cante antes de tocar'),
        color: '#ffd166' },
      { idx: 4, label: L('Quinta justa (dó–sol)', 'Sete semitons acima da tônica',
        'Intervalo estável e oco: sustenta sem decidir maior ou menor',
        'Confundir com a quarta (dó–fá), que é a inversão dela',
        'Dó–sol sobe firme; sol–dó desce e resolve: ouça os dois sentidos'),
        color: '#22d3ee' },
      { idx: 7, label: OITAVA, color: '#f05bd6' },
    ], 'escala'),
  pianoModel('piano-acorde', 'Piano em 3D — o acorde em arpejo (tônica, terça, quinta, oitava)',
    'As notas do acorde tocam uma a uma e depois juntas na cabeça: é a tríade empilhada em terças.',
    [
      { idx: 0, label: TONICA('A fundamental dá nome ao acorde.'), color: '#00e065' },
      { idx: 2, label: TERCA, color: '#ffd166' },
      { idx: 4, label: QUINTA, color: '#22d3ee' },
      { idx: 7, label: OITAVA, color: '#f05bd6' },
    ], 'arpejo'),
  pianoModel('piano-campo', 'Piano em 3D — os graus I, IV e V do campo harmônico',
    'Os pontos marcam as fundamentais dos três acordes maiores do tom de dó: a família da casa.',
    [
      { idx: 0, label: L('Grau I (dó) — tônica', 'Fundamental do acorde da casa',
        'Repouso: onde a música mora e para onde a cadência volta',
        'Tratar todo acorde como casa e perder a sensação de caminho',
        'Progressão boa sai do I e volta para ele com intenção'),
        color: '#00e065' },
      { idx: 3, label: L('Grau IV (fá) — subdominante', 'Fundamental do acorde do caminho',
        'Afasta da casa sem tensionar: prepara a tensão ou fecha suave no plagal',
        'Pular o IV e ir direto à tensão, sem respiração na frase',
        'IV–I é o “amém” do gospel: ouça a chegada suave'),
        color: '#ffd166' },
      { idx: 4, label: L('Grau V (sol) — dominante', 'Fundamental do acorde de tensão',
        'Carrega o trítono que exige resolução de volta ao I',
        'Dominante sem resolver, girando em tensão até cansar o ouvido',
        'V–I é a cadência perfeita: pergunta forte, resposta em casa'),
        color: '#f05bd6' },
      { idx: 7, label: OITAVA, color: '#22d3ee' },
    ], 'arpejo'),
  mixerModel(),
  micModel(),
  bandModel(),
];
