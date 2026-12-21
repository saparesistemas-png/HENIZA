import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../_lib/db.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const read = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
  const slug = (read(req.query.slug) || '').trim().toLowerCase();
  const serviceId = read(req.query.serviceId) || '';
  const professionalId = read(req.query.professionalId) || '';
  const date = read(req.query.date) || '';
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date;

  if (!/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(slug) ||
      !UUID_RE.test(serviceId) || !UUID_RE.test(professionalId) || !validDate) {
    return res.status(400).json({ error: 'Parâmetros de disponibilidade inválidos.' });
  }

  const day = parsedDate.getTime();
  if (day < Date.now() - 24 * 60 * 60 * 1000 || day > Date.now() + 90 * 24 * 60 * 60 * 1000) {
    return res.status(400).json({ error: 'Consulte uma data dentro dos próximos 90 dias.' });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT starts_at
      FROM get_public_availability(
        ${slug},
        ${serviceId}::uuid,
        ${professionalId}::uuid,
        ${date}::date
      )
    `;

    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).json({ slots: rows.map((row) => row.starts_at) });
  } catch {
    return res.status(500).json({ error: 'Não foi possível consultar a disponibilidade agora.' });
  }
}
