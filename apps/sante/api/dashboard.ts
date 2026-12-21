import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from './_lib/db.js';
import { requireSession } from './_lib/session.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const session = await requireSession(req, res);
  if (!session) return;

  const rawDate = typeof req.query.date === 'string' ? req.query.date : '';
  const date = DATE_RE.test(rawDate) ? rawDate : new Date().toISOString().slice(0, 10);

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT get_dashboard_for_user(
        ${session.user.id},
        ${session.user.name},
        ${session.user.email},
        ${date}::date
      ) AS dashboard
    `;
    return res.status(200).json(rows[0]?.dashboard || {});
  } catch {
    return res.status(500).json({ error: 'Não foi possível carregar o painel.' });
  }
}
