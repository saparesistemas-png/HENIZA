/**
 * Store de pedidos de aprovação.
 * - Com DATABASE_URL / POSTGRES_URL → Postgres
 * - Sem URL → memória (dev / fallback)
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { DEFAULT_WORKSHOP_ID, ensurePlatformSchema, requireWorkshopId } from './platformStore.js';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'expired' | 'revoked';

export type PartProofEntry = {
  kind: 'medicao' | 'foto' | 'teste';
  measured?: string; expected?: string; note?: string; photo?: string; at?: string;
};
export type PartProofItem = {
  name: string;
  estimatedCost?: number;
  proofs: PartProofEntry[];
  replaced?: boolean;
  oldPart?: {
    label: string; photo?: string; destination?: string; keepUntil?: string; at?: string;
    category?: string; supplier?: string; creditBrl?: number; creditConfirmed?: boolean; creditOwner?: string;
  };
};
export type CheapCheck = { key: string; label: string; state: string };

export type ApprovalRequest = {
  id: string;
  workshopId: string;
  /** Token em claro só na criação e na página do cliente; banco guarda hash. */
  token: string;
  osId?: string;
  pixReceiver?: string;
  decidedAt?: string;
  viewExpiresAt?: string;
  revokedAt?: string;
  linkExpired?: boolean;
  caseId?: string;
  plate: string;
  chassis?: string;
  vehicleLabel: string;
  workshop?: string;
  problemName?: string;
  diagnosticNotes?: string;
  budgetTotal?: number;
  budgetItems?: Array<{ item: string; category?: string; estimatedCost: number }>;
  status: ApprovalStatus;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  decidedBy?: string;
  decisionNote?: string;
  requesterName?: string;
  kind?: 'cliente' | 'locadora';
  pixKey?: string;
  contactWhatsapp?: string;
  contactEmail?: string;
  deadlineText?: string;
  evidence?: Array<{ label?: string; dataUrl: string }>;
  partsProof?: PartProofItem[];
  cheapChecks?: CheapCheck[];
  paymentStatus?: 'none' | 'awaiting_receipt' | 'confirmed';
  paymentConfirmedAt?: string;
  decidedIp?: string;
  decidedUa?: string;
  version?: number;
  parentId?: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaApprovals: Map<string, ApprovalRequest> | undefined;
  // eslint-disable-next-line no-var
  var __henizaApprovalByToken: Map<string, string> | undefined;
  // eslint-disable-next-line no-var
  var __henizaApprovalSchemaReady: boolean | undefined;
}

function byId(): Map<string, ApprovalRequest> {
  if (!global.__henizaApprovals) global.__henizaApprovals = new Map();
  return global.__henizaApprovals;
}

function byToken(): Map<string, string> {
  if (!global.__henizaApprovalByToken) global.__henizaApprovalByToken = new Map();
  return global.__henizaApprovalByToken;
}

function newToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}
export const hashToken = (tok: string) =>
  crypto.createHash('sha256').update(String(tok)).digest('hex');
export class MoneyStoreUnavailable extends Error {
  constructor() { super('Banco indisponível: dinheiro não é registrado em memória.'); }
}
function assertMoneyStore() {
  if (!isPostgresEnabled() && process.env.NODE_ENV === 'production') throw new MoneyStoreUnavailable();
}

