import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authFromRequest } from '../_lib/authTokens.js';
import { deleteAccount, listAccounts, reviewAccount, type AccountRole, type AccountStatus } from '../_lib/authUsersStore.js';

const roles: AccountRole[] = ['Técnico Especialista', 'Operador de Oficina'];
const statuses: AccountStatus[] = ['aprovado', 'recusado'];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const actor = authFromRequest(req);
  if (!actor?.isAdmin) return res.status(403).json({ ok: false, error: 'Acesso administrativo necessário.' });
  try {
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
  } catch {
    return res.status(503).json({ ok: false, error: 'Não foi possível consultar ou atualizar os acessos.' });
  }
}
