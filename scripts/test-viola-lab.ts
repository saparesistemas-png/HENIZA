/**
 * Teste da lógica do laboratório vivo de viola caipira HENIZA EDUCA:
 * 6 afinações (MIDI par a par), uníssono/oitavado, acordes por função
 * com notas reais, ritmos/ponteado em grade de 8, harmonia,
 * transposição, migração entre afinações, mapa de peças e
 * aberturas/modos das 12 seções.
 * Rode: npx tsx scripts/test-viola-lab.ts
 */
import { frequencyToNote, midiToFrequency, noteLabel } from '../src/services/musicEar';
import {
  PAIR_TRADITIONAL_NAMES,
  VIOLA_CHORDS,
  VIOLA_COURSE_ID,
  VIOLA_PARTS,
  VIOLA_RHYTHMS,
  VIOLA_SECTION_OPENINGS,
  VIOLA_TUNINGS,
  chordPairNotes,
  chordPairSteps,
  chordPitchClassNames,
  chordsForTuning,
  clampViolaBpm,
  harmonyMap,
  migrationBetween,
  openPitchClasses,
  pairKind,
  pitchClass,
  rhythmsFor,
  transposedKeyLabel,
  transpositionPlan,
  tuningById,
  tuningOrderStrings,
  violaLabMode,
  violaSectionOpening,
} from '../src/services/violaLab';

