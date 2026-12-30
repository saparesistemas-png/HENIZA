import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAJOR_FIELD,
  autoCorrelate,
  degreeChordName,
  degreeChordNotes,
  frequencyToNote,
  generateEarPhrase,
  median,
  midiToFrequency,
  noteLabel,
  pitchClassMatches,
  tuningVerdict,
  type DetectedNote,
} from '../services/musicEar';

/**
 * Laboratório de ouvido HENIZA Cult — "o curso escuta você".
 * Ouvir → Ver → Tocar → Nomear, rodando 100% no aparelho:
 * WebAudio toca a referência, o microfone (só com toque do aluno)
 * detecta a altura por autocorrelação e corrige nota a nota.
 * Nenhum áudio sai do navegador. Monta só perto da tela (performance).
 */

export type MusicLabMode = 'cantar' | 'mapa' | 'ouvido';

const TONICS = [
  { label: 'Dó', midi: 60 },
  { label: 'Sol', midi: 67 },
  { label: 'Ré', midi: 62 },
  { label: 'Fá', midi: 65 },
  { label: 'Lá', midi: 69 },
];

/** Abertura ouvir→ver→tocar→nomear por seção (inversão HENIZA da ordem
 *  do mercado: som primeiro, nome depois). Chave: `${courseId}:${mi}`. */
const SECTION_OPENINGS: Record<string, string> = {
  'teoria-musical-cult-do-som-ao-arranjo:0': 'Antes de ler: cante uma nota longa e ouça ela mudar só de volume, depois só de timbre. O nome das quatro qualidades vem depois do som.',
  'teoria-musical-cult-do-som-ao-arranjo:1': 'Antes de contar: palmeie junto com uma música brasileira que você ama e ache o tempo forte com o corpo. O desenho do compasso vem depois do balanço.',
  'teoria-musical-cult-do-som-ao-arranjo:2': 'Antes de nomear: ouça duas notas no laboratório abaixo, cante a distância de volta e deixe o curso escutar você. O nome do intervalo entra por último.',
  'teoria-musical-cult-do-som-ao-arranjo:3': 'Antes do mapa: cante a escala maior subindo e descendo e sinta onde ela pede repouso. O padrão de tons e semitons só nomeia o que o ouvido já fez.',
  'teoria-musical-cult-do-som-ao-arranjo:4': 'Antes da tabela: toque os graus no mapa harmônico vivo abaixo e ouça quem repousa, quem caminha e quem tensiona. O algarismo romano vem depois da função ouvida.',
  'teoria-musical-cult-do-som-ao-arranjo:5': 'Antes da regra: ouça um V pedir o I e sinta a tensão resolver no corpo. Cadência é o nome que damos a esse alívio depois que ele acontece.',
  'teoria-musical-cult-do-som-ao-arranjo:6': 'Antes do desenho: cante uma frase curta inventada agora, sem pensar em nota. O contorno que você desenhou no ar é a teoria desta seção.',
  'teoria-musical-cult-do-som-ao-arranjo:7': 'Antes do papel: cante de ouvido uma melodia conhecida e só então procure onde ela mora na pauta. Leitura registra o que o ouvido já sabe.',
  'teoria-musical-cult-do-som-ao-arranjo:8': 'Antes do ditado escrito: tire a frase em fatias no laboratório abaixo, cantando de volta nota a nota. Escrever é só guardar o que o ouvido já tirou.',
  'teoria-musical-cult-do-som-ao-arranjo:9': 'Antes da ficha: ouça a levada e a harmonia de um samba e de uma bossa e diga o que muda no corpo. O nome do gênero vem depois do sotaque ouvido.',
  'musica-cult-da-ideia-ao-lancamento:0': 'Antes da técnica: grave no celular a primeira ideia que vier, cantarolando sem julgar. A semente nasce do som, não do plano.',
  'musica-cult-da-ideia-ao-lancamento:1': 'Antes da teoria da canção: toque os graus no mapa harmônico vivo e cante uma melodia por cima. Harmonia boa é a que a voz aprova primeiro.',
  'musica-cult-da-ideia-ao-lancamento:2': 'Antes da métrica: fale o hook em voz alta no ritmo da música e ouça onde a palavra tropeça. A contagem só confirma o que a boca já sentiu.',
  'musica-cult-da-ideia-ao-lancamento:3': 'Antes do diagrama: ouça uma música sua favorita marcando com a mão onde a energia sobe. Verso e refrão são nomes para essa subida.',
  'musica-cult-da-ideia-ao-lancamento:4': 'Antes do arranjo: ouça a banda entrar instrumento por instrumento numa gravação que você ama. Humanizar é imitar essa conversa.',
  'musica-cult-da-ideia-ao-lancamento:5': 'Antes de gravar: cante a nota de referência do laboratório abaixo e deixe o curso escutar sua afinação. Interpretação começa com ouvido honesto.',
  'musica-cult-da-ideia-ao-lancamento:6': 'Antes de pedir à ferramenta: cante ou toque o que você quer ouvir. Quem dirige sabe o som antes de apertar o botão.',
  'musica-cult-da-ideia-ao-lancamento:7': 'Antes do plugin: ouça sua mix em volume baixo e aponte o que some. Mix é decisão de ouvido, o medidor só confirma.',
  'musica-cult-da-ideia-ao-lancamento:8': 'Antes do papel: ouça sua música como se fosse de outro e anote o que é seu nela. Direito protege a obra que o ouvido reconhece.',
  'musica-cult-da-ideia-ao-lancamento:9': 'Antes do preço: cante sua música para alguém e observe onde a pessoa reage. Audiência nasce dessa reação, não da tabela.',
};

