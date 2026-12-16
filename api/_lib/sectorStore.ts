/**
 * Setores da oficina + usuários por setor (isolados por oficina).
 * Cadeia: recepção → triagem → diagnóstico → orçamento → execução → entrega.
 * Cada setor só movimenta o carro que está com ele; gestor vê e move tudo.
 * Senha com scrypt + salt. Persistência Postgres, memória como reserva.
 * E-mail de usuário é único na plataforma inteira (login sem escolher oficina).
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import {
  DEFAULT_WORKSHOP_ID,
  ensurePlatformSchema,
  getWorkshop,
  isReservedEmail,
  requireWorkshopId,
} from './platformStore.js';

export const SECTORS = ['recepcao', 'triagem', 'diagnostico', 'orcamento', 'execucao', 'entrega'] as const;
export type Sector = (typeof SECTORS)[number];
export type Role = Sector | 'gestor';
export const SECTOR_LABELS: Record<Role, string> = {
  recepcao: 'Recepção', triagem: 'Triagem', diagnostico: 'Diagnóstico',
  orcamento: 'Orçamento / Aprovação', execucao: 'Execução', entrega: 'Entrega / Pós', gestor: 'Gestor',
};

export function normalizeRole(raw: unknown, isAdmin?: boolean): Role {
  if (isAdmin) return 'gestor';
  const v = String(raw || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if ((SECTORS as readonly string[]).includes(v)) return v as Sector;
  if (v.includes('gestor') || v.includes('admin') || v.includes('diretoria')) return 'gestor';
  if (v.includes('recep')) return 'recepcao';
  if (v.includes('triag')) return 'triagem';
  if (v.includes('diagn') || v.includes('mecan') || v.includes('tecnico')) return 'diagnostico';
  if (v.includes('orcam') || v.includes('balcao')) return 'orcamento';
  if (v.includes('exec')) return 'execucao';
  if (v.includes('entrega') || v.includes('pos')) return 'entrega';
  return 'diagnostico';
}

export type ShopUser = {
  id: string; name: string; email: string; sector: Role; workshop?: string;
  workshopId: string; platformAdmin: boolean;
  active: boolean; createdAt: string;
};
export type StoredUser = ShopUser & { passwordHash: string; salt: string };

export type OsHistoryEntry = { at: string; by: string; sector: string; action: string; reason?: string };
export type OsDiagnosis = {
  problemName: string; probableParts: string[]; estimatedTime: string;
  budgetItems: { item: string; category: string; estimatedCost: number }[];
  approvedBy: string; approvedAt: string;
};
export type BudgetItem = { description: string; kind: 'peca' | 'mao_de_obra' | 'outro'; qty: number; unitPrice: number };
export type BudgetStatus = 'rascunho' | 'aguardando_cliente' | 'aprovado' | 'recusado' | 'aguardando_peca' | 'pronto_pagamento' | 'pago';
export type OsBudget = {
  items: BudgetItem[]; status: BudgetStatus; dueDate?: string; notes?: string;
  clientDecision?: { decision: 'aprovado' | 'recusado'; by: string; channel: string; at: string; recordedBy: string };
  payment?: { method: string; amount: number; at: string; recordedBy: string };
  updatedBy: string; updatedAt: string;
};
export const budgetTotal = (b?: OsBudget | null) =>
  Math.round(((b?.items || []).reduce((sum, i) => sum + i.qty * i.unitPrice, 0)) * 100) / 100;
export type OsFlow = {
  id: string; workshopId: string; plate: string; vehicle: string; customer: string; symptom: string;
  customerPhone?: string; entryPhotos?: string[]; promisedAt?: string;
  diagnosis?: OsDiagnosis; budget?: OsBudget;
  priority: 'normal' | 'alta' | 'urgente'; sector: Sector; status: 'na_fila' | 'em_andamento' | 'travado' | 'entregue';
  blockedReason?: string; history: OsHistoryEntry[]; createdAt: string; updatedAt: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaSectorUsers: StoredUser[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaOsFlow: OsFlow[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaSectorSchema: boolean | undefined;
  // eslint-disable-next-line no-var
  var __henizaSectorInvites: StoredSectorInvite[] | undefined;
}

const memUsers = () => (global.__henizaSectorUsers ??= []);
const memOs = () => (global.__henizaOsFlow ??= []);
const clean = (v: unknown, max = 200) => String(v || '').trim().slice(0, max);
const now = () => new Date().toISOString();
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;

export function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString('hex') };
}
export function checkPassword(user: StoredUser, password: string): boolean {
  const { hash } = hashPassword(password, user.salt);
  const a = Buffer.from(hash); const b = Buffer.from(user.passwordHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function ensureSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) {
    await ensurePlatformSchema();
    return false;
  }
  if (!global.__henizaSectorSchema) {
    const r = await query(`
      CREATE TABLE IF NOT EXISTS heniza_shop_users (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
        sector TEXT NOT NULL, workshop TEXT, password_hash TEXT NOT NULL, salt TEXT NOT NULL,
        active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        workshop_id TEXT NOT NULL DEFAULT '${DEFAULT_WORKSHOP_ID}',
        platform_admin BOOLEAN NOT NULL DEFAULT FALSE
      );
      CREATE TABLE IF NOT EXISTS heniza_os_flow (
        id TEXT NOT NULL, plate TEXT NOT NULL, vehicle TEXT NOT NULL DEFAULT '',
        customer TEXT NOT NULL DEFAULT '', symptom TEXT NOT NULL DEFAULT '',
        priority TEXT NOT NULL DEFAULT 'normal', sector TEXT NOT NULL DEFAULT 'recepcao',
        status TEXT NOT NULL DEFAULT 'na_fila', blocked_reason TEXT,
        history JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        workshop_id TEXT NOT NULL DEFAULT '${DEFAULT_WORKSHOP_ID}',
        PRIMARY KEY (workshop_id, id)
      );
      CREATE INDEX IF NOT EXISTS idx_os_flow_sector ON heniza_os_flow (sector, status);
      ALTER TABLE heniza_os_flow ADD COLUMN IF NOT EXISTS customer_phone TEXT;
      ALTER TABLE heniza_os_flow ADD COLUMN IF NOT EXISTS entry_photos JSONB NOT NULL DEFAULT '[]'::jsonb;
      ALTER TABLE heniza_os_flow ADD COLUMN IF NOT EXISTS promised_at TEXT;
      ALTER TABLE heniza_os_flow ADD COLUMN IF NOT EXISTS diagnosis JSONB;
      ALTER TABLE heniza_os_flow ADD COLUMN IF NOT EXISTS budget JSONB;
      CREATE TABLE IF NOT EXISTS heniza_sector_invites (
        id TEXT PRIMARY KEY, code_hash TEXT NOT NULL UNIQUE,
        workshop_id TEXT NOT NULL, sector TEXT NOT NULL,
        created_by TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ, used_by TEXT
      );
    `);
    if (r) global.__henizaSectorSchema = true;
  }
  // Migração multi-oficina (workshop_id/backfill/PK) mora no platformStore.
  return ensurePlatformSchema();
}

function userFromDb(r: Record<string, unknown>): StoredUser {
  return {
    id: String(r.id), name: String(r.name), email: String(r.email),
    sector: normalizeRole(r.sector), workshop: r.workshop ? String(r.workshop) : undefined,
    workshopId: r.workshop_id ? String(r.workshop_id) : DEFAULT_WORKSHOP_ID,
    platformAdmin: r.platform_admin === true,
    active: r.active !== false, createdAt: new Date(r.created_at as string).toISOString(),
    passwordHash: String(r.password_hash), salt: String(r.salt),
  };
}
const publicUser = (u: StoredUser, workshopName?: string): ShopUser => ({
  id: u.id, name: u.name, email: u.email, sector: u.sector,
  workshop: workshopName || u.workshop, workshopId: u.workshopId,
  platformAdmin: u.platformAdmin, active: u.active, createdAt: u.createdAt,
});

function normalizeMemoryUser(u: StoredUser): StoredUser {
  if (!u.workshopId) u.workshopId = DEFAULT_WORKSHOP_ID;
  if (u.platformAdmin === undefined) u.platformAdmin = false;
  return u;
}

/** Busca global por e-mail (login): e-mail é único na plataforma. */
export async function findShopUser(email: string): Promise<StoredUser | null> {
  const e = clean(email, 160).toLowerCase();
  if (!e) return null;
  if (await ensureSchema()) {
    const r = await query('SELECT * FROM heniza_shop_users WHERE email=$1', [e]);
    if (r?.rows[0]) return userFromDb(r.rows[0] as Record<string, unknown>);
    if (r) return null;
  }
  const found = memUsers().find((u) => u.email === e);
  return found ? normalizeMemoryUser(found) : null;
}

