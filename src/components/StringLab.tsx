import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  autoCorrelate,
  frequencyToNote,
  median,
  midiToFrequency,
  noteLabel,
  type DetectedNote,
} from '../services/musicEar';
import {
  INSTRUMENT_LABEL,
  INSTRUMENT_PARTS,
  RHYTHM_COUNT,
  RHYTHM_HIT_LABEL,
  RHYTHM_HIT_SYMBOL,
  STRINGS,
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
  stringLabMode,
  stringSectionOpening,
  tuningAssessment,
  type ChordDef,
  type RhythmHit,
  type RhythmPattern,
  type StringInstrument,
  type StringLabMode,
} from '../services/stringLab';

export { stringLabMode, stringSectionOpening };
export type { StringLabMode };

/**
 * Laboratório vivo de cordas HENIZA EDUCA — violão e cavaquinho.
 * Ouvir → Ver → Tocar → Nomear, 100% no aparelho e custo zero:
 * corda dedilhada sintetizada por Karplus-Strong (sem arquivo de
 * áudio), microfone só com toque do aluno, detecção de altura por
 * autocorrelação no navegador. Nenhum áudio sai do aparelho.
 * Monta só perto da tela (performance no celular).
 */

/* ---------------- áudio: corda dedilhada sintetizada ---------------- */

let sharedCtx: AudioContext | null = null;
function audioCtx(): AudioContext {
  if (!sharedCtx) sharedCtx = new AudioContext();
  if (sharedCtx.state === 'suspended') void sharedCtx.resume();
  return sharedCtx;
}

const pluckCache = new Map<string, AudioBuffer>();

/**
 * Karplus-Strong: ruído curto circulando numa linha de atraso do
 * tamanho do período da nota — é a física da corda dedilhada,
 * sintetizada na hora, sem sample e sem custo.
 */
function pluckBuffer(ctx: AudioContext, midi: number, steel: boolean): AudioBuffer {
  const key = `${midi}:${steel ? 'aco' : 'nylon'}`;
  const cached = pluckCache.get(key);
  if (cached) return cached;
  const freq = midiToFrequency(midi);
  const duration = steel ? 1.7 : 2.4;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(ctx.sampleRate / freq));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  // Aço sustenta mais brilho; nylon apaga mais rápido e macio.
  const damping = steel ? 0.996 : 0.994;
  const blend = steel ? 0.42 : 0.5;
  let idx = 0;
  for (let i = 0; i < length; i++) {
    const current = ring[idx];
    const next = ring[(idx + 1) % period];
    out[i] = current;
    ring[idx] = damping * ((1 - blend) * current + blend * next);
    idx = (idx + 1) % period;
  }
  // Ataque sem clique e cauda limpa.
  const fadeIn = Math.min(64, length);
  for (let i = 0; i < fadeIn; i++) out[i] *= i / fadeIn;
  const fadeOut = Math.floor(ctx.sampleRate * 0.08);
  for (let i = 0; i < fadeOut; i++) out[length - 1 - i] *= i / fadeOut;
  pluckCache.set(key, buffer);
  return buffer;
}

function playPluck(
  midi: number,
  instrument: StringInstrument,
  when = 0,
  gainPeak = 0.5,
  destination?: AudioNode,
) {
  const ctx = audioCtx();
  const source = ctx.createBufferSource();
  source.buffer = pluckBuffer(ctx, midi, instrument === 'cavaco');
  const gain = ctx.createGain();
  gain.gain.value = gainPeak;
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = instrument === 'cavaco' ? 6500 : 4200;
  source.connect(tone).connect(gain).connect(destination ?? ctx.destination);
  source.start(ctx.currentTime + when);
}

/** Batida de mão direita: cordas em sequência rápida, grave → aguda. */
function playStrum(
  notes: number[],
  instrument: StringInstrument,
  when = 0,
  gainPeak = 0.42,
  destination?: AudioNode,
  up = false,
) {
  const ordered = up ? [...notes].reverse() : notes;
  ordered.forEach((midi, i) => playPluck(midi, instrument, when + i * 0.016, gainPeak, destination));
}

let noiseBuffer: AudioBuffer | null = null;
function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const length = Math.floor(ctx.sampleRate * 0.3);
  noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

/** Abafado: ruído curto filtrado — a percussão da mão direita. */
function playMuted(when = 0, gainPeak = 0.3, destination?: AudioNode) {
  const ctx = audioCtx();
  const start = ctx.currentTime + when;
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1100;
  band.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
  source.connect(band).connect(gain).connect(destination ?? ctx.destination);
  source.start(start);
  source.stop(start + 0.12);
}

/** Batida surda no tampo/caixa. */
function playKnock(when = 0) {
  const ctx = audioCtx();
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(180, start);
  osc.frequency.exponentialRampToValueAtTime(85, start + 0.12);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.5, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + 0.25);
  playMuted(when, 0.12);
}

