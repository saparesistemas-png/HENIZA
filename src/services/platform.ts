/**
 * Plataforma multi-oficina do OficIA (contrato /api/platform).
 *
 * - platformAdmin (HENIZA): lista oficinas/convites, cria convite,
 *   cria oficina+gestor, ativa/suspende/reativa, edita dados básicos.
 * - Gestor: vê e edita a própria oficina.
 * - Cadastro público: teste grátis de 7 dias sem convite e sem
 *   cartão (register-trial); convite continua para cadastro
 *   assistido. Depois o front faz o login normal do gestor.
 */
import { authHeaders } from './onlineSession';

export type WorkshopStatus = 'teste' | 'ativa' | 'suspensa';

export interface Workshop {
  id: string;
  name: string;
  document?: string | null;
  city?: string | null;
  state?: string | null;
  address?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  pixKey?: string | null;
  pixReceiver?: string | null;
  approvalCeiling?: number | null;
  color?: string | null;
  status: WorkshopStatus;
  trialStartedAt?: string | null;
  trialEndsAt?: string | null;
  /** Autoriza estatísticas anonimizadas p/ rede + Universidade OficIA (padrão true). */
  contributeAnonymous?: boolean;
  createdAt?: string | null;
  usersCount?: number;
  osCount?: number;
}

export interface PlatformInvite {
  id: string;
  createdAt?: string | null;
  expiresAt?: string | null;
  usedAt?: string | null;
  note?: string | null;
}

export interface TrialInfo {
  isTrial: boolean;
  active: boolean;
  endsAt?: string;
  daysRemaining: number;
}

export interface PlatformData {
  trial?: TrialInfo;
  workshops?: Workshop[];
  invites?: PlatformInvite[];
  workshop?: Workshop;
  /** Crescimento da base anonimizada, se o backend mandar aqui. */
  stats?: EscolaStats;
}

/** Formulário (tudo string, como digitado); opcionais vazios são omitidos no envio. */
export interface WorkshopFormData {
  name: string;
  document: string;
  city: string;
  state: string;
  address: string;
  whatsapp: string;
  email: string;
  pixKey: string;
  pixReceiver: string;
  approvalCeiling: string;
  color: string;
  contributeAnonymous: boolean;
}

export const emptyWorkshopForm = (): WorkshopFormData => ({
  name: '',
  document: '',
  city: '',
  state: '',
  address: '',
  whatsapp: '',
  email: '',
  pixKey: '',
  pixReceiver: '',
  approvalCeiling: '800',
  color: '#00ff66',
  contributeAnonymous: true,
});

export const workshopToForm = (w: Workshop): WorkshopFormData => ({
  name: w.name || '',
  document: w.document || '',
  city: w.city || '',
  state: w.state || '',
  address: w.address || '',
  whatsapp: w.whatsapp || '',
  email: w.email || '',
  pixKey: w.pixKey || '',
  pixReceiver: w.pixReceiver || '',
  approvalCeiling: String(w.approvalCeiling ?? 800),
  color: w.color || '#00ff66',
  contributeAnonymous: w.contributeAnonymous !== false,
});

export interface ManagerFormData {
  name: string;
  email: string;
  password: string;
  passwordConfirm: string;
}

