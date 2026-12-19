/**
 * PES-RH — presença do dia, ficha mínima da pessoa e trilha de decisão.
 * Sem CPF, salário nem dado de saúde: ausência guarda só a categoria
 * (folga/férias/atestado/falta) e as datas. Folha/eSocial/verbas ficam
 * com contador/jurídico — aqui é organização da casa, com registro.
 * Postgres com migração aditiva; memória como reserva (mesmo padrão
 * dos outros stores).
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { ensurePlatformSchema, requireWorkshopId } from './platformStore.js';

export const PRESENCE_STATUSES = ['presente', 'folga', 'ferias', 'atestado', 'falta'] as const;
export type PresenceStatus = (typeof PRESENCE_STATUSES)[number];
export const PRESENCE_LABELS: Record<PresenceStatus, string> = {
  presente: 'Presente', folga: 'Folga', ferias: 'Férias', atestado: 'Atestado', falta: 'Falta',
};

export type PesPresence = {
  userId: string; email: string; status: PresenceStatus;
  from: string; to: string; recordedBy: string; updatedAt: string;
};
export type PesProfile = {
  userId: string; email: string;
  funcao: string; admissao: string; turno: string;
  epiEntregueEm: string; epiDescricao: string;
  cursoExigidoId: string;
  desligadoEm: string; desligadoMotivo: string;
  updatedBy: string; updatedAt: string;
};
export type PesDecision = {
  id: string; suggestionId: string; title: string;
  decision: 'approved' | 'rejected' | 'adjusted';
  result: string; by: string; at: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaPesPresence: (PesPresence & { workshopId: string })[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaPesProfiles: (PesProfile & { workshopId: string })[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaPesDecisions: (PesDecision & { workshopId: string })[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaPesRhSchema: boolean | undefined;
}

const memPresence = () => (global.__henizaPesPresence ??= []);
const memProfiles = () => (global.__henizaPesProfiles ??= []);
const memDecisions = () => (global.__henizaPesDecisions ??= []);
const clean = (v: unknown, max = 200) => String(v || '').trim().slice(0, max);
const now = () => new Date().toISOString();
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;

/** Hoje no fuso da oficina (America/Sao_Paulo), formato YYYY-MM-DD. */
export function todaySaoPaulo(at = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(at);
}
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v));

async function ensureSchema(): Promise<boolean> {
  await ensurePlatformSchema();
  if (!isPostgresEnabled()) return false;
  if (global.__henizaPesRhSchema) return true;
  const r = await query(`
    CREATE TABLE IF NOT EXISTS heniza_pes_presence (
      workshop_id TEXT NOT NULL, user_id TEXT NOT NULL, email TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL, from_date DATE NOT NULL, to_date DATE NOT NULL,
      recorded_by TEXT NOT NULL DEFAULT '', updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (workshop_id, user_id, from_date)
    );
    CREATE TABLE IF NOT EXISTS heniza_pes_profiles (
      workshop_id TEXT NOT NULL, user_id TEXT NOT NULL, email TEXT NOT NULL DEFAULT '',
      funcao TEXT NOT NULL DEFAULT '', admissao DATE, turno TEXT NOT NULL DEFAULT '',
      epi_entregue_em DATE, epi_descricao TEXT NOT NULL DEFAULT '',
      curso_exigido_id TEXT NOT NULL DEFAULT '',
      desligado_em DATE, desligado_motivo TEXT NOT NULL DEFAULT '',
      updated_by TEXT NOT NULL DEFAULT '', updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (workshop_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS heniza_pes_decisions (
      id TEXT PRIMARY KEY, workshop_id TEXT NOT NULL,
      suggestion_id TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '',
      decision TEXT NOT NULL, result TEXT NOT NULL DEFAULT '',
      decided_by TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_pes_decisions_workshop
      ON heniza_pes_decisions (workshop_id, created_at DESC);
  `);
  if (r) global.__henizaPesRhSchema = true;
  return Boolean(r);
}

const dateStr = (v: unknown): string => {
  if (!v) return '';
  const s = v instanceof Date ? v.toISOString() : String(v);
  return s.slice(0, 10);
};

