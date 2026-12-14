/**
 * Progresso do aluno na Universidade OficIA (AVA em universidade.heniza.com).
 * Por usuário (e-mail do login da oficina): lição concluída e quiz.
 * Certificado NÃO nasce aqui: só existe um por curso, após a prova
 * final aprovada (ver issueCertificates em courseCatalog.ts).
 */
import { isPostgresEnabled, query } from './pg.js';
import { ensurePlatformSchema, requireWorkshopId } from './platformStore.js';

export type EscolaProgressItem = {
  lessonId: string;
  completedAt?: string;
  quizCorrect?: boolean;
  quizAt?: string;
  updatedAt: string;
};

type StoredProgress = EscolaProgressItem & { email: string; workshopId: string };

declare global {
  // eslint-disable-next-line no-var
  var __henizaEscolaProgress: StoredProgress[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaEscolaProgressSchema: boolean | undefined;
}

const mem = () => (global.__henizaEscolaProgress ??= []);
const cleanEmail = (v: unknown) => String(v ?? '').trim().toLowerCase().slice(0, 160);
const cleanLessonId = (v: unknown) => String(v ?? '').trim().slice(0, 120);

async function ensureSchema(): Promise<boolean> {
  await ensurePlatformSchema();
  if (!isPostgresEnabled()) return false;
  if (global.__henizaEscolaProgressSchema) return true;
  const r = await query(`
    CREATE TABLE IF NOT EXISTS heniza_escola_progress (
      email TEXT NOT NULL,
      workshop_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      completed_at TIMESTAMPTZ,
      quiz_correct BOOLEAN,
      quiz_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (email, lesson_id)
    );
    CREATE INDEX IF NOT EXISTS idx_escola_progress_workshop
      ON heniza_escola_progress (workshop_id, updated_at DESC);
  `);
  if (r) global.__henizaEscolaProgressSchema = true;
  return Boolean(r);
}

function fromDb(r: Record<string, unknown>): StoredProgress {
  return {
    email: String(r.email),
    workshopId: String(r.workshop_id),
    lessonId: String(r.lesson_id),
    completedAt: r.completed_at ? new Date(r.completed_at as string).toISOString() : undefined,
    quizCorrect: r.quiz_correct == null ? undefined : Boolean(r.quiz_correct),
    quizAt: r.quiz_at ? new Date(r.quiz_at as string).toISOString() : undefined,
    updatedAt: new Date(r.updated_at as string).toISOString(),
  };
}

/**
 * Lição removida por duplicação: 'curso:eletrica-5' (Causas baratas
 * primeiro) duplicava 'curso:prova-2'. Quem concluiu a antiga não
 * perde progresso: a conclusão vale para a lição que ficou.
 */
const LESSON_ALIASES: Record<string, string> = {
  'curso:eletrica-5': 'curso:prova-2',
};

function withAliases(items: EscolaProgressItem[]): EscolaProgressItem[] {
  const out = [...items];
  for (const item of items) {
    const alias = LESSON_ALIASES[item.lessonId];
    if (alias && item.completedAt && !out.some((p) => p.lessonId === alias && p.completedAt)) {
      out.push({ ...item, lessonId: alias });
    }
  }
  return out;
}

export async function listEscolaProgress(email: string): Promise<EscolaProgressItem[]> {
  const e = cleanEmail(email);
  if (!e) return [];
  if (await ensureSchema()) {
    const r = await query(
      `SELECT * FROM heniza_escola_progress WHERE email = $1 ORDER BY updated_at DESC LIMIT 500`,
      [e]
    );
    if (r) {
      return withAliases(r.rows.map((row) => {
        const { email: _e, workshopId: _w, ...item } = fromDb(row as Record<string, unknown>);
        return item;
      }));
    }
  }
  return withAliases(mem()
    .filter((p) => p.email === e)
    .map(({ email: _e, workshopId: _w, ...item }) => item));
}

async function upsert(
  email: string,
  workshopId: string,
  lessonId: string,
  patch: { completed?: boolean; quizCorrect?: boolean }
): Promise<EscolaProgressItem | null> {
  const e = cleanEmail(email);
  const lid = cleanLessonId(lessonId);
  if (!e || !lid) return null;
  const wid = requireWorkshopId(workshopId);
  const now = new Date().toISOString();
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_escola_progress
         (email, workshop_id, lesson_id, completed_at, quiz_correct, quiz_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (email, lesson_id) DO UPDATE SET
         workshop_id = EXCLUDED.workshop_id,
         completed_at = COALESCE(EXCLUDED.completed_at, heniza_escola_progress.completed_at),
         quiz_correct = COALESCE(EXCLUDED.quiz_correct, heniza_escola_progress.quiz_correct),
         quiz_at = COALESCE(EXCLUDED.quiz_at, heniza_escola_progress.quiz_at),
         updated_at = EXCLUDED.updated_at
       RETURNING *`,
      [
        e, wid, lid,
        patch.completed ? now : null,
        patch.quizCorrect === undefined ? null : patch.quizCorrect,
        patch.quizCorrect === undefined ? null : now,
        now,
      ]
    );
    if (r?.rows[0]) {
      const { email: _e, workshopId: _w, ...item } = fromDb(r.rows[0] as Record<string, unknown>);
      return item;
    }
  }
  let item = mem().find((p) => p.email === e && p.lessonId === lid);
  if (!item) {
    item = { email: e, workshopId: wid, lessonId: lid, updatedAt: now };
    mem().unshift(item);
  }
  item.workshopId = wid;
  if (patch.completed && !item.completedAt) item.completedAt = now;
  if (patch.quizCorrect !== undefined) {
    item.quizCorrect = patch.quizCorrect;
    item.quizAt = now;
  }
  item.updatedAt = now;
  const { email: _e, workshopId: _w, ...rest } = item;
  return rest;
}

export function completeLesson(email: string, workshopId: string, lessonId: string) {
  return upsert(email, workshopId, lessonId, { completed: true });
}

export function recordQuiz(email: string, workshopId: string, lessonId: string, correct: boolean) {
  return upsert(email, workshopId, lessonId, { quizCorrect: correct });
}

/** Agregado para gestor (só a oficina dele) / HENIZA admin (rede). */
export async function escolaAggregate(workshopId: string | null) {
  if (await ensureSchema()) {
    const r = await query(
      workshopId
        ? `SELECT COUNT(DISTINCT email)::int students, COUNT(*) FILTER (WHERE completed_at IS NOT NULL)::int completed
           FROM heniza_escola_progress WHERE workshop_id=$1`
        : `SELECT COUNT(DISTINCT email)::int students, COUNT(*) FILTER (WHERE completed_at IS NOT NULL)::int completed
           FROM heniza_escola_progress`,
      workshopId ? [workshopId] : []
    );
    if (r?.rows[0]) return { students: r.rows[0].students, lessonsCompleted: r.rows[0].completed };
  }
  const rows = mem().filter((p) => !workshopId || p.workshopId === workshopId);
  return { students: new Set(rows.map((p) => p.email)).size,
    lessonsCompleted: rows.filter((p) => p.completedAt).length };
}
