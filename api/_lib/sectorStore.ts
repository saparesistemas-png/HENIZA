/**
 * Setores da oficina + usuários por setor (isolados por oficina).
 * Setor ≠ etapa. Etapas do carro, na ordem, nenhuma pulável sem registro:
 * Recepção abre → Diagnóstico (Oficina/OFI) → Orçamento (Financeiro/FIN) →
 * Aprovação do cliente → Execução (Oficina) → Pagamento (Financeiro) →
 * Entrega (Recepção). Equipe/PES e Gestão/GES acompanham.
 * Cada carro tem uma etapa atual e um setor dono por vez.
 * Senha com scrypt + salt. Persistência Postgres, memória como reserva.
 * E-mail de usuário é único na plataforma inteira (login sem escolher oficina).
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { recordGateEvent } from './gateEvents.js';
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
  /** Sobe ao trocar setor, redefinir senha ou desativar: token antigo cai. */
  sessionVersion: number;
};
export type StoredUser = ShopUser & { passwordHash: string; salt: string };

export type OsHistoryEntry = { at: string; by: string; sector: string; action: string; reason?: string };
export type OsDiagnosis = {
  problemName: string; probableParts: string[]; estimatedTime: string;
  budgetItems: { item: string; category: string; estimatedCost: number }[];
  approvedBy: string; approvedAt: string;
};
export type PartProofEntry = {
  kind: 'medicao' | 'foto' | 'teste'; measured?: string; expected?: string;
  note?: string; photo?: string; at: string; by: string;
};
export type BudgetItem = {
  description: string; kind: 'peca' | 'mao_de_obra' | 'outro'; qty: number; unitPrice: number;
  /** Peça nasce suspeita; só vira condenada com prova registrada no servidor. */
  proofStatus?: 'suspeita' | 'condenada'; proofs?: PartProofEntry[];
};
export type BudgetStatus = 'rascunho' | 'aguardando_cliente' | 'aprovado' | 'recusado' | 'aguardando_peca' | 'pronto_pagamento' | 'pago';
export type OsBudget = {
  items: BudgetItem[]; status: BudgetStatus; dueDate?: string; notes?: string;
  clientDecision?: { decision: 'aprovado' | 'recusado'; by: string; channel: string; at: string; recordedBy: string };
  payment?: { method: string; amount: number; at: string; recordedBy: string };
  /** Verdade única: versão do orçamento + link do cliente ligado a esta OS. */
  version?: number; approvalId?: string; sentAt?: string;
  ceiling?: number; managerCheckedBy?: string; managerCheckedAt?: string;
  updatedBy: string; updatedAt: string;
};
export const budgetTotal = (b?: OsBudget | null) =>
  Math.round(((b?.items || []).reduce((sum, i) => sum + i.qty * i.unitPrice, 0)) * 100) / 100;
