import React, { useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Download, Lock, Printer, Share2, Trophy, XCircle } from 'lucide-react';
import {
  startCourseExam, submitCourseExam,
  type CourseCertificate, type ExamAttempt, type ExamQuestionPublic, type FreeCourse,
} from '../services/platform';
import { COURSE_SCENES, sceneForCourse } from './courseScenes';
import { Lesson3DPanel, lesson3DModel, lesson3DModelForScene } from './Lesson3D';
import { BrandModelLibrary, RealisticViewer, type SystemId } from './BrandModels';
import { buildApostilaPdf, buildCertificatePdf, downloadPdf, type PdfArt } from '../services/coursePdf';
import {
  illustrationDataUri, illustrationForSection, illustrationSvg,
} from '../services/courseIllustrations';

/**
 * Experiência do curso livre: arte técnica com pontos tocáveis
 * nas peças, apostila em PDF com a mesma arte, avaliações
 * de seção/final com nota mínima 60 e certificado imprimível.
 */

const SCENE_SYSTEM: Record<string, SystemId> = {
  freio: 'freio', suspensao: 'suspensao', motor: 'motor', 'motor-interno': 'motor', cambio: 'cambio-manual',
};

export function InteractiveDiagram({ courseId, sceneId, model3dKey }: {
  courseId?: string; sceneId?: string; model3dKey?: string;
}) {
  const effectiveSceneId = sceneId || sceneForCourse(courseId || '');
  const scene = effectiveSceneId ? COURSE_SCENES[effectiveSceneId] : undefined;
  const [selected, setSelected] = useState(0);
  const [showLiving, setShowLiving] = useState(false);
  const [view, setView] = useState<'foto' | '3d'>('foto');
  // Modelo 3D registrado para esta cena/lição vira vista alternativa
  // de verdade (motor Lesson3D); sem registro, nenhum botão aparece.
  const model = lesson3DModel(model3dKey) || lesson3DModelForScene(effectiveSceneId);
  if (!scene) return model ? <Lesson3DPanel modelKey={model.key} /> : null;
  const part = scene.parts[selected];
  const system = SCENE_SYSTEM[effectiveSceneId as string];
  if (model && view === '3d') {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Vista da cena">
          <button type="button" onClick={() => setView('foto')} aria-pressed={false}
            className="min-h-[42px] rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">
            Foto com pontos
          </button>
          <button type="button" onClick={() => setView('3d')} aria-pressed
            className="min-h-[42px] rounded-lg bg-tech-destaque px-3 py-1.5 text-xs font-black text-tech-fundo">
            🧊 Modelo 3D animado
          </button>
        </div>
        <Lesson3DPanel modelKey={model.key} />
      </div>
    );
  }
  return (
    <div className="space-y-3">
    <div className="rounded-2xl border border-tech-destaque/30 bg-tech-cartao p-3 sm:p-3.5">
      <p className="text-sm font-black text-white">🔩 {scene.title}</p>
      <p className="text-xs text-slate-400">{scene.subtitle}</p>
      {model && (
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Vista da cena">
          <button type="button" onClick={() => setView('foto')} aria-pressed
            className="min-h-[42px] rounded-lg bg-tech-destaque px-3 py-1.5 text-xs font-black text-tech-fundo">
            Foto com pontos
          </button>
          <button type="button" onClick={() => setView('3d')} aria-pressed={false}
            className="min-h-[42px] rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">
            🧊 Modelo 3D animado
          </button>
        </div>
      )}
      <div className="mt-2">
        <RealisticViewer image={scene.image} title={scene.title}
          parts={scene.parts} selected={selected} onSelect={setSelected} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {scene.parts.map((p, i) => (
          <button key={p.name} type="button" onClick={() => setSelected(i)} aria-pressed={i === selected}
            className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold ${i === selected ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-300'}`}>
            {p.name}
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
    {system && !showLiving && (
      <button type="button" onClick={() => setShowLiving(true)}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-[#FACC15]/60 bg-[#FACC15]/10 px-4 py-3 text-sm font-black text-[#FACC15]">
        🧩 Abrir a peça aberta 2025+ — camadas, micropeças e missões
      </button>
    )}
    {system && showLiving && <BrandModelLibrary initialSystem={system} />}
    </div>
  );
}

type ExamResult = {
  score: number; passed: boolean; correct: number; total: number; message?: string;
  review?: { lessonId: string; title: string; explanation?: string }[];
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
  const [sessionId, setSessionId] = useState('');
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
    setQuestions(qs); setSessionId(String(r.data.sessionId || ''));
    setAnswers(new Array(qs.length).fill(-1));
  };
  const submit = async () => {
    if (!questions || answers.some((a) => a < 0)) { setError('Responda todas as questões.'); return; }
    setBusy(true); setError('');
    const r = await submitCourseExam(token, course.id, kind, sectionIndex, answers, sessionId);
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
          ? `${ ['violao-cult-da-madeira-ao-som', 'cavaquinho-cult-da-madeira-a-roda', 'piano-cult-da-madeira-ao-som', 'viola-caipira-cult-da-madeira-ao-som'].includes(course.id)
              ? '12 questões sorteadas, uma de cada uma das 12 seções do curso'
              : course.id === 'diagnostico-automotivo-essencial'
                ? '10 questões integrativas sorteadas do banco final, cobrindo método, elétrica moderna (com questão de segurança), comercial/jurídico e operação da oficina — não é uma por seção'
                : course.id === 'pintura-art-do-olhar-a-obra'
                  ? '10 questões sorteadas de 10 das 12 seções, rodando a cada tentativa'
                  : '10 questões sorteadas do banco final, cobrindo o curso inteiro'
            }. Aprovando com 60 ou mais, o certificado HENIZA EDUCA é liberado para imprimir e compartilhar. Abaixo disso, revise as lições indicadas — após duas reprovações seguidas, espera de 10 minutos.`
          : '5 questões sorteadas do banco desta seção. Com 60 ou mais você avança; abaixo disso, revise as lições indicadas — após duas reprovações seguidas, espera de 10 minutos.'}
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
          {result.review && result.review.length > 0 && (
            <div className="mt-2">
              <p className="font-bold">{result.passed
                ? 'Para fechar as que você errou, revise:'
                : 'Volte nestas lições antes de refazer:'}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {result.review.map((r) => (
                  <button key={r.lessonId} type="button" onClick={() => onReviewLesson(r.lessonId)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-300/50 px-3 py-1.5 text-xs font-black text-red-100">
                    <BookOpen className="h-3.5 w-3.5" /> Revisar: {r.title}
                  </button>
                ))}
              </div>
              {result.passed && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                  {result.review.filter((r) => r.explanation).map((r) => <li key={r.lessonId}>{r.explanation}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CourseIllustration({
  courseId, sectionTitle, sectionIndex,
}: { courseId: string; sectionTitle: string; sectionIndex: number }) {
  const spec = illustrationForSection(courseId, sectionTitle, sectionIndex);
  return (
    <figure className="overflow-hidden rounded-2xl border border-tech-destaque/30 bg-tech-cartao">
      <img
        src={illustrationDataUri(spec)}
        alt={`Ilustração da seção: ${spec.title}`}
        loading="lazy"
        decoding="async"
        className="block aspect-[8/5] w-full object-cover"
      />
      <figcaption className="space-y-2 p-3.5">
        <p className="text-sm font-black text-white">🎨 {spec.title}</p>
        <p className="text-xs leading-relaxed text-slate-300">{spec.caption}</p>
        <ol className="flex flex-wrap gap-1.5">
          {spec.points.map((point, i) => (
            <li key={point} className="rounded-full border border-tech-destaque/40 px-2.5 py-1 text-[11px] font-bold text-slate-200">
              {i + 1}. {point}
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}

export function ApostilaButton({ course }: { course: FreeCourse }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sceneIds = [...new Set(course.modules.flatMap((m) =>
    m.lessons.map((l) => l.scene).filter(Boolean) as string[]))];
  const generated = course.modules.flatMap((mod, mi) =>
    mod.lessons.some((l) => l.scene && COURSE_SCENES[l.scene])
      ? []
      : [illustrationForSection(course.id, mod.title, mi)]);
  const schematicCount = new Set(course.modules.flatMap((m) =>
    m.lessons.flatMap((l) => (l.schematics || []).map((schematic) => schematic.id)))).size;
  const illustrationTotal = generated.length + sceneIds.length + schematicCount;
  return (
    <span className="inline-flex flex-col items-start gap-1.5">
      <button type="button" disabled={busy}
        onClick={async () => {
          setBusy(true); setError('');
          try {
            const arts: Record<string, PdfArt> = {};
            // Capa aprovada: motor e, na OficIA, o motor aberto ao
            // fundo (85% de transparência) entram mesmo sem lição.
            const extraIds = (course.id === 'diagnostico-automotivo-essencial' ? ['motor', 'motor-interno'] : [])
              .filter((id) => !sceneIds.includes(id));
            await Promise.all([
              ...[...sceneIds, ...extraIds].map(async (id) => {
                const scene = COURSE_SCENES[id];
                if (!scene) throw new Error(`Cena ilustrada não encontrada: ${id}.`);
                const bytes = await loadSceneArt(scene.image);
                arts[id] = { bytes, width: 1280, height: 800 };
              }),
              ...generated.map(async (spec) => {
                // Arte realista (IA Tech): SVG de public/ com JPEG
                // embutido, extraído direto; vetorial: rasteriza.
                const bytes = spec.image
                  ? await loadSceneArt(spec.image)
                  : await rasterizeSvg(illustrationSvg(spec), 960, 600, 0.82);
                arts[spec.id] = spec.image
                  ? { bytes, ...jpegSize(bytes) }
                  : { bytes, width: 960, height: 600 };
              }),
            ]);
            const expected = sceneIds.length + extraIds.length + generated.length;
            if (Object.keys(arts).length !== expected) {
              throw new Error('Nem todas as ilustrações carregaram. Tente gerar a apostila de novo.');
            }
            downloadPdf(
              buildApostilaPdf(course, arts),
              `apostila-${course.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}.pdf`,
            );
          } catch (e) {
            setError(e instanceof Error
              ? e.message
              : 'Não deu para gerar a apostila ilustrada agora. Tente de novo.');
          } finally { setBusy(false); }
        }}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-destaque/50 px-4 py-2.5 text-xs font-black text-tech-destaque disabled:opacity-50">
        <Download className="h-4 w-4" /> {busy ? 'Gerando com ilustrações…' : `Apostila ilustrada em PDF · ${illustrationTotal} ilustrações`}
      </button>
      {error && <span role="alert" className="max-w-sm text-xs font-bold text-red-300">{error}</span>}
    </span>
  );
}

/**
 * Arte da cena para o PDF. As cenas realistas são SVG com um JPEG
 * embutido: extrair esse JPEG direto é confiável, enquanto desenhar
 * o SVG num canvas pode sair em branco (a imagem interna do SVG nem
 * sempre decodifica a tempo) — era o que deixava as páginas
 * ilustradas como caixa escura só com os números. SVG só vetorial
 * (bancada) segue rasterizando no canvas.
 */
async function loadSceneArt(src: string): Promise<Uint8Array> {
  if (src.endsWith('.jpg') || src.endsWith('.jpeg')) return fetchJpeg(src);
  const response = await fetch(src);
  if (!response.ok) throw new Error(`Não foi possível carregar a ilustração ${src}.`);
  const svg = await response.text();
  const embedded = svg.match(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/);
  if (embedded) {
    const binary = atob(embedded[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    assertJpeg(bytes, src);
    return bytes;
  }
  return rasterizeSvg(svg, 1280, 800, 0.85);
}

async function fetchJpeg(src: string): Promise<Uint8Array> {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`Não foi possível carregar a ilustração ${src}.`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  assertJpeg(bytes, src);
  return bytes;
}

/** Dimensões reais do JPEG (marcador SOF) para o dicionário do PDF. */
function jpegSize(bytes: Uint8Array): { width: number; height: number } {
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) break;
    const marker = bytes[i + 1];
    const len = (bytes[i + 2] << 8) + bytes[i + 3];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: (bytes[i + 5] << 8) + bytes[i + 6], width: (bytes[i + 7] << 8) + bytes[i + 8] };
    }
    i += 2 + len;
  }
  return { width: 800, height: 500 };
}

function assertJpeg(bytes: Uint8Array, label: string) {
  if (bytes.length < 4000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error(`A ilustração ${label} veio vazia ou inválida. Tente gerar a apostila de novo.`);
  }
}

/**
 * Rasteriza arte vetorial em JPEG para embutir no PDF.
 * Aceita URL de SVG da casa ou o próprio SVG gerado da seção.
 * SVG sem width/height (ex.: bancada) ganha tamanho explícito antes
 * de desenhar, para não virar retângulo vazio no PDF.
 */
async function rasterizeSvg(
  src: string, width = 1280, height = 800, quality = 0.85,
): Promise<Uint8Array> {
  let svg = src.trimStart().startsWith('<svg') ? src : '';
  if (!svg) {
    const response = await fetch(src);
    if (!response.ok) throw new Error(`Não foi possível carregar a ilustração ${src}.`);
    svg = await response.text();
  }
  if (!/<svg[^>]*\swidth=/.test(svg)) {
    svg = svg.replace('<svg', `<svg width="${width}" height="${height}"`);
  }
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Uma ilustração não pôde ser desenhada. Tente gerar a apostila de novo.'));
      img.src = url;
    });
    if (!img.naturalWidth || !img.naturalHeight) {
      throw new Error('Uma ilustração veio sem tamanho. Tente gerar a apostila de novo.');
    }
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('O aparelho não conseguiu desenhar as ilustrações da apostila.');
    ctx.fillStyle = '#07130c';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (!blob) throw new Error('Uma ilustração não pôde ser convertida para o PDF.');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    assertJpeg(bytes, 'da seção');
    return bytes;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function CertificateActions({ cert, studentName }: { cert: CourseCertificate; studentName: string }) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const verifyUrl = `https://educa.heniza.com/?certificado=${cert.code}`;
  const build = async () => {
    // Fundo do certificado aprovado (HENIZA EDUCA em letras
    // trabalhadas, slogan, moldura, assinatura e selo) embutido
    // no PDF; se a arte não carregar, sai mesmo assim no mesmo tom.
    let bgArt: { bytes: Uint8Array; width: number; height: number } | undefined;
    try {
      const bytes = await rasterizeSvg('/certificado-fundo.svg?v=2', 1754, 1240);
      if (bytes) bgArt = { bytes, width: 1754, height: 1240 };
    } catch { /* segue sem arte */ }
    return buildCertificatePdf(cert, studentName, { bgArt });
  };
  const run = async (fn: (bytes: Uint8Array) => void | Promise<void>) => {
    setBusy(true); setFeedback('');
    try { await fn(await build()); }
    catch { setFeedback('Não deu para gerar agora. Tente de novo.'); }
    finally { setBusy(false); }
  };
  const share = () => run(async (bytes) => {
    const file = new File([bytes.buffer as ArrayBuffer], `certificado-heniza-educa-${cert.code}.pdf`,
      { type: 'application/pdf' });
    const nav = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean;
      share?: (data: ShareData) => Promise<void>;
    };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      await nav.share({
        files: [file],
        title: 'Certificado HENIZA EDUCA',
        text: `Certificado de conclusão HENIZA EDUCA. Conferência pública: ${verifyUrl}`,
      });
      return;
    }
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setFeedback('Link público de conferência copiado.');
    } catch {
      downloadPdf(bytes, file.name);
      setFeedback('PDF baixado para compartilhar.');
    }
  });
  return (
    <span className="mt-2 block">
      <span className="flex flex-wrap gap-2">
        <button type="button" disabled={busy}
          onClick={() => void run((bytes) => {
            const url = URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }));
            window.open(url, '_blank');
            setTimeout(() => URL.revokeObjectURL(url), 60000);
          })}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-tech-destaque px-4 py-2.5 text-xs font-black text-tech-fundo disabled:opacity-50">
          <Printer className="h-4 w-4" /> Imprimir certificado
        </button>
        <button type="button" disabled={busy}
          onClick={() => void run((bytes) => downloadPdf(bytes, `certificado-heniza-educa-${cert.code}.pdf`))}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-destaque/50 px-4 py-2.5 text-xs font-black text-tech-destaque disabled:opacity-50">
          <Award className="h-4 w-4" /> Baixar PDF
        </button>
        <button type="button" disabled={busy} onClick={() => void share()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#FACC15]/60 px-4 py-2.5 text-xs font-black text-[#FACC15] disabled:opacity-50">
          <Share2 className="h-4 w-4" /> Compartilhar
        </button>
      </span>
      {feedback && <span role="status" className="mt-1.5 block text-xs font-bold text-tech-destaque">{feedback}</span>}
    </span>
  );
}
