import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KEYBOARD_END,
  KEYBOARD_START,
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
  noteName,
  pianoLabMode,
  pianoSectionOpening,
  pitchClass,
  progressionChords,
  stepDurationSeconds,
  whiteKeyCount,
  type ChordExercise,
  type NoteExercise,
  type PianoLabMode,
  type RhythmId,
  type RhythmStep,
  type TriadQuality,
} from '../services/pianoLab';
import {
  autoCorrelate,
  frequencyToNote,
  median,
  type DetectedNote,
} from '../services/musicEar';

/**
 * Laboratório vivo de piano HENIZA Cult (piano-cult-da-madeira-ao-som).
 * Ouvir → Ver → Tocar → Nomear, 100% no aparelho e custo zero:
 * WebAudio sintetiza o piano (harmônicos + decay), o microfone só liga
 * com toque do aluno e nenhum áudio sai do navegador.
 * Monta só perto da tela (performance no celular).
 */

export { pianoLabMode, pianoSectionOpening };
export type { PianoLabMode };

/* ---------------- áudio: síntese tipo piano ---------------- */

let sharedCtx: AudioContext | null = null;
let master: GainNode | null = null;

function audioCtx(): AudioContext {
  if (!sharedCtx) {
    sharedCtx = new AudioContext();
    const comp = sharedCtx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.connect(sharedCtx.destination);
    master = sharedCtx.createGain();
    master.gain.value = 0.9;
    master.connect(comp);
  }
  if (sharedCtx.state === 'suspended') void sharedCtx.resume();
  return sharedCtx;
}

