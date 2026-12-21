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

  if (!/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])$/.test(slug) ||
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
      WITH context AS (
        SELECT
          e.id AS establishment_id,
          e.timezone,
          p.id AS professional_id,
          s.id AS service_id,
          s.duration_minutes,
          ${date}::date AS local_date,
          EXISTS (
            SELECT 1 FROM business_hours specific
            WHERE specific.establishment_id = e.id
              AND specific.professional_id = p.id
          ) AS has_specific_hours
        FROM establishments e
        JOIN professionals p
          ON p.establishment_id = e.id AND p.id = ${professionalId}::uuid AND p.active = true
        JOIN services s
          ON s.establishment_id = e.id AND s.id = ${serviceId}::uuid AND s.active = true
        WHERE e.slug = ${slug}
          AND (
            NOT EXISTS (
              SELECT 1 FROM professional_services ps
              WHERE ps.establishment_id = e.id AND ps.professional_id = p.id
            )
            OR EXISTS (
              SELECT 1 FROM professional_services ps
              WHERE ps.establishment_id = e.id
                AND ps.professional_id = p.id
                AND ps.service_id = s.id
            )
          )
      ),
      hours AS (
        SELECT c.*, h.opens_at, h.closes_at
        FROM context c
        JOIN business_hours h
          ON h.establishment_id = c.establishment_id
         AND h.weekday = extract(dow FROM c.local_date)::smallint
         AND CASE WHEN c.has_specific_hours
                  THEN h.professional_id = c.professional_id
                  ELSE h.professional_id IS NULL END
      ),
      slots AS (
        SELECT
          h.establishment_id,
          h.professional_id,
          (generated.local_start AT TIME ZONE h.timezone) AS starts_at,
          (generated.local_start AT TIME ZONE h.timezone)
            + make_interval(mins => h.duration_minutes) AS ends_at
        FROM hours h
        CROSS JOIN LATERAL generate_series(
          h.local_date + h.opens_at,
          h.local_date + h.closes_at - make_interval(mins => h.duration_minutes),
          interval '15 minutes'
        ) AS generated(local_start)
      )
      SELECT starts_at
      FROM slots s
      WHERE s.starts_at > now()
        AND NOT EXISTS (
          SELECT 1 FROM blocked_periods b
          WHERE b.establishment_id = s.establishment_id
            AND (b.professional_id IS NULL OR b.professional_id = s.professional_id)
            AND tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(s.starts_at, s.ends_at, '[)')
        )
        AND NOT EXISTS (
          SELECT 1 FROM appointments a
          WHERE a.establishment_id = s.establishment_id
            AND a.professional_id = s.professional_id
            AND a.status IN ('pending','confirmed','in_progress')
            AND (a.status <> 'pending' OR a.expires_at IS NULL OR a.expires_at > now())
            AND tstzrange(a.starts_at, a.ends_at, '[)') && tstzrange(s.starts_at, s.ends_at, '[)')
        )
      ORDER BY starts_at
    `;

    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).json({ slots: rows.map((row) => row.starts_at) });
  } catch {
    return res.status(500).json({ error: 'Não foi possível consultar a disponibilidade agora.' });
  }
}
