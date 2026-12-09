/**
 * OS / cases no Postgres — isolamento por oficina e merge por revisão.
 * Registros legados sem workshop_id permanecem isolados até classificação administrativa.
 */
import { isPostgresEnabled, query } from './pg';

export type StoredCase = {
  id: string;
  workshopId: string;
  plate?: string;
  chassis?: string;
  make?: string;
  model?: string;
  currentStage?: string;
  rev: number;
  snapshot: unknown;
  deviceId?: string;
  syncedAt: string;
  updatedAt: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaCases: Map<string, StoredCase> | undefined;
  // eslint-disable-next-line no-var
  var __henizaCaseSchemaReady: boolean | undefined;
}

function mem(): Map<string, StoredCase> {
  if (!global.__henizaCases) global.__henizaCases = new Map();
  return global.__henizaCases;
}

async function ensureSchema(): Promise<void> {
  if (!isPostgresEnabled() || global.__henizaCaseSchemaReady) return;
  await query(`
    CREATE TABLE IF NOT EXISTS heniza_cases (
      id            TEXT PRIMARY KEY,
      workshop_id   TEXT,
      plate         TEXT,
      chassis       TEXT,
      make          TEXT,
      model         TEXT,
      current_stage TEXT,
      rev           INTEGER NOT NULL DEFAULT 1,
      snapshot      JSONB,
      device_id     TEXT,
      synced_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE heniza_cases ADD COLUMN IF NOT EXISTS workshop_id TEXT;
    CREATE INDEX IF NOT EXISTS idx_heniza_cases_plate ON heniza_cases (plate);
    CREATE INDEX IF NOT EXISTS idx_heniza_cases_updated ON heniza_cases (updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_heniza_cases_workshop_updated ON heniza_cases (workshop_id, updated_at DESC);
  `);
  global.__henizaCaseSchemaReady = true;
}

function fromDb(r: Record<string, unknown>): StoredCase {
  let snapshot = r.snapshot;
  if (typeof snapshot === 'string') {
    try {
      snapshot = JSON.parse(snapshot);
    } catch {
      /* preserve raw snapshot */
    }
  }
  return {
    id: String(r.id),
    workshopId: String(r.workshop_id || ''),
    plate: r.plate ? String(r.plate) : undefined,
    chassis: r.chassis ? String(r.chassis) : undefined,
    make: r.make ? String(r.make) : undefined,
    model: r.model ? String(r.model) : undefined,
    currentStage: r.current_stage ? String(r.current_stage) : undefined,
    rev: Number(r.rev || 1),
    snapshot,
    deviceId: r.device_id ? String(r.device_id) : undefined,
    syncedAt: new Date(r.synced_at as string).toISOString(),
    updatedAt: new Date(r.updated_at as string).toISOString(),
  };
}

export type UpsertResult = {
  ok: boolean;
  conflict?: boolean;
  forbidden?: boolean;
  case: StoredCase;
  serverRev: number;
};

