/**
 * Tokens HMAC-SHA256 para APIs HENIZA.
 * A autenticação online falha de forma segura se AUTH_SECRET não estiver configurado.
 */
import crypto from 'crypto';

export type TokenPayload = {
  sub: string;
  email: string;
  name: string;
  role: string;
  workshop?: string;
  isAdmin?: boolean;
  permissions?: string[];
  iat: number;
  exp: number;
};

function secret(): string | null {
  const value = process.env.AUTH_SECRET || process.env.HENIZA_AUTH_SECRET || '';
  return value.length >= 32 ? value : null;
}

function b64url(input: Buffer | string): string {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function fromB64url(s: string): Buffer {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  return Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64');
}

export function hasAuthSecret(): boolean {
  return secret() !== null;
}

export function signToken(
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    workshop?: string;
    isAdmin?: boolean;
    permissions?: string[];
  },
  ttlSec = 60 * 60
): { token: string; exp: number } {
  const key = secret();
  if (!key) throw new Error('AUTH_SECRET ausente ou inválido: configure um segredo com pelo menos 32 caracteres.');
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    workshop: user.workshop,
    isAdmin: user.isAdmin === true,
    permissions: Array.isArray(user.permissions) ? user.permissions.slice(0, 100) : [],
    iat: now,
    exp: now + Math.min(Math.max(ttlSec, 60), 60 * 60 * 12),
  };
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(crypto.createHmac('sha256', key).update(body).digest());
  return { token: `${body}.${sig}`, exp: payload.exp };
}

export function verifyToken(token: string | null | undefined): TokenPayload | null {
  const key = secret();
  if (!key || !token) return null;
  const raw = token.startsWith('Bearer ') ? token.slice(7).trim() : token.trim();
  const parts = raw.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [body, sig] = parts;
  const expected = b64url(crypto.createHmac('sha256', key).update(body).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(fromB64url(body).toString('utf8')) as TokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (
      !payload ||
      typeof payload.sub !== 'string' || !payload.sub ||
      typeof payload.email !== 'string' ||
      typeof payload.name !== 'string' ||
      typeof payload.role !== 'string' ||
      (payload.permissions !== undefined && (!Array.isArray(payload.permissions) || !payload.permissions.every((p) => typeof p === 'string'))) ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number' ||
      payload.iat > now + 60 ||
      payload.exp <= now ||
      payload.exp <= payload.iat ||
      payload.exp - payload.iat > 60 * 60 * 12
    ) return null;
    return payload;
  } catch {
    return null;
  }
}

export function authFromRequest(req: { headers?: Record<string, unknown> }): TokenPayload | null {
  const h = req.headers || {};
  const auth = (h.authorization as string) || (h.Authorization as string) || '';
  return verifyToken(auth);
}

export type RemoteUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  workshop?: string;
  isAdmin?: boolean;
  passwordPlain?: string;
  passwordHash?: string;
  salt?: string;
};

export function loadRemoteUsers(): RemoteUser[] {
  const list: RemoteUser[] = [];
  const adminEmail = (process.env.HENIZA_ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPass = process.env.HENIZA_ADMIN_PASSWORD || '';
  if (adminEmail && adminPass) {
    list.push({
      id: 'admin-online',
      email: adminEmail,
      name: process.env.HENIZA_ADMIN_NAME || 'Administrador HENIZA',
      role: 'Administrador',
      workshop: 'Diretoria',
      isAdmin: true,
      passwordPlain: adminPass,
    });
  }
  try {
    if (process.env.HENIZA_USERS_JSON) {
      const extra = JSON.parse(process.env.HENIZA_USERS_JSON) as RemoteUser[];
      if (Array.isArray(extra)) {
        for (const user of extra) {
          if (
            user && typeof user.id === 'string' && user.id &&
            typeof user.email === 'string' && user.email &&
            typeof user.name === 'string' && user.name &&
            typeof user.role === 'string' && user.role &&
            (typeof user.passwordPlain === 'string' ||
              (typeof user.passwordHash === 'string' && typeof user.salt === 'string'))
          ) list.push(user);
        }
      }
    }
  } catch {
    /* configuração inválida: não carrega usuários extras */
  }
  return list;
}

export function verifyRemotePassword(user: RemoteUser, password: string): boolean {
  if (typeof password !== 'string' || !password) return false;
  if (user.passwordPlain) {
    const a = Buffer.from(user.passwordPlain);
    const b = Buffer.from(password);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (user.passwordHash && user.salt) {
    const hash = crypto.createHash('sha256').update(password + user.salt).digest('hex');
    const a = Buffer.from(user.passwordHash);
    const b = Buffer.from(hash);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  return false;
}

export function hasPermission(user: TokenPayload | null, permission: string): boolean {
  if (!user) return false;
  if (user.isAdmin === true) return true;
  return Array.isArray(user.permissions) && (user.permissions.includes('*') || user.permissions.includes(permission));
}
