import React, { useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Download, Lock, Printer, RotateCcw, Trophy, XCircle } from 'lucide-react';
import {
  startCourseExam, submitCourseExam,
  type CourseCertificate, type ExamAttempt, type ExamQuestionPublic, type FreeCourse,
} from '../services/platform';
import { COURSE_SCENES, sceneForCourse } from './courseScenes';
import { Lesson3D, lesson3DKind } from './Lesson3D';
import { buildApostilaPdf, buildCertificatePdf, downloadPdf } from '../services/coursePdf';

/**
 * Experiência do curso livre: arte técnica com pontos tocáveis
 * nas peças, apostila em PDF com a mesma arte, avaliações
 * de seção/final com nota mínima 60 e certificado imprimível.
 */

export function InteractiveDiagram({ courseId, sceneId }: { courseId?: string; sceneId?: string }) {
  const effectiveSceneId = sceneId || sceneForCourse(courseId || '');
  const scene = COURSE_SCENES[effectiveSceneId];
  const kind3d = lesson3DKind(effectiveSceneId);
  const [selected, setSelected] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState<'3d' | 'arte'>(kind3d ? '3d' : 'arte');
  if (!scene) return null;
  const part = scene.parts[selected];
  const show3d = !!kind3d && mode === '3d';
  return (
    <div className="rounded-2xl border border-tech-destaque/30 bg-tech-cartao p-3.5">
      {kind3d && (
        <div className="mb-2 flex gap-1.5" role="tablist" aria-label="Forma de ver o conjunto">
          <button type="button" role="tab" aria-selected={show3d} onClick={() => setMode('3d')}
            className={`min-h-[42px] rounded-lg px-3 py-1.5 text-xs font-black ${show3d ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`}>
            🧊 3D interativo
          </button>
          <button type="button" role="tab" aria-selected={!show3d} onClick={() => setMode('arte')}
            className={`min-h-[42px] rounded-lg px-3 py-1.5 text-xs font-black ${!show3d ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`}>
            Ilustração
          </button>
        </div>
      )}
      {show3d && kind3d ? (
        <Lesson3D kind={kind3d} selected={selected} onSelect={setSelected} />
      ) : (
      <>
      <p className="text-sm font-black text-white">🔩 {scene.title}</p>
      <p className="text-xs text-slate-400">{scene.subtitle}</p>
      <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Zoom da ilustração">
        <button type="button" onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.3).toFixed(1)))}
          className="min-h-[40px] rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">Aproximar +</button>
        <button type="button" onClick={() => setZoom((z) => Math.max(1, +(z - 0.3).toFixed(1)))}
          className="min-h-[40px] rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">Afastar −</button>
        <button type="button" onClick={() => setZoom(1)}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">
          <RotateCcw className="h-3.5 w-3.5" /> Recentrar
        </button>
      </div>
      <div className="relative mt-2 overflow-auto rounded-xl border border-tech-borda bg-[#060907]"
        style={{ maxHeight: zoom > 1 ? 520 : undefined }}>
        <div className="relative" style={{ width: `${zoom * 100}%` }}>
          <img src={scene.image} alt={scene.title} className="block w-full" draggable={false} />
          {scene.parts.map((p, i) => (
            <button key={p.name} type="button" onClick={() => setSelected(i)}
              aria-label={`${i + 1}. ${p.name}`} aria-pressed={i === selected}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-black shadow-lg transition-transform"
              style={{
                left: `${p.x}%`, top: `${p.y}%`,
                width: i === selected ? 38 : 32, height: i === selected ? 38 : 32,
                fontSize: 14,
                background: i === selected ? '#00FF66' : 'rgba(4,21,10,.88)',
                color: i === selected ? '#04150a' : '#00FF66',
                border: '2px solid #00FF66',
                boxShadow: i === selected ? '0 0 0 6px rgba(0,255,102,.28), 0 6px 18px rgba(0,0,0,.6)' : '0 4px 14px rgba(0,0,0,.65)',
              }}>
              {i + 1}
            </button>
          ))}
        </div>
      </div>
      </>
      )}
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
      onClick={async () => {
        setBusy(true);
        try {
          // Todas as cenas ilustradas do curso entram na apostila.
          const sceneIds = [...new Set(course.modules.flatMap((m) =>
            m.lessons.map((l) => l.scene).filter(Boolean) as string[]))];
          if (!sceneIds.includes('motor')) sceneIds.unshift('motor');
          const arts: Record<string, Uint8Array> = {};
          for (const id of sceneIds) {
            const scene = COURSE_SCENES[id];
            if (!scene) continue;
            try {
              const bytes = scene.image.endsWith('.jpg')
                ? new Uint8Array(await (await fetch(scene.image)).arrayBuffer())
                : await rasterizeSvg(scene.image);
              if (bytes) arts[id] = bytes;
            } catch { /* cena sem arte: apostila segue com legenda */ }
          }
          downloadPdf(buildApostilaPdf(course, arts), `apostila-${course.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}.pdf`);
        } finally { setBusy(false); }
      }}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-destaque/50 px-4 py-2.5 text-xs font-black text-tech-destaque disabled:opacity-50">
      <Download className="h-4 w-4" /> {busy ? 'Gerando…' : 'Apostila ilustrada em PDF'}
    </button>
  );
}

/** Rasteriza a arte vetorial (bancada) em JPEG para embutir no PDF. */
async function rasterizeSvg(src: string): Promise<Uint8Array | undefined> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve(); img.onerror = () => reject(new Error('svg'));
    img.src = src;
  });
  const canvas = document.createElement('canvas');
  canvas.width = 1280; canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.drawImage(img, 0, 0, 1280, 800);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
  return blob ? new Uint8Array(await blob.arrayBuffer()) : undefined;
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