/** Presença vigente numa data (padrão hoje): registro que cobre o dia. */
export async function listPresence(
  workshopId: string, date = todaySaoPaulo()
): Promise<PesPresence[]> {
  const wid = requireWorkshopId(workshopId);
  if (await ensureSchema()) {
    const r = await query(
      `SELECT * FROM heniza_pes_presence
        WHERE workshop_id=$1 AND from_date <= $2::date AND to_date >= $2::date
        ORDER BY updated_at DESC`,
      [wid, date]
    );
    if (r) {
      const seen = new Set<string>();
      const out: PesPresence[] = [];
      for (const row of r.rows as Record<string, unknown>[]) {
        const userId = String(row.user_id);
        if (seen.has(userId)) continue;
        seen.add(userId);
        out.push({
          userId, email: String(row.email || ''),
          status: (PRESENCE_STATUSES as readonly string[]).includes(String(row.status))
            ? (row.status as PresenceStatus) : 'falta',
          from: dateStr(row.from_date), to: dateStr(row.to_date),
          recordedBy: String(row.recorded_by || ''),
          updatedAt: new Date(row.updated_at as string).toISOString(),
        });
      }
      return out;
    }
  }
  const seen = new Set<string>();
  return memPresence()
    .filter((p) => p.workshopId === wid && p.from <= date && p.to >= date)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .filter((p) => (seen.has(p.userId) ? false : (seen.add(p.userId), true)))
    .map(({ workshopId: _w, ...p }) => p);
}

export async function setPresence(
  workshopId: string,
  input: { userId: string; email: string; status: string; from?: string; to?: string },
  recordedBy: string
): Promise<{ presence?: PesPresence; error?: string; status: number }> {
  const wid = requireWorkshopId(workshopId);
  const status = clean(input.status, 20) as PresenceStatus;
  if (!(PRESENCE_STATUSES as readonly string[]).includes(status)) {
    return { error: 'Presença inválida: presente, folga, férias, atestado ou falta.', status: 400 };
  }
  const from = isDate(clean(input.from, 10)) ? clean(input.from, 10) : todaySaoPaulo();
  const to = isDate(clean(input.to, 10)) ? clean(input.to, 10) : from;
  if (to < from) return { error: 'A data final da ausência é antes da inicial.', status: 400 };
  const presence: PesPresence = {
    userId: clean(input.userId, 80), email: clean(input.email, 160).toLowerCase(),
    status, from, to, recordedBy: clean(recordedBy, 160), updatedAt: now(),
  };
  if (!presence.userId) return { error: 'Pessoa não informada.', status: 400 };
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_pes_presence
         (workshop_id,user_id,email,status,from_date,to_date,recorded_by,updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (workshop_id,user_id,from_date) DO UPDATE SET
         email=$3, status=$4, to_date=$6, recorded_by=$7, updated_at=$8`,
      [wid, presence.userId, presence.email, status, from, to, presence.recordedBy, presence.updatedAt]
    );
    if (r) return { presence, status: 200 };
  }
  const list = memPresence();
  const i = list.findIndex((p) => p.workshopId === wid && p.userId === presence.userId && p.from === from);
  if (i >= 0) list[i] = { ...presence, workshopId: wid };
  else list.unshift({ ...presence, workshopId: wid });
  return { presence, status: 200 };
}

export async function listProfiles(workshopId: string): Promise<PesProfile[]> {
  const wid = requireWorkshopId(workshopId);
  if (await ensureSchema()) {
    const r = await query('SELECT * FROM heniza_pes_profiles WHERE workshop_id=$1', [wid]);
    if (r) {
      return (r.rows as Record<string, unknown>[]).map((row) => ({
        userId: String(row.user_id), email: String(row.email || ''),
        funcao: String(row.funcao || ''), admissao: dateStr(row.admissao),
        turno: String(row.turno || ''), epiEntregueEm: dateStr(row.epi_entregue_em),
        epiDescricao: String(row.epi_descricao || ''),
        cursoExigidoId: String(row.curso_exigido_id || ''),
        desligadoEm: dateStr(row.desligado_em),
        desligadoMotivo: String(row.desligado_motivo || ''),
        updatedBy: String(row.updated_by || ''),
        updatedAt: new Date(row.updated_at as string).toISOString(),
      }));
    }
  }
  return memProfiles()
    .filter((p) => p.workshopId === wid)
    .map(({ workshopId: _w, ...p }) => p);
}

export async function upsertProfile(
  workshopId: string,
  input: Record<string, unknown> & { userId: string; email: string },
  updatedBy: string
): Promise<{ profile?: PesProfile; error?: string; status: number }> {
  const wid = requireWorkshopId(workshopId);
  const dateOrEmpty = (v: unknown) => (isDate(clean(v, 10)) ? clean(v, 10) : '');
  const profile: PesProfile = {
    userId: clean(input.userId, 80),
    email: clean(input.email, 160).toLowerCase(),
    funcao: clean(input.funcao, 80),
    admissao: dateOrEmpty(input.admissao),
    turno: clean(input.turno, 60),
    epiEntregueEm: dateOrEmpty(input.epiEntregueEm),
    epiDescricao: clean(input.epiDescricao, 200),
    cursoExigidoId: clean(input.cursoExigidoId, 80),
    desligadoEm: dateOrEmpty(input.desligadoEm),
    desligadoMotivo: clean(input.desligadoMotivo, 200),
    updatedBy: clean(updatedBy, 160), updatedAt: now(),
  };
  if (!profile.userId) return { error: 'Pessoa não informada.', status: 400 };
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_pes_profiles
         (workshop_id,user_id,email,funcao,admissao,turno,epi_entregue_em,epi_descricao,
          curso_exigido_id,desligado_em,desligado_motivo,updated_by,updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT (workshop_id,user_id) DO UPDATE SET
         email=$3, funcao=$4, admissao=$5, turno=$6, epi_entregue_em=$7, epi_descricao=$8,
         curso_exigido_id=$9, desligado_em=$10, desligado_motivo=$11, updated_by=$12, updated_at=$13`,
      [wid, profile.userId, profile.email, profile.funcao, profile.admissao || null, profile.turno,
       profile.epiEntregueEm || null, profile.epiDescricao, profile.cursoExigidoId,
       profile.desligadoEm || null, profile.desligadoMotivo, profile.updatedBy, profile.updatedAt]
    );
    if (r) return { profile, status: 200 };
  }
  const list = memProfiles();
  const i = list.findIndex((p) => p.workshopId === wid && p.userId === profile.userId);
  if (i >= 0) list[i] = { ...profile, workshopId: wid };
  else list.unshift({ ...profile, workshopId: wid });
  return { profile, status: 200 };
}

