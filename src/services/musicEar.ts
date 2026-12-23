/**
 * Lógica pura do laboratório de ouvido HENIZA Cult ("o curso escuta você").
 * Sem DOM, sem rede: frequência → nota, autocorrelação para detecção de
 * altura no aparelho, campo harmônico e exercícios de tirar de ouvido.
 * Testado em scripts/test-music-ear.ts.
 */

export const NOTE_NAMES = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'] as const;

export interface DetectedNote {
  /** Número MIDI da nota mais próxima (69 = Lá4 = 440 Hz). */
  midi: number;
  name: string;
  octave: number;
  /** Desvio em cents da nota exata: positivo = alto (sharp), negativo = baixo (flat). */
  cents: number;
  frequency: number;
}

export function frequencyToNote(frequency: number): DetectedNote | null {
  if (!Number.isFinite(frequency) || frequency < 50 || frequency > 2000) return null;
  const exact = 69 + 12 * Math.log2(frequency / 440);
  const midi = Math.round(exact);
  const cents = Math.round((exact - midi) * 100);
  return {
    midi,
    name: NOTE_NAMES[((midi % 12) + 12) % 12],
    octave: Math.floor(midi / 12) - 1,
    cents,
    frequency,
  };
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function noteLabel(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

/** Veredito de afinação para o aluno: afinado dentro de ±25 cents. */
export function tuningVerdict(cents: number): 'afinado' | 'alto' | 'baixo' {
  if (Math.abs(cents) <= 25) return 'afinado';
  return cents > 0 ? 'alto' : 'baixo';
}

/**
 * Detecção de altura por autocorrelação normalizada (algoritmo clássico
 * de Chris Wilson / pitchdetect, reimplementado). Roda no aparelho sobre
 * o buffer do microfone; nenhum áudio sai do navegador.
 * Retorna a frequência fundamental em Hz ou -1 sem altura confiável.
 */
export function autoCorrelate(buffer: Float32Array, sampleRate: number): number {
  const size = buffer.length;
  let rms = 0;
  for (let i = 0; i < size; i++) rms += buffer[i] * buffer[i];
  rms = Math.sqrt(rms / size);
  if (rms < 0.01) return -1; // silêncio / ruído de fundo

  // Recorta pontas abaixo do limiar para reduzir erro de borda.
  const threshold = 0.2;
  let start = 0;
  let end = size - 1;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buffer[i]) < threshold) { start = i; break; }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buffer[size - i]) < threshold) { end = size - i; break; }
  }
  const trimmed = buffer.slice(start, end);
  const n = trimmed.length;
  if (n < 64) return -1;

  const correlations = new Float32Array(n);
  for (let lag = 0; lag < n; lag++) {
    let sum = 0;
    for (let i = 0; i < n - lag; i++) sum += trimmed[i] * trimmed[i + lag];
    correlations[lag] = sum;
  }

  // Pula a descida inicial e procura o pico seguinte.
  let d = 0;
  while (d < n - 1 && correlations[d] > correlations[d + 1]) d++;
  let maxValue = -1;
  let maxLag = -1;
  for (let i = d; i < n; i++) {
    if (correlations[i] > maxValue) { maxValue = correlations[i]; maxLag = i; }
  }
  if (maxLag <= 0) return -1;

  // Interpolação parabólica para precisão sub-amostra.
  let shift = 0;
  if (maxLag > 0 && maxLag < n - 1) {
    const a = correlations[maxLag - 1];
    const b = correlations[maxLag];
    const c = correlations[maxLag + 1];
    const denom = a - 2 * b + c;
    if (denom !== 0) shift = 0.5 * (a - c) / denom;
  }
  const frequency = sampleRate / (maxLag + shift);
  if (frequency < 50 || frequency > 2000) return -1;
  // Confiança: pico precisa ser fração relevante da energia total.
  if (correlations[0] > 0 && maxValue / correlations[0] < 0.3) return -1;
  return frequency;
}