export async function listShopUsers(workshopId: string): Promise<ShopUser[]> {
  const wid = requireWorkshopId(workshopId);
  const workshop = await getWorkshop(wid).catch(() => null);
  if (await ensureSchema()) {
    const r = await query(
      'SELECT * FROM heniza_shop_users WHERE workshop_id=$1 ORDER BY created_at',
      [wid]
    );
    if (r) return r.rows.map((x) => publicUser(userFromDb(x as Record<string, unknown>), workshop?.name));
  }
  return memUsers()
    .map(normalizeMemoryUser)
    .filter((u) => u.workshopId === wid)
    .map((u) => publicUser(u, workshop?.name));
}

export type UpsertUserResult = { user?: ShopUser; error?: string; status: number };

async function saveStoredUser(user: StoredUser): Promise<StoredUser | null> {
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_shop_users
         (id,name,email,sector,workshop,password_hash,salt,active,created_at,workshop_id,platform_admin)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       ON CONFLICT (email) DO UPDATE SET
         name=$2, sector=$4, workshop=$5, password_hash=$6, salt=$7, active=$8,
         platform_admin=$11
       WHERE heniza_shop_users.workshop_id = EXCLUDED.workshop_id
       RETURNING *`,
      [user.id, user.name, user.email, user.sector, user.workshop || null, user.passwordHash,
       user.salt, user.active, user.createdAt, user.workshopId, user.platformAdmin]
    );
    if (r?.rows[0]) return userFromDb(r.rows[0] as Record<string, unknown>);
    if (r) return null; // e-mail pertence a outra oficina: não sequestra
  }
  const list = memUsers();
  list.forEach(normalizeMemoryUser);
  const i = list.findIndex((u) => u.email === user.email);
  if (i >= 0 && list[i].workshopId !== user.workshopId) return null;
  if (i >= 0) list[i] = user; else list.push(user);
  return user;
}

/**
 * Cria/edita usuário DA oficina informada. E-mail de outra oficina ou do
 * env (admin/JSON) é recusado — ninguém vira platformAdmin por cadastro.
 */
export async function upsertShopUser(
  workshopId: string,
  input: Record<string, unknown>,
  opts: { minPassword?: number } = {}
): Promise<UpsertUserResult> {
  const wid = requireWorkshopId(workshopId);
  const email = clean(input.email, 160).toLowerCase();
  const name = clean(input.name, 120);
  const sector = normalizeRole(input.sector);
  const password = String(input.password || '');
  const minPassword = opts.minPassword ?? 6;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) {
    return { error: 'Informe nome e e-mail válido do usuário.', status: 400 };
  }
  if (isReservedEmail(email)) {
    return { error: 'Este e-mail é reservado para a administração HENIZA.', status: 409 };
  }
  const existing = await findShopUser(email);
  if (existing && existing.workshopId !== wid) {
    return { error: 'Este e-mail já está cadastrado na plataforma. Use outro e-mail.', status: 409 };
  }
  if (!existing && password.length < minPassword) {
    return { error: `Senha com no mínimo ${minPassword} caracteres para usuário novo.`, status: 400 };
  }
  if (password && password.length < minPassword) {
    return { error: `Senha com no mínimo ${minPassword} caracteres.`, status: 400 };
  }
  const cred = password.length >= minPassword
    ? hashPassword(password)
    : existing
      ? { salt: existing.salt, hash: existing.passwordHash }
      : null;
  if (!cred) return { error: 'Informe a senha do usuário.', status: 400 };
  const workshop = await getWorkshop(wid).catch(() => null);
  const user: StoredUser = {
    id: existing?.id || clean(input.id, 80) || uid('usr'),
    name, email, sector,
    workshop: workshop?.name || existing?.workshop,
    workshopId: wid,
    // Cadastro comum nunca concede platformAdmin (nem edita o do bootstrap).
    platformAdmin: existing?.platformAdmin === true,
    active: input.active === undefined ? existing?.active ?? true : Boolean(input.active),
    createdAt: existing?.createdAt || now(),
    passwordHash: cred.hash, salt: cred.salt,
  };
  const saved = await saveStoredUser(user);
  if (!saved) {
    return { error: 'Este e-mail já está cadastrado na plataforma. Use outro e-mail.', status: 409 };
  }
  return { user: publicUser(saved, workshop?.name), status: 200 };
}

/**
 * Login env atual (HENIZA_ADMIN_*) = platformAdmin + gestor da oficina
 * principal. Sincroniza o cadastro a cada login env válido (senha do env
 * é a fonte da verdade), sem sequestrar usuário de outra oficina.
 */
export async function bootstrapGestor(
  email: string,
  name: string,
  password: string
): Promise<ShopUser | null> {
  try {
    const e = clean(email, 160).toLowerCase();
    const existing = await findShopUser(e);
    if (existing && existing.workshopId !== DEFAULT_WORKSHOP_ID) return null;
    const workshop = await getWorkshop(DEFAULT_WORKSHOP_ID).catch(() => null);
    const cred = hashPassword(password);
    const user: StoredUser = {
      id: existing?.id || 'admin-online',
      name: existing?.name || clean(name, 120) || 'Administrador HENIZA',
      email: e,
      sector: 'gestor',
      workshop: workshop?.name || existing?.workshop,
      workshopId: DEFAULT_WORKSHOP_ID,
      platformAdmin: true,
      active: true,
      createdAt: existing?.createdAt || now(),
      passwordHash: cred.hash,
      salt: cred.salt,
    };
    const saved = await saveStoredUser(user);
    return saved ? publicUser(saved, workshop?.name) : null;
  } catch {
    return null; // login não pode quebrar por causa do bootstrap
  }
}

function safeJson(v: unknown): any { try { return JSON.parse(String(v)); } catch { return null; } }
function osFromDb(r: Record<string, unknown>): OsFlow {
  let history = r.history as OsHistoryEntry[];
  if (typeof history === 'string') { try { history = JSON.parse(history); } catch { history = []; } }
  return {
    id: String(r.id),
    workshopId: r.workshop_id ? String(r.workshop_id) : DEFAULT_WORKSHOP_ID,
    plate: String(r.plate), vehicle: String(r.vehicle || ''),
    customer: String(r.customer || ''), symptom: String(r.symptom || ''),
    customerPhone: r.customer_phone ? String(r.customer_phone) : undefined,
    entryPhotos: Array.isArray(r.entry_photos) ? (r.entry_photos as string[]).slice(0, 4) : [],
    promisedAt: r.promised_at ? String(r.promised_at) : undefined,
    diagnosis: (typeof r.diagnosis === 'string' ? safeJson(r.diagnosis) : r.diagnosis) || undefined,
    budget: (typeof r.budget === 'string' ? safeJson(r.budget) : r.budget) || undefined,
    priority: (['alta', 'urgente'].includes(String(r.priority)) ? r.priority : 'normal') as OsFlow['priority'],
    sector: (SECTORS as readonly string[]).includes(String(r.sector)) ? (r.sector as Sector) : 'recepcao',
    status: (['em_andamento', 'travado', 'entregue'].includes(String(r.status)) ? r.status : 'na_fila') as OsFlow['status'],
    blockedReason: r.blocked_reason ? String(r.blocked_reason) : undefined,
    history: Array.isArray(history) ? history : [],
    createdAt: new Date(r.created_at as string).toISOString(),
    updatedAt: new Date(r.updated_at as string).toISOString(),
  };
}

async function saveOs(os: OsFlow): Promise<OsFlow> {
  os.updatedAt = now();
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_os_flow
         (id,plate,vehicle,customer,symptom,priority,sector,status,blocked_reason,history,created_at,updated_at,workshop_id,customer_phone,entry_photos,promised_at,diagnosis,budget)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15::jsonb,$16,$17::jsonb,$18::jsonb)
       ON CONFLICT (workshop_id, id) DO UPDATE SET
         plate=$2,vehicle=$3,customer=$4,symptom=$5,priority=$6,sector=$7,status=$8,
         blocked_reason=$9,history=$10::jsonb,updated_at=$12,
         customer_phone=$14,entry_photos=$15::jsonb,promised_at=$16,diagnosis=$17::jsonb,budget=$18::jsonb
       RETURNING *`,
      [os.id, os.plate, os.vehicle, os.customer, os.symptom, os.priority, os.sector, os.status,
       os.blockedReason || null, JSON.stringify(os.history.slice(-60)), os.createdAt, os.updatedAt, os.workshopId,
       os.customerPhone || null, JSON.stringify((os.entryPhotos || []).slice(0, 4)), os.promisedAt || null,
       os.diagnosis ? JSON.stringify(os.diagnosis) : null, os.budget ? JSON.stringify(os.budget) : null]
    );
    if (r?.rows[0]) return osFromDb(r.rows[0] as Record<string, unknown>);
  }
  const list = memOs();
  const i = list.findIndex((o) => o.id === os.id && (o.workshopId || DEFAULT_WORKSHOP_ID) === os.workshopId);
  if (i >= 0) list[i] = os; else list.unshift(os);
  return os;
}

