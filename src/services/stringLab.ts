/**
 * Lógica pura do laboratório vivo de cordas HENIZA EDUCA (violão e
 * cavaquinho): cordas e afinações, acordes com casas/dedos/notas,
 * padrões rítmicos brasileiros em 8 semicolcheias, cents/veredito de
 * afinação, mapa de peças do instrumento e aberturas ouvir-primeiro
 * das 24 seções dos dois cursos.
 *
 * Sem DOM, sem rede, custo zero. A detecção de altura reaproveita
 * musicEar.ts (autocorrelação no aparelho). Testado em
 * scripts/test-string-lab.ts.
 */

import { NOTE_NAMES, midiToFrequency, noteLabel } from './musicEar';

export type StringInstrument = 'violao' | 'cavaco';
export type StringLabMode = 'mapa' | 'referencia' | 'afinar' | 'acordes' | 'ritmo';

export const VIOLAO_COURSE_ID = 'violao-cult-da-madeira-ao-som';
export const CAVACO_COURSE_ID = 'cavaquinho-cult-da-madeira-a-roda';

export function instrumentForCourse(courseId: string): StringInstrument | null {
  if (courseId === VIOLAO_COURSE_ID) return 'violao';
  if (courseId === CAVACO_COURSE_ID) return 'cavaco';
  return null;
}

export const INSTRUMENT_LABEL: Record<StringInstrument, string> = {
  violao: 'violão',
  cavaco: 'cavaquinho',
};

/* ------------------------------------------------------------------ */
/* Cordas e afinação padrão                                            */
/* ------------------------------------------------------------------ */

export interface StringDef {
  /** Numeração do músico: 1ª corda é a mais aguda (fina). */
  number: number;
  /** Nota da corda solta em MIDI. */
  midi: number;
  /** Nome curto para a tela, ex.: "6ª · Mi grave". */
  label: string;
  /** Papel da corda no conjunto. */
  role: string;
}

/**
 * Cordas sempre da mais grave para a mais aguda (ordem de afinar,
 * de dedilhar e de ler o diagrama de acorde da esquerda para a direita).
 */
export const STRINGS: Record<StringInstrument, StringDef[]> = {
  violao: [
    { number: 6, midi: 40, label: '6ª · Mi grave', role: 'O chão do violão: é o baixo que sustenta a harmonia.' },
    { number: 5, midi: 45, label: '5ª · Lá', role: 'Baixo dos acordes em Lá e Ré; parceira da 6ª no polegar.' },
    { number: 4, midi: 50, label: '4ª · Ré', role: 'Meio do caminho: baixo e preenchimento ao mesmo tempo.' },
    { number: 3, midi: 55, label: '3ª · Sol', role: 'A corda que mais desafina no calor — confira sempre.' },
    { number: 2, midi: 59, label: '2ª · Si', role: 'Brilho e melodia; vizinha da 1ª nas frases.' },
    { number: 1, midi: 64, label: '1ª · Mi aguda', role: 'A voz mais alta: melodia e o brilho final do acorde.' },
  ],
  cavaco: [
    { number: 4, midi: 62, label: '4ª · Ré grave', role: 'A mais grave do cavaco — ainda assim aguda: é o “baixo” da roda.' },
    { number: 3, midi: 67, label: '3ª · Sol', role: 'Centro do acorde de Sol que o cavaco já traz nas cordas soltas.' },
    { number: 2, midi: 71, label: '2ª · Si', role: 'A terça do Sol: é ela que diz “maior” no acorde solto.' },
    { number: 1, midi: 74, label: '1ª · Ré aguda', role: 'A mais aguda: corta a roda e carrega a levada.' },
  ],
};

export function stringFrequency(def: StringDef): number {
  return midiToFrequency(def.midi);
}

/* ------------------------------------------------------------------ */
/* Cents e veredito de afinação                                        */
/* ------------------------------------------------------------------ */

/** Desvio em cents de uma frequência em relação à nota-alvo (MIDI). */
export function centsFromTarget(frequency: number, targetMidi: number): number {
  if (!Number.isFinite(frequency) || frequency <= 0) return Number.NaN;
  return Math.round(1200 * Math.log2(frequency / midiToFrequency(targetMidi)));
}

