/**
 * Logística reversa das peças usadas — fila até a baixa com comprovante.
 * Etiqueta PV-xxxx é o rastreio. Sem dado de cliente: peça, destino e valor.
 */
import { isPostgresEnabled, query } from './pg.js';

export type ReverseItem = {
  id: string;
  label: string;
  partName: string;
  category: string;
  destination: string;
  supplier?: string;
  creditBrl?: number;
  creditConfirmed: boolean;
  creditOwner?: string;
  dueDate?: string;
  status: 'aguardando' | 'baixada';
  receiptPhoto?: string;
  settledAt?: string;
  settledNote?: string;
  createdAt: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaReverse: ReverseItem[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaReverseSchema: boolean | undefined;
}

function mem(): ReverseItem[] {
  if (!global.__henizaReverse) global.__henizaReverse = [];
  return global.__henizaReverse;
}

async function ensureSchema(): Promise<void> {
  if (!isPostgresEnabled() || global.__henizaReverseSchema) return;
  await query(`
    CREATE TABLE IF NOT EXISTS heniza_reverse_logistics (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL UNIQUE,
      part_name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'descarte',
      destination TEXT NOT NULL DEFAULT 'guardada',
      supplier TEXT,
      credit_brl NUMERIC,
      credit_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
      credit_owner TEXT,
      due_date DATE,
      status TEXT NOT NULL DEFAULT 'aguardando',
      receipt_photo TEXT,
      settled_at TIMESTAMPTZ,
      settled_note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_reverse_status ON heniza_reverse_logistics (status, created_at DESC);
  `);
  global.__henizaReverseSchema = true;
}

function fromDb(r: Record<string, unknown>): ReverseItem {
  return {
    id: String(r.id),
    label: String(r.label),
    partName: String(r.part_name || ''),
    category: String(r.category || 'descarte'),
    destination: String(r.destination || 'guardada'),
    supplier: r.supplier ? String(r.supplier) : undefined,
    creditBrl: r.credit_brl != null ? Number(r.credit_brl) : undefined,
    creditConfirmed: Boolean(r.credit_confirmed),
    creditOwner: r.credit_owner ? String(r.credit_owner) : undefined,
    dueDate: r.due_date ? new Date(r.due_date as string).toISOString().slice(0, 10) : undefined,
    status: r.status === 'baixada' ? 'baixada' : 'aguardando',
    receiptPhoto: r.receipt_photo ? String(r.receipt_photo) : undefined,
    settledAt: r.settled_at ? new Date(r.settled_at as string).toISOString() : undefined,
    settledNote: r.settled_note ? String(r.settled_note) : undefined,
    createdAt: new Date(r.created_at as string).toISOString(),
  };
}

const CATEGORIES = ['casco', 'bateria', 'oleo_filtro_pneu', 'catalisador', 'eletronico', 'sucata', 'descarte'];
const DESTINATIONS = ['devolvida', 'casco_fornecedor', 'coletor', 'guardada', 'descartada'];
const clean = (v: unknown, max = 200) => String(v || '').trim().slice(0, max) || undefined;
const IMG_RE = /^data:image\/(jpeg|png|webp);base64,/;

export async function registerReverseItem(input: Record<string, unknown>): Promise<ReverseItem | null> {
  const label = clean(input.label, 20);
  const partName = clean(input.partName, 120);
  if (!label || !partName) return null;
  const item: ReverseItem = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label,
    partName,
    category: CATEGORIES.includes(String(input.category)) ? String(input.category) : 'descarte',
    destination: DESTINATIONS.includes(String(input.destination)) ? String(input.destination) : 'guardada',
    supplier: clean(input.supplier, 120),
    creditBrl: input.creditBrl != null && input.creditBrl !== '' && Number.isFinite(Number(input.creditBrl))
      ? Math.max(0, Number(input.creditBrl)) : undefined,
    creditConfirmed: Boolean(input.creditConfirmed),
    creditOwner: ['oficina', 'cliente'].includes(String(input.creditOwner)) ? String(input.creditOwner) : undefined,
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(String(input.dueDate || '')) ? String(input.dueDate) : undefined,
    status: 'aguardando',
    createdAt: new Date().toISOString(),
  };
  if (isPostgresEnabled()) {
    await ensureSchema();
    const r = await query(
      `INSERT INTO heniza_reverse_logistics (id,label,part_name,category,destination,supplier,credit_brl,credit_confirmed,credit_owner,due_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (label) DO UPDATE SET part_name=EXCLUDED.part_name, category=EXCLUDED.category,
         destination=EXCLUDED.destination, supplier=EXCLUDED.supplier, credit_brl=EXCLUDED.credit_brl,
         credit_confirmed=EXCLUDED.credit_confirmed, credit_owner=EXCLUDED.credit_owner, due_date=EXCLUDED.due_date
       RETURNING *`,
      [item.id, item.label, item.partName, item.category, item.destination, item.supplier || null,
       item.creditBrl ?? null, item.creditConfirmed, item.creditOwner || null, item.dueDate || null]
    );
    if (r?.rows?.[0]) return fromDb(r.rows[0] as Record<string, unknown>);
  }
  const existing = mem().find((i) => i.label === label);
  if (existing) { Object.assign(existing, item, { id: existing.id, status: existing.status }); return existing; }
  mem().unshift(item);
  return item;
}

