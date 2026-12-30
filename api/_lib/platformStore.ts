/**
 * Plataforma multi-oficina do OficIA.
 *
 * - heniza_workshops: oficinas da plataforma (principal + cadastradas).
 * - heniza_platform_invites: convites de cadastro (só hash do código).
 * - Migração idempotente: workshop_id + backfill p/ oficina principal +
 *   índices em todas as tabelas de dados, PK composta (workshop_id, id)
 *   onde o id pode se repetir entre oficinas e uniques escopadas
 *   (etiqueta/source_key da logística reversa).
 * - Guarda de sessão: resolve a oficina da sessão no servidor e recusa
 *   oficina suspensa (sessão antiga não passa), exceto platformAdmin.
 *
 * Sem Postgres cai para memória (mesma filosofia dos outros stores),
 * também isolada por oficina. Este módulo NÃO importa os stores de dados
 * (evita ciclo): contagens e migração de memória leem as tabelas/globals
 * diretamente.
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { authFromRequest, loadRemoteUsers, type TokenPayload } from './authTokens.js';
import { activeEducaCourseIds, activeEducaEnrollment } from './educaFinanceAgent.js';

export const DEFAULT_WORKSHOP_ID = 'oficina-principal';
export const SUSPENDED_MESSAGE =
  'Esta oficina está suspensa na plataforma OficIA. Os dados estão preservados — fale com a HENIZA para reativar o acesso.';

export type WorkshopStatus = 'teste' | 'ativa' | 'suspensa';
export const WORKSHOP_STATUSES: WorkshopStatus[] = ['teste', 'ativa', 'suspensa'];

export type Workshop = {
  id: string;
  name: string;
  document?: string;
  city?: string;
  state?: string;
  address?: string;
  whatsapp?: string;
  email?: string;
  pixKey?: string;
  pixReceiver?: string;
  approvalCeiling?: number;
  color?: string;
  /**
   * Consentimento para contribuir casos ANONIMIZADOS à base da plataforma
   * (propriedade HENIZA, fonte da Universidade OficIA). Padrão TRUE com termo no
   * cadastro; gestor pode desligar via update-workshop. Desligar para de
   * contribuir daí em diante; agregados já anonimizados não são apagados
   * (não identificam oficina/cliente).
   */
  contributeAnonymous: boolean;
  contributeConsentAt?: string;
  status: WorkshopStatus;
  /** Teste grátis de 7 dias (decisão do Tael, 2026-12-22): período
   * registrado no servidor; durante ele os 2% não são cobrados.
   * Depois continua no modelo sem mensalidade, sem cartão e sem
   * cobrança automática; dados preservados. */
  trialStartedAt?: string;
  trialEndsAt?: string;
  createdAt: string;
  updatedAt?: string;
  usersCount?: number;
  osCount?: number;
};

type StoredWorkshop = Workshop & { suppliersSeeded?: boolean };

export type WorkshopInput = {
  name: string;
  document?: string;
  city?: string;
  state?: string;
  address?: string;
  whatsapp?: string;
  email?: string;
  pixKey?: string;
  pixReceiver?: string;
  approvalCeiling?: number;
  color?: string;
  contributeAnonymous?: boolean;
};

export type PlatformInvite = {
  id: string;
  createdAt: string;
  expiresAt: string;
  usedAt?: string;
  note?: string;
};

type StoredInvite = PlatformInvite & {
  codeHash: string;
  usedByWorkshopId?: string;
  createdBy?: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaWorkshops: StoredWorkshop[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaPlatformInvites: StoredInvite[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaPlatformSchemaReady: boolean | undefined;
  // eslint-disable-next-line no-var
  var __henizaPlatformSchemaPromise: Promise<boolean> | undefined;
  // eslint-disable-next-line no-var
  var __henizaMemoryMigrated: boolean | undefined;
}

const memWorkshops = () => (global.__henizaWorkshops ??= []);
const memInvites = () => (global.__henizaPlatformInvites ??= []);
const nowIso = () => new Date().toISOString();
const clean = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max);

/** workshopId é obrigatório nos stores: sem default silencioso. */
export function requireWorkshopId(workshopId: string): string {
  const id = clean(workshopId, 120);
  if (!id) throw new Error('workshopId obrigatório');
  return id;
}

// ---------------------------------------------------------------------------
// Validação de entrada da oficina
// ---------------------------------------------------------------------------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizeWorkshopInput(
  raw: unknown,
  opts: { partial?: boolean } = {}
): { value: Partial<WorkshopInput>; error?: string } {
  if (!raw || typeof raw !== 'object') return { value: {}, error: 'Informe os dados da oficina.' };
  const input = raw as Record<string, unknown>;
  const value: Partial<WorkshopInput> = {};
  const has = (k: string) => Object.prototype.hasOwnProperty.call(input, k);

  if (!opts.partial || has('name')) {
    const name = clean(input.name, 120);
    if (name.length < 2) return { value, error: 'Informe o nome da oficina.' };
    value.name = name;
  }
  const optional: Array<[Exclude<keyof WorkshopInput, 'name' | 'state' | 'contributeAnonymous' | 'approvalCeiling'>, number]> = [
    ['document', 20], ['city', 80], ['address', 240], ['whatsapp', 24],
    ['email', 160], ['pixKey', 140], ['pixReceiver', 120], ['color', 16],
  ];
  for (const [key, max] of optional) {
    if (!has(key)) continue;
    const v = clean(input[key], max);
    // String vazia limpa o campo opcional (update parcial).
    value[key] = v || undefined;
  }
  if (has('state')) {
    const state = clean(input.state, 2).toUpperCase();
    if (state && !/^[A-Z]{2}$/.test(state)) return { value, error: 'UF deve ter 2 letras (ex.: SP).' };
    value.state = state || undefined;
  }
  if (value.email && !EMAIL_RE.test(value.email)) {
    return { value, error: 'E-mail da oficina inválido. Confira e tente de novo.' };
  }
  if (value.email) value.email = value.email.toLowerCase();
  if (value.color && !/^#[0-9a-fA-F]{6}$/.test(value.color)) {
    return { value, error: 'Cor inválida. Use o seletor de cor.' };
  }
  if (value.whatsapp) {
    const digits = value.whatsapp.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      return { value, error: 'WhatsApp da oficina inválido (DDD + número).' };
    }
  }
  if (value.document && !/^[\d.\-/ ]+$/.test(value.document)) {
    return { value, error: 'Documento da oficina inválido (CNPJ ou CPF).' };
  }
  if (has('approvalCeiling')) {
    const ceiling = Number(input.approvalCeiling);
    if (!Number.isFinite(ceiling) || ceiling < 0 || ceiling > 1000000) {
      return { value, error: 'Teto de aprovação inválido.' };
    }
    value.approvalCeiling = Math.round(ceiling * 100) / 100;
  }
  if (has('contributeAnonymous')) {
    if (typeof input.contributeAnonymous !== 'boolean') {
      return { value, error: 'Consentimento de contribuição inválido.' };
    }
    value.contributeAnonymous = input.contributeAnonymous;
  }
  return { value };
}

