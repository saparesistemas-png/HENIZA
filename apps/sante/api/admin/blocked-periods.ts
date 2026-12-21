import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../_lib/db.js';
import { hasSameOrigin, requireSession } from '../_lib/session.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['GET', 'POST', 'DELETE'].includes(req.method || '')) {
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Método não permitido.' });
  }
  if (req.method !== 'GET' && !hasSameOrigin(req)) {
    return res.status(403).json({ error: 'Origem não autorizada.' });
  }

  const session = await requireSession(req, res);
  if (!session) return;

  const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
  const query = req.query;
  const establishmentId = req.method === 'GET'
    ? (typeof query.establishmentId === 'string' ? query.establishmentId : '')
    : (typeof body.establishmentId === 'string' ? body.establishmentId : '');

  if (!UUID_RE.test(establishmentId)) {
    return res.status(400).json({ error: 'Estabelecimento inválido.' });
  }

  try {
    const sql = getSql();
    if (req.method === 'GET') {
      const from = typeof query.from === 'string' ? query.from : new Date().toISOString();
      const to = typeof query.to === 'string'
        ? query.to
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      if (!ISO_RE.test(from) || !ISO_RE.test(to) ||
          !Number.isFinite(Date.parse(from)) || !Number.isFinite(Date.parse(to))) {
        return res.status(400).json({ error: 'Intervalo de datas inválido.' });
      }
      const rows = await sql`
        SELECT get_blocked_periods_for_user(
          ${session.user.id}, ${establishmentId}::uuid,
          ${new Date(from).toISOString()}::timestamptz,
          ${new Date(to).toISOString()}::timestamptz
        ) AS blocks
      `;
      return res.status(200).json(rows[0]?.blocks || []);
    }

    if (req.method === 'POST') {
      const professionalId = typeof body.professionalId === 'string' && body.professionalId
        ? body.professionalId : null;
      const startsAt = typeof body.startsAt === 'string' ? body.startsAt : '';
      const endsAt = typeof body.endsAt === 'string' ? body.endsAt : '';
      const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
      if ((professionalId && !UUID_RE.test(professionalId)) ||
          !ISO_RE.test(startsAt) || !ISO_RE.test(endsAt) ||
          !Number.isFinite(Date.parse(startsAt)) || !Number.isFinite(Date.parse(endsAt)) ||
          reason.length > 160) {
        return res.status(400).json({ error: 'Confira o período e o motivo do bloqueio.' });
      }
      const rows = await sql`
        SELECT create_blocked_period_for_user(
          ${session.user.id}, ${establishmentId}::uuid,
          ${professionalId}::uuid,
          ${new Date(startsAt).toISOString()}::timestamptz,
          ${new Date(endsAt).toISOString()}::timestamptz,
          ${reason}
        ) AS block
      `;
      return res.status(201).json(rows[0]?.block || {});
    }

    const blockedPeriodId = typeof body.blockedPeriodId === 'string' ? body.blockedPeriodId : '';
    if (!UUID_RE.test(blockedPeriodId)) {
      return res.status(400).json({ error: 'Bloqueio inválido.' });
    }
    await sql`
      SELECT delete_blocked_period_for_user(
        ${session.user.id}, ${establishmentId}::uuid, ${blockedPeriodId}::uuid
      )
    `;
    return res.status(200).json({ deleted: true });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === '42501') return res.status(403).json({ error: 'Você não tem permissão para gerenciar bloqueios.' });
    if (code === '22023') return res.status(400).json({ error: 'Confira o período informado.' });
    if (code === 'P0001') return res.status(409).json({ error: 'O bloqueio coincide com um atendimento já marcado.' });
    if (code === 'P0002') return res.status(404).json({ error: 'Profissional ou bloqueio não encontrado.' });
    return res.status(500).json({ error: 'Não foi possível processar o bloqueio.' });
  }
}
