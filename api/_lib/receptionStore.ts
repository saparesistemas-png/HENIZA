/**
 * Store da recepção rápida (entrada do carro).
 * Postgres se DATABASE_URL, senão memória (dev/fallback honesto).
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { DEFAULT_WORKSHOP_ID, ensurePlatformSchema, requireWorkshopId } from './platformStore.js';

export type ReceptionPhoto = { slot: string; label: string; dataUrl: string };

export type Reception = {
  id: string;
  workshopId: string;
  token: string;
  osCode: string;
  plate: string;
  vehicleLabel: string;
  clientName: string;
  clientWhatsapp?: string;
  clientCpf?: string;
  odometerKm?: number;
  fuelLevel?: string;
  complaint?: string;
  itemsLeft: string[];
  itemsLeftNote?: string;
  testDriveAuthorized: boolean;
  conditionTags: string[];
  damageNote?: string;
  photos: ReceptionPhoto[];
  workshop?: string;
  createdBy?: string;
  createdAt: string;
  expiresAt: string;
  acceptedAt?: string;
  acceptedBy?: string;
  acceptedIp?: string;
  acceptedUa?: string;
  clientRequestId?: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaReceptions: Map<string, Reception> | undefined;
  // eslint-disable-next-line no-var
  var __henizaReceptionByToken: Map<string, string> | undefined;
  // eslint-disable-next-line no-var
  var __henizaReceptionSchemaReady: boolean | undefined;
}

function byId(): Map<string, Reception> {
  if (!global.__henizaReceptions) global.__henizaReceptions = new Map();
  return global.__henizaReceptions;
}
function byToken(): Map<string, string> {
  if (!global.__henizaReceptionByToken) global.__henizaReceptionByToken = new Map();
  return global.__henizaReceptionByToken;
}

function parseJson<T>(v: unknown, fallback: T): T {
  if (Array.isArray(v) || (v && typeof v === 'object')) return v as T;
  if (typeof v === 'string') {
    try { return JSON.parse(v) as T; } catch { return fallback; }
  }
  return fallback;
}

function rowFromDb(r: Record<string, unknown>): Reception {
  return {
    id: String(r.id),
    workshopId: r.workshop_id ? String(r.workshop_id) : DEFAULT_WORKSHOP_ID,
    token: String(r.token),
    osCode: String(r.os_code || r.id),
    plate: String(r.plate),
    vehicleLabel: String(r.vehicle_label || ''),
    clientName: String(r.client_name || ''),
    clientWhatsapp: r.client_whatsapp ? String(r.client_whatsapp) : undefined,
    clientCpf: r.client_cpf ? String(r.client_cpf) : undefined,
    odometerKm: r.odometer_km != null ? Number(r.odometer_km) : undefined,
    fuelLevel: r.fuel_level ? String(r.fuel_level) : undefined,
    complaint: r.complaint ? String(r.complaint) : undefined,
    itemsLeft: parseJson<string[]>(r.items_left, []),
    itemsLeftNote: r.items_left_note ? String(r.items_left_note) : undefined,
    testDriveAuthorized: Boolean(r.test_drive_authorized),
    conditionTags: parseJson<string[]>(r.condition_tags, []),
    damageNote: r.damage_note ? String(r.damage_note) : undefined,
    photos: parseJson<ReceptionPhoto[]>(r.photos, []),
    workshop: r.workshop ? String(r.workshop) : undefined,
    createdBy: r.created_by ? String(r.created_by) : undefined,
    createdAt: new Date(r.created_at as string).toISOString(),
    expiresAt: new Date(r.expires_at as string).toISOString(),
    acceptedAt: r.accepted_at ? new Date(r.accepted_at as string).toISOString() : undefined,
    acceptedBy: r.accepted_by ? String(r.accepted_by) : undefined,
    acceptedIp: r.accepted_ip ? String(r.accepted_ip) : undefined,
    acceptedUa: r.accepted_ua ? String(r.accepted_ua) : undefined,
  };
}

export async function ensureReceptionSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (global.__henizaReceptionSchemaReady) return ensurePlatformSchema();
  const res = await query(`
    CREATE TABLE IF NOT EXISTS heniza_receptions (
      id TEXT PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      os_code TEXT NOT NULL,
      plate TEXT NOT NULL,
      vehicle_label TEXT NOT NULL DEFAULT '',
      client_name TEXT NOT NULL DEFAULT '',
      client_whatsapp TEXT,
      client_cpf TEXT,
      odometer_km DOUBLE PRECISION,
      fuel_level TEXT,
      complaint TEXT,
      items_left JSONB NOT NULL DEFAULT '[]',
      items_left_note TEXT,
      test_drive_authorized BOOLEAN NOT NULL DEFAULT FALSE,
      condition_tags JSONB NOT NULL DEFAULT '[]',
      damage_note TEXT,
      photos JSONB NOT NULL DEFAULT '[]',
      workshop TEXT,
      created_by TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL,
      accepted_at TIMESTAMPTZ,
      accepted_by TEXT,
      accepted_ip TEXT,
      accepted_ua TEXT,
      workshop_id TEXT NOT NULL DEFAULT '${DEFAULT_WORKSHOP_ID}'
    );
    ALTER TABLE heniza_receptions ADD COLUMN IF NOT EXISTS client_cpf TEXT;
    CREATE INDEX IF NOT EXISTS idx_heniza_receptions_token ON heniza_receptions (token);
    CREATE INDEX IF NOT EXISTS idx_heniza_receptions_plate ON heniza_receptions (plate);
    CREATE INDEX IF NOT EXISTS idx_heniza_receptions_created ON heniza_receptions (created_at DESC);
  `);
  if (res) global.__henizaReceptionSchemaReady = true;
  if (!res) return false;
  return ensurePlatformSchema();
}

export async function createReception(
  input: Omit<Reception, 'id' | 'token' | 'osCode' | 'createdAt' | 'expiresAt'> & { ttlDays?: number }
): Promise<Reception> {
  const workshopId = requireWorkshopId(input.workshopId);
  // Idempotência da fila offline: mesmo clientRequestId = mesma entrada, sem duplicar.
  const clientRequestId = input.clientRequestId
    ? String(input.clientRequestId).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80)
    : '';
  if (clientRequestId) {
    if (isPostgresEnabled()) {
      await ensureReceptionSchema();
      const found = await query(`SELECT * FROM heniza_receptions WHERE id = $1 LIMIT 1`, [clientRequestId]);
      if (found?.rows?.[0]) return rowFromDb(found.rows[0] as Record<string, unknown>);
    } else {
      const existing = byId().get(clientRequestId);
      if (existing) return existing;
    }
  }
  const now = new Date();
  const stamp = now.toISOString().slice(2, 10).replace(/-/g, '');
  const row: Reception = {
    ...input,
    workshopId,
    id: clientRequestId || `rec-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    token: crypto.randomBytes(32).toString('base64url'),
    osCode: `OS-${stamp}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + (input.ttlDays ?? 30) * 24 * 3600 * 1000).toISOString(),
  };
  if (isPostgresEnabled()) {
    await ensureReceptionSchema();
    const res = await query(
      `INSERT INTO heniza_receptions (
        id, token, os_code, plate, vehicle_label, client_name, client_whatsapp, client_cpf,
        odometer_km, fuel_level, complaint, items_left, items_left_note,
        test_drive_authorized, condition_tags, damage_note, photos, workshop,
        created_by, created_at, expires_at, workshop_id
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14,$15::jsonb,$16,$17::jsonb,$18,$19,$20,$21,$22)
      ON CONFLICT (id) DO NOTHING
      RETURNING *`,
      [
        row.id, row.token, row.osCode, row.plate, row.vehicleLabel, row.clientName,
        row.clientWhatsapp || null, row.clientCpf || null, row.odometerKm ?? null, row.fuelLevel || null,
        row.complaint || null, JSON.stringify(row.itemsLeft || []), row.itemsLeftNote || null,
        row.testDriveAuthorized, JSON.stringify(row.conditionTags || []), row.damageNote || null,
        JSON.stringify(row.photos || []), row.workshop || null, row.createdBy || null,
        row.createdAt, row.expiresAt, workshopId,
      ]
    );
    if (res?.rows?.[0]) return rowFromDb(res.rows[0] as Record<string, unknown>);
    if (clientRequestId) {
      const found = await query(`SELECT * FROM heniza_receptions WHERE id = $1 LIMIT 1`, [clientRequestId]);
      if (found?.rows?.[0]) return rowFromDb(found.rows[0] as Record<string, unknown>);
    }
  }
  byId().set(row.id, row);
  byToken().set(row.token, row.id);
  return row;
}

export async function getReceptionByToken(tok: string): Promise<Reception | null> {
  if (isPostgresEnabled()) {
    await ensureReceptionSchema();
    const res = await query(`SELECT * FROM heniza_receptions WHERE token = $1 LIMIT 1`, [tok]);
    if (res?.rows?.[0]) return rowFromDb(res.rows[0] as Record<string, unknown>);
  }
  const id = byToken().get(tok);
  return id ? byId().get(id) || null : null;
}

export async function acceptReception(
  tok: string,
  acceptedBy: string,
  meta?: { ip?: string; ua?: string }
): Promise<Reception | null> {
  const current = await getReceptionByToken(tok);
  if (!current || current.acceptedAt) return current;
  if (Date.parse(current.expiresAt) < Date.now()) return current;
  const now = new Date().toISOString();
  if (isPostgresEnabled()) {
    const res = await query(
      `UPDATE heniza_receptions SET accepted_at = $2, accepted_by = $3, accepted_ip = $4, accepted_ua = $5
       WHERE token = $1 AND accepted_at IS NULL RETURNING *`,
      [tok, now, acceptedBy.slice(0, 120), meta?.ip?.slice(0, 64) || null, meta?.ua?.slice(0, 300) || null]
    );
    if (res?.rows?.[0]) return rowFromDb(res.rows[0] as Record<string, unknown>);
  }
  const updated: Reception = {
    ...current,
    acceptedAt: now,
    acceptedBy: acceptedBy.slice(0, 120),
    acceptedIp: meta?.ip?.slice(0, 64),
    acceptedUa: meta?.ua?.slice(0, 300),
  };
  byId().set(updated.id, updated);
  return updated;
}

/** Resumo sem fotos (lista/histórico leve). */
export function maskCpf(cpf?: string): string | undefined {
  const d = String(cpf || '').replace(/\D/g, '');
  if (d.length !== 11) return undefined;
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
}

