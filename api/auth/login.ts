import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  hasAuthSecret,
  loadRemoteUsers,
  signToken,
  verifyRemotePassword,
} from '../_lib/authTokens.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  if (!hasAuthSecret()) {
    return res.status(503).json({ ok: false, error: 'Autenticação online não configurada no servidor.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password || email.length > 254 || password.length > 1024) {
      return res.status(400).json({ ok: false, error: 'E-mail e senha válidos são obrigatórios.' });
    }

    const users = loadRemoteUsers();
    const matched = users.find((u) => u.email.toLowerCase() === email);
    if (!matched || !verifyRemotePassword(matched, password)) {
      return res.status(401).json({ ok: false, error: 'Credenciais inválidas' });
    }

    const { token, exp } = signToken({
      id: matched.id,
      email: matched.email,
      name: matched.name,
      role: matched.role,
      workshop: matched.workshop,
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
        isAdmin: matched.isAdmin,
      },
      mode: 'online',
    });
  } catch {
    return res.status(503).json({ ok: false, error: 'Não foi possível autenticar no momento.' });
  }
}