export const emptyManagerForm = (): ManagerFormData => ({
  name: '',
  email: '',
  password: '',
  passwordConfirm: '',
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Retorna a primeira mensagem de erro, ou null se estiver válido. */
export function validateWorkshopForm(form: WorkshopFormData): string | null {
  if (!form.name.trim()) return 'Informe o nome da oficina.';
  if (form.state.trim() && !/^[A-Za-z]{2}$/.test(form.state.trim()))
    return 'UF deve ter 2 letras (ex.: SP).';
  if (form.email.trim() && !EMAIL_RE.test(form.email.trim()))
    return 'E-mail da oficina inválido. Confira e tente de novo.';
  if (form.color.trim() && !/^#[0-9a-fA-F]{6}$/.test(form.color.trim()))
    return 'Cor inválida. Use o seletor de cor.';
  return null;
}

/** Retorna a primeira mensagem de erro, ou null se estiver válido. */
export function validateManagerForm(form: ManagerFormData): string | null {
  if (!form.name.trim()) return 'Informe o nome do gestor da oficina.';
  if (!EMAIL_RE.test(form.email.trim()))
    return 'Informe um e-mail válido para o gestor (é o login dele).';
  if (form.password.length < 8)
    return 'A senha do gestor deve ter no mínimo 8 caracteres.';
  if (form.password !== form.passwordConfirm)
    return 'A confirmação da senha não confere. Digite a mesma senha nos dois campos.';
  return null;
}

function cleanWorkshop(form: WorkshopFormData): Record<string, string | boolean | number> {
  const out: Record<string, string | boolean | number> = {
    name: form.name.trim(),
    contributeAnonymous: form.contributeAnonymous,
  };
  const optional: Exclude<keyof WorkshopFormData, 'name' | 'state' | 'contributeAnonymous' | 'approvalCeiling'>[] = [
    'document', 'city', 'address', 'whatsapp', 'email', 'pixKey', 'pixReceiver', 'color',
  ];
  for (const key of optional) {
    const value = form[key].trim();
    if (value) out[key] = value;
  }
  const ceiling = Number(form.approvalCeiling.replace(',', '.'));
  if (Number.isFinite(ceiling) && ceiling >= 0) out.approvalCeiling = ceiling;
  if (form.state.trim()) out.state = form.state.trim().toUpperCase();
  if (typeof out.email === 'string' && out.email) out.email = out.email.toLowerCase();
  return out;
}

function cleanManager(form: ManagerFormData) {
  return {
    name: form.name.trim(),
    email: form.email.trim().toLowerCase(),
    password: form.password,
  };
}

export type ApiResult<T> =
  | { ok: true; data: T; error?: undefined }
  | { ok: false; data?: undefined; error: string };

async function platformRequest<T>(
  init: RequestInit,
  fallback: string,
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch('/api/platform', init);
  } catch {
    return { ok: false, error: 'Sem conexão com o servidor. Confira a internet e tente de novo.' };
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    const error =
      (typeof json?.error === 'string' && json.error) ||
      (typeof json?.message === 'string' && json.message) ||
      fallback;
    return { ok: false, error };
  }
  return { ok: true, data: json as T };
}

export function fetchPlatform(): Promise<ApiResult<PlatformData>> {
  return platformRequest<PlatformData>(
    { headers: authHeaders() },
    'Não deu para carregar os dados da plataforma.',
  );
}

export function createInvite(
  note: string,
  expiresDays: number,
): Promise<ApiResult<{ invite: { id: string; code: string; expiresAt?: string } }>> {
  return platformRequest(
    {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        action: 'create-invite',
        ...(note.trim() ? { note: note.trim() } : {}),
        expiresDays,
      }),
    },
    'Não deu para criar o convite.',
  );
}

/** Cadastro público com código de convite (sem token). */
export function registerWorkshop(
  code: string,
  workshop: WorkshopFormData,
  manager: ManagerFormData,
): Promise<ApiResult<{ workshop?: Workshop; user?: unknown }>> {
  return platformRequest(
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'register',
        code: code.trim(),
        workshop: cleanWorkshop(workshop),
        manager: cleanManager(manager),
      }),
    },
    'Não deu para cadastrar a oficina. Confira o código de convite e os dados.',
  );
}

/** Teste grátis de 7 dias: cadastro público sem convite e sem cartão. */
export function registerTrial(
  workshop: WorkshopFormData,
  manager: ManagerFormData,
): Promise<ApiResult<{ workshop?: Workshop; user?: unknown; trial?: TrialInfo }>> {
  return platformRequest(
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'register-trial',
        workshop: cleanWorkshop(workshop),
        manager: cleanManager(manager),
      }),
    },
    'Não deu para cadastrar o teste grátis. Confira os dados e tente de novo.',
  );
}

export function createWorkshop(
  workshop: WorkshopFormData,
  manager: ManagerFormData,
): Promise<ApiResult<{ workshop?: Workshop; user?: unknown }>> {
  return platformRequest(
    {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        action: 'create-workshop',
        workshop: cleanWorkshop(workshop),
        manager: cleanManager(manager),
      }),
    },
    'Não deu para criar a oficina.',
  );
}