const LAB_BY_SECTION: Record<string, MusicLabMode> = {
  'teoria-musical-cult-do-som-ao-arranjo:2': 'cantar',
  'teoria-musical-cult-do-som-ao-arranjo:4': 'mapa',
  'teoria-musical-cult-do-som-ao-arranjo:8': 'ouvido',
  'musica-cult-da-ideia-ao-lancamento:1': 'mapa',
  'musica-cult-da-ideia-ao-lancamento:5': 'cantar',
};

export function musicSectionOpening(courseId: string, sectionIndex: number): string | null {
  return SECTION_OPENINGS[`${courseId}:${sectionIndex}`] ?? null;
}

export function musicLabMode(courseId: string, sectionIndex: number): MusicLabMode | null {
  return LAB_BY_SECTION[`${courseId}:${sectionIndex}`] ?? null;
}

/* ---------------- áudio compartilhado (um contexto só) ---------------- */

let sharedCtx: AudioContext | null = null;
function audioCtx(): AudioContext {
  if (!sharedCtx) sharedCtx = new AudioContext();
  if (sharedCtx.state === 'suspended') void sharedCtx.resume();
  return sharedCtx;
}

function playTone(midi: number, when = 0, duration = 1.1, gainPeak = 0.22) {
  const ctx = audioCtx();
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = midiToFrequency(midi);
  osc2.type = 'sine';
  osc2.frequency.value = midiToFrequency(midi) * 2;
  const gain2 = ctx.createGain();
  gain2.gain.value = 0.35;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc2.connect(gain2).connect(gain);
  osc.start(start);
  osc2.start(start);
  osc.stop(start + duration + 0.05);
  osc2.stop(start + duration + 0.05);
}

function playChord(notes: number[], arpeggio = false) {
  notes.forEach((n, i) => playTone(n, arpeggio ? i * 0.22 : 0, arpeggio ? 1.2 : 1.6, 0.16));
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
      setError('Microfone não liberado. Permita o acesso no navegador para o curso escutar você — ou use os botões de resposta abaixo.');
      setListening(false);
    }
  }, []);

  useEffect(() => stop, [stop]);
  return { listening, detected, error, start, stop };
}

