/**
 * Setores da oficina + usuários por setor.
 * Cadeia: recepção → triagem → diagnóstico → orçamento → execução → entrega.
 * Cada setor só movimenta o carro que está com ele; gestor vê e move tudo.
 * Senha com scrypt + salt. Persistência Postgres, memória como reserva.
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';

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
  active: boolean; createdAt: string;
};
type StoredUser = ShopUser & { passwordHash: string; salt: string };

export type OsHistoryEntry = { at: string; by: string; sector: string; action: string; reason?: string };
export type OsFlow = {
  id: string; plate: string; vehicle: string; customer: string; symptom: string;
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
  if (!isPostgresEnabled()) return false;
  if (global.__henizaSectorSchema) return true;
  const r = await query(`
    CREATE TABLE IF NOT EXISTS heniza_shop_users (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      sector TEXT NOT NULL, workshop TEXT, password_hash TEXT NOT NULL, salt TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS heniza_os_flow (
      id TEXT PRIMARY KEY, plate TEXT NOT NULL, vehicle TEXT NOT NULL DEFAULT '',
      customer TEXT NOT NULL DEFAULT '', symptom TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL DEFAULT 'normal', sector TEXT NOT NULL DEFAULT 'recepcao',
      status TEXT NOT NULL DEFAULT 'na_fila', blocked_reason TEXT,
      history JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_os_flow_sector ON heniza_os_flow (sector, status);
  `);
  if (r) global.__henizaSectorSchema = true;
  return Boolean(r);
}

function userFromDb(r: Record<string, unknown>): StoredUser {
  return {
    id: String(r.id), name: String(r.name), email: String(r.email),
    sector: normalizeRole(r.sector), workshop: r.workshop ? String(r.workshop) : undefined,
    active: r.active !== false, createdAt: new Date(r.created_at as string).toISOString(),
    passwordHash: String(r.password_hash), salt: String(r.salt),
  };
}
const publicUser = (u: StoredUser): ShopUser => ({
  id: u.id, name: u.name, email: u.email, sector: u.sector, workshop: u.workshop, active: u.active, createdAt: u.createdAt,
});

export async function findShopUser(email: string): Promise<StoredUser | null> {
  const e = clean(email, 160).toLowerCase();
  if (await ensureSchema()) {
    const r = await query('SELECT * FROM heniza_shop_users WHERE email=$1', [e]);
    if (r?.rows[0]) return userFromDb(r.rows[0] as Record<string, unknown>);
    if (r) return null;
  }
  return memUsers().find((u) => u.email === e) || null;
}

export async function listShopUsers(): Promise<ShopUser[]> {
  if (await ensureSchema()) {
    const r = await query('SELECT * FROM heniza_shop_users ORDER BY created_at');
    if (r) return r.rows.map((x) => publicUser(userFromDb(x as Record<string, unknown>)));
  }
  return memUsers().map(publicUser);
}

export async function upsertShopUser(input: Record<string, unknown>): Promise<ShopUser | null> {
  const email = clean(input.email, 160).toLowerCase();
  const name = clean(input.name, 120);
  const sector = normalizeRole(input.sector);
  const password = String(input.password || '');
  const id = clean(input.id, 80) || uid('usr');
  if (!email.includes('@') || !name) return null;
  const existing = await findShopUser(email);
  if (!existing && password.length < 6) return null;
  const cred = password.length >= 6 ? hashPassword(password) : existing ? { salt: existing.salt, hash: existing.passwordHash } : null;
  if (!cred) return null;
  const user: StoredUser = {
    id: existing?.id || id, name, email, sector,
    workshop: clean(input.workshop, 120) || existing?.workshop,
    active: input.active === undefined ? existing?.active ?? true : Boolean(input.active),
    createdAt: existing?.createdAt || now(), passwordHash: cred.hash, salt: cred.salt,
  };
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_shop_users (id,name,email,sector,workshop,password_hash,salt,active,created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (email) DO UPDATE SET name=$2,sector=$4,workshop=$5,password_hash=$6,salt=$7,active=$8
       RETURNING *`,
      [user.id, user.name, user.email, user.sector, user.workshop || null, user.passwordHash, user.salt, user.active, user.createdAt]
    );
    if (r?.rows[0]) return publicUser(userFromDb(r.rows[0] as Record<string, unknown>));
  }
  const list = memUsers();
  const i = list.findIndex((u) => u.email === email);
  if (i >= 0) list[i] = user; else list.push(user);
  return publicUser(user);
}

/** Primeiro acesso: login atual (env) vira gestor cadastrado, sem travar ninguém. */
export async function bootstrapGestor(email: string, name: string, password: string): Promise<void> {
  try {
    const users = await listShopUsers();
    if (users.length === 0) {
      await upsertShopUser({ email, name: name || 'Gestor', sector: 'gestor', password });
    }
  } catch { /* login não pode quebrar por causa do bootstrap */ }
}