/**
 * O microfone às vezes lê a corda uma oitava acima (harmônico forte).
 * Dobra a frequência por oitavas até ficar na vizinhança do alvo,
 * para o medidor de cents não acusar “1200 cents alto” numa corda certa.
 */
export function foldToTarget(frequency: number, targetMidi: number): number {
  if (!Number.isFinite(frequency) || frequency <= 0) return frequency;
  const target = midiToFrequency(targetMidi);
  let f = frequency;
  while (f > target * Math.SQRT2) f /= 2;
  while (f < target / Math.SQRT2) f *= 2;
  return f;
}

export type TuningState = 'afinado' | 'quase' | 'alto' | 'baixo';

export interface TuningAssessment {
  state: TuningState;
  /** Instrução curta para a mão na tarraxa. */
  hint: string;
}

/**
 * Veredito para corda (mais exigente que voz): afinado até ±12 cents,
 * “quase” até ±35, fora disso alto/baixo com instrução de tarraxa.
 */
export function tuningAssessment(cents: number): TuningAssessment {
  const abs = Math.abs(cents);
  if (abs <= 12) return { state: 'afinado', hint: 'Afinado. Tire a mão da tarraxa e ouça a corda respirar.' };
  if (abs <= 35) {
    return cents > 0
      ? { state: 'quase', hint: 'Quase: um fio alto. Solte a tarraxa só um cabelo.' }
      : { state: 'quase', hint: 'Quase: um fio baixo. Aperte a tarraxa só um cabelo.' };
  }
  return cents > 0
    ? { state: 'alto', hint: 'Alto: solte a tarraxa devagar, tocando a corda sem parar.' }
    : { state: 'baixo', hint: 'Baixo: aperte a tarraxa devagar, tocando a corda sem parar.' };
}

/** A nota detectada é a nota-alvo (aceitando oitava) e está perto o bastante? */
export function noteMatchesTarget(
  detectedMidi: number,
  detectedCents: number,
  targetMidi: number,
  toleranceCents = 40,
): boolean {
  const sameClass = ((detectedMidi - targetMidi) % 12 + 12) % 12 === 0;
  return sameClass && Math.abs(detectedCents) <= toleranceCents;
}

/* ------------------------------------------------------------------ */
/* Acordes: casas, dedos e notas reais                                 */
/* ------------------------------------------------------------------ */

export interface ChordDef {
  id: string;
  /** Cifra como o aluno lê: Em, Am, C, G, D, D7. */
  symbol: string;
  /** Nome por extenso em português. */
  name: string;
  instrument: StringInstrument;
  /**
   * Casa por corda, da mais grave para a mais aguda.
   * 0 = corda solta, -1 = não tocar (× no diagrama).
   */
  frets: number[];
  /** Dedo por corda (1 indicador … 4 mínimo), 0 = solta/não tocar. */
  fingers: number[];
  /** Dica de mão esquerda / leitura do desenho. */
  tip: string;
}

