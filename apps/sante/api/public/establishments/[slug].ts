import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../../_lib/db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const slug = Array.isArray(req.query.slug) ? req.query.slug[0] : req.query.slug;
  if (!slug || !/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])$/.test(slug)) {
    return res.status(400).json({ error: 'Identificador inválido.' });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT jsonb_build_object(
        'name', e.name,
        'slug', e.slug,
        'timezone', e.timezone,
        'phone', e.phone,
        'address', e.address,
        'description', e.description,
        'deposit', COALESCE((
          SELECT jsonb_build_object('mode', ps.deposit_mode, 'value', ps.deposit_value)
          FROM payment_settings ps WHERE ps.establishment_id = e.id
        ), jsonb_build_object('mode', 'none', 'value', 0)),
        'services', COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'id', s.id,
            'name', s.name,
            'description', s.description,
            'durationMinutes', s.duration_minutes,
            'priceCents', s.price_cents
          ) ORDER BY s.name)
          FROM services s
          WHERE s.establishment_id = e.id AND s.active = true
        ), '[]'::jsonb),
        'professionals', COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'id', p.id,
            'name', p.display_name
          ) ORDER BY p.display_name)
          FROM professionals p
          WHERE p.establishment_id = e.id AND p.active = true
        ), '[]'::jsonb),
        'businessHours', COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'professionalId', h.professional_id,
            'weekday', h.weekday,
            'opensAt', h.opens_at,
            'closesAt', h.closes_at
          ) ORDER BY h.weekday, h.opens_at)
          FROM business_hours h
          WHERE h.establishment_id = e.id
        ), '[]'::jsonb)
      ) AS profile
      FROM establishments e
      WHERE e.slug = ${slug}
      LIMIT 1
    `;

    if (!rows[0]) {
      return res.status(404).json({ error: 'Estabelecimento não encontrado.' });
    }

    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    return res.status(200).json(rows[0].profile);
  } catch {
    return res.status(500).json({ error: 'Não foi possível carregar o perfil agora.' });
  }
}