export async function listOsFlow(workshopId: string): Promise<OsFlow[]> {
  const wid = requireWorkshopId(workshopId);
  if (await ensureSchema()) {
    const r = await query(
      'SELECT * FROM heniza_os_flow WHERE workshop_id=$1 ORDER BY updated_at DESC LIMIT 200',
      [wid]
    );
    if (r) return r.rows.map((x) => osFromDb(x as Record<string, unknown>));
  }
  return memOs().filter((o) => (o.workshopId || DEFAULT_WORKSHOP_ID) === wid);
}

async function getOs(workshopId: string, id: string): Promise<OsFlow | null> {
  if (await ensureSchema()) {
    const r = await query(
      'SELECT * FROM heniza_os_flow WHERE workshop_id=$1 AND id=$2',
      [workshopId, id]
    );
    if (r?.rows[0]) return osFromDb(r.rows[0] as Record<string, unknown>);
    if (r) return null;
  }
  return memOs().find(
    (o) => o.id === id && (o.workshopId || DEFAULT_WORKSHOP_ID) === workshopId
  ) || null;
}

function cleanEntryPhotos(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((x) => String(x || ''))
    .filter((x) => /^data:image\/(jpeg|png|webp);base64,/.test(x) && x.length <= 700_000)
    .slice(0, 4);
}