// ---------------------------------------------------------------------------
// Identidade da plataforma (HENIZA)
// ---------------------------------------------------------------------------

export function platformAdminEmail(): string {
  return (process.env.HENIZA_ADMIN_EMAIL || '').trim().toLowerCase();
}

export function isPlatformAdminEmail(email: string): boolean {
  const admin = platformAdminEmail();
  return Boolean(admin) && clean(email, 160).toLowerCase() === admin;
}

/** E-mails do env (admin + HENIZA_USERS_JSON) não podem virar usuário comum. */
export function isReservedEmail(email: string): boolean {
  const e = clean(email, 160).toLowerCase();
  if (!e) return false;
  return loadRemoteUsers().some((u) => u.email.toLowerCase() === e);
}

// ---------------------------------------------------------------------------
// Memória: oficina principal + migração de registros legados
// ---------------------------------------------------------------------------

function derivePrincipalNameFromMemory(): string {
  const fromEnv = clean(process.env.HENIZA_WORKSHOP_NAME, 120);
  if (fromEnv) return fromEnv;
  const g = global as Record<string, unknown>;
  const candidates: unknown[] = [];
  const users = g.__henizaSectorUsers as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(users)) candidates.push(...users.map((u) => u.workshop));
  for (const key of ['__henizaApprovals', '__henizaReceptions']) {
    const map = g[key] as Map<string, Record<string, unknown>> | undefined;
    if (map instanceof Map) candidates.push(...Array.from(map.values()).map((r) => r.workshop));
  }
  for (const c of candidates) {
    const name = clean(c, 120);
    // 'Diretoria' é o rótulo legado do login env, não nome de oficina.
    if (name && name.toLowerCase() !== 'diretoria') return name;
  }
  return 'Oficina principal HENIZA';
}

function ensureMemoryPrincipal(): StoredWorkshop {
  const list = memWorkshops();
  let principal = list.find((w) => w.id === DEFAULT_WORKSHOP_ID);
  if (!principal) {
    principal = {
      id: DEFAULT_WORKSHOP_ID,
      name: derivePrincipalNameFromMemory(),
      status: 'ativa',
      contributeAnonymous: true,
      approvalCeiling: 800,
      contributeConsentAt: nowIso(),
      createdAt: nowIso(),
      updatedAt: nowIso(),
      suppliersSeeded: false,
    };
    list.unshift(principal);
  }
  if (!global.__henizaMemoryMigrated) {
    global.__henizaMemoryMigrated = true;
    migrateMemoryRecords();
  }
  return principal;
}

/** Registros em memória sem workshopId (legado) pertencem à principal. */
function migrateMemoryRecords(): void {
  const g = global as Record<string, unknown>;
  const known = new Set(memWorkshops().map((w) => w.id));
  const fix = (rec: Record<string, unknown>) => {
    const wid = typeof rec.workshopId === 'string' ? rec.workshopId : '';
    if (!wid || !known.has(wid)) rec.workshopId = DEFAULT_WORKSHOP_ID;
  };
  for (const key of [
    '__henizaSectorUsers', '__henizaOsFlow', '__henizaLearning', '__henizaReverse',
    '__henizaSuppliers', '__henizaVideos', '__henizaFeed',
  ]) {
    const arr = g[key] as Array<Record<string, unknown>> | undefined;
    if (Array.isArray(arr)) arr.forEach(fix);
  }
  for (const key of ['__henizaApprovals', '__henizaReceptions', '__henizaCases']) {
    const map = g[key] as Map<string, Record<string, unknown>> | undefined;
    if (map instanceof Map) map.forEach(fix);
  }
}

// ---------------------------------------------------------------------------
// Schema / migração Postgres (idempotente)
// ---------------------------------------------------------------------------