export function setWorkshopStatus(
  workshopId: string,
  status: WorkshopStatus,
): Promise<ApiResult<{ workshop?: Workshop }>> {
  return platformRequest(
    {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ action: 'set-status', workshopId, status }),
    },
    'Não deu para mudar o status da oficina.',
  );
}

/** Gestor edita a própria; platformAdmin edita qualquer uma (id vai no objeto). */
export function updateWorkshop(
  workshopId: string | undefined,
  form: WorkshopFormData,
): Promise<ApiResult<{ workshop?: Workshop }>> {
  return platformRequest(
    {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        action: 'update-workshop',
        workshop: { ...(workshopId ? { id: workshopId } : {}), ...cleanWorkshop(form) },
      }),
    },
    'Não deu para salvar os dados da oficina.',
  );
}

export const WORKSHOP_STATUS_LABELS: Record<WorkshopStatus, string> = {
  teste: 'Em teste',
  ativa: 'Ativa',
  suspensa: 'Suspensa',
};

/* ------------------------------------------------------------------ */
/* Universidade OficIA: lições de casos reais anonimizados da rede.          */
/* Consumo defensivo: aceita nomes de campo alternativos do backend.   */
/* ------------------------------------------------------------------ */

export interface EscolaLesson {
  id: string;
  title: string;
  system?: string;
  dtc?: string;
  model?: string;
  cases?: number;
  summary?: string;
  steps: string[];
  commonMistake?: string;
  /** Causas confirmadas nos casos (opções do quiz do AVA). */
  causes?: { cause: string; count: number }[];
}

export interface EscolaStats {
  totalCases?: number;
  codes?: number;
  /** 0–1 ou 0–100; a exibição normaliza. */
  proofAccuracy?: number | null;
  contributingWorkshops?: number;
}

export interface EscolaTrack {
  system: string;
  label: string;
  lessons: number;
  cases: number;
}

export interface LessonDeep {
  symptoms: [string, string][]; causes: string[]; dontSwap: string;
  tests: [string, string, string][]; mistakes: string[]; safety: string[];
  tools: string[]; caseStudy: string; practice: string; practiceMinutes: number;
  summary: string; glossary: [string, string][];
}
export interface SchematicMeasure { where: string; expected: string; high: string; low: string; zero: string; next: string }
export interface SchematicNode { id: string; label: string; x: number; y: number; glyph: string;
  fn: string; check: string; tip: string; measure?: SchematicMeasure }
export interface CourseSchematic { id: string; kind: string; title: string; subtitle: string;
  minutes: number; note: string; symbols: [string, string][];
  /** Rótulos/cores de aresta próprios deste esquemático (kind livre). */
  edgeKinds?: Record<string, { label: string; color: string }>;
  nodes: SchematicNode[]; edges: { from: string; to: string; kind: string; label?: string }[] }
export interface FreeCourseLesson { id: string; title: string; minutes: number; body: string[]; checklist: string[];
  difficulty?: string; tip?: string; scene?: string; deep?: LessonDeep;
  model3d?: string;
  readingMinutes?: number; practiceMinutes?: number;
  schematics?: CourseSchematic[]; schematicMinutes?: number; sceneMinutes?: number;
  model3dMinutes?: number }
export interface ExamAttempt { courseId: string; kind: 'section' | 'final'; sectionIndex: number;
  score: number; passed: boolean; createdAt: string; examVersion?: string | null }