function osFromDb(r: Record<string, unknown>): OsFlow {
  let history = r.history as OsHistoryEntry[];
  if (typeof history === 'string') { try { history = JSON.parse(history); } catch { history = []; } }
  return {
    id: String(r.id), plate: String(r.plate), vehicle: String(r.vehicle || ''),
    customer: String(r.customer || ''), symptom: String(r.symptom || ''),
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
      `INSERT INTO heniza_os_flow (id,plate,vehicle,customer,symptom,priority,sector,status,blocked_reason,history,created_at,updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12)
       ON CONFLICT (id) DO UPDATE SET plate=$2,vehicle=$3,customer=$4,symptom=$5,priority=$6,sector=$7,status=$8,blocked_reason=$9,history=$10::jsonb,updated_at=$12
       RETURNING *`,
      [os.id, os.plate, os.vehicle, os.customer, os.symptom, os.priority, os.sector, os.status,
       os.blockedReason || null, JSON.stringify(os.history.slice(-60)), os.createdAt, os.updatedAt]
    );
    if (r?.rows[0]) return osFromDb(r.rows[0] as Record<string, unknown>);
  }
  const list = memOs();
  const i = list.findIndex((o) => o.id === os.id);
  if (i >= 0) list[i] = os; else list.unshift(os);
  return os;
}

export async function listOsFlow(): Promise<OsFlow[]> {
  if (await ensureSchema()) {
    const r = await query('SELECT * FROM heniza_os_flow ORDER BY updated_at DESC LIMIT 200');
    if (r) return r.rows.map((x) => osFromDb(x as Record<string, unknown>));
  }
  return [...memOs()];
}

async function getOs(id: string): Promise<OsFlow | null> {
  if (await ensureSchema()) {
    const r = await query('SELECT * FROM heniza_os_flow WHERE id=$1', [id]);
    if (r?.rows[0]) return osFromDb(r.rows[0] as Record<string, unknown>);
    if (r) return null;
  }
  return memOs().find((o) => o.id === id) || null;
}

export async function createOs(input: Record<string, unknown>, actor: { name: string; sector: Role }): Promise<OsFlow | null> {
  const plate = clean(input.plate, 10).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (plate.length < 6) return null;
  const os: OsFlow = {
    id: uid('os'), plate,
    vehicle: clean(input.vehicle, 120), customer: clean(input.customer, 120),
    symptom: clean(input.symptom, 500),
    priority: (['alta', 'urgente'].includes(String(input.priority)) ? input.priority : 'normal') as OsFlow['priority'],
    sector: 'recepcao', status: 'na_fila',
    history: [{ at: now(), by: actor.name, sector: actor.sector, action: 'Carro entrou na recepção' }],
    createdAt: now(), updatedAt: now(),
  };
  return saveOs(os);
}

export type MoveResult = { os?: OsFlow; error?: string; status: number };

export async function moveOs(
  input: Record<string, unknown>,
  actor: { name: string; sector: Role }
): Promise<MoveResult> {
  const os = await getOs(clean(input.id, 80));
  if (!os) return { error: 'Carro não encontrado no pátio.', status: 404 };
  if (actor.sector !== 'gestor' && actor.sector !== os.sector) {
    return { error: `Este carro está com ${SECTOR_LABELS[os.sector]}. Só esse setor (ou o gestor) movimenta.`, status: 403 };
  }
  const action = String(input.action || 'next');
  const reason = clean(input.reason, 300);
  const idx = SECTORS.indexOf(os.sector);
  if (action === 'next') {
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