export const CHORDS: ChordDef[] = [
  /* Violão — os cinco primeiros acordes que abrem o repertório. */
  {
    id: 'violao-em', symbol: 'Em', name: 'Mi menor', instrument: 'violao',
    frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0],
    tip: 'Dois dedos e o resto solto: é o acorde mais generoso do violão. Ouça as seis cordas soando.',
  },
  {
    id: 'violao-am', symbol: 'Am', name: 'Lá menor', instrument: 'violao',
    frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0],
    tip: 'A 6ª corda fica de fora: o baixo é o Lá solto da 5ª. Indicador na 2ª corda, casa 1.',
  },
  {
    id: 'violao-c', symbol: 'C', name: 'Dó maior', instrument: 'violao',
    frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0],
    tip: 'Mesmo desenho do Am, com o anelar descendo para a 5ª corda, casa 3 — o baixo vira Dó.',
  },
  {
    id: 'violao-g', symbol: 'G', name: 'Sol maior', instrument: 'violao',
    frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3],
    tip: 'Três cordas soltas no meio e Sol nas duas pontas: o acorde mais aberto e brilhante dos cinco.',
  },
  {
    id: 'violao-d', symbol: 'D', name: 'Ré maior', instrument: 'violao',
    frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2],
    tip: 'Só as quatro cordas agudas: triângulo na ponta do braço, baixo no Ré solto da 4ª.',
  },
  /* Cavaquinho — afinação Ré-Sol-Si-Ré já nasce em Sol maior. */
  {
    id: 'cavaco-g', symbol: 'G', name: 'Sol maior', instrument: 'cavaco',
    frets: [0, 0, 0, 0], fingers: [0, 0, 0, 0],
    tip: 'Nenhum dedo: as cordas soltas do cavaco já formam Sol maior. É por isso que ele manda na roda.',
  },
  {
    id: 'cavaco-em', symbol: 'Em', name: 'Mi menor', instrument: 'cavaco',
    frets: [2, 0, 0, 2], fingers: [1, 0, 0, 2],
    tip: 'Casa 2 nas duas pontas e o meio solto: o menor que conversa com o Sol da roda.',
  },
  {
    id: 'cavaco-c', symbol: 'C', name: 'Dó maior', instrument: 'cavaco',
    frets: [2, 0, 1, 2], fingers: [2, 0, 1, 3],
    tip: 'Indicador na 2ª corda, casa 1; as pontas sobem para a casa 2. Dó com o Mi no baixo.',
  },
  {
    id: 'cavaco-d7', symbol: 'D7', name: 'Ré com sétima', instrument: 'cavaco',
    frets: [4, 2, 1, 0], fingers: [3, 2, 1, 0],
    tip: 'Escadinha 4-2-1 e a 1ª solta: o acorde que pede para voltar ao Sol. Ouça a tensão resolver.',
  },
];

export function chordsFor(instrument: StringInstrument): ChordDef[] {
  return CHORDS.filter((c) => c.instrument === instrument);
}

/**
 * Nota MIDI de cada corda no acorde (grave → aguda);
 * null onde a corda não é tocada (×).
 */
export function chordNotes(chord: ChordDef): (number | null)[] {
  const strings = STRINGS[chord.instrument];
  return chord.frets.map((fret, i) => (fret < 0 ? null : strings[i].midi + fret));
}

/** Classes de altura do acorde, sem repetição, em ordem de aparição. */
export function chordPitchClasses(chord: ChordDef): string[] {
  const seen: string[] = [];
  for (const midi of chordNotes(chord)) {
    if (midi === null) continue;
    const name = NOTE_NAMES[((midi % 12) + 12) % 12];
    if (!seen.includes(name)) seen.push(name);
  }
  return seen;
}

export interface ChordStringStep {
  /** Índice da corda (0 = mais grave). */
  stringIndex: number;
  string: StringDef;
  fret: number;
  midi: number;
  note: string;
}

/** Sequência corda a corda (arpejo guiado) só com as cordas que soam. */
export function chordStringSteps(chord: ChordDef): ChordStringStep[] {
  const strings = STRINGS[chord.instrument];
  const steps: ChordStringStep[] = [];
  chord.frets.forEach((fret, i) => {
    if (fret < 0) return;
    const midi = strings[i].midi + fret;
    steps.push({ stringIndex: i, string: strings[i], fret, midi, note: noteLabel(midi) });
  });
  return steps;
}

/* ------------------------------------------------------------------ */
/* Ritmos: grade de 8 semicolcheias (2 tempos, repete)                 */
/* ------------------------------------------------------------------ */

export type RhythmHit = 'acento' | 'toque' | 'abafado' | 'antecipacao' | 'pausa';

export const RHYTHM_HIT_LABEL: Record<RhythmHit, string> = {
  acento: 'Acento — batida forte para baixo',
  toque: 'Toque — batida leve',
  abafado: 'Abafado — mão encosta e corta o som (percussão)',
  antecipacao: 'Antecipação — o acorde do próximo compasso entra adiantado, na última semicolcheia',
  pausa: 'Pausa — silêncio que também é ritmo',
};

