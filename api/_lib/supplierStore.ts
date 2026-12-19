/**
 * Fornecedores da oficina — logística reversa e peças (isolados por oficina).
 * Referências nacionais vêm marcadas (isReference) e editáveis/desativáveis,
 * sem telefone inventado: a oficina preenche o contato local. Cada oficina
 * recebe as SUAS referências (seed por oficina); editar uma não afeta outra.
 */
import { isPostgresEnabled, query } from './pg.js';
import {
  DEFAULT_WORKSHOP_ID,
  ensurePlatformSchema,
  getWorkshopRecord,
  markSuppliersSeeded,
  requireWorkshopId,
} from './platformStore.js';

export type SupplierKind = 'reverse' | 'parts';

/** Tipo do fornecedor de peças (cotação): distribuidora, autopeças,
 *  concessionária ou outro. Opcional: cadastro antigo fica sem tipo. */
export type SupplierType = 'distribuidora' | 'autopecas' | 'concessionaria' | 'outro';
export const SUPPLIER_TYPES: SupplierType[] = ['distribuidora', 'autopecas', 'concessionaria', 'outro'];

export type Supplier = {
  id: string;
  workshopId: string;
  kind: SupplierKind;
  /** parts: distribuidora | autopecas | concessionaria | outro */
  supplierType?: SupplierType;
  name: string;
  /** reverse: tipos de descarte que coleta; parts: marcas/linhas que atende */
  categories: string[];
  whatsapp?: string;
  email?: string;
  city?: string;
  area?: string;
  /** reverse: 'coleta' no local | 'entrega' a oficina leva | 'ambos' */
  pickupMode?: string;
  leadTime?: string;
  /** parts: condições (crédito de casco, desconto, pagamento) */
  terms?: string;
  notes?: string;
  active: boolean;
  isReference: boolean;
  createdAt: string;
  updatedAt: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaSuppliers: Supplier[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaSuppliersSchema: boolean | undefined;
}

const REVERSE_CATEGORIES = ['bateria', 'oleo_filtro_pneu', 'casco', 'catalisador', 'eletronico', 'sucata', 'geral'];

const REFERENCES: Array<Omit<Supplier, 'id' | 'workshopId' | 'createdAt' | 'updatedAt'>> = [
  {
    kind: 'reverse', name: 'Bateria — distribuidor / rede IBER (referência)',
    categories: ['bateria'], pickupMode: 'ambos', active: true, isReference: true,
    notes: 'Casco de bateria volta pelo distribuidor da nova / sistema IBER (iberbrasil.org.br). Preencha o contato do distribuidor local e exija comprovante — não venda casco a comprador sem licença.',
  },
  {
    kind: 'reverse', name: 'Pneu — rede Reciclanip (referência)',
    categories: ['oleo_filtro_pneu'], pickupMode: 'entrega', active: true, isReference: true,
    notes: 'Pneu inservível vai para ponto de coleta da rede Reciclanip (reciclanip.org.br), mantida por fabricantes/importadores. Preencha o ponto mais próximo.',
  },
  {
    kind: 'reverse', name: 'Óleo usado — coletor autorizado ANP (referência)',
    categories: ['oleo_filtro_pneu'], pickupMode: 'coleta', active: true, isReference: true,
    notes: 'Óleo usado só para coletor autorizado pela ANP, com Certificado de Coleta. Preencha o coletor que atende sua cidade.',
  },
  {
    kind: 'reverse', name: 'Embalagem de óleo — Jogue Limpo (referência)',
    categories: ['oleo_filtro_pneu'], pickupMode: 'entrega', active: true, isReference: true,
    notes: 'Embalagens de óleo lubrificante pelo programa Jogue Limpo (joguelimpo.org.br). Preencha o ponto de entrega local.',
  },
];

function mem(): Supplier[] {
  if (!global.__henizaSuppliers) global.__henizaSuppliers = [];
  return global.__henizaSuppliers;
}

const mine = (supplier: Supplier, workshopId: string) =>
  (supplier.workshopId || DEFAULT_WORKSHOP_ID) === workshopId;

async function ensureSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) {
    await ensurePlatformSchema();
    return false;
  }
  if (global.__henizaSuppliersSchema) return ensurePlatformSchema();
  await query(`
    CREATE TABLE IF NOT EXISTS heniza_suppliers (
      id TEXT NOT NULL,
      kind TEXT NOT NULL,
      name TEXT NOT NULL,
      categories JSONB NOT NULL DEFAULT '[]'::jsonb,
      whatsapp TEXT, email TEXT, city TEXT, area TEXT,
      pickup_mode TEXT, lead_time TEXT, terms TEXT, notes TEXT,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      is_reference BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      workshop_id TEXT NOT NULL DEFAULT '${DEFAULT_WORKSHOP_ID}',
      supplier_type TEXT,
      PRIMARY KEY (workshop_id, id)
    );
    ALTER TABLE heniza_suppliers ADD COLUMN IF NOT EXISTS supplier_type TEXT;
    CREATE INDEX IF NOT EXISTS idx_suppliers_kind ON heniza_suppliers (kind, active);
  `);
  global.__henizaSuppliersSchema = true;
  return ensurePlatformSchema();
}

