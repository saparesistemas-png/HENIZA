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
  RHYTHM_COUNT,
  RHYTHM_HIT_LABEL,
  RHYTHM_HIT_SYMBOL,
  centsFromTarget,
  foldToTarget,
  noteMatchesTarget,
  tuningAssessment,
  type RhythmHit,
} from '../services/stringLab';
import {
  CHORD_FUNCTION_LABEL,
  PAIR_TRADITIONAL_NAMES,
  VIOLA_COURSE_ID,
  VIOLA_PARTS,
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
  rhythmsFor,
  transposedKeyLabel,
  transpositionPlan,
  tuningById,
  tuningOrderStrings,
  violaLabMode,
  violaSectionOpening,
  type ViolaChord,
  type ViolaLabMode,
  type ViolaRhythm,
  type ViolaTuning,
} from '../services/violaLab';

export { violaLabMode, violaSectionOpening };
export type { ViolaLabMode };

/**
 * Laboratório vivo de viola caipira HENIZA EDUCA.
 * Ouvir → Ver → Tocar → Nomear, 100% no aparelho e custo zero:
 * par dedilhado sintetizado por Karplus-Strong (sem arquivo de
 * áudio), microfone só com toque do aluno, detecção de altura por
 * autocorrelação no navegador. Nenhum áudio sai do aparelho.
 * Monta só perto da tela (performance no celular).
 */

/* ---------------- áudio: corda de aço dedilhada sintetizada ---------------- */

let sharedCtx: AudioContext | null = null;
function audioCtx(): AudioContext {
  if (!sharedCtx) sharedCtx = new AudioContext();
  if (sharedCtx.state === 'suspended') void sharedCtx.resume();
  return sharedCtx;
}

const pluckCache = new Map<number, AudioBuffer>();

/**
 * Karplus-Strong: ruído curto circulando numa linha de atraso do
 * tamanho do período da nota — a física da corda dedilhada,
 * sintetizada na hora, sem sample e sem custo. Parâmetros de aço:
 * brilho que sustenta, como as dez cordas da viola.
 */
function pluckBuffer(ctx: AudioContext, midi: number): AudioBuffer {
  const cached = pluckCache.get(midi);
  if (cached) return cached;
  const freq = midiToFrequency(midi);
  const length = Math.floor(ctx.sampleRate * 1.9);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(ctx.sampleRate / freq));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  let idx = 0;
  for (let i = 0; i < length; i++) {
    const current = ring[idx];
    const next = ring[(idx + 1) % period];
    out[i] = current;
    ring[idx] = 0.996 * (0.58 * current + 0.42 * next);
    idx = (idx + 1) % period;
  }
  const fadeIn = Math.min(64, length);
  for (let i = 0; i < fadeIn; i++) out[i] *= i / fadeIn;
  const fadeOut = Math.floor(ctx.sampleRate * 0.08);
  for (let i = 0; i < fadeOut; i++) out[length - 1 - i] *= i / fadeOut;
  pluckCache.set(midi, buffer);
  return buffer;
}

function playPluck(midi: number, when = 0, gainPeak = 0.46, destination?: AudioNode) {
  const ctx = audioCtx();
  const source = ctx.createBufferSource();
  source.buffer = pluckBuffer(ctx, midi);
  const gain = ctx.createGain();
  gain.gain.value = gainPeak;
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 6800;
  source.connect(tone).connect(gain).connect(destination ?? ctx.destination);
  source.start(ctx.currentTime + when);
}

/** Um par soando junto: grave cheia, aguda um fio atrás (como a palheta encontra). */
function playPair(midis: [number, number], when = 0, gainPeak = 0.46, destination?: AudioNode) {
  playPluck(midis[0], when, gainPeak, destination);
  playPluck(midis[1], when + 0.012, gainPeak * 0.72, destination);
}

