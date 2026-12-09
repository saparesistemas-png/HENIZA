import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createAccountRequest, ensureAuthSchema } from '../_lib/authUsersStore.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const workshop = String(body.workshop || '').trim();
    if (name.length < 2 || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return res.status(400).json({ ok: false, error: 'Informe nome e e-mail válidos.' });
    }
    if (password.length < 10 || password.length > 128) {
      return res.status(400).json({ ok: false, error: 'A senha deve ter entre 10 e 128 caracteres.' });
    }
    if (workshop.length < 2 || workshop.length > 120) {
      return res.status(400).json({ ok: false, error: 'Informe o nome da oficina.' });
    }
    await ensureAuthSchema();
    const account = await createAccountRequest({ name, email, password, workshop });
    return res.status(201).json({ ok: true, message: 'Cadastro recebido e aguardando aprovação.', account: { id: account.id, name: account.name, email: account.email, workshop: account.workshop, status: account.status, requestedAt: account.requestedAt } });
  } catch (error) {
    const message = String(error instanceof Error ? error.message : '');
    if (/duplicate key|unique constraint/i.test(message)) {
      return res.status(409).json({ ok: false, error: 'Este e-mail já possui cadastro ou solicitação.' });
    }
    return res.status(503).json({ ok: false, error: 'Não foi possível registrar a solicitação no servidor.' });
  }
}