export function receptionSummary(row: Reception) {
  const { photos, token, clientCpf, ...rest } = row;
  return { ...rest, clientCpfMasked: maskCpf(clientCpf), photoCount: photos.length };
}

export async function listReceptions(workshopId: string, limit = 30, plate?: string, cpf?: string) {
  const wid = requireWorkshopId(workshopId);
  if (isPostgresEnabled()) {
    await ensureReceptionSchema();
    const res = cpf
      ? await query(
          `SELECT * FROM heniza_receptions WHERE workshop_id = $1 AND client_cpf = $2 ORDER BY created_at DESC LIMIT $3`,
          [wid, cpf, limit]
        )
      : plate
      ? await query(
          `SELECT * FROM heniza_receptions WHERE workshop_id = $1 AND plate = $2 ORDER BY created_at DESC LIMIT $3`,
          [wid, plate, limit]
        )
      : await query(
          `SELECT * FROM heniza_receptions WHERE workshop_id = $1 ORDER BY created_at DESC LIMIT $2`,
          [wid, limit]
        );
    if (res?.rows) return res.rows.map((r) => receptionSummary(rowFromDb(r as Record<string, unknown>)));
  }
  return Array.from(byId().values())
    .filter((r) => (r.workshopId || DEFAULT_WORKSHOP_ID) === wid)
    .filter((r) => !plate || r.plate === plate)
    .filter((r) => !cpf || r.clientCpf === cpf)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map(receptionSummary);
}

export async function healthReception(): Promise<{ ok: boolean; mode: string }> {
  if (!isPostgresEnabled()) return { ok: true, mode: 'memory' };
  const ready = await ensureReceptionSchema();
  return { ok: ready, mode: 'postgres' };
}
