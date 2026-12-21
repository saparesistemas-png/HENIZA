import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../../_lib/db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const slug = Array.isArray(req.query.slug) ? req.query.slug[0] : req.query.slug;
  if (!slug || !/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(slug)) {
    return res.status(400).json({ error: 'Identificador inválido.' });
  }

  try {
    const sql = getSql();
    const rows = await sql`SELECT get_public_establishment(${slug}) AS profile`;

    if (!rows[0]?.profile) {
      return res.status(404).json({ error: 'Estabelecimento não encontrado.' });
    }

    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    return res.status(200).json(rows[0].profile);
  } catch {
    return res.status(500).json({ error: 'Não foi possível carregar o perfil agora.' });
  }
}