const DATA_TABLES: Array<{ table: string; compositePk: boolean }> = [
  { table: 'heniza_shop_users', compositePk: false },
  { table: 'heniza_os_flow', compositePk: true },
  { table: 'heniza_approvals', compositePk: true },
  { table: 'heniza_receptions', compositePk: true },
  { table: 'heniza_learning_cases', compositePk: true },
  { table: 'heniza_reverse_logistics', compositePk: true },
  { table: 'heniza_suppliers', compositePk: true },
  { table: 'heniza_video_scripts', compositePk: true },
  { table: 'heniza_cases', compositePk: true },
  { table: 'heniza_feed', compositePk: true },
];

function migrationSql(): string {
  const blocks = DATA_TABLES.map(({ table, compositePk }) => `
    DO $$
    DECLARE
      v_pk_name text;
      v_pk_cols text;
    BEGIN
      IF to_regclass('public.${table}') IS NOT NULL THEN
        ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS workshop_id TEXT;
        UPDATE ${table} SET workshop_id = '${DEFAULT_WORKSHOP_ID}'
         WHERE workshop_id IS NULL OR workshop_id = ''
            OR workshop_id NOT IN (SELECT id FROM heniza_workshops);
        ALTER TABLE ${table} ALTER COLUMN workshop_id SET NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_${table}_workshop ON ${table} (workshop_id);
        ${table === 'heniza_shop_users'
          ? 'ALTER TABLE heniza_shop_users ADD COLUMN IF NOT EXISTS platform_admin BOOLEAN NOT NULL DEFAULT FALSE;'
          : ''}
        ${compositePk ? `
        SELECT conname,
               (SELECT string_agg(a.attname, ',' ORDER BY k.ord)
                  FROM unnest(conkey) WITH ORDINALITY AS k(attnum, ord)
                  JOIN pg_attribute a ON a.attrelid = conrelid AND a.attnum = k.attnum)
          INTO v_pk_name, v_pk_cols
          FROM pg_constraint
         WHERE conrelid = 'public.${table}'::regclass AND contype = 'p';
        IF v_pk_name IS NOT NULL AND v_pk_cols <> 'workshop_id,id' THEN
          EXECUTE format('ALTER TABLE ${table} DROP CONSTRAINT %I', v_pk_name);
          v_pk_name := NULL;
        END IF;
        IF v_pk_name IS NULL THEN
          ALTER TABLE ${table} ADD CONSTRAINT ${table}_pkey PRIMARY KEY (workshop_id, id);
        END IF;` : ''}
      END IF;
    END $$;`).join('\n');

  return `
    ${blocks}
    DO $$
    BEGIN
      IF to_regclass('public.heniza_reverse_logistics') IS NOT NULL THEN
        ALTER TABLE heniza_reverse_logistics
          DROP CONSTRAINT IF EXISTS heniza_reverse_logistics_label_key;
        DROP INDEX IF EXISTS idx_reverse_source_key;
        CREATE UNIQUE INDEX IF NOT EXISTS idx_reverse_workshop_label
          ON heniza_reverse_logistics (workshop_id, label);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_reverse_workshop_source
          ON heniza_reverse_logistics (workshop_id, source_key)
          WHERE source_key IS NOT NULL;
      END IF;
      IF to_regclass('public.heniza_suppliers') IS NOT NULL THEN
        UPDATE heniza_workshops SET suppliers_seeded = TRUE
         WHERE id = '${DEFAULT_WORKSHOP_ID}'
           AND EXISTS (SELECT 1 FROM heniza_suppliers WHERE workshop_id = '${DEFAULT_WORKSHOP_ID}');
      END IF;
    END $$;
  `;
}

async function derivePrincipalNameFromDb(): Promise<string> {
  const fromEnv = clean(process.env.HENIZA_WORKSHOP_NAME, 120);
  if (fromEnv) return fromEnv;
  const attempts = [
    `SELECT workshop AS name FROM heniza_shop_users
      WHERE workshop IS NOT NULL AND workshop <> '' AND lower(workshop) <> 'diretoria'
      ORDER BY created_at ASC LIMIT 1`,
    `SELECT workshop AS name FROM heniza_approvals
      WHERE workshop IS NOT NULL AND workshop <> '' ORDER BY created_at ASC LIMIT 1`,
    `SELECT workshop AS name FROM heniza_receptions
      WHERE workshop IS NOT NULL AND workshop <> '' ORDER BY created_at ASC LIMIT 1`,
  ];
  for (const sql of attempts) {
    const r = await query(sql);
    const name = clean((r?.rows?.[0] as Record<string, unknown> | undefined)?.name, 120);
    if (name) return name;
  }
  return 'Oficina principal HENIZA';
}

