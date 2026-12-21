import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../_lib/db.js';
import { hasSameOrigin, requireSession } from '../_lib/session.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['GET', 'POST', 'PUT'].includes(req.method || '')) {
    res.setHeader('Allow', 'GET, POST, PUT');
    return res.status(405).json({ error: 'Método não permitido.' });
  }
  if (req.method !== 'GET' && !hasSameOrigin(req)) {
    return res.status(403).json({ error: 'Origem não autorizada.' });
  }

  const session = await requireSession(req, res);
  if (!session) return;

  const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
  const establishmentId = req.method === 'GET'
    ? (typeof req.query.establishmentId === 'string' ? req.query.establishmentId : '')
    : (typeof body.establishmentId === 'string' ? body.establishmentId : '');

  if (!UUID_RE.test(establishmentId)) {
    return res.status(400).json({ error: 'Estabelecimento inválido.' });
  }

  if (req.method === 'GET') {
    try {
      const sql = getSql();
      const rows = await sql`
        SELECT get_professionals_for_user(
          ${session.user.id}, ${establishmentId}::uuid
        ) AS professionals
      `;
      return res.status(200).json(rows[0]?.professionals || []);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === '42501') return res.status(403).json({ error: 'Você não tem acesso a este estabelecimento.' });
      return res.status(500).json({ error: 'Não foi possível carregar a equipe.' });
    }
  }

  const professionalId = typeof body.professionalId === 'string' ? body.professionalId : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const active = typeof body.active === 'boolean' ? body.active : true;
  const serviceIds = Array.isArray(body.serviceIds) ? body.serviceIds : null;

  if ((req.method === 'PUT' && !UUID_RE.test(professionalId)) ||
      name.length < 2 || name.length > 120 || description.length > 500 ||
      !serviceIds || serviceIds.length > 100 ||
      !serviceIds.every((id) => typeof id === 'string' && UUID_RE.test(id)) ||
      new Set(serviceIds).size !== serviceIds.length) {
    return res.status(400).json({ error: 'Confira nome, descrição e serviços do profissional.' });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT manage_professional_for_user(
        ${session.user.id},
        ${establishmentId}::uuid,
        ${req.method === 'PUT' ? professionalId : null}::uuid,
        ${name},
        ${description},
        ${active},
        ${JSON.stringify(serviceIds)}::jsonb
      ) AS professional
    `;
    return res.status(req.method === 'POST' ? 201 : 200).json(rows[0]?.professional || {});
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === '42501') return res.status(403).json({ error: 'Você não tem permissão para gerenciar a equipe.' });
    if (code === '22023') return res.status(400).json({ error: 'Confira os serviços selecionados e os dados do profissional.' });
    if (code === 'P0002') return res.status(404).json({ error: 'Profissional não encontrado.' });
    return res.status(500).json({ error: 'Não foi possível salvar o profissional.' });
  }
}
