/**
 * Lógica pura do laboratório vivo de viola caipira HENIZA EDUCA:
 * 6 afinações em 5 pares (10 cordas), acordes por função em cada
 * afinação, ritmos/ponteado em grade de 8 semicolcheias, mapa de
 * peças, harmonia/transposição, migração entre afinações e aberturas
 * ouvir-primeiro das 12 seções do curso.
 *
 * Convenção dos pares (a do violeiro): 1º par é o mais agudo, 5º par
 * é o mais grave. 1º e 2º pares são uníssonos (as duas cordas na
 * mesma nota); 3º, 4º e 5º são oitavados (corda grave + corda uma
 * oitava acima). Cada par é [corda grave, corda aguda] em MIDI.
 *
 * Sem DOM, sem rede, custo zero. Detecção de altura reaproveita
 * musicEar.ts e os cents/veredito de stringLab.ts.
 * Testado em scripts/test-viola-lab.ts.
 */

import { MAJOR_FIELD, NOTE_NAMES, noteLabel } from './musicEar';
import type { RhythmHit } from './stringLab';

export const VIOLA_COURSE_ID = 'viola-caipira-cult-da-madeira-ao-som';

export type ViolaLabMode =
  | 'mapa'
  | 'afinacoes'
  | 'afinar'
  | 'acordes'
  | 'ritmo'
  | 'ponteado'
  | 'harmonia';

