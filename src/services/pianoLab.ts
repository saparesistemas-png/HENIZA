/**
 * Lógica pura do laboratório vivo de piano HENIZA Cult
 * (curso piano-cult-da-madeira-ao-som).
 * Sem DOM, sem rede: notas MIDI, teclado, tríades/inversões,
 * identificação de acorde, exercícios, cents do microfone,
 * padrões rítmicos brasileiros, progressões e anatomia.
 * Testado em scripts/test-piano-lab.ts.
 */

export const PIANO_COURSE_ID = 'piano-cult-da-madeira-ao-som';

/** Teclado do laboratório: Dó3 (48) a Dó5 (72) — 2 oitavas + o Dó final. */
export const KEYBOARD_START = 48;
export const KEYBOARD_END = 72;

export const NOTE_NAMES = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'] as const;

export function pitchClass(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

export function noteName(midi: number): string {
  return NOTE_NAMES[pitchClass(midi)];
}

export function noteLabel(midi: number): string {
  return `${noteName(midi)}${Math.floor(midi / 12) - 1}`;
}

export function isBlackKey(midi: number): boolean {
  return [1, 3, 6, 8, 10].includes(pitchClass(midi));
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export interface PianoKey {
  midi: number;
  name: string;
  label: string;
  black: boolean;
  /** Índice entre as teclas brancas (para posicionar as pretas). */
  whiteIndex: number;
}

/** Teclas de `start` a `end` inclusive, com posição para desenho responsivo. */
export function keyboardKeys(start = KEYBOARD_START, end = KEYBOARD_END): PianoKey[] {
  const keys: PianoKey[] = [];
  let whites = 0;
  for (let midi = start; midi <= end; midi++) {
    const black = isBlackKey(midi);
    keys.push({
      midi,
      name: noteName(midi),
      label: noteLabel(midi),
      black,
      // Preta fica sobre a fronteira depois da branca anterior.
      whiteIndex: black ? whites - 1 : whites,
    });
    if (!black) whites++;
  }
  return keys;
}

export function whiteKeyCount(start = KEYBOARD_START, end = KEYBOARD_END): number {
  let n = 0;
  for (let midi = start; midi <= end; midi++) if (!isBlackKey(midi)) n++;
  return n;
}

/* ------------------------------------------------------------------ */
/* Tríades, inversões e identificação                                 */
/* ------------------------------------------------------------------ */

export type TriadQuality = 'maior' | 'menor' | 'diminuto' | 'aumentado';

export const TRIAD_INTERVALS: Record<TriadQuality, number[]> = {
  maior: [0, 4, 7],
  menor: [0, 3, 7],
  diminuto: [0, 3, 6],
  aumentado: [0, 4, 8],
};

export const QUALITY_SUFFIX: Record<TriadQuality, string> = {
  maior: '',
  menor: 'm',
  diminuto: '°',
  aumentado: '+',
};

/**
 * Notas da tríade. Inversão 0 = fundamental no baixo, 1 = terça no baixo,
 * 2 = quinta no baixo (a nota que sai sobe uma oitava).
 */
export function buildTriad(rootMidi: number, quality: TriadQuality, inversion = 0): number[] {
  const inv = ((inversion % 3) + 3) % 3;
  const base = TRIAD_INTERVALS[quality].map((i) => rootMidi + i);
  const rotated = base.map((n, i) => (i < inv ? n + 12 : n));
  return rotated.sort((a, b) => a - b);
}

export interface IdentifiedChord {
  rootPc: number;
  rootName: string;
  quality: TriadQuality;
  /** 0 fundamental, 1 primeira inversão, 2 segunda inversão. */
  inversion: number;
  bassPc: number;
  /** Ex.: "Dó", "Rém", "Si°", "Sol+" — com "/Mi" quando invertido. */
  shortName: string;
  /** Ex.: "Dó maior", "Mi menor, 1ª inversão (baixo Sol)". */
  fullName: string;
}

const INVERSION_LABEL = ['posição fundamental', '1ª inversão', '2ª inversão'];

/** Identifica uma tríade a partir das notas tocadas (qualquer oitava). */
export function identifyChord(midis: number[]): IdentifiedChord | null {
  const unique = [...new Set(midis)].sort((a, b) => a - b);
  const pcs = [...new Set(unique.map(pitchClass))];
  if (pcs.length !== 3) return null;
  const bassPc = pitchClass(unique[0]);
  const qualities = Object.keys(TRIAD_INTERVALS) as TriadQuality[];
  for (const rootPc of pcs) {
    for (const quality of qualities) {
      const expected = TRIAD_INTERVALS[quality].map((i) => pitchClass(rootPc + i));
      if (!expected.every((pc) => pcs.includes(pc))) continue;
      // Aumentado é simétrico: a fundamental é a nota do baixo.
      if (quality === 'aumentado' && rootPc !== bassPc) continue;
      const inversion = expected.indexOf(bassPc);
      const rootName = NOTE_NAMES[rootPc];
      const shortName = `${rootName}${QUALITY_SUFFIX[quality]}${inversion > 0 ? `/${NOTE_NAMES[bassPc]}` : ''}`;
      const fullName = inversion === 0
        ? `${rootName} ${quality}`
        : `${rootName} ${quality}, ${INVERSION_LABEL[inversion]} (baixo ${NOTE_NAMES[bassPc]})`;
      return { rootPc, rootName, quality, inversion, bassPc, shortName, fullName };
    }
  }
  return null;
}

export interface ChordCheck {
  correct: boolean;
  /** Classes de altura que faltam (nomes). */
  missing: string[];
  /** Classes de altura sobrando (nomes). */
  extra: string[];
  /** Baixo confere com a inversão pedida. */
  bassOk: boolean;
}

/** Confere o acorde tocado na tela contra o alvo (nota + inversão). */
export function checkChordAnswer(selected: number[], target: number[]): ChordCheck {
  const selPcs = [...new Set(selected.map(pitchClass))];
  const tgtPcs = [...new Set(target.map(pitchClass))];
  const missing = tgtPcs.filter((pc) => !selPcs.includes(pc)).map((pc) => NOTE_NAMES[pc]);
  const extra = selPcs.filter((pc) => !tgtPcs.includes(pc)).map((pc) => NOTE_NAMES[pc]);
  const bassOk = selected.length > 0 && target.length > 0
    && pitchClass(Math.min(...selected)) === pitchClass(Math.min(...target));
  return { correct: missing.length === 0 && extra.length === 0 && bassOk, missing, extra, bassOk };
}

/* ------------------------------------------------------------------ */
/* Exercícios (rand injetável para teste determinístico)              */
/* ------------------------------------------------------------------ */

export interface NoteExercise {
  targetMidi: number;
  prompt: string;
}

export function generateNoteExercise(rand: () => number = Math.random): NoteExercise {
  const span = KEYBOARD_END - KEYBOARD_START + 1;
  const targetMidi = KEYBOARD_START + Math.floor(rand() * span);
  return { targetMidi, prompt: `Toque ${noteLabel(targetMidi)} no teclado` };
}

export interface ChordExercise {
  rootMidi: number;
  quality: TriadQuality;
  inversion: number;
  targetNotes: number[];
  prompt: string;
}

const EXERCISE_ROOTS = [48, 50, 52, 53, 55, 57]; // Dó Ré Mi Fá Sol Lá (região do teclado)
const EXERCISE_QUALITIES: TriadQuality[] = ['maior', 'menor', 'diminuto'];

export function generateChordExercise(rand: () => number = Math.random): ChordExercise {
  const rootMidi = EXERCISE_ROOTS[Math.floor(rand() * EXERCISE_ROOTS.length)];
  const quality = EXERCISE_QUALITIES[Math.floor(rand() * EXERCISE_QUALITIES.length)];
  const inversion = Math.floor(rand() * 3);
  const targetNotes = buildTriad(rootMidi, quality, inversion);
  const name = `${noteName(rootMidi)} ${quality}`;
  const prompt = inversion === 0
    ? `Monte ${name} (fundamental no baixo)`
    : `Monte ${name}, ${INVERSION_LABEL[inversion]} (baixo ${noteName(targetNotes[0])})`;
  return { rootMidi, quality, inversion, targetNotes, prompt };
}

/* ------------------------------------------------------------------ */
/* Microfone monofônico: cents em relação à nota-alvo                 */
/* ------------------------------------------------------------------ */

/**
 * Desvio total em cents da nota detectada para a nota-alvo, aceitando
 * qualquer oitava (cantar uma oitava acima conta como a mesma nota).
 * Positivo = alto, negativo = baixo.
 */
export function deviationCents(detectedMidi: number, detectedCents: number, targetMidi: number): number {
  const semitoneDiff = (((detectedMidi - targetMidi) % 12) + 18) % 12 - 6;
  return semitoneDiff * 100 + detectedCents;
}

export type CentsVerdict = 'afinado' | 'alto' | 'baixo' | 'outra-nota';

export function centsVerdict(deviation: number): CentsVerdict {
  if (Math.abs(deviation) <= 25) return 'afinado';
  if (Math.abs(deviation) > 50) return 'outra-nota';
  return deviation > 0 ? 'alto' : 'baixo';
}

/* ------------------------------------------------------------------ */
/* Anatomia: peças do piano e o papel de cada uma no som              */
/* ------------------------------------------------------------------ */

export interface PianoPart {
  id: string;
  name: string;
  role: string;
}

export const PIANO_PARTS: PianoPart[] = [
  { id: 'teclas', name: 'Teclas', role: 'Onde o dedo manda: 88 teclas no piano inteiro. Cada tecla é uma alavanca — não faz som sozinha, ela dispara o mecanismo.' },
  { id: 'martelos', name: 'Martelos', role: 'Cobertos de feltro, batem nas cordas e recuam na hora. É a batida do martelo que nasce o som — força da batida vira volume e brilho.' },
  { id: 'cordas', name: 'Cordas', role: 'Cordas de aço sob tensão enorme vibram na altura da nota. Graves são longas e enroladas em cobre; agudos, curtas e finas.' },
  { id: 'tabua', name: 'Tábua harmônica', role: 'A madeira fina sob as cordas: amplifica a vibração e espalha o som pelo ar. É o "alto-falante" acústico do piano — da madeira ao som.' },
  { id: 'abafadores', name: 'Abafadores', role: 'Feltros que encostam nas cordas e calam a nota quando você solta a tecla. Sem eles, tudo soaria misturado.' },
  { id: 'pedais', name: 'Pedais', role: 'O pedal direito levanta todos os abafadores: as notas continuam soando e se misturam. O esquerdo suaviza o ataque.' },
  { id: 'armacao', name: 'Armação de ferro', role: 'A chapa de ferro fundido que segura a tensão das cordas — toneladas de força. Sem ela, a madeira não aguentaria.' },
  { id: 'cravelhas', name: 'Cravelhas', role: 'Pinos onde as cordas se enrolam. O afinador gira cada cravelha um fiozinho para deixar a corda na altura exata.' },
  { id: 'tampa', name: 'Tampa', role: 'Aberta, projeta o som para a sala como um refletor; fechada, abafa e recolhe. É o volume "de palco" do piano de cauda.' },
];

/* ------------------------------------------------------------------ */
/* Harmonia: campo maior e progressões com condução de vozes          */
/* ------------------------------------------------------------------ */

export interface FieldDegree {
  degree: string;
  rootOffset: number;
  quality: TriadQuality;
  func: 'repouso' | 'caminho' | 'tensão';
}

export const PIANO_MAJOR_FIELD: FieldDegree[] = [
  { degree: 'I', rootOffset: 0, quality: 'maior', func: 'repouso' },
  { degree: 'ii', rootOffset: 2, quality: 'menor', func: 'caminho' },
  { degree: 'iii', rootOffset: 4, quality: 'menor', func: 'repouso' },
  { degree: 'IV', rootOffset: 5, quality: 'maior', func: 'caminho' },
  { degree: 'V', rootOffset: 7, quality: 'maior', func: 'tensão' },
  { degree: 'vi', rootOffset: 9, quality: 'menor', func: 'repouso' },
  { degree: 'vii°', rootOffset: 11, quality: 'diminuto', func: 'tensão' },
];

export interface Progression {
  id: string;
  label: string;
  /** Índices em PIANO_MAJOR_FIELD. */
  degrees: number[];
  hint: string;
}

export const PROGRESSIONS: Progression[] = [
  { id: 'pop', label: 'I – vi – IV – V', degrees: [0, 5, 3, 4], hint: 'A volta do pop e do louvor: repouso, queda suave, caminho e tensão pedindo o recomeço.' },
  { id: 'bossa', label: 'ii – V – I', degrees: [1, 4, 0], hint: 'A assinatura da bossa e do jazz: caminho, tensão e resolução em casa.' },
  { id: 'samba', label: 'I – V – vi – iii', degrees: [0, 4, 5, 2], hint: 'Descida cantável muito brasileira: ouça o baixo andar de grau em grau.' },
];

export interface ProgressionChord {
  degree: string;
  name: string;
  func: FieldDegree['func'];
  notes: number[];
}

/**
 * Acordes da progressão num tom, com inversões escolhidas para a mão
 * andar pouco (condução de vozes): cada acorde fica perto do anterior.
 */
export function progressionChords(tonicMidi: number, progressionId: string): ProgressionChord[] {
  const prog = PROGRESSIONS.find((p) => p.id === progressionId) ?? PROGRESSIONS[0];
  const result: ProgressionChord[] = [];
  let previous: number[] | null = null;
  for (const degreeIndex of prog.degrees) {
    const deg = PIANO_MAJOR_FIELD[degreeIndex];
    const root = tonicMidi + deg.rootOffset;
    let best = buildTriad(root, deg.quality, 0);
    if (previous) {
      let bestCost = Infinity;
      for (let inv = 0; inv < 3; inv++) {
        for (const shift of [-12, 0, 12]) {
          const candidate = buildTriad(root, deg.quality, inv).map((n) => n + shift);
          if (candidate[0] < KEYBOARD_START || candidate[2] > KEYBOARD_END) continue;
          const cost = candidate.reduce((sum, n, i) => sum + Math.abs(n - (previous as number[])[i]), 0);
          if (cost < bestCost) { bestCost = cost; best = candidate; }
        }
      }
    }
    result.push({
      degree: deg.degree,
      name: `${noteName(root)}${QUALITY_SUFFIX[deg.quality]}`,
      func: deg.func,
      notes: best,
    });
    previous = best;
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* Ritmos brasileiros tocáveis (grade de semicolcheias)               */
/* ------------------------------------------------------------------ */

export type RhythmId = 'samba' | 'bossa' | 'baiao' | 'valsa';

export interface RhythmStep {
  /** Baixo (mão esquerda): fundamental, quinta ou silêncio. */
  bass: 'root' | 'fifth' | null;
  /** Acorde curto da mão direita. */
  chord: boolean;
  accent: boolean;
}

export interface RhythmPattern {
  id: RhythmId;
  label: string;
  meter: string;
  defaultBpm: number;
  hint: string;
  /** 8 semicolcheias (2/4); valsa tem 12 (3/4) para não mentir o compasso. */
  steps: RhythmStep[];
}

const S = (bass: RhythmStep['bass'], chord: boolean, accent = false): RhythmStep => ({ bass, chord, accent });

export const RHYTHM_PATTERNS: RhythmPattern[] = [
  {
    id: 'samba',
    label: 'Samba',
    meter: '2/4 · 8 semicolcheias',
    defaultBpm: 96,
    hint: 'Baixo marcando os tempos como o surdo e acorde sincopado empurrando para frente. Toque nas células para mudar a levada.',
    steps: [
      S('root', false, true), S(null, false), S(null, true), S(null, true),
      S('fifth', false, true), S(null, false), S(null, true), S(null, true),
    ],
  },
  {
    id: 'bossa',
    label: 'Bossa nova',
    meter: '2/4 · 8 semicolcheias',
    defaultBpm: 72,
    hint: 'Baixo calmo e acorde deslocado — a síncope elegante que flutua sobre o tempo. Menos é mais.',
    steps: [
      S('root', true, true), S(null, false), S(null, false), S(null, true),
      S('fifth', false), S(null, false), S(null, true), S(null, false),
    ],
  },
  {
    id: 'baiao',
    label: 'Baião',
    meter: '2/4 · 8 semicolcheias',
    defaultBpm: 104,
    hint: 'O desenho da zabumba no baixo: tempo forte, resposta deslocada e o empurrão final do compasso.',
    steps: [
      S('root', false, true), S(null, false), S(null, true), S('root', false),
      S(null, true), S(null, false), S('fifth', false, true), S(null, true),
    ],
  },
  {
    id: 'valsa',
    label: 'Valsa',
    meter: '3/4 · 12 semicolcheias',
    defaultBpm: 84,
    hint: 'Um-dois-três: baixo no tempo 1 e acorde leve nos tempos 2 e 3. A grade cresce porque o compasso tem três tempos.',
    steps: [
      S('root', false, true), S(null, false), S(null, false), S(null, false),
      S(null, true), S(null, false), S(null, false), S(null, false),
      S(null, true), S(null, false), S(null, false), S(null, false),
    ],
  },
];

/** Duração de uma semicolcheia em segundos no BPM dado. */
export function stepDurationSeconds(bpm: number): number {
  return 60 / bpm / 4;
}

/* ------------------------------------------------------------------ */
/* Aberturas ouvir-primeiro e modo do laboratório por seção           */
/* ------------------------------------------------------------------ */

export type PianoLabMode = 'anatomia' | 'teclado' | 'acordes' | 'microfone' | 'ritmos' | 'harmonia';

/** Ouvir → Ver → Tocar → Nomear: o som abre cada seção, o nome vem depois. */
const SECTION_OPENINGS: Record<number, string> = {
  0: 'Antes de qualquer nome: ouça uma nota grave, uma média e uma aguda no piano e sinta onde cada uma mora no corpo. O curso inteiro é aprender a mandar nesses três lugares.',
  1: 'Antes do desenho: aperte uma tecla devagar e ouça o som nascer e morrer sozinho. Agora explore o mapa clicável abaixo e descubra quem fez o quê nesse som.',
  2: 'Antes da compra: ouça o mesmo acorde num acústico, num digital e num teclado leve e perceba o que muda no corpo e no bolso. Escolher instrumento é ouvir antes de pagar.',
  3: 'Antes de mexer: ouça uma nota desafinada batendo contra a vizinha e sinta o incômodo. Manutenção é saber o que cuidar em casa e o que é trabalho de técnico.',
  4: 'Antes da regra: toque uma nota com o dedo duro e outra com o peso do braço solto. Seu corpo ouve a diferença antes de qualquer regra de postura.',
  5: 'Antes do mapa: feche os olhos, toque os grupos de duas e três teclas pretas e sinta o desenho se repetir. O teclado abaixo confirma o que a mão já sabe.',
  6: 'Antes da fórmula: monte três notas pulando uma tecla branca de cada vez e ouça o acorde nascer. Tríade é o nome que damos a esse som depois que ele acontece.',
  7: 'Antes da pauta: cante uma melodia que você sabe e ache as notas no teclado de ouvido. Clave de sol e de fá só registram o que o ouvido já encontrou.',
  8: 'Antes de juntar: ouça a mão esquerda segurar um acorde enquanto a direita anda sozinha. O laboratório abaixo escuta nota a nota — duas mãos se juntam devagar, sem travar.',
  9: 'Antes da grade: palmeie junto com um samba e uma bossa e ache onde o corpo balança diferente. A levada tocável abaixo só desenha esse balanço.',
  10: 'Antes do campo harmônico: ouça um acorde pedir o próximo e sinta a tensão resolver. Harmonia é o nome dessa conversa entre acordes.',
  11: 'Antes do repertório: ouça sua música favorita de piano e escolha o trecho que você quer tocar primeiro. O projeto final nasce desse desejo ouvido.',
};

const LAB_BY_SECTION: Record<number, PianoLabMode> = {
  1: 'anatomia',
  5: 'teclado',
  6: 'acordes',
  8: 'microfone',
  9: 'ritmos',
  10: 'harmonia',
};

export function pianoSectionOpening(courseId: string, sectionIndex: number): string | null {
  if (courseId !== PIANO_COURSE_ID) return null;
  return SECTION_OPENINGS[sectionIndex] ?? null;
}

export function pianoLabMode(courseId: string, sectionIndex: number): PianoLabMode | null {
  if (courseId !== PIANO_COURSE_ID) return null;
  return LAB_BY_SECTION[sectionIndex] ?? null;
}