async function ensurePlatformSchemaPg(): Promise<boolean> {
  const created = await query(`
    CREATE TABLE IF NOT EXISTS heniza_workshops (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      document TEXT, city TEXT, state TEXT, address TEXT,
      whatsapp TEXT, email TEXT, pix_key TEXT, color TEXT,
      status TEXT NOT NULL DEFAULT 'teste',
      contribute_anonymous BOOLEAN NOT NULL DEFAULT TRUE,
      contribute_consent_at TIMESTAMPTZ,
      suppliers_seeded BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS heniza_platform_invites (
      id TEXT PRIMARY KEY,
      code_hash TEXT NOT NULL UNIQUE,
      note TEXT,
      created_by TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      used_by_workshop_id TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_platform_invites_created
      ON heniza_platform_invites (created_at DESC);
    ALTER TABLE heniza_workshops
      ADD COLUMN IF NOT EXISTS contribute_anonymous BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE heniza_workshops
      ADD COLUMN IF NOT EXISTS contribute_consent_at TIMESTAMPTZ;
    ALTER TABLE heniza_workshops ADD COLUMN IF NOT EXISTS pix_receiver TEXT;
    ALTER TABLE heniza_workshops ADD COLUMN IF NOT EXISTS trial_started_at TIMESTAMPTZ;
    ALTER TABLE heniza_workshops ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;
    ALTER TABLE heniza_workshops ADD COLUMN IF NOT EXISTS approval_ceiling DOUBLE PRECISION NOT NULL DEFAULT 800;
    UPDATE heniza_workshops SET contribute_consent_at = NOW()
     WHERE contribute_anonymous = TRUE AND contribute_consent_at IS NULL;
  `);
  if (!created) return false;

  const existing = await query(`SELECT id FROM heniza_workshops WHERE id = $1`, [DEFAULT_WORKSHOP_ID]);
  if (!existing) return false;
  if (!existing.rows[0]) {
    const name = await derivePrincipalNameFromDb();
    const inserted = await query(
      `INSERT INTO heniza_workshops (id, name, status, contribute_anonymous, contribute_consent_at)
       VALUES ($1, $2, 'ativa', TRUE, NOW())
       ON CONFLICT (id) DO NOTHING`,
      [DEFAULT_WORKSHOP_ID, name]
    );
    if (!inserted) return false;
  }

  const migrated = await query(migrationSql());
  return Boolean(migrated);
}

/**
 * Garante schema/migração. Retorna true se o Postgres está pronto;
 * false = modo memória (sem URL ou banco inacessível agora).
 */
export async function ensurePlatformSchema(): Promise<boolean> {
  ensureMemoryPrincipal();
  if (!isPostgresEnabled()) return false;
  if (global.__henizaPlatformSchemaReady) return true;
  if (!global.__henizaPlatformSchemaPromise) {
    global.__henizaPlatformSchemaPromise = ensurePlatformSchemaPg()
      .then((ok) => {
        if (ok) global.__henizaPlatformSchemaReady = true;
        return ok;
      })
      .catch(() => false)
      .finally(() => {
        global.__henizaPlatformSchemaPromise = undefined;
      });
  }
  return global.__henizaPlatformSchemaPromise;
}

// ---------------------------------------------------------------------------
// Oficinas
// ---------------------------------------------------------------------------

function workshopFromDb(r: Record<string, unknown>): StoredWorkshop {
  return {
    id: String(r.id),
    name: String(r.name || ''),
    document: r.document ? String(r.document) : undefined,
    city: r.city ? String(r.city) : undefined,
    state: r.state ? String(r.state) : undefined,
    address: r.address ? String(r.address) : undefined,
    whatsapp: r.whatsapp ? String(r.whatsapp) : undefined,
    email: r.email ? String(r.email) : undefined,
    pixKey: r.pix_key ? String(r.pix_key) : undefined,
    pixReceiver: r.pix_receiver ? String(r.pix_receiver) : undefined,
    approvalCeiling: r.approval_ceiling != null ? Number(r.approval_ceiling) : 800,
    color: r.color ? String(r.color) : undefined,
    contributeAnonymous: r.contribute_anonymous !== false,
    contributeConsentAt: r.contribute_consent_at
      ? new Date(r.contribute_consent_at as string).toISOString()
      : undefined,
    trialStartedAt: r.trial_started_at
      ? new Date(r.trial_started_at as string).toISOString() : undefined,
    trialEndsAt: r.trial_ends_at
      ? new Date(r.trial_ends_at as string).toISOString() : undefined,
    status: WORKSHOP_STATUSES.includes(String(r.status) as WorkshopStatus)
      ? (String(r.status) as WorkshopStatus)
      : 'teste',
    createdAt: new Date(r.created_at as string).toISOString(),
    updatedAt: r.updated_at ? new Date(r.updated_at as string).toISOString() : undefined,
    suppliersSeeded: Boolean(r.suppliers_seeded),
    usersCount: r.users_count != null ? Number(r.users_count) : undefined,
    osCount: r.os_count != null ? Number(r.os_count) : undefined,
  };
}

export function publicWorkshop(w: StoredWorkshop): Workshop {
  const { suppliersSeeded: _seeded, ...rest } = w;
  return rest;
}

export async function getWorkshopRecord(id: string): Promise<StoredWorkshop | null> {
  const workshopId = clean(id, 120);
  if (!workshopId) return null;
  if (await ensurePlatformSchema()) {
    const r = await query(`SELECT * FROM heniza_workshops WHERE id = $1`, [workshopId]);
    if (r?.rows[0]) return workshopFromDb(r.rows[0] as Record<string, unknown>);
    if (r) return null;
  }
  return memWorkshops().find((w) => w.id === workshopId) || null;
}

export async function getWorkshop(id: string): Promise<Workshop | null> {
  const record = await getWorkshopRecord(id);
  return record ? publicWorkshop(record) : null;
}

function memoryCounts(workshopId: string): { usersCount: number; osCount: number } {
  const g = global as Record<string, unknown>;
  const countIn = (key: string) => {
    const arr = g[key] as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(arr)) return 0;
    return arr.filter((r) => (r.workshopId || DEFAULT_WORKSHOP_ID) === workshopId).length;
  };
  return {
    usersCount: countIn('__henizaSectorUsers'),
    osCount: countIn('__henizaOsFlow'),
  };
}