function playClick(when: number, accent: boolean, destination: AudioNode) {
  const ctx = audioCtx();
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.value = accent ? 1568 : 1046;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(accent ? 0.1 : 0.07, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.04);
  osc.connect(gain).connect(destination);
  osc.start(start);
  osc.stop(start + 0.05);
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
      analyser.fftSize = 4096; // alcança o Mi grave (82 Hz) sem pesar no celular
      source.connect(analyser);
      const buffer = new Float32Array(analyser.fftSize);
      setListening(true);
      let last = 0;
      const tick = (now: number) => {
        rafRef.current = requestAnimationFrame(tick);
        if (now - last < 110) return; // ~9 leituras/s: leve no celular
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
      setError('Microfone não liberado. Permita o acesso no navegador para o curso escutar você — ou use a referência sonora e confira pelo ouvido.');
      setListening(false);
    }
  }, []);

  useEffect(() => stop, [stop]);
  return { listening, detected, error, start, stop };
}

/* ---------------- peças visuais compartilhadas ---------------- */

function LabShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mt-2 overflow-hidden rounded-2xl border border-amber-400/30 bg-gradient-to-br from-[#241203] via-[#140b04] to-[#06231d] p-3.5 sm:p-4">
      <p className="text-[11px] font-black uppercase tracking-widest text-amber-300">
        🎸 Laboratório vivo de cordas HENIZA EDUCA · o curso escuta você
      </p>
      <p className="mt-1 text-base font-black text-white">{title}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{subtitle}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function MicButton({ listening, onToggle, label }: { listening: boolean; onToggle: () => void; label: string }) {
  return (
    <button type="button" onClick={onToggle}
      className={`min-h-[48px] rounded-xl px-4 text-sm font-black ${listening ? 'bg-red-400 text-red-950' : 'bg-cyan-300 text-cyan-950'}`}>
      {listening ? '■ Parar de escutar' : `🎤 ${label}`}
    </button>
  );
}

/** Medidor de cents em relação à corda-alvo (dobra oitava do harmônico). */
function CentsMeter({ detected, targetMidi }: { detected: DetectedNote | null; targetMidi: number }) {
  const cents = detected
    ? centsFromTarget(foldToTarget(detected.frequency, targetMidi), targetMidi)
    : null;
  const assessment = cents !== null && Number.isFinite(cents) ? tuningAssessment(cents) : null;
  const clamped = cents !== null && Number.isFinite(cents)
    ? Math.max(-100, Math.min(100, cents))
    : 0;
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-xs font-bold text-slate-300">
          Ouvindo: <strong className="text-lg text-white">{detected ? `${detected.name}${detected.octave}` : '—'}</strong>
          {cents !== null && Number.isFinite(cents) && (
            <span className="ml-1 text-slate-400">({cents > 0 ? '+' : ''}{cents} cents do alvo)</span>
          )}
        </span>
        <span className={`text-xs font-black ${assessment?.state === 'afinado' ? 'text-emerald-300' : assessment ? 'text-amber-300' : 'text-slate-400'}`}>
          {assessment?.state === 'afinado' ? '✓ afinado'
            : assessment?.state === 'quase' ? '◐ quase lá'
              : assessment?.state === 'alto' ? '↑ alto'
                : assessment?.state === 'baixo' ? '↓ baixo'
                  : 'toque a corda…'}
        </span>
      </div>
      <div className="relative mt-2 h-2.5 rounded-full bg-white/10">
        <div className="absolute left-1/2 top-[-3px] h-4 w-0.5 bg-emerald-300" />
        {detected && (
          <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_12px_#22d3ee] transition-all duration-100"
            style={{ left: `${50 + clamped / 2}%` }} />
        )}
      </div>
      <p className="mt-1 flex justify-between text-[10px] text-slate-500">
        <span>baixo · aperte</span><span>alvo {noteLabel(targetMidi)}</span><span>alto · solte</span>
      </p>
      {assessment && <p className="mt-1.5 text-xs font-bold text-slate-200">{assessment.hint}</p>}
    </div>
  );
}

/* ---------------- modo mapa: instrumento clicável ---------------- */