export const STAGES = ['recepcao','diagnostico','orcamento','aprovacao','execucao','pagamento','entrega','entregue'] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABELS: Record<Stage,string> = {
  recepcao:'Recepção', diagnostico:'Diagnóstico', orcamento:'Orçamento',
  aprovacao:'Aprovação do cliente', execucao:'Execução', pagamento:'Pagamento',
  entrega:'Entrega', entregue:'Entregue',
};
/** Setor dono de cada etapa (campo sector legado, mantido em sincronia). */
export const STAGE_SECTOR: Record<Stage,Sector> = {
  recepcao:'recepcao', diagnostico:'diagnostico', orcamento:'orcamento',
  aprovacao:'orcamento', execucao:'execucao', pagamento:'orcamento',
  entrega:'entrega', entregue:'entrega',
};
/** Migração segura: deriva a etapa de registros antigos (sector + orçamento). */
export function deriveStage(sector: string, status: string, budget?: OsBudget): Stage {
  if (status === 'entregue') return 'entregue';
  if (sector === 'entrega') return 'entrega';
  if (sector === 'execucao') return 'execucao';
  if (sector === 'orcamento') {
    if (budget?.status === 'pronto_pagamento') return 'pagamento';
    if (budget?.status === 'aguardando_cliente') return 'aprovacao';
    if (budget?.status === 'pago') return 'entrega';
    return 'orcamento';
  }
  if (sector === 'diagnostico' || sector === 'triagem') return 'diagnostico';
  return 'recepcao';
}
export type OsFlow = {
  id: string; workshopId: string; plate: string; vehicle: string; customer: string; symptom: string;
  customerPhone?: string; entryPhotos?: string[]; promisedAt?: string;
  diagnosis?: OsDiagnosis; budget?: OsBudget;
  priority: 'normal' | 'alta' | 'urgente'; sector: Sector; stage: Stage; status: 'na_fila' | 'em_andamento' | 'travado' | 'entregue';
  blockedReason?: string; history: OsHistoryEntry[]; createdAt: string; updatedAt: string;
  /** Recepção rápida gravada na mesma OS oficial. */
  reception?: {
    km?: number; fuelLevel?: string; itemsLeft?: string[]; itemsLeftNote?: string;
    conditionTags?: string[]; damageNote?: string; testDriveAuthorized?: boolean;
    receptionId?: string; acceptedAt?: string;
  };
  deliveredAt?: string;
  returnInfo?: { at: string; reason: string; recordedBy: string; daysAfterDelivery?: number };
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
      ALTER TABLE heniza_os_flow ADD COLUMN IF NOT EXISTS stage TEXT;
      ALTER TABLE heniza_os_flow ADD COLUMN IF NOT EXISTS gate_data JSONB;
      ALTER TABLE heniza_shop_users ADD COLUMN IF NOT EXISTS session_version INT NOT NULL DEFAULT 1;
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
    sessionVersion: Number(r.session_version) || 1,
    passwordHash: String(r.password_hash), salt: String(r.salt),
  };
}
const publicUser = (u: StoredUser, workshopName?: string): ShopUser => ({
  id: u.id, name: u.name, email: u.email, sector: u.sector,
  workshop: workshopName || u.workshop, workshopId: u.workshopId,
  platformAdmin: u.platformAdmin, active: u.active, createdAt: u.createdAt,
  sessionVersion: u.sessionVersion || 1,
});

function normalizeMemoryUser(u: StoredUser): StoredUser {
  if (!u.workshopId) u.workshopId = DEFAULT_WORKSHOP_ID;
  if (u.platformAdmin === undefined) u.platformAdmin = false;
  if (!u.sessionVersion) u.sessionVersion = 1;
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
         (id,name,email,sector,workshop,password_hash,salt,active,created_at,workshop_id,platform_admin,session_version)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (email) DO UPDATE SET
         name=$2, sector=$4, workshop=$5, password_hash=$6, salt=$7, active=$8,
         platform_admin=$11, session_version=$12
       WHERE heniza_shop_users.workshop_id = EXCLUDED.workshop_id
       RETURNING *`,
      [user.id, user.name, user.email, user.sector, user.workshop || null, user.passwordHash,
       user.salt, user.active, user.createdAt, user.workshopId, user.platformAdmin, user.sessionVersion || 1]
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
    // Revogação completa: trocar setor/papel, redefinir senha ou
    // desativar/reativar sobe a versão e derruba a sessão antiga.
    sessionVersion: existing
      ? (existing.sessionVersion || 1) + (
          existing.sector !== sector || password.length >= minPassword ||
          (input.active !== undefined && Boolean(input.active) !== existing.active) ? 1 : 0)
      : 1,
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
      // Bootstrap do env não derruba a sessão a cada login.
      sessionVersion: existing?.sessionVersion || 1,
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
    stage: (STAGES as readonly string[]).includes(String(r.stage))
      ? (r.stage as Stage)
      : deriveStage(String(r.sector), String(r.status),
          (typeof r.budget === 'string' ? safeJson(r.budget) : r.budget) || undefined),
    status: (['em_andamento', 'travado', 'entregue'].includes(String(r.status)) ? r.status : 'na_fila') as OsFlow['status'],
    blockedReason: r.blocked_reason ? String(r.blocked_reason) : undefined,
    history: Array.isArray(history) ? history : [],
    createdAt: new Date(r.created_at as string).toISOString(),
    updatedAt: new Date(r.updated_at as string).toISOString(),
    ...((typeof r.gate_data === 'string' ? safeJson(r.gate_data) : r.gate_data) || {}),
  };
}

async function saveOs(os: OsFlow, strict = false): Promise<OsFlow | null> {
  if (!os.stage) os.stage = deriveStage(os.sector, os.status, os.budget);
  os.sector = STAGE_SECTOR[os.stage];
  os.updatedAt = now();
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_os_flow
         (id,plate,vehicle,customer,symptom,priority,sector,status,blocked_reason,history,created_at,updated_at,workshop_id,customer_phone,entry_photos,promised_at,diagnosis,budget,stage,gate_data)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15::jsonb,$16,$17::jsonb,$18::jsonb,$19,$20::jsonb)
       ON CONFLICT (workshop_id, id) DO UPDATE SET
         plate=$2,vehicle=$3,customer=$4,symptom=$5,priority=$6,sector=$7,status=$8,
         blocked_reason=$9,history=$10::jsonb,updated_at=$12,
         customer_phone=$14,entry_photos=$15::jsonb,promised_at=$16,diagnosis=$17::jsonb,budget=$18::jsonb,stage=$19,gate_data=$20::jsonb
       RETURNING *`,
      [os.id, os.plate, os.vehicle, os.customer, os.symptom, os.priority, os.sector, os.status,
       os.blockedReason || null, JSON.stringify(os.history.slice(-60)), os.createdAt, os.updatedAt, os.workshopId,
       os.customerPhone || null, JSON.stringify((os.entryPhotos || []).slice(0, 4)), os.promisedAt || null,
       os.diagnosis ? JSON.stringify(os.diagnosis) : null, os.budget ? JSON.stringify(os.budget) : null, os.stage,
       JSON.stringify({ reception: os.reception, deliveredAt: os.deliveredAt, returnInfo: os.returnInfo })]
    );
    if (r?.rows[0]) return osFromDb(r.rows[0] as Record<string, unknown>);
    // Dinheiro falha fechado: com Postgres configurado, sem gravar não há sucesso.
    if (strict) return null;
  } else if (strict && isPostgresEnabled()) return null;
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
  return memOs().filter((o) => (o.workshopId || DEFAULT_WORKSHOP_ID) === wid)
    .map((o) => { if (!o.stage) o.stage = deriveStage(o.sector, o.status, o.budget); return o; });
}

