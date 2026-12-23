/**
 * Teste da lógica do laboratório vivo de piano HENIZA Cult.
 * Rode: npx tsx scripts/test-piano-lab.ts
 */
import {
  KEYBOARD_END,
  KEYBOARD_START,
  PIANO_COURSE_ID,
  PIANO_PARTS,
  PROGRESSIONS,
  RHYTHM_PATTERNS,
  buildTriad,
  centsVerdict,
  checkChordAnswer,
  deviationCents,
  generateChordExercise,
  generateNoteExercise,
  identifyChord,
  isBlackKey,
  keyboardKeys,
  midiToFrequency,
  noteLabel,
  pianoLabMode,
  pianoSectionOpening,
  progressionChords,
  stepDurationSeconds,
  whiteKeyCount,
} from '../src/services/pianoLab';

let failures = 0;
function check(label: string, ok: boolean, detail = '') {
  console.log(`${ok ? '✓' : '✗ FALHOU'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
}
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// teclado: 2 oitavas Dó3–Dó5
const keys = keyboardKeys();
check('teclado tem 25 teclas (2 oitavas + Dó)', keys.length === 25 && keys[0].midi === KEYBOARD_START && keys[24].midi === KEYBOARD_END);
check('15 teclas brancas, 10 pretas', whiteKeyCount() === 15 && keys.filter((k) => k.black).length === 10);
check('Dó4 = 60, Lá4 = 440 Hz', noteLabel(60) === 'Dó4' && Math.abs(midiToFrequency(69) - 440) < 0.001);
check('pretas são Dó#/Ré#/Fá#/Sol#/Lá#', isBlackKey(61) && isBlackKey(63) && isBlackKey(66) && isBlackKey(68) && isBlackKey(70) && !isBlackKey(64));
check('preta posiciona após a branca anterior (Dó#4 após Dó4, 8ª branca)', keys.find((k) => k.midi === 61)?.whiteIndex === 7);

// tríades e inversões
check('Dó maior fundamental = Dó-Mi-Sol', eq(buildTriad(60, 'maior', 0), [60, 64, 67]));
check('Dó maior 1ª inversão = Mi-Sol-Dó', eq(buildTriad(60, 'maior', 1), [64, 67, 72]));
check('Dó maior 2ª inversão = Sol-Dó-Mi', eq(buildTriad(60, 'maior', 2), [67, 72, 76]));
check('Ré menor = Ré-Fá-Lá', eq(buildTriad(62, 'menor', 0), [62, 65, 69]));
check('Si diminuto = Si-Ré-Fá', eq(buildTriad(59, 'diminuto', 0), [59, 62, 65]));

// identificação
const cMaj = identifyChord([64, 67, 72]);
check('Mi-Sol-Dó = Dó maior 1ª inversão', cMaj?.rootName === 'Dó' && cMaj.quality === 'maior' && cMaj.inversion === 1 && cMaj.shortName === 'Dó/Mi', JSON.stringify(cMaj));
const dMin = identifyChord([62, 65, 69]);
check('Ré-Fá-Lá = Rém fundamental', dMin?.shortName === 'Rém' && dMin.inversion === 0);
const bDim = identifyChord([59, 62, 65]);
check('Si-Ré-Fá = Si°', bDim?.shortName === 'Si°' && bDim.quality === 'diminuto');
const aug = identifyChord([60, 64, 68]);
check('Dó-Mi-Sol# = Dó+ (fundamental no baixo)', aug?.shortName === 'Dó+' && aug.quality === 'aumentado');
check('oitava dobrada não quebra a identificação', identifyChord([48, 60, 64, 67])?.shortName === 'Dó');
check('2 notas não é tríade', identifyChord([60, 64]) === null);
check('cluster não é tríade', identifyChord([60, 61, 62]) === null);

// conferência de exercício na tela
const okCheck = checkChordAnswer([64, 67, 72], buildTriad(60, 'maior', 1));
check('acorde certo com inversão certa passa', okCheck.correct && okCheck.bassOk);
const wrongBass = checkChordAnswer([60, 64, 67], buildTriad(60, 'maior', 1));
check('notas certas com baixo errado não passa', !wrongBass.correct && !wrongBass.bassOk && wrongBass.missing.length === 0);
const missing = checkChordAnswer([60, 67], buildTriad(60, 'maior', 0));
check('falta Mi é apontado', !missing.correct && eq(missing.missing, ['Mi']));
const extra = checkChordAnswer([60, 64, 67, 69], buildTriad(60, 'maior', 0));
check('sobra Lá é apontado', !extra.correct && eq(extra.extra, ['Lá']));

// exercícios determinísticos
let seed = 7;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
for (let i = 0; i < 30; i++) {
  const ex = generateNoteExercise(rand);
  if (ex.targetMidi < KEYBOARD_START || ex.targetMidi > KEYBOARD_END) {
    check('exercício de nota dentro do teclado', false, String(ex.targetMidi));
    break;
  }
  if (i === 29) check('exercício de nota dentro do teclado (30 sorteios)', true);
}
for (let i = 0; i < 30; i++) {
  const ex = generateChordExercise(rand);
  const id = identifyChord(ex.targetNotes);
  const within = ex.targetNotes.every((n) => n >= KEYBOARD_START && n <= KEYBOARD_END);
  if (!within || id?.inversion !== ex.inversion || id?.quality !== ex.quality) {
    check('exercício de acorde coerente e tocável', false, JSON.stringify(ex));
    break;
  }
  if (i === 29) check('exercício de acorde coerente e tocável (30 sorteios)', true);
}

// microfone: cents com oitava aceita
check('nota exata = 0 cents, afinado', deviationCents(60, 0, 60) === 0 && centsVerdict(0) === 'afinado');
check('oitava acima conta como a mesma nota', deviationCents(72, 10, 60) === 10 && centsVerdict(10) === 'afinado');
check('+40 cents = alto', deviationCents(60, 40, 60) === 40 && centsVerdict(40) === 'alto');
check('-40 cents = baixo', centsVerdict(-40) === 'baixo');
check('semitom acima = outra nota', centsVerdict(deviationCents(61, 0, 60)) === 'outra-nota');
check('±25 cents é o limite do afinado', centsVerdict(25) === 'afinado' && centsVerdict(26) === 'alto');

// anatomia
check('9 peças com nome e papel no som', PIANO_PARTS.length === 9 && PIANO_PARTS.every((p) => p.name && p.role.length > 40));
check('peças essenciais presentes', ['teclas', 'martelos', 'cordas', 'tabua', 'abafadores', 'pedais'].every((id) => PIANO_PARTS.some((p) => p.id === id)));

// harmonia e progressões
const pop = progressionChords(48, 'pop');
check('I–vi–IV–V em Dó = Dó, Lám, Fá, Sol', eq(pop.map((c) => c.name), ['Dó', 'Lám', 'Fá', 'Sol']), pop.map((c) => c.name).join(','));
check('progressão dentro do teclado', pop.every((c) => c.notes.every((n) => n >= KEYBOARD_START && n <= KEYBOARD_END)));
const bossa = progressionChords(48, 'bossa');
check('ii–V–I em Dó = Rém, Sol, Dó', eq(bossa.map((c) => c.name), ['Rém', 'Sol', 'Dó']));
check('condução de vozes anda pouco (≤12 semitons/acorde)', pop.every((c, i) => i === 0
  || c.notes.reduce((s, n, k) => s + Math.abs(n - pop[i - 1].notes[k]), 0) <= 12));
check('todas as progressões geram acordes identificáveis', PROGRESSIONS.every((p) =>
  progressionChords(53, p.id).every((c) => identifyChord(c.notes) !== null)));

// ritmos brasileiros
const byId = Object.fromEntries(RHYTHM_PATTERNS.map((p) => [p.id, p]));
check('samba/bossa/baião têm 8 semicolcheias', ['samba', 'bossa', 'baiao'].every((id) => byId[id].steps.length === 8));
check('valsa tem 12 semicolcheias (3/4 honesto)', byId.valsa.steps.length === 12);
check('todo padrão tem baixo e acorde', RHYTHM_PATTERNS.every((p) =>
  p.steps.some((s) => s.bass) && p.steps.some((s) => s.chord)));
check('valsa: baixo no 1, acorde nos tempos 2 e 3',
  byId.valsa.steps[0].bass === 'root' && byId.valsa.steps[4].chord && byId.valsa.steps[8].chord);
check('semicolcheia a 120 BPM = 0,125s', Math.abs(stepDurationSeconds(120) - 0.125) < 0.0001);
check('BPM padrão dentro do metrônomo (50–140)', RHYTHM_PATTERNS.every((p) => p.defaultBpm >= 50 && p.defaultBpm <= 140));

// aberturas ouvir-primeiro e modos por seção
for (let i = 0; i < 12; i++) {
  const opening = pianoSectionOpening(PIANO_COURSE_ID, i);
  if (!opening || opening.length < 60) { check(`abertura da seção ${i}`, false); break; }
  if (i === 11) check('12 aberturas ouvir-primeiro presentes', true);
}
check('outro curso não recebe abertura', pianoSectionOpening('outro-curso', 1) === null);
check('modos: 1 anatomia, 5 teclado, 6 acordes, 8 microfone, 9 ritmos, 10 harmonia',
  pianoLabMode(PIANO_COURSE_ID, 1) === 'anatomia'
  && pianoLabMode(PIANO_COURSE_ID, 5) === 'teclado'
  && pianoLabMode(PIANO_COURSE_ID, 6) === 'acordes'
  && pianoLabMode(PIANO_COURSE_ID, 8) === 'microfone'
  && pianoLabMode(PIANO_COURSE_ID, 9) === 'ritmos'
  && pianoLabMode(PIANO_COURSE_ID, 10) === 'harmonia');
check('seções sem laboratório retornam null', [0, 2, 3, 4, 7, 11].every((i) => pianoLabMode(PIANO_COURSE_ID, i) === null));

console.log(failures ? `\n${failures} falha(s)` : '\nTodos os testes passaram');
process.exit(failures ? 1 : 0);