export const RHYTHM_HIT_SYMBOL: Record<RhythmHit, string> = {
  acento: '●',
  toque: '○',
  abafado: '✕',
  antecipacao: '↪',
  pausa: '·',
};

/** Contagem das 8 semicolcheias de 2 tempos. */
export const RHYTHM_COUNT = ['1', 'e', '+', 'a', '2', 'e', '+', 'a'] as const;

export interface RhythmPattern {
  id: string;
  name: string;
  instruments: StringInstrument[];
  /** 8 semicolcheias = 2 tempos; o desenho repete. */
  steps: RhythmHit[];
  bpmStart: number;
  bpmRange: [number, number];
  description: string;
}

export const RHYTHM_PATTERNS: RhythmPattern[] = [
  {
    id: 'samba-violao', name: 'Samba no violão', instruments: ['violao'],
    steps: ['acento', 'abafado', 'toque', 'abafado', 'acento', 'abafado', 'toque', 'antecipacao'],
    bpmStart: 84, bpmRange: [60, 132],
    description: 'O coração do samba em 2/4: acento nos tempos, abafado costurando e a antecipação empurrando para o próximo compasso.',
  },
  {
    id: 'bossa', name: 'Bossa nova (batida simplificada)', instruments: ['violao'],
    steps: ['acento', 'pausa', 'abafado', 'toque', 'pausa', 'acento', 'abafado', 'antecipacao'],
    bpmStart: 76, bpmRange: [56, 112],
    description: 'Demonstração simplificada da batida: respiros, abafado seco e o acorde chegando adiantado — a síncope elegante da bossa.',
  },
  {
    id: 'baiao', name: 'Baião / forró (levada)', instruments: ['violao'],
    steps: ['acento', 'pausa', 'toque', 'abafado', 'pausa', 'toque', 'acento', 'pausa'],
    bpmStart: 92, bpmRange: [64, 140],
    description: 'O balanço do baião traduzido para a mão direita: forte, respiro, resposta — e o corpo já quer dançar.',
  },
  {
    id: 'balada-pop', name: 'Balada / pop (meio compasso)', instruments: ['violao', 'cavaco'],
    steps: ['acento', 'toque', 'toque', 'abafado', 'acento', 'toque', 'toque', 'antecipacao'],
    bpmStart: 80, bpmRange: [56, 128],
    description: 'A levada que sustenta metade das canções: constante, com o abafado marcando e a antecipação ligando os compassos.',
  },
  {
    id: 'samba-cavaco', name: 'Samba de cavaco na roda', instruments: ['cavaco'],
    steps: ['toque', 'abafado', 'acento', 'abafado', 'toque', 'abafado', 'acento', 'antecipacao'],
    bpmStart: 96, bpmRange: [66, 150],
    description: 'A levada clássica do cavaco: semicolcheia contínua, acento no contratempo e antecipação chamando a roda.',
  },
  {
    id: 'pagode', name: 'Pagode (levada com respiro)', instruments: ['cavaco'],
    steps: ['acento', 'abafado', 'toque', 'pausa', 'toque', 'abafado', 'acento', 'antecipacao'],
    bpmStart: 88, bpmRange: [60, 140],
    description: 'Mais espaço que o samba de roda: o respiro no meio deixa o refrão respirar e o breque aparecer.',
  },
  {
    id: 'choro', name: 'Choro (palhetada contínua)', instruments: ['cavaco'],
    steps: ['acento', 'toque', 'toque', 'toque', 'acento', 'toque', 'toque', 'toque'],
    bpmStart: 100, bpmRange: [66, 160],
    description: 'Palheta sem parar, acento só nos tempos: a base sobre a qual o choro desenha as frases.',
  },
];

export function patternsFor(instrument: StringInstrument): RhythmPattern[] {
  return RHYTHM_PATTERNS.filter((p) => p.instruments.includes(instrument));
}

/** Duração de uma semicolcheia em ms para o BPM dado (BPM = tempos/min). */
export function stepDurationMs(bpm: number): number {
  return 60000 / bpm / 4;
}

