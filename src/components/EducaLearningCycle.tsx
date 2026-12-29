import React, { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, CalendarClock, Headphones, Route, Square, ClipboardCheck } from 'lucide-react';

/**
 * Ciclo de aprendizagem da HENIZA EDUCA (auditoria dos doutores, Fase 1):
 * prática com evidência estruturada + rubrica, revisão espaçada 3/10/30,
 * trilhas por cargo, diagnóstico inicial e áudio das lições (TTS do
 * navegador, custo zero). Registros ficam no aparelho do aluno nesta
 * versão; a prática evidenciada aqui é autoavaliação com rubrica e
 * valores medidos — não substitui avaliação supervisionada.
 */

export type PracticeRecord = {
  lessonId: string;
  measured: string;
  conclusion: string;
  rubric: boolean[];
  at: number;
};

const PRACTICE_KEY = 'heniza_educa_pratica_evidenciada_v1';
const REVIEW_KEY = 'heniza_educa_revisao_espacada_v1';
const TRACK_KEY = 'heniza_educa_trilha_cargo_v1';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* */ }
}

export const RUBRIC = [
  'Segui a regra de parada e a segurança da lição',
  'Medi/testei antes de condenar qualquer peça',
  'Registrei o valor medido e a condição do teste',
  'A conclusão combina com a medição, sem palpite',
  'Deixei o carro/bancada como encontrei e avisei o responsável',
];
export const RUBRIC_GERAL = [
  'Segui a segurança e os cuidados da lição',
  'Pratiquei antes de concluir, sem pular a etapa',
  'Registrei o resultado e a condição da prática',
  'A conclusão combina com o resultado, sem palpite',
  'Deixei o material/espaço como encontrei',
];

/** Entrega estruturada da prática de uma lição, com rubrica. */
export function PracticeEvidence({ lessonId, practice, practiceMinutes, workshop = false }: {
  lessonId: string; practice: string; practiceMinutes: number; workshop?: boolean;
}) {
  const rubricItems = workshop ? RUBRIC : RUBRIC_GERAL;
  const [records, setRecords] = useState<Record<string, PracticeRecord>>(() => load(PRACTICE_KEY, {}));
  const existing = records[lessonId];
  const [measured, setMeasured] = useState(existing?.measured || '');
  const [conclusion, setConclusion] = useState(existing?.conclusion || '');
  const [rubric, setRubric] = useState<boolean[]>(existing?.rubric || rubricItems.map(() => false));
  const [savedAt, setSavedAt] = useState(existing?.at || 0);
  const complete = measured.trim().length >= 3 && conclusion.trim().length >= 10 && rubric.every(Boolean);

  const submit = () => {
    if (!complete) return;
    const next = { ...records, [lessonId]: { lessonId, measured: measured.trim(), conclusion: conclusion.trim(), rubric, at: Date.now() } };
    setRecords(next); save(PRACTICE_KEY, next); setSavedAt(next[lessonId].at);
  };

  return (
    <div className="rounded-xl border border-tech-destaque/40 bg-tech-destaque/5 p-3.5">
      <p className="flex items-center gap-2 text-sm font-black text-white">
        <ClipboardCheck className="h-4 w-4 text-tech-destaque" />
        Prática com evidência ({practiceMinutes} min)
      </p>
      <p className="mt-1 text-sm leading-relaxed text-slate-200">{practice}</p>
      <label className="mt-3 block text-xs font-bold text-slate-300">
        Valor medido / resultado do teste (com unidade e condição)
        <input value={measured} onChange={(e) => setMeasured(e.target.value)}
          placeholder={workshop ? 'Ex.: queda no positivo 0,18 V com partida acionada' : 'Ex.: resultado obtido, com condição da prática'}
          className="mt-1 min-h-[44px] w-full rounded-lg border border-tech-borda bg-tech-fundo px-3 py-2 text-sm text-white" />
      </label>
      <label className="mt-2 block text-xs font-bold text-slate-300">
        Sua conclusão e próximo passo
        <textarea value={conclusion} onChange={(e) => setConclusion(e.target.value)} rows={2}
          placeholder="O que a medição prova e o que você faria a seguir"
          className="mt-1 w-full rounded-lg border border-tech-borda bg-tech-fundo px-3 py-2 text-sm text-white" />
      </label>
      <fieldset className="mt-2">
        <legend className="text-xs font-bold text-slate-300">Rubrica — confira antes de entregar</legend>
        <div className="mt-1.5 space-y-1.5">
          {rubricItems.map((item, i) => (
            <label key={item} className="flex min-h-[36px] cursor-pointer items-center gap-2.5 rounded-lg border border-tech-borda bg-tech-fundo/60 px-3 py-2 text-sm text-slate-200">
              <input type="checkbox" checked={rubric[i]}
                onChange={(e) => setRubric(rubric.map((v, j) => (j === i ? e.target.checked : v)))} />
              {item}
            </label>
          ))}
        </div>
      </fieldset>
      <button type="button" disabled={!complete} onClick={submit}
        className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-tech-destaque px-4 py-2.5 text-xs font-black text-tech-fundo disabled:opacity-50">
        {savedAt ? 'Atualizar evidência da prática' : 'Entregar evidência da prática'}
      </button>
      {savedAt > 0 && (
        <p role="status" className="mt-2 text-sm font-semibold text-tech-destaque">
          Evidência registrada neste aparelho em {new Date(savedAt).toLocaleString('pt-BR')}.
          Sem foto de placa/cliente: valor medido e conclusão bastam nesta etapa.
        </p>
      )}
      {!complete && (
        <p className="mt-2 text-xs text-slate-400">
          Para entregar: valor medido, conclusão e todos os itens da rubrica conferidos.
        </p>
      )}
    </div>
  );
}