/** Nota sintetizada tipo piano: harmônicos que morrem do agudo para o grave. */
function playPiano(midi: number, when = 0, duration = 2.4, velocity = 0.5) {
  const ctx = audioCtx();
  const start = ctx.currentTime + when;
  const freq = midiToFrequency(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = Math.min(6500, 900 + freq * 5);
  filter.connect(master as GainNode);

  const partials: Array<[number, number, number]> = [
    // [múltiplo, ganho, fração do decay]
    [1, 1, 1],
    [2, 0.45, 0.55],
    [3, 0.18, 0.32],
    [4, 0.07, 0.18],
  ];
  for (const [mult, gainPeak, decayFrac] of partials) {
    const osc = ctx.createOscillator();
    osc.type = mult === 1 ? 'triangle' : 'sine';
    osc.frequency.value = freq * mult;
    const gain = ctx.createGain();
    const peak = velocity * 0.32 * gainPeak;
    const decay = Math.max(0.12, duration * decayFrac);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
    osc.connect(gain).connect(filter);
    osc.start(start);
    osc.stop(start + decay + 0.05);
  }
}

function playNotes(notes: number[], arpeggio = false, duration = 2.4, velocity = 0.5) {
  notes.forEach((n, i) => playPiano(n, arpeggio ? i * 0.28 : 0, duration, velocity));
}

function playClick(when: number, accent: boolean) {
  const ctx = audioCtx();
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.value = accent ? 1560 : 1040;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(accent ? 0.06 : 0.035, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.04);
  osc.connect(gain).connect(master as GainNode);
  osc.start(start);
  osc.stop(start + 0.06);
}

/* ---------------- peças visuais ---------------- */

function LabShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mt-2 overflow-hidden rounded-2xl border border-amber-400/30 bg-gradient-to-br from-[#1d1405] via-[#120d06] to-[#06231d] p-3.5 sm:p-4">
      <p className="text-[11px] font-black uppercase tracking-widest text-amber-300">
        🎹 Laboratório vivo de piano · HENIZA Cult
      </p>
      <p className="mt-1 text-base font-black text-white">{title}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{subtitle}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

const btnPrimary = 'min-h-[44px] rounded-xl bg-amber-400 px-4 text-sm font-black text-amber-950';
const btnGhost = 'min-h-[44px] rounded-xl border border-white/25 px-4 text-sm font-black text-slate-100';
const chip = (active: boolean) =>
  `min-h-[36px] rounded-lg px-3 text-xs font-black ${active ? 'bg-amber-400 text-amber-950' : 'border border-white/20 text-slate-200'}`;

/* ---------------- teclado tocável (2 oitavas) ---------------- */

interface KeyboardProps {
  /** Notas acesas por demonstração. */
  highlight?: number[];
  /** Notas escolhidas pelo aluno (acorde em montagem). */
  selected?: number[];
  lastPlayed?: number | null;
  onTap: (midi: number) => void;
}

function Keyboard({ highlight = [], selected = [], lastPlayed = null, onTap }: KeyboardProps) {
  const keys = useMemo(() => keyboardKeys(), []);
  const whites = whiteKeyCount();
  const whiteW = 100 / whites;
  const blackW = whiteW * 0.62;
  const hi = new Set(highlight);
  const sel = new Set(selected);

  return (
    <div className="relative h-44 select-none touch-manipulation overflow-hidden rounded-xl border border-black/60 bg-[#111] shadow-inner sm:h-52"
      role="group" aria-label="Teclado de piano de duas oitavas">
      <div className="absolute inset-0 flex">
        {keys.filter((k) => !k.black).map((k) => (
          <button key={k.midi} type="button" aria-label={k.label} onClick={() => onTap(k.midi)}
            className={`relative flex-1 border-r border-slate-300/80 transition-colors last:border-r-0 ${
              sel.has(k.midi) ? 'bg-emerald-300' : hi.has(k.midi) ? 'bg-cyan-200' : lastPlayed === k.midi ? 'bg-amber-200' : 'bg-gradient-to-b from-[#fffdf5] to-[#e8e2d0]'
            } active:bg-amber-200`}>
            <span className={`absolute bottom-1 left-0 right-0 text-center text-[9px] font-black ${pitchClass(k.midi) === 0 ? 'text-amber-700' : 'text-slate-500'}`}>
              {pitchClass(k.midi) === 0 ? k.label : k.name}
            </span>
          </button>
        ))}
      </div>
      {keys.filter((k) => k.black).map((k) => (
        <button key={k.midi} type="button" aria-label={k.label} onClick={() => onTap(k.midi)}
          className={`absolute top-0 z-10 h-[60%] rounded-b-md border border-black shadow-md transition-colors ${
            sel.has(k.midi) ? 'bg-emerald-500' : hi.has(k.midi) ? 'bg-cyan-500' : lastPlayed === k.midi ? 'bg-amber-500' : 'bg-gradient-to-b from-[#3a3a3a] to-black'
          } active:bg-amber-500`}
          style={{ left: `${(k.whiteIndex + 1) * whiteW - blackW / 2}%`, width: `${blackW}%` }}>
          <span className="absolute bottom-1 left-0 right-0 text-center text-[8px] font-bold text-white/70">{k.name}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------------- microfone: detecção no aparelho ---------------- */

function usePitchListener() {
  const [listening, setListening] = useState(false);
  const [detected, setDetected] = useState<DetectedNote | null>(null);
  const [error, setError] = useState('');
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);
  const historyRef = useRef<number[]>([]);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    historyRef.current = [];
    setListening(false);
    setDetected(null);
  }, []);

  const start = useCallback(async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      streamRef.current = stream;
      const ctx = audioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      source.connect(analyser);
      const buffer = new Float32Array(analyser.fftSize);
      setListening(true);
      let last = 0;
      const tick = (now: number) => {
        rafRef.current = requestAnimationFrame(tick);
        if (now - last < 90) return; // ~11 leituras/s: leve no celular
        last = now;
        analyser.getFloatTimeDomainData(buffer);
        const freq = autoCorrelate(buffer, ctx.sampleRate);
        if (freq > 0) {
          historyRef.current = [...historyRef.current.slice(-4), freq];
          setDetected(frequencyToNote(median(historyRef.current)));
        } else {
          historyRef.current = [];
          setDetected(null);
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setError('Microfone não liberado. Permita o acesso no navegador para o curso escutar você — ou confira tocando na tela, nos botões abaixo.');
      setListening(false);
    }
  }, []);

  useEffect(() => stop, [stop]);
  return { listening, detected, error, start, stop };
}

/* ---------------- anatomia clicável ---------------- */

const PART_DEMO: Record<string, () => void> = {
  teclas: () => playPiano(60),
  martelos: () => playPiano(67, 0, 1.2, 0.65),
  cordas: () => playNotes([48, 55, 60, 64], true, 2.8),
  tabua: () => playNotes([48, 52, 55], false, 3.2, 0.55),
  abafadores: () => { playPiano(60, 0, 0.25); playPiano(60, 0.6, 2.4); },
  pedais: () => playNotes([48, 55, 60, 64, 67], true, 3.6, 0.45),
  armacao: () => playPiano(36, 0, 3, 0.7),
  cravelhas: () => { playPiano(69, 0, 1); playPiano(69, 0.7, 1.4); },
  tampa: () => playNotes([60, 64, 67, 72], true, 2.6, 0.55),
};

function AnatomyLab() {
  const [partId, setPartId] = useState('tabua');
  const part = PIANO_PARTS.find((p) => p.id === partId) ?? PIANO_PARTS[0];
  const sel = (id: string) => partId === id;
  const stroke = (id: string) => (sel(id) ? '#22d3ee' : 'rgba(255,255,255,0.35)');
  const sw = (id: string) => (sel(id) ? 3.5 : 1.2);
  const pick = (id: string) => setPartId(id);

  return (
    <LabShell title="Mapa da anatomia: da madeira ao som"
      subtitle="Toque numa peça do desenho (ou no nome) e veja o papel dela no som. Depois aperte ouvir e ligue peça, gesto e som.">
      <div className="space-y-3">
        <svg viewBox="0 0 640 360" className="w-full rounded-xl border border-white/10 bg-black/40" role="img"
          aria-label="Desenho esquemático de um piano de cauda com peças clicáveis">
          {/* tampa aberta */}
          <g onClick={() => pick('tampa')} className="cursor-pointer">
            <polygon points="130,148 545,38 585,148" fill={sel('tampa') ? 'rgba(34,211,238,0.25)' : 'rgba(180,120,40,0.35)'}
              stroke={stroke('tampa')} strokeWidth={sw('tampa')} />
            <line x1="470" y1="140" x2="505" y2="72" stroke={stroke('tampa')} strokeWidth="3" />
          </g>
          {/* caixa / corpo */}
          <path d="M95,150 L560,150 C605,150 605,205 545,222 C430,252 300,240 205,224 L95,224 Z"
            fill="#2a1a08" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
          {/* tábua harmônica */}
          <g onClick={() => pick('tabua')} className="cursor-pointer">
            <path d="M120,162 L545,162 C580,162 580,198 530,212 C425,238 305,228 215,214 L120,214 Z"
              fill={sel('tabua') ? 'rgba(34,211,238,0.35)' : 'rgba(217,164,65,0.5)'}
              stroke={stroke('tabua')} strokeWidth={sw('tabua')} />
          </g>
          {/* armação de ferro */}
          <g onClick={() => pick('armacao')} className="cursor-pointer" fill="none">
            <path d="M150,168 C280,150 430,155 540,180" stroke={sel('armacao') ? '#22d3ee' : '#c9a227'} strokeWidth={sel('armacao') ? 7 : 5} />
            <path d="M170,205 C300,190 440,195 525,208" stroke={sel('armacao') ? '#22d3ee' : '#c9a227'} strokeWidth={sel('armacao') ? 7 : 5} />
            <line x1="280" y1="160" x2="300" y2="200" stroke={sel('armacao') ? '#22d3ee' : '#c9a227'} strokeWidth="5" />
            <line x1="420" y1="162" x2="435" y2="202" stroke={sel('armacao') ? '#22d3ee' : '#c9a227'} strokeWidth="5" />
          </g>
          {/* cordas */}
          <g onClick={() => pick('cordas')} className="cursor-pointer">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <line key={i} x1="150" y1={172 + i * 6} x2={545 - i * 28} y2={176 + i * 6}
                stroke={sel('cordas') ? '#22d3ee' : 'rgba(255,240,200,0.75)'} strokeWidth={sel('cordas') ? 2.4 : 1.2} />
            ))}
          </g>
          {/* cravelhas */}
          <g onClick={() => pick('cravelhas')} className="cursor-pointer">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect key={i} x={132 + i * 13} y={150} width="7" height="14" rx="2"
                fill={sel('cravelhas') ? '#22d3ee' : '#9ca3af'} stroke={stroke('cravelhas')} strokeWidth={sw('cravelhas')} />
            ))}
          </g>
          {/* abafadores */}
          <g onClick={() => pick('abafadores')} className="cursor-pointer">
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={245 + i * 26} y={158} width="18" height="12" rx="3"
                fill={sel('abafadores') ? '#22d3ee' : '#e5e7eb'} stroke={stroke('abafadores')} strokeWidth={sw('abafadores')} />
            ))}
          </g>
          {/* martelos */}
          <g onClick={() => pick('martelos')} className="cursor-pointer">
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <line x1={150 + i * 24} y1={222} x2={168 + i * 24} y2={192}
                  stroke={sel('martelos') ? '#22d3ee' : '#d6c9a8'} strokeWidth="3" />
                <circle cx={170 + i * 24} cy={189} r="8"
                  fill={sel('martelos') ? '#22d3ee' : '#f5f0dc'} stroke={stroke('martelos')} strokeWidth={sw('martelos')} />
              </g>
            ))}
          </g>
          {/* teclas */}
          <g onClick={() => pick('teclas')} className="cursor-pointer">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <rect key={i} x={18 + i * 13} y={200} width="12" height="34"
                fill={sel('teclas') ? '#a5f3fc' : '#fffdf5'} stroke={stroke('teclas')} strokeWidth={sw('teclas')} />
            ))}
            {[0, 1, 3, 4, 5].map((i) => (
              <rect key={i} x={26 + i * 13} y={200} width="8" height="20" fill="#111" />
            ))}
          </g>
          {/* pernas e pedais */}
          <rect x="120" y="224" width="14" height="105" fill="#1f1305" stroke="rgba(255,255,255,0.2)" />
          <rect x="520" y="218" width="14" height="111" fill="#1f1305" stroke="rgba(255,255,255,0.2)" />
          <g onClick={() => pick('pedais')} className="cursor-pointer">
            <line x1="300" y1="232" x2="300" y2="318" stroke={stroke('pedais')} strokeWidth="4" />
            {[0, 1, 2].map((i) => (
              <rect key={i} x={272 + i * 22} y={318} width="18" height="9" rx="4"
                fill={sel('pedais') ? '#22d3ee' : '#c9a227'} stroke={stroke('pedais')} strokeWidth={sw('pedais')} />
            ))}
          </g>
          <text x="18" y="352" fill="rgba(255,255,255,0.55)" fontSize="13" fontWeight="700">
            Piano de cauda (esquema HENIZA) — toque nas peças
          </text>
        </svg>

        <div className="flex flex-wrap gap-1.5">
          {PIANO_PARTS.map((p) => (
            <button key={p.id} type="button" onClick={() => pick(p.id)} className={chip(sel(p.id))}>{p.name}</button>
          ))}
        </div>

        <div className="rounded-xl border border-cyan-300/30 bg-black/30 p-3" aria-live="polite">
          <p className="text-sm font-black text-white">{part.name}</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-200">{part.role}</p>
          <button type="button" onClick={() => PART_DEMO[part.id]?.()} className={`${btnPrimary} mt-2.5`}>
            ▶ Ouvir o papel de {part.name.toLowerCase()}
          </button>
          {part.id === 'abafadores' && (
            <p className="mt-1.5 text-[11px] text-slate-400">Primeiro som: nota calada pelo abafador. Segundo: nota solta, morrendo sozinha.</p>
          )}
        </div>
      </div>
    </LabShell>
  );
}

