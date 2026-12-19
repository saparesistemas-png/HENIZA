import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  loadRemoteUsers,
  signToken,
  verifyRemotePassword,
} from '../_lib/authTokens.js';
import {
  bootstrapGestor,
  checkPassword,
  findShopUser,
  normalizeRole,
  SECTOR_LABELS,
  type Role,
} from '../_lib/sectorStore.js';
import {
  DEFAULT_WORKSHOP_ID,
  SUSPENDED_MESSAGE,
  getWorkshop,
  type Workshop,
} from '../_lib/platformStore.js';

// Limite de tentativas por IP+e-mail (janela deslizante em memória da
// instância; best-effort em serverless, suficiente para frear força bruta).
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, number[]>();

function clientKey(req: VercelRequest, email: string): string {
  const fwd = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd || '').split(',')[0].trim() || 'unknown';
  return `${ip}|${email}`;
}

function recentFailures(key: string, now: number): number[] {
  const list = (failures.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  if (list.length) failures.set(key, list);
  else failures.delete(key);
  return list;
}

function applyCors(req: VercelRequest, res: VercelResponse) {
  const origin = String(req.headers.origin || '');
  const allowed =
    origin === 'https://heniza.com' ||
    /^https:\/\/[a-z0-9-]+\.heniza\.com$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

type LoginIdentity = {
  id: string;
  name: string;
  email: string;
  role: string;
  sector: Role;
  isAdmin: boolean;
  platformAdmin: boolean;
  sessionVersion?: number;
  workshop: Workshop;
};

function respondLogin(res: VercelResponse, identity: LoginIdentity) {
  const { token, exp } = signToken({
    id: identity.id,
    email: identity.email,
    name: identity.name,
    role: identity.role,
    workshop: identity.workshop.name,
    sector: identity.sector,
    isAdmin: identity.isAdmin,
    workshopId: identity.workshop.id,
    workshopName: identity.workshop.name,
    platformAdmin: identity.platformAdmin,
    sessionVersion: identity.sessionVersion,
  });
  return res.status(200).json({
    ok: true,
    token,
    expiresAt: exp * 1000,
    mode: 'online',
    user: {
      id: identity.id,
      name: identity.name,
      email: identity.email,
      role: identity.role,
      workshop: identity.workshop.name,
      sector: identity.sector,
      isAdmin: identity.isAdmin,
      workshopId: identity.workshop.id,
      workshopName: identity.workshop.name,
      platformAdmin: identity.platformAdmin,
    },
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) {
      return res.status(400).json({ ok: false, error: 'E-mail e senha obrigatórios' });
    }

    const now = Date.now();
    const key = clientKey(req, email);
    if (recentFailures(key, now).length >= MAX_FAILURES) {
      res.setHeader('Retry-After', String(Math.ceil(WINDOW_MS / 1000)));
      return res
        .status(429)
        .json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' });
    }
    const fail = () => {
      const list = recentFailures(key, now);
      list.push(now);
      failures.set(key, list);
      return res.status(401).json({ ok: false, error: 'Credenciais inválidas' });
    };

    const remoteUsers = loadRemoteUsers();
    const envAdmin = remoteUsers.find((u) => u.platformAdmin && u.email.toLowerCase() === email);

    // 1) Login env HENIZA = platformAdmin + gestor da oficina principal.
    //    A senha do env é a fonte da verdade desse e-mail (sem cair para
    //    uma senha antiga cadastrada).
    if (envAdmin) {
      if (!verifyRemotePassword(envAdmin, password)) return fail();
      failures.delete(key);
      const gestor = await bootstrapGestor(envAdmin.email, envAdmin.name, password);
      const workshop = await getWorkshop(DEFAULT_WORKSHOP_ID);
      if (!workshop) {
        return res.status(503).json({ ok: false, error: 'Login indisponível no momento.' });
      }
      return respondLogin(res, {
        id: gestor?.id || envAdmin.id,
        name: gestor?.name || envAdmin.name,
        email: envAdmin.email,
        role: SECTOR_LABELS.gestor,
        sector: 'gestor',
        isAdmin: true,
        platformAdmin: true,
        sessionVersion: gestor?.sessionVersion,
        workshop,
      });
    }

    // 2) Usuário cadastrado de uma oficina (gestor ou setor).
    const shopUser = await findShopUser(email).catch(() => null);
    if (shopUser && shopUser.active && checkPassword(shopUser, password)) {
      const workshop = await getWorkshop(shopUser.workshopId);
      if (!workshop) {
        return res.status(403).json({
          ok: false,
          error: 'Oficina deste usuário não encontrada. Fale com a HENIZA.',
        });
      }
      if (workshop.status === 'suspensa' && !shopUser.platformAdmin) {
        failures.delete(key);
        return res.status(403).json({ ok: false, error: SUSPENDED_MESSAGE });
      }
      failures.delete(key);
      return respondLogin(res, {
        id: shopUser.id,
        name: shopUser.name,
        email: shopUser.email,
        role: SECTOR_LABELS[shopUser.sector],
        sector: shopUser.sector,
        isAdmin: shopUser.sector === 'gestor',
        // platformAdmin cadastrado só existe via bootstrap do env; o
        // e-mail dele é o do env e cai no ramo 1 acima.
        platformAdmin: false,
        sessionVersion: shopUser.sessionVersion,
        workshop,
      });
    }

    // 3) Usuários legados do HENIZA_USERS_JSON: oficina principal,
    //    nunca platformAdmin.
    const matched = remoteUsers.find((u) => u.email.toLowerCase() === email);
    if (!matched || !verifyRemotePassword(matched, password)) return fail();
    const workshop = await getWorkshop(DEFAULT_WORKSHOP_ID);
    if (!workshop) {
      return res.status(503).json({ ok: false, error: 'Login indisponível no momento.' });
    }
    if (workshop.status === 'suspensa') {
      failures.delete(key);
      return res.status(403).json({ ok: false, error: SUSPENDED_MESSAGE });
    }
    failures.delete(key);
    const sector = normalizeRole(matched.role, matched.isAdmin);
    return respondLogin(res, {
      id: matched.id,
      name: matched.name,
      email: matched.email,
      role: matched.role,
      sector,
      isAdmin: Boolean(matched.isAdmin),
      platformAdmin: false,
      workshop,
    });
  } catch {
    // Sem AUTH_SECRET/variáveis o login nega sem vazar detalhe interno.
    return res.status(503).json({ ok: false, error: 'Login indisponível no momento.' });
  }
}