export async function getOsFlow(workshopId: string, id: string): Promise<OsFlow | null> {
  if (await ensureSchema()) {
    const r = await query(
      'SELECT * FROM heniza_os_flow WHERE workshop_id=$1 AND id=$2',
      [workshopId, id]
    );
    if (r?.rows[0]) return osFromDb(r.rows[0] as Record<string, unknown>);
    if (r) return null;
  }
  const found = memOs().find(
    (o) => o.id === id && (o.workshopId || DEFAULT_WORKSHOP_ID) === workshopId
  ) || null;
  if (found && !found.stage) found.stage = deriveStage(found.sector, found.status, found.budget);
  return found;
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
    sector: 'recepcao', stage: 'recepcao', status: 'na_fila',
    history: [{ at: now(), by: actor.name, sector: actor.sector, action: 'Carro entrou na recepção' }],
    createdAt: now(), updatedAt: now(),
    reception: (input.reception && typeof input.reception === 'object')
      ? (input.reception as OsFlow['reception']) : undefined,
  };
  const saved = await saveOs(os);
  if (saved) void recordGateEvent(wid, 'os_created', { osId: saved.id, stage: saved.stage });
  return saved;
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
  const os = await getOsFlow(wid, clean(id, 80));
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
  const os = await getOsFlow(wid, clean(input.id, 80));
  // ID de outra oficina = não encontrado (não vaza existência).
  if (!os) return { error: 'Carro não encontrado no pátio.', status: 404 };
  const action = String(input.action || 'next');
  const financeAction = ['budget-save','client-approved','client-refused','waiting-part','part-arrived','payment-recorded'].includes(action);
  // Entrega dispara o ledger dos 2% e retorno estorna: dinheiro, falha
  // fechado sem Postgres (strict) igual ao Financeiro.
  const moneyAction = financeAction || ['deliver', 'return-recorded', 'next'].includes(action);
  if (financeAction && actor.sector !== 'gestor' && actor.sector !== 'orcamento') {
    return { error: 'Orçamento, aprovação do cliente e pagamento são do Financeiro (ou gestor).', status: 403 };
  }
  // Entrega/pós é da Recepção (tela Entrega) ou gestor — ninguém mais
  // entrega carro nem registra retorno, porque isso mexe no ledger.
  if (['deliver', 'return-recorded'].includes(action) &&
      !['gestor', 'recepcao', 'entrega'].includes(actor.sector)) {
    return { error: 'Entrega e retorno/garantia são da Recepção (ou gestor).', status: 403 };
  }
  if (action === 'execution-ready' && !['gestor','diagnostico','execucao'].includes(actor.sector)) {
    return { error: 'Marcar pronto é da Oficina (ou gestor).', status: 403 };
  }
  // Setor da pessoa × etapa do carro: Oficina cobre Diagnóstico e Execução;
  // Recepção cobre a abertura e a Entrega; Financeiro cobre Orçamento,
  // Aprovação e Pagamento.
  const actorScreens: Record<string, string[]> = {
    recepcao: ['recepcao', 'entrega'], entrega: ['recepcao', 'entrega'],
    triagem: ['diagnostico', 'execucao'], diagnostico: ['diagnostico', 'execucao'],
    execucao: ['diagnostico', 'execucao'], orcamento: ['orcamento', 'aprovacao', 'pagamento'],
  };
  if (!financeAction && !['execution-ready','proof-record','deliver','return-recorded'].includes(action) && actor.sector !== 'gestor' &&
      !(actorScreens[actor.sector] || []).includes(os.stage)) {
    return { error: `Este carro está na etapa ${STAGE_LABELS[os.stage]}. Só o setor dono dessa etapa (ou o gestor) movimenta.`, status: 403 };
  }
  const reason = clean(input.reason, 300);
  if (action === 'send-oficina') {
    // Recepção -> Oficina direto (triagem é passo interno, não tela).
    if (os.stage !== 'recepcao') {
      return { error: `Este carro está na etapa ${STAGE_LABELS[os.stage]}. Só sai da Recepção para o Diagnóstico.`, status: 400 };
    }
    os.stage = 'diagnostico'; os.status = 'na_fila'; os.blockedReason = undefined;
    os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: 'Recepção enviou para a Oficina', reason: reason || undefined });
  } else if (action === 'diagnosis-approved') {
    if (os.stage !== 'diagnostico') {
      return { error: `Diagnóstico só fecha na etapa Diagnóstico (este carro está em ${STAGE_LABELS[os.stage]}).`, status: 400 };
    }
    if (!clean(((input.diagnosis || {}) as Record<string, unknown>).problemName, 300)) {
      return { error: 'Registre o diagnóstico antes de passar para o Orçamento.', status: 400 };
    }
    os.stage = 'orcamento'; os.status = 'na_fila'; os.blockedReason = undefined;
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
      const renegotiating = os.stage === 'recepcao' && os.budget?.status === 'recusado';
      if (os.stage !== 'orcamento' && os.stage !== 'aprovacao' && !renegotiating) {
        return { error: `Orçamento só é montado depois do Diagnóstico (este carro está em ${STAGE_LABELS[os.stage]}).`, status: 400 };
      }
      const prev = os.budget;
      const prevByDesc = new Map((prev?.items || []).map((x) => [x.description.toLowerCase(), x]));
      const items = (Array.isArray(input.items) ? input.items : []).slice(0, 40).map((x: any) => {
        const description = clean(x?.description, 200);
        const kind = (['peca','mao_de_obra'].includes(String(x?.kind)) ? x.kind : 'outro') as BudgetItem['kind'];
        const before = prevByDesc.get(description.toLowerCase());
        return {
          description, kind,
          qty: Math.max(0.01, Math.min(1000, Number(x?.qty) || 1)),
          unitPrice: money(x?.unitPrice),
          proofStatus: kind === 'peca' ? (before?.proofStatus || 'suspeita') : undefined,
          proofs: kind === 'peca' ? (before?.proofs || []) : undefined,
        } as BudgetItem;
      }).filter((x) => x.description);
      const total = Math.round(items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0) * 100) / 100;
      if (input.markSent && (items.length === 0 || total <= 0)) {
        return { error: 'Monte o orçamento com itens e valores antes de enviar para aprovação.', status: 400 };
      }
      // Teto no servidor, por oficina: acima dele só com conferência do gestor.
      const workshop = await getWorkshop(wid).catch(() => null);
      const ceiling = workshop?.approvalCeiling ?? 800;
      const overCeiling = total > ceiling;
      if (input.markSent && overCeiling && actor.sector !== 'gestor' && !prev?.managerCheckedBy) {
        return { error: `Total acima do teto de R$ ${ceiling.toFixed(2)} da oficina. O gestor precisa conferir antes de enviar ao cliente.`, status: 409 };
      }
      // Editar durante aprovação muda o que o cliente viu: nova versão,
      // decisão anterior cai e o link antigo é revogado por quem chama.
      const changedWhileSent = Boolean(prev && (os.stage === 'aprovacao' || prev.status === 'aguardando_cliente')
        && JSON.stringify((prev.items || []).map((i) => [i.description, i.qty, i.unitPrice]))
          !== JSON.stringify(items.map((i) => [i.description, i.qty, i.unitPrice])));
      os.budget = {
        items,
        status: input.markSent || changedWhileSent ? 'aguardando_cliente'
          : (prev && ['aprovado','aguardando_peca','pronto_pagamento','pago'].includes(prev.status) ? prev.status : 'rascunho'),
        dueDate: clean(input.dueDate, 20) || prev?.dueDate,
        notes: clean(input.notes, 500) || undefined,
        clientDecision: changedWhileSent ? undefined : prev?.clientDecision,
        payment: prev?.payment,
        version: (prev?.version || 1) + (changedWhileSent ? 1 : 0),
        approvalId: changedWhileSent ? undefined : prev?.approvalId,
        sentAt: input.markSent ? now() : prev?.sentAt,
        ceiling,
        managerCheckedBy: overCeiling && actor.sector === 'gestor' ? actor.name : prev?.managerCheckedBy,
        managerCheckedAt: overCeiling && actor.sector === 'gestor' ? now() : prev?.managerCheckedAt,
        updatedBy: actor.name, updatedAt: now(),
      };
      if (changedWhileSent) {
        os.history.push({ at: now(), by: actor.name, sector: actor.sector,
          action: `Orçamento alterado durante a aprovação — nova versão ${os.budget.version}, cliente precisa aprovar de novo`,
          reason: `Total R$ ${total.toFixed(2)}` });
      }
      os.stage = input.markSent || changedWhileSent ? 'aprovacao' : 'orcamento';
      os.status = 'na_fila';
      os.history.push({ at: now(), by: actor.name, sector: actor.sector,
        action: input.markSent ? 'Orçamento enviado — aguardando aprovação do cliente' : 'Financeiro salvou o orçamento',
        reason: `Total R$ ${budgetTotal(os.budget).toFixed(2)}` });
    } else if (action === 'client-approved' || action === 'client-refused') {
      if (os.stage !== 'aprovacao' || !os.budget || os.budget.items.length === 0) {
        return { error: 'A decisão do cliente só é registrada na etapa Aprovação, com orçamento enviado.', status: 400 };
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
        os.stage = 'execucao'; os.status = input.waitingPart ? 'travado' : 'na_fila';
        os.blockedReason = input.waitingPart ? 'Aguardando peça' : undefined;
        os.history.push({ at: now(), by: actor.name, sector: actor.sector,
          action: 'Cliente aprovou o orçamento — execução liberada na Oficina',
          reason: `${os.budget.clientDecision.by} via ${os.budget.clientDecision.channel}` });
      } else {
        os.budget.status = 'recusado';
        os.stage = 'recepcao'; os.status = 'na_fila'; os.blockedReason = undefined;
        os.history.push({ at: now(), by: actor.name, sector: actor.sector,
          action: 'Cliente recusou o orçamento — voltou para a Recepção encerrar ou renegociar',
          reason: reason || `${os.budget.clientDecision.by} via ${os.budget.clientDecision.channel}` });
      }
    } else if (action === 'waiting-part' || action === 'part-arrived') {
      if (os.stage !== 'execucao' || !os.budget) {
        return { error: 'Aguardando peça é trava da etapa Execução, depois da aprovação do cliente.', status: 400 };
      }
      const waiting = action === 'waiting-part';
      os.budget.status = waiting ? 'aguardando_peca' : 'aprovado';
      os.budget.updatedBy = actor.name; os.budget.updatedAt = now();
      {
        os.status = waiting ? 'travado' : 'na_fila';
        os.blockedReason = waiting ? 'Aguardando peça' : undefined;
      }
      os.history.push({ at: now(), by: actor.name, sector: actor.sector,
        action: waiting ? 'Financeiro marcou aguardando peça' : 'Peça chegou — Oficina liberada', reason: reason || undefined });
    } else if (action === 'execution-ready') {
      if (os.stage !== 'execucao') {
        return { error: `Execução só termina na etapa Execução (este carro está em ${STAGE_LABELS[os.stage]}). Orçamento e aprovação vêm antes.`, status: 400 };
      }
      // Pix confirmado pelo link antes do fim da execução já é pagamento:
      // não volta para Pagamento cobrar de novo.
      const paidInFull = Boolean(os.budget?.payment && os.budget.payment.amount + 0.01 >= budgetTotal(os.budget));
      const unpaid = os.budget && os.budget.status !== 'pago' && !paidInFull && budgetTotal(os.budget) > 0;
      if (os.budget) {
        os.budget.status = unpaid ? 'pronto_pagamento' : paidInFull ? 'pago' : os.budget.status;
        os.budget.updatedBy = actor.name; os.budget.updatedAt = now();
      }
      os.stage = unpaid ? 'pagamento' : 'entrega';
      os.status = 'na_fila'; os.blockedReason = undefined;
      os.history.push({ at: now(), by: actor.name, sector: actor.sector,
        action: unpaid ? 'Oficina terminou — pronto, aguardando pagamento' : 'Oficina terminou — pronto para entrega',
        reason: reason || undefined });
    } else if (action === 'payment-recorded') {
      if (os.stage !== 'pagamento' || !os.budget) {
        return { error: `Pagamento só é registrado na etapa Pagamento, depois da Execução (este carro está em ${STAGE_LABELS[os.stage]}).`, status: 400 };
      }
      const totalDue = budgetTotal(os.budget);
      const amount = money(input.amount);
      if (!amount || amount + 0.01 < totalDue) {
        return { error: `Pagamento menor que o total não libera a entrega. Total R$ ${totalDue.toFixed(2)}; registre o valor recebido por inteiro ou deixe aguardando.`, status: 400 };
      }
      os.budget.payment = {
        method: clean(input.method, 60) || 'registrado na oficina',
        amount, at: now(), recordedBy: actor.name,
      };
      os.budget.status = 'pago';
      os.budget.updatedBy = actor.name; os.budget.updatedAt = now();
      os.stage = 'entrega'; os.status = 'na_fila'; os.blockedReason = undefined;
      os.history.push({ at: now(), by: actor.name, sector: actor.sector,
        action: 'Pagamento registrado pelo Financeiro',
        reason: `R$ ${amount.toFixed(2)} · ${os.budget.payment.method}` });
    }
  } else if (action === 'proof-record') {
    if (!['gestor','diagnostico','execucao','orcamento'].includes(actor.sector)) {
      return { error: 'Prova da peça é da Oficina ou do Financeiro (ou gestor).', status: 403 };
    }
    if (!os.budget?.items?.length) return { error: 'Monte o orçamento antes de registrar a prova da peça.', status: 400 };
    const desc = clean(input.description, 200).toLowerCase();
    if (!desc) {
      return { error: 'Diga de qual peça é a prova. Sem identificar a peça, nada é condenado.', status: 400 };
    }
    const item = os.budget.items.find((i) => i.kind === 'peca' && i.description.toLowerCase() === desc);
    if (!item) {
      // Nunca condena outra peça no lugar: prova sem peça correspondente
      // falha visível e nenhuma peça muda de estado.
      const pecas = os.budget.items.filter((i) => i.kind === 'peca').map((i) => i.description);
      return {
        error: pecas.length
          ? `Peça "${clean(input.description, 200)}" não está no orçamento como peça (tem: ${pecas.join('; ')}). Prova não registrada e nenhuma peça foi condenada.`
          : 'Nenhuma peça no orçamento para provar. Prova não registrada.',
        status: 400,
      };
    }
    const kind = (['medicao','foto','teste'].includes(String(input.kind)) ? input.kind : 'teste') as PartProofEntry['kind'];
    const photo = typeof input.photo === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(input.photo) && input.photo.length < 750_000
      ? input.photo : undefined;
    const entry: PartProofEntry = {
      kind, measured: clean(input.measured, 60) || undefined,
      expected: clean(input.expected, 60) || undefined,
      note: clean(input.note, 400) || undefined, photo, at: now(), by: actor.name,
    };
    if (!entry.measured && !entry.note && !entry.photo) {
      return { error: 'Prova precisa de medição, foto do dano ou teste descrito. Sem isso a peça continua suspeita.', status: 400 };
    }
    item.proofs = [...(item.proofs || []), entry].slice(-4);
    item.proofStatus = 'condenada';
    os.budget.updatedBy = actor.name; os.budget.updatedAt = now();
    os.history.push({ at: now(), by: actor.name, sector: actor.sector,
      action: `Peça condenada com prova: ${item.description}`,
      reason: entry.measured ? `Medido ${entry.measured} · esperado ${entry.expected || '—'}` : entry.note || 'Foto do dano' });
    void recordGateEvent(wid, 'proof_recorded', { osId: os.id, stage: os.stage });
  } else if (action === 'deliver') {
    if (os.stage !== 'entrega') return { error: `Entrega só na etapa Entrega (este carro está em ${STAGE_LABELS[os.stage]}).`, status: 400 };
    os.stage = 'entregue'; os.status = 'entregue'; os.deliveredAt = now();
    os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: 'Carro entregue ao cliente', reason: reason || undefined });
    void recordGateEvent(wid, 'delivered', { osId: os.id, stage: 'entregue' });
  } else if (action === 'return-recorded') {
    if (os.stage !== 'entregue') return { error: 'Retorno/garantia só depois da entrega.', status: 400 };
    if (!reason) return { error: 'Descreva o motivo do retorno.', status: 400 };
    const days = os.deliveredAt ? Math.max(0, Math.round((Date.now() - Date.parse(os.deliveredAt)) / 86400000)) : undefined;
    os.returnInfo = { at: now(), reason, recordedBy: actor.name, daysAfterDelivery: days };
    os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: 'Retorno/garantia registrado', reason });
    void recordGateEvent(wid, 'return_recorded', { osId: os.id, stage: 'entregue', meta: { daysAfterDelivery: days ?? -1 } });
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
    // Sem pular etapa: o avanço genérico só conclui a Entrega. As demais
    // etapas avançam pela ação própria, com registro (diagnóstico,
    // orçamento enviado, decisão do cliente, execução pronta, pagamento).
    if (os.stage === 'entrega') {
      os.stage = 'entregue'; os.status = 'entregue'; os.deliveredAt = now();
      os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: 'Carro entregue ao cliente', reason: reason || undefined });
      void recordGateEvent(wid, 'delivered', { osId: os.id, stage: 'entregue' });
    } else if (os.stage === 'entregue') {
      return { error: 'Este carro já foi entregue.', status: 400 };
    } else {
      return { error: `Etapa ${STAGE_LABELS[os.stage]} não se pula: conclua pela ação da etapa para deixar registro.`, status: 400 };
    }
  } else if (action === 'back') {
    // Devolver uma etapa, sempre com motivo registrado. Entregue não volta.
    if (os.stage === 'recepcao') return { error: 'Já está na primeira etapa (Recepção).', status: 400 };
    if (os.stage === 'entregue') return { error: 'Carro entregue não volta de etapa.', status: 400 };
    if (!reason) return { error: 'Devolver precisa de motivo.', status: 400 };
    const from = os.stage;
    os.stage = STAGES[STAGES.indexOf(os.stage) - 1];
    os.status = 'na_fila'; os.blockedReason = undefined;
    os.history.push({ at: now(), by: actor.name, sector: actor.sector, action: `Devolveu de ${STAGE_LABELS[from]} para ${STAGE_LABELS[os.stage]}`, reason });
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
  const saved = await saveOs(os, moneyAction);
  if (!saved) return { error: 'Banco indisponível agora. Nada foi registrado — tenta de novo em instantes.', status: 503 };
  void recordGateEvent(wid, 'os_stage', { osId: saved.id, stage: saved.stage, meta: { action } });
  if (action === 'budget-save' && input.markSent) {
    void recordGateEvent(wid, 'budget_sent', { osId: saved.id, stage: saved.stage, amount: budgetTotal(saved.budget) });
  }
  if (action === 'payment-recorded') {
    void recordGateEvent(wid, 'payment_recorded', { osId: saved.id, amount: saved.budget?.payment?.amount });
  }
  return { os: saved, status: 200 };
}