export function clampBpm(bpm: number, pattern: RhythmPattern): number {
  return Math.max(pattern.bpmRange[0], Math.min(pattern.bpmRange[1], Math.round(bpm)));
}

/* ------------------------------------------------------------------ */
/* Mapa de peças do instrumento                                        */
/* ------------------------------------------------------------------ */

export interface InstrumentPart {
  id: string;
  name: string;
  /** Papel da peça no som, em linguagem de aluno. */
  role: string;
  /** Posição do botão no desenho, em % da largura/altura da caixa. */
  x: number;
  y: number;
}

export const INSTRUMENT_PARTS: Record<StringInstrument, InstrumentPart[]> = {
  violao: [
    { id: 'tarraxas', name: 'Tarraxas', role: 'Enrolam as cordas e decidem a afinação: um fio de giro muda os cents que o medidor mostra.', x: 50, y: 4 },
    { id: 'cabeca', name: 'Cabeça (mão)', role: 'Segura as tarraxas e equilibra o instrumento; o ângulo dela pressiona as cordas contra a pestana.', x: 50, y: 11 },
    { id: 'pestana', name: 'Pestana', role: 'A régua onde as cordas soltas nascem: define a altura e o espaçamento na entrada do braço.', x: 50, y: 18 },
    { id: 'braco', name: 'Braço', role: 'A estrada da mão esquerda: o comprimento dele define a escala e a tensão das cordas.', x: 38, y: 32 },
    { id: 'trastes', name: 'Trastes e escala', role: 'Cada traste encurta a corda um semitom: é a régua que transforma posição em nota.', x: 62, y: 40 },
    { id: 'cordas', name: 'Cordas', role: 'Quem vibra de verdade: nylon macio nas agudas, bordão enrolado nos graves. Toque para ouvir as seis soltas.', x: 50, y: 58 },
    { id: 'boca', name: 'Boca', role: 'A janela do som: o ar da caixa sai por ela e projeta a voz do violão para a sala.', x: 50, y: 68 },
    { id: 'tampo', name: 'Tampo', role: 'A pele do tambor: a madeira fina que vibra e dá o timbre — é aqui que mora o “som da madeira”. Toque para ouvir a batida surda.', x: 24, y: 78 },
    { id: 'cavalete', name: 'Cavalete e rastilho', role: 'A ponte que entrega a vibração das cordas ao tampo; a altura do rastilho decide a maciez ao tocar.', x: 50, y: 86 },
    { id: 'caixa', name: 'Caixa (fundo e laterais)', role: 'A câmara de ar que amplifica: sem caixa, a corda sozinha quase não se ouve.', x: 78, y: 82 },
  ],
  cavaco: [
    { id: 'tarraxas', name: 'Tarraxas', role: 'Afinação do cavaco é sensível: corda de aço curta muda de cents com um toque mínimo.', x: 50, y: 4 },
    { id: 'cabeca', name: 'Cabeça (mão)', role: 'Pequena e leve, para o cavaco dançar na mão de quem toca na roda.', x: 50, y: 11 },
    { id: 'pestana', name: 'Pestana', role: 'Onde nascem as cordas soltas Ré-Sol-Si-Ré: o Sol maior que o cavaco já traz de fábrica.', x: 50, y: 18 },
    { id: 'braco', name: 'Braço', role: 'Curto e estreito: as casas são juntinhas e a mão esquerda voa entre os acordes.', x: 38, y: 32 },
    { id: 'trastes', name: 'Trastes e escala', role: 'Cada traste, um semitom: no cavaco, três casas já mudam o acorde de lugar na roda.', x: 62, y: 40 },
    { id: 'cordas', name: 'Cordas de aço', role: 'Quatro cordas de aço, brilho que corta a roda. Toque para ouvir as quatro soltas.', x: 50, y: 58 },
    { id: 'boca', name: 'Boca', role: 'Pequena, mas projeta longe: é por ela que o cavaco conversa com o pandeiro.', x: 50, y: 68 },
    { id: 'tampo', name: 'Tampo', role: 'Madeira fina que responde ao ataque da palheta: o estalo percussivo da levada nasce aqui. Toque para ouvir a batida surda.', x: 24, y: 78 },
    { id: 'cavalete', name: 'Cavalete e rastilho', role: 'Entrega a vibração ao tampo; no cavaco, ele também aguenta a pressão da palhetada contínua.', x: 50, y: 86 },
    { id: 'caixa', name: 'Caixa (corpo pequeno)', role: 'Corpo pequeno, som agudo e presente: feito para ser ouvido no meio da roda, não sozinho.', x: 78, y: 82 },
  ],
};

