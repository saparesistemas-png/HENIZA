import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg';

export type AccountStatus = 'pendente' | 'aprovado' | 'recusado';
export type AccountRole = 'Administrador' | 'Técnico Especialista' | 'Operador de Oficina';

export type Account = {
  id: string;
  name: string;
  email: string;
  workshop: string;
  role: AccountRole;
  status: AccountStatus;
  isAdmin: boolean;
  requestedAt: string;
  reviewedAt?: string;
};

const ROLE_PERMISSIONS: Record<AccountRole, string[]> = {
  Administrador: ['*'],
  'Técnico Especialista': ['os:read', 'os:write', 'diagnosis:read', 'diagnosis:write', 'knowledge:read', 'knowledge:contribute', 'stock:read', 'budget:read', 'budget:write'],
  'Operador de Oficina': ['os:read', 'os:create', 'os:write', 'customer:read', 'vehicle:read', 'budget:read'],
};

function requireDatabase() {
  if (!isPostgresEnabled()) throw new Error('Banco de dados não configurado.');
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return `scrypt:${salt.toString('base64url')}:${derived.toString('base64url')}`;
}

export function verifyPassword(password: string, encoded: string): boolean {
  try {
    const [algorithm, saltText, hashText] = encoded.split(':');
    if (algorithm !== 'scrypt' || !saltText || !hashText) return false;
    const salt = Buffer.from(saltText, 'base64url');
    const expected = Buffer.from(hashText, 'base64url');
    const actual = crypto.scryptSync(password, salt, expected.length);
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export async function ensureAuthSchema(): Promise<void> {
  requireDatabase();
  await query(`
    CREATE TABLE IF NOT EXISTS heniza_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      workshop TEXT NOT NULL,
      role TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pendente',
      is_admin BOOLEAN NOT NULL DEFAULT FALSE,
      requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      reviewed_at TIMESTAMPTZ,
      permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await query('CREATE UNIQUE INDEX IF NOT EXISTS heniza_users_email_lower_uq ON heniza_users (LOWER(email))');
  await query('CREATE INDEX IF NOT EXISTS heniza_users_workshop_status_idx ON heniza_users (workshop, status)');
  await query(`CREATE TABLE IF NOT EXISTS heniza_auth_attempts (attempt_key TEXT PRIMARY KEY, window_started TIMESTAMPTZ NOT NULL DEFAULT NOW(), attempts INTEGER NOT NULL DEFAULT 0, blocked_until TIMESTAMPTZ)`);
}

function accountFromRow(row: Record<string, unknown>): Account {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    workshop: String(row.workshop || ''),
    role: row.role as AccountRole,
    status: row.status as AccountStatus,
    isAdmin: row.is_admin === true,
    requestedAt: new Date(String(row.requested_at)).toISOString(),
    reviewedAt: row.reviewed_at ? new Date(String(row.reviewed_at)).toISOString() : undefined,
  };
}

export async function ensureBootstrapAdmin(): Promise<void> {
  await ensureAuthSchema();
  const email = (process.env.HENIZA_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.HENIZA_ADMIN_PASSWORD || '';
  if (!email || !password) return;
  const existing = await query('SELECT id FROM heniza_users WHERE LOWER(email) = LOWER($1) LIMIT 1', [email]);
  if (existing?.rows?.length) return;
  const id = 'admin-' + crypto.randomUUID();
  const passwordHash = hashPassword(password);
  await query(
    `INSERT INTO heniza_users (id, name, email, password_hash, workshop, role, status, is_admin, permissions)
     VALUES ($1,$2,$3,$4,$5,$6,'aprovado',TRUE,$7::jsonb)
     ON CONFLICT DO NOTHING`,
    [id, (process.env.HENIZA_ADMIN_NAME || 'Administrador HENIZA').slice(0,120), email, passwordHash, 'Diretoria', 'Administrador', JSON.stringify(ROLE_PERMISSIONS.Administrador)]
  );
}

export async function findAccountByEmail(email: string): Promise<(Account & { passwordHash: string; permissions: string[] }) | null> {
  await ensureAuthSchema();
  const result = await query('SELECT * FROM heniza_users WHERE LOWER(email) = LOWER($1) LIMIT 1', [email]);
  const row = result?.rows?.[0] as Record<string, unknown> | undefined;
  if (!row) return null;
  const account = accountFromRow(row);
  const permissions = Array.isArray(row.permissions) ? row.permissions as string[] : ROLE_PERMISSIONS[account.role] || [];
  return { ...account, passwordHash: String(row.password_hash), permissions };
}

export async function createAccountRequest(input: { name: string; email: string; password: string; workshop: string }): Promise<Account> {
  await ensureAuthSchema();
  const id = 'usr-' + crypto.randomUUID();
  const result = await query(
    `INSERT INTO heniza_users (id,name,email,password_hash,workshop,role,status,is_admin,permissions)
     VALUES ($1,$2,$3,$4,$5,'Técnico Especialista','pendente',FALSE,$6::jsonb)
     RETURNING *`,
    [id, input.name.trim(), input.email.trim().toLowerCase(), hashPassword(input.password), input.workshop.trim(), JSON.stringify(ROLE_PERMISSIONS['Técnico Especialista'])]
  );
  if (!result?.rows?.[0]) throw new Error('Não foi possível salvar o cadastro.');
  return accountFromRow(result.rows[0] as Record<string, unknown>);
}

export async function listAccounts(): Promise<Account[]> {
  await ensureAuthSchema();
  const result = await query('SELECT * FROM heniza_users WHERE is_admin = FALSE ORDER BY requested_at DESC LIMIT 500');
  return (result?.rows || []).map((row) => accountFromRow(row as Record<string, unknown>));
}

export async function reviewAccount(id: string, status: AccountStatus, role?: AccountRole): Promise<Account | null> {
  await ensureAuthSchema();
  const permissions = role ? ROLE_PERMISSIONS[role] : undefined;
  const result = await query(
    `UPDATE heniza_users
     SET status=$2, role=COALESCE($3,role), permissions=COALESCE($4::jsonb,permissions),
         reviewed_at=NOW(), updated_at=NOW()
     WHERE id=$1 AND is_admin=FALSE
     RETURNING *`,
    [id, status, role || null, permissions ? JSON.stringify(permissions) : null]
  );
  return result?.rows?.[0] ? accountFromRow(result.rows[0] as Record<string, unknown>) : null;
}

export async function deleteAccount(id: string): Promise<boolean> {
  await ensureAuthSchema();
  const result = await query('DELETE FROM heniza_users WHERE id=$1 AND is_admin=FALSE RETURNING id', [id]);
  return Boolean(result?.rows?.length);
}

export function permissionsForRole(role: AccountRole): string[] {
  return ROLE_PERMISSIONS[role] || [];
}

export async function consumeLoginAttempt(attemptKey: string): Promise<boolean> {
  await ensureAuthSchema();
  const result = await query(
    `INSERT INTO heniza_auth_attempts (attempt_key, window_started, attempts, blocked_until)
     VALUES ($1, NOW(), 1, NULL)
     ON CONFLICT (attempt_key) DO UPDATE SET
       attempts = CASE
         WHEN heniza_auth_attempts.window_started < NOW() - INTERVAL '15 minutes' THEN 1
         ELSE heniza_auth_attempts.attempts + 1
       END,
       window_started = CASE
         WHEN heniza_auth_attempts.window_started < NOW() - INTERVAL '15 minutes' THEN NOW()
         ELSE heniza_auth_attempts.window_started
       END,
       blocked_until = CASE
         WHEN heniza_auth_attempts.window_started < NOW() - INTERVAL '15 minutes' THEN NULL
         WHEN heniza_auth_attempts.attempts + 1 >= 8 THEN NOW() + INTERVAL '15 minutes'
         ELSE heniza_auth_attempts.blocked_until
       END
     RETURNING attempts, blocked_until`,
    [attemptKey]
  );
  const row = result?.rows?.[0] as { attempts?: number; blocked_until?: Date | string | null } | undefined;
  if (!row) throw new Error('Não foi possível verificar limite de tentativas.');
  const blockedUntil = row.blocked_until ? new Date(row.blocked_until).getTime() : 0;
  return Number(row.attempts || 0) < 8 && blockedUntil <= Date.now();
}

export async function clearLoginAttempts(attemptKey: string): Promise<void> {
  await ensureAuthSchema();
  await query('DELETE FROM heniza_auth_attempts WHERE attempt_key = $1', [attemptKey]);
}
