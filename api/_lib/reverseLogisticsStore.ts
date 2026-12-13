/**
 * Logística reversa das peças usadas — fila até a baixa com comprovante.
 * Etiqueta PV-xxxx é o rastreio. Sem dado de cliente: peça, destino e valor.
 */
import { isPostgresEnabled, query } from './pg.js';
import { DEFAULT_WORKSHOP_ID, ensurePlatformSchema, requireWorkshopId } from './platformStore.js';

export type ReverseItem = {
  id: string;
  workshopId: string;
  label: string;
  partName: string;
  category: string;
  destination: string;
  supplier?: string;
  creditBrl?: number;
  creditConfirmed: boolean;
  creditOwner?: string;
  dueDate?: string;
  status: 'prevista' | 'aguardando' | 'baixada' | 'cancelada';
  supplierId?: string;
  sourceKey?: string;
  approvalId?: string;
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

async function ensureSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) {
    await ensurePlatformSchema();
    return false;
  }
  if (global.__henizaReverseSchema) return ensurePlatformSchema();
  await query(`
    CREATE TABLE IF NOT EXISTS heniza_reverse_logistics (
      id TEXT NOT NULL,
      label TEXT NOT NULL,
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
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      workshop_id TEXT NOT NULL DEFAULT '${DEFAULT_WORKSHOP_ID}',
      PRIMARY KEY (workshop_id, id)
    );
    CREATE INDEX IF NOT EXISTS idx_reverse_status ON heniza_reverse_logistics (status, created_at DESC);
    ALTER TABLE heniza_reverse_logistics ADD COLUMN IF NOT EXISTS supplier_id TEXT;
    ALTER TABLE heniza_reverse_logistics ADD COLUMN IF NOT EXISTS source_key TEXT;
    ALTER TABLE heniza_reverse_logistics ADD COLUMN IF NOT EXISTS approval_id TEXT;
  `);
  global.__henizaReverseSchema = true;
  return ensurePlatformSchema();
}