type ReviewState = Record<string, { stage: number; dueAt: number; doneAt?: number }>;
const REVIEW_DAYS = [3, 10, 30];

/** Agenda revisão espaçada de uma seção concluída (3/10/30 dias). */
export function scheduleReview(sectionKey: string) {
  const all = load<ReviewState>(REVIEW_KEY, {});
  if (!all[sectionKey]) {
    all[sectionKey] = { stage: 0, dueAt: Date.now() + REVIEW_DAYS[0] * 86400000 };
    save(REVIEW_KEY, all);
  }
}

export function SpacedReview({ sections, onReview }: {
  sections: { key: string; title: string }[];
  onReview: (sectionKey: string) => void;
}) {
  const [state, setState] = useState<ReviewState>(() => load(REVIEW_KEY, {}));
  const due = sections.filter((s) => state[s.key] && state[s.key].dueAt <= Date.now());
  const upcoming = sections.filter((s) => state[s.key] && state[s.key].dueAt > Date.now());
  if (!due.length && !upcoming.length) return null;
  const markDone = (key: string) => {
    const cur = state[key];
    const nextStage = cur.stage + 1;
    const next = { ...state };
    if (nextStage >= REVIEW_DAYS.length) delete next[key];
    else next[key] = { stage: nextStage, dueAt: Date.now() + REVIEW_DAYS[nextStage] * 86400000, doneAt: Date.now() };
    setState(next); save(REVIEW_KEY, next);
  };
  return (
    <div className="rounded-2xl border border-tech-borda bg-tech-fundo/60 p-4">
      <p className="flex items-center gap-2 text-sm font-black text-white">
        <CalendarClock className="h-4 w-4 text-tech-destaque" /> Revisão espaçada (3 · 10 · 30 dias)
      </p>
      {due.map((s) => (
        <div key={s.key} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-3">
          <span className="text-sm font-semibold text-slate-100">Revisar hoje: {s.title}</span>
          <span className="flex gap-2">
            <button type="button" onClick={() => onReview(s.key)}
              className="min-h-[44px] rounded-lg border border-tech-destaque/40 px-3 py-2 text-xs font-black text-tech-destaque">
              Abrir seção
            </button>
            <button type="button" onClick={() => markDone(s.key)}
              className="min-h-[44px] rounded-lg bg-tech-destaque px-3 py-2 text-xs font-black text-tech-fundo">
              Revisei
            </button>
          </span>
        </div>
      ))}
      {upcoming.length > 0 && (
        <p className="mt-2 text-xs text-slate-400">
          Próximas revisões: {upcoming.map((s) => `${s.title} em ${new Date(state[s.key].dueAt).toLocaleDateString('pt-BR')}`).join(' · ')}
        </p>
      )}
    </div>
  );
}

export type CargoTrack = 'recepcao' | 'oficina' | 'gestao' | 'completa';
export const CARGO_TRACKS: { id: CargoTrack; label: string; hint: string }[] = [
  { id: 'recepcao', label: 'Recepção / Consultor', hint: 'Entrada, triagem, aprovação, entrega e comercial' },
  { id: 'oficina', label: 'OficIA | Mecânica - Elétrica & Tecnologias aplicadas', hint: 'Só a parte técnica · R$ 97 para os primeiros 100' },
  { id: 'gestao', label: 'OficIA | Gestão & Operação — sem a parte técnica', hint: 'Recepção, finanças e gestão · promocional R$ 97' },
  { id: 'completa', label: 'OficIA | Gestão & Operação', hint: 'Completa · promocional R$ 179 (regular R$ 259)' },
];

/** Seções recomendadas por cargo (índices das seções do curso completo). */
export const TRACK_SECTIONS: Record<CargoTrack, number[] | null> = {
  recepcao: [0, 1, 9, 10, 12, 13, 15],
  oficina: [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 16, 17],
  gestao: [0, 9, 10, 11, 12, 14, 15, 17],
  completa: null,
};