/** Batida nos pares, do grave (5º) ao agudo (1º) ou invertida. */
function playPairStrum(
  pairs: ([number, number] | null)[],
  when = 0,
  gainPeak = 0.36,
  destination?: AudioNode,
  up = false,
) {
  const sounding = pairs.filter((p): p is [number, number] => p !== null);
  const ordered = up ? sounding : [...sounding].reverse();
  ordered.forEach((pair, i) => playPair(pair, when + i * 0.022, gainPeak, destination));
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

/** Abafado: ruído curto filtrado — o corte percussivo da mão direita. */
function playMuted(when = 0, gainPeak = 0.3, destination?: AudioNode) {
  const ctx = audioCtx();
  const start = ctx.currentTime + when;
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1300;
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
  osc.frequency.setValueAtTime(190, start);
  osc.frequency.exponentialRampToValueAtTime(90, start + 0.12);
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
      analyser.fftSize = 4096; // alcança o Sol grave (98 Hz) sem pesar no celular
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
    <div className="mt-2 overflow-hidden rounded-2xl border border-amber-400/30 bg-gradient-to-br from-[#241203] via-[#170a1e] to-[#06231d] p-3.5 sm:p-4">
      <p className="text-[11px] font-black uppercase tracking-widest text-amber-300">
        🪕 Laboratório vivo de viola caipira HENIZA EDUCA · o curso escuta você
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

function TuningChips({ value, onChange, label }: {
  value: string;
  onChange: (id: string) => void;
  label: string;
}) {
  return (
    <div>
      <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">{label}</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {VIOLA_TUNINGS.map((t) => (
          <button key={t.id} type="button" onClick={() => onChange(t.id)} aria-pressed={t.id === value}
            className={`min-h-[44px] rounded-xl px-3 text-xs font-black ${t.id === value
              ? 'bg-amber-400 text-amber-950'
              : 'border border-white/20 text-slate-100'}`}>
            {t.name}
          </button>
        ))}
      </div>
    </div>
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

/* ---------------- modo mapa: anatomia clicável ---------------- */

function ViolaDrawing() {
  const cebolao = tuningById('cebolao-re');
  const neckTop = 86;
  const neckBottom = 316;
  // 10 cordas em 5 pares: par agudo à direita, grave à esquerda.
  const pairXs = [0, 1, 2, 3, 4].map((i) => 150 + (2 - i) * 13);
  const frets = Array.from({ length: 12 }, (_, i) => neckTop + 14 + i * ((neckBottom - neckTop - 20) / 12));
  return (
    <svg viewBox="0 0 300 520" className="h-full w-full" role="img"
      aria-label="Desenho da viola caipira com peças tocáveis">
      <defs>
        <linearGradient id="viola-wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="55%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id="viola-neck" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#451a03" />
          <stop offset="50%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
      </defs>
      {/* caixa menor, cintura marcada */}
      <path d="M150 282 C112 282 94 308 100 336 C104 354 88 364 84 390 C76 442 108 492 150 492 C192 492 224 442 216 390 C212 364 196 354 200 336 C206 308 188 282 150 282 Z"
        fill="url(#viola-wood)" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="2" />
      {/* braço + escala */}
      <rect x="122" y={neckTop} width="56" height={neckBottom - neckTop} rx="4" fill="url(#viola-neck)" stroke="#f59e0b" strokeOpacity="0.35" />
      {frets.map((y, i) => (
        <line key={i} x1="123" y1={y} x2="177" y2={y} stroke="#d6d3d1" strokeOpacity="0.55" strokeWidth="1.4" />
      ))}
      {[2, 4, 6, 8].map((i) => (
        <circle key={i} cx="150" cy={(frets[i] + frets[i + 1]) / 2} r="3" fill="#fde68a" fillOpacity="0.8" />
      ))}
      {/* cabeça com 10 tarraxas */}
      <path d="M126 88 L132 20 Q150 8 168 20 L174 88 Z" fill="#451a03" stroke="#f59e0b" strokeOpacity="0.4" strokeWidth="1.6" />
      {[0, 1, 2, 3, 4].map((row) => (
        <g key={row}>
          <circle cx={112} cy={30 + row * 14} r="5.5" fill="#e7e5e4" stroke="#78716c" />
          <circle cx={188} cy={30 + row * 14} r="5.5" fill="#e7e5e4" stroke="#78716c" />
          <line x1={118} y1={30 + row * 14} x2={pairXs[4 - row] - 2} y2={neckTop + 4} stroke="#e7e5e4" strokeOpacity="0.6" />
          <line x1={182} y1={30 + row * 14} x2={pairXs[row] + 2} y2={neckTop + 4} stroke="#e7e5e4" strokeOpacity="0.6" />
        </g>
      ))}
      {/* pestana */}
      <rect x="121" y={neckTop} width="58" height="5" rx="2" fill="#fef3c7" />
      {/* boca + roseta */}
      <circle cx="150" cy="368" r="30" fill="none" stroke="#fbbf24" strokeOpacity="0.7" strokeWidth="5" strokeDasharray="4 3" />
      <circle cx="150" cy="368" r="23" fill="#120601" stroke="#78350f" strokeWidth="2" />
      {/* cavalete */}
      <rect x="104" y="450" width="92" height="14" rx="4" fill="#451a03" stroke="#f59e0b" strokeOpacity="0.4" />
      <rect x="112" y="447" width="76" height="4" rx="2" fill="#fef3c7" />
      {/* 10 cordas em pares */}
      {pairXs.map((x, i) => (
        <g key={i}>
          {[-2.2, 2.2].map((dx) => (
            <line key={dx} x1={x + dx} y1={neckTop + 4} x2={150 + (x + dx - 150) * 1.55} y2="456"
              stroke="#fde68a" strokeOpacity={0.5 + (4 - i) * 0.08}
              strokeWidth={1.9 - (4 - i) * 0.18} />
          ))}
          <title>{`${i + 1}º par (${PAIR_TRADITIONAL_NAMES[i]}): ${cebolao.pairs[i].map(noteLabel).join(' + ')}`}</title>
        </g>
      ))}
    </svg>
  );
}

function MapLab() {
  const [selectedId, setSelectedId] = useState('pares');
  const selected = VIOLA_PARTS.find((p) => p.id === selectedId) ?? VIOLA_PARTS[0];
  const cebolao = tuningById('cebolao-re');

  const tap = (id: string) => {
    setSelectedId(id);
    if (id === 'pares') {
      [...cebolao.pairs].reverse().forEach((pair, i) => playPair(pair, i * 0.34, 0.46));
    } else if (id === 'tampo' || id === 'caixa' || id === 'boca') {
      playKnock(0);
      playKnock(0.32);
    } else if (id === 'cavalete') {
      playPair(cebolao.pairs[4], 0, 0.52);
    } else if (id === 'tarraxas' || id === 'pestana') {
      playPair(cebolao.pairs[0], 0, 0.44);
    }
  };

  return (
    <LabShell
      title="Mapa vivo da viola: toque nas peças"
      subtitle="Cada peça entra pelo papel dela no som. Toque nos pontos do desenho (ou nos botões) e ouça onde dá: os cinco pares soltos, a batida no tampo, o par grave no cavalete.">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative mx-auto aspect-[300/520] w-full max-w-[240px] shrink-0">
          <ViolaDrawing />
          {VIOLA_PARTS.map((part) => (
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
            {VIOLA_PARTS.map((part) => (
              <button key={part.id} type="button" onClick={() => tap(part.id)}
                className={`min-h-[40px] rounded-lg px-3 text-xs font-black ${selectedId === part.id
                  ? 'bg-amber-400 text-amber-950'
                  : 'border border-white/20 text-slate-200'}`}>
                {part.name}
              </button>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Nomear por último: você ouviu os pares vibrando dobrados, o tampo respondendo e a caixa
            amplificando — agora os nomes das peças têm som para morar. Pares têm nome próprio:
            prima, requinta, turina, toeira e canotilho (do agudo ao grave).
          </p>
        </div>
      </div>
    </LabShell>
  );
}

/* ---------------- modo afinações: mapa vivo comparável ---------------- */

function TuningCard({ tuning, other, title }: {
  tuning: ViolaTuning;
  other: ViolaTuning;
  title: string;
}) {
  const migration = migrationBetween(other, tuning);
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 p-3">
      <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">{title}</p>
      <p className="text-sm font-black text-white">{tuning.name}</p>
      <p className="text-xs font-bold text-amber-300">{tuning.pairNotesLabel} <span className="text-slate-400">(1º → 5º par)</span></p>
      <div className="mt-2 space-y-1.5">
        {tuning.pairs.map((pair, i) => {
          const pairNumber = i + 1;
          const kind = pairKind(pairNumber);
          const diff = migration.perPair[i];
          return (
            <button key={pairNumber} type="button" onClick={() => playPair(pair, 0, 0.48)}
              aria-label={`Ouvir ${pairNumber}º par da ${tuning.name}: ${pair.map(noteLabel).join(' e ')}`}
              className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-lg border px-2.5 text-left transition-all ${diff !== 0
                ? 'border-amber-300/60 bg-amber-400/10'
                : 'border-white/10 bg-white/5'}`}>
              <span className="min-w-0">
                <span className="block text-xs font-black text-white">
                  {pairNumber}º par · {PAIR_TRADITIONAL_NAMES[i]}
                  <span className={`ml-1.5 rounded px-1 py-0.5 text-[9px] font-black uppercase ${kind === 'unissono' ? 'bg-cyan-300/20 text-cyan-200' : 'bg-fuchsia-400/20 text-fuchsia-200'}`}>
                    {kind === 'unissono' ? 'uníssono' : 'oitavado'}
                  </span>
                </span>
                <span className="block text-[11px] font-bold text-slate-300">
                  {noteLabel(pair[0])} + {noteLabel(pair[1])}
                  {diff !== 0 && <span className="ml-1 text-amber-300">({diff > 0 ? '+' : ''}{diff} semitom(ns) vs. outra)</span>}
                </span>
              </span>
              <span className="shrink-0 text-base text-emerald-300">▶</span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button type="button"
          onClick={() => [...tuning.pairs].reverse().forEach((pair, i) => playPair(pair, i * 0.36, 0.46))}
          className="min-h-[44px] rounded-lg bg-emerald-400 px-3 text-xs font-black text-emerald-950">
          ▶ Pares grave → agudo
        </button>
        <button type="button" onClick={() => playPairStrum(tuning.pairs, 0, 0.38)}
          className="min-h-[44px] rounded-lg bg-amber-400 px-3 text-xs font-black text-amber-950">
          ▶ Cordas soltas juntas
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
        <strong className="text-slate-100">Solto soa:</strong> {tuning.openSound}
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{tuning.region}</p>
      <p className="mt-1 text-[11px] font-bold text-slate-400">
        Notas soltas: {openPitchClasses(tuning).join(' · ')} · tom de referência: {tuning.homeKeyLabel}
      </p>
    </div>
  );
}

function TuningsLab() {
  const [aId, setAId] = useState('cebolao-re');
  const [bId, setBId] = useState('boiadeira');
  const a = tuningById(aId);
  const b = tuningById(bId);
  const migration = migrationBetween(a, b);
  const boiadeira = tuningById('boiadeira');

  return (
    <LabShell
      title="Mapa vivo de afinações: compare desenhos, ouça os pares"
      subtitle="Seis afinações, cinco pares cada: 1º e 2º pares em uníssono, 3º ao 5º oitavados. Toque em qualquer par para ouvir as duas cordas sintetizadas no aparelho; pares destacados são os que mudam entre as duas afinações comparadas.">
      <div className="space-y-3">
        <TuningChips label="Afinação A" value={aId} onChange={setAId} />
        <TuningChips label="Comparar com (B)" value={bId} onChange={setBId} />
        <div className="flex flex-col gap-3 lg:flex-row">
          <TuningCard tuning={a} other={b} title="Afinação A" />
          <TuningCard tuning={b} other={a} title="Afinação B" />
        </div>
        <div className="rounded-xl border border-cyan-300/30 bg-cyan-300/5 p-3">
          <p className="text-xs font-black text-cyan-100">
            Migrar de {a.name} para {b.name}: {migration.changedPairs === 0
              ? 'nenhum par muda'
              : `${migration.changedPairs} par(es) muda(m) — ${migration.perPair.map((d, i) => `${i + 1}º ${d > 0 ? '+' : ''}${d}`).join(' · ')} semitons`}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{migration.advice}</p>
        </div>
        <div className="rounded-xl border border-amber-300/30 bg-amber-400/5 p-3">
          <p className="text-xs font-black text-amber-200">
            Boiadeira e suas variantes regionais de nome: Criminosa e Itabira
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{boiadeira.aliases}</p>
        </div>
      </div>
    </LabShell>
  );
}

/* ---------------- modo afinar: as 10 cordas, uma a uma ---------------- */

function TuningEarLab() {
  const [tuningId, setTuningId] = useState('cebolao-re');
  const tuning = tuningById(tuningId);
  const strings = tuningOrderStrings(tuning);
  const [active, setActive] = useState(0);
  const [done, setDone] = useState<Set<string>>(new Set());
  const mic = usePitchListener();
  const target = strings[active];
  const hitCountRef = useRef(0);
  const doneKey = `${tuningId}:${active}`;

  const selectTuning = (id: string) => {
    setTuningId(id);
    setActive(0);
    hitCountRef.current = 0;
  };

  // Afinado em 2 leituras seguidas marca a corda (evita acerto por acaso).
  useEffect(() => {
    if (!mic.listening || !mic.detected) { hitCountRef.current = 0; return; }
    const cents = centsFromTarget(foldToTarget(mic.detected.frequency, target.midi), target.midi);
    if (Number.isFinite(cents) && tuningAssessment(cents).state === 'afinado') {
      hitCountRef.current += 1;
      if (hitCountRef.current >= 2 && !done.has(doneKey)) {
        setDone((prev) => new Set(prev).add(doneKey));
      }
    } else {
      hitCountRef.current = 0;
    }
  }, [mic.detected, mic.listening, target.midi, done, doneKey]);

  const doneCount = strings.filter((_, i) => done.has(`${tuningId}:${i}`)).length;

  return (
    <LabShell
      title="Afinação que escuta: dez cordas, uma a uma"
      subtitle="Escolha a afinação, ouça a referência sintetizada de cada corda, toque a sua e o curso escuta os cents e diz se aperta ou solta a tarraxa. O áudio é analisado só no seu aparelho — nada sai do navegador.">
      <div className="space-y-3">
        <TuningChips label="Afinação" value={tuningId} onChange={selectTuning} />
        <p className="text-xs font-bold text-slate-300">
          {tuning.name}: {tuning.pairNotesLabel} (1º → 5º par) · {doneCount} de 10 cordas conferidas
          {doneCount === 10 && <span className="ml-1 font-black text-emerald-300">✓ Viola afinada inteira!</span>}
        </p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
          {strings.map((s, i) => (
            <button key={`${s.pairNumber}-${s.which}`} type="button"
              onClick={() => { setActive(i); playPluck(s.midi, 0, 0.5); }}
              aria-pressed={i === active}
              className={`flex min-h-[68px] flex-col items-center justify-center rounded-xl border-2 px-1 transition-all ${i === active
                ? 'border-cyan-300 bg-cyan-300/20 shadow-[0_0_14px_rgba(34,211,238,0.45)]'
                : 'border-white/15 text-slate-300'}`}>
              <span className="text-[11px] font-black text-white">{s.pairNumber}º par · {s.which}</span>
              <span className="text-sm font-black">{noteLabel(s.midi)}</span>
              <span className="text-[10px] font-bold">
                {done.has(`${tuningId}:${i}`) ? '✓ afinada' : s.kind === 'unissono' ? 'uníssono' : 'oitavada'}
              </span>
            </button>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          <strong className="text-white">{target.label}</strong> ({target.pairName}) —{' '}
          {target.kind === 'unissono'
            ? 'par em uníssono: as duas cordas na mesma nota. Afine uma, depois iguale a outra até o batimento sumir.'
            : target.which === 'grave'
              ? 'par oitavado: esta é a corda grave do par, a referência da aguda.'
              : 'par oitavado: esta corda soa uma oitava acima da grave do mesmo par.'}{' '}
          {midiToFrequency(target.midi).toFixed(1).replace('.', ',')} Hz.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => playPluck(target.midi, 0, 0.54)}
            className="min-h-[48px] rounded-xl bg-emerald-400 px-4 text-sm font-black text-emerald-950">
            ▶ Ouvir referência {noteLabel(target.midi)}
          </button>
          <button type="button"
            onClick={() => playPair(tuning.pairs[target.pairNumber - 1], 0, 0.48)}
            className="min-h-[48px] rounded-xl border border-white/25 px-4 text-sm font-black text-slate-100">
            ▶ Ouvir o par inteiro
          </button>
          <button type="button"
            onClick={() => strings.forEach((s, i) => playPluck(s.midi, i * 0.42, 0.46))}
            className="min-h-[48px] rounded-xl border border-white/25 px-4 text-sm font-black text-slate-100">
            ▶ As 10 cordas
          </button>
          <MicButton listening={mic.listening} label="Escutar minha corda"
            onToggle={() => (mic.listening ? mic.stop() : void mic.start())} />
        </div>
        {mic.error && <p className="text-xs font-bold text-amber-200">{mic.error}</p>}
        {mic.listening && <CentsMeter detected={mic.detected} targetMidi={target.midi} />}
        <p className="text-[11px] leading-relaxed text-slate-400">
          Sem microfone? Toque a referência e sua corda alternando: quando os dois sons “colam” e param
          de ondular um contra o outro, você chegou. Com microfone, abafe a outra corda do par com um
          dedo e toque só a corda escolhida, perto do celular — o medidor escuta uma altura por vez.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- modo acordes sonoros conferidos ---------------- */

function PairChordDiagram({ chord, highlightPair, donePairs }: {
  chord: ViolaChord;
  highlightPair: number | null;
  donePairs: Set<number>;
}) {
  // Colunas do grave (5º par) ao agudo (1º), como se lê o braço de frente.
  const columns = [5, 4, 3, 2, 1];
  const fretted = chord.frets.filter((f) => f > 0);
  const minFret = fretted.length ? Math.min(...fretted) : 1;
  const startFret = minFret <= 1 ? 1 : minFret;
  const rows = Math.max(4, (fretted.length ? Math.max(...fretted) : 1) - startFret + 1);
  const W = 240;
  const H = 240;
  const left = 36;
  const right = W - 20;
  const top = 44;
  const bottom = H - 26;
  const xFor = (col: number) => left + (col * (right - left)) / (columns.length - 1);
  const yFor = (row: number) => top + (row * (bottom - top)) / rows;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-[250px]" role="img"
      aria-label={`Diagrama do acorde ${chord.symbol} na ${tuningById(chord.tuningId).name}: casas por par do 1º ao 5º ${chord.frets.map((f) => (f < 0 ? 'não tocar' : f === 0 ? 'solto' : f)).join(', ')}`}>
      {columns.map((pairNumber, col) => (
        <g key={pairNumber}>
          {[-3, 3].map((dx) => (
            <line key={dx} x1={xFor(col) + dx} y1={top} x2={xFor(col) + dx} y2={bottom}
              stroke={highlightPair === pairNumber ? '#22d3ee' : '#e7e5e4'}
              strokeOpacity={highlightPair === pairNumber ? 1 : 0.7}
              strokeWidth={highlightPair === pairNumber ? 3 : 1.9} />
          ))}
        </g>
      ))}
      {Array.from({ length: rows + 1 }, (_, r) => (
        <line key={r} x1={left - 6} y1={yFor(r)} x2={right + 6} y2={yFor(r)}
          stroke="#d6d3d1" strokeOpacity="0.6" strokeWidth={r === 0 && startFret === 1 ? 6 : 1.6} />
      ))}
      {startFret > 1 && (
        <text x={left - 12} y={yFor(0) + 16} textAnchor="end" fontSize="13" fontWeight="800" fill="#fbbf24">
          {startFret}ª
        </text>
      )}
      {columns.map((pairNumber, col) => {
        const fret = chord.frets[pairNumber - 1];
        return (
          <g key={pairNumber}>
            <text x={xFor(col)} y={top - 14} textAnchor="middle" fontSize="16" fontWeight="900"
              fill={fret < 0 ? '#f87171' : donePairs.has(pairNumber) ? '#34d399' : '#a7f3d0'}>
              {fret < 0 ? '×' : fret === 0 ? '○' : ''}
            </text>
            <text x={xFor(col)} y={bottom + 18} textAnchor="middle" fontSize="11" fontWeight="800" fill="#94a3b8">
              {pairNumber}º par
            </text>
          </g>
        );
      })}
      {columns.map((pairNumber, col) => {
        const fret = chord.frets[pairNumber - 1];
        if (fret <= 0) return null;
        const row = fret - startFret;
        const cy = (yFor(row) + yFor(row + 1)) / 2;
        return (
          <g key={pairNumber}>
            <rect x={xFor(col) - 14} y={cy - 11} width="28" height="22" rx="11"
              fill={donePairs.has(pairNumber) ? '#34d399' : highlightPair === pairNumber ? '#22d3ee' : '#f59e0b'}
              stroke="#451a03" strokeWidth="1.6" />
            <text x={xFor(col)} y={cy + 5} textAnchor="middle" fontSize="13" fontWeight="900" fill="#451a03">
              {chord.fingers[pairNumber - 1] || ''}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ChordLab() {
  const [tuningId, setTuningId] = useState('cebolao-re');
  const tuning = tuningById(tuningId);
  const chords = chordsForTuning(tuningId);
  const [chordId, setChordId] = useState(chords[0].id);
  const chord = chords.find((c) => c.id === chordId) ?? chords[0];
  const steps = chordPairSteps(chord);
  const [checking, setChecking] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [donePairs, setDonePairs] = useState<Set<number>>(new Set());
  const [feedback, setFeedback] = useState('');
  const mic = usePitchListener();
  const matchCountRef = useRef(0);
  const finished = checking && stepIndex >= steps.length;
  const currentStep = checking && !finished ? steps[stepIndex] : null;

  const resetCheck = useCallback(() => {
    setChecking(false);
    setStepIndex(0);
    setDonePairs(new Set());
    setFeedback('');
    matchCountRef.current = 0;
  }, []);

  const selectTuning = (id: string) => {
    setTuningId(id);
    setChordId(chordsForTuning(id)[0].id);
    resetCheck();
  };
  const selectChord = (next: ViolaChord) => {
    setChordId(next.id);
    resetCheck();
  };

  const advance = useCallback((message: string) => {
    setDonePairs((prev) => {
      const next = new Set(prev);
      if (steps[stepIndex]) next.add(steps[stepIndex].pairNumber);
      return next;
    });
    const nextIndex = stepIndex + 1;
    setStepIndex(nextIndex);
    matchCountRef.current = 0;
    setFeedback(nextIndex >= steps.length
      ? '✓ Acorde conferido par a par! Agora toque o acorde inteiro e ouça o conjunto dos dez fios.'
      : message);
  }, [stepIndex, steps]);

  // Conferência honesta: uma altura por vez, em arpejo guiado par a par.
  useEffect(() => {
    if (!checking || !mic.listening || !currentStep || !mic.detected) return;
    if (noteMatchesTarget(mic.detected.midi, mic.detected.cents, currentStep.targetMidi)) {
      matchCountRef.current += 1;
      if (matchCountRef.current >= 2) {
        advance(`✓ ${currentStep.note} no ${currentStep.pairNumber}º par certo. Próximo par.`);
      }
    } else {
      matchCountRef.current = 0;
    }
  }, [mic.detected, mic.listening, checking, currentStep, advance]);

  const startCheck = () => {
    setChecking(true);
    setStepIndex(0);
    setDonePairs(new Set());
    matchCountRef.current = 0;
    setFeedback('Toque só o par aceso no diagrama, um de cada vez, do grave (5º) ao agudo (1º).');
    if (!mic.listening) void mic.start();
  };

  return (
    <LabShell
      title="Acordes que soam e conferem, por afinação"
      subtitle="Tônica, subdominante e dominante no tom de referência de cada afinação, com desenhos simples conferidos nota a nota. Ouça par a par e inteiro (síntese no aparelho), monte o desenho e confira no microfone.">
      <div className="space-y-3">
        <TuningChips label="Afinação" value={tuningId} onChange={selectTuning} />
        {tuning.referenceKeyOnly && (
          <p className="text-[11px] font-bold leading-relaxed text-amber-200">
            A {tuning.name} não nasce num acorde aberto único: os acordes abaixo estão no tom de
            referência {tuning.homeKeyLabel.replace(' (tom de referência)', '')} do laboratório, sem fingir que é “o tom da afinação”.
          </p>
        )}
        <div className="flex flex-wrap gap-1.5">
          {chords.map((c) => (
            <button key={c.id} type="button" onClick={() => selectChord(c)} aria-pressed={c.id === chord.id}
              className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl px-4 ${c.id === chord.id
                ? 'bg-amber-400 text-amber-950'
                : 'border border-white/20 text-slate-100'}`}>
              <span className="text-base font-black leading-none">{c.symbol} <span className="text-[10px] font-black">({c.degree})</span></span>
              <span className="mt-0.5 text-[10px] font-black uppercase tracking-wide opacity-80">
                {c.func === 'tonica' ? 'tônica' : c.func === 'subdominante' ? 'subdominante' : 'dominante'}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="rounded-xl border border-white/10 bg-black/30 p-2">
            <PairChordDiagram chord={chord} highlightPair={currentStep?.pairNumber ?? null} donePairs={donePairs} />
            <p className="pb-1 text-center text-[10px] font-bold text-slate-400">
              ○ par solto · × não tocar · número = dedo · 5º par (grave) à esquerda
            </p>
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="text-sm font-black text-white">
                {chord.symbol} — {chord.name}
                <span className="ml-2 text-xs font-bold text-amber-300">notas: {chordPitchClassNames(chord).join(' · ')}</span>
              </p>
              <p className="mt-0.5 text-[11px] font-black uppercase tracking-wide text-cyan-200">
                {CHORD_FUNCTION_LABEL[chord.func]} · grau {chord.degree} em {tuning.homeKeyLabel}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{chord.tip}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Par a par (grave → agudo): {steps.map((s) => `${s.pairNumber}º ${s.note}${s.fret > 0 ? ` (casa ${s.fret})` : ' solto'}`).join(' → ')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button"
                onClick={() => steps.forEach((step, i) => playPair(step.midis, i * 0.42, 0.46))}
                className="min-h-[48px] rounded-xl bg-emerald-400 px-4 text-sm font-black text-emerald-950">
                ▶ Par a par
              </button>
              <button type="button"
                onClick={() => {
                  playPairStrum(chordPairNotes(chord), 0, 0.38);
                  playPairStrum(chordPairNotes(chord), 0.9, 0.3, undefined, true);
                }}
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
                  <button type="button" onClick={() => advance('Par pulado. Siga para o próximo — volte nele depois.')}
                    className="min-h-[48px] rounded-xl border border-white/25 px-4 text-sm font-black text-slate-100">
                    Pular par
                  </button>
                  <button type="button" onClick={() => { resetCheck(); mic.stop(); }}
                    className="min-h-[48px] rounded-xl bg-red-400 px-4 text-sm font-black text-red-950">
                    ■ Parar conferência
                  </button>
                </>
              )}
            </div>
            {mic.error && <p className="text-xs font-bold text-amber-200">{mic.error}</p>}
            {currentStep && (
              <p className="rounded-xl border border-cyan-300/40 bg-cyan-300/10 p-3 text-sm font-black text-cyan-100">
                Toque só o {currentStep.pairNumber}º par ({currentStep.pairName})
                {currentStep.fret === 0 ? ' solto' : ` na casa ${currentStep.fret}`} — esperando {currentStep.note}
                <span className="ml-2 text-xs font-bold text-cyan-200/80">({stepIndex + 1} de {steps.length})</span>
              </p>
            )}
            {mic.listening && currentStep && <CentsMeter detected={mic.detected} targetMidi={currentStep.targetMidi} />}
            {feedback && <p className="text-xs font-bold leading-relaxed text-slate-200">{feedback}</p>}
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          Conferência honesta: o microfone escuta uma altura por vez (monofônico), então conferimos em
          arpejo guiado, par a par — não prometemos separar os dez fios soando juntos. Sem microfone,
          ouça “par a par” e compare cada par da sua mão com a referência.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- modos ritmo e ponteado tocáveis ---------------- */

const HIT_STYLE: Record<RhythmHit, string> = {
  acento: 'border-amber-300 bg-amber-400 text-amber-950',
  toque: 'border-emerald-300/60 bg-emerald-400/15 text-emerald-200',
  abafado: 'border-fuchsia-300/60 bg-fuchsia-400/15 text-fuchsia-200',
  antecipacao: 'border-cyan-300 bg-cyan-300/25 text-cyan-100',
  pausa: 'border-white/15 text-slate-500',
};

function RhythmLab({ kind }: { kind: 'levada' | 'ponteado' }) {
  const patterns = rhythmsFor(kind);
  const [patternId, setPatternId] = useState(patterns[0].id);
  const pattern = patterns.find((p) => p.id === patternId) ?? patterns[0];
  const [tuningId, setTuningId] = useState('cebolao-re');
  const tuning = tuningById(tuningId);
  const [bpm, setBpm] = useState(pattern.bpmStart);
  const [playing, setPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [metronome, setMetronome] = useState(true);

  const patternRef = useRef<ViolaRhythm>(pattern);
  const tuningRef = useRef<ViolaTuning>(tuning);
  const bpmRef = useRef(bpm);
  const metronomeRef = useRef(metronome);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef(0);
  const masterRef = useRef<GainNode | null>(null);
  const nextStepRef = useRef(0);
  const nextTimeRef = useRef(0);
  const visualQueueRef = useRef<{ step: number; time: number }[]>([]);

  useEffect(() => { patternRef.current = pattern; }, [pattern]);
  useEffect(() => { tuningRef.current = tuning; }, [tuning]);
  useEffect(() => { bpmRef.current = bpm; }, [bpm]);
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
    const current = patternRef.current.steps[step];
    const currentTuning = tuningRef.current;
    if (metronomeRef.current && (step === 0 || step === 4)) {
      playClick(when, step === 0, master);
    }
    if (current.pair !== null) {
      // Ponteado: o par indicado, solto na afinação escolhida.
      playPair(currentTuning.pairs[current.pair - 1], when, current.hit === 'acento' ? 0.52 : 0.42, master);
    } else if (current.hit === 'acento' || current.hit === 'toque' || current.hit === 'antecipacao') {
      // Levada: acorde tônica da afinação escolhida.
      const tonic = chordsForTuning(currentTuning.id)[0];
      const gain = current.hit === 'acento' ? 0.4 : current.hit === 'antecipacao' ? 0.42 : 0.28;
      playPairStrum(chordPairNotes(tonic), when, gain, master, current.hit !== 'acento');
    } else if (current.hit === 'abafado') {
      playMuted(when, 0.34, master);
    }
    visualQueueRef.current.push({ step, time: atTime });
  }, []);

  const start = useCallback(() => {
    stop();
    const ctx = audioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    masterRef.current = master;
    nextStepRef.current = 0;
    nextTimeRef.current = ctx.currentTime + 0.08;
    setPlaying(true);

    timerRef.current = window.setInterval(() => {
      const ahead = audioCtx().currentTime + 0.14;
      while (nextTimeRef.current < ahead) {
        scheduleStep(nextStepRef.current, nextTimeRef.current);
        nextTimeRef.current += 60 / bpmRef.current / 4; // semicolcheia
        nextStepRef.current = (nextStepRef.current + 1) % 8;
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

  const selectPattern = (next: ViolaRhythm) => {
    setPatternId(next.id);
    setBpm((current) => clampViolaBpm(playing ? current : next.bpmStart, next));
  };

  return (
    <LabShell
      title={kind === 'levada' ? 'Ritmos tocáveis: guarânia, moda, pagode e cururu' : 'Ponteado tocável: os pares conversando'}
      subtitle="Grade de 8 semicolcheias (2 tempos que repetem), som sintetizado de demonstração gerado no aparelho. Toque junto, com a mão abafando os pares, até o desenho entrar no corpo.">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {patterns.map((p) => (
            <button key={p.id} type="button" onClick={() => selectPattern(p)} aria-pressed={p.id === pattern.id}
              className={`min-h-[44px] rounded-xl px-3 text-xs font-black ${p.id === pattern.id
                ? 'bg-amber-400 text-amber-950'
                : 'border border-white/20 text-slate-100'}`}>
              {p.name}
            </button>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-slate-300">{pattern.description}</p>
        <TuningChips
          label={kind === 'levada' ? 'Afinação (acorde tônica da levada)' : 'Afinação (pares soltos do ponteado)'}
          value={tuningId} onChange={setTuningId} />

        <div className="grid grid-cols-8 gap-1.5" aria-label={`Grade de 8 semicolcheias de ${pattern.name}`}>
          {pattern.steps.map((step, i) => (
            <div key={i}
              className={`flex min-h-[68px] flex-col items-center justify-center rounded-xl border-2 px-0.5 transition-all ${HIT_STYLE[step.hit]} ${currentStep === i
                ? 'scale-105 shadow-[0_0_16px_rgba(34,211,238,0.65)] ring-2 ring-cyan-200'
                : ''}`}>
              <span className="text-base font-black leading-none">
                {step.pair !== null ? `${step.pair}º` : RHYTHM_HIT_SYMBOL[step.hit]}
              </span>
              <span className="mt-1 text-[9px] font-black uppercase tracking-wide">
                {step.pair !== null ? 'par' : step.hit === 'antecipacao' ? 'antec.' : step.hit}
              </span>
              <span className="text-[10px] font-bold opacity-80">{RHYTHM_COUNT[i]}</span>
            </div>
          ))}
        </div>
        {kind === 'levada' && (
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-bold text-slate-400">
            {(Object.keys(RHYTHM_HIT_LABEL) as RhythmHit[]).map((hit) => (
              <span key={hit}><span className="text-slate-200">{RHYTHM_HIT_SYMBOL[hit]}</span> {RHYTHM_HIT_LABEL[hit].split(' — ')[0]}</span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => (playing ? stop() : start())}
            className={`min-h-[52px] rounded-xl px-5 text-sm font-black ${playing ? 'bg-red-400 text-red-950' : 'bg-emerald-400 text-emerald-950'}`}>
            {playing ? '■ Parar' : kind === 'levada' ? '▶ Tocar a levada' : '▶ Tocar o ponteado'}
          </button>
          <button type="button" aria-pressed={metronome} onClick={() => setMetronome((v) => !v)}
            className={`min-h-[48px] rounded-xl px-3 text-xs font-black ${metronome ? 'bg-cyan-300 text-cyan-950' : 'border border-white/20 text-slate-200'}`}>
            {metronome ? '✓ Metrônomo nos tempos' : 'Metrônomo nos tempos'}
          </button>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`viola-bpm-${kind}`} className="text-xs font-black text-slate-200">
              Andamento: <span className="text-base text-white">{bpm} BPM</span>
              <span className="ml-1 font-bold text-slate-400">(faixa {pattern.bpmRange[0]}–{pattern.bpmRange[1]})</span>
            </label>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => setBpm((b) => clampViolaBpm(b - 4, pattern))}
                className="min-h-[40px] rounded-lg border border-white/20 px-3 text-xs font-black text-slate-100">−4</button>
              <button type="button" onClick={() => setBpm((b) => clampViolaBpm(b + 4, pattern))}
                className="min-h-[40px] rounded-lg border border-white/20 px-3 text-xs font-black text-slate-100">+4</button>
            </div>
          </div>
          <input id={`viola-bpm-${kind}`} type="range"
            min={pattern.bpmRange[0]} max={pattern.bpmRange[1]} step={1} value={bpm}
            onChange={(e) => setBpm(clampViolaBpm(Number(e.target.value), pattern))}
            className="mt-2 w-full accent-amber-400" />
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            Comece devagar até a mão não pensar. Contagem: 1 e + a · 2 e + a.
            Demonstração simplificada na grade de 8 — a levada completa de cada gênero se aprende ouvindo violeiro de verdade.
          </p>
        </div>
      </div>
    </LabShell>
  );
}

/* ---------------- modo harmonia e transposição ---------------- */

const FUNC_STYLE: Record<string, string> = {
  repouso: 'border-emerald-300/50 bg-emerald-400/10 text-emerald-100',
  caminho: 'border-amber-300/50 bg-amber-400/10 text-amber-100',
  'tensão': 'border-fuchsia-300/50 bg-fuchsia-400/10 text-fuchsia-100',
};

function HarmonyLab() {
  const [tuningId, setTuningId] = useState('cebolao-re');
  const tuning = tuningById(tuningId);
  const [semitones, setSemitones] = useState(0);
  const [selectedDegree, setSelectedDegree] = useState(0);
  const degrees = harmonyMap(tuning, semitones);
  const plan = transpositionPlan(semitones);
  const selected = degrees[selectedDegree] ?? degrees[0];

  const playDegree = (index: number) => {
    setSelectedDegree(index);
    degrees[index].notes.forEach((midi, i) => playPluck(midi, i * 0.16, 0.44));
    degrees[index].notes.forEach((midi) => playPluck(midi, 0.62, 0.34));
  };

  const playProgression = () => {
    // I – IV – V – I no tom escolhido: repouso, caminho, tensão, casa.
    [0, 3, 4, 0].forEach((degreeIndex, bar) => {
      degrees[degreeIndex].notes.forEach((midi, i) => playPluck(midi, bar * 0.85 + i * 0.05, 0.4));
    });
  };

  return (
    <LabShell
      title="Mapa harmônico por afinação e transposição simples"
      subtitle="O campo maior nasce da tônica de referência da afinação escolhida. Toque nos graus para ouvir, veja para onde cada um costuma andar e mova o desenho inteiro com capotraste.">
      <div className="space-y-3">
        <TuningChips label="Afinação" value={tuningId} onChange={(id) => { setTuningId(id); setSemitones(0); }} />
        <div className="rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-black text-slate-200">
              Tom: <span className="text-base text-white">{transposedKeyLabel(tuning, semitones)}</span>
              <span className="ml-1 font-bold text-slate-400">
                ({tuning.name} · referência {tuning.homeKeyLabel}
                {semitones !== 0 ? ` · ${semitones > 0 ? '+' : ''}${semitones} semitom(ns)` : ''})
              </span>
            </p>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => setSemitones((s) => Math.max(-5, s - 1))}
                className="min-h-[44px] rounded-lg border border-white/20 px-3 text-xs font-black text-slate-100">−1 semitom</button>
              <button type="button" onClick={() => setSemitones(0)}
                className="min-h-[44px] rounded-lg border border-white/20 px-3 text-xs font-black text-slate-100">tom da afinação</button>
              <button type="button" onClick={() => setSemitones((s) => Math.min(7, s + 1))}
                className="min-h-[44px] rounded-lg border border-white/20 px-3 text-xs font-black text-slate-100">+1 semitom</button>
            </div>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
            {plan.capoFret !== null && <strong className="text-amber-300">Capotraste na casa {plan.capoFret}. </strong>}
            {plan.advice}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {degrees.map((deg, i) => (
            <button key={deg.degree} type="button" onClick={() => playDegree(i)} aria-pressed={i === selectedDegree}
              className={`flex min-h-[76px] flex-col items-center justify-center rounded-xl border-2 px-2 transition-all ${FUNC_STYLE[deg.func]} ${i === selectedDegree
                ? 'ring-2 ring-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.5)]'
                : ''}`}>
              <span className="text-[11px] font-black uppercase tracking-wide opacity-80">grau {deg.degree} · {deg.func}</span>
              <span className="text-xl font-black leading-tight">{deg.symbol}</span>
              <span className="text-[10px] font-bold opacity-80">{deg.name}</span>
            </button>
          ))}
          <button type="button" onClick={playProgression}
            className="flex min-h-[76px] flex-col items-center justify-center rounded-xl bg-emerald-400 px-2 text-emerald-950">
            <span className="text-[11px] font-black uppercase tracking-wide">ouvir a estrada</span>
            <span className="text-lg font-black leading-tight">I – IV – V – I</span>
            <span className="text-[10px] font-bold opacity-80">repouso · caminho · tensão · casa</span>
          </button>
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          <strong className="text-white">{selected.degree} ({selected.symbol})</strong> costuma andar para{' '}
          {selected.goesTo.map((i) => `${degrees[i].degree} (${degrees[i].symbol})`).join(', ')}.
          Na {tuning.name}, os desenhos de I, IV e V você já montou no laboratório de acordes —
          aqui o mapa mostra a família inteira e o que acontece quando o tom se move.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- entrada com montagem preguiçosa ---------------- */

export function ViolaSectionLab({ courseId, sectionIndex }: { courseId: string; sectionIndex: number }) {
  const mode = violaLabMode(courseId, sectionIndex);
  const opening = violaSectionOpening(courseId, sectionIndex);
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

  if (courseId !== VIOLA_COURSE_ID || (!mode && !opening)) return null;
  return (
    <div ref={ref}>
      {opening && (
        <div className="mt-2 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-sm leading-relaxed text-slate-200">
          <strong className="text-amber-300">🎧 Comece ouvindo — </strong>{opening}
          <button type="button" onClick={() => { [...tuningById('cebolao-re').pairs].reverse().forEach((pair, i) => playPair(pair, i * 0.36, 0.48)); }}
            className="mt-3 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-emerald-400 px-4 text-base font-black text-emerald-950 active:bg-emerald-300">
            ▶ Ouvir agora
          </button>
        </div>
      )}
      {mode && (near
        ? (mode === 'mapa' ? <MapLab />
          : mode === 'afinacoes' ? <TuningsLab />
            : mode === 'afinar' ? <TuningEarLab />
              : mode === 'acordes' ? <ChordLab />
                : mode === 'ritmo' ? <RhythmLab kind="levada" />
                  : mode === 'ponteado' ? <RhythmLab kind="ponteado" />
                    : <HarmonyLab />)
        : <div className="mt-2 rounded-2xl border border-amber-400/20 bg-black/20 p-4 text-xs font-bold text-slate-400">🪕 Laboratório de viola caipira HENIZA EDUCA carregando…</div>)}
    </div>
  );
}
