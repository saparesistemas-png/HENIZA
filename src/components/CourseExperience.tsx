import React, { useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Download, Lock, Printer, RotateCcw, Trophy, XCircle } from 'lucide-react';
import {
  startCourseExam, submitCourseExam,
  type CourseCertificate, type ExamAttempt, type ExamQuestionPublic, type FreeCourse,
} from '../services/platform';
import { COURSE_SCENES, sceneForCourse } from './courseScenes';
import { buildApostilaPdf, buildCertificatePdf, downloadPdf } from '../services/coursePdf';

/**
 * Experiência do curso livre: diagrama interativo esquemático (SVG
 * leve, gira/aproxima e toca nas peças), apostila em PDF, avaliações
 * de seção/final com nota mínima 60 e certificado imprimível.
 */

export function InteractiveDiagram({ courseId }: { courseId: string }) {
  const scene = COURSE_SCENES[sceneForCourse(courseId)];
  const [selected, setSelected] = useState(0);
  const [view, setView] = useState<'frente' | 'lado' | 'topo'>('lado');
  const [rotate, setRotate] = useState(0);
  const [zoom, setZoom] = useState(1);
  if (!scene) return null;
  const part = scene.parts[selected];
  const viewScale = view === 'frente' ? 0.72 : view === 'topo' ? 0.9 : 1;
  const scaleX = Math.max(0.45, Math.cos((rotate * Math.PI) / 180)) * zoom * viewScale;
  const skew = view === 'topo' ? -8 : rotate / 5;
  return (
    <div className="rounded-2xl border border-tech-destaque/30 bg-tech-cartao p-3.5">
      <p className="text-sm font-black text-white">🔩 {scene.title}</p>
      <p className="text-xs text-slate-400">
        Diagrama 3D interativo esquemático — {scene.subtitle}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Vista do diagrama">
        {(['frente', 'lado', 'topo'] as const).map((v) => (
          <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-black capitalize ${view === v ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-300'}`}>
            Vista {v}
          </button>
        ))}
        <button type="button" onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.2).toFixed(1)))}
          className="min-h-[40px] rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">Aproximar +</button>
        <button type="button" onClick={() => { setZoom(1); setRotate(0); }}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">
          <RotateCcw className="h-3.5 w-3.5" /> Recentrar
        </button>
      </div>
      <label className="mt-2 flex items-center gap-2 text-xs font-bold text-slate-300">
        Girar
        <input type="range" min={-55} max={55} value={rotate} aria-label="Girar diagrama"
          onChange={(e) => setRotate(Number(e.target.value))} className="flex-1 accent-emerald-400" />
        {rotate}°
      </label>
      <svg viewBox="0 0 100 62" className="mt-2 w-full rounded-xl border border-tech-borda bg-[#0a120d]"
        role="img" aria-label={scene.title}>
        <g transform={`translate(50 31) scale(${scaleX} ${zoom}) skewY(${skew}) translate(-50 -31)`}>
          <rect x="12" y="18" width="76" height="26" rx="5" fill="#16241a" stroke="#2c4a34" />
          <rect x="24" y="10" width="42" height="14" rx="4" fill="#101c13" stroke="#2c4a34" />
          <circle cx="28" cy="46" r="8" fill="#0d1710" stroke="#3a5c42" strokeWidth="1.6" />
          <circle cx="72" cy="46" r="8" fill="#0d1710" stroke="#3a5c42" strokeWidth="1.6" />
          <line x1="12" y1="38" x2="88" y2="38" stroke="#24402c" strokeWidth="1" />
          {scene.parts.map((p, i) => (
            <g key={p.name} onClick={() => setSelected(i)} className="cursor-pointer">
              <circle cx={p.x} cy={p.y} r={i === selected ? 3.4 : 2.7}
                fill={i === selected ? '#00FF66' : '#0e2a18'} stroke="#00FF66" strokeWidth="0.7" />
              <text x={p.x} y={p.y + 1.1} textAnchor="middle" fontSize="3"
                fontWeight="bold" fill={i === selected ? '#04150a' : '#00FF66'}>{i + 1}</text>
            </g>
          ))}
        </g>
      </svg>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {scene.parts.map((p, i) => (
          <button key={p.name} type="button" onClick={() => setSelected(i)} aria-pressed={i === selected}
            className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold ${i === selected ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-300'}`}>
            {i + 1}. {p.name}
          </button>
        ))}
      </div>
      {part && (
        <div className="mt-3 rounded-xl border border-tech-destaque/40 bg-tech-destaque/5 p-3.5 text-sm leading-relaxed text-slate-200">
          <p className="font-black text-white">{part.name} <span className="font-bold text-tech-destaque">· {part.where}</span></p>
          <p className="mt-1"><strong>Função:</strong> {part.fn}.</p>
          <p className="mt-1 text-amber-200"><strong>Dificuldade:</strong> {part.difficulty}.</p>
          <p className="mt-1 text-tech-destaque"><strong>Dica de bancada:</strong> {part.tip}.</p>
        </div>
      )}
    </div>
  );
}