export async function listWorkshopsWithCounts(): Promise<Workshop[]> {
  if (await ensurePlatformSchema()) {
    const tables = await query(
      `SELECT to_regclass('public.heniza_shop_users') IS NOT NULL AS has_users,
              to_regclass('public.heniza_os_flow') IS NOT NULL AS has_os`
    );
    const flags = tables?.rows?.[0] as Record<string, unknown> | undefined;
    if (flags) {
      const usersExpr = flags.has_users
        ? `(SELECT COUNT(*)::int FROM heniza_shop_users u WHERE u.workshop_id = w.id)`
        : '0';
      const osExpr = flags.has_os
        ? `(SELECT COUNT(*)::int FROM heniza_os_flow o WHERE o.workshop_id = w.id)`
        : '0';
      const r = await query(
        `SELECT w.*, ${usersExpr} AS users_count, ${osExpr} AS os_count
           FROM heniza_workshops w
          ORDER BY (w.id = '${DEFAULT_WORKSHOP_ID}') DESC, w.created_at ASC`
      );
      if (r) return r.rows.map((row) => publicWorkshop(workshopFromDb(row as Record<string, unknown>)));
    }
  }
  return memWorkshops().map((w) => ({ ...publicWorkshop(w), ...memoryCounts(w.id) }));
}

export async function workshopWithCounts(id: string): Promise<Workshop | null> {
  const all = await listWorkshopsWithCounts();
  return all.find((w) => w.id === id) || null;
}

export function generateWorkshopId(name: string): string {
  const slug = clean(name, 60)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28) || 'oficina';
  return `oficina-${slug}-${crypto.randomBytes(3).toString('hex')}`;
}

export const TRIAL_DAYS = 7;

/** Estado do teste grátis derivado do período gravado no servidor. */
export function trialInfo(
  w: Pick<Workshop, 'trialStartedAt' | 'trialEndsAt'> &
    Partial<Pick<Workshop, 'status' | 'createdAt'>>,
  nowMs = Date.now()
): { isTrial: boolean; active: boolean; endsAt?: string; daysRemaining: number } {
  // Legado do convite: oficina criada em 'teste' antes de o período ser
  // gravado também foi prometida com teste grátis de 7 dias — o período
  // vale da criação, e os 2% não cobram dentro dele.
  const legacyEndsAt = !w.trialEndsAt && w.status === 'teste' && w.createdAt
    ? new Date(Date.parse(w.createdAt) + TRIAL_DAYS * 86400000).toISOString()
    : undefined;
  const endsAt = w.trialEndsAt || legacyEndsAt;
  if (!endsAt) return { isTrial: false, active: false, daysRemaining: 0 };
  const ends = Date.parse(endsAt);
  const active = Number.isFinite(ends) && ends > nowMs;
  return {
    isTrial: true,
    active,
    endsAt,
    daysRemaining: active ? Math.max(1, Math.ceil((ends - nowMs) / 86400000)) : 0,
  };
}

export async function createWorkshop(
  input: WorkshopInput & { id?: string; trialDays?: number },
  status: WorkshopStatus
): Promise<Workshop> {
  const workshop: StoredWorkshop = {
    id: clean(input.id, 120) || generateWorkshopId(input.name),
    name: input.name,
    document: input.document,
    city: input.city,
    state: input.state,
    address: input.address,
    whatsapp: input.whatsapp,
    email: input.email,
    pixKey: input.pixKey,
    pixReceiver: input.pixReceiver,
    approvalCeiling: input.approvalCeiling ?? 800,
    color: input.color,
    contributeAnonymous: input.contributeAnonymous === true,
    contributeConsentAt: input.contributeAnonymous === true ? nowIso() : undefined,
    status,
    trialStartedAt: input.trialDays ? nowIso() : undefined,
    trialEndsAt: input.trialDays
      ? new Date(Date.now() + input.trialDays * 86400000).toISOString()
      : undefined,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    suppliersSeeded: false,
  };
  if (await ensurePlatformSchema()) {
    const r = await query(
      `INSERT INTO heniza_workshops
         (id,name,document,city,state,address,whatsapp,email,pix_key,color,status,
          contribute_anonymous,contribute_consent_at,created_at,updated_at,pix_receiver,approval_ceiling,
          trial_started_at,trial_ends_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14,$15,$16,$17,$18)
       RETURNING *`,
      [
        workshop.id, workshop.name, workshop.document || null, workshop.city || null,
        workshop.state || null, workshop.address || null, workshop.whatsapp || null,
        workshop.email || null, workshop.pixKey || null, workshop.color || null,
        workshop.status, workshop.contributeAnonymous, workshop.contributeConsentAt || null,
        workshop.createdAt, workshop.pixReceiver || null, workshop.approvalCeiling ?? 800,
        workshop.trialStartedAt || null, workshop.trialEndsAt || null,
      ]
    );
    if (r?.rows[0]) return publicWorkshop(workshopFromDb(r.rows[0] as Record<string, unknown>));
  }
  // Com Postgres configurado, oficina NÃO nasce em memória: sumiria no
  // próximo deploy e o anti-abuso do teste grátis não a enxergaria.
  if (isPostgresEnabled()) {
    throw new Error('Banco indisponível: oficina não foi criada. Tente de novo em instantes.');
  }
  memWorkshops().push(workshop);
  return publicWorkshop(workshop);
}