function fromDb(r: Record<string, unknown>): ReverseItem {
  return {
    id: String(r.id),
    workshopId: r.workshop_id ? String(r.workshop_id) : DEFAULT_WORKSHOP_ID,
    label: String(r.label),
    partName: String(r.part_name || ''),
    category: String(r.category || 'descarte'),
    destination: String(r.destination || 'guardada'),
    supplier: r.supplier ? String(r.supplier) : undefined,
    creditBrl: r.credit_brl != null ? Number(r.credit_brl) : undefined,
    creditConfirmed: Boolean(r.credit_confirmed),
    creditOwner: r.credit_owner ? String(r.credit_owner) : undefined,
    dueDate: r.due_date ? new Date(r.due_date as string).toISOString().slice(0, 10) : undefined,
    status: ['prevista', 'baixada', 'cancelada'].includes(String(r.status)) ? (r.status as ReverseItem['status']) : 'aguardando',
    supplierId: r.supplier_id ? String(r.supplier_id) : undefined,
    sourceKey: r.source_key ? String(r.source_key) : undefined,
    approvalId: r.approval_id ? String(r.approval_id) : undefined,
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

export async function registerReverseItem(
  workshopId: string,
  input: Record<string, unknown>
): Promise<ReverseItem | null> {
  const wid = requireWorkshopId(workshopId);
  const label = clean(input.label, 20);
  const partName = clean(input.partName, 120);
  if (!label || !partName) return null;
  const item: ReverseItem = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    workshopId: wid,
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
    // Entrada prevista (aprovação) com a mesma peça adota a etiqueta real da velha.
    const planned = await query(
      `SELECT id FROM heniza_reverse_logistics
       WHERE workshop_id=$3 AND status='prevista' AND lower(part_name)=lower($1)
         AND NOT EXISTS (
           SELECT 1 FROM heniza_reverse_logistics WHERE workshop_id=$3 AND label=$2
         )
       ORDER BY created_at ASC LIMIT 1`,
      [partName, label, wid]
    );
    if (planned?.rows?.[0]) {
      const adopted = await query(
        `UPDATE heniza_reverse_logistics SET label=$2, status='aguardando', category=$3, destination=$4,
           supplier=COALESCE($5,supplier), credit_brl=COALESCE($6,credit_brl),
           credit_confirmed=$7, credit_owner=COALESCE($8,credit_owner), due_date=COALESCE($9,due_date)
         WHERE workshop_id=$10 AND id=$1 RETURNING *`,
        [(planned.rows[0] as any).id, label, item.category, item.destination, item.supplier || null,
         item.creditBrl ?? null, item.creditConfirmed, item.creditOwner || null, item.dueDate || null, wid]
      );
      if (adopted?.rows?.[0]) return fromDb(adopted.rows[0] as Record<string, unknown>);
    }
    const r = await query(
      `INSERT INTO heniza_reverse_logistics (id,label,part_name,category,destination,supplier,credit_brl,credit_confirmed,credit_owner,due_date,workshop_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       ON CONFLICT (workshop_id, label) DO UPDATE SET part_name=EXCLUDED.part_name, category=EXCLUDED.category,
         destination=EXCLUDED.destination, supplier=EXCLUDED.supplier, credit_brl=EXCLUDED.credit_brl,
         credit_confirmed=EXCLUDED.credit_confirmed, credit_owner=EXCLUDED.credit_owner, due_date=EXCLUDED.due_date
       RETURNING *`,
      [item.id, item.label, item.partName, item.category, item.destination, item.supplier || null,
       item.creditBrl ?? null, item.creditConfirmed, item.creditOwner || null, item.dueDate || null, wid]
    );
    if (r?.rows?.[0]) return fromDb(r.rows[0] as Record<string, unknown>);
  }
  const mine = (i: ReverseItem) => (i.workshopId || DEFAULT_WORKSHOP_ID) === wid;
  const existing = mem().find((i) => mine(i) && i.label === label);
  if (existing) { Object.assign(existing, item, { id: existing.id, status: existing.status === 'prevista' ? 'aguardando' : existing.status }); return existing; }
  const plannedMem = mem().find((i) => mine(i) && i.status === 'prevista' && i.partName.toLowerCase() === partName.toLowerCase());
  if (plannedMem) {
    Object.assign(plannedMem, item, { id: plannedMem.id, sourceKey: plannedMem.sourceKey, approvalId: plannedMem.approvalId, status: 'aguardando' as const });
    return plannedMem;
  }
  mem().unshift(item);
  return item;
}

export async function settleReverseItem(
  workshopId: string,
  input: Record<string, unknown>
): Promise<ReverseItem | null> {
  const wid = requireWorkshopId(workshopId);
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
       WHERE workshop_id=$6 AND id=$1 RETURNING *`,
      [id, now, receipt || null, credit ?? null, clean(input.note, 300) || null, wid]
    );
    if (r?.rows?.[0]) return fromDb(r.rows[0] as Record<string, unknown>);
    if (r) return null;
  }
  const found = mem().find(
    (i) => i.id === id && (i.workshopId || DEFAULT_WORKSHOP_ID) === wid
  );
  if (!found) return null;
  found.status = 'baixada'; found.settledAt = now;
  if (receipt) found.receiptPhoto = receipt;
  if (credit != null) { found.creditBrl = credit; found.creditConfirmed = true; }
  found.settledNote = clean(input.note, 300) || found.settledNote;
  return found;
}

export async function listReverseItems(
  workshopId: string,
  limit = 200
): Promise<ReverseItem[]> {
  const wid = requireWorkshopId(workshopId);
  if (isPostgresEnabled()) {
    await ensureSchema();
    const r = await query(
      `SELECT * FROM heniza_reverse_logistics WHERE workshop_id=$1
        ORDER BY (status IN ('prevista','aguardando')) DESC, created_at DESC LIMIT $2`,
      [wid, limit]
    );
    if (r) return r.rows.map((row) => fromDb(row as Record<string, unknown>));
  }
  return mem()
    .filter((i) => (i.workshopId || DEFAULT_WORKSHOP_ID) === wid)
    .slice(0, limit);
}

export async function reverseStats(workshopId: string) {
  const items = await listReverseItems(workshopId, 500);
  const settled = items.filter((i) => i.status === 'baixada');
  const awaiting = items.filter((i) => i.status === 'aguardando');
  const planned = items.filter((i) => i.status === 'prevista');
  const correct = settled.filter((i) => i.destination !== 'descartada' || i.category === 'descarte').length;
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const creditMonth = settled
    .filter((i) => i.creditConfirmed && i.settledAt && Date.parse(i.settledAt) >= monthStart.getTime())
    .reduce((sum, i) => sum + (i.creditBrl || 0), 0);
  return {
    total: items.length,
    awaiting: awaiting.length,
    planned: planned.length,
    settled: settled.length,
    correctRate: settled.length ? Math.round((correct / settled.length) * 100) : null,
    creditMonthBrl: Math.round(creditMonth * 100) / 100,
    postgres: isPostgresEnabled(),
  };
}


const normPart = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function suggestCategory(partName: string): string {
  const n = normPart(partName);
  if (/catalisador/.test(n)) return 'catalisador';
  if (/bateria/.test(n)) return 'bateria';
  if (/oleo|filtro|pneu/.test(n)) return 'oleo_filtro_pneu';
  if (/alternador|partida|compressor|direcao|turbina|bomba|arranque|cambio/.test(n)) return 'casco';
  if (/modulo|central|ecu|sensor|placa/.test(n)) return 'eletronico';
  if (/disco|pastilha|amortecedor|bandeja|terminal|pivo|rolamento|radiador|escapamento|silencioso/.test(n)) return 'sucata';
  return 'descarte';
}

function newLabel(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) code += chars[Math.floor(Math.random() * chars.length)];
  return `PV-${code}`;
}

export type PlannedPart = { name: string; category?: string; label?: string; supplier?: string; creditBrl?: number; creditOwner?: string };

/**
 * Aprovação gera entrada prevista por peça (aguardando troca/retirada da velha).
 * sourceKey = raiz da aprovação + peça: reaprovar/versão nova não duplica;
 * peça que saiu da lista aprovada tem a prevista cancelada.
 */
export async function syncPlannedFromApproval(
  workshopId: string,
  rootKey: string,
  approvalId: string,
  parts: PlannedPart[]
): Promise<ReverseItem[]> {
  const wid = requireWorkshopId(workshopId);
  const cleanParts = parts.filter((p) => p?.name).slice(0, 12);
  const wanted = new Set(cleanParts.map((p) => `${rootKey}:${normPart(p.name)}`));
  const out: ReverseItem[] = [];

  if (isPostgresEnabled()) {
    await ensureSchema();
    // cancela previstas desta raiz que não estão mais aprovadas
    await query(
      `UPDATE heniza_reverse_logistics SET status='cancelada'
       WHERE workshop_id=$3 AND status='prevista' AND source_key LIKE $1
         AND NOT (source_key = ANY($2::text[]))`,
      [`${rootKey}:%`, Array.from(wanted), wid]
    );
    for (const part of cleanParts) {
      const sourceKey = `${rootKey}:${normPart(part.name)}`;
      const category = CATEGORIES.includes(String(part.category)) ? String(part.category) : suggestCategory(part.name);
      const r = await query(
        `INSERT INTO heniza_reverse_logistics (id,label,part_name,category,destination,supplier,credit_brl,credit_owner,status,source_key,approval_id,workshop_id)
         VALUES ($1,$2,$3,$4,'guardada',$5,$6,$7,'prevista',$8,$9,$11)
         ON CONFLICT (workshop_id, source_key) WHERE source_key IS NOT NULL DO UPDATE SET
           approval_id=EXCLUDED.approval_id,
           status=CASE WHEN heniza_reverse_logistics.status='cancelada' THEN 'prevista' ELSE heniza_reverse_logistics.status END,
           label=CASE WHEN $10::text IS NOT NULL AND heniza_reverse_logistics.status='prevista' THEN $10 ELSE heniza_reverse_logistics.label END
         RETURNING *`,
        [`rev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, part.label || newLabel(),
         part.name.slice(0, 120), category, part.supplier || null,
         part.creditBrl != null && Number.isFinite(Number(part.creditBrl)) ? Math.max(0, Number(part.creditBrl)) : null,
         ['oficina', 'cliente'].includes(String(part.creditOwner)) ? String(part.creditOwner) : null,
         sourceKey, approvalId, part.label || null, wid]
      );
      if (r?.rows?.[0]) out.push(fromDb(r.rows[0] as Record<string, unknown>));
    }
    return out;
  }

  for (const item of mem()) {
    if ((item.workshopId || DEFAULT_WORKSHOP_ID) !== wid) continue;
    if (item.status === 'prevista' && item.sourceKey?.startsWith(`${rootKey}:`) && !wanted.has(item.sourceKey)) {
      item.status = 'cancelada';
    }
  }
  for (const part of cleanParts) {
    const sourceKey = `${rootKey}:${normPart(part.name)}`;
    const existing = mem().find(
      (i) => (i.workshopId || DEFAULT_WORKSHOP_ID) === wid && i.sourceKey === sourceKey
    );
    if (existing) {
      existing.approvalId = approvalId;
      if (existing.status === 'cancelada') existing.status = 'prevista';
      if (part.label && existing.status === 'prevista') existing.label = part.label;
      out.push(existing);
      continue;
    }
    const item: ReverseItem = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      workshopId: wid,
      label: part.label || newLabel(),
      partName: part.name.slice(0, 120),
      category: CATEGORIES.includes(String(part.category)) ? String(part.category) : suggestCategory(part.name),
      destination: 'guardada',
      supplier: part.supplier,
      creditBrl: part.creditBrl,
      creditConfirmed: false,
      creditOwner: part.creditOwner,
      status: 'prevista',
      sourceKey,
      approvalId,
      createdAt: new Date().toISOString(),
    };
    mem().unshift(item);
    out.push(item);
  }
  return out;
}