export async function upsertCase(input: {
  id: string;
  workshopId: string;
  plate?: string;
  chassis?: string;
  make?: string;
  model?: string;
  currentStage?: string;
  rev?: number;
  snapshot: unknown;
  deviceId?: string;
}): Promise<UpsertResult> {
  if (!input.workshopId.trim()) throw new Error('workshopId obrigatório');
  const now = new Date().toISOString();
  const clientRev = Number.isFinite(input.rev) && Number(input.rev) > 0 ? Number(input.rev) : 1;

  if (isPostgresEnabled()) {
    await ensureSchema();
    const existing = await query(`SELECT * FROM heniza_cases WHERE id = $1 LIMIT 1`, [input.id]);
    const prev = existing?.rows?.[0]
      ? fromDb(existing.rows[0] as Record<string, unknown>)
      : null;

    if (prev && prev.workshopId !== input.workshopId) {
      return { ok: false, conflict: true, forbidden: true, case: prev, serverRev: prev.rev };
    }
    if (prev && clientRev < prev.rev) {
      return { ok: false, conflict: true, case: prev, serverRev: prev.rev };
    }

    const revToStore = prev
      ? clientRev > prev.rev ? clientRev : prev.rev + 1
      : clientRev;

    const result = await query(
      `INSERT INTO heniza_cases (
        id, workshop_id, plate, chassis, make, model, current_stage, rev, snapshot, device_id, synced_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12)
      ON CONFLICT (id) DO UPDATE SET
        plate = EXCLUDED.plate,
        chassis = EXCLUDED.chassis,
        make = EXCLUDED.make,
        model = EXCLUDED.model,
        current_stage = EXCLUDED.current_stage,
        rev = EXCLUDED.rev,
        snapshot = EXCLUDED.snapshot,
        device_id = EXCLUDED.device_id,
        synced_at = EXCLUDED.synced_at,
        updated_at = EXCLUDED.updated_at
      WHERE heniza_cases.workshop_id = EXCLUDED.workshop_id
      RETURNING *`,
      [
        input.id,
        input.workshopId,
        input.plate || null,
        input.chassis || null,
        input.make || null,
        input.model || null,
        input.currentStage || null,
        revToStore,
        JSON.stringify(input.snapshot),
        input.deviceId || null,
        now,
        now,
      ]
    );

    if (!result?.rows?.[0]) {
      const current = await query(`SELECT * FROM heniza_cases WHERE id = $1 LIMIT 1`, [input.id]);
      if (current?.rows?.[0]) {
        const row = fromDb(current.rows[0] as Record<string, unknown>);
        if (row.workshopId !== input.workshopId) {
          return { ok: false, conflict: true, forbidden: true, case: row, serverRev: row.rev };
        }
        return { ok: false, conflict: true, case: row, serverRev: row.rev };
      }
      throw new Error('Não foi possível persistir a OS.');
    }
    const stored = fromDb(result.rows[0] as Record<string, unknown>);
    return { ok: true, case: stored, serverRev: stored.rev };
  }

  const prev = mem().get(input.id);
  if (prev && prev.workshopId !== input.workshopId) {
    return { ok: false, conflict: true, forbidden: true, case: prev, serverRev: prev.rev };
  }
  if (prev && clientRev < prev.rev) {
    return { ok: false, conflict: true, case: prev, serverRev: prev.rev };
  }
  const revToStore = prev
    ? clientRev > prev.rev ? clientRev : prev.rev + 1
    : clientRev;
  const stored: StoredCase = {
    id: input.id,
    workshopId: input.workshopId,
    plate: input.plate,
    chassis: input.chassis,
    make: input.make,
    model: input.model,
    currentStage: input.currentStage,
    rev: revToStore,
    snapshot: input.snapshot,
    deviceId: input.deviceId,
    syncedAt: now,
    updatedAt: now,
  };
  mem().set(input.id, stored);
  return { ok: true, case: stored, serverRev: stored.rev };
}

export async function getCase(id: string, workshopId?: string): Promise<StoredCase | null> {
  if (isPostgresEnabled()) {
    await ensureSchema();
    const result = workshopId
      ? await query(`SELECT * FROM heniza_cases WHERE id = $1 AND workshop_id = $2 LIMIT 1`, [id, workshopId])
      : await query(`SELECT * FROM heniza_cases WHERE id = $1 LIMIT 1`, [id]);
    if (result?.rows?.[0]) return fromDb(result.rows[0] as Record<string, unknown>);
  }
  const row = mem().get(id) || null;
  return row && (!workshopId || row.workshopId === workshopId) ? row : null;
}

export async function listCasesSince(since?: string, limit = 50, workshopId?: string): Promise<StoredCase[]> {
  if (isPostgresEnabled()) {
    await ensureSchema();
    const boundedLimit = Math.max(1, Math.min(100, Math.floor(limit)));
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (since) {
      params.push(since);
      conditions.push(`updated_at > $${params.length}`);
    }
    if (workshopId) {
      params.push(workshopId);
      conditions.push(`workshop_id = $${params.length}`);
    }
    params.push(boundedLimit);
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT * FROM heniza_cases ${where} ORDER BY updated_at DESC LIMIT $${params.length}`,
      params
    );
    return (result?.rows || []).map((row) => fromDb(row as Record<string, unknown>));
  }
  return Array.from(mem().values())
    .filter((row) => (!since || row.updatedAt > since) && (!workshopId || row.workshopId === workshopId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, Math.max(1, Math.min(100, Math.floor(limit))));
}

export async function caseCount(workshopId?: string): Promise<number> {
  if (isPostgresEnabled()) {
    await ensureSchema();
    const result = workshopId
      ? await query(`SELECT COUNT(*)::int AS c FROM heniza_cases WHERE workshop_id = $1`, [workshopId])
      : await query(`SELECT COUNT(*)::int AS c FROM heniza_cases`);
    return Number(result?.rows?.[0]?.c || 0);
  }
  const values = Array.from(mem().values());
  return workshopId ? values.filter((row) => row.workshopId === workshopId).length : values.length;
}