/* ------------------------------------------------------------------ */
/* Aberturas ouvir-primeiro (24 seções) e modo do laboratório          */
/* ------------------------------------------------------------------ */

/**
 * Abertura ouvir → ver → tocar → nomear por seção, no padrão do
 * laboratório de ouvido: som primeiro, nome depois.
 * Chave: `${courseId}:${sectionIndex}` (12 seções por curso).
 */
export const STRING_SECTION_OPENINGS: Record<string, string> = {
  /* Violão — da madeira ao som */
  [`${VIOLAO_COURSE_ID}:0`]: 'Antes da história: ouça um violão sozinho por um minuto e repare que ele é baixo, harmonia e percussão ao mesmo tempo. O nome disso vem depois do som.',
  [`${VIOLAO_COURSE_ID}:1`]: 'Antes dos nomes das peças: toque no mapa do instrumento abaixo, ouça as cordas soltas e a batida surda no tampo. Cada peça entra pelo papel dela no som.',
  [`${VIOLAO_COURSE_ID}:2`]: 'Antes da postura “certa”: abrace o violão, toque as cordas soltas com o polegar e sinta onde o corpo dele encosta no seu. Conforto que soa bem vem antes da regra.',
  [`${VIOLAO_COURSE_ID}:3`]: 'Antes do dedilhado nomeado: alterne polegar nos graves e dedos nos agudos, devagar, ouvindo a conversa entre baixo e melodia. O padrão ganha nome depois que a mão entende.',
  [`${VIOLAO_COURSE_ID}:4`]: 'Antes do mapa do braço: suba uma corda casa a casa ouvindo a nota crescer de semitom em semitom. A escala do braço só nomeia o caminho que o ouvido já andou.',
  [`${VIOLAO_COURSE_ID}:5`]: 'Antes de girar a tarraxa: ouça a referência de cada corda no laboratório abaixo, toque a sua e deixe o curso escutar os cents. Afinar é igualar dois sons, não obedecer a um aparelho.',
  [`${VIOLAO_COURSE_ID}:6`]: 'Antes de ler cifra: ouça uma música que você ama e tente cantar o baixo dela. A cifra registra a harmonia que o ouvido já percebeu.',
  [`${VIOLAO_COURSE_ID}:7`]: 'Antes da escala desenhada: cante uma frase curta e ache as notas dela numa corda só. O desenho da escala vem depois da frase ouvida.',
  [`${VIOLAO_COURSE_ID}:8`]: 'Antes do diagrama: ouça Em, Am, C, G e D no laboratório abaixo, corda a corda e inteiros, e sinta quem repousa e quem pede caminho. O desenho das casas entra por último.',
  [`${VIOLAO_COURSE_ID}:9`]: 'Antes de contar semicolcheia: palmeie junto com a levada do laboratório abaixo e sinta o abafado e a antecipação no corpo. A grade só desenha o balanço que você já fez.',
  [`${VIOLAO_COURSE_ID}:10`]: 'Antes do repertório escrito: ouça a música inteira marcando onde a harmonia muda, sem tocar. Quem ouve a forma toca a música, não só os acordes.',
  [`${VIOLAO_COURSE_ID}:11`]: 'Antes de gravar: toque sua música para alguém — ou para o gravador do celular — e ouça onde a mão hesita. O próximo estudo nasce dessa escuta, não de uma lista.',

  /* Cavaquinho — da madeira à roda */
  [`${CAVACO_COURSE_ID}:0`]: 'Antes da história: ouça uma roda de samba e ache o cavaco no meio — ele é a costura aguda que segura a harmonia e empurra o ritmo. O nome do papel vem depois.',
  [`${CAVACO_COURSE_ID}:1`]: 'Antes dos nomes das peças: toque no mapa do cavaquinho abaixo, ouça as quatro cordas de aço soltas e a batida no tampo. Cada peça entra pelo papel dela no som da roda.',
  [`${CAVACO_COURSE_ID}:2`]: 'Antes de qualquer acorde: ouça as cordas soltas Ré-Sol-Si-Ré na referência abaixo e perceba que já soa um acorde inteiro. O cavaco nasce afinado em Sol maior — o nome vem depois do susto bom.',
  [`${CAVACO_COURSE_ID}:3`]: 'Antes da técnica de palheta: palhete as cordas soltas para baixo e para cima, bem devagar, ouvindo o ataque ficar igual dos dois lados. Velocidade é consequência, não começo.',
  [`${CAVACO_COURSE_ID}:4`]: 'Antes do mapa do braço: suba a 1ª corda casa a casa e ouça a nota crescer. No braço curto do cavaco, poucas casas mudam tudo — o ouvido aprende antes do desenho.',
  [`${CAVACO_COURSE_ID}:5`]: 'Antes de girar a tarraxa: ouça a referência corda a corda no laboratório abaixo, toque a sua e deixe o curso escutar os cents. Corda de aço curta pede mão leve.',
  [`${CAVACO_COURSE_ID}:6`]: 'Antes das frases desenhadas: cante um lick curto de samba e ache as notas dele no braço. A frase do cavaco nasce cantada, a digitação só acompanha.',
  [`${CAVACO_COURSE_ID}:7`]: 'Antes do diagrama: ouça G, Em, C e D7 no laboratório abaixo — repare que o G não pede dedo nenhum e o D7 pede para voltar. O desenho das casas entra por último.',
  [`${CAVACO_COURSE_ID}:8`]: 'Antes de contar: palmeie junto com a levada de samba do laboratório abaixo e sinta o acento no contratempo. A grade de semicolcheias só desenha o que o corpo já balançou.',
  [`${CAVACO_COURSE_ID}:9`]: 'Antes do breque nomeado: ouça a levada parar e voltar no laboratório abaixo, com a antecipação chamando a roda. O nome do recurso vem depois do arrepio.',
  [`${CAVACO_COURSE_ID}:10`]: 'Antes do repertório escrito: ouça um samba inteiro só seguindo o cavaco — onde ele segura, onde ele chama, onde ele cala. A roda se aprende ouvindo a roda.',
  [`${CAVACO_COURSE_ID}:11`]: 'Antes de entrar na roda: toque sua levada gravando no celular e ouça se ela sustenta dois minutos sem cansar. Quem aguenta a levada ganha o lugar na roda.',
};

const LAB_BY_SECTION: Record<string, StringLabMode> = {
  [`${VIOLAO_COURSE_ID}:1`]: 'mapa',
  [`${VIOLAO_COURSE_ID}:5`]: 'afinar',
  [`${VIOLAO_COURSE_ID}:8`]: 'acordes',
  [`${VIOLAO_COURSE_ID}:9`]: 'ritmo',
  [`${CAVACO_COURSE_ID}:1`]: 'mapa',
  [`${CAVACO_COURSE_ID}:2`]: 'referencia',
  [`${CAVACO_COURSE_ID}:5`]: 'afinar',
  [`${CAVACO_COURSE_ID}:7`]: 'acordes',
  [`${CAVACO_COURSE_ID}:8`]: 'ritmo',
  [`${CAVACO_COURSE_ID}:9`]: 'ritmo',
};

export function stringSectionOpening(courseId: string, sectionIndex: number): string | null {
  return STRING_SECTION_OPENINGS[`${courseId}:${sectionIndex}`] ?? null;
}

export function stringLabMode(courseId: string, sectionIndex: number): StringLabMode | null {
  return LAB_BY_SECTION[`${courseId}:${sectionIndex}`] ?? null;
}
