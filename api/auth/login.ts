import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  loadRemoteUsers,
  signToken,
  verifyRemotePassword,
} from '../_lib/authTokens.js';
import { bootstrapGestor, checkPassword, findShopUser, normalizeRole, SECTOR_LABELS } from '../_lib/sectorStore.js';

// Limite de tentativas por IP+e-mail (janela deslizante em memória da
// instância; best-effort em serverless, suficiente para frear força bruta
// simples até as contas completas do passo 2).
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

    // 1) Usuário cadastrado pelo gestor (setor próprio). 2) Login atual (env) = gestor.
    const shopUser = await findShopUser(email).catch(() => null);
    if (shopUser && shopUser.active && checkPassword(shopUser, password)) {
      failures.delete(key);
      const { token, exp } = signToken({
        id: shopUser.id, email: shopUser.email, name: shopUser.name,
        role: SECTOR_LABELS[shopUser.sector], workshop: shopUser.workshop,
        sector: shopUser.sector, isAdmin: shopUser.sector === 'gestor',
      });
      return res.status(200).json({
        ok: true, token, expiresAt: exp * 1000, mode: 'online',
        user: { id: shopUser.id, name: shopUser.name, email: shopUser.email, role: SECTOR_LABELS[shopUser.sector], workshop: shopUser.workshop, sector: shopUser.sector, isAdmin: shopUser.sector === 'gestor' },
      });
    }
    const users = loadRemoteUsers();
    const matched = users.find((u) => u.email.toLowerCase() === email);
    if (!matched || !verifyRemotePassword(matched, password)) {
      const list = recentFailures(key, now);
      list.push(now);
      failures.set(key, list);
      return res.status(401).json({ ok: false, error: 'Credenciais inválidas' });
    }
    failures.delete(key);
    // Migração sem travar: primeiro login atual cria o gestor cadastrado.
    if (matched.isAdmin) await bootstrapGestor(matched.email, matched.name, password);
    const sector = normalizeRole(matched.role, matched.isAdmin);
    const { token, exp } = signToken({
      id: matched.id,
      email: matched.email,
      name: matched.name,
      role: matched.role,
      workshop: matched.workshop,
      sector,
      isAdmin: matched.isAdmin,
    });

    return res.status(200).json({
      ok: true,
      token,
      expiresAt: exp * 1000,
      user: {
        id: matched.id,
        name: matched.name,
        email: matched.email,
        role: matched.role,
        workshop: matched.workshop,
        sector,
        isAdmin: matched.isAdmin,
      },
      mode: 'online',
    });
  } catch (e: any) {
    // Sem AUTH_SECRET/variáveis o login nega sem vazar detalhe interno.
    return res.status(503).json({ ok: false, error: 'Login indisponível no momento.' });
  }
}