/**
 * Seed das referências nacionais PARA ESTA oficina (uma vez, marcado na
 * oficina). IDs determinísticos por oficina: re-seed não duplica e
 * apagar todas não faz voltar.
 */
export async function ensureSupplierSeed(workshopId: string): Promise<void> {
  const wid = requireWorkshopId(workshopId);
  const workshop = await getWorkshopRecord(wid).catch(() => null);
  if (!workshop || workshop.suppliersSeeded) return;
  const now = new Date().toISOString();
  const seeds: Supplier[] = REFERENCES.map((r, i) => ({
    ...r,
    id: `ref-${wid}-${i + 1}`.slice(0, 110),
    workshopId: wid,
    createdAt: now,
    updatedAt: now,
  }));
  if (await ensureSchema()) {
    for (const seed of seeds) {
      await query(
        `INSERT INTO heniza_suppliers
           (id,kind,name,categories,pickup_mode,notes,active,is_reference,created_at,updated_at,workshop_id)
         VALUES ($1,$2,$3,$4::jsonb,$5,$6,TRUE,TRUE,$7,$7,$8)
         ON CONFLICT (workshop_id, id) DO NOTHING`,
        [seed.id, seed.kind, seed.name, JSON.stringify(seed.categories),
         seed.pickupMode || null, seed.notes || null, now, wid]
      );
    }
  } else {
    const list = mem();
    for (const seed of seeds) {
      if (!list.some((x) => mine(x, wid) && x.id === seed.id)) list.push(seed);
    }
  }
  await markSuppliersSeeded(wid);
}

function fromDb(r: Record<string, unknown>): Supplier {
  let categories = r.categories as string[];
  if (typeof categories === 'string') { try { categories = JSON.parse(categories); } catch { categories = []; } }
  return {
    id: String(r.id),
    workshopId: r.workshop_id ? String(r.workshop_id) : DEFAULT_WORKSHOP_ID,
    kind: r.kind === 'parts' ? 'parts' : 'reverse',
    supplierType: SUPPLIER_TYPES.includes(r.supplier_type as SupplierType)
      ? (r.supplier_type as SupplierType) : undefined,
    name: String(r.name || ''),
    categories: Array.isArray(categories) ? categories.map(String) : [],
    whatsapp: r.whatsapp ? String(r.whatsapp) : undefined,
    email: r.email ? String(r.email) : undefined,
    city: r.city ? String(r.city) : undefined,
    area: r.area ? String(r.area) : undefined,
    pickupMode: r.pickup_mode ? String(r.pickup_mode) : undefined,
    leadTime: r.lead_time ? String(r.lead_time) : undefined,
    terms: r.terms ? String(r.terms) : undefined,
    notes: r.notes ? String(r.notes) : undefined,
    active: r.active !== false,
    isReference: Boolean(r.is_reference),
    createdAt: new Date(r.created_at as string).toISOString(),
    updatedAt: new Date(r.updated_at as string).toISOString(),
  };
}

const clean = (v: unknown, max = 200) => String(v || '').trim().slice(0, max) || undefined;