export async function cancelPlannedForRoot(
  workshopId: string,
  rootKey: string
): Promise<number> {
  const wid = requireWorkshopId(workshopId);
  if (isPostgresEnabled()) {
    await ensureSchema();
    const r = await query(
      `UPDATE heniza_reverse_logistics SET status='cancelada'
        WHERE workshop_id=$2 AND status='prevista' AND source_key LIKE $1 RETURNING id`,
      [`${rootKey}:%`, wid]
    );
    if (r) return r.rows.length;
  }
  let n = 0;
  for (const item of mem()) {
    if ((item.workshopId || DEFAULT_WORKSHOP_ID) !== wid) continue;
    if (item.status === 'prevista' && item.sourceKey?.startsWith(`${rootKey}:`)) { item.status = 'cancelada'; n += 1; }
  }
  return n;
}

export async function assignReverseSupplier(
  workshopId: string,
  input: Record<string, unknown>
): Promise<ReverseItem | null> {
  const wid = requireWorkshopId(workshopId);
  const id = clean(input.id, 80);
  if (!id) return null;
  const supplier = clean(input.supplier, 120);
  const supplierId = clean(input.supplierId, 80);
  const destination = DESTINATIONS.includes(String(input.destination)) ? String(input.destination) : undefined;
  if (isPostgresEnabled()) {
    await ensureSchema();
    const r = await query(
      `UPDATE heniza_reverse_logistics SET supplier=COALESCE($2,supplier), supplier_id=$3,
         destination=COALESCE($4,destination)
       WHERE workshop_id=$5 AND id=$1 AND status IN ('prevista','aguardando') RETURNING *`,
      [id, supplier || null, supplierId || null, destination || null, wid]
    );
    if (r?.rows?.[0]) return fromDb(r.rows[0] as Record<string, unknown>);
    if (r) return null;
  }
  const found = mem().find(
    (i) => (i.workshopId || DEFAULT_WORKSHOP_ID) === wid && i.id === id &&
      (i.status === 'prevista' || i.status === 'aguardando')
  );
  if (!found) return null;
  if (supplier) found.supplier = supplier;
  found.supplierId = supplierId;
  if (destination) found.destination = destination;
  return found;
}