const WORKSHOP_COLUMNS: Record<keyof WorkshopInput, string> = {
  name: 'name', document: 'document', city: 'city', state: 'state',
  address: 'address', whatsapp: 'whatsapp', email: 'email',
  pixKey: 'pix_key', pixReceiver: 'pix_receiver', approvalCeiling: 'approval_ceiling',
  color: 'color', contributeAnonymous: 'contribute_anonymous',
};

export async function updateWorkshop(
  id: string,
  patch: Partial<WorkshopInput>
): Promise<Workshop | null> {
  const workshopId = requireWorkshopId(id);
  const entries = (Object.keys(WORKSHOP_COLUMNS) as Array<keyof WorkshopInput>)
    .filter((k) => Object.prototype.hasOwnProperty.call(patch, k));
  if (await ensurePlatformSchema()) {
    const sets = entries.map((k, i) => `${WORKSHOP_COLUMNS[k]} = $${i + 2}`);
    // (Re)consentir registra a data; desligar mantém o histórico do aceite.
    if (patch.contributeAnonymous === true) {
      sets.push('contribute_consent_at = NOW()');
    }
    const r = await query(
      `UPDATE heniza_workshops SET ${[...sets, 'updated_at = NOW()'].join(', ')}
        WHERE id = $1 RETURNING *`,
      [workshopId, ...entries.map((k) => patch[k] ?? null)]
    );
    if (r?.rows[0]) return publicWorkshop(workshopFromDb(r.rows[0] as Record<string, unknown>));
    if (r) return null;
  }
  const record = memWorkshops().find((w) => w.id === workshopId);
  if (!record) return null;
  for (const k of entries) record[k] = patch[k] as never;
  if (patch.contributeAnonymous === true) record.contributeConsentAt = nowIso();
  record.updatedAt = nowIso();
  return publicWorkshop(record);
}

export async function setWorkshopStatus(
  id: string,
  status: WorkshopStatus
): Promise<Workshop | null> {
  const workshopId = requireWorkshopId(id);
  if (await ensurePlatformSchema()) {
    const r = await query(
      `UPDATE heniza_workshops SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [workshopId, status]
    );
    if (r?.rows[0]) return publicWorkshop(workshopFromDb(r.rows[0] as Record<string, unknown>));
    if (r) return null;
  }
  const record = memWorkshops().find((w) => w.id === workshopId);
  if (!record) return null;
  record.status = status;
  record.updatedAt = nowIso();
  return publicWorkshop(record);
}

/** Só para desfazer criação que falhou no meio (registro com convite). */
export async function deleteWorkshop(id: string): Promise<void> {
  const workshopId = clean(id, 120);
  if (!workshopId || workshopId === DEFAULT_WORKSHOP_ID) return;
  if (await ensurePlatformSchema()) {
    await query(`DELETE FROM heniza_workshops WHERE id = $1`, [workshopId]);
  }
  const list = memWorkshops();
  const idx = list.findIndex((w) => w.id === workshopId);
  if (idx >= 0) list.splice(idx, 1);
}

export async function markSuppliersSeeded(id: string): Promise<void> {
  const workshopId = requireWorkshopId(id);
  if (await ensurePlatformSchema()) {
    await query(`UPDATE heniza_workshops SET suppliers_seeded = TRUE WHERE id = $1`, [workshopId]);
  }
  const record = memWorkshops().find((w) => w.id === workshopId);
  if (record) record.suppliersSeeded = true;
}

// ---------------------------------------------------------------------------
// Convites (código em claro só na criação; guardado com hash, uso único)
// ---------------------------------------------------------------------------

const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function generateInviteCode(): string {
  const bytes = crypto.randomBytes(16);
  const chars = Array.from(bytes, (b) => INVITE_ALPHABET[b % INVITE_ALPHABET.length]);
  return `HENIZA-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}-${chars.slice(12, 16).join('')}`;
}

function inviteCodeHash(code: string): string {
  const normalized = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

function inviteFromDb(r: Record<string, unknown>): StoredInvite {
  return {
    id: String(r.id),
    codeHash: String(r.code_hash || ''),
    note: r.note ? String(r.note) : undefined,
    createdBy: r.created_by ? String(r.created_by) : undefined,
    createdAt: new Date(r.created_at as string).toISOString(),
    expiresAt: new Date(r.expires_at as string).toISOString(),
    usedAt: r.used_at ? new Date(r.used_at as string).toISOString() : undefined,
    usedByWorkshopId: r.used_by_workshop_id ? String(r.used_by_workshop_id) : undefined,
  };
}

const publicInvite = (i: StoredInvite): PlatformInvite => ({
  id: i.id,
  createdAt: i.createdAt,
  expiresAt: i.expiresAt,
  usedAt: i.usedAt,
  note: i.note,
});

export async function createInvite(input: {
  note?: string;
  expiresDays?: number;
  createdBy?: string;
}): Promise<{ invite: PlatformInvite; code: string }> {
  const days = Math.min(90, Math.max(1, Math.floor(Number(input.expiresDays) || 7)));
  const code = generateInviteCode();
  const invite: StoredInvite = {
    id: `inv-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`,
    codeHash: inviteCodeHash(code),
    note: clean(input.note, 200) || undefined,
    createdBy: clean(input.createdBy, 160) || undefined,
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + days * 24 * 3600 * 1000).toISOString(),
  };
  if (await ensurePlatformSchema()) {
    const r = await query(
      `INSERT INTO heniza_platform_invites (id, code_hash, note, created_by, created_at, expires_at)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [invite.id, invite.codeHash, invite.note || null, invite.createdBy || null, invite.createdAt, invite.expiresAt]
    );
    if (r?.rows[0]) {
      return { invite: publicInvite(inviteFromDb(r.rows[0] as Record<string, unknown>)), code };
    }
  }
  memInvites().unshift(invite);
  return { invite: publicInvite(invite), code };
}