export async function createOs(
  workshopId: string,
  input: Record<string, unknown>,
  actor: { name: string; sector: Role }
): Promise<OsFlow | null> {
  const wid = requireWorkshopId(workshopId);
  const plate = clean(input.plate, 10).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (plate.length < 6) return null;
  const os: OsFlow = {
    id: uid('os'), workshopId: wid, plate,
    vehicle: clean(input.vehicle, 120), customer: clean(input.customer, 120),
    symptom: clean(input.symptom, 500),
    customerPhone: clean(input.customerPhone, 30) || undefined,
    entryPhotos: cleanEntryPhotos(input.entryPhotos),
    promisedAt: clean(input.promisedAt, 40) || undefined,
    priority: (['alta', 'urgente'].includes(String(input.priority)) ? input.priority : 'normal') as OsFlow['priority'],
    sector: 'recepcao', status: 'na_fila',
    history: [{ at: now(), by: actor.name, sector: actor.sector, action: 'Carro entrou na recepção' }],
    createdAt: now(), updatedAt: now(),
  };
  return saveOs(os);
}

export type MoveResult = { os?: OsFlow; error?: string; status: number };

/** Registra no histórico do carro sem movimentar (ex.: decisão sobre rascunho de agente). */
export async function appendOsHistory(
  workshopId: string,
  id: string,
  actor: { name: string; sector: Role },
  action: string,
  reason?: string
): Promise<boolean> {
  const wid = requireWorkshopId(workshopId);
  const os = await getOs(wid, clean(id, 80));
  if (!os) return false;
  os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: clean(action, 200), reason: reason ? clean(reason, 300) : undefined });
  await saveOs(os);
  return true;
}