/* ---------------- peças visuais ---------------- */

function LabShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mt-2 overflow-hidden rounded-2xl border border-fuchsia-400/30 bg-gradient-to-br from-[#06231d] via-[#04150f] to-[#1c0a1e] p-3.5 sm:p-4">
      <p className="text-[11px] font-black uppercase tracking-widest text-fuchsia-300">
        🎧 Laboratório HENIZA Cult · o curso escuta você
      </p>
      <p className="mt-1 text-base font-black text-white">{title}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{subtitle}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function TonicPicker({ tonic, setTonic }: { tonic: number; setTonic: (m: number) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Tom:</span>
      {TONICS.map((t) => (
        <button key={t.midi} type="button" onClick={() => setTonic(t.midi)}
          className={`min-h-[36px] rounded-lg px-3 text-xs font-black ${tonic === t.midi ? 'bg-emerald-400 text-emerald-950' : 'border border-white/20 text-slate-200'}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

function PitchMeter({ detected, targetMidi }: { detected: DetectedNote | null; targetMidi: number }) {
  const diff = detected ? (detected.midi - targetMidi) * 100 + detected.cents : 0;
  const clamped = Math.max(-100, Math.min(100, diff));
  const verdict = detected && pitchClassMatches(detected.midi, targetMidi)
    ? tuningVerdict(detected.cents)
    : null;
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-bold text-slate-300">
          Você está cantando: <strong className="text-lg text-white">{detected ? `${detected.name}${detected.octave}` : '—'}</strong>
        </span>
        <span className={`text-xs font-black ${verdict === 'afinado' ? 'text-emerald-300' : verdict ? 'text-amber-300' : 'text-slate-400'}`}>
          {verdict === 'afinado' ? '✓ afinado' : verdict === 'alto' ? '↑ um pouco alto' : verdict === 'baixo' ? '↓ um pouco baixo' : detected ? 'outra nota' : 'cante ou toque…'}
        </span>
      </div>
      <div className="relative mt-2 h-2.5 rounded-full bg-white/10">
        <div className="absolute left-1/2 top-[-3px] h-4 w-0.5 bg-emerald-300" />
        {detected && (
          <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_12px_#22d3ee] transition-all duration-100"
            style={{ left: `${50 + clamped / 2}%` }} />
        )}
      </div>
      <p className="mt-1 flex justify-between text-[10px] text-slate-500"><span>baixo</span><span>alvo {noteLabel(targetMidi)}</span><span>alto</span></p>
    </div>
  );
}

/* ---------------- modo cantar (ouvir-ver-tocar) ---------------- */

const INTERVALS = [
  { label: 'Terça menor', semitones: 3 },
  { label: 'Terça maior', semitones: 4 },
  { label: 'Quarta justa', semitones: 5 },
  { label: 'Quinta justa', semitones: 7 },
  { label: 'Oitava', semitones: 12 },
];

function SingLab() {
  const [tonic, setTonic] = useState(60);
  const [interval, setInterval] = useState(INTERVALS[1]);
  const [hits, setHits] = useState(0);
  const mic = usePitchListener();
  const target = tonic + interval.semitones;
  const onTarget = mic.detected !== null
    && pitchClassMatches(mic.detected.midi, target)
    && tuningVerdict(mic.detected.cents) === 'afinado';
  const hitRef = useRef(false);
  useEffect(() => {
    if (onTarget && !hitRef.current) { hitRef.current = true; setHits((h) => h + 1); }
    if (!onTarget) hitRef.current = false;
  }, [onTarget]);

  return (
    <LabShell title="Ouvir → Ver → Tocar: cante o intervalo"
      subtitle="Ouça a tônica e a nota-alvo, cante de volta e o AVA mostra sua nota e corrige a afinação na hora. O áudio é analisado só no seu aparelho — nada é enviado.">
      <div className="space-y-3">
        <TonicPicker tonic={tonic} setTonic={setTonic} />
        <div className="flex flex-wrap gap-1.5">
          {INTERVALS.map((iv) => (
            <button key={iv.label} type="button" onClick={() => setInterval(iv)}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-black ${interval.label === iv.label ? 'bg-fuchsia-400 text-fuchsia-950' : 'border border-white/20 text-slate-200'}`}>
              {iv.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { playTone(tonic); playTone(target, 0.65); }}
            className="min-h-[44px] rounded-xl bg-emerald-400 px-4 text-sm font-black text-emerald-950">
            ▶ Ouvir {noteLabel(tonic)} → {noteLabel(target)}
          </button>
          <button type="button" onClick={() => (mic.listening ? mic.stop() : void mic.start())}
            className={`min-h-[44px] rounded-xl px-4 text-sm font-black ${mic.listening ? 'bg-red-400 text-red-950' : 'bg-cyan-300 text-cyan-950'}`}>
            {mic.listening ? '■ Parar de escutar' : '🎤 Cante: o curso escuta'}
          </button>
          {hits > 0 && <span className="self-center text-xs font-black text-emerald-300">✓ {hits}× afinado</span>}
        </div>
        {mic.error && <p className="text-xs font-bold text-amber-200">{mic.error}</p>}
        {mic.listening && <PitchMeter detected={mic.detected} targetMidi={target} />}
        <p className="text-[11px] leading-relaxed text-slate-400">
          Nomear por último: você acabou de cantar uma <strong className="text-slate-200">{interval.label.toLowerCase()}</strong> a partir de {noteLabel(tonic)}.
          Sem microfone? Cante junto com a referência e confira pelo ouvido — a correção automática precisa do microfone liberado.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- modo mapa harmônico vivo ---------------- */

const FUNC_STYLE: Record<string, string> = {
  repouso: 'border-emerald-300/60 text-emerald-200',
  caminho: 'border-amber-300/60 text-amber-200',
  'tensão': 'border-fuchsia-300/70 text-fuchsia-200',
};

function HarmonicMapLab() {
  const [tonic, setTonic] = useState(60);
  const [active, setActive] = useState(0);
  const [path, setPath] = useState<number[]>([0]);
  const deg = MAJOR_FIELD[active];

  const tap = (i: number) => {
    setActive(i);
    setPath((p) => [...p.slice(-7), i]);
    playChord(degreeChordNotes(tonic, i));
  };

  return (
    <LabShell title="Mapa harmônico vivo: o H vira mapa"
      subtitle="Toque um grau para ouvir o acorde. Os caminhos acesos são para onde ele costuma andar — ouça a tensão e a resolução antes de ler o nome.">
      <div className="space-y-3">
        <TonicPicker tonic={tonic} setTonic={(m) => { setTonic(m); setPath([0]); setActive(0); }} />
        <div className="grid grid-cols-7 gap-1.5">
          {MAJOR_FIELD.map((d, i) => {
            const isActive = i === active;
            const isNext = deg.goesTo.includes(i);
            return (
              <button key={d.degree} type="button" onClick={() => tap(i)}
                className={`flex min-h-[64px] flex-col items-center justify-center rounded-xl border-2 px-1 transition-all ${isActive
                  ? 'border-cyan-300 bg-cyan-300/20 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
                  : isNext
                    ? `${FUNC_STYLE[d.func]} bg-white/10 shadow-[0_0_10px_rgba(232,121,249,0.35)]`
                    : 'border-white/15 text-slate-400'}`}>
                <span className="text-sm font-black text-white">{d.degree}</span>
                <span className="text-[11px] font-bold">{degreeChordName(tonic, i)}</span>
                <span className="text-[9px] uppercase tracking-wide opacity-80">{d.func}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          Você está no <strong className="text-white">{deg.degree} ({degreeChordName(tonic, active)})</strong> — função de <strong className="text-white">{deg.func}</strong>.
          {deg.func === 'tensão' ? ' Ele pede resolução: siga um caminho aceso e ouça o alívio.' : deg.func === 'caminho' ? ' Ele afasta de casa e prepara a tensão.' : ' É lugar de repouso: a música respira aqui.'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => path.forEach((i, k) => degreeChordNotes(tonic, i).forEach((n) => playTone(n, k * 0.85, 1.4, 0.15)))}
            className="min-h-[44px] rounded-xl bg-emerald-400 px-4 text-sm font-black text-emerald-950">
            ▶ Ouvir seu caminho
          </button>
          <span className="text-xs font-bold text-slate-300">{path.map((i) => MAJOR_FIELD[i].degree).join(' → ')}</span>
          <button type="button" onClick={() => { setPath([0]); setActive(0); }}
            className="min-h-[36px] rounded-lg border border-white/20 px-3 text-xs font-black text-slate-200">Recomeçar no I</button>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          Experimente I → vi → IV → V, a progressão de metade do pop e do louvor, e depois ii → V → I, a assinatura da bossa. Nomear por último: função é o que você acabou de ouvir.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- modo tirar de ouvido em fatias ---------------- */

function EarSliceLab() {
  const [tonic, setTonic] = useState(60);
  const [level, setLevel] = useState(3); // notas por frase
  const [phrase, setPhrase] = useState<number[] | null>(null);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [feedback, setFeedback] = useState('');
  const mic = usePitchListener();
  const target = phrase ? phrase[step] : tonic;

  const newPhrase = useCallback(() => {
    const p = generateEarPhrase(tonic, level);
    setPhrase(p.notes);
    setStep(0);
    setFeedback('Ouça a frase inteira, depois cante nota a nota de volta.');
    p.notes.forEach((n, i) => playTone(n, i * 0.55, 0.9));
  }, [tonic, level]);

  const replay = () => phrase?.forEach((n, i) => playTone(n, i * 0.55, 0.9));

  const answer = useCallback((midi: number, via: string) => {
    if (!phrase || step >= phrase.length) return;
    const ok = pitchClassMatches(midi, phrase[step]);
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }));
    if (ok) {
      const next = step + 1;
      setStep(next);
      setFeedback(next >= phrase.length
        ? `✓ Frase tirada de ouvido${via}! ${level < 5 ? 'Suba o nível ou peça outra frase.' : 'Nível máximo dominado.'}`
        : `✓ Nota ${step + 1} certa. Cante a próxima.`);
    } else {
      setFeedback(`✗ Essa foi ${noteLabel(midi)}; a nota da frase é outra. Ouça de novo e tente cantar antes de responder.`);
    }
  }, [phrase, step, level]);

  // Resposta cantada: nota estável e afinada conta como resposta.
  const sungRef = useRef<number | null>(null);
  useEffect(() => {
    if (!mic.listening || !phrase || step >= phrase.length) return;
    const d = mic.detected;
    if (d && tuningVerdict(d.cents) === 'afinado' && sungRef.current !== d.midi) {
      sungRef.current = d.midi;
      answer(d.midi, ' cantando');
    }
    if (!d) sungRef.current = null;
  }, [mic.detected, mic.listening, phrase, step, answer]);

  const scaleKeys = [0, 2, 4, 5, 7, 9, 11, 12].map((s) => tonic + s);

  return (
    <LabShell title="Tirar de ouvido em fatias"
      subtitle="Frase curta sobre o centro tonal: ouça, cante de volta nota a nota e o curso corrige. Sem microfone, responda tocando nas teclas da escala.">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <TonicPicker tonic={tonic} setTonic={(m) => { setTonic(m); setPhrase(null); }} />
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Notas:</span>
            {[2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => { setLevel(n); setPhrase(null); }}
                className={`min-h-[36px] w-9 rounded-lg text-xs font-black ${level === n ? 'bg-fuchsia-400 text-fuchsia-950' : 'border border-white/20 text-slate-200'}`}>{n}</button>
            ))}
          </div>
          {score.total > 0 && (
            <span className="text-xs font-black text-emerald-300">{score.right}/{score.total} acertos</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={newPhrase}
            className="min-h-[44px] rounded-xl bg-emerald-400 px-4 text-sm font-black text-emerald-950">
            ▶ {phrase ? 'Nova frase' : 'Ouvir a frase'}
          </button>
          {phrase && (
            <button type="button" onClick={replay}
              className="min-h-[44px] rounded-xl border border-white/25 px-4 text-sm font-black text-slate-100">↻ Ouvir de novo</button>
          )}
          <button type="button" onClick={() => (mic.listening ? mic.stop() : void mic.start())}
            className={`min-h-[44px] rounded-xl px-4 text-sm font-black ${mic.listening ? 'bg-red-400 text-red-950' : 'bg-cyan-300 text-cyan-950'}`}>
            {mic.listening ? '■ Parar de escutar' : '🎤 Responder cantando'}
          </button>
        </div>
        {mic.error && <p className="text-xs font-bold text-amber-200">{mic.error}</p>}
        {phrase && (
          <>
            <div className="flex gap-1.5" aria-label="Progresso da frase">
              {phrase.map((n, i) => (
                <span key={i} className={`flex h-9 flex-1 items-center justify-center rounded-lg text-xs font-black ${i < step ? 'bg-emerald-400 text-emerald-950' : i === step ? 'border-2 border-cyan-300 text-cyan-200' : 'border border-white/15 text-slate-500'}`}>
                  {i < step ? noteLabel(n) : i === step ? '?' : '·'}
                </span>
              ))}
            </div>
            {mic.listening && step < phrase.length && <PitchMeter detected={mic.detected} targetMidi={target} />}
            <div className="grid grid-cols-8 gap-1.5">
              {scaleKeys.map((m) => (
                <button key={m} type="button" onClick={() => { playTone(m, 0, 0.8); answer(m, ''); }}
                  className="min-h-[48px] rounded-lg border border-white/20 bg-white/5 text-xs font-black text-slate-100 active:bg-cyan-300/30">
                  {noteLabel(m)}
                </button>
              ))}
            </div>
          </>
        )}
        {feedback && <p className="text-xs font-bold leading-relaxed text-slate-200">{feedback}</p>}
        <p className="text-[11px] leading-relaxed text-slate-400">
          Método HENIZA: fatias curtas, centro tonal claro e resposta cantada — 5 a 10 minutos por dia treinam mais que uma sessão longa por semana.
        </p>
      </div>
    </LabShell>
  );
}

/* ---------------- entrada com montagem preguiçosa ---------------- */

export function MusicSectionLab({ courseId, sectionIndex }: { courseId: string; sectionIndex: number }) {
  const mode = musicLabMode(courseId, sectionIndex);
  const opening = musicSectionOpening(courseId, sectionIndex);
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
        <div className="mt-2 rounded-xl border border-fuchsia-400/30 bg-fuchsia-400/5 p-3 text-sm leading-relaxed text-slate-200">
          <strong className="text-fuchsia-300">🎧 Comece ouvindo — </strong>{opening}
          <button type="button" onClick={() => { [60, 64, 67, 72, 67, 64, 60].forEach((n, i) => playTone(n, i * 0.42, 1.1)); }}
            className="mt-3 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-emerald-400 px-4 text-base font-black text-emerald-950 active:bg-emerald-300">
            ▶ Ouvir agora
          </button>
        </div>
      )}
      {mode && (near
        ? (mode === 'cantar' ? <SingLab /> : mode === 'mapa' ? <HarmonicMapLab /> : <EarSliceLab />)
        : <div className="mt-2 rounded-2xl border border-fuchsia-400/20 bg-black/20 p-4 text-xs font-bold text-slate-400">🎧 Laboratório de ouvido HENIZA Cult carregando…</div>)}
    </div>
  );
}