/** Liga o link do cliente à OS (verdade única FIN × link). */
export async function attachApprovalToOs(
  workshopId: string, osId: string, approvalId: string
): Promise<OsFlow | null> {
  const wid = requireWorkshopId(workshopId);
  const os = await getOsFlow(wid, clean(osId, 80));
  if (!os?.budget) return null;
  os.budget.approvalId = approvalId;
  os.budget.sentAt = os.budget.sentAt || now();
  os.budget.status = 'aguardando_cliente';
  os.stage = 'aprovacao'; os.status = 'na_fila';
  os.history.push({ at: now(), by: 'Financeiro', sector: 'orcamento', action: 'Link do cliente gerado e ligado a esta OS' });
  return saveOs(os, true);
}

/** Decisão vinda do link move a mesma OS que o FIN enxerga. */
export async function applyClientDecisionToOs(
  workshopId: string, osId: string, decision: 'approved' | 'rejected',
  by: string, note?: string, sentAt?: string
): Promise<OsFlow | null> {
  const wid = requireWorkshopId(workshopId);
  const os = await getOsFlow(wid, clean(osId, 80));
  if (!os?.budget) return null;
  const approved = decision === 'approved';
  if (os.budget.clientDecision) {
    // Idempotente só se for a MESMA decisão. Decisão diferente na OS é
    // divergência: devolve null para quem chama mostrar o erro, nunca
    // finge que o link e a OS concordam.
    return os.budget.clientDecision.decision === (approved ? 'aprovado' : 'recusado') ? os : null;
  }
  os.budget.clientDecision = {
    decision: approved ? 'aprovado' : 'recusado', by: clean(by, 120) || os.customer || 'cliente',
    channel: 'link do cliente', at: now(), recordedBy: 'link do cliente',
  };
  os.budget.updatedBy = 'link do cliente'; os.budget.updatedAt = now();
  if (approved) {
    os.budget.status = 'aprovado'; os.stage = 'execucao'; os.status = 'na_fila'; os.blockedReason = undefined;
  } else {
    os.budget.status = 'recusado'; os.stage = 'recepcao'; os.status = 'na_fila';
  }
  os.history.push({ at: now(), by: os.budget.clientDecision.by, sector: 'orcamento',
    action: approved ? 'Cliente aprovou pelo link — execução liberada' : 'Cliente recusou pelo link — voltou para a Recepção',
    reason: note ? clean(note, 300) : undefined });
  const saved = await saveOs(os, true);
  if (saved) {
    void recordGateEvent(wid, approved ? 'client_approved' : 'client_refused', {
      osId: saved.id, stage: saved.stage, amount: budgetTotal(saved.budget),
      durationMs: sentAt ? Date.now() - Date.parse(sentAt) : undefined,
    });
  }
  return saved;
}