export interface ExamQuestionPublic { id: string; stem: string; options: string[] }
export interface SectionIntro {
  perspectiva: string; competencias: string[]; importancia: string;
  fluxo: string; erroEvita: string; comoSaber: string;
}
export interface CoursePracticeArtifact { id: string; title: string; task: string }
export interface EscolaPracticeItem {
  courseId: string; artifactId: string; evidence: string;
  rubric: boolean[]; createdAt: string; updatedAt: string;
}
export interface FreeCourse {
  id: string; title: string; subtitle?: string; system: string; objective: string; audience: string;
  sources?: string[]; reviewNote?: string; practiceArtifacts?: CoursePracticeArtifact[];
  hours: number; totalMinutes?: number; onlineMinutes?: number;
  recommendedPracticeMinutes?: number; recommendedPracticeHours?: number;
  category?: string; prerequisite: string; published: boolean;
  modules: { title: string; intro?: SectionIntro; introMinutes?: number; lessons: FreeCourseLesson[] }[];
}
export interface CourseCertificate {
  code: string; name: string; courseId: string; courseTitle: string; hours: number; practiceHours?: number; issuedAt: string;
  examVersion?: string | null;
}
export interface EscolaData {
  courses?: FreeCourse[];
  courseCertificates?: CourseCertificate[];
  examAttempts?: ExamAttempt[];
  practice?: EscolaPracticeItem[];
  passScore?: number;
  courseNote?: string;
  aggregate?: { students: number; lessonsCompleted: number;
    exams?: { attempts: number; passed: number; avgScore: number; finalsPassed: number } };
  lessons: EscolaLesson[];
  stats?: EscolaStats;
  tracks?: EscolaTrack[];
  student?: EscolaStudent;
  progress?: EscolaProgressItem[];
  note?: string;
}

export interface EscolaStudent {
  name?: string;
  email?: string;
  sector?: string;
  workshopName?: string;
  workshopStatus?: string;
  platformAdmin?: boolean;
}

export interface EscolaProgressItem {
  lessonId: string;
  completedAt?: string;
  quizCorrect?: boolean;
  quizAt?: string;
  updatedAt?: string;
}


function pickString(obj: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return undefined;
}

function pickNumber(obj: Record<string, unknown>, keys: string[]): number | undefined {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value)))
      return Number(value);
  }
  return undefined;
}

function normalizeSteps(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((step) => {
      if (typeof step === 'string') return step.trim();
      if (step && typeof step === 'object') {
        const obj = step as Record<string, unknown>;
        const label = pickString(obj, ['label', 'title', 'titulo', 'etapa']);
        const text = pickString(obj, ['text', 'texto', 'description', 'descricao', 'detail']);
        return [label, text].filter(Boolean).join(': ');
      }
      return '';
    })
    .filter(Boolean);
}

export function normalizeEscolaStats(raw: unknown): EscolaStats | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const stats: EscolaStats = {
    totalCases: pickNumber(obj, ['totalCases', 'casos', 'cases', 'totalCasos', 'anonymousCases']),
    codes: pickNumber(obj, ['codes', 'codesCount', 'codigos', 'dtcCodes', 'totalCodes']),
    proofAccuracy: pickNumber(obj, ['proofAccuracy', 'acertoProva', 'proofRate', 'accuracy']),
    contributingWorkshops: pickNumber(obj, ['contributingWorkshops', 'oficinasContribuindo']),
  };
  return stats.totalCases === undefined && stats.codes === undefined && stats.proofAccuracy === undefined
    ? undefined
    : stats;
}

function pickStringList(obj: Record<string, unknown>, keys: string[]): string[] {
  for (const key of keys) {
    const value = obj[key];
    if (Array.isArray(value)) {
      const list = value.filter((v): v is string => typeof v === 'string' && Boolean(v.trim()));
      if (list.length) return list.map((v) => v.trim());
    }
    if (typeof value === 'string' && value.trim()) return [value.trim()];
  }
  return [];
}