export async function moveOs(
  workshopId: string,
  input: Record<string, unknown>,
  actor: { name: string; sector: Role }
): Promise<MoveResult> {
  const wid = requireWorkshopId(workshopId);
  const os = await getOs(wid, clean(input.id, 80));
  // ID de outra oficina = não encontrado (não vaza existência).
  if (!os) return { error: 'Carro não encontrado no pátio.', status: 404 };
  const action = String(input.action || 'next');
  const financeAction = ['budget-save','client-approved','client-refused','waiting-part','part-arrived','payment-recorded'].includes(action);
  if (financeAction && actor.sector !== 'gestor' && actor.sector !== 'orcamento') {
    return { error: 'Orçamento, aprovação do cliente e pagamento são do Financeiro (ou gestor).', status: 403 };
  }
  if (action === 'execution-ready' && !['gestor','diagnostico','execucao'].includes(actor.sector)) {
    return { error: 'Marcar pronto é da Oficina (ou gestor).', status: 403 };
  }
  if (!financeAction && action !== 'execution-ready' && actor.sector !== 'gestor' && actor.sector !== os.sector) {
    return { error: `Este carro está com ${SECTOR_LABELS[os.sector]}. Só esse setor (ou o gestor) movimenta.`, status: 403 };
  }
  const reason = clean(input.reason, 300);
  const idx = SECTORS.indexOf(os.sector);
  if (action === 'send-oficina') {
    // Recepção -> Oficina direto (triagem é passo interno, não tela).
    if (os.sector !== 'recepcao' && os.sector !== 'triagem') {
      return { error: 'Este carro já saiu da Recepção.', status: 400 };
    }
    os.sector = 'diagnostico'; os.status = 'na_fila'; os.blockedReason = undefined;
    os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: 'Recepção enviou para a Oficina', reason: reason || undefined });
  } else if (action === 'diagnosis-approved') {
    if (os.sector !== 'diagnostico' && os.sector !== 'execucao') {
      return { error: 'Este carro não está na Oficina.', status: 400 };
    }
    os.sector = 'orcamento'; os.status = 'na_fila'; os.blockedReason = undefined;
    const d = (input.diagnosis || {}) as Record<string, unknown>;
    os.diagnosis = {
      problemName: clean(d.problemName, 300),
      probableParts: (Array.isArray(d.probableParts) ? d.probableParts : []).map((x) => clean(x, 160)).filter(Boolean).slice(0, 12),
      estimatedTime: clean(d.estimatedTime, 120),
      budgetItems: (Array.isArray(d.budgetItems) ? d.budgetItems : []).slice(0, 20).map((x: any) => ({
        item: clean(x?.item, 200), category: clean(x?.category, 60),
        estimatedCost: Math.max(0, Math.min(1_000_000, Number(x?.estimatedCost) || 0)),
      })).filter((x) => x.item),
      approvedBy: actor.name, approvedAt: now(),
    };
    if (!os.budget) {
      os.budget = { items: [], status: 'rascunho', updatedBy: actor.name, updatedAt: now() };
    }
    os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: 'Diagnóstico aprovado pelo mecânico — aguardando orçamento', reason: os.diagnosis.problemName || reason || undefined });
  } else if (financeAction || action === 'execution-ready') {
    const money = (v: unknown) => Math.round(Math.max(0, Math.min(1_000_000, Number(v) || 0)) * 100) / 100;
    if (action === 'budget-save') {
      const items = (Array.isArray(input.items) ? input.items : []).slice(0, 40).map((x: any) => ({
        description: clean(x?.description, 200),
        kind: (['peca','mao_de_obra'].includes(String(x?.kind)) ? x.kind : 'outro') as BudgetItem['kind'],
        qty: Math.max(0.01, Math.min(1000, Number(x?.qty) || 1)),
        unitPrice: money(x?.unitPrice),
      })).filter((x) => x.description);
      const prev = os.budget;
      os.budget = {
        items,
        status: input.markSent ? 'aguardando_cliente' : (prev && ['aprovado','aguardando_peca','pronto_pagamento','pago'].includes(prev.status) ? prev.status : 'rascunho'),
        dueDate: clean(input.dueDate, 20) || prev?.dueDate,
        notes: clean(input.notes, 500) || undefined,
        clientDecision: prev?.clientDecision, payment: prev?.payment,
        updatedBy: actor.name, updatedAt: now(),
      };
      os.history.push({ at: now(), by: actor.name, sector: actor.sector,
        action: input.markSent ? 'Financeiro enviou o orçamento para o cliente aprovar' : 'Financeiro salvou o orçamento',
        reason: `Total R$ ${budgetTotal(os.budget).toFixed(2)}` });
    } else if (action === 'client-approved' || action === 'client-refused') {
      if (!os.budget || os.budget.items.length === 0) {
        return { error: 'Monte o orçamento antes de registrar a decisão do cliente.', status: 400 };
      }
      const approved = action === 'client-approved';
      os.budget.clientDecision = {
        decision: approved ? 'aprovado' : 'recusado',
        by: clean(input.clientName, 120) || os.customer || 'cliente',
        channel: clean(input.channel, 60) || 'registrado na oficina',
        at: now(), recordedBy: actor.name,
      };
      os.budget.updatedBy = actor.name; os.budget.updatedAt = now();
      if (approved) {
        os.budget.status = input.waitingPart ? 'aguardando_peca' : 'aprovado';
        os.sector = 'execucao'; os.status = input.waitingPart ? 'travado' : 'na_fila';
        os.blockedReason = input.waitingPart ? 'Aguardando peça' : undefined;
        os.history.push({ at: now(), by: actor.name, sector: actor.sector,
          action: 'Cliente aprovou o orçamento — execução liberada na Oficina',
          reason: `${os.budget.clientDecision.by} via ${os.budget.clientDecision.channel}` });
      } else {
        os.budget.status = 'recusado';
        os.sector = 'recepcao'; os.status = 'na_fila'; os.blockedReason = undefined;
        os.history.push({ at: now(), by: actor.name, sector: actor.sector,
          action: 'Cliente recusou o orçamento — voltou para a Recepção encerrar ou renegociar',
          reason: reason || `${os.budget.clientDecision.by} via ${os.budget.clientDecision.channel}` });
      }
    } else if (action === 'waiting-part' || action === 'part-arrived') {
      if (!os.budget) return { error: 'Este carro ainda não tem orçamento.', status: 400 };
      const waiting = action === 'waiting-part';
      os.budget.status = waiting ? 'aguardando_peca' : 'aprovado';
      os.budget.updatedBy = actor.name; os.budget.updatedAt = now();
      if (os.sector === 'execucao') {
        os.status = waiting ? 'travado' : 'na_fila';
        os.blockedReason = waiting ? 'Aguardando peça' : undefined;
      }
      os.history.push({ at: now(), by: actor.name, sector: actor.sector,
        action: waiting ? 'Financeiro marcou aguardando peça' : 'Peça chegou — Oficina liberada', reason: reason || undefined });
    } else if (action === 'execution-ready') {
      if (os.sector !== 'execucao' && os.sector !== 'diagnostico') {
        return { error: 'Este carro não está em execução na Oficina.', status: 400 };
      }
      const unpaid = os.budget && os.budget.status !== 'pago' && budgetTotal(os.budget) > 0;
      if (os.budget) {
        os.budget.status = unpaid ? 'pronto_pagamento' : os.budget.status;
        os.budget.updatedBy = actor.name; os.budget.updatedAt = now();
      }
      os.sector = unpaid ? 'orcamento' : 'entrega';
      os.status = 'na_fila'; os.blockedReason = undefined;
      os.history.push({ at: now(), by: actor.name, sector: actor.sector,
        action: unpaid ? 'Oficina terminou — pronto, aguardando pagamento' : 'Oficina terminou — pronto para entrega',
        reason: reason || undefined });
    } else if (action === 'payment-recorded') {
      if (!os.budget) return { error: 'Este carro ainda não tem orçamento.', status: 400 };
      const amount = money(input.amount) || budgetTotal(os.budget);
      os.budget.payment = {
        method: clean(input.method, 60) || 'registrado na oficina',
        amount, at: now(), recordedBy: actor.name,
      };
      os.budget.status = 'pago';
      os.budget.updatedBy = actor.name; os.budget.updatedAt = now();
      if (os.sector === 'orcamento') { os.sector = 'entrega'; os.status = 'na_fila'; os.blockedReason = undefined; }
      os.history.push({ at: now(), by: actor.name, sector: actor.sector,
        action: 'Pagamento registrado pelo Financeiro',
        reason: `R$ ${amount.toFixed(2)} · ${os.budget.payment.method}` });
    }
  } else if (action === 'delete') {
    if (actor.sector !== 'gestor') return { error: 'Só o gestor apaga um carro do pátio.', status: 403 };
    if (await ensureSchema()) {
      await query('DELETE FROM heniza_os_flow WHERE workshop_id=$1 AND id=$2', [wid, os.id]);
    }
    const list = memOs();
    const i = list.findIndex((o) => o.id === os.id && (o.workshopId || DEFAULT_WORKSHOP_ID) === wid);
    if (i >= 0) list.splice(i, 1);
    return { os, status: 200 };
  } else if (action === 'next') {
    if (os.sector === 'entrega') { os.status = 'entregue'; os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: 'Carro entregue ao cliente', reason: reason || undefined }); }
    else {
      const from = os.sector; os.sector = SECTORS[idx + 1]; os.status = 'na_fila'; os.blockedReason = undefined;
      os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: `${SECTOR_LABELS[from]} passou para ${SECTOR_LABELS[os.sector]}`, reason: reason || undefined });
    }
  } else if (action === 'back') {
    if (idx === 0) return { error: 'Já está no primeiro setor.', status: 400 };
    if (!reason) return { error: 'Devolver precisa de motivo.', status: 400 };
    const from = os.sector; os.sector = SECTORS[idx - 1]; os.status = 'na_fila'; os.blockedReason = undefined;
    os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: `${SECTOR_LABELS[from]} devolveu para ${SECTOR_LABELS[os.sector]}`, reason });
  } else if (action === 'block' || action === 'unblock' || action === 'start') {
    os.status = action === 'block' ? 'travado' : 'em_andamento';
    os.blockedReason = action === 'block' ? reason || 'Travado sem motivo informado' : undefined;
    os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: action === 'block' ? 'Marcou como travado' : action === 'start' ? 'Começou o trabalho' : 'Destravou', reason: reason || undefined });
  } else if (action === 'note') {
    if (!reason) return { error: 'Escreva a observação.', status: 400 };
    if (input.symptom) os.symptom = clean(input.symptom, 500);
    if (['normal', 'alta', 'urgente'].includes(String(input.priority))) os.priority = input.priority as OsFlow['priority'];
    os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: 'Observação', reason });
  } else {
    return { error: 'Ação desconhecida.', status: 400 };
  }
  return { os: await saveOs(os), status: 200 };
}