export function CargoTrackPicker({ value, onChange }: {
  value: CargoTrack; onChange: (t: CargoTrack) => void;
}) {
  return (
    <div className="rounded-2xl border border-tech-borda bg-tech-fundo/60 p-4">
      <p className="flex items-center gap-2 text-sm font-black text-white">
        <Route className="h-4 w-4 text-tech-destaque" /> Sua trilha por cargo
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">
        A trilha destaca as seções do seu cargo dentro do que seu acesso inclui.
        Cada opção tem certificado próprio, só do que foi cursado nela.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {CARGO_TRACKS.map((t) => (
          <button key={t.id} type="button" aria-pressed={value === t.id}
            onClick={() => { save(TRACK_KEY, t.id); onChange(t.id); }}
            className={`min-h-[52px] rounded-xl border px-3.5 py-2.5 text-left ${value === t.id ? 'border-tech-destaque bg-tech-destaque/10' : 'border-tech-borda bg-tech-cartao'}`}>
            <span className="block text-sm font-black text-white">{t.label}</span>
            <span className="block text-xs text-slate-400">{t.hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function loadCargoTrack(): CargoTrack {
  const t = load<string>(TRACK_KEY, 'completa');
  return (['recepcao', 'oficina', 'gestao', 'completa'].includes(t) ? t : 'completa') as CargoTrack;
}

/** Diagnóstico inicial rápido: 5 perguntas que recomendam a trilha. */
const DIAGNOSTIC: { q: string; options: { label: string; track: CargoTrack }[] }[] = [
  { q: 'No seu dia, onde você passa mais tempo?', options: [
    { label: 'Recebendo cliente e carro', track: 'recepcao' },
    { label: 'Na bancada/elevador', track: 'oficina' },
    { label: 'Cuidando de preço, caixa e equipe', track: 'gestao' },
    { label: 'Um pouco de tudo', track: 'completa' } ] },
  { q: 'O que mais te trava hoje?', options: [
    { label: 'Cliente que não aprova orçamento', track: 'recepcao' },
    { label: 'Defeito que volta / diagnóstico incerto', track: 'oficina' },
    { label: 'Agenda cheia e caixa apertado', track: 'gestao' },
    { label: 'Quero o método inteiro', track: 'completa' } ] },
];

export function InitialDiagnostic({ onPick }: { onPick: (t: CargoTrack) => void }) {
  const [answers, setAnswers] = useState<CargoTrack[]>([]);
  const done = answers.length >= DIAGNOSTIC.length;
  const recommendation = useMemo<CargoTrack>(() => {
    if (!done) return 'completa';
    const counts = new Map<CargoTrack, number>();
    answers.forEach((a) => counts.set(a, (counts.get(a) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  }, [answers, done]);
  if (done) {
    return (
      <div className="rounded-2xl border border-tech-destaque/40 bg-tech-destaque/5 p-4">
        <p className="flex items-center gap-2 text-sm font-black text-white">
          <BookOpenCheck className="h-4 w-4 text-tech-destaque" /> Diagnóstico inicial
        </p>
        <p className="mt-1 text-sm text-slate-200">
          Recomendação: <strong className="text-white">{CARGO_TRACKS.find((t) => t.id === recommendation)?.label}</strong>.
          É recomendação, não dispensa: o certificado pede o curso completo.
        </p>
        <button type="button" onClick={() => { save(TRACK_KEY, recommendation); onPick(recommendation); }}
          className="mt-3 min-h-[44px] rounded-xl bg-tech-destaque px-4 py-2.5 text-xs font-black text-tech-fundo">
          Usar esta trilha
        </button>
      </div>
    );
  }
  const current = DIAGNOSTIC[answers.length];
  return (
    <div className="rounded-2xl border border-tech-borda bg-tech-fundo/60 p-4">
      <p className="flex items-center gap-2 text-sm font-black text-white">
        <BookOpenCheck className="h-4 w-4 text-tech-destaque" /> Diagnóstico inicial ({answers.length + 1}/{DIAGNOSTIC.length})
      </p>
      <p className="mt-2 text-sm font-semibold text-slate-100">{current.q}</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {current.options.map((o) => (
          <button key={o.label} type="button" onClick={() => setAnswers([...answers, o.track])}
            className="min-h-[44px] rounded-lg border border-tech-borda bg-tech-cartao px-3.5 py-2.5 text-left text-sm font-semibold text-slate-200">
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Áudio da lição com a voz do navegador (TTS), custo zero. */
export function LessonAudio({ title, paragraphs }: { title: string; paragraphs: string[] }) {
  const [speaking, setSpeaking] = useState(false);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  useEffect(() => () => { if (supported) window.speechSynthesis.cancel(); }, [supported]);
  if (!supported) return null;
  const toggle = () => {
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const utter = new SpeechSynthesisUtterance([title, ...paragraphs].join('. '));
    utter.lang = 'pt-BR';
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    setSpeaking(true);
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={speaking}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-destaque/40 px-4 py-2.5 text-xs font-black text-tech-destaque">
      {speaking ? <Square className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
      {speaking ? 'Parar áudio' : 'Ouvir a lição'}
    </button>
  );
}