function normalizeLesson(raw: unknown, index: number): EscolaLesson | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const title = pickString(obj, ['title', 'titulo', 'name', 'nome']);
  if (!title) return null;

  const dtcCodes = pickStringList(obj, ['dtcCodes', 'dtc', 'code', 'codigo', 'dtcCode']);
  const models = pickStringList(obj, ['models', 'model', 'modelo', 'vehicle', 'veiculo']);
  const symptomTags = pickStringList(obj, ['symptomTags', 'sintomas']);
  const cause = pickString(obj, ['cause', 'causa']);
  const solution = pickString(obj, ['solution', 'solucao']);
  const test = pickString(obj, ['test', 'teste']);
  const proof =
    obj.proof && typeof obj.proof === 'object' ? (obj.proof as Record<string, unknown>) : null;
  const partsTotal = proof ? pickNumber(proof, ['partsTotal']) : undefined;
  const partsWithProof = proof ? pickNumber(proof, ['partsWithProof']) : undefined;
  const proofResolvedRate = proof ? pickNumber(proof, ['proofResolvedRate']) : undefined;

  // Sintoma → Teste → Prova → Causa, só com o que o backend mandou.
  let steps = normalizeSteps(obj.steps ?? obj.passos ?? obj.etapas);
  if (steps.length === 0) {
    steps = [
      symptomTags.length
        ? symptomTags.map((tag) => tag.replace(/-/g, ' ')).join(', ')
        : undefined,
      test,
      partsTotal
        ? `${partsWithProof ?? 0} de ${partsTotal} peças condenadas tinham prova registrada (medição, foto ou teste)` +
          (proofResolvedRate !== undefined && proofResolvedRate !== null
            ? `; a troca resolveu em ${Math.round(proofResolvedRate)}% dos casos com prova.`
            : '.')
        : undefined,
      cause ? cause + (solution ? ` — resolveu com: ${solution}` : '') : undefined,
    ].filter((step): step is string => Boolean(step));
  }

  const commonMistakes = pickStringList(obj, [
    'commonMistakes', 'commonMistake', 'erroComum', 'mistake', 'armadilha',
  ]);
  const causesRaw = Array.isArray(obj.causes) ? obj.causes : [];
  const causes = causesRaw
    .map((c) => {
      if (!c || typeof c !== 'object') return null;
      const rec = c as Record<string, unknown>;
      const cause = pickString(rec, ['cause', 'causa', 'name']);
      if (!cause) return null;
      return { cause, count: pickNumber(rec, ['count', 'casos']) ?? 0 };
    })
    .filter((c): c is { cause: string; count: number } => c !== null);

  return {
    id: pickString(obj, ['id']) || `licao-${index}`,
    title,
    system: pickString(obj, ['systemLabel', 'system', 'sistema', 'trail', 'trilha', 'area']),
    dtc: dtcCodes.length ? dtcCodes.join(' · ') : undefined,
    model: models.length ? models.join(' · ') : undefined,
    cases: pickNumber(obj, ['cases', 'casos', 'count', 'n', 'totalCases']),
    summary:
      pickString(obj, ['summary', 'resumo', 'description', 'descricao']) ||
      (cause ? `Causa que mais se confirmou: ${cause}.` : undefined),
    steps,
    commonMistake: commonMistakes.length ? commonMistakes.join(' ') : undefined,
    causes: causes.length ? causes : undefined,
  };
}

function normalizeTracks(raw: unknown): EscolaTrack[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const tracks = raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const label = pickString(obj, ['label', 'systemLabel', 'system', 'sistema']);
      if (!label) return null;
      return {
        system: pickString(obj, ['system', 'sistema']) || label,
        label,
        lessons: pickNumber(obj, ['lessons', 'licoes', 'count']) ?? 0,
        cases: pickNumber(obj, ['cases', 'casos']) ?? 0,
      };
    })
    .filter((track): track is EscolaTrack => track !== null && track.lessons > 0);
  return tracks.length ? tracks : undefined;
}

/**
 * Curso vindo do servidor com campo faltando não pode derrubar a
 * tela inteira do AVA: módulos/lições/corpo/checklist sempre listas.
 */
function normalizeCourses(raw: unknown[]): FreeCourse[] {
  const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  return raw
    .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === 'object')
    .map((course) => ({
      ...(course as unknown as FreeCourse),
      modules: asList(course.modules)
        .filter((m): m is Record<string, unknown> => Boolean(m) && typeof m === 'object')
        .map((mod) => ({
          ...(mod as { title: string }),
          title: typeof mod.title === 'string' ? mod.title : '',
          intro: mod.intro && typeof mod.intro === 'object'
            ? {
                ...(mod.intro as SectionIntro),
                competencias: asList((mod.intro as Record<string, unknown>).competencias)
                  .filter((v): v is string => typeof v === 'string'),
              }
            : undefined,
          lessons: asList(mod.lessons)
            .filter((l): l is Record<string, unknown> => Boolean(l) && typeof l === 'object')
            .map((lesson) => ({
              ...(lesson as unknown as FreeCourseLesson),
              body: asList(lesson.body).filter((v): v is string => typeof v === 'string'),
              checklist: asList(lesson.checklist).filter((v): v is string => typeof v === 'string'),
              schematics: Array.isArray(lesson.schematics) ? lesson.schematics : undefined,
            })),
        })),
    }));
}