let failures = 0;
function check(label: string, ok: boolean, detail = '') {
  console.log(`${ok ? '✓' : '✗ FALHOU'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
}
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/* ---------------- afinações: MIDI exato par a par (1º → 5º) ---------------- */

const EXPECTED_PAIRS: Record<string, [number, number][]> = {
  // Cebolão Ré D-A-F#-D-A: [D4,D4][A3,A3][F#3,F#4][D3,D4][A2,A3]
  'cebolao-re': [[62, 62], [57, 57], [54, 66], [50, 62], [45, 57]],
  // Cebolão Mi E-B-G#-E-B: [E4,E4][B3,B3][G#3,G#4][E3,E4][B2,B3]
  'cebolao-mi': [[64, 64], [59, 59], [56, 68], [52, 64], [47, 59]],
  // Rio Abaixo D-B-G-D-G: [D4,D4][B3,B3][G3,G4][D3,D4][G2,G3]
  'rio-abaixo': [[62, 62], [59, 59], [55, 67], [50, 62], [43, 55]],
  // Boiadeira D-A-F#-D-G: [D4,D4][A3,A3][F#3,F#4][D3,D4][G2,G3]
  boiadeira: [[62, 62], [57, 57], [54, 66], [50, 62], [43, 55]],
  // Natural E-B-G-D-A derivado no mesmo padrão: [E4,E4][B3,B3][G3,G4][D3,D4][A2,A3]
  natural: [[64, 64], [59, 59], [55, 67], [50, 62], [45, 57]],
  // Paraguaçu D-B-G-D-A derivado no mesmo padrão: [D4,D4][B3,B3][G3,G4][D3,D4][A2,A3]
  paraguacu: [[62, 62], [59, 59], [55, 67], [50, 62], [45, 57]],
};

check('6 afinações', VIOLA_TUNINGS.length === 6,
  VIOLA_TUNINGS.map((t) => t.name).join(' · '));
for (const tuning of VIOLA_TUNINGS) {
  check(`${tuning.name}: pares MIDI exatos 1º → 5º`,
    eq(tuning.pairs, EXPECTED_PAIRS[tuning.id]),
    tuning.pairs.map((p) => p.map(noteLabel).join('+')).join(' '));
  check(`${tuning.name}: 5 pares, 1-2 uníssono e 3-5 oitavados`,
    tuning.pairs.length === 5
    && tuning.pairs.every((pair, i) => (i < 2
      ? pair[0] === pair[1] && pairKind(i + 1) === 'unissono'
      : pair[1] - pair[0] === 12 && pairKind(i + 1) === 'oitavado')));
  check(`${tuning.name}: corda aguda nunca abaixo da grave no par`,
    tuning.pairs.every(([grave, aguda]) => aguda >= grave));
  const strings = tuningOrderStrings(tuning);
  check(`${tuning.name}: 10 cordas na ordem de afinar (5º par grave → 1º par aguda)`,
    strings.length === 10
    && strings[0].pairNumber === 5 && strings[0].which === 'grave'
    && strings[9].pairNumber === 1 && strings[9].which === 'aguda'
    && strings.every((s, i) => i === 0 || s.pairNumber <= strings[i - 1].pairNumber));
  check(`${tuning.name}: todas as cordas detectáveis pelo microfone (>= 50 Hz)`,
    strings.every((s) => frequencyToNote(midiToFrequency(s.midi))?.midi === s.midi));
  check(`${tuning.name}: nome, notas, som solto e região preenchidos`,
    tuning.name.length > 2 && tuning.pairNotesLabel.includes('·')
    && tuning.openSound.length > 30 && tuning.region.length > 30);
}
check('nomes tradicionais dos pares: prima, requinta, turina, toeira, canotilho',
  eq([...PAIR_TRADITIONAL_NAMES], ['prima', 'requinta', 'turina', 'toeira', 'canotilho']));
check('Cebolão em Ré solto é Ré maior (Ré, Lá, Fá#)',
  eq([...openPitchClasses(tuningById('cebolao-re'))].sort(), ['Fá#', 'Lá', 'Ré'].sort()));
check('Rio Abaixo solto é Sol maior (Sol, Si, Ré)',
  eq([...openPitchClasses(tuningById('rio-abaixo'))].sort(), ['Ré', 'Si', 'Sol'].sort()));
check('Boiadeira solta tem o Sol do 5º par além do Ré maior',
  eq([...openPitchClasses(tuningById('boiadeira'))].sort(), ['Fá#', 'Lá', 'Ré', 'Sol'].sort()));
check('Boiadeira nomeia variantes regionais Criminosa e Itabira',
  (tuningById('boiadeira').aliases ?? '').includes('Criminosa')
  && (tuningById('boiadeira').aliases ?? '').includes('Itabira'));
check('Natural e Paraguaçu assumem tom de referência (não fingem acorde aberto único)',
  tuningById('natural').referenceKeyOnly === true
  && tuningById('paraguacu').referenceKeyOnly === true
  && !tuningById('cebolao-re').referenceKeyOnly);

/* ---------------- migração entre afinações ---------------- */

const migCebolaoBoiadeira = migrationBetween(tuningById('cebolao-re'), tuningById('boiadeira'));
check('Cebolão Ré → Boiadeira: só o 5º par muda, -2 semitons (Lá → Sol)',
  eq(migCebolaoBoiadeira.perPair, [0, 0, 0, 0, -2])
  && migCebolaoBoiadeira.changedPairs === 1
  && migCebolaoBoiadeira.level === 'ok');
const migReMi = migrationBetween(tuningById('cebolao-re'), tuningById('cebolao-mi'));
check('Cebolão Ré → Cebolão Mi: todos os pares +2 semitons, nível cuidado',
  eq(migReMi.perPair, [2, 2, 2, 2, 2]) && migReMi.maxRaise === 2 && migReMi.level === 'cuidado');
const migMesma = migrationBetween(tuningById('rio-abaixo'), tuningById('rio-abaixo'));
check('mesma afinação: nenhum par muda',
  migMesma.changedPairs === 0 && migMesma.maxRaise === 0 && migMesma.maxDrop === 0);
const migTensao = migrationBetween(tuningById('rio-abaixo'), tuningById('cebolao-mi'));
check('Rio Abaixo → Cebolão Mi sobe par em 4 semitons: nível tensão com aviso',
  migTensao.maxRaise === 4 && migTensao.level === 'tensao' && migTensao.advice.includes('tensão'));

/* ---------------- acordes por função: notas reais ---------------- */

check('18 acordes (3 funções × 6 afinações)', VIOLA_CHORDS.length === 18);
for (const tuning of VIOLA_TUNINGS) {
  const chords = chordsForTuning(tuning.id);
  check(`${tuning.name}: tônica, subdominante e dominante nessa ordem`,
    eq(chords.map((c) => c.func), ['tonica', 'subdominante', 'dominante']),
    chords.map((c) => `${c.degree}=${c.symbol}`).join(' '));
  check(`${tuning.name}: fundamentais I/IV/V batem com a tônica de referência`,
    pitchClass(chords[0].rootPc) === tuning.homeTonicPc
    && pitchClass(chords[1].rootPc - tuning.homeTonicPc) === 5
    && pitchClass(chords[2].rootPc - tuning.homeTonicPc) === 7);
}
for (const chord of VIOLA_CHORDS) {
  const notes = chordPairNotes(chord);
  const soundingPcs = notes
    .filter((p): p is [number, number] => p !== null)
    .map((p) => pitchClass(p[0] - chord.rootPc));
  check(`${chord.symbol} (${chord.tuningId}): toda nota soando pertence ao acorde`,
    soundingPcs.every((pc) => chord.intervals.includes(pc)),
    chordPitchClassNames(chord).join(' · '));
  check(`${chord.symbol} (${chord.tuningId}): fundamental presente`,
    soundingPcs.includes(0));
  check(`${chord.symbol} (${chord.tuningId}): terça presente ou ausência assumida (semTerca)`,
    soundingPcs.includes(4) || chord.semTerca === true);
  check(`${chord.symbol} (${chord.tuningId}): casas/dedos alinhados aos 5 pares, desenho simples (casa ≤ 4)`,
    chord.frets.length === 5 && chord.fingers.length === 5
    && chord.frets.every((f, i) => f <= 4 && (f > 0 ? chord.fingers[i] >= 1 && chord.fingers[i] <= 4 : chord.fingers[i] === 0)));
  const steps = chordPairSteps(chord);
  check(`${chord.symbol} (${chord.tuningId}): arpejo guiado grave → agudo, alvo = corda grave do par`,
    steps.length === chord.frets.filter((f) => f >= 0).length
    && steps.every((s, i) => i === 0 || s.pairNumber < steps[i - 1].pairNumber)
    && steps.every((s) => s.targetMidi === s.midis[0]
      && (s.kind === 'unissono' ? s.midis[0] === s.midis[1] : s.midis[1] - s.midis[0] === 12)));
}
const tonicaCebolao = chordsForTuning('cebolao-re')[0];
check('tônica do Cebolão em Ré é tudo solto (desenho aberto)',
  eq(tonicaCebolao.frets, [0, 0, 0, 0, 0]) && tonicaCebolao.symbol === 'D');
const dominanteBoiadeira = chordsForTuning('boiadeira')[2];
check('dominante da Boiadeira é A7 sem terça assumida',
  dominanteBoiadeira.symbol === 'A7' && dominanteBoiadeira.semTerca === true
  && dominanteBoiadeira.name.includes('sem terça'));

/* ---------------- ritmos e ponteado: grade de 8 ---------------- */

check('4 levadas (guarânia, moda, pagode, cururu) e 4 ponteados',
  rhythmsFor('levada').length === 4 && rhythmsFor('ponteado').length === 4
  && ['guarania-levada', 'moda-levada', 'pagode-levada', 'cururu-levada']
    .every((id) => VIOLA_RHYTHMS.some((r) => r.id === id)));
for (const pattern of VIOLA_RHYTHMS) {
  check(`${pattern.name}: grade de 8 semicolcheias e BPM inicial na faixa`,
    pattern.steps.length === 8
    && pattern.bpmStart >= pattern.bpmRange[0] && pattern.bpmStart <= pattern.bpmRange[1],
    pattern.steps.map((s) => s.pair ?? s.hit).join(' '));
  if (pattern.kind === 'ponteado') {
    check(`${pattern.name}: todo passo indica par válido (1-5)`,
      pattern.steps.every((s) => s.pair !== null && s.pair >= 1 && s.pair <= 5));
  } else {
    check(`${pattern.name}: levada sem par fixo, com acento e antecipação no fim`,
      pattern.steps.every((s) => s.pair === null)
      && pattern.steps.some((s) => s.hit === 'acento')
      && pattern.steps[7].hit === 'antecipacao');
  }
}
const pagode = VIOLA_RHYTHMS.find((r) => r.id === 'pagode-levada')!;
check('clampViolaBpm respeita a faixa do padrão',
  clampViolaBpm(999, pagode) === pagode.bpmRange[1]
  && clampViolaBpm(10, pagode) === pagode.bpmRange[0]);

/* ---------------- harmonia e transposição ---------------- */

const mapaRe = harmonyMap(tuningById('cebolao-re'), 0);
check('campo de Ré maior: D Em F#m G A Bm C#°',
  eq(mapaRe.map((d) => d.symbol), ['D', 'Em', 'F#m', 'G', 'A', 'Bm', 'C#°']),
  mapaRe.map((d) => `${d.degree}=${d.symbol}`).join(' '));
check('funções do campo: I repouso, IV caminho, V tensão',
  mapaRe[0].func === 'repouso' && mapaRe[3].func === 'caminho' && mapaRe[4].func === 'tensão');
check('tríades do mapa têm as classes certas',
  mapaRe.every((deg, i) => {
    const rootPc = pitchClass(deg.notes[0]);
    return deg.notes.length === 3
      && pitchClass(deg.notes[2] - deg.notes[0]) === (i === 6 ? 6 : 7)
      && rootPc === pitchClass(tuningById('cebolao-re').homeTonicPc + [0, 2, 4, 5, 7, 9, 11][i]);
  }));
const mapaTransposto = harmonyMap(tuningById('cebolao-re'), 2);
check('transpor Cebolão Ré +2 semitons = campo de Mi maior (E F#m G#m A B C#m D#°)',
  eq(mapaTransposto.map((d) => d.symbol), ['E', 'F#m', 'G#m', 'A', 'B', 'C#m', 'D#°'])
  && transposedKeyLabel(tuningById('cebolao-re'), 2) === 'Mi maior');
check('transposição 0: sem capotraste, tom da afinação',
  transpositionPlan(0).capoFret === null);
check('transposição +2: capotraste na casa 2',
  transpositionPlan(2).capoFret === 2 && transpositionPlan(2).advice.includes('casa 2'));
check('transposição +7 ainda é capotraste; +9 recomenda outra afinação',
  transpositionPlan(7).capoFret === 7 && transpositionPlan(9).capoFret === null);
check('transposição negativa: sem capotraste, aviso de reafinar/trocar afinação',
  transpositionPlan(-2).capoFret === null && transpositionPlan(-2).advice.includes('capotraste'));

/* ---------------- mapa de peças ---------------- */

check('mapa com 10 peças, ids únicos, nome e papel no som',
  VIOLA_PARTS.length === 10
  && new Set(VIOLA_PARTS.map((p) => p.id)).size === VIOLA_PARTS.length
  && VIOLA_PARTS.every((p) => p.name.length > 0 && p.role.length > 30));
check('botões do mapa dentro do desenho (0-100%)',
  VIOLA_PARTS.every((p) => p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100));
check('peças essenciais da viola presentes (pares, boca, tampo, cavalete, caixa)',
  ['tarraxas', 'pestana', 'braco', 'trastes', 'pares', 'boca', 'tampo', 'cavalete', 'caixa']
    .every((id) => VIOLA_PARTS.some((p) => p.id === id)));

/* ---------------- aberturas e modos (12 seções) ---------------- */

check('12 aberturas ouvir-primeiro', Object.keys(VIOLA_SECTION_OPENINGS).length === 12);
check('abertura em todas as 12 seções, todas distintas',
  Array.from({ length: 12 }, (_, i) => violaSectionOpening(VIOLA_COURSE_ID, i))
    .every((opening) => typeof opening === 'string' && opening.length > 40)
  && new Set(Object.values(VIOLA_SECTION_OPENINGS)).size === 12);
check('curso desconhecido não tem abertura nem modo',
  violaSectionOpening('outro-curso', 0) === null && violaLabMode('outro-curso', 1) === null);
check('mapa de anatomia no índice 1', violaLabMode(VIOLA_COURSE_ID, 1) === 'mapa');
check('mapa de afinações no índice 2', violaLabMode(VIOLA_COURSE_ID, 2) === 'afinacoes');
check('afinação que escuta no índice 5', violaLabMode(VIOLA_COURSE_ID, 5) === 'afinar');
check('acordes no índice 7', violaLabMode(VIOLA_COURSE_ID, 7) === 'acordes');
check('ritmos no índice 8 e ponteado no índice 9',
  violaLabMode(VIOLA_COURSE_ID, 8) === 'ritmo' && violaLabMode(VIOLA_COURSE_ID, 9) === 'ponteado');
check('harmonia no índice 10', violaLabMode(VIOLA_COURSE_ID, 10) === 'harmonia');
check('seções sem laboratório retornam null (só abertura)',
  [0, 3, 4, 6, 11].every((i) => violaLabMode(VIOLA_COURSE_ID, i) === null));

console.log(failures === 0 ? '\n✓ Todos os testes do laboratório de viola caipira passaram.' : `\n✗ ${failures} teste(s) falharam.`);
process.exit(failures === 0 ? 0 : 1);