export async function recordDecision(
  workshopId: string,
  input: { suggestionId?: string; title?: string; decision: string; result?: string },
  by: string
): Promise<PesDecision> {
  const wid = requireWorkshopId(workshopId);
  const decision: PesDecision = {
    id: uid('dec'),
    suggestionId: clean(input.suggestionId, 80),
    title: clean(input.title, 200),
    decision: (['approved', 'rejected', 'adjusted'].includes(input.decision)
      ? input.decision : 'rejected') as PesDecision['decision'],
    result: clean(input.result, 300),
    by: clean(by, 160), at: now(),
  };
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_pes_decisions
         (id,workshop_id,suggestion_id,title,decision,result,decided_by,created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [decision.id, wid, decision.suggestionId, decision.title, decision.decision,
       decision.result, decision.by, decision.at]
    );
    if (r) return decision;
  }
  memDecisions().unshift({ ...decision, workshopId: wid });
  return decision;
}

export async function listDecisions(workshopId: string, limit = 30): Promise<PesDecision[]> {
  const wid = requireWorkshopId(workshopId);
  if (await ensureSchema()) {
    const r = await query(
      `SELECT * FROM heniza_pes_decisions WHERE workshop_id=$1
        ORDER BY created_at DESC LIMIT $2`,
      [wid, limit]
    );
    if (r) {
      return (r.rows as Record<string, unknown>[]).map((row) => ({
        id: String(row.id), suggestionId: String(row.suggestion_id || ''),
        title: String(row.title || ''),
        decision: (['approved', 'rejected', 'adjusted'].includes(String(row.decision))
          ? row.decision : 'rejected') as PesDecision['decision'],
        result: String(row.result || ''), by: String(row.decided_by || ''),
        at: new Date(row.created_at as string).toISOString(),
      }));
    }
  }
  return memDecisions()
    .filter((d) => d.workshopId === wid)
    .slice(0, limit)
    .map(({ workshopId: _w, ...d }) => d);
}