export async function listInvites(limit = 100): Promise<PlatformInvite[]> {
  if (await ensurePlatformSchema()) {
    const r = await query(
      `SELECT * FROM heniza_platform_invites ORDER BY created_at DESC LIMIT $1`,
      [limit]
    );
    if (r) return r.rows.map((row) => publicInvite(inviteFromDb(row as Record<string, unknown>)));
  }
  return memInvites().slice(0, limit).map(publicInvite);
}

/**
 * Consome o convite atomicamente (uso único mesmo com cadastros
 * simultâneos). Retorna null se inválido, usado ou expirado — sem
 * revelar qual dos casos.
 */
export async function claimInvite(
  code: string,
  workshopId: string
): Promise<PlatformInvite | null> {
  const hash = inviteCodeHash(code);
  if (!clean(code, 80)) return null;
  if (await ensurePlatformSchema()) {
    const r = await query(
      `UPDATE heniza_platform_invites
          SET used_at = NOW(), used_by_workshop_id = $2
        WHERE code_hash = $1 AND used_at IS NULL AND expires_at > NOW()
        RETURNING *`,
      [hash, workshopId]
    );
    if (r?.rows[0]) return publicInvite(inviteFromDb(r.rows[0] as Record<string, unknown>));
    if (r) return null;
  }
  const invite = memInvites().find((i) => i.codeHash === hash);
  if (!invite || invite.usedAt || Date.parse(invite.expiresAt) <= Date.now()) return null;
  invite.usedAt = nowIso();
  invite.usedByWorkshopId = workshopId;
  return publicInvite(invite);
}

/** Desfaz o consumo quando o cadastro falha depois do claim. */
export async function releaseInvite(inviteId: string, workshopId: string): Promise<void> {
  if (await ensurePlatformSchema()) {
    await query(
      `UPDATE heniza_platform_invites SET used_at = NULL, used_by_workshop_id = NULL
        WHERE id = $1 AND used_by_workshop_id = $2`,
      [inviteId, workshopId]
    );
  }
  const invite = memInvites().find((i) => i.id === inviteId && i.usedByWorkshopId === workshopId);
  if (invite) {
    invite.usedAt = undefined;
    invite.usedByWorkshopId = undefined;
  }
}

// ---------------------------------------------------------------------------
// Guarda de sessão (oficina da sessão resolvida no servidor)
// ---------------------------------------------------------------------------

export type SessionContext = Omit<TokenPayload, 'workshop'> & {
  /** Curso liberado quando a sessão é de aluno externo EDUCA. */
  educaCourseId?: string;
  /** Todos os cursos liberados (compra avulsa, combo, várias matrículas). */
  educaCourseIds?: string[];
  workshopId: string;
  workshopName: string;
  platformAdmin: boolean;
  /** Registro atual da oficina (status/nome resolvidos no servidor). */
  workshop: Workshop;
};

type Responder = {
  status: (code: number) => { json: (body: unknown) => unknown };
};

async function shopUserRecord(email: string): Promise<Record<string, unknown> | null> {
  if (isPostgresEnabled()) {
    const r = await query(
      `SELECT email, workshop_id, active, sector, session_version FROM heniza_shop_users WHERE email = $1`,
      [email]
    );
    if (r?.rows[0]) return r.rows[0] as Record<string, unknown>;
    if (r) return null;
  }
  const g = global as Record<string, unknown>;
  const users = g.__henizaSectorUsers as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(users)) {
    const found = users.find((u) => String(u.email || '').toLowerCase() === email);
    if (found) {
      return {
        email: found.email,
        workshop_id: found.workshopId || DEFAULT_WORKSHOP_ID,
        active: found.active !== false,
        sector: found.sector,
        session_version: Number(found.sessionVersion) || 1,
      };
    }
  }
  return null;
}

/**
 * Exige sessão válida e resolve a oficina dela no servidor:
 * - token legado (sem workshopId) = oficina principal;
 * - platformAdmin só vale para o e-mail admin do env (HENIZA);
 * - usuário desativado ou movido de oficina perde a sessão antiga;
 * - oficina suspensa recusa (403), exceto platformAdmin ou allowSuspended
 *   (gestão da própria conta em /api/platform).
 */
