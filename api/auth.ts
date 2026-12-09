import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';
import { authFromRequest, hasAuthSecret, signToken } from './_lib/authTokens.js';
import {
  createAccountRequest,
  deleteAccount,
  ensureAuthSchema,
  ensureBootstrapAdmin,
  findAccountByEmail,
  listAccounts,
  reviewAccount,
  verifyPassword,
  consumeLoginAttempt,
  clearLoginAttempts,
  type AccountRole,
  type AccountStatus,
} from './_lib/authUsersStore.js';

const roles: AccountRole[] = ['Técnico Especialista', 'Operador de Oficina'];
const statuses: AccountStatus[] = ['aprovado', 'recusado'];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  const action = String(req.query.action || '');

  try {
    if (action === 'login') {
      if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
      if (!hasAuthSecret()) return res.status(503).json({ ok: false, error: 'Autenticação online não configurada no servidor.' });
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !password || email.length > 254 || password.length > 1024) {
        return res.status(400).json({ ok: false, error: 'E-mail e senha válidos são obrigatórios.' });
      }
      await ensureBootstrapAdmin();
      const forwarded = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown');
      const ip = forwarded.split(',')[0].trim().slice(0, 100);
      const attemptKey = crypto.createHash('sha256').update(`${ip}|${email}`).digest('hex');
      if (!(await consumeLoginAttempt(attemptKey))) {
        return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde 15 minutos antes de tentar novamente.' });
      }
      const account = await findAccountByEmail(email);
      if (!account || account.status !== 'aprovado' || !verifyPassword(password, account.passwordHash)) {
        return res.status(401).json({ ok: false, error: 'Credenciais inválidas.' });
      }
      await clearLoginAttempts(attemptKey);
      const { token, exp } = signToken({
        id: account.id, email: account.email, name: account.name, role: account.role,
        workshop: account.workshop, isAdmin: account.isAdmin, permissions: account.permissions,
      });
      return res.status(200).json({
        ok: true, token, expiresAt: exp * 1000, mode: 'online',
        user: {
          id: account.id, name: account.name, email: account.email, role: account.role,
          workshop: account.workshop, isAdmin: account.isAdmin, permissions: account.permissions,
        },
      });
    }

    if (action === 'session') {
      if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });
      const user = authFromRequest(req);
      if (!user) return res.status(401).json({ ok: false, error: 'Sessão inválida ou expirada.' });
      return res.status(200).json({
        ok: true,
        user: {
          id: user.sub, name: user.name, email: user.email, role: user.role,
          workshop: user.workshop, isAdmin: user.isAdmin, permissions: user.permissions || [],
        },
        exp: user.exp,
      });
    }

    if (action === 'register') {
      if (!hasAuthSecret()) return res.status(503).json({ ok: false, error: 'Cadastro online indisponível neste ambiente.' });
      if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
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
      return res.status(201).json({
        ok: true, message: 'Cadastro recebido e aguardando aprovação.',
        account: { id: account.id, name: account.name, email: account.email, workshop: account.workshop, status: account.status, requestedAt: account.requestedAt },
      });
    }

    if (action === 'users') {
      const actor = authFromRequest(req);
      if (!actor?.isAdmin) return res.status(403).json({ ok: false, error: 'Acesso administrativo necessário.' });
      if (req.method === 'GET') {
        const users = await listAccounts();
        return res.status(200).json({ ok: true, users, pendingCount: users.filter((u) => u.status === 'pendente').length });
      }
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      if (req.method === 'PATCH') {
        const id = String(body.id || '').slice(0, 100);
        const status = body.status as AccountStatus;
        const role = body.role as AccountRole | undefined;
        if (!id || !statuses.includes(status) || (role && !roles.includes(role))) {
          return res.status(400).json({ ok: false, error: 'Dados de aprovação inválidos.' });
        }
        const account = await reviewAccount(id, status, role);
        if (!account) return res.status(404).json({ ok: false, error: 'Cadastro não encontrado.' });
        return res.status(200).json({ ok: true, account });
      }
      if (req.method === 'DELETE') {
        const id = String(body.id || '').slice(0, 100);
        if (!id) return res.status(400).json({ ok: false, error: 'Identificador obrigatório.' });
        const deleted = await deleteAccount(id);
        return deleted ? res.status(200).json({ ok: true }) : res.status(404).json({ ok: false, error: 'Cadastro não encontrado.' });
      }
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    return res.status(404).json({ ok: false, error: 'Rota de autenticação não encontrada.' });
  } catch (error) {
    const message = String(error instanceof Error ? error.message : '');
    if (/duplicate key|unique constraint/i.test(message)) {
      return res.status(409).json({ ok: false, error: 'Este e-mail já possui cadastro ou solicitação.' });
    }
    return res.status(503).json({ ok: false, error: 'Não foi possível concluir a operação de autenticação.' });
  }
}