// ---------------------------------------------------------------------------
// Convite por setor (Fase 1): gestor gera código de uso único amarrado à
// oficina + setor; a pessoa cria o próprio login/senha e cai na tela dela.
// Só o hash do código fica guardado.
// ---------------------------------------------------------------------------
export type StoredSectorInvite = {
  id: string; codeHash: string; workshopId: string; sector: Role;
  createdBy?: string; createdAt: string; expiresAt: string;
  usedAt?: string; usedBy?: string;
};
const memInvites = () => (global.__henizaSectorInvites ??= []);
const inviteHash = (code: string) =>
  crypto.createHash('sha256').update(code.trim().toUpperCase()).digest('hex');

/** Setores convidáveis na v1 (telas humanas: Recepção, Oficina, Financeiro, Gestão). */
export const INVITABLE_SECTORS: Role[] = ['recepcao', 'diagnostico', 'orcamento', 'gestor'];
export const SCREEN_LABELS: Record<string, string> = {
  recepcao: 'Recepção', entrega: 'Recepção', triagem: 'Oficina',
  diagnostico: 'Oficina', execucao: 'Oficina', orcamento: 'Financeiro', gestor: 'Gestão',
};

export async function createSectorInvite(
  workshopId: string,
  sectorRaw: unknown,
  createdBy: string
): Promise<{ code: string; sector: Role; expiresAt: string } | null> {
  const wid = requireWorkshopId(workshopId);
  const sector = normalizeRole(sectorRaw);
  if (!INVITABLE_SECTORS.includes(sector)) return null;
  const code = `HENIZA-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const invite: StoredSectorInvite = {
    id: uid('inv'), codeHash: inviteHash(code), workshopId: wid, sector,
    createdBy, createdAt: now(),
    expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
  };
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_sector_invites (id,code_hash,workshop_id,sector,created_by,created_at,expires_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [invite.id, invite.codeHash, invite.workshopId, invite.sector, invite.createdBy || null, invite.createdAt, invite.expiresAt]
    );
    if (!r?.rows[0]) return null;
  } else {
    memInvites().unshift(invite);
  }
  return { code, sector, expiresAt: invite.expiresAt };
}

export async function redeemSectorInvite(
  input: Record<string, unknown>
): Promise<{ user?: ShopUser; error?: string; status: number }> {
  const code = clean(input.code, 80);
  const name = clean(input.name, 120);
  const email = clean(input.email, 160).toLowerCase();
  const password = String(input.password || '');
  if (!code || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Informe o código do convite, seu nome e um e-mail válido.', status: 400 };
  }
  if (password.length < 8) return { error: 'Senha com no mínimo 8 caracteres.', status: 400 };
  if (isReservedEmail(email)) return { error: 'Este e-mail é reservado para a administração HENIZA.', status: 409 };
  const existing = await findShopUser(email).catch(() => null);
  if (existing) return { error: 'Este e-mail já tem login. Entre com ele ou peça outro convite.', status: 409 };

  const hash = inviteHash(code);
  let invite: StoredSectorInvite | null = null;
  if (await ensureSchema()) {
    const r = await query(
      `UPDATE heniza_sector_invites SET used_at=NOW(), used_by=$2
       WHERE code_hash=$1 AND used_at IS NULL AND expires_at > NOW() RETURNING *`,
      [hash, email]
    );
    const row = r?.rows[0] as Record<string, unknown> | undefined;
    if (row) {
      invite = {
        id: String(row.id), codeHash: hash, workshopId: String(row.workshop_id),
        sector: normalizeRole(row.sector), createdAt: String(row.created_at),
        expiresAt: String(row.expires_at), usedAt: now(), usedBy: email,
      };
    }
  } else {
    const found = memInvites().find(
      (i) => i.codeHash === hash && !i.usedAt && Date.parse(i.expiresAt) > Date.now()
    );
    if (found) { found.usedAt = now(); found.usedBy = email; invite = found; }
  }
  if (!invite) return { error: 'Convite inválido, vencido ou já usado. Peça um novo para o gestor.', status: 400 };

  const created = await upsertShopUser(
    invite.workshopId,
    { name, email, password, sector: invite.sector },
    { minPassword: 8 }
  );
  if (!created.user) {
    // Devolve o convite para a pessoa tentar de novo.
    if (await ensureSchema()) {
      await query('UPDATE heniza_sector_invites SET used_at=NULL, used_by=NULL WHERE id=$1', [invite.id]).catch(() => null);
    } else {
      invite.usedAt = undefined; invite.usedBy = undefined;
    }
    return { error: created.error || 'Não deu para criar seu login.', status: created.status };
  }
  return { user: created.user, status: 200 };
}