export async function requireWorkshopSession(
  req: { headers?: Record<string, unknown> },
  res: Responder,
  opts: { allowSuspended?: boolean; allowEducaStudent?: boolean; allowEducaTeacher?: boolean } = {}
): Promise<SessionContext | null> {
  const payload = authFromRequest(req);
  if (!payload) {
    res.status(401).json({ ok: false, error: 'Faça login para continuar.' });
    return null;
  }
  const workshopId = clean(payload.workshopId, 120) || DEFAULT_WORKSHOP_ID;
  const platformAdmin = payload.platformAdmin === true && isPlatformAdminEmail(payload.email);

  // Aluno externo EDUCA: token próprio, só no AVA e só com matrícula
  // ativa conferida no servidor. Fora do AVA, não entra em nada.
  if (payload.educaStudent === true) {
    if (!opts.allowEducaStudent) {
      res.status(403).json({ ok: false, error: 'Acesso de aluno EDUCA é só no AVA do curso.' });
      return null;
    }
    const enrollment = await activeEducaEnrollment(payload.email).catch(() => null);
    const courseIds = await activeEducaCourseIds(payload.email).catch(() => [] as string[]);
    if (!enrollment || !courseIds.length) {
      res.status(403).json({ ok: false, error: 'Acesso ao curso vencido ou não encontrado. Fale com contato@heniza.com.' });
      return null;
    }
    return {
      ...payload,
      workshopId: 'educa-alunos',
      workshopName: 'HENIZA EDUCA',
      platformAdmin: false,
      educaCourseId: enrollment.courseId,
      educaCourseIds: courseIds,
      workshop: {
        id: 'educa-alunos', name: 'HENIZA EDUCA', status: 'ativa',
        contributeAnonymous: false, createdAt: '', updatedAt: '',
      } as Workshop,
    };
  }

  // Professor EDUCA convidado: token próprio, só na área do
  // professor e só enquanto o perfil estiver ativo no servidor.
  if (payload.educaTeacher === true) {
    if (!opts.allowEducaTeacher) {
      res.status(403).json({ ok: false, error: 'Acesso de professor EDUCA é só na área do professor.' });
      return null;
    }
    const r = isPostgresEnabled()
      ? await query(
          `SELECT email FROM heniza_educa_teachers WHERE email = $1 AND active = true`,
          [payload.email.trim().toLowerCase()]
        ).catch(() => null)
      : null;
    if (!r?.rows.length) {
      res.status(403).json({ ok: false, error: 'Perfil de professor não encontrado ou desativado. Fale com contato@heniza.com.' });
      return null;
    }
    return {
      ...payload,
      workshopId: 'educa-professores',
      workshopName: 'HENIZA EDUCA',
      platformAdmin: false,
      workshop: {
        id: 'educa-professores', name: 'HENIZA EDUCA', status: 'ativa',
        contributeAnonymous: false, createdAt: '', updatedAt: '',
      } as Workshop,
    };
  }

  const workshop = await getWorkshop(workshopId);
  if (!workshop) {
    res.status(403).json({ ok: false, error: 'Oficina da sessão não encontrada. Faça login de novo.' });
    return null;
  }

  if (!platformAdmin) {
    const record = await shopUserRecord(payload.email.toLowerCase()).catch(() => null);
    if (record) {
      if (record.active === false) {
        res.status(403).json({ ok: false, error: 'Usuário desativado pelo gestor da oficina.' });
        return null;
      }
      if (String(record.workshop_id || DEFAULT_WORKSHOP_ID) !== workshopId) {
        res.status(401).json({ ok: false, error: 'Sessão inválida ou expirada' });
        return null;
      }
      // Revogação completa: trocar setor/papel, redefinir senha ou
      // desativar sobe session_version; token de versão antiga (ou
      // legado sem versão, depois de uma revogação) cai aqui.
      const currentVersion = Number(record.session_version) || 1;
      if ((payload.sv || 1) !== currentVersion) {
        res.status(401).json({ ok: false, error: 'Sessão encerrada por mudança de acesso. Faça login de novo.' });
        return null;
      }
    }
    if (workshop.status === 'suspensa' && !opts.allowSuspended) {
      res.status(403).json({ ok: false, error: SUSPENDED_MESSAGE });
      return null;
    }
  }

  return {
    ...payload,
    workshopId,
    workshopName: workshop.name,
    platformAdmin,
    workshop,
  };
}


/** Anti-abuso do teste grátis: mesmo e-mail (oficina), documento ou
 * WhatsApp que já ganhou teste não ganha outro. Comparação só de
 * dígitos para documento/WhatsApp. */
export async function trialAlreadyUsed(input: {
  email?: string; document?: string; whatsapp?: string;
}): Promise<boolean> {
  const digits = (v?: string) => String(v || '').replace(/\D/g, '');
  const email = clean(input.email, 160).toLowerCase();
  const doc = digits(input.document);
  const whats = digits(input.whatsapp);
  if (!email && doc.length < 11 && whats.length < 10) return false;
  // Falha fechado: com Postgres configurado, a conferência lê o banco
  // direto. Se o banco não responder, lança — quem chama recusa o
  // cadastro em vez de liberar teste sem conferir (antes caía para a
  // lista em memória, que não enxerga as outras oficinas).
  let all: Workshop[];
  if (isPostgresEnabled()) {
    if (!(await ensurePlatformSchema())) {
      throw new Error('Banco indisponível para conferir o teste grátis.');
    }
    const r = await query(
      `SELECT * FROM heniza_workshops WHERE trial_started_at IS NOT NULL OR status = 'teste'`
    );
    if (!r) throw new Error('Banco indisponível para conferir o teste grátis.');
    all = r.rows.map((row) => publicWorkshop(workshopFromDb(row as Record<string, unknown>)));
  } else {
    all = memWorkshops().map((w) => publicWorkshop(w));
  }
  return all.some((w) => {
    if (!w.trialStartedAt && w.status !== 'teste') return false;
    if (email && (w.email || '').toLowerCase() === email) return true;
    if (doc.length >= 11 && digits(w.document) === doc) return true;
    if (whats.length >= 10 && digits(w.whatsapp) === whats) return true;
    return false;
  });
}