/**
 * Universidade OficIA (AVA em universidade.heniza.com): sessão própria
 * do AVA — o token vem do login feito lá, não da sessão do OficIA.
 */
export async function fetchEscola(
  query = '',
  token?: string | null
): Promise<ApiResult<EscolaData>> {
  let res: Response;
  try {
    const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
    res = await fetch(`/api/escola${qs}`, {
      headers: token
        ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
        : authHeaders(),
    });
  } catch {
    return { ok: false, error: 'Sem conexão com o servidor. Confira a internet e tente de novo.' };
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    return {
      ok: false,
      error:
        (typeof json?.error === 'string' && json.error) ||
        (typeof json?.message === 'string' && json.message) ||
        'Não deu para carregar a HENIZA EDUCA.',
    };
  }
  const rawLessons = json.lessons ?? json.licoes ?? json.items ?? [];
  const seenLessonIds = new Set<string>();
  const lessons = (Array.isArray(rawLessons) ? rawLessons : [])
    .map(normalizeLesson)
    .filter((lesson): lesson is EscolaLesson => {
      if (lesson === null || seenLessonIds.has(lesson.id)) return false;
      seenLessonIds.add(lesson.id);
      return true;
    });
  return {
    ok: true,
    data: {
      lessons,
      stats: normalizeEscolaStats(json.stats ?? json.estatisticas),
      tracks: normalizeTracks(json.tracks ?? json.trilhas),
      student: json.student && typeof json.student === 'object' ? json.student : undefined,
      progress: Array.isArray(json.progress) ? json.progress : undefined,
      note: typeof json.note === 'string' ? json.note : undefined,
      courses: Array.isArray(json.courses) ? normalizeCourses(json.courses) : undefined,
      courseCertificates: Array.isArray(json.courseCertificates) ? json.courseCertificates : undefined,
      examAttempts: Array.isArray(json.examAttempts) ? json.examAttempts : undefined,
      practice: Array.isArray(json.practice) ? json.practice : undefined,
      passScore: typeof json.passScore === 'number' ? json.passScore : undefined,
      courseNote: typeof json.courseNote === 'string' ? json.courseNote : undefined,
      aggregate: json.aggregate && typeof json.aggregate === 'object' ? json.aggregate : undefined,
    },
  };
}

async function escolaPost(
  token: string,
  body: Record<string, unknown>
): Promise<ApiResult<Record<string, unknown>>> {
  try {
    const res = await fetch('/api/escola', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) {
      return { ok: false, error: (json?.error as string) || 'Não deu para salvar agora.' };
    }
    return { ok: true, data: json as Record<string, unknown> };
  } catch {
    return { ok: false, error: 'Sem conexão com o servidor. Tente de novo.' };
  }
}

export function completeEscolaLesson(token: string, lessonId: string) {
  return escolaPost(token, { action: 'complete', lessonId });
}

export function answerEscolaQuiz(token: string, lessonId: string, answer: string) {
  return escolaPost(token, { action: 'quiz', lessonId, answer });
}

/** Acerto da prova como porcentagem inteira, aceitando 0–1 ou 0–100. */
export function formatProofAccuracy(value?: number | null): string | null {
  if (value === undefined || value === null || !Number.isFinite(value)) return null;
  const pct = value <= 1 ? value * 100 : value;
  return `${Math.round(pct)}%`;
}

export function adminUpdateCourse(token: string, courseId: string, patch: Record<string, unknown>) {
  return escolaPost(token, { action: 'admin-update-course', courseId, patch });
}

export function startCourseExam(token: string, courseId: string, kind: 'section' | 'final', sectionIndex = 0) {
  return escolaPost(token, { action: 'exam-start', courseId, kind, sectionIndex });
}

export function submitCourseExam(
  token: string, courseId: string, kind: 'section' | 'final', sectionIndex: number,
  answers: number[], sessionId: string
) {
  return escolaPost(token, { action: 'exam-submit', courseId, kind, sectionIndex, answers, sessionId });
}

export function submitCoursePractice(
  token: string, courseId: string, artifactId: string, evidence: string, rubric: boolean[]
) {
  return escolaPost(token, { action: 'practice', courseId, artifactId, evidence, rubric });
}