/** Cifra (letra) por classe de altura: 0 = Dó/C. */
export const LETTER_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export function pitchClass(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

/* ------------------------------------------------------------------ */
/* Pares e afinações                                                   */
/* ------------------------------------------------------------------ */

export type PairKind = 'unissono' | 'oitavado';

/** Nomes tradicionais dos pares, do 1º (agudo) ao 5º (grave); variam por região. */
export const PAIR_TRADITIONAL_NAMES = ['prima', 'requinta', 'turina', 'toeira', 'canotilho'] as const;

export function pairKind(pairNumber: number): PairKind {
  return pairNumber <= 2 ? 'unissono' : 'oitavado';
}

export interface ViolaTuning {
  id: string;
  name: string;
  /** Notas dos pares do 1º ao 5º em cifra, ex.: "Ré · Lá · Fá# · Ré · Lá". */
  pairNotesLabel: string;
  /** 5 pares, 1º → 5º; cada par [corda grave, corda aguda] em MIDI. */
  pairs: [number, number][];
  /** O que soa com as cordas soltas, sem maquiagem. */
  openSound: string;
  /** Onde/para quê essa afinação vive. */
  region: string;
  /** Outros nomes regionais registrados (quando há). */
  aliases?: string;
  /**
   * Classe de altura da tônica de referência do laboratório
   * (acordes I–IV–V e mapa harmônico nascem daqui).
   */
  homeTonicPc: number;
  homeKeyLabel: string;
  /**
   * true quando a afinação não nasce num acorde aberto único e o tom
   * é uma referência honesta do laboratório, não "o tom da afinação".
   */
  referenceKeyOnly?: boolean;
}

export const VIOLA_TUNINGS: ViolaTuning[] = [
  {
    id: 'cebolao-re',
    name: 'Cebolão em Ré',
    pairNotesLabel: 'Ré · Lá · Fá# · Ré · Lá',
    // [D4,D4] [A3,A3] [F#3,F#4] [D3,D4] [A2,A3]
    pairs: [[62, 62], [57, 57], [54, 66], [50, 62], [45, 57]],
    openSound: 'Ré maior inteiro nas cordas soltas: nenhum dedo e já é o acorde tônica.',
    region: 'A mais difundida no Centro-Sul caipira; base de moda, pagode de viola e repertório de dupla.',
    homeTonicPc: 2,
    homeKeyLabel: 'Ré maior',
  },
  {
    id: 'cebolao-mi',
    name: 'Cebolão em Mi',
    pairNotesLabel: 'Mi · Si · Sol# · Mi · Si',
    // [E4,E4] [B3,B3] [G#3,G#4] [E3,E4] [B2,B3]
    pairs: [[64, 64], [59, 59], [56, 68], [52, 64], [47, 59]],
    openSound: 'Mi maior nas cordas soltas: o mesmo desenho do Cebolão em Ré, um tom acima.',
    region: 'Mesma família do Cebolão em Ré com mais tensão e brilho; muito usada no pagode de viola.',
    homeTonicPc: 4,
    homeKeyLabel: 'Mi maior',
  },
  {
    id: 'rio-abaixo',
    name: 'Rio Abaixo',
    pairNotesLabel: 'Ré · Si · Sol · Ré · Sol',
    // [D4,D4] [B3,B3] [G3,G4] [D3,D4] [G2,G3]
    pairs: [[62, 62], [59, 59], [55, 67], [50, 62], [43, 55]],
    openSound: 'Sol maior nas cordas soltas, com o Sol grave do 5º par fazendo o chão.',
    region: 'Som encorpado ligado a Minas, folias e viola instrumental; no Vale do Urucuia é predominante, com nomes diversos.',
    homeTonicPc: 7,
    homeKeyLabel: 'Sol maior',
  },
  {
    id: 'boiadeira',
    name: 'Boiadeira',
    pairNotesLabel: 'Ré · Lá · Fá# · Ré · Sol',
    // [D4,D4] [A3,A3] [F#3,F#4] [D3,D4] [G2,G3]
    pairs: [[62, 62], [57, 57], [54, 66], [50, 62], [43, 55]],
    openSound: 'Quase o Ré do Cebolão, mas o 5º par solto é Sol: a tônica ganha cor de subdominante no baixo.',
    region: 'Mistura de Cebolão com Rio Abaixo, frequente no Triângulo Mineiro e nas modas de boiadeiro.',
    aliases:
      'Variantes de nome registradas em Minas para este mesmo desenho: Criminosa e Itabira. ' +
      'Nome de afinação varia por região e o mesmo nome pode apontar desenhos diferentes — ' +
      'por isso o laboratório sempre mostra as notas par a par: confira o desenho, não só o nome.',
    homeTonicPc: 2,
    homeKeyLabel: 'Ré maior',
  },
  {
    id: 'natural',
    name: 'Natural',
    pairNotesLabel: 'Mi · Si · Sol · Ré · Lá',
    // [E4,E4] [B3,B3] [G3,G4] [D3,D4] [A2,A3]
    pairs: [[64, 64], [59, 59], [55, 67], [50, 62], [45, 57]],
    openSound: 'Não nasce num acorde aberto único: repete as cinco cordas mais agudas do violão, em pares.',
    region: 'A ponte de quem vem do violão; em algumas regiões também chamada de quatro-pontos ou paulistinha.',
    homeTonicPc: 7,
    homeKeyLabel: 'Sol maior (tom de referência)',
    referenceKeyOnly: true,
  },
  {
    id: 'paraguacu',
    name: 'Paraguaçu',
    pairNotesLabel: 'Ré · Si · Sol · Ré · Lá',
    // [D4,D4] [B3,B3] [G3,G4] [D3,D4] [A2,A3]
    pairs: [[62, 62], [59, 59], [55, 67], [50, 62], [45, 57]],
    openSound: 'Sol com o Lá do 5º par solto por cima: cor aberta de acompanhamento cantado.',
    region: 'A afinação dos repentistas do Nordeste, feita para sustentar a cantoria em dupla.',
    homeTonicPc: 7,
    homeKeyLabel: 'Sol maior (tom de referência)',
    referenceKeyOnly: true,
  },
];

export function tuningById(id: string): ViolaTuning {
  return VIOLA_TUNINGS.find((t) => t.id === id) ?? VIOLA_TUNINGS[0];
}

/** Nota-base do par (a corda grave; no uníssono, as duas são ela). */
export function pairBaseMidi(tuning: ViolaTuning, pairNumber: number): number {
  return tuning.pairs[pairNumber - 1][0];
}

/** Classes de altura das cordas soltas, sem repetição, do 1º ao 5º par. */
export function openPitchClasses(tuning: ViolaTuning): string[] {
  const seen: string[] = [];
  for (const [grave] of tuning.pairs) {
    const name = NOTE_NAMES[pitchClass(grave)];
    if (!seen.includes(name)) seen.push(name);
  }
  return seen;
}

export interface ViolaString {
  /** 1 (agudo) … 5 (grave). */
  pairNumber: number;
  pairName: string;
  kind: PairKind;
  /** Qual corda do par: a grave ou a aguda (no uníssono, as duas iguais). */
  which: 'grave' | 'aguda';
  midi: number;
  /** Rótulo curto para a tela, ex.: "5º par · corda grave · Lá2". */
  label: string;
}

/**
 * As 10 cordas na ordem de afinar: do 5º par (grave) ao 1º (agudo),
 * dentro do par primeiro a corda grave, depois a aguda.
 */
export function tuningOrderStrings(tuning: ViolaTuning): ViolaString[] {
  const strings: ViolaString[] = [];
  for (let pairNumber = 5; pairNumber >= 1; pairNumber--) {
    const [grave, aguda] = tuning.pairs[pairNumber - 1];
    const kind = pairKind(pairNumber);
    strings.push({
      pairNumber,
      pairName: PAIR_TRADITIONAL_NAMES[pairNumber - 1],
      kind,
      which: 'grave',
      midi: grave,
      label: `${pairNumber}º par · corda grave · ${noteLabel(grave)}`,
    });
    strings.push({
      pairNumber,
      pairName: PAIR_TRADITIONAL_NAMES[pairNumber - 1],
      kind,
      which: 'aguda',
      midi: aguda,
      label: kind === 'unissono'
        ? `${pairNumber}º par · corda aguda · ${noteLabel(aguda)} (uníssono: igual à grave)`
        : `${pairNumber}º par · corda aguda · ${noteLabel(aguda)} (oitavada: uma oitava acima)`,
    });
  }
  return strings;
}

/** Migração entre afinações: quantos semitons cada par sobe/desce. */
export interface TuningMigration {
  /** Semitons por par, 1º → 5º (positivo = apertar/subir). */
  perPair: number[];
  changedPairs: number;
  /** Maior subida de um par (tensão que aumenta). */
  maxRaise: number;
  /** Maior descida de um par, em semitons (número positivo). */
  maxDrop: number;
  level: 'ok' | 'cuidado' | 'tensao';
  advice: string;
}

export function migrationBetween(from: ViolaTuning, to: ViolaTuning): TuningMigration {
  const perPair = from.pairs.map(([grave], i) => to.pairs[i][0] - grave);
  const changedPairs = perPair.filter((d) => d !== 0).length;
  const maxRaise = Math.max(0, ...perPair);
  const maxDrop = Math.max(0, ...perPair.map((d) => -d));
  let level: TuningMigration['level'] = 'ok';
  let advice = 'Migração leve: ajuste par a par, sempre conferindo a corda aguda do par depois da grave.';
  if (maxRaise >= 3) {
    level = 'tensao';
    advice = `Algum par sobe ${maxRaise} semitons: tensão sobe muito. Suba devagar, em voltas pequenas, e considere se o jogo de cordas aguenta — corda velha estoura nessa hora.`;
  } else if (maxRaise === 2 || maxDrop >= 3) {
    level = 'cuidado';
    advice = 'Migração de cuidado: suba/desça em voltas pequenas e re-confira os pares já ajustados, porque o braço inteiro responde.';
  }
  if (changedPairs === 0) {
    advice = 'Mesma afinação: nenhum par muda. Aproveite para conferir os uníssonos pelo batimento.';
  }
  return { perPair, changedPairs, maxRaise, maxDrop, level, advice };
}

/* ------------------------------------------------------------------ */
/* Acordes por função em cada afinação                                 */
/* ------------------------------------------------------------------ */

export type ChordFunction = 'tonica' | 'subdominante' | 'dominante';

export const CHORD_FUNCTION_LABEL: Record<ChordFunction, string> = {
  tonica: 'Tônica — repouso, a casa',
  subdominante: 'Subdominante — caminho, abre a estrada',
  dominante: 'Dominante — tensão, pede para voltar',
};

export interface ViolaChord {
  id: string;
  tuningId: string;
  func: ChordFunction;
  /** Grau no tom de referência: I, IV, V ou V7. */
  degree: string;
  /** Cifra como o aluno lê: D, G, A7… */
  symbol: string;
  /** Nome por extenso em português. */
  name: string;
  /** Classe de altura da fundamental. */
  rootPc: number;
  /** Intervalos esperados a partir da fundamental (tríade ou dominante com sétima). */
  intervals: number[];
  /** true quando o desenho simples omite a terça (dito na tela, sem maquiagem). */
  semTerca?: boolean;
  /**
   * Casa por par, do 1º ao 5º par (o dedo aperta o par inteiro).
   * 0 = par solto, -1 = não tocar o par.
   */
  frets: number[];
  /** Dedo sugerido por par (1 indicador … 4 mínimo), 0 = solto/não tocar. */
  fingers: number[];
  /** Leitura honesta do desenho. */
  tip: string;
}

const TRIAD = [0, 4, 7];
const DOMINANT7 = [0, 4, 7, 10];

/**
 * Desenhos conferidos nota a nota (scripts/test-viola-lab.ts prova que
 * toda nota soando pertence ao acorde). Onde a posição simples omite
 * a terça da dominante, o acorde é nomeado com sétima e semTerca.
 */
export const VIOLA_CHORDS: ViolaChord[] = [
  /* Cebolão em Ré — tom de Ré maior */
  {
    id: 'cebolao-re-tonica', tuningId: 'cebolao-re', func: 'tonica', degree: 'I',
    symbol: 'D', name: 'Ré maior', rootPc: 2, intervals: TRIAD,
    frets: [0, 0, 0, 0, 0], fingers: [0, 0, 0, 0, 0],
    tip: 'Nenhum dedo: a afinação já nasce em Ré maior. É o acorde-casa do Cebolão em Ré.',
  },
  {
    id: 'cebolao-re-subdominante', tuningId: 'cebolao-re', func: 'subdominante', degree: 'IV',
    symbol: 'G', name: 'Sol maior', rootPc: 7, intervals: TRIAD,
    frets: [0, 2, 1, 0, 2], fingers: [0, 2, 1, 0, 3],
    tip: 'Indicador no 3º par casa 1; médio e anelar na casa 2 (2º e 5º pares). O baixo fica na terça (Si) — se quiser chão mais firme, abafe o 5º par.',
  },
  {
    id: 'cebolao-re-dominante', tuningId: 'cebolao-re', func: 'dominante', degree: 'V7',
    symbol: 'A7', name: 'Lá com sétima (sem terça)', rootPc: 9, intervals: DOMINANT7, semTerca: true,
    frets: [2, 0, 1, 2, 0], fingers: [3, 0, 1, 2, 0],
    tip: 'Posição simples e honesta: soa Lá–Mi–Sol, dominante com sétima sem a terça (Dó#). Para o Lá completo, pestana na casa 7 com o desenho solto.',
  },
  /* Cebolão em Mi — tom de Mi maior (mesmos desenhos, um tom acima) */
  {
    id: 'cebolao-mi-tonica', tuningId: 'cebolao-mi', func: 'tonica', degree: 'I',
    symbol: 'E', name: 'Mi maior', rootPc: 4, intervals: TRIAD,
    frets: [0, 0, 0, 0, 0], fingers: [0, 0, 0, 0, 0],
    tip: 'Nenhum dedo: Mi maior nas cordas soltas, com o brilho da tensão maior.',
  },
  {
    id: 'cebolao-mi-subdominante', tuningId: 'cebolao-mi', func: 'subdominante', degree: 'IV',
    symbol: 'A', name: 'Lá maior', rootPc: 9, intervals: TRIAD,
    frets: [0, 2, 1, 0, 2], fingers: [0, 2, 1, 0, 3],
    tip: 'O mesmo desenho do Sol no Cebolão em Ré — a mão aprende um desenho e ganha dois tons.',
  },
  {
    id: 'cebolao-mi-dominante', tuningId: 'cebolao-mi', func: 'dominante', degree: 'V7',
    symbol: 'B7', name: 'Si com sétima (sem terça)', rootPc: 11, intervals: DOMINANT7, semTerca: true,
    frets: [2, 0, 1, 2, 0], fingers: [3, 0, 1, 2, 0],
    tip: 'Dominante com sétima sem a terça, na mesma posição simples do Cebolão em Ré. Si completo: pestana na casa 7.',
  },
  /* Rio Abaixo — tom de Sol maior */
  {
    id: 'rio-abaixo-tonica', tuningId: 'rio-abaixo', func: 'tonica', degree: 'I',
    symbol: 'G', name: 'Sol maior', rootPc: 7, intervals: TRIAD,
    frets: [0, 0, 0, 0, 0], fingers: [0, 0, 0, 0, 0],
    tip: 'Sol maior solto com o Sol grave do 5º par: o chão encorpado da Rio Abaixo.',
  },
  {
    id: 'rio-abaixo-subdominante', tuningId: 'rio-abaixo', func: 'subdominante', degree: 'IV',
    symbol: 'C', name: 'Dó maior', rootPc: 0, intervals: TRIAD,
    frets: [2, 1, 0, 2, 0], fingers: [3, 1, 0, 2, 0],
    tip: 'Indicador no 2º par casa 1, médio e anelar na casa 2 (4º e 1º pares); 3º e 5º pares soltos seguram o Sol.',
  },
  {
    id: 'rio-abaixo-dominante', tuningId: 'rio-abaixo', func: 'dominante', degree: 'V',
    symbol: 'D', name: 'Ré maior', rootPc: 2, intervals: TRIAD,
    frets: [4, 3, 2, 0, 2], fingers: [4, 3, 2, 0, 1],
    tip: 'Escadinha 4-3-2 nos pares agudos e o 5º par na casa 2 (Lá, a quinta no baixo). Ré completo, com terça.',
  },
  /* Boiadeira — tom de Ré maior, com o Sol do 5º par */
  {
    id: 'boiadeira-tonica', tuningId: 'boiadeira', func: 'tonica', degree: 'I',
    symbol: 'D', name: 'Ré maior', rootPc: 2, intervals: TRIAD,
    frets: [0, 0, 0, 0, 2], fingers: [0, 0, 0, 0, 2],
    tip: 'Só o 5º par na casa 2 (Sol vira Lá): Ré limpo. Soltando esse dedo, o Sol aberto entra e colore a tônica com a subdominante — a assinatura da Boiadeira.',
  },
  {
    id: 'boiadeira-subdominante', tuningId: 'boiadeira', func: 'subdominante', degree: 'IV',
    symbol: 'G', name: 'Sol maior', rootPc: 7, intervals: TRIAD,
    frets: [0, 2, 1, 0, 0], fingers: [0, 2, 1, 0, 0],
    tip: 'O Sol do 5º par já vem solto: indicador no 3º par casa 1 e médio no 2º par casa 2. A Boiadeira guarda a subdominante na mão.',
  },
  {
    id: 'boiadeira-dominante', tuningId: 'boiadeira', func: 'dominante', degree: 'V7',
    symbol: 'A7', name: 'Lá com sétima (sem terça)', rootPc: 9, intervals: DOMINANT7, semTerca: true,
    frets: [2, 0, 1, 2, 2], fingers: [3, 0, 1, 2, 2],
    tip: 'Como no Cebolão, com o 5º par na casa 2 para o baixo ser Lá. Soltando o 5º par, o Sol aberto vira a sétima no baixo — cor de moda antiga.',
  },
  /* Natural — tom de referência Sol maior (desenhos herdados do violão) */
  {
    id: 'natural-tonica', tuningId: 'natural', func: 'tonica', degree: 'I',
    symbol: 'G', name: 'Sol maior', rootPc: 7, intervals: TRIAD,
    frets: [3, 0, 0, 0, 2], fingers: [3, 0, 0, 0, 2],
    tip: 'O Sol do violão, em pares: anelar no 1º par casa 3, médio no 5º par casa 2, o meio solto.',
  },
  {
    id: 'natural-subdominante', tuningId: 'natural', func: 'subdominante', degree: 'IV',
    symbol: 'C', name: 'Dó maior', rootPc: 0, intervals: TRIAD,
    frets: [0, 1, 0, 2, 3], fingers: [0, 1, 0, 2, 3],
    tip: 'O Dó do violão: indicador no 2º par casa 1, médio no 4º casa 2, anelar no 5º casa 3 — baixo em Dó.',
  },
  {
    id: 'natural-dominante', tuningId: 'natural', func: 'dominante', degree: 'V',
    symbol: 'D', name: 'Ré maior', rootPc: 2, intervals: TRIAD,
    frets: [2, 3, 2, 0, 0], fingers: [1, 3, 2, 0, 0],
    tip: 'O triângulo do Ré do violão nos três pares agudos; 4º e 5º pares soltos (Ré e Lá) fazem o chão.',
  },
  /* Paraguaçu — tom de referência Sol maior */
  {
    id: 'paraguacu-tonica', tuningId: 'paraguacu', func: 'tonica', degree: 'I',
    symbol: 'G', name: 'Sol maior', rootPc: 7, intervals: TRIAD,
    frets: [0, 0, 0, 0, 2], fingers: [0, 0, 0, 0, 2],
    tip: 'Quatro pares soltos já são Sol; o 5º par na casa 2 troca o Lá aberto pelo Si da terça. Soltando, entra a cor aberta da cantoria.',
  },
  {
    id: 'paraguacu-subdominante', tuningId: 'paraguacu', func: 'subdominante', degree: 'IV',
    symbol: 'C', name: 'Dó maior', rootPc: 0, intervals: TRIAD,
    frets: [2, 1, 0, 2, 3], fingers: [2, 1, 0, 3, 4],
    tip: 'Escada subindo para o grave: o 5º par na casa 3 entrega o Dó no baixo, como pede o acompanhamento do repente.',
  },
  {
    id: 'paraguacu-dominante', tuningId: 'paraguacu', func: 'dominante', degree: 'V',
    symbol: 'D', name: 'Ré maior', rootPc: 2, intervals: TRIAD,
    frets: [4, 3, 2, 0, 0], fingers: [3, 2, 1, 0, 0],
    tip: 'Escadinha 4-3-2 nos pares agudos e os graves soltos em Ré e Lá: dominante completa, com terça.',
  },
];

export function chordsForTuning(tuningId: string): ViolaChord[] {
  const order: ChordFunction[] = ['tonica', 'subdominante', 'dominante'];
  return VIOLA_CHORDS
    .filter((c) => c.tuningId === tuningId)
    .sort((a, b) => order.indexOf(a.func) - order.indexOf(b.func));
}

/**
 * Notas MIDI de cada par no acorde (1º → 5º par), as duas cordas do
 * par; null onde o par não é tocado.
 */
export function chordPairNotes(chord: ViolaChord): ([number, number] | null)[] {
  const tuning = tuningById(chord.tuningId);
  return chord.frets.map((fret, i) => {
    if (fret < 0) return null;
    const [grave, aguda] = tuning.pairs[i];
    return [grave + fret, aguda + fret];
  });
}

/** Classes de altura do acorde, sem repetição, do 5º par (grave) ao 1º. */
export function chordPitchClassNames(chord: ViolaChord): string[] {
  const seen: string[] = [];
  const notes = chordPairNotes(chord);
  for (let i = notes.length - 1; i >= 0; i--) {
    const pair = notes[i];
    if (!pair) continue;
    const name = NOTE_NAMES[pitchClass(pair[0])];
    if (!seen.includes(name)) seen.push(name);
  }
  return seen;
}

export interface ChordPairStep {
  pairNumber: number;
  pairName: string;
  kind: PairKind;
  fret: number;
  /** As duas cordas do par já na casa do acorde. */
  midis: [number, number];
  /** Nota-base do par no acorde (corda grave), alvo da conferência. */
  targetMidi: number;
  note: string;
}

/** Arpejo guiado do acorde: do 5º par (grave) ao 1º (agudo), só pares que soam. */
export function chordPairSteps(chord: ViolaChord): ChordPairStep[] {
  const notes = chordPairNotes(chord);
  const steps: ChordPairStep[] = [];
  for (let i = notes.length - 1; i >= 0; i--) {
    const pair = notes[i];
    if (!pair) continue;
    const pairNumber = i + 1;
    steps.push({
      pairNumber,
      pairName: PAIR_TRADITIONAL_NAMES[i],
      kind: pairKind(pairNumber),
      fret: chord.frets[i],
      midis: pair,
      targetMidi: pair[0],
      note: noteLabel(pair[0]),
    });
  }
  return steps;
}

/* ------------------------------------------------------------------ */
/* Ritmos e ponteado: grade de 8 semicolcheias (2 tempos, repete)      */
/* ------------------------------------------------------------------ */

export interface ViolaRhythmStep {
  hit: RhythmHit;
  /** Par dedilhado no ponteado (1 agudo … 5 grave); null na levada de acorde. */
  pair: number | null;
}

export interface ViolaRhythm {
  id: string;
  name: string;
  kind: 'levada' | 'ponteado';
  steps: ViolaRhythmStep[];
  bpmStart: number;
  bpmRange: [number, number];
  description: string;
}

const levada = (hits: RhythmHit[]): ViolaRhythmStep[] => hits.map((hit) => ({ hit, pair: null }));
const ponteado = (pairs: (number | null)[], accents: number[] = []): ViolaRhythmStep[] =>
  pairs.map((pair, i) => ({
    hit: pair === null ? 'pausa' : accents.includes(i) ? 'acento' : 'toque',
    pair,
  }));

/**
 * Demonstrações simplificadas em grade de 8 semicolcheias: o desenho
 * entra no corpo aqui; a levada completa de cada gênero se aprende
 * ouvindo violeiro de verdade (dito na tela).
 */
export const VIOLA_RHYTHMS: ViolaRhythm[] = [
  {
    id: 'guarania-levada', name: 'Guarânia (levada demonstrada)', kind: 'levada',
    steps: levada(['acento', 'pausa', 'toque', 'pausa', 'toque', 'pausa', 'toque', 'antecipacao']),
    bpmStart: 72, bpmRange: [52, 104],
    description: 'Demonstração simplificada na grade de 8: baixo marcado, acorde respondendo com respiro e a antecipação chamando o próximo compasso. A guarânia de verdade balança em três — ouça violeiros e sinta a diferença.',
  },
  {
    id: 'moda-levada', name: 'Moda de viola (levada)', kind: 'levada',
    steps: levada(['acento', 'toque', 'abafado', 'toque', 'acento', 'toque', 'abafado', 'antecipacao']),
    bpmStart: 84, bpmRange: [60, 124],
    description: 'O passo firme que sustenta a moda cantada em dupla: acento nos tempos, abafado costurando e antecipação empurrando a frase.',
  },
  {
    id: 'pagode-levada', name: 'Pagode de viola (recortado)', kind: 'levada',
    steps: levada(['acento', 'abafado', 'toque', 'abafado', 'pausa', 'toque', 'abafado', 'antecipacao']),
    bpmStart: 96, bpmRange: [66, 140],
    description: 'O recortado do pagode de viola (não é o pagode do samba): corte seco, respiro no meio e a antecipação que faz a viola “falar” entre os versos.',
  },
  {
    id: 'cururu-levada', name: 'Cururu (levada)', kind: 'levada',
    steps: levada(['acento', 'toque', 'toque', 'abafado', 'acento', 'toque', 'abafado', 'antecipacao']),
    bpmStart: 100, bpmRange: [70, 144],
    description: 'Levada de dança do interior paulista: constante, com o abafado marcando o passo de quem dança e canta ao mesmo tempo.',
  },
  {
    id: 'ponteado-descendente', name: 'Ponteado descendente (5º → 1º par)', kind: 'ponteado',
    steps: ponteado([5, 4, 3, 2, 1, 2, 3, 4], [0, 4]),
    bpmStart: 76, bpmRange: [52, 120],
    description: 'A escada dos pares: desce do grave ao agudo e volta subindo. É o mapa do ponteado — cada par tem voz própria por causa do uníssono e da oitava.',
  },
  {
    id: 'ponteado-guarania', name: 'Ponteado de guarânia (arpejo)', kind: 'ponteado',
    steps: ponteado([5, 3, 2, 1, 2, 3, 4, 3], [0]),
    bpmStart: 68, bpmRange: [48, 100],
    description: 'Arpejo demonstrado em grade de 8: o baixo do 5º par abre e os pares agudos desenham a harmonia por cima, sem pressa.',
  },
  {
    id: 'ponteado-baixo-alternado', name: 'Baixo alternado com ponteado', kind: 'ponteado',
    steps: ponteado([5, 2, 4, 2, 5, 2, 4, 1], [0, 4]),
    bpmStart: 88, bpmRange: [60, 132],
    description: 'Polegar alternando 5º e 4º pares enquanto os dedos respondem nos agudos: a viola vira baixo e melodia ao mesmo tempo.',
  },
  {
    id: 'ponteado-pagode', name: 'Frase de pagode nos pares agudos', kind: 'ponteado',
    steps: ponteado([1, 1, 2, 3, 2, 1, 2, 3], [0, 5]),
    bpmStart: 92, bpmRange: [64, 136],
    description: 'Frase curta e repetida nos pares agudos, do jeito que o pagode de viola conversa com a voz: pouco desenho, muita intenção.',
  },
];

export function rhythmsFor(kind: 'levada' | 'ponteado'): ViolaRhythm[] {
  return VIOLA_RHYTHMS.filter((r) => r.kind === kind);
}

export function clampViolaBpm(bpm: number, pattern: ViolaRhythm): number {
  return Math.max(pattern.bpmRange[0], Math.min(pattern.bpmRange[1], Math.round(bpm)));
}

/* ------------------------------------------------------------------ */
/* Harmonia por afinação e transposição simples                        */
/* ------------------------------------------------------------------ */

export interface HarmonyDegree {
  degree: string;
  /** Cifra do acorde no tom escolhido. */
  symbol: string;
  name: string;
  func: 'repouso' | 'caminho' | 'tensão';
  /** Tríade em MIDI para tocar (região média da viola). */
  notes: number[];
  /** Graus para onde costuma andar (índices 0-6 do campo maior). */
  goesTo: number[];
}

/** Campo harmônico maior a partir da tônica de referência + transposição. */
export function harmonyMap(tuning: ViolaTuning, semitones: number): HarmonyDegree[] {
  const tonicPc = pitchClass(tuning.homeTonicPc + semitones);
  return MAJOR_FIELD.map((deg) => {
    const rootPc = pitchClass(tonicPc + deg.rootOffset);
    // Fundamental na região Sol3–Fá#4, confortável para a síntese e o ouvido.
    const rootMidi = 55 + pitchClass(rootPc - 7);
    const letter = LETTER_NAMES[rootPc];
    const symbol = deg.quality === 'menor' ? `${letter}m` : deg.quality === 'diminuto' ? `${letter}°` : letter;
    return {
      degree: deg.degree,
      symbol,
      name: `${NOTE_NAMES[rootPc]} ${deg.quality}`,
      func: deg.func,
      notes: deg.triad.map((i) => rootMidi + i),
      goesTo: deg.goesTo,
    };
  });
}

export interface TranspositionPlan {
  semitones: number;
  /** Casa do capotraste/pestana que realiza a transposição subindo; null se não sobe. */
  capoFret: number | null;
  advice: string;
}

/**
 * Transposição simples na viola de afinação aberta: subir é
 * capotraste (ou pestana) na casa do deslocamento, mantendo os
 * desenhos; descer pede reafinar ou trocar de afinação.
 */
export function transpositionPlan(semitones: number): TranspositionPlan {
  const s = Math.round(semitones);
  if (s === 0) {
    return { semitones: 0, capoFret: null, advice: 'Tom da afinação: desenhos soltos, sem capotraste.' };
  }
  if (s > 0 && s <= 7) {
    return {
      semitones: s,
      capoFret: s,
      advice: `Capotraste (ou pestana firme) na casa ${s}: os mesmos desenhos soam ${s} semitom(ns) acima. Confira a afinação depois de prender — o capotraste aperta as cordas.`,
    };
  }
  if (s > 7) {
    return {
      semitones: s,
      capoFret: null,
      advice: 'Subir mais de 7 semitons com capotraste estrangula o som: prefira outra afinação cuja tônica já more perto do tom alvo.',
    };
  }
  return {
    semitones: s,
    capoFret: null,
    advice: `Descer ${-s} semitom(ns) não se faz com capotraste: ou reafina tudo para baixo (cordas mais frouxas, confira o trastejamento) ou escolhe uma afinação de tônica mais grave.`,
  };
}

/** Nome do tom resultante: tônica de referência + transposição. */
export function transposedKeyLabel(tuning: ViolaTuning, semitones: number): string {
  return `${NOTE_NAMES[pitchClass(tuning.homeTonicPc + semitones)]} maior`;
}

/* ------------------------------------------------------------------ */
/* Mapa de peças da viola                                              */
/* ------------------------------------------------------------------ */

export interface ViolaPart {
  id: string;
  name: string;
  role: string;
  /** Posição do botão no desenho, em % da largura/altura da caixa. */
  x: number;
  y: number;
}

export const VIOLA_PARTS: ViolaPart[] = [
  { id: 'tarraxas', name: 'Tarraxas (10)', role: 'Dez tarraxas, uma por corda: nos pares oitavados, grave e aguda se afinam separadas — é onde a viola mais pede paciência.', x: 50, y: 4 },
  { id: 'cabeca', name: 'Cabeça (mão)', role: 'Segura as dez tarraxas e equilibra o instrumento; o ângulo dela pressiona os pares contra a pestana.', x: 50, y: 11 },
  { id: 'pestana', name: 'Pestana', role: 'Onde os cinco pares nascem soltos: a altura dela decide se a primeira casa soa limpa ou dura.', x: 50, y: 18 },
  { id: 'braco', name: 'Braço', role: 'Curto e estreito para a mão voar entre os pares; o comprimento dele define a escala e a tensão das dez cordas.', x: 38, y: 32 },
  { id: 'trastes', name: 'Trastes e escala', role: 'Cada traste encurta o par um semitom: apertar o par inteiro, sem deixar uma corda escapar, é a técnica central da viola.', x: 62, y: 40 },
  { id: 'pares', name: 'Cinco pares (10 cordas)', role: 'Prima e requinta em uníssono; turina, toeira e canotilho oitavados. Toque para ouvir os pares do Cebolão em Ré, do grave ao agudo.', x: 50, y: 58 },
  { id: 'boca', name: 'Boca e roseta', role: 'A janela do som, muitas vezes com roseta trabalhada: o ar da caixa sai por ela e projeta a voz da viola.', x: 50, y: 68 },
  { id: 'tampo', name: 'Tampo', role: 'A madeira fina que vibra e dá o timbre — pinho e cedro são clássicos. Toque para ouvir a batida surda.', x: 24, y: 78 },
  { id: 'cavalete', name: 'Cavalete e rastilho', role: 'A ponte que entrega a vibração dos dez fios ao tampo; a altura do rastilho decide a maciez sem trastejar.', x: 50, y: 86 },
  { id: 'caixa', name: 'Caixa e cintura', role: 'Corpo menor e cintura marcada: câmara de ar que amplifica e dá o abraço característico da viola caipira.', x: 78, y: 82 },
];

/* ------------------------------------------------------------------ */
/* Aberturas ouvir-primeiro (12 seções) e modo do laboratório          */
/* ------------------------------------------------------------------ */

export const VIOLA_SECTION_OPENINGS: Record<string, string> = {
  [`${VIOLA_COURSE_ID}:0`]: 'Antes da história: ouça uma viola sozinha por um minuto e repare no brilho dobrado — cada nota vem em par. O nome disso vem depois do som.',
  [`${VIOLA_COURSE_ID}:1`]: 'Antes dos nomes das peças: toque no mapa da viola abaixo, ouça os cinco pares soltos e a batida surda no tampo. Cada peça entra pelo papel dela no som.',
  [`${VIOLA_COURSE_ID}:2`]: 'Antes de decorar afinação: compare as seis no mapa vivo abaixo, tocando par a par. Cebolão, Rio Abaixo, Boiadeira, Natural e Paraguaçu são desenhos de notas — o nome regional vem depois que o ouvido reconhece o desenho.',
  [`${VIOLA_COURSE_ID}:3`]: 'Antes da postura “certa”: abrace a viola, dedilhe os pares soltos e sinta onde a cintura dela encosta no seu corpo. Conforto que soa bem vem antes da regra.',
  [`${VIOLA_COURSE_ID}:4`]: 'Antes do mapa do braço: suba um par casa a casa ouvindo as duas cordas crescerem juntas, de semitom em semitom. A escala do braço só nomeia o caminho que o ouvido já andou.',
  [`${VIOLA_COURSE_ID}:5`]: 'Antes de girar a tarraxa: ouça a referência das dez cordas no laboratório abaixo, toque a sua e deixe o curso escutar os cents. Nos uníssonos, o batimento some quando as duas cordas colam.',
  [`${VIOLA_COURSE_ID}:6`]: 'Antes de ler cifra: ouça uma moda que você ama e tente cantar o baixo dela. A cifra registra a harmonia que o ouvido já percebeu.',
  [`${VIOLA_COURSE_ID}:7`]: 'Antes do diagrama: ouça tônica, subdominante e dominante da sua afinação no laboratório abaixo, par a par e inteiros. O desenho das casas entra por último.',
  [`${VIOLA_COURSE_ID}:8`]: 'Antes de contar semicolcheia: palmeie junto com a levada do laboratório abaixo — guarânia, moda, pagode e cururu têm passos diferentes no corpo. A grade só desenha o balanço que você já fez.',
  [`${VIOLA_COURSE_ID}:9`]: 'Antes do ponteado nomeado: dedilhe os pares soltos do grave ao agudo no laboratório abaixo e ouça cada par responder com voz própria. A frase nasce dessa conversa.',
  [`${VIOLA_COURSE_ID}:10`]: 'Antes do campo harmônico desenhado: toque I–IV–V da sua afinação no mapa abaixo e sinta quem repousa, quem caminha e quem pede volta. Transpor é mover esse desenho inteiro.',
  [`${VIOLA_COURSE_ID}:11`]: 'Antes de gravar: toque sua música para alguém — ou para o gravador do celular — e ouça onde a mão hesita nos pares. O próximo estudo nasce dessa escuta, não de uma lista.',
};

const LAB_BY_SECTION: Record<string, ViolaLabMode> = {
  [`${VIOLA_COURSE_ID}:1`]: 'mapa',
  [`${VIOLA_COURSE_ID}:2`]: 'afinacoes',
  [`${VIOLA_COURSE_ID}:5`]: 'afinar',
  [`${VIOLA_COURSE_ID}:7`]: 'acordes',
  [`${VIOLA_COURSE_ID}:8`]: 'ritmo',
  [`${VIOLA_COURSE_ID}:9`]: 'ponteado',
  [`${VIOLA_COURSE_ID}:10`]: 'harmonia',
};

export function violaSectionOpening(courseId: string, sectionIndex: number): string | null {
  return VIOLA_SECTION_OPENINGS[`${courseId}:${sectionIndex}`] ?? null;
}

export function violaLabMode(courseId: string, sectionIndex: number): ViolaLabMode | null {
  return LAB_BY_SECTION[`${courseId}:${sectionIndex}`] ?? null;
}