/** Mediana simples para estabilizar leituras do microfone. */
export function median(values: number[]): number {
  if (!values.length) return -1;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/* ------------------------------------------------------------------ */
/* Mapa harmônico vivo: campo harmônico maior como rede de nós.       */
/* ------------------------------------------------------------------ */

export interface HarmonicDegree {
  degree: string; // I, ii, iii, IV, V, vi, vii°
  /** Semitons da fundamental a partir da tônica. */
  rootOffset: number;
  quality: 'maior' | 'menor' | 'diminuto';
  /** Intervalos da tríade a partir da fundamental. */
  triad: number[];
  func: 'repouso' | 'caminho' | 'tensão';
  /** Graus para onde este costuma andar (índices 0-6). */
  goesTo: number[];
}

export const MAJOR_FIELD: HarmonicDegree[] = [
  { degree: 'I', rootOffset: 0, quality: 'maior', triad: [0, 4, 7], func: 'repouso', goesTo: [5, 3, 4] },
  { degree: 'ii', rootOffset: 2, quality: 'menor', triad: [0, 3, 7], func: 'caminho', goesTo: [4, 6] },
  { degree: 'iii', rootOffset: 4, quality: 'menor', triad: [0, 3, 7], func: 'repouso', goesTo: [5, 3] },
  { degree: 'IV', rootOffset: 5, quality: 'maior', triad: [0, 4, 7], func: 'caminho', goesTo: [4, 0, 1] },
  { degree: 'V', rootOffset: 7, quality: 'maior', triad: [0, 4, 7], func: 'tensão', goesTo: [0, 5] },
  { degree: 'vi', rootOffset: 9, quality: 'menor', triad: [0, 3, 7], func: 'repouso', goesTo: [3, 1, 4] },
  { degree: 'vii°', rootOffset: 11, quality: 'diminuto', triad: [0, 3, 6], func: 'tensão', goesTo: [0] },
];

/** Nome do acorde do grau num tom (tônica em MIDI). Ex.: tom Dó, grau V → "Sol". */
export function degreeChordName(tonicMidi: number, degreeIndex: number): string {
  const deg = MAJOR_FIELD[degreeIndex];
  const root = NOTE_NAMES[(((tonicMidi + deg.rootOffset) % 12) + 12) % 12];
  if (deg.quality === 'menor') return `${root}m`;
  if (deg.quality === 'diminuto') return `${root}°`;
  return root;
}

/** Notas MIDI da tríade do grau, na região da tônica dada. */
export function degreeChordNotes(tonicMidi: number, degreeIndex: number): number[] {
  const deg = MAJOR_FIELD[degreeIndex];
  return deg.triad.map((i) => tonicMidi + deg.rootOffset + i);
}

/* ------------------------------------------------------------------ */
/* Tirar de ouvido em fatias: frases curtas sobre centro tonal.       */
/* ------------------------------------------------------------------ */

/** Escala maior em semitons a partir da tônica. */
export const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];

export interface EarPhrase {
  /** Notas MIDI da frase, na ordem. */
  notes: number[];
  tonicMidi: number;
}

/**
 * Gera frase de 2–5 notas da escala maior ao redor da tônica, com passo
 * melódico limitado (ouvido relativo se treina por distância curta).
 * `rand` injetável para teste determinístico.
 */
export function generateEarPhrase(
  tonicMidi: number,
  length: number,
  rand: () => number = Math.random,
): EarPhrase {
  const len = Math.max(2, Math.min(5, Math.round(length)));
  // Deslocamento em graus da escala a partir da tônica (0 = tônica).
  const degreeToSemitones = (d: number): number => {
    const octave = Math.floor(d / 7);
    return MAJOR_SCALE[d - octave * 7] + octave * 12;
  };
  let degree = 0;
  const notes: number[] = [tonicMidi]; // centro tonal claro na abertura
  for (let i = 1; i < len; i++) {
    const step = Math.floor(rand() * 5) - 2; // -2..+2 graus
    degree = Math.max(-3, Math.min(7, degree + step));
    notes.push(tonicMidi + degreeToSemitones(degree));
  }
  return { notes, tonicMidi };
}

/** Compara a resposta cantada (MIDI detectado) com a nota alvo, aceitando oitava. */
export function pitchClassMatches(detectedMidi: number, targetMidi: number): boolean {
  return ((detectedMidi - targetMidi) % 12 + 12) % 12 === 0;
}
