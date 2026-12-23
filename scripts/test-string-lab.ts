/**
 * Teste da lógica do laboratório vivo de cordas HENIZA EDUCA
 * (violão e cavaquinho): afinações, notas dos acordes, padrões
 * rítmicos, cents/veredito, mapa de peças e aberturas/modos.
 * Rode: npx tsx scripts/test-string-lab.ts
 */
import { frequencyToNote, midiToFrequency, noteLabel } from '../src/services/musicEar';
import {
  CAVACO_COURSE_ID,
  CHORDS,
  INSTRUMENT_PARTS,
  RHYTHM_COUNT,
  RHYTHM_PATTERNS,
  STRINGS,
  STRING_SECTION_OPENINGS,
  VIOLAO_COURSE_ID,
  centsFromTarget,
  chordNotes,
  chordPitchClasses,
  chordStringSteps,
  chordsFor,
  clampBpm,
  foldToTarget,
  instrumentForCourse,
  noteMatchesTarget,
  patternsFor,
  stepDurationMs,
  stringLabMode,
  stringSectionOpening,
  tuningAssessment,
} from '../src/services/stringLab';

let failures = 0;
function check(label: string, ok: boolean, detail = '') {
  console.log(`${ok ? '✓' : '✗ FALHOU'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
}
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/* ---------------- afinações ---------------- */

check('violão: 6 cordas Mi Lá Ré Sol Si Mi (40,45,50,55,59,64)',
  eq(STRINGS.violao.map((s) => s.midi), [40, 45, 50, 55, 59, 64]),
  STRINGS.violao.map((s) => noteLabel(s.midi)).join(' '));
check('violão: numeração 6ª grave → 1ª aguda',
  eq(STRINGS.violao.map((s) => s.number), [6, 5, 4, 3, 2, 1]));
check('cavaco: 4 cordas Ré Sol Si Ré (62,67,71,74)',
  eq(STRINGS.cavaco.map((s) => s.midi), [62, 67, 71, 74]),
  STRINGS.cavaco.map((s) => noteLabel(s.midi)).join(' '));
check('cavaco: numeração 4ª grave → 1ª aguda',
  eq(STRINGS.cavaco.map((s) => s.number), [4, 3, 2, 1]));
check('Mi grave do violão ≈ 82,4 Hz (acima do piso de 50 Hz do detector)',
  Math.abs(midiToFrequency(40) - 82.41) < 0.05 && frequencyToNote(midiToFrequency(40))?.midi === 40);
check('todas as cordas soltas são detectáveis (>= 50 Hz)',
  [...STRINGS.violao, ...STRINGS.cavaco].every((s) => frequencyToNote(midiToFrequency(s.midi))?.midi === s.midi));
check('cavaco solto já é Sol maior (Sol, Si, Ré)',
  eq([...new Set(STRINGS.cavaco.map((s) => noteLabel(s.midi).replace(/\d/, '')))].sort(), ['Ré', 'Si', 'Sol'].sort()));

/* ---------------- acordes: notas reais ---------------- */

const EXPECTED: Record<string, { notes: (number | null)[]; classes: string[] }> = {
  // Violão Em 0-2-2-0-0-0: Mi2 Si2 Mi3 Sol3 Si3 Mi4
  'violao-em': { notes: [40, 47, 52, 55, 59, 64], classes: ['Mi', 'Si', 'Sol'] },
  // Violão Am ×-0-2-2-1-0: Lá2 Mi3 Lá3 Dó4 Mi4
  'violao-am': { notes: [null, 45, 52, 57, 60, 64], classes: ['Lá', 'Mi', 'Dó'] },
  // Violão C ×-3-2-0-1-0: Dó3 Mi3 Sol3 Dó4 Mi4
  'violao-c': { notes: [null, 48, 52, 55, 60, 64], classes: ['Dó', 'Mi', 'Sol'] },
  // Violão G 3-2-0-0-0-3: Sol2 Si2 Ré3 Sol3 Si3 Sol4
  'violao-g': { notes: [43, 47, 50, 55, 59, 67], classes: ['Sol', 'Si', 'Ré'] },
  // Violão D ×-×-0-2-3-2: Ré3 Lá3 Ré4 Fá#4
  'violao-d': { notes: [null, null, 50, 57, 62, 66], classes: ['Ré', 'Lá', 'Fá#'] },
  // Cavaco G 0-0-0-0: Ré4 Sol4 Si4 Ré5
  'cavaco-g': { notes: [62, 67, 71, 74], classes: ['Ré', 'Sol', 'Si'] },
  // Cavaco Em 2-0-0-2: Mi4 Sol4 Si4 Mi5
  'cavaco-em': { notes: [64, 67, 71, 76], classes: ['Mi', 'Sol', 'Si'] },
  // Cavaco C 2-0-1-2: Mi4 Sol4 Dó5 Mi5
  'cavaco-c': { notes: [64, 67, 72, 76], classes: ['Mi', 'Sol', 'Dó'] },
  // Cavaco D7 4-2-1-0: Fá#4 Lá4 Dó5 Ré5
  'cavaco-d7': { notes: [66, 69, 72, 74], classes: ['Fá#', 'Lá', 'Dó', 'Ré'] },
};

check('violão tem Em, Am, C, G, D', eq(chordsFor('violao').map((c) => c.symbol), ['Em', 'Am', 'C', 'G', 'D']));
check('cavaco tem G, Em, C, D7', eq(chordsFor('cavaco').map((c) => c.symbol), ['G', 'Em', 'C', 'D7']));
for (const chord of CHORDS) {
  const expected = EXPECTED[chord.id];
  check(`${chord.symbol} (${chord.instrument}): notas corda a corda`,
    !!expected && eq(chordNotes(chord), expected.notes),
    chordNotes(chord).map((n) => (n === null ? '×' : noteLabel(n))).join(' '));
  check(`${chord.symbol} (${chord.instrument}): classes de altura`,
    !!expected && eq(chordPitchClasses(chord), expected.classes),
    chordPitchClasses(chord).join(' · '));
  const stringCount = STRINGS[chord.instrument].length;
  check(`${chord.symbol} (${chord.instrument}): casas/dedos alinhados às cordas`,
    chord.frets.length === stringCount && chord.fingers.length === stringCount
    && chord.frets.every((f, i) => (f > 0 ? chord.fingers[i] >= 1 && chord.fingers[i] <= 4 : chord.fingers[i] === 0)));
  const steps = chordStringSteps(chord);
  check(`${chord.symbol} (${chord.instrument}): arpejo guiado só com cordas que soam, grave → aguda`,
    steps.length === chord.frets.filter((f) => f >= 0).length
    && steps.every((s, i) => i === 0 || s.stringIndex > steps[i - 1].stringIndex)
    && steps.every((s) => s.midi === STRINGS[chord.instrument][s.stringIndex].midi + s.fret));
}

/* ---------------- cents e veredito ---------------- */

const a2 = midiToFrequency(45);
check('frequência exata = 0 cents', centsFromTarget(a2, 45) === 0);
check('+30 cents medidos como +30', centsFromTarget(a2 * Math.pow(2, 30 / 1200), 45) === 30);
check('-45 cents medidos como -45', centsFromTarget(a2 * Math.pow(2, -45 / 1200), 45) === -45);
check('frequência inválida = NaN', Number.isNaN(centsFromTarget(0, 45)));
check('±12 cents é afinado', tuningAssessment(12).state === 'afinado' && tuningAssessment(-12).state === 'afinado');
check('±35 cents é quase', tuningAssessment(35).state === 'quase' && tuningAssessment(-35).state === 'quase');
check('+60 cents é alto (solte a tarraxa)',
  tuningAssessment(60).state === 'alto' && tuningAssessment(60).hint.includes('solte'));
check('-60 cents é baixo (aperte a tarraxa)',
  tuningAssessment(-60).state === 'baixo' && tuningAssessment(-60).hint.includes('aperte'));
check('harmônico uma oitava acima dobra para o alvo',
  Math.abs(centsFromTarget(foldToTarget(midiToFrequency(52), 40), 40)) <= 1);
check('leitura uma oitava abaixo dobra para o alvo',
  Math.abs(centsFromTarget(foldToTarget(midiToFrequency(52) / 2, 52), 52)) <= 1);
check('nota certa em outra oitava confere no acorde', noteMatchesTarget(64, 8, 52));
check('nota errada não confere', !noteMatchesTarget(65, 0, 52));
check('nota certa mas muito desafinada não confere', !noteMatchesTarget(52, 80, 52));

/* ---------------- padrões rítmicos ---------------- */

check('contagem tem 8 semicolcheias', RHYTHM_COUNT.length === 8);
for (const pattern of RHYTHM_PATTERNS) {
  check(`${pattern.name}: grade de 8 semicolcheias`, pattern.steps.length === 8,
    pattern.steps.join(' '));
  check(`${pattern.name}: BPM inicial dentro da faixa`,
    pattern.bpmStart >= pattern.bpmRange[0] && pattern.bpmStart <= pattern.bpmRange[1]);
}
check('violão tem samba, bossa e baião',
  ['samba-violao', 'bossa', 'baiao'].every((id) => patternsFor('violao').some((p) => p.id === id)));
check('cavaco tem samba de roda, pagode e choro',
  ['samba-cavaco', 'pagode', 'choro'].every((id) => patternsFor('cavaco').some((p) => p.id === id)));
check('há acento, abafado e antecipação nas levadas brasileiras',
  RHYTHM_PATTERNS.some((p) => p.steps.includes('acento'))
  && RHYTHM_PATTERNS.some((p) => p.steps.includes('abafado'))
  && RHYTHM_PATTERNS.some((p) => p.steps.includes('antecipacao')));
check('antecipação cai na última semicolcheia (antes do próximo tempo forte)',
  RHYTHM_PATTERNS.filter((p) => p.steps.includes('antecipacao'))
    .every((p) => p.steps[7] === 'antecipacao'));
check('semicolcheia a 120 BPM = 125 ms', stepDurationMs(120) === 125);
check('semicolcheia a 60 BPM = 250 ms', stepDurationMs(60) === 250);
const samba = RHYTHM_PATTERNS.find((p) => p.id === 'samba-cavaco')!;
check('clampBpm respeita a faixa da levada',
  clampBpm(999, samba) === samba.bpmRange[1] && clampBpm(10, samba) === samba.bpmRange[0]);

/* ---------------- mapa de peças ---------------- */

for (const instrument of ['violao', 'cavaco'] as const) {
  const parts = INSTRUMENT_PARTS[instrument];
  check(`${instrument}: mapa com 10 peças, ids únicos, nome e papel no som`,
    parts.length === 10
    && new Set(parts.map((p) => p.id)).size === parts.length
    && parts.every((p) => p.name.length > 0 && p.role.length > 20));
  check(`${instrument}: botões do mapa dentro do desenho (0–100%)`,
    parts.every((p) => p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100));
  check(`${instrument}: peças essenciais presentes`,
    ['tarraxas', 'pestana', 'braco', 'trastes', 'cordas', 'boca', 'tampo', 'cavalete', 'caixa']
      .every((id) => parts.some((p) => p.id === id)));
}

/* ---------------- aberturas e modos (24 seções) ---------------- */

check('24 aberturas ouvir-primeiro (12 por curso)',
  Object.keys(STRING_SECTION_OPENINGS).length === 24);
for (const courseId of [VIOLAO_COURSE_ID, CAVACO_COURSE_ID]) {
  check(`${courseId}: abertura em todas as 12 seções`,
    Array.from({ length: 12 }, (_, i) => stringSectionOpening(courseId, i))
      .every((opening) => typeof opening === 'string' && opening.length > 40));
}
check('aberturas são distintas entre si',
  new Set(Object.values(STRING_SECTION_OPENINGS)).size === 24);
check('curso desconhecido não tem abertura nem modo',
  stringSectionOpening('outro-curso', 0) === null && stringLabMode('outro-curso', 1) === null);
check('instrumento por curso',
  instrumentForCourse(VIOLAO_COURSE_ID) === 'violao'
  && instrumentForCourse(CAVACO_COURSE_ID) === 'cavaco'
  && instrumentForCourse('x') === null);

check('violão: mapa na seção 2 (índice 1)', stringLabMode(VIOLAO_COURSE_ID, 1) === 'mapa');
check('violão: afinação no índice 5', stringLabMode(VIOLAO_COURSE_ID, 5) === 'afinar');
check('violão: acordes no índice 8', stringLabMode(VIOLAO_COURSE_ID, 8) === 'acordes');
check('violão: ritmo no índice 9', stringLabMode(VIOLAO_COURSE_ID, 9) === 'ritmo');
check('cavaco: mapa na seção 2 (índice 1)', stringLabMode(CAVACO_COURSE_ID, 1) === 'mapa');
check('cavaco: referência no índice 2', stringLabMode(CAVACO_COURSE_ID, 2) === 'referencia');
check('cavaco: afinação no índice 5', stringLabMode(CAVACO_COURSE_ID, 5) === 'afinar');
check('cavaco: acordes no índice 7', stringLabMode(CAVACO_COURSE_ID, 7) === 'acordes');
check('cavaco: ritmo nos índices 8 e 9',
  stringLabMode(CAVACO_COURSE_ID, 8) === 'ritmo' && stringLabMode(CAVACO_COURSE_ID, 9) === 'ritmo');
check('seções sem laboratório retornam null (só abertura)',
  stringLabMode(VIOLAO_COURSE_ID, 0) === null && stringLabMode(CAVACO_COURSE_ID, 11) === null);

console.log(failures === 0 ? '\n✓ Todos os testes do laboratório de cordas passaram.' : `\n✗ ${failures} teste(s) falharam.`);
process.exit(failures === 0 ? 0 : 1);