function InstrumentDrawing({ instrument }: { instrument: StringInstrument }) {
  const strings = STRINGS[instrument];
  const isViolao = instrument === 'violao';
  // Caixa: violão maior e com cintura; cavaco pequeno e redondo.
  const body = isViolao
    ? 'M150 268 C104 268 84 300 92 332 C97 352 82 366 76 396 C66 448 102 492 150 492 C198 492 234 448 224 396 C218 366 203 352 208 332 C216 300 196 268 150 268 Z'
    : 'M150 292 C112 292 92 322 96 356 C99 382 88 398 88 424 C88 464 116 492 150 492 C184 492 212 464 212 424 C212 398 201 382 204 356 C208 322 188 292 150 292 Z';
  const neckTop = 86;
  const neckBottom = isViolao ? 300 : 322;
  const stringXs = strings.map((_, i) => 150 + (i - (strings.length - 1) / 2) * (isViolao ? 9 : 11));
  const frets = Array.from({ length: 12 }, (_, i) => neckTop + 14 + i * ((neckBottom - neckTop - 20) / 12));
  return (
    <svg viewBox="0 0 300 520" className="h-full w-full" role="img"
      aria-label={`Desenho do ${INSTRUMENT_LABEL[instrument]} com peças tocáveis`}>
      <defs>
        <linearGradient id={`wood-${instrument}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="55%" stopColor="#92400e" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id={`neck-${instrument}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#451a03" />
          <stop offset="50%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
      </defs>
      {/* caixa */}
      <path d={body} fill={`url(#wood-${instrument})`} stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="2" />
      {/* braço + escala */}
      <rect x="128" y={neckTop} width="44" height={neckBottom - neckTop} rx="4" fill={`url(#neck-${instrument})`} stroke="#f59e0b" strokeOpacity="0.35" />
      {frets.map((y, i) => (
        <line key={i} x1="129" y1={y} x2="171" y2={y} stroke="#d6d3d1" strokeOpacity="0.55" strokeWidth="1.4" />
      ))}
      {[2, 4, 6, 8].map((i) => (
        <circle key={i} cx="150" cy={(frets[i] + frets[i + 1]) / 2} r="3" fill="#fde68a" fillOpacity="0.8" />
      ))}
      {/* cabeça */}
      <path d="M132 88 L136 22 Q150 10 164 22 L168 88 Z" fill="#451a03" stroke="#f59e0b" strokeOpacity="0.4" strokeWidth="1.6" />
      {strings.map((s, i) => {
        const side = i < strings.length / 2 ? -1 : 1;
        const row = i % Math.ceil(strings.length / 2);
        return (
          <g key={s.number}>
            <circle cx={150 + side * 26} cy={34 + row * 20} r="6" fill="#e7e5e4" stroke="#78716c" />
            <line x1={150 + side * 20} y1={34 + row * 20} x2={stringXs[i]} y2={neckTop + 4} stroke="#e7e5e4" strokeOpacity="0.7" />
          </g>
        );
      })}
      {/* pestana */}
      <rect x="127" y={neckTop} width="46" height="5" rx="2" fill="#fef3c7" />
      {/* boca + roseta */}
      <circle cx="150" cy={isViolao ? 356 : 372} r={isViolao ? 34 : 27} fill="none" stroke="#fbbf24" strokeOpacity="0.65" strokeWidth="5" strokeDasharray="4 3" />
      <circle cx="150" cy={isViolao ? 356 : 372} r={isViolao ? 27 : 21} fill="#120601" stroke="#78350f" strokeWidth="2" />
      {/* cavalete */}
      <rect x={isViolao ? 108 : 116} y={isViolao ? 446 : 452} width={isViolao ? 84 : 68} height="14" rx="4" fill="#451a03" stroke="#f59e0b" strokeOpacity="0.4" />
      <rect x={isViolao ? 116 : 122} y={isViolao ? 443 : 449} width={isViolao ? 68 : 56} height="4" rx="2" fill="#fef3c7" />
      {/* cordas */}
      {stringXs.map((x, i) => (
        <line key={i} x1={x} y1={neckTop + 4} x2={150 + (x - 150) * 1.7} y2={isViolao ? 452 : 458}
          stroke="#fde68a" strokeOpacity={0.55 + i * 0.07} strokeWidth={isViolao ? 2.2 - i * 0.24 : 1.7 - i * 0.2} />
      ))}
    </svg>
  );
}

function MapLab({ instrument }: { instrument: StringInstrument }) {
  const parts = INSTRUMENT_PARTS[instrument];
  const [selectedId, setSelectedId] = useState('cordas');
  const selected = parts.find((p) => p.id === selectedId) ?? parts[0];

  const tap = (id: string) => {
    setSelectedId(id);
    if (id === 'cordas') {
      STRINGS[instrument].forEach((s, i) => playPluck(s.midi, instrument, i * 0.28, 0.5));
    } else if (id === 'tampo' || id === 'caixa' || id === 'boca') {
      playKnock(0);
      playKnock(0.32);
    } else if (id === 'cavalete') {
      playPluck(STRINGS[instrument][0].midi, instrument, 0, 0.55);
    } else if (id === 'tarraxas' || id === 'pestana') {
      playPluck(STRINGS[instrument][STRINGS[instrument].length - 1].midi, instrument, 0, 0.45);
    }
  };

  return (
    <LabShell
      title={`Mapa vivo do ${INSTRUMENT_LABEL[instrument]}: toque nas peças`}
      subtitle="Cada peça entra pelo papel dela no som. Toque nos pontos do desenho (ou nos botões) e ouça onde dá: cordas soltas, batida no tampo, a corda mais grave no cavalete.">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative mx-auto aspect-[300/520] w-full max-w-[240px] shrink-0">
          <InstrumentDrawing instrument={instrument} />
          {parts.map((part) => (
            <button key={part.id} type="button" onClick={() => tap(part.id)}
              aria-label={part.name} aria-pressed={selectedId === part.id}
              className={`absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-sm font-black transition-all ${selectedId === part.id
                ? 'border-cyan-200 bg-cyan-300 text-cyan-950 shadow-[0_0_16px_rgba(34,211,238,0.7)]'
                : 'border-amber-200/70 bg-black/45 text-amber-100'}`}
              style={{ left: `${part.x}%`, top: `${part.y}%` }}>
              {part.name.charAt(0)}
            </button>
          ))}
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <div className="rounded-xl border border-cyan-300/30 bg-black/30 p-3">
            <p className="text-sm font-black text-white">{selected.name}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">{selected.role}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {parts.map((part) => (
              <button key={part.id} type="button" onClick={() => tap(part.id)}
                className={`min-h-[40px] rounded-lg px-3 text-xs font-black ${selectedId === part.id
                  ? 'bg-amber-400 text-amber-950'
                  : 'border border-white/20 text-slate-200'}`}>
                {part.name}
              </button>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Nomear por último: você ouviu a corda vibrar, o tampo responder e a caixa amplificar —
            agora os nomes das peças têm som para morar.
          </p>
        </div>
      </div>
    </LabShell>
  );
}

/* ---------------- modo afinar / referência corda a corda ---------------- */

function TuningLab({ instrument, referenceOnly }: { instrument: StringInstrument; referenceOnly: boolean }) {
  const strings = STRINGS[instrument];
  const [active, setActive] = useState(0);
  const [done, setDone] = useState<Set<number>>(new Set());
  const mic = usePitchListener();
  const target = strings[active];
  const hitCountRef = useRef(0);

  // Afinado em 2 leituras seguidas marca a corda (evita acerto por acaso).
  useEffect(() => {
    if (!mic.listening || !mic.detected) { hitCountRef.current = 0; return; }
    const cents = centsFromTarget(foldToTarget(mic.detected.frequency, target.midi), target.midi);
    if (Number.isFinite(cents) && tuningAssessment(cents).state === 'afinado') {
      hitCountRef.current += 1;
      if (hitCountRef.current >= 2 && !done.has(active)) {
        setDone((prev) => new Set(prev).add(active));
      }
    } else {
      hitCountRef.current = 0;
    }
  }, [mic.detected, mic.listening, target.midi, active, done]);

  const playAll = () => strings.forEach((s, i) => playPluck(s.midi, instrument, i * 0.55, 0.52));

  return (
    <LabShell
      title={referenceOnly
        ? `Cordas soltas do ${INSTRUMENT_LABEL[instrument]}: ouça a referência`
        : `Afinação que escuta: ${INSTRUMENT_LABEL[instrument]} corda a corda`}
      subtitle={referenceOnly
        ? 'Ouça cada corda solta sintetizada no aparelho e cante a nota de volta. Quando quiser, ligue o microfone e confira sua corda nos cents — nada sai do navegador.'
        : 'Ouça a referência sintetizada, toque sua corda e o curso escuta os cents e diz se aperta ou solta a tarraxa. O áudio é analisado só no seu aparelho.'}>
      <div className="space-y-3">
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${strings.length}, minmax(0,1fr))` }}>
          {strings.map((s, i) => (
            <button key={s.number} type="button"
              onClick={() => { setActive(i); playPluck(s.midi, instrument, 0, 0.52); }}
              className={`flex min-h-[64px] flex-col items-center justify-center rounded-xl border-2 px-1 transition-all ${i === active
                ? 'border-cyan-300 bg-cyan-300/20 shadow-[0_0_14px_rgba(34,211,238,0.45)]'
                : 'border-white/15 text-slate-300'}`}>
              <span className="text-[11px] font-black text-white">{s.number}ª corda</span>
              <span className="text-sm font-black">{noteLabel(s.midi)}</span>
              <span className="text-[10px] font-bold">{done.has(i) ? '✓ afinada' : `${midiToFrequency(s.midi).toFixed(1).replace('.', ',')} Hz`}</span>
            </button>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          <strong className="text-white">{target.label}</strong> — {target.role}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => playPluck(target.midi, instrument, 0, 0.55)}
            className="min-h-[48px] rounded-xl bg-emerald-400 px-4 text-sm font-black text-emerald-950">
            ▶ Ouvir referência {noteLabel(target.midi)}
          </button>
          <button type="button" onClick={playAll}
            className="min-h-[48px] rounded-xl border border-white/25 px-4 text-sm font-black text-slate-100">
            ▶ Todas as cordas
          </button>
          <MicButton listening={mic.listening} label="Escutar minha corda"
            onToggle={() => (mic.listening ? mic.stop() : void mic.start())} />
          {done.size === strings.length && (
            <span className="self-center text-xs font-black text-emerald-300">✓ Instrumento afinado inteiro!</span>
          )}
        </div>
        {mic.error && <p className="text-xs font-bold text-amber-200">{mic.error}</p>}
        {mic.listening && <CentsMeter detected={mic.detected} targetMidi={target.midi} />}
        <p className="text-[11px] leading-relaxed text-slate-400">
          Sem microfone? Toque a referência e sua corda alternando: quando os dois sons “colam” e param de
          ondular um contra o outro, você chegou. Com microfone, o medidor mostra os cents na hora.
          Toque só a corda escolhida, perto do celular e longe de outros sons.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- modo acordes sonoros conferidos ---------------- */

function ChordDiagram({ chord, highlightString, doneStrings }: {
  chord: ChordDef;
  highlightString: number | null;
  doneStrings: Set<number>;
}) {
  const strings = STRINGS[chord.instrument];
  const fretted = chord.frets.filter((f) => f > 0);
  const minFret = fretted.length ? Math.min(...fretted) : 1;
  const startFret = minFret <= 1 ? 1 : minFret;
  const rows = Math.max(4, (fretted.length ? Math.max(...fretted) : 1) - startFret + 1);
  const W = 220;
  const H = 240;
  const left = 34;
  const right = W - 18;
  const top = 44;
  const bottom = H - 26;
  const xFor = (i: number) => left + (i * (right - left)) / (strings.length - 1);
  const yFor = (row: number) => top + (row * (bottom - top)) / rows;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-[230px]" role="img"
      aria-label={`Diagrama do acorde ${chord.symbol}: casas ${chord.frets.map((f) => (f < 0 ? 'não tocar' : f === 0 ? 'solta' : f)).join(', ')}`}>
      {/* cordas */}
      {strings.map((s, i) => (
        <line key={s.number} x1={xFor(i)} y1={top} x2={xFor(i)} y2={bottom}
          stroke={highlightString === i ? '#22d3ee' : '#e7e5e4'}
          strokeOpacity={highlightString === i ? 1 : 0.75}
          strokeWidth={highlightString === i ? 3.4 : 2.4 - i * 0.2} />
      ))}
      {/* trastes */}
      {Array.from({ length: rows + 1 }, (_, r) => (
        <line key={r} x1={left} y1={yFor(r)} x2={right} y2={yFor(r)}
          stroke="#d6d3d1" strokeOpacity="0.6" strokeWidth={r === 0 && startFret === 1 ? 6 : 1.6} />
      ))}
      {startFret > 1 && (
        <text x={left - 8} y={yFor(0) + 16} textAnchor="end" fontSize="13" fontWeight="800" fill="#fbbf24">
          {startFret}ª
        </text>
      )}
      {/* × / ○ no topo e número da corda embaixo */}
      {chord.frets.map((fret, i) => (
        <g key={i}>
          <text x={xFor(i)} y={top - 14} textAnchor="middle" fontSize="16" fontWeight="900"
            fill={fret < 0 ? '#f87171' : doneStrings.has(i) ? '#34d399' : '#a7f3d0'}>
            {fret < 0 ? '×' : fret === 0 ? '○' : ''}
          </text>
          <text x={xFor(i)} y={bottom + 18} textAnchor="middle" fontSize="11" fontWeight="800" fill="#94a3b8">
            {strings[i].number}ª
          </text>
        </g>
      ))}
      {/* dedos nas casas */}
      {chord.frets.map((fret, i) => {
        if (fret <= 0) return null;
        const row = fret - startFret;
        const cy = (yFor(row) + yFor(row + 1)) / 2;
        return (
          <g key={i}>
            <circle cx={xFor(i)} cy={cy} r="13"
              fill={doneStrings.has(i) ? '#34d399' : highlightString === i ? '#22d3ee' : '#f59e0b'}
              stroke="#451a03" strokeWidth="1.6" />
            <text x={xFor(i)} y={cy + 5} textAnchor="middle" fontSize="13" fontWeight="900" fill="#451a03">
              {chord.fingers[i] || ''}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ChordLab({ instrument }: { instrument: StringInstrument }) {
  const chords = chordsFor(instrument);
  const [chordId, setChordId] = useState(chords[0].id);
  const chord = chords.find((c) => c.id === chordId) ?? chords[0];
  const steps = chordStringSteps(chord);
  const [checking, setChecking] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [doneStrings, setDoneStrings] = useState<Set<number>>(new Set());
  const [feedback, setFeedback] = useState('');
  const mic = usePitchListener();
  const matchCountRef = useRef(0);
  const finished = checking && stepIndex >= steps.length;
  const currentStep = checking && !finished ? steps[stepIndex] : null;

  const selectChord = (next: ChordDef) => {
    setChordId(next.id);
    setChecking(false);
    setStepIndex(0);
    setDoneStrings(new Set());
    setFeedback('');
    matchCountRef.current = 0;
  };

  const playArpeggio = () => {
    steps.forEach((step, i) => playPluck(step.midi, instrument, i * 0.42, 0.52));
  };
  const playWhole = () => {
    const notes = chordNotes(chord).filter((n): n is number => n !== null);
    playStrum(notes, instrument, 0, 0.44);
    playStrum(notes, instrument, 0.85, 0.36, undefined, true);
  };

  const advance = useCallback((message: string) => {
    setDoneStrings((prev) => {
      const next = new Set(prev);
      if (steps[stepIndex]) next.add(steps[stepIndex].stringIndex);
      return next;
    });
    const nextIndex = stepIndex + 1;
    setStepIndex(nextIndex);
    matchCountRef.current = 0;
    setFeedback(nextIndex >= steps.length
      ? '✓ Acorde conferido nota a nota! Agora toque o acorde inteiro e ouça o conjunto.'
      : message);
  }, [stepIndex, steps]);

  // Conferência honesta: uma altura por vez, em arpejo guiado.
  useEffect(() => {
    if (!checking || !mic.listening || !currentStep || !mic.detected) return;
    if (noteMatchesTarget(mic.detected.midi, mic.detected.cents, currentStep.midi)) {
      matchCountRef.current += 1;
      if (matchCountRef.current >= 2) {
        advance(`✓ ${currentStep.note} na ${currentStep.string.number}ª corda certa. Próxima corda.`);
      }
    } else {
      matchCountRef.current = 0;
    }
  }, [mic.detected, mic.listening, checking, currentStep, advance]);

  const startCheck = () => {
    setChecking(true);
    setStepIndex(0);
    setDoneStrings(new Set());
    matchCountRef.current = 0;
    setFeedback('Toque só a corda acesa no diagrama, uma de cada vez, da mais grave para a mais aguda.');
    if (!mic.listening) void mic.start();
  };

  return (
    <LabShell
      title={`Acordes que soam e conferem: ${INSTRUMENT_LABEL[instrument]}`}
      subtitle="Ouça o acorde corda a corda e inteiro (corda dedilhada sintetizada no aparelho), monte o desenho e confira nota a nota no microfone.">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {chords.map((c) => (
            <button key={c.id} type="button" onClick={() => selectChord(c)}
              className={`min-h-[48px] rounded-xl px-4 text-base font-black ${c.id === chord.id
                ? 'bg-amber-400 text-amber-950'
                : 'border border-white/20 text-slate-100'}`}>
              {c.symbol}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="rounded-xl border border-white/10 bg-black/30 p-2">
            <ChordDiagram chord={chord} highlightString={currentStep?.stringIndex ?? null} doneStrings={doneStrings} />
            <p className="pb-1 text-center text-[10px] font-bold text-slate-400">
              ○ solta · × não tocar · número = dedo · 6ª/4ª corda à esquerda
            </p>
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="text-sm font-black text-white">
                {chord.symbol} — {chord.name}
                <span className="ml-2 text-xs font-bold text-amber-300">notas: {chordPitchClasses(chord).join(' · ')}</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{chord.tip}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Corda a corda: {steps.map((s) => `${s.string.number}ª ${s.note}`).join(' → ')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={playArpeggio}
                className="min-h-[48px] rounded-xl bg-emerald-400 px-4 text-sm font-black text-emerald-950">
                ▶ Corda a corda
              </button>
              <button type="button" onClick={playWhole}
                className="min-h-[48px] rounded-xl bg-amber-400 px-4 text-sm font-black text-amber-950">
                ▶ Acorde inteiro
              </button>
              {!checking || finished ? (
                <button type="button" onClick={startCheck}
                  className="min-h-[48px] rounded-xl bg-cyan-300 px-4 text-sm font-black text-cyan-950">
                  🎤 Conferir nota a nota
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => advance('Corda pulada. Siga para a próxima — volte nela depois.')}
                    className="min-h-[48px] rounded-xl border border-white/25 px-4 text-sm font-black text-slate-100">
                    Pular corda
                  </button>
                  <button type="button" onClick={() => { setChecking(false); mic.stop(); setFeedback(''); }}
                    className="min-h-[48px] rounded-xl bg-red-400 px-4 text-sm font-black text-red-950">
                    ■ Parar conferência
                  </button>
                </>
              )}
            </div>
            {mic.error && <p className="text-xs font-bold text-amber-200">{mic.error}</p>}
            {currentStep && (
              <p className="rounded-xl border border-cyan-300/40 bg-cyan-300/10 p-3 text-sm font-black text-cyan-100">
                Toque só a {currentStep.string.number}ª corda
                {currentStep.fret === 0 ? ' solta' : ` na casa ${currentStep.fret}`} — esperando {currentStep.note}
                <span className="ml-2 text-xs font-bold text-cyan-200/80">({stepIndex + 1} de {steps.length})</span>
              </p>
            )}
            {mic.listening && currentStep && <CentsMeter detected={mic.detected} targetMidi={currentStep.midi} />}
            {feedback && <p className="text-xs font-bold leading-relaxed text-slate-200">{feedback}</p>}
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          Conferência honesta: o microfone escuta uma altura por vez, então conferimos em arpejo guiado,
          corda a corda — não prometemos separar todas as cordas soando juntas. Sem microfone, ouça
          “corda a corda” e compare cada nota da sua mão com a referência.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- modo ritmos tocáveis ---------------- */

const HIT_STYLE: Record<RhythmHit, string> = {
  acento: 'border-amber-300 bg-amber-400 text-amber-950',
  toque: 'border-emerald-300/60 bg-emerald-400/15 text-emerald-200',
  abafado: 'border-fuchsia-300/60 bg-fuchsia-400/15 text-fuchsia-200',
  antecipacao: 'border-cyan-300 bg-cyan-300/25 text-cyan-100',
  pausa: 'border-white/15 text-slate-500',
};

function RhythmLab({ instrument }: { instrument: StringInstrument }) {
  const patterns = patternsFor(instrument);
  const chords = chordsFor(instrument);
  const [patternId, setPatternId] = useState(patterns[0].id);
  const pattern = patterns.find((p) => p.id === patternId) ?? patterns[0];
  const [chordId, setChordId] = useState(chords[0].id);
  const chord = chords.find((c) => c.id === chordId) ?? chords[0];
  const [bpm, setBpm] = useState(pattern.bpmStart);
  const [playing, setPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [progressive, setProgressive] = useState(false);
  const [metronome, setMetronome] = useState(true);

  // Refs lidos pelo agendador: trocar padrão/acorde/BPM não vaza áudio.
  const patternRef = useRef<RhythmPattern>(pattern);
  const notesRef = useRef<number[]>([]);
  const bpmRef = useRef(bpm);
  const progressiveRef = useRef(progressive);
  const metronomeRef = useRef(metronome);
  const startBpmRef = useRef(bpm);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef(0);
  const masterRef = useRef<GainNode | null>(null);
  const nextStepRef = useRef(0);
  const nextTimeRef = useRef(0);
  const barCountRef = useRef(0);
  const visualQueueRef = useRef<{ step: number; time: number }[]>([]);

  useEffect(() => { patternRef.current = pattern; }, [pattern]);
  useEffect(() => {
    notesRef.current = chordNotes(chord).filter((n): n is number => n !== null);
  }, [chord]);
  useEffect(() => { bpmRef.current = bpm; }, [bpm]);
  useEffect(() => { progressiveRef.current = progressive; }, [progressive]);
  useEffect(() => { metronomeRef.current = metronome; }, [metronome]);

  const stop = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    cancelAnimationFrame(rafRef.current);
    if (masterRef.current) {
      // Desconectar o master silencia até o que já estava agendado.
      try { masterRef.current.disconnect(); } catch { /* já desconectado */ }
      masterRef.current = null;
    }
    visualQueueRef.current = [];
    setPlaying(false);
    setCurrentStep(-1);
  }, []);

  useEffect(() => stop, [stop]);

  const scheduleStep = useCallback((step: number, atTime: number) => {
    const ctx = audioCtx();
    const master = masterRef.current;
    if (!master) return;
    const when = Math.max(0, atTime - ctx.currentTime);
    const hit = patternRef.current.steps[step];
    const notes = notesRef.current;
    if (metronomeRef.current && (step === 0 || step === 4)) {
      playClick(when, step === 0, master);
    }
    if (hit === 'acento') playStrum(notes, instrument, when, 0.46, master);
    else if (hit === 'toque') playStrum(notes, instrument, when, 0.3, master, step % 2 === 1);
    else if (hit === 'antecipacao') playStrum(notes, instrument, when, 0.48, master, true);
    else if (hit === 'abafado') playMuted(when, 0.34, master);
    visualQueueRef.current.push({ step, time: atTime });
  }, [instrument]);

  const start = useCallback(() => {
    stop();
    const ctx = audioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    masterRef.current = master;
    startBpmRef.current = bpmRef.current;
    barCountRef.current = 0;
    nextStepRef.current = 0;
    nextTimeRef.current = ctx.currentTime + 0.08;
    setPlaying(true);

    timerRef.current = window.setInterval(() => {
      const ahead = audioCtx().currentTime + 0.14;
      while (nextTimeRef.current < ahead) {
        scheduleStep(nextStepRef.current, nextTimeRef.current);
        nextTimeRef.current += 60 / bpmRef.current / 4; // semicolcheia
        nextStepRef.current = (nextStepRef.current + 1) % 8;
        if (nextStepRef.current === 0) {
          barCountRef.current += 1;
          // Metrônomo progressivo: +4 BPM a cada 4 voltas, até +24.
          if (progressiveRef.current && barCountRef.current % 4 === 0) {
            const raised = Math.min(
              clampBpm(bpmRef.current + 4, patternRef.current),
              startBpmRef.current + 24,
            );
            if (raised !== bpmRef.current) {
              bpmRef.current = raised;
              setBpm(raised);
            }
          }
        }
      }
    }, 25);

    const draw = () => {
      rafRef.current = requestAnimationFrame(draw);
      const now = audioCtx().currentTime;
      let latest = -1;
      while (visualQueueRef.current.length && visualQueueRef.current[0].time <= now) {
        latest = visualQueueRef.current.shift()?.step ?? -1;
      }
      if (latest >= 0) setCurrentStep(latest);
    };
    rafRef.current = requestAnimationFrame(draw);
  }, [scheduleStep, stop]);

  const selectPattern = (next: RhythmPattern) => {
    setPatternId(next.id);
    setBpm((current) => clampBpm(playing ? current : next.bpmStart, next));
  };

  return (
    <LabShell
      title={`Ritmos tocáveis: levadas brasileiras no ${INSTRUMENT_LABEL[instrument]}`}
      subtitle="Grade de 8 semicolcheias (2 tempos que repetem). Som sintetizado de demonstração, gerado no aparelho — toque junto com a mão abafando as cordas até o desenho entrar no corpo.">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {patterns.map((p) => (
            <button key={p.id} type="button" onClick={() => selectPattern(p)}
              className={`min-h-[44px] rounded-xl px-3 text-xs font-black ${p.id === pattern.id
                ? 'bg-amber-400 text-amber-950'
                : 'border border-white/20 text-slate-100'}`}>
              {p.name}
            </button>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-slate-300">{pattern.description}</p>

        <div className="grid grid-cols-8 gap-1.5" aria-label={`Grade rítmica de ${pattern.name}`}>
          {pattern.steps.map((hit, i) => (
            <div key={i}
              className={`flex min-h-[64px] flex-col items-center justify-center rounded-xl border-2 px-0.5 transition-all ${HIT_STYLE[hit]} ${currentStep === i
                ? 'scale-105 shadow-[0_0_16px_rgba(34,211,238,0.65)] ring-2 ring-cyan-200'
                : ''}`}>
              <span className="text-lg font-black leading-none">{RHYTHM_HIT_SYMBOL[hit]}</span>
              <span className="mt-1 text-[9px] font-black uppercase tracking-wide">
                {hit === 'antecipacao' ? 'antec.' : hit}
              </span>
              <span className="text-[10px] font-bold opacity-80">{RHYTHM_COUNT[i]}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-bold text-slate-400">
          {(Object.keys(RHYTHM_HIT_LABEL) as RhythmHit[]).map((hit) => (
            <span key={hit}><span className="text-slate-200">{RHYTHM_HIT_SYMBOL[hit]}</span> {RHYTHM_HIT_LABEL[hit].split(' — ')[0]}</span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => (playing ? stop() : start())}
            className={`min-h-[52px] rounded-xl px-5 text-sm font-black ${playing ? 'bg-red-400 text-red-950' : 'bg-emerald-400 text-emerald-950'}`}>
            {playing ? '■ Parar a levada' : '▶ Tocar a levada'}
          </button>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-black uppercase tracking-wide text-slate-400">Acorde:</span>
            {chords.map((c) => (
              <button key={c.id} type="button" onClick={() => setChordId(c.id)}
                className={`min-h-[40px] rounded-lg px-3 text-xs font-black ${c.id === chord.id
                  ? 'bg-cyan-300 text-cyan-950'
                  : 'border border-white/20 text-slate-200'}`}>
                {c.symbol}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`bpm-${instrument}`} className="text-xs font-black text-slate-200">
              Metrônomo: <span className="text-base text-white">{bpm} BPM</span>
              <span className="ml-1 font-bold text-slate-400">(faixa da levada {pattern.bpmRange[0]}–{pattern.bpmRange[1]})</span>
            </label>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => setBpm((b) => clampBpm(b - 4, pattern))}
                className="min-h-[40px] rounded-lg border border-white/20 px-3 text-xs font-black text-slate-100">−4</button>
              <button type="button" onClick={() => setBpm((b) => clampBpm(b + 4, pattern))}
                className="min-h-[40px] rounded-lg border border-white/20 px-3 text-xs font-black text-slate-100">+4</button>
            </div>
          </div>
          <input id={`bpm-${instrument}`} type="range"
            min={pattern.bpmRange[0]} max={pattern.bpmRange[1]} step={1} value={bpm}
            onChange={(e) => setBpm(clampBpm(Number(e.target.value), pattern))}
            className="mt-2 w-full accent-amber-400" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" aria-pressed={progressive} onClick={() => setProgressive((v) => !v)}
              className={`min-h-[44px] rounded-xl px-3 text-xs font-black ${progressive ? 'bg-fuchsia-400 text-fuchsia-950' : 'border border-white/20 text-slate-200'}`}>
              {progressive ? '✓ Progressivo ligado (+4 a cada 4 voltas)' : 'Metrônomo progressivo'}
            </button>
            <button type="button" aria-pressed={metronome} onClick={() => setMetronome((v) => !v)}
              className={`min-h-[44px] rounded-xl px-3 text-xs font-black ${metronome ? 'bg-cyan-300 text-cyan-950' : 'border border-white/20 text-slate-200'}`}>
              {metronome ? '✓ Clique nos tempos' : 'Clique nos tempos'}
            </button>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            Comece devagar até a mão não pensar; o progressivo sobe sozinho de 4 em 4 BPM (até +24)
            para você treinar sem tirar a mão do instrumento. Contagem: 1 e + a · 2 e + a.
          </p>
        </div>
      </div>
    </LabShell>
  );
}

/* ---------------- entrada com montagem preguiçosa ---------------- */

export function StringSectionLab({ courseId, sectionIndex }: { courseId: string; sectionIndex: number }) {
  const instrument = instrumentForCourse(courseId);
  const mode = stringLabMode(courseId, sectionIndex);
  const opening = stringSectionOpening(courseId, sectionIndex);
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

  if (!instrument || (!mode && !opening)) return null;
  return (
    <div ref={ref}>
      {opening && (
        <div className="mt-2 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-sm leading-relaxed text-slate-200">
          <strong className="text-amber-300">🎧 Comece ouvindo — </strong>{opening}
          <button type="button" onClick={() => { STRINGS[instrument].forEach((s, i) => playPluck(s.midi, instrument, i * 0.34, 0.52)); }}
            className="mt-3 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-emerald-400 px-4 text-base font-black text-emerald-950 active:bg-emerald-300">
            ▶ Ouvir agora
          </button>
        </div>
      )}
      {mode && (near
        ? (mode === 'mapa' ? <MapLab instrument={instrument} />
          : mode === 'referencia' ? <TuningLab instrument={instrument} referenceOnly />
            : mode === 'afinar' ? <TuningLab instrument={instrument} referenceOnly={false} />
              : mode === 'acordes' ? <ChordLab instrument={instrument} />
                : <RhythmLab instrument={instrument} />)
        : <div className="mt-2 rounded-2xl border border-amber-400/20 bg-black/20 p-4 text-xs font-bold text-slate-400">🎸 Laboratório de cordas HENIZA EDUCA carregando…</div>)}
    </div>
  );
}