/** Baixa do Pix confirmada reflete na OS (pagamento quando já executado). */
export async function applyPixConfirmedToOs(
  workshopId: string, osId: string, amount: number
): Promise<OsFlow | null> {
  const wid = requireWorkshopId(workshopId);
  const os = await getOsFlow(wid, clean(osId, 80));
  if (!os?.budget) return null;
  if (amount + 0.01 < budgetTotal(os.budget)) return null;
  // Baixa repetida (retry depois de erro) não duplica histórico.
  if (os.budget.payment && os.budget.payment.amount + 0.01 >= budgetTotal(os.budget)
      && os.budget.status === 'pago') return os;
  os.budget.payment = { method: 'Pix', amount, at: now(), recordedBy: 'Financeiro (baixa do link)' };
  if (os.stage === 'pagamento') {
    os.budget.status = 'pago'; os.stage = 'entrega'; os.status = 'na_fila';
  } else if (os.stage === 'entrega' || os.stage === 'entregue') {
    os.budget.status = 'pago';
  }
  os.budget.updatedBy = 'Financeiro'; os.budget.updatedAt = now();
  os.history.push({ at: now(), by: 'Financeiro', sector: 'orcamento',
    action: 'Pix confirmado pelo link — baixa registrada', reason: `R$ ${amount.toFixed(2)}` });
  const saved = await saveOs(os, true);
  if (saved) void recordGateEvent(wid, 'pix_confirmed', { osId: saved.id, amount });
  return saved;
}

/** Leitura por setor sem vazar dinheiro/telefone para quem não tem direito. */
export function redactOsForRole(os: OsFlow, role: Role): OsFlow {
  if (role === 'gestor' || role === 'orcamento') return os;
  const copy: OsFlow = { ...os };
  if (role !== 'recepcao' && role !== 'entrega') copy.customerPhone = undefined;
  if (copy.budget) {
    copy.budget = {
      ...copy.budget,
      items: copy.budget.items.map((i) => ({ ...i, unitPrice: 0 })),
      payment: undefined,
    };
  }
  return copy;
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