/* ---------------- mapa do teclado + exercício de nota ---------------- */

function KeyboardMapLab() {
  const [last, setLast] = useState<number | null>(null);
  const [exercise, setExercise] = useState<NoteExercise | null>(null);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState({ right: 0, total: 0 });

  const tap = (midi: number) => {
    playPiano(midi);
    setLast(midi);
    if (exercise) {
      const ok = midi === exercise.targetMidi;
      setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }));
      if (ok) {
        setFeedback(`✓ Isso: ${noteLabel(midi)}. Achou pelo mapa, não pela sorte. Peça outra nota.`);
        setExercise(null);
      } else {
        setFeedback(`✗ Essa foi ${noteLabel(midi)}. O alvo é ${noteLabel(exercise.targetMidi)} — ache o Dó mais perto e conte a partir dele.`);
      }
    }
  };

  return (
    <LabShell title="Mapa do teclado: duas oitavas na sua mão"
      subtitle="Toque livre e veja o nome de cada nota. Os grupos de 2 e 3 teclas pretas são o mapa: o Dó mora sempre à esquerda do grupo de 2.">
      <div className="space-y-3">
        <Keyboard lastPlayed={last} onTap={tap} />
        <div className="flex flex-wrap items-center gap-2" aria-live="polite">
          <span className="text-sm font-bold text-slate-200">
            {last !== null
              ? <>Você tocou <strong className="text-lg text-white">{noteLabel(last)}</strong> · {midiToFrequency(last).toFixed(1).replace('.', ',')} Hz · tecla {isBlackKey(last) ? 'preta' : 'branca'}</>
              : 'Toque uma tecla para começar.'}
          </span>
          {score.total > 0 && <span className="text-xs font-black text-emerald-300">{score.right}/{score.total} acertos</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={btnPrimary}
            onClick={() => { const ex = generateNoteExercise(); setExercise(ex); setFeedback(`${ex.prompt}.`); }}>
            🎯 Exercício: ache a nota
          </button>
          {exercise && (
            <button type="button" className={btnGhost} onClick={() => playPiano(exercise.targetMidi)}>
              ▶ Ouvir a nota-alvo antes
            </button>
          )}
          {feedback && <p className="w-full text-xs font-bold leading-relaxed text-slate-100">{feedback}</p>}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          O desenho se repete a cada oitava: Dó–Si, depois Dó de novo. Quem enxerga o grupo de 2 e 3 nunca se perde no teclado inteiro.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- acordes e inversões ---------------- */

const CHORD_ROOTS = [48, 50, 52, 53, 55, 57];
const QUALITIES: TriadQuality[] = ['maior', 'menor', 'diminuto', 'aumentado'];

function ChordsLab() {
  const [selected, setSelected] = useState<number[]>([60, 64, 67]);
  const [last, setLast] = useState<number | null>(null);
  const [root, setRoot] = useState(48);
  const [quality, setQuality] = useState<TriadQuality>('maior');
  const [exercise, setExercise] = useState<ChordExercise | null>(null);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState({ right: 0, total: 0 });
  const identified = identifyChord(selected);

  const tap = (midi: number) => {
    playPiano(midi);
    setLast(midi);
    setSelected((s) => (s.includes(midi) ? s.filter((n) => n !== midi) : [...s.slice(-5), midi].sort((a, b) => a - b)));
  };

  const showTriad = (inversion: number) => {
    const notes = buildTriad(root + 12, quality, inversion);
    setSelected(notes);
    setExercise(null);
    setFeedback('');
    playNotes(notes, true);
  };

  const check = () => {
    if (!exercise) return;
    const result = checkChordAnswer(selected, exercise.targetNotes);
    setScore((s) => ({ right: s.right + (result.correct ? 1 : 0), total: s.total + 1 }));
    if (result.correct) {
      setFeedback(`✓ ${exercise.prompt.replace('Monte ', '')} montado e conferido na tela. Peça outro acorde.`);
      playNotes(selected);
      setExercise(null);
    } else {
      const parts: string[] = [];
      if (result.missing.length) parts.push(`falta ${result.missing.join(', ')}`);
      if (result.extra.length) parts.push(`sobra ${result.extra.join(', ')}`);
      if (!result.missing.length && !result.extra.length && !result.bassOk) {
        parts.push(`as notas estão certas, mas o baixo precisa ser ${noteName(exercise.targetNotes[0])}`);
      }
      setFeedback(`✗ Quase: ${parts.join('; ')}. Toque nas teclas para ajustar e confira de novo.`);
    }
  };

  return (
    <LabShell title="Acordes: monte, ouça e nomeie"
      subtitle="Toque nas teclas para montar o acorde (toque de novo para tirar). O laboratório identifica a tríade e a inversão na hora.">
      <div className="space-y-3">
        <Keyboard selected={selected} lastPlayed={last} onTap={tap} />
        <div className="flex flex-wrap items-center gap-2" aria-live="polite">
          <span className="text-sm font-bold text-slate-200">
            {selected.length === 0
              ? 'Nenhuma nota escolhida.'
              : <>Notas: <strong className="text-white">{selected.map(noteLabel).join(' · ')}</strong>
                {identified
                  ? <> — <strong className="text-emerald-300">{identified.fullName}</strong> ({identified.shortName})</>
                  : selected.length === 3 ? ' — isso não forma uma tríade conhecida; ajuste uma nota.' : ` — ${selected.length} nota(s); tríade tem 3.`}
              </>}
          </span>
          {score.total > 0 && <span className="text-xs font-black text-emerald-300">{score.right}/{score.total} acertos</span>}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Fundamental:</span>
          {CHORD_ROOTS.map((r) => (
            <button key={r} type="button" onClick={() => setRoot(r)} className={chip(root === r)}>{noteName(r)}</button>
          ))}
          {QUALITIES.map((q) => (
            <button key={q} type="button" onClick={() => setQuality(q)} className={chip(quality === q)}>{q}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={() => showTriad(0)}>▶ Fundamental</button>
          <button type="button" className={btnGhost} onClick={() => showTriad(1)}>▶ 1ª inversão</button>
          <button type="button" className={btnGhost} onClick={() => showTriad(2)}>▶ 2ª inversão</button>
          <button type="button" className={btnGhost} onClick={() => playNotes(selected)} disabled={!selected.length}>▶ Ouvir meu acorde</button>
          <button type="button" className={btnGhost} onClick={() => { setSelected([]); setFeedback(''); }}>Limpar</button>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={btnPrimary}
              onClick={() => { const ex = generateChordExercise(); setExercise(ex); setSelected([]); setFeedback(`${ex.prompt}. Toque nas 3 teclas e confira.`); }}>
              🎯 Exercício de acorde
            </button>
            {exercise && (
              <>
                <button type="button" className={btnGhost} onClick={() => playNotes(exercise.targetNotes, true)}>▶ Ouvir o alvo (arpejo)</button>
                <button type="button" className="min-h-[44px] rounded-xl bg-emerald-400 px-4 text-sm font-black text-emerald-950" onClick={check}>
                  Conferir meu acorde
                </button>
              </>
            )}
          </div>
          {feedback && <p className="mt-2 text-xs font-bold leading-relaxed text-slate-100" aria-live="polite">{feedback}</p>}
        </div>

        <p className="text-[11px] leading-relaxed text-slate-400">
          Acorde cheio se confere aqui, na tela, nota a nota montada com o dedo. O microfone do curso é monofônico — ele escuta uma nota de cada vez, como você verá na seção do ouvido.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- microfone: nota a nota ---------------- */

const MIC_SEQUENCES = [
  { label: 'Dó maior', notes: [60, 64, 67] },
  { label: 'Lá menor', notes: [57, 60, 64] },
  { label: 'Fá maior', notes: [53, 57, 60] },
];
const FALLBACK_NOTES = [53, 55, 57, 59, 60, 62, 64, 65, 67];

function MicLab() {
  const [seqIndex, setSeqIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [done, setDone] = useState(0);
  const mic = usePitchListener();
  const seq = MIC_SEQUENCES[seqIndex];
  const target = seq.notes[Math.min(step, seq.notes.length - 1)];
  const finished = step >= seq.notes.length;

  const deviation = mic.detected ? deviationCents(mic.detected.midi, mic.detected.cents, target) : null;
  const verdict = deviation !== null ? centsVerdict(deviation) : null;

  const advance = useCallback((via: string) => {
    setStep((s) => {
      const next = s + 1;
      if (next >= seq.notes.length) {
        setDone((d) => d + 1);
        setFeedback(`✓ Acorde de ${seq.label} conferido nota a nota${via}: ${seq.notes.map(noteLabel).join(' · ')}. Agora toque as três juntas no seu piano.`);
      } else {
        setFeedback(`✓ ${noteLabel(seq.notes[s])} certa${via}. Próxima: ${noteLabel(seq.notes[next])}.`);
      }
      return next;
    });
  }, [seq]);

  // Nota afinada e estável (3 leituras seguidas) avança a sequência.
  const stableRef = useRef(0);
  useEffect(() => {
    if (!mic.listening || finished) return;
    if (verdict === 'afinado') {
      stableRef.current += 1;
      if (stableRef.current >= 3) { stableRef.current = 0; advance(' pelo microfone'); }
    } else {
      stableRef.current = 0;
    }
  }, [mic.detected, mic.listening, verdict, finished, advance]);

  const answerOnScreen = (midi: number) => {
    playPiano(midi);
    if (finished) return;
    if (pitchClass(midi) === pitchClass(target)) advance(' na tela');
    else setFeedback(`✗ Essa foi ${noteName(midi)}; a nota da vez é ${noteLabel(target)}. Ouça a referência e tente de novo.`);
  };

  const restart = (index: number) => {
    setSeqIndex(index);
    setStep(0);
    setFeedback('');
  };

  const clamped = deviation !== null ? Math.max(-100, Math.min(100, deviation)) : 0;

  return (
    <LabShell title="O curso escuta você: uma nota de cada vez"
      subtitle="Cante ou toque no seu piano a nota-alvo e o AVA mostra o desvio em cents. O áudio é analisado só no seu aparelho — nada é enviado.">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Acorde nota a nota:</span>
          {MIC_SEQUENCES.map((s, i) => (
            <button key={s.label} type="button" onClick={() => restart(i)} className={chip(seqIndex === i)}>{s.label}</button>
          ))}
          {done > 0 && <span className="text-xs font-black text-emerald-300">✓ {done} acorde(s) conferido(s)</span>}
        </div>

        <div className="flex gap-1.5" aria-label="Progresso do acorde">
          {seq.notes.map((n, i) => (
            <span key={n} className={`flex h-10 flex-1 items-center justify-center rounded-lg text-sm font-black ${
              i < step ? 'bg-emerald-400 text-emerald-950' : i === step ? 'border-2 border-cyan-300 text-cyan-200' : 'border border-white/15 text-slate-500'
            }`}>{noteLabel(n)}{i < step ? ' ✓' : ''}</span>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={() => playPiano(target)}>
            ▶ Ouvir a nota-alvo {noteLabel(target)}
          </button>
          <button type="button" onClick={() => (mic.listening ? mic.stop() : void mic.start())}
            className={`min-h-[44px] rounded-xl px-4 text-sm font-black ${mic.listening ? 'bg-red-400 text-red-950' : 'bg-cyan-300 text-cyan-950'}`}>
            {mic.listening ? '■ Parar de escutar' : '🎤 Tocar/cantar: o curso escuta'}
          </button>
          {finished && (
            <button type="button" className={btnGhost} onClick={() => restart(seqIndex)}>↻ Repetir o acorde</button>
          )}
        </div>
        {mic.error && <p className="text-xs font-bold text-amber-200">{mic.error}</p>}

        {mic.listening && (
          <div className="rounded-xl border border-white/10 bg-black/30 p-3" aria-live="polite">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold text-slate-300">
                O curso está ouvindo: <strong className="text-lg text-white">{mic.detected ? `${mic.detected.name}${mic.detected.octave}` : '—'}</strong>
                {deviation !== null && <span className="text-slate-400"> ({deviation > 0 ? '+' : ''}{deviation} cents)</span>}
              </span>
              <span className={`text-xs font-black ${verdict === 'afinado' ? 'text-emerald-300' : verdict ? 'text-amber-300' : 'text-slate-400'}`}>
                {verdict === 'afinado' ? '✓ afinado' : verdict === 'alto' ? '↑ um pouco alto' : verdict === 'baixo' ? '↓ um pouco baixo' : verdict === 'outra-nota' ? 'outra nota' : 'toque ou cante…'}
              </span>
            </div>
            <div className="relative mt-2 h-2.5 rounded-full bg-white/10">
              <div className="absolute left-1/2 top-[-3px] h-4 w-0.5 bg-emerald-300" />
              {mic.detected && (
                <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_12px_#22d3ee] transition-all duration-100"
                  style={{ left: `${50 + clamped / 2}%` }} />
              )}
            </div>
            <p className="mt-1 flex justify-between text-[10px] text-slate-500"><span>baixo</span><span>alvo {noteLabel(target)} (±25 cents = afinado)</span><span>alto</span></p>
          </div>
        )}

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Sem microfone? Confira tocando na tela:</p>
          <div className="mt-1.5 grid grid-cols-9 gap-1.5">
            {FALLBACK_NOTES.map((m) => (
              <button key={m} type="button" onClick={() => answerOnScreen(m)}
                className="min-h-[44px] rounded-lg border border-white/20 bg-white/5 text-[11px] font-black text-slate-100 active:bg-cyan-300/30">
                {noteLabel(m)}
              </button>
            ))}
          </div>
        </div>

        {feedback && <p className="text-xs font-bold leading-relaxed text-slate-100" aria-live="polite">{feedback}</p>}
        <p className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-[11px] leading-relaxed text-amber-100">
          ⚠️ Honestidade do laboratório: o microfone é <strong>monofônico</strong> — ele reconhece uma nota de cada vez.
          Acorde cheio, com as notas juntas, se confere nota a nota aqui ou montando na tela do teclado (seção de acordes). Nenhum laboratório sério finge ouvir o acorde inteiro por este microfone.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- ritmos brasileiros tocáveis ---------------- */

function RhythmLab() {
  const [patternId, setPatternId] = useState<RhythmId>('samba');
  const pattern = RHYTHM_PATTERNS.find((p) => p.id === patternId) ?? RHYTHM_PATTERNS[0];
  const [steps, setSteps] = useState<RhythmStep[]>(() => pattern.steps.map((s) => ({ ...s })));
  const [bpm, setBpm] = useState(pattern.defaultBpm);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(-1);
  const [clickOn, setClickOn] = useState(true);

  const timerRef = useRef<number | null>(null);
  const nextTimeRef = useRef(0);
  const stepRef = useRef(0);
  const queueRef = useRef<Array<{ step: number; time: number }>>([]);
  const stateRef = useRef({ steps, bpm, clickOn });
  stateRef.current = { steps, bpm, clickOn };

  const stop = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    queueRef.current = [];
    setPlaying(false);
    setCurrent(-1);
  }, []);

  useEffect(() => stop, [stop]);

  const play = () => {
    const ctx = audioCtx();
    stop();
    stepRef.current = 0;
    nextTimeRef.current = ctx.currentTime + 0.08;
    queueRef.current = [];
    setPlaying(true);
    timerRef.current = window.setInterval(() => {
      const { steps: curSteps, bpm: curBpm } = stateRef.current;
      const ahead = ctx.currentTime + 0.14;
      while (nextTimeRef.current < ahead) {
        const index = stepRef.current % curSteps.length;
        const at = nextTimeRef.current;
        const when = Math.max(0, at - ctx.currentTime);
        const step = curSteps[index];
        if (step.bass) playPiano(step.bass === 'root' ? 48 : 55, when, 0.55, step.accent ? 0.65 : 0.5);
        if (step.chord) [60, 64, 67].forEach((n) => playPiano(n, when, 0.4, step.accent ? 0.42 : 0.34));
        if (stateRef.current.clickOn && index % 4 === 0) playClick(when, index === 0);
        queueRef.current.push({ step: index, time: at });
        nextTimeRef.current += stepDurationSeconds(curBpm);
        stepRef.current += 1;
      }
      const now = ctx.currentTime;
      let shown = -1;
      queueRef.current = queueRef.current.filter((q) => {
        if (q.time <= now) { shown = q.step; return false; }
        return true;
      });
      if (shown >= 0) setCurrent(shown);
    }, 30);
  };

  const choosePattern = (id: RhythmId) => {
    stop();
    const next = RHYTHM_PATTERNS.find((p) => p.id === id) ?? RHYTHM_PATTERNS[0];
    setPatternId(id);
    setSteps(next.steps.map((s) => ({ ...s })));
    setBpm(next.defaultBpm);
  };

  const toggleBass = (i: number) => {
    setSteps((prev) => prev.map((s, k) => {
      if (k !== i) return s;
      const bass = s.bass === null ? 'root' : s.bass === 'root' ? 'fifth' : null;
      return { ...s, bass };
    }));
  };
  const toggleChord = (i: number) => {
    setSteps((prev) => prev.map((s, k) => (k === i ? { ...s, chord: !s.chord } : s)));
  };

  const cols = steps.length;
  const gridStyle = { gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` };

  return (
    <LabShell title="Levadas brasileiras tocáveis"
      subtitle="Grade de semicolcheias com baixo (mão esquerda) e acorde (mão direita). Toque nas células para mudar a levada enquanto ela toca.">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {RHYTHM_PATTERNS.map((p) => (
            <button key={p.id} type="button" onClick={() => choosePattern(p.id)} className={chip(patternId === p.id)}>
              {p.label}
            </button>
          ))}
          <span className="self-center text-[11px] font-bold text-slate-400">{pattern.meter}</span>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="grid gap-1" style={gridStyle} aria-hidden="true">
            {steps.map((_, i) => (
              <span key={i} className={`text-center text-[10px] font-black ${i % 4 === 0 ? 'text-amber-300' : 'text-slate-500'}`}>
                {i % 4 === 0 ? i / 4 + 1 : '·'}
              </span>
            ))}
          </div>
          <p className="mt-2 text-[10px] font-black uppercase tracking-wide text-slate-400">Baixo — toque alterna fundamental (1) → quinta (5) → silêncio</p>
          <div className="mt-1 grid gap-1" style={gridStyle}>
            {steps.map((s, i) => (
              <button key={i} type="button" onClick={() => toggleBass(i)} aria-label={`Baixo, semicolcheia ${i + 1}`}
                className={`min-h-[40px] rounded-lg text-xs font-black transition-colors ${
                  current === i ? 'ring-2 ring-cyan-300 ' : ''
                }${s.bass ? 'bg-amber-400 text-amber-950' : 'border border-white/15 text-slate-500'}`}>
                {s.bass === 'root' ? '1' : s.bass === 'fifth' ? '5' : '·'}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] font-black uppercase tracking-wide text-slate-400">Acorde — toque liga/desliga</p>
          <div className="mt-1 grid gap-1" style={gridStyle}>
            {steps.map((s, i) => (
              <button key={i} type="button" onClick={() => toggleChord(i)} aria-label={`Acorde, semicolcheia ${i + 1}`}
                className={`min-h-[40px] rounded-lg text-xs font-black transition-colors ${
                  current === i ? 'ring-2 ring-cyan-300 ' : ''
                }${s.chord ? 'bg-emerald-400 text-emerald-950' : 'border border-white/15 text-slate-500'}`}>
                {s.chord ? '●' : '·'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => (playing ? stop() : play())}
            className={`min-h-[44px] rounded-xl px-5 text-sm font-black ${playing ? 'bg-red-400 text-red-950' : 'bg-amber-400 text-amber-950'}`}>
            {playing ? '■ Parar' : `▶ Tocar ${pattern.label.toLowerCase()}`}
          </button>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-200">
            Metrônomo
            <input type="range" min={50} max={140} value={bpm} onChange={(e) => setBpm(Number(e.target.value))}
              className="w-28 accent-amber-400" aria-label="Batidas por minuto" />
            <strong className="text-white">{bpm} BPM</strong>
          </label>
          <button type="button" onClick={() => setClickOn((c) => !c)} className={chip(clickOn)}>
            Clique {clickOn ? 'ligado' : 'desligado'}
          </button>
          <button type="button" className={chip(false)}
            onClick={() => setSteps(pattern.steps.map((s) => ({ ...s })))}>
            ↻ Levada original
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-300">{pattern.hint}</p>
        <p className="text-[11px] leading-relaxed text-slate-400">
          Som de <strong className="text-slate-200">demonstração sintetizada</strong> no aparelho (baixo Dó e acorde de Dó maior) — não é gravação nem piano real.
          A valsa usa 12 semicolcheias porque o compasso dela tem três tempos; forçar em 8 mentiria o ritmo.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- harmonia no teclado ---------------- */

const TONICS = [
  { label: 'Dó', midi: 48 },
  { label: 'Sol', midi: 55 },
  { label: 'Ré', midi: 50 },
  { label: 'Fá', midi: 53 },
];

function HarmonyLab() {
  const [tonic, setTonic] = useState(48);
  const [progId, setProgId] = useState('pop');
  const [highlight, setHighlight] = useState<number[]>([]);
  const [activeChord, setActiveChord] = useState(-1);
  const [selected, setSelected] = useState<number[]>([]);
  const [last, setLast] = useState<number | null>(null);
  const [exercise, setExercise] = useState<{ degree: string; name: string; target: number[] } | null>(null);
  const [feedback, setFeedback] = useState('');
  const timersRef = useRef<number[]>([]);

  const chords = useMemo(() => progressionChords(tonic, progId), [tonic, progId]);
  const prog = PROGRESSIONS.find((p) => p.id === progId) ?? PROGRESSIONS[0];
  const tonicLabel = TONICS.find((t) => t.midi === tonic)?.label ?? 'Dó';

  const clearTimers = () => { timersRef.current.forEach((t) => window.clearTimeout(t)); timersRef.current = []; };
  useEffect(() => clearTimers, []);

  const playProgression = () => {
    clearTimers();
    setExercise(null);
    chords.forEach((chord, i) => {
      timersRef.current.push(window.setTimeout(() => {
        setActiveChord(i);
        setHighlight(chord.notes);
        playNotes(chord.notes, false, 2.2, 0.5);
      }, i * 1100));
    });
    timersRef.current.push(window.setTimeout(() => { setActiveChord(-1); setHighlight([]); }, chords.length * 1100 + 400));
  };

  const tap = (midi: number) => {
    playPiano(midi);
    setLast(midi);
    if (exercise) {
      setSelected((s) => (s.includes(midi) ? s.filter((n) => n !== midi) : [...s.slice(-5), midi].sort((a, b) => a - b)));
    }
  };

  const newExercise = () => {
    clearTimers();
    setHighlight([]);
    setActiveChord(-1);
    const chord = chords[Math.floor(Math.random() * chords.length)];
    // Alvo em posição fundamental, uma oitava acima da tônica grave.
    const identified = identifyChord(chord.notes);
    const rootPc = identified?.rootPc ?? pitchClass(chord.notes[0]);
    const quality = identified?.quality ?? 'maior';
    const rootMidi = 60 + ((rootPc - 0 + 12) % 12);
    const target = buildTriad(rootMidi > 65 ? rootMidi - 12 : rootMidi, quality, 0);
    setExercise({ degree: chord.degree, name: chord.name, target });
    setSelected([]);
    setFeedback(`Monte o grau ${chord.degree} em ${tonicLabel} (${chord.name}, fundamental no baixo) e confira.`);
  };

  const check = () => {
    if (!exercise) return;
    const result = checkChordAnswer(selected, exercise.target);
    if (result.correct) {
      setFeedback(`✓ Grau ${exercise.degree} (${exercise.name}) certo em ${tonicLabel}. Você ouviu a função e montou o acorde.`);
      playNotes(selected);
      setExercise(null);
    } else {
      const parts: string[] = [];
      if (result.missing.length) parts.push(`falta ${result.missing.join(', ')}`);
      if (result.extra.length) parts.push(`sobra ${result.extra.join(', ')}`);
      if (!result.missing.length && !result.extra.length && !result.bassOk) parts.push(`o baixo precisa ser ${noteName(exercise.target[0])}`);
      setFeedback(`✗ Quase: ${parts.join('; ')}. Ajuste nas teclas e confira de novo.`);
    }
  };

  return (
    <LabShell title="Harmonia: a conversa entre acordes"
      subtitle="Escolha o tom e a progressão, ouça os acordes acendendo no teclado — as inversões são escolhidas para a mão andar pouco.">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Tom:</span>
          {TONICS.map((t) => (
            <button key={t.midi} type="button" className={chip(tonic === t.midi)}
              onClick={() => { setTonic(t.midi); setExercise(null); setFeedback(''); }}>{t.label}</button>
          ))}
          {PROGRESSIONS.map((p) => (
            <button key={p.id} type="button" className={chip(progId === p.id)}
              onClick={() => { setProgId(p.id); setExercise(null); setFeedback(''); }}>{p.label}</button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {chords.map((chord, i) => (
            <button key={`${chord.degree}-${i}`} type="button"
              onClick={() => { clearTimers(); setActiveChord(i); setHighlight(chord.notes); playNotes(chord.notes, false, 2.2, 0.5); }}
              className={`flex min-h-[64px] flex-col items-center justify-center rounded-xl border-2 px-1 transition-all ${
                activeChord === i
                  ? 'border-cyan-300 bg-cyan-300/20 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
                  : chord.func === 'tensão' ? 'border-fuchsia-300/60 text-fuchsia-200'
                    : chord.func === 'caminho' ? 'border-amber-300/60 text-amber-200'
                      : 'border-emerald-300/60 text-emerald-200'
              }`}>
              <span className="text-sm font-black text-white">{chord.degree}</span>
              <span className="text-[11px] font-bold">{chord.name}</span>
              <span className="text-[9px] uppercase tracking-wide opacity-80">{chord.func}</span>
            </button>
          ))}
        </div>

        <Keyboard highlight={highlight} selected={exercise ? selected : []} lastPlayed={last} onTap={tap} />

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={btnPrimary} onClick={playProgression}>▶ Ouvir {prog.label} em {tonicLabel}</button>
          <button type="button" className={btnGhost} onClick={newExercise}>🎯 Exercício: monte o grau</button>
          {exercise && (
            <button type="button" className="min-h-[44px] rounded-xl bg-emerald-400 px-4 text-sm font-black text-emerald-950" onClick={check}>
              Conferir
            </button>
          )}
        </div>
        {feedback && <p className="text-xs font-bold leading-relaxed text-slate-100" aria-live="polite">{feedback}</p>}
        <p className="text-[11px] leading-relaxed text-slate-400">{prog.hint} Nomear por último: repouso, caminho e tensão são o que você acabou de ouvir.</p>
      </div>
    </LabShell>
  );
}

/* ---------------- entrada com montagem preguiçosa ---------------- */

export function PianoSectionLab({ courseId, sectionIndex }: { courseId: string; sectionIndex: number }) {
  const mode = pianoLabMode(courseId, sectionIndex);
  const opening = pianoSectionOpening(courseId, sectionIndex);
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const obs = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) setNear(true); },
      { rootMargin: '240px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [near]);

  if (!mode && !opening) return null;
  return (
    <div ref={ref}>
      {opening && (
        <div className="mt-2 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-sm leading-relaxed text-slate-200">
          <strong className="text-amber-300">🎧 Comece ouvindo — </strong>{opening}
          <button type="button" onClick={() => { playNotes([48, 52, 55, 60, 64, 67, 72], true, 2.8); }}
            className="mt-3 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-emerald-400 px-4 text-base font-black text-emerald-950 active:bg-emerald-300">
            ▶ Ouvir agora
          </button>
        </div>
      )}
      {mode && (near
        ? mode === 'anatomia' ? <AnatomyLab />
          : mode === 'teclado' ? <KeyboardMapLab />
            : mode === 'acordes' ? <ChordsLab />
              : mode === 'microfone' ? <MicLab />
                : mode === 'ritmos' ? <RhythmLab />
                  : <HarmonyLab />
        : <div className="mt-2 rounded-2xl border border-amber-400/20 bg-black/20 p-4 text-xs font-bold text-slate-400">🎹 Laboratório de piano HENIZA Cult carregando…</div>)}
    </div>
  );
}

// Referências para o teclado do laboratório (2 oitavas) em testes de integração.
export const PIANO_LAB_RANGE = { start: KEYBOARD_START, end: KEYBOARD_END } as const;