type ExamResult = {
  score: number; passed: boolean; correct: number; total: number; message?: string;
  review?: { lessonId: string; title: string; explanation: string }[];
};

export function ExamPanel({
  token, course, kind, sectionIndex = 0, enabled, disabledReason, bestScore, attemptsCount,
  onDone, onReviewLesson,
}: {
  token: string; course: FreeCourse; kind: 'section' | 'final'; sectionIndex?: number;
  enabled: boolean; disabledReason?: string; bestScore?: number; attemptsCount: number;
  onDone: (attempts: ExamAttempt[], certs?: CourseCertificate[]) => void;
  onReviewLesson: (lessonId: string) => void;
}) {
  const [questions, setQuestions] = useState<ExamQuestionPublic[] | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const title = kind === 'final' ? 'Avaliação final do curso' : `Avaliação da seção ${sectionIndex + 1}`;
  const passed = (bestScore ?? -1) >= 60;

  const start = async () => {
    setBusy(true); setError(''); setResult(null);
    const r = await startCourseExam(token, course.id, kind, sectionIndex);
    setBusy(false);
    if (!r.ok) { setError(r.error); return; }
    const qs = (r.data.questions as ExamQuestionPublic[]) || [];
    setQuestions(qs);
    setAnswers(new Array(qs.length).fill(-1));
  };
  const submit = async () => {
    if (!questions || answers.some((a) => a < 0)) { setError('Responda todas as questões.'); return; }
    setBusy(true); setError('');
    const r = await submitCourseExam(token, course.id, kind, sectionIndex, answers);
    setBusy(false);
    if (!r.ok) { setError(r.error); return; }
    setResult(r.data as unknown as ExamResult);
    setQuestions(null);
    onDone((r.data.examAttempts as ExamAttempt[]) || [],
      r.data.courseCertificates as CourseCertificate[] | undefined);
  };

  return (
    <div className={`rounded-2xl border p-3.5 ${passed ? 'border-tech-destaque/50 bg-tech-destaque/5' : 'border-amber-500/40 bg-amber-500/5'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-black text-white">
          <Trophy className="h-4 w-4 text-tech-destaque" /> {title}
        </p>
        <span className="rounded-full border border-tech-borda px-2.5 py-1 text-[11px] font-black text-slate-200">
          Nota mínima 60{bestScore !== undefined ? ` · sua melhor nota: ${bestScore}` : ''}
          {attemptsCount ? ` · ${attemptsCount} tentativa${attemptsCount > 1 ? 's' : ''}` : ''}
        </span>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">
        {kind === 'final'
          ? '10 questões de todo o curso. Aprovando com 60 ou mais, o certificado OFICIA HENIZA é liberado para imprimir.'
          : '5 questões desta seção. Com 60 ou mais você avança; abaixo disso, revise as lições indicadas e tente de novo.'}
      </p>
      {passed && !result && (
        <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-tech-destaque">
          <CheckCircle2 className="h-4 w-4" /> Aprovado — {kind === 'final' ? 'certificado liberado.' : 'próxima seção liberada.'}
        </p>
      )}
      {!enabled && !passed && (
        <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-slate-300">
          <Lock className="h-4 w-4" /> {disabledReason || 'Conclua as aulas para liberar a avaliação.'}
        </p>
      )}
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{error}</p>}
      {enabled && !questions && (
        <button type="button" disabled={busy} onClick={() => void start()}
          className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-tech-destaque px-4 py-2.5 text-xs font-black text-tech-fundo disabled:opacity-50">
          {busy ? 'Carregando…' : result || attemptsCount ? 'Refazer avaliação' : 'Começar avaliação'}
        </button>
      )}
      {questions && (
        <div className="mt-3 space-y-4">
          {questions.map((question, qi) => (
            <fieldset key={question.id} className="rounded-xl border border-tech-borda bg-tech-cartao p-3.5">
              <legend className="px-1 text-sm font-bold text-white">{qi + 1}. {question.stem}</legend>
              <div className="mt-2 grid gap-2">
                {question.options.map((option, oi) => (
                  <label key={oi} className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm font-semibold ${answers[qi] === oi ? 'border-tech-destaque bg-tech-destaque/10 text-white' : 'border-tech-borda text-slate-200'}`}>
                    <input type="radio" name={`${course.id}-${kind}-${sectionIndex}-${question.id}`}
                      checked={answers[qi] === oi}
                      onChange={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                      className="h-4 w-4 accent-emerald-400" />
                    {option}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <button type="button" disabled={busy} onClick={() => void submit()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-tech-destaque px-5 py-3 text-sm font-black text-tech-fundo disabled:opacity-50">
            {busy ? 'Corrigindo…' : 'Enviar respostas'}
          </button>
        </div>
      )}
      {result && (
        <div role="status" className={`mt-3 rounded-xl border p-3.5 text-sm leading-relaxed ${result.passed ? 'border-tech-destaque/50 bg-tech-destaque/10 text-slate-100' : 'border-red-500/50 bg-red-950/50 text-red-100'}`}>
          <p className="flex items-center gap-2 font-black">
            {result.passed ? <CheckCircle2 className="h-5 w-5 text-tech-destaque" /> : <XCircle className="h-5 w-5 text-red-300" />}
            Nota {result.score} — {result.correct} de {result.total} acertos
          </p>
          {result.message && <p className="mt-1">{result.message}</p>}
          {!result.passed && result.review && result.review.length > 0 && (
            <div className="mt-2">
              <p className="font-bold">Volte nestas lições antes de refazer:</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {result.review.map((r) => (
                  <button key={r.lessonId} type="button" onClick={() => onReviewLesson(r.lessonId)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-300/50 px-3 py-1.5 text-xs font-black text-red-100">
                    <BookOpen className="h-3.5 w-3.5" /> Revisar: {r.title}
                  </button>
                ))}
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                {result.review.map((r) => <li key={r.lessonId}>{r.explanation}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ApostilaButton({ course }: { course: FreeCourse }) {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy}
      onClick={() => {
        setBusy(true);
        try { downloadPdf(buildApostilaPdf(course), `apostila-${course.id}.pdf`); }
        finally { setBusy(false); }
      }}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-destaque/50 px-4 py-2.5 text-xs font-black text-tech-destaque disabled:opacity-50">
      <Download className="h-4 w-4" /> {busy ? 'Gerando…' : 'Apostila ilustrada em PDF'}
    </button>
  );
}

export function CertificateActions({ cert, studentName }: { cert: CourseCertificate; studentName: string }) {
  const openForPrint = () => {
    const bytes = buildCertificatePdf(cert, studentName);
    const url = URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }));
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  return (
    <span className="mt-2 flex flex-wrap gap-2">
      <button type="button" onClick={openForPrint}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-tech-destaque px-4 py-2.5 text-xs font-black text-tech-fundo">
        <Printer className="h-4 w-4" /> Imprimir certificado OFICIA HENIZA
      </button>
      <button type="button"
        onClick={() => downloadPdf(buildCertificatePdf(cert, studentName), `certificado-${cert.code}.pdf`)}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-destaque/50 px-4 py-2.5 text-xs font-black text-tech-destaque">
        <Award className="h-4 w-4" /> Baixar PDF
      </button>
    </span>
  );
}

export const useCourseExamState = (attempts: ExamAttempt[], courseId: string) =>
  useMemo(() => {
    const mine = attempts.filter((a) => a.courseId === courseId);
    const best = (kind: 'section' | 'final', sectionIndex = 0) => {
      const list = mine.filter((a) => a.kind === kind && a.sectionIndex === sectionIndex);
      return list.length ? Math.max(...list.map((a) => a.score)) : undefined;
    };
    const count = (kind: 'section' | 'final', sectionIndex = 0) =>
      mine.filter((a) => a.kind === kind && a.sectionIndex === sectionIndex).length;
    return { mine, best, count,
      sectionPassed: (i: number) => (best('section', i) ?? -1) >= 60,
      finalPassed: (best('final') ?? -1) >= 60 };
  }, [attempts, courseId]);