function sanitize(
  workshopId: string,
  input: Record<string, unknown>,
  existing?: Supplier
): Supplier | null {
  const kind: SupplierKind = input.kind === 'parts' || existing?.kind === 'parts' ? 'parts' : 'reverse';
  const name = clean(input.name, 140) || existing?.name;
  if (!name) return null;
  let categories: string[] = [];
  if (Array.isArray(input.categories)) {
    categories = input.categories.map((c) => String(c).trim().slice(0, 60)).filter(Boolean).slice(0, 12);
    if (kind === 'reverse') categories = categories.filter((c) => REVERSE_CATEGORIES.includes(c));
  } else if (existing) categories = existing.categories;
  const now = new Date().toISOString();
  return {
    id: existing?.id || `sup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    workshopId,
    kind,
    supplierType: SUPPLIER_TYPES.includes(input.supplierType as SupplierType)
      ? (input.supplierType as SupplierType)
      : input.supplierType === '' || input.supplierType === null
        ? undefined
        : existing?.supplierType,
    name, categories,
    whatsapp: clean(input.whatsapp, 30) ?? existing?.whatsapp,
    email: clean(input.email, 140) ?? existing?.email,
    city: clean(input.city, 80) ?? existing?.city,
    area: clean(input.area, 120) ?? existing?.area,
    pickupMode: ['coleta', 'entrega', 'ambos'].includes(String(input.pickupMode)) ? String(input.pickupMode) : existing?.pickupMode,
    leadTime: clean(input.leadTime, 80) ?? existing?.leadTime,
    terms: clean(input.terms, 300) ?? existing?.terms,
    notes: clean(input.notes, 500) ?? existing?.notes,
    active: input.active != null ? Boolean(input.active) : existing?.active !== false,
    isReference: existing?.isReference || false,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}

export async function listSuppliers(
  workshopId: string,
  kind?: string
): Promise<Supplier[]> {
  const wid = requireWorkshopId(workshopId);
  await ensureSupplierSeed(wid);
  if (await ensureSchema()) {
    const r = kind
      ? await query(
          `SELECT * FROM heniza_suppliers WHERE workshop_id=$1 AND kind=$2
            ORDER BY is_reference DESC, name ASC`,
          [wid, kind]
        )
      : await query(
          `SELECT * FROM heniza_suppliers WHERE workshop_id=$1
            ORDER BY kind, is_reference DESC, name ASC`,
          [wid]
        );
    if (r) return r.rows.map((row) => fromDb(row as Record<string, unknown>));
  }
  return mem().filter((s) => mine(s, wid) && (!kind || s.kind === kind));
}

export async function upsertSupplier(
  workshopId: string,
  input: Record<string, unknown>
): Promise<Supplier | null> {
  const wid = requireWorkshopId(workshopId);
  const id = clean(input.id, 110);
  let existing: Supplier | undefined;
  // ID de outra oficina não existe aqui: vira cadastro novo nesta oficina.
  if (id) existing = (await listSuppliers(wid)).find((s) => s.id === id);
  const supplier = sanitize(wid, input, existing);
  if (!supplier) return null;
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_suppliers (id,kind,name,categories,whatsapp,email,city,area,pickup_mode,lead_time,terms,notes,active,is_reference,created_at,updated_at,workshop_id,supplier_type)
       VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       ON CONFLICT (workshop_id, id) DO UPDATE SET kind=EXCLUDED.kind, name=EXCLUDED.name, categories=EXCLUDED.categories,
         whatsapp=EXCLUDED.whatsapp, email=EXCLUDED.email, city=EXCLUDED.city, area=EXCLUDED.area,
         pickup_mode=EXCLUDED.pickup_mode, lead_time=EXCLUDED.lead_time, terms=EXCLUDED.terms,
         notes=EXCLUDED.notes, active=EXCLUDED.active, updated_at=EXCLUDED.updated_at,
         supplier_type=EXCLUDED.supplier_type
       RETURNING *`,
      [supplier.id, supplier.kind, supplier.name, JSON.stringify(supplier.categories),
       supplier.whatsapp || null, supplier.email || null, supplier.city || null, supplier.area || null,
       supplier.pickupMode || null, supplier.leadTime || null, supplier.terms || null, supplier.notes || null,
       supplier.active, supplier.isReference, supplier.createdAt, supplier.updatedAt, wid,
       supplier.supplierType || null]
    );
    if (r?.rows?.[0]) return fromDb(r.rows[0] as Record<string, unknown>);
  }
  const list = mem();
  const idx = list.findIndex((s) => mine(s, wid) && s.id === supplier.id);
  if (idx >= 0) list[idx] = supplier; else list.push(supplier);
  return supplier;
}

export async function deleteSupplier(
  workshopId: string,
  id: string
): Promise<boolean> {
  const wid = requireWorkshopId(workshopId);
  if (!id) return false;
  if (await ensureSchema()) {
    const r = await query(
      `DELETE FROM heniza_suppliers WHERE workshop_id=$1 AND id=$2 RETURNING id`,
      [wid, id]
    );
    if (r) return r.rows.length > 0;
  }
  const list = mem();
  const idx = list.findIndex((s) => mine(s, wid) && s.id === id);
  if (idx < 0) return false;
  list.splice(idx, 1);
  return true;
}