function newId(): string {
  return `apv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function rowFromDb(r: Record<string, unknown>): ApprovalRequest {
  let budgetItems = r.budget_items as ApprovalRequest['budgetItems'];
  if (typeof budgetItems === 'string') {
    try {
      budgetItems = JSON.parse(budgetItems);
    } catch {
      budgetItems = [];
    }
  }
  return {
    id: String(r.id),
    workshopId: r.workshop_id ? String(r.workshop_id) : DEFAULT_WORKSHOP_ID,
    token: '',
    osId: r.os_id ? String(r.os_id) : undefined,
    pixReceiver: r.pix_receiver ? String(r.pix_receiver) : undefined,
    decidedAt: r.decided_at ? new Date(r.decided_at as string).toISOString() : undefined,
    viewExpiresAt: r.view_expires_at ? new Date(r.view_expires_at as string).toISOString() : undefined,
    revokedAt: r.revoked_at ? new Date(r.revoked_at as string).toISOString() : undefined,
    caseId: r.case_id ? String(r.case_id) : undefined,
    plate: String(r.plate),
    chassis: r.chassis ? String(r.chassis) : undefined,
    vehicleLabel: String(r.vehicle_label || ''),
    workshop: r.workshop ? String(r.workshop) : undefined,
    problemName: r.problem_name ? String(r.problem_name) : undefined,
    diagnosticNotes: r.diagnostic_notes ? String(r.diagnostic_notes) : undefined,
    budgetTotal: r.budget_total != null ? Number(r.budget_total) : undefined,
    budgetItems: budgetItems || undefined,
    status: String(r.status) as ApprovalStatus,
    createdAt: new Date(r.created_at as string).toISOString(),
    updatedAt: new Date(r.updated_at as string).toISOString(),
    expiresAt: new Date(r.expires_at as string).toISOString(),
    decidedBy: r.decided_by ? String(r.decided_by) : undefined,
    decisionNote: r.decision_note ? String(r.decision_note) : undefined,
    requesterName: r.requester_name ? String(r.requester_name) : undefined,
    kind: r.kind === 'cliente' ? 'cliente' : 'locadora',
    pixKey: r.pix_key ? String(r.pix_key) : undefined,
    contactWhatsapp: r.contact_whatsapp ? String(r.contact_whatsapp) : undefined,
    contactEmail: r.contact_email ? String(r.contact_email) : undefined,
    deadlineText: r.deadline_text ? String(r.deadline_text) : undefined,
    evidence: Array.isArray(r.evidence) ? (r.evidence as ApprovalRequest['evidence']) : undefined,
    partsProof: Array.isArray(r.parts_proof) ? (r.parts_proof as PartProofItem[]) : undefined,
    cheapChecks: Array.isArray(r.cheap_checks) ? (r.cheap_checks as CheapCheck[]) : undefined,
    paymentStatus: (r.payment_status as ApprovalRequest['paymentStatus']) || 'none',
    paymentConfirmedAt: r.payment_confirmed_at ? new Date(r.payment_confirmed_at as string).toISOString() : undefined,
    decidedIp: r.decided_ip ? String(r.decided_ip) : undefined,
    decidedUa: r.decided_ua ? String(r.decided_ua) : undefined,
    version: r.version != null ? Number(r.version) : 1,
    parentId: r.parent_id ? String(r.parent_id) : undefined,
  };
}

export async function ensureApprovalSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (global.__henizaApprovalSchemaReady) return ensurePlatformSchema();
  const res = await query(`
    CREATE TABLE IF NOT EXISTS heniza_approvals (
      id              TEXT PRIMARY KEY,
      token           TEXT NOT NULL UNIQUE,
      case_id         TEXT,
      plate           TEXT NOT NULL,
      chassis         TEXT,
      vehicle_label   TEXT NOT NULL DEFAULT '',
      workshop        TEXT,
      problem_name    TEXT,
      diagnostic_notes TEXT,
      budget_total    DOUBLE PRECISION,
      budget_items    JSONB,
      status          TEXT NOT NULL DEFAULT 'pending',
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at      TIMESTAMPTZ NOT NULL,
      decided_by      TEXT,
      decision_note   TEXT,
      requester_name  TEXT,
      workshop_id     TEXT NOT NULL DEFAULT '${DEFAULT_WORKSHOP_ID}'
    );
    CREATE INDEX IF NOT EXISTS idx_heniza_approvals_token ON heniza_approvals (token);
    CREATE INDEX IF NOT EXISTS idx_heniza_approvals_plate ON heniza_approvals (plate);
    CREATE INDEX IF NOT EXISTS idx_heniza_approvals_status ON heniza_approvals (status);
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'locadora';
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS pix_key TEXT;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS contact_whatsapp TEXT;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS contact_email TEXT;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS deadline_text TEXT;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS evidence JSONB;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'none';
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS payment_confirmed_at TIMESTAMPTZ;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS decided_ip TEXT;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS decided_ua TEXT;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS parent_id TEXT;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS parts_proof JSONB;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS cheap_checks JSONB;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS os_id TEXT;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS pix_receiver TEXT;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS decided_at TIMESTAMPTZ;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS view_expires_at TIMESTAMPTZ;
    ALTER TABLE heniza_approvals ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;
    CREATE INDEX IF NOT EXISTS idx_heniza_approvals_os ON heniza_approvals (workshop_id, os_id);
  `);
  if (res) global.__henizaApprovalSchemaReady = true;
  if (!res) return false;
  return ensurePlatformSchema();
}

function expireIfNeeded(row: ApprovalRequest): ApprovalRequest {
  if (row.status === 'pending' && Date.parse(row.expiresAt) < Date.now()) {
    return { ...row, status: 'expired', linkExpired: true, updatedAt: new Date().toISOString() };
  }
  // Pós-decisão o link também vence: orçamento/fotos/Pix não ficam eternos.
  const viewEnd = row.viewExpiresAt
    || (row.decidedAt ? new Date(Date.parse(row.decidedAt) + 72 * 3600 * 1000).toISOString() : undefined);
  if ((row.status === 'approved' || row.status === 'rejected') && viewEnd && Date.parse(viewEnd) < Date.now()) {
    return { ...row, linkExpired: true };
  }
  return row;
}

export async function createApproval(
  input: Omit<
    ApprovalRequest,
    'id' | 'token' | 'status' | 'createdAt' | 'updatedAt' | 'expiresAt'
  > & { ttlHours?: number }
): Promise<ApprovalRequest> {
  assertMoneyStore();
  const workshopId = requireWorkshopId(input.workshopId);
  const now = new Date();
  const ttl = (input.ttlHours ?? 72) * 3600 * 1000;
  const row: ApprovalRequest = {
    ...input,
    workshopId,
    id: newId(),
    token: newToken(),
    status: 'pending',
    kind: input.kind || 'locadora',
    paymentStatus: 'none',
    version: input.version || 1,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ttl).toISOString(),
  };

  if (isPostgresEnabled()) {
    await ensureApprovalSchema();
    const res = await query(
      `INSERT INTO heniza_approvals (
        id, token, case_id, plate, chassis, vehicle_label, workshop,
        problem_name, diagnostic_notes, budget_total, budget_items,
        status, created_at, updated_at, expires_at, requester_name,
        kind, pix_key, contact_whatsapp, contact_email, deadline_text,
        evidence, payment_status, version, parent_id, parts_proof, cheap_checks, workshop_id, os_id, pix_receiver
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16,
        $17,$18,$19,$20,$21,$22::jsonb,$23,$24,$25,$26::jsonb,$27::jsonb,$28,$29,$30
      ) RETURNING *`,
      [
        row.id,
        hashToken(row.token),
        row.caseId || null,
        row.plate,
        row.chassis || null,
        row.vehicleLabel,
        row.workshop || null,
        row.problemName || null,
        row.diagnosticNotes || null,
        row.budgetTotal ?? null,
        JSON.stringify(row.budgetItems || []),
        row.status,
        row.createdAt,
        row.updatedAt,
        row.expiresAt,
        row.requesterName || null,
        row.kind || 'locadora',
        row.pixKey || null,
        row.contactWhatsapp || null,
        row.contactEmail || null,
        row.deadlineText || null,
        JSON.stringify(row.evidence || []),
        row.paymentStatus || 'none',
        row.version || 1,
        row.parentId || null,
        JSON.stringify(row.partsProof || []),
        JSON.stringify(row.cheapChecks || []),
        row.workshopId, row.osId || null, row.pixReceiver || null,
      ]
    );
    if (res?.rows?.[0]) return { ...rowFromDb(res.rows[0] as Record<string, unknown>), token: row.token };
    throw new MoneyStoreUnavailable();
  }

  byId().set(row.id, row);
  byToken().set(row.token, row.id);
  return row;
}

export async function getByToken(tok: string): Promise<ApprovalRequest | null> {
  if (isPostgresEnabled()) {
    await ensureApprovalSchema();
    const res = await query(`SELECT * FROM heniza_approvals WHERE token = $1 OR token = $2 LIMIT 1`, [hashToken(tok), tok]);
    if (res?.rows?.[0]) {
      let row = rowFromDb(res.rows[0] as Record<string, unknown>);
      const next = expireIfNeeded(row);
      if (next.status === 'expired' && row.status === 'pending') {
        await query(
          `UPDATE heniza_approvals SET status = 'expired', updated_at = NOW()
            WHERE workshop_id = $2 AND id = $1`,
          [row.id, row.workshopId]
        );
        row = next;
      }
      return { ...row, token: tok };
    }
    if (res) return null;
  }

  const id = byToken().get(tok);
  if (!id) return null;
  const row = byId().get(id);
  if (!row) return null;
  const next = expireIfNeeded(row);
  if (next !== row) byId().set(next.id, next);
  return next;
}

export async function getById(id: string, workshopId: string): Promise<ApprovalRequest | null> {
  const wid = requireWorkshopId(workshopId);
  if (isPostgresEnabled()) {
    await ensureApprovalSchema();
    const res = await query(
      `SELECT * FROM heniza_approvals WHERE workshop_id = $1 AND id = $2 LIMIT 1`,
      [wid, id]
    );
    if (res?.rows?.[0]) {
      return expireIfNeeded(rowFromDb(res.rows[0] as Record<string, unknown>));
    }
    if (res) return null;
  }
  const row = byId().get(id);
  if (!row || (row.workshopId || DEFAULT_WORKSHOP_ID) !== wid) return null;
  return { ...expireIfNeeded(row), token: '' };
}

export async function decide(
  tok: string,
  decision: 'approved' | 'rejected',
  note?: string,
  decidedBy?: string,
  meta?: { ip?: string; ua?: string }
): Promise<ApprovalRequest | null> {
  const current = await getByToken(tok);
  if (!current || current.status !== 'pending') return current;

  const updated: ApprovalRequest = {
    ...current,
    status: decision,
    decisionNote: note?.slice(0, 500),
    decidedBy: decidedBy?.slice(0, 120) || (current.kind === 'cliente' ? 'cliente' : 'locadora'),
    decidedIp: meta?.ip?.slice(0, 64),
    decidedUa: meta?.ua?.slice(0, 300),
    paymentStatus:
      decision === 'approved' && current.kind === 'cliente' && current.pixKey
        ? 'awaiting_receipt'
        : current.paymentStatus || 'none',
    decidedAt: new Date().toISOString(),
    viewExpiresAt: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (isPostgresEnabled()) {
    const res = await query(
      `UPDATE heniza_approvals
       SET status = $1, decision_note = $2, decided_by = $3, updated_at = $4,
           payment_status = $6, decided_ip = $7, decided_ua = $8,
           decided_at = $4, view_expires_at = $9
       WHERE (token = $5 OR token = $10) AND status = 'pending' AND revoked_at IS NULL
       RETURNING *`,
      [
        updated.status,
        updated.decisionNote || null,
        updated.decidedBy || null,
        updated.updatedAt,
        hashToken(tok),
        updated.paymentStatus || 'none',
        updated.decidedIp || null,
        updated.decidedUa || null, updated.viewExpiresAt, tok,
      ]
    );
    // WHERE usa $5=hash; token legado em claro entra pelo $10.
    if (res?.rows?.[0]) return { ...rowFromDb(res.rows[0] as Record<string, unknown>), token: tok };
    if (!res) throw new MoneyStoreUnavailable();
    return getByToken(tok);
  }

  byId().set(updated.id, updated);
  return updated;
}

export async function confirmPayment(id: string, workshopId: string, amount?: number): Promise<ApprovalRequest | null> {
  const wid = requireWorkshopId(workshopId);
  const current = await getById(id, wid);
  if (!current || current.status !== 'approved') return current;
  const total = current.budgetTotal ?? (current.budgetItems || []).reduce((sum, i) => sum + Number(i.estimatedCost || 0), 0);
  if (amount == null || amount + 0.01 < total) {
    throw new Error(`Valor conferido menor que o total de R$ ${total.toFixed(2)}. Baixa não feita.`);
  }
  const now = new Date().toISOString();
  if (isPostgresEnabled()) {
    const res = await query(
      `UPDATE heniza_approvals SET payment_status='confirmed', payment_confirmed_at=$2, updated_at=$2,
         view_expires_at = NOW() + INTERVAL '72 hours'
       WHERE workshop_id=$3 AND id=$1 RETURNING *`,
      [id, now, wid]
    );
    if (res?.rows?.[0]) return rowFromDb(res.rows[0] as Record<string, unknown>);
    throw new MoneyStoreUnavailable();
  }
  const updated = { ...current, paymentStatus: 'confirmed' as const, paymentConfirmedAt: now, updatedAt: now,
    viewExpiresAt: new Date(Date.now() + 72 * 3600 * 1000).toISOString() };
  byId().set(id, updated);
  return updated;
}

export async function listRecent(workshopId: string, limit = 40): Promise<ApprovalRequest[]> {
  const wid = requireWorkshopId(workshopId);
  if (isPostgresEnabled()) {
    await ensureApprovalSchema();
    const res = await query(
      `SELECT * FROM heniza_approvals WHERE workshop_id = $1 ORDER BY created_at DESC LIMIT $2`,
      [wid, limit]
    );
    if (res?.rows) {
      return res.rows.map((r) => expireIfNeeded(rowFromDb(r as Record<string, unknown>)));
    }
  }
  return Array.from(byId().values())
    .filter((row) => (row.workshopId || DEFAULT_WORKSHOP_ID) === wid)
    .map((row) => ({ ...expireIfNeeded(row), token: '' }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export async function healthPostgres(): Promise<{ ok: boolean; mode: string; error?: string }> {
  if (!isPostgresEnabled()) return { ok: true, mode: 'memory' };
  try {
    await ensureApprovalSchema();
    const res = await query(`SELECT COUNT(*)::int AS c FROM heniza_approvals`);
    return { ok: true, mode: 'postgres', error: res ? undefined : 'query null' };
  } catch (e: any) {
    return { ok: false, mode: 'postgres', error: e?.message || 'pg error' };
  }
}


/** Revoga link (nova versão do orçamento ou pedido do Financeiro). */
export async function revokeApproval(id: string, workshopId: string): Promise<boolean> {
  const wid = requireWorkshopId(workshopId);
  if (isPostgresEnabled()) {
    await ensureApprovalSchema();
    const res = await query(
      `UPDATE heniza_approvals SET status='revoked', revoked_at=NOW(), updated_at=NOW()
       WHERE workshop_id=$1 AND id=$2 AND status='pending' RETURNING id`, [wid, id]);
    return Boolean(res?.rows?.[0]);
  }
  const row = byId().get(id);
  if (!row || row.workshopId !== wid || row.status !== 'pending') return false;
  byId().set(id, { ...row, status: 'revoked', revokedAt: new Date().toISOString() });
  return true;
}

export async function revokePendingForOs(workshopId: string, osId: string): Promise<number> {
  const wid = requireWorkshopId(workshopId);
  if (isPostgresEnabled()) {
    await ensureApprovalSchema();
    const res = await query(
      `UPDATE heniza_approvals SET status='revoked', revoked_at=NOW(), updated_at=NOW()
       WHERE workshop_id=$1 AND os_id=$2 AND status='pending' RETURNING id`, [wid, osId]);
    return res?.rows?.length || 0;
  }
  let n = 0;
  for (const row of byId().values()) {
    if (row.workshopId === wid && row.osId === osId && row.status === 'pending') {
      byId().set(row.id, { ...row, status: 'revoked', revokedAt: new Date().toISOString() }); n += 1;
    }
  }
  return n;
}
