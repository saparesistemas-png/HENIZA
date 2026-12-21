import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../_lib/db.js';
import { hasSameOrigin, requireSession } from '../_lib/session.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Método não permitido.' });
  }
  if (req.method === 'POST' && !hasSameOrigin(req)) {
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

  try {
    const sql = getSql();
    if (req.method === 'GET') {
      const rows = await sql`
        SELECT get_business_hours_for_user(${session.user.id}, ${establishmentId}::uuid) AS hours
      `;
      return res.status(200).json(rows[0]?.hours || []);
    }

    const hours = body.hours;
    if (!Array.isArray(hours) || hours.length > 14 || hours.some((item) => {
      if (!item || typeof item !== 'object') return true;
      const row = item as Record<string, unknown>;
      return !Number.isInteger(row.weekday) || Number(row.weekday) < 0 || Number(row.weekday) > 6 ||
        typeof row.opensAt !== 'string' || !TIME_RE.test(row.opensAt) ||
        typeof row.closesAt !== 'string' || !TIME_RE.test(row.closesAt);
    })) {
      return res.status(400).json({ error: 'Confira os dias e horários informados.' });
    }

    const rows = await sql`
      SELECT replace_business_hours_for_user(
        ${session.user.id}, ${establishmentId}::uuid, ${JSON.stringify(hours)}::jsonb
      ) AS hours
    `;
    return res.status(200).json(rows[0]?.hours || []);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === '42501') return res.status(403).json({ error: 'Você não tem permissão para consultar ou alterar este expediente.' });
    if (code === '22023') return res.status(400).json({ error: 'Há horários inválidos ou sobrepostos.' });
    return res.status(500).json({ error: 'Não foi possível processar o expediente.' });
  }
}
