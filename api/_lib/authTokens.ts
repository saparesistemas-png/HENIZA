/**
 * Tokens JWT-like (HMAC-SHA256) para APIs HENIZA.
 * AUTH_SECRET (ou HENIZA_AUTH_SECRET) é obrigatório: sem variável
 * definida o login falha fechado — nenhum segredo de reserva no código.
 */
import crypto from 'crypto';

export type TokenPayload = {
  sub: string;
  email: string;
  name: string;
  role: string;
  /** Legado: nome da oficina. Prefira workshopName. */
  workshop?: string;
  sector?: string;
  isAdmin?: boolean;
  /** Multi-oficina: oficina do usuário (platformAdmin = principal). */
  workshopId?: string;
  workshopName?: string;
  /** Só HENIZA (login env). Gestor de oficina NÃO é platformAdmin. */
  platformAdmin?: boolean;
  /** Aluno externo EDUCA (curso OficIA): só entra no AVA, no curso comprado. */
  educaStudent?: boolean;
  /** Professor EDUCA convidado: só edita o próprio perfil de professor. */
  educaTeacher?: boolean;
  /** Versão da sessão do usuário: trocar setor/senha/desativar sobe a
   *  versão no cadastro e o token antigo cai na guarda de sessão. */
  sv?: number;
  iat: number;
  exp: number;
};

function secret(): string {
  const value = process.env.AUTH_SECRET || process.env.HENIZA_AUTH_SECRET;
  if (!value) {
    throw new Error('AUTH_SECRET não configurado');
  }
  return value;
}

function b64url(input: Buffer | string): string {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return buf
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function fromB64url(s: string): Buffer {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(b64, 'base64');
}

export function signToken(
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    workshop?: string;
    sector?: string;
    isAdmin?: boolean;
    workshopId?: string;
    workshopName?: string;
    platformAdmin?: boolean;
    educaStudent?: boolean;
    educaTeacher?: boolean;
    sessionVersion?: number;
  },
  ttlSec = 60 * 60 * 12
): { token: string; exp: number } {
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    workshop: user.workshopName || user.workshop,
    sector: user.sector,
    isAdmin: user.isAdmin,
    workshopId: user.workshopId,
    workshopName: user.workshopName || user.workshop,
    platformAdmin: user.platformAdmin === true,
    educaStudent: user.educaStudent === true,
    educaTeacher: user.educaTeacher === true,
    sv: user.sessionVersion || 1,
    iat: now,
    exp: now + ttlSec,
  };
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(crypto.createHmac('sha256', secret()).update(body).digest());
  return { token: `${body}.${sig}`, exp: payload.exp };
}

export function verifyToken(token: string | null | undefined): TokenPayload | null {
  if (!token) return null;
  const raw = token.startsWith('Bearer ') ? token.slice(7).trim() : token.trim();
  const [body, sig] = raw.split('.');
  if (!body || !sig) return null;
  let expected: string;
  try {
    expected = b64url(crypto.createHmac('sha256', secret()).update(body).digest());
  } catch {
    return null;
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(fromB64url(body).toString('utf8')) as TokenPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function authFromRequest(req: { headers?: Record<string, unknown> }): TokenPayload | null {
  const h = req.headers || {};
  const auth =
    (h.authorization as string) ||
    (h.Authorization as string) ||
    '';
  return verifyToken(auth);
}

export type RemoteUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  workshop?: string;
  isAdmin?: boolean;
  /** Só o login env HENIZA_ADMIN_*; JSON nunca vira platformAdmin. */
  platformAdmin?: boolean;
  /** sha256 hex of password+salt or plain only for env bootstrap */
  passwordPlain?: string;
  passwordHash?: string;
  salt?: string;
};

export function loadRemoteUsers(): RemoteUser[] {
  const list: RemoteUser[] = [];
  const adminEmail = (process.env.HENIZA_ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPass = process.env.HENIZA_ADMIN_PASSWORD || '';
  // Sem variáveis definidas não existe admin: login nega (fail-closed).
  if (adminEmail && adminPass) {
    list.push({
      id: 'admin-online',
      email: adminEmail,
      name: process.env.HENIZA_ADMIN_NAME || 'Administrador HENIZA',
      role: 'Administrador',
      workshop: 'Diretoria',
      isAdmin: true,
      platformAdmin: true,
      passwordPlain: adminPass,
    });
  }
  try {
    if (process.env.HENIZA_USERS_JSON) {
      const extra = JSON.parse(process.env.HENIZA_USERS_JSON) as RemoteUser[];
      if (Array.isArray(extra)) {
        // Usuários extras só com senha hasheada (passwordHash + salt);
        // senha em texto puro no JSON é ignorada.
        list.push(
          ...extra
            .filter((u) => u && typeof u.email === 'string' && u.passwordHash && u.salt)
            .map((u) => ({ ...u, platformAdmin: false }))
        );
      }
    }
  } catch {
    /* ignore */
  }
  return list;
}

function timingSafeEqualString(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function verifyRemotePassword(user: RemoteUser, password: string): boolean {
  if (user.passwordPlain) {
    return timingSafeEqualString(user.passwordPlain, password);
  }
  if (user.passwordHash && user.salt) {
    const hash = crypto.createHash('sha256').update(password + user.salt).digest('hex');
    return timingSafeEqualString(hash, user.passwordHash);
  }
  return false;
}