export async function settleReverseItem(input: Record<string, unknown>): Promise<ReverseItem | null> {
  const id = clean(input.id, 80);
  if (!id) return null;
  const receipt = typeof input.receiptPhoto === 'string' && IMG_RE.test(input.receiptPhoto) && input.receiptPhoto.length < 750_000
    ? input.receiptPhoto : undefined;
  const credit = input.creditBrl != null && input.creditBrl !== '' && Number.isFinite(Number(input.creditBrl))
    ? Math.max(0, Number(input.creditBrl)) : undefined;
  const now = new Date().toISOString();
  if (isPostgresEnabled()) {
    await ensureSchema();
    const r = await query(
      `UPDATE heniza_reverse_logistics SET status='baixada', settled_at=$2,
         receipt_photo=COALESCE($3, receipt_photo),
         credit_brl=COALESCE($4, credit_brl),
         credit_confirmed=CASE WHEN $4 IS NOT NULL THEN TRUE ELSE credit_confirmed END,
         settled_note=COALESCE($5, settled_note)
       WHERE id=$1 RETURNING *`,
      [id, now, receipt || null, credit ?? null, clean(input.note, 300) || null]
    );
    if (r?.rows?.[0]) return fromDb(r.rows[0] as Record<string, unknown>);
    if (r) return null;
  }
  const found = mem().find((i) => i.id === id);
  if (!found) return null;
  found.status = 'baixada'; found.settledAt = now;
  if (receipt) found.receiptPhoto = receipt;
  if (credit != null) { found.creditBrl = credit; found.creditConfirmed = true; }
  found.settledNote = clean(input.note, 300) || found.settledNote;
  return found;
}

export async function listReverseItems(limit = 200): Promise<ReverseItem[]> {
  if (isPostgresEnabled()) {
    await ensureSchema();
    const r = await query(
      `SELECT * FROM heniza_reverse_logistics ORDER BY (status='aguardando') DESC, created_at DESC LIMIT $1`,
      [limit]
    );
    if (r) return r.rows.map((row) => fromDb(row as Record<string, unknown>));
  }
  return mem().slice(0, limit);
}

export async function reverseStats() {
  const items = await listReverseItems(500);
  const settled = items.filter((i) => i.status === 'baixada');
  const awaiting = items.filter((i) => i.status === 'aguardando');
  const correct = settled.filter((i) => i.destination !== 'descartada' || i.category === 'descarte').length;
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const creditMonth = settled
    .filter((i) => i.creditConfirmed && i.settledAt && Date.parse(i.settledAt) >= monthStart.getTime())
    .reduce((sum, i) => sum + (i.creditBrl || 0), 0);
  return {
    total: items.length,
    awaiting: awaiting.length,
    settled: settled.length,
    correctRate: settled.length ? Math.round((correct / settled.length) * 100) : null,
    creditMonthBrl: Math.round(creditMonth * 100) / 100,
    postgres: isPostgresEnabled(),
  };
}
