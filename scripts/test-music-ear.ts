/**
 * Teste da lógica do laboratório de ouvido HENIZA Cult.
 * Rode: npx tsx scripts/test-music-ear.ts
 */
import {
  autoCorrelate,
  degreeChordName,
  degreeChordNotes,
  frequencyToNote,
  generateEarPhrase,
  median,
  midiToFrequency,
  pitchClassMatches,
  tuningVerdict,
} from '../src/services/musicEar';

let failures = 0;
function check(label: string, ok: boolean, detail = '') {
  console.log(`${ok ? '✓' : '✗ FALHOU'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
}

// frequência → nota
const a4 = frequencyToNote(440);
check('440 Hz = Lá4, 0 cents', a4?.name === 'Lá' && a4.octave === 4 && a4.cents === 0, JSON.stringify(a4));
const c4 = frequencyToNote(261.63);
check('261,63 Hz = Dó4', c4?.name === 'Dó' && c4.octave === 4 && Math.abs(c4.cents) <= 1, JSON.stringify(c4));
const sharp = frequencyToNote(440 * Math.pow(2, 40 / 1200));
check('+40 cents lê como alto', sharp !== null && tuningVerdict(sharp.cents) === 'alto', `cents=${sharp?.cents}`);
const flat = frequencyToNote(440 * Math.pow(2, -40 / 1200));
check('-40 cents lê como baixo', flat !== null && tuningVerdict(flat.cents) === 'baixo', `cents=${flat?.cents}`);
check('±25 cents é afinado', tuningVerdict(25) === 'afinado' && tuningVerdict(-25) === 'afinado');
check('frequência fora da faixa retorna null', frequencyToNote(20) === null && frequencyToNote(5000) === null);
check('midiToFrequency(69) = 440', Math.abs(midiToFrequency(69) - 440) < 0.001);
check('midiToFrequency(60) ≈ 261,63', Math.abs(midiToFrequency(60) - 261.63) < 0.01);

// autocorrelação com senoide sintética (voz simulada)
function sineBuffer(freq: number, sampleRate = 44100, size = 4096, harmonics = false): Float32Array {
  const buf = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const t = i / sampleRate;
    buf[i] = 0.6 * Math.sin(2 * Math.PI * freq * t)
      + (harmonics ? 0.3 * Math.sin(2 * Math.PI * freq * 2 * t) + 0.15 * Math.sin(2 * Math.PI * freq * 3 * t) : 0);
  }
  return buf;
}
for (const freq of [196, 261.63, 329.63, 440, 523.25]) {
  const detected = autoCorrelate(sineBuffer(freq), 44100);
  const note = frequencyToNote(detected);
  check(`autocorrelação ${freq} Hz`, Math.abs(detected - freq) / freq < 0.01, `detectado=${detected.toFixed(1)} Hz (${note?.name}${note?.octave})`);
}
const withHarmonics = autoCorrelate(sineBuffer(220, 44100, 4096, true), 44100);
check('autocorrelação com harmônicos (220 Hz)', Math.abs(withHarmonics - 220) / 220 < 0.01, `detectado=${withHarmonics.toFixed(1)}`);
check('silêncio retorna -1', autoCorrelate(new Float32Array(4096), 44100) === -1);
check('mediana estabiliza', median([440, 441, 880, 439]) === 440.5);

// mapa harmônico: tom de Dó (60)
check('grau I em Dó = Dó', degreeChordName(60, 0) === 'Dó');
check('grau ii em Dó = Rém', degreeChordName(60, 1) === 'Rém');
check('grau V em Dó = Sol', degreeChordName(60, 4) === 'Sol');
check('grau vii° em Dó = Si°', degreeChordName(60, 6) === 'Si°');
check('tríade do V em Dó = Sol-Si-Ré', JSON.stringify(degreeChordNotes(60, 4)) === JSON.stringify([67, 71, 74]));
check('grau I em Sol (67) = Sol', degreeChordName(67, 0) === 'Sol');

// tirar de ouvido em fatias (rand determinístico)
let seed = 42;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
for (const len of [2, 3, 4, 5]) {
  const phrase = generateEarPhrase(60, len, rand);
  const inScale = phrase.notes.every((n) => [0, 2, 4, 5, 7, 9, 11].includes(((n - 60) % 12 + 12) % 12));
  check(`frase de ${len} notas na escala, abre na tônica`, phrase.notes.length === len && phrase.notes[0] === 60 && inScale, phrase.notes.join(','));
}
check('oitava aceita na resposta cantada', pitchClassMatches(72, 60) && pitchClassMatches(48, 60) && !pitchClassMatches(62, 60));

console.log(failures ? `\n${failures} falha(s)` : '\nTodos os testes passaram');
process.exit(failures ? 1 : 0);
