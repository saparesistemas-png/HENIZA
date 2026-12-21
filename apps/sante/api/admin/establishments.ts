import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../_lib/db.js';
import { hasSameOrigin, requireSession } from '../_lib/session.js';

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método não permitido.' });
  }
  if (!hasSameOrigin(req)) return res.status(403).json({ error: 'Origem não autorizada.' });

  const session = await requireSession(req, res);
  if (!session) return;

  const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  const timezone = typeof body.timezone === 'string' ? body.timezone : 'America/Sao_Paulo';

  if (name.length < 2 || name.length > 120 || !SLUG_RE.test(slug)) {
    return res.status(400).json({ error: 'Informe o nome e um endereço curto válido.' });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT create_establishment_for_user(
        ${session.user.id}, ${session.user.name}, ${session.user.email},
        ${name}, ${slug}, ${timezone}
      ) AS establishment
    `;
    return res.status(201).json(rows[0]?.establishment || {});
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === '23505') return res.status(409).json({ error: 'Este endereço já está sendo usado. Escolha outro.' });
    if (code === '22023') return res.status(400).json({ error: 'Confira os dados do estabelecimento.' });
    return res.status(500).json({ error: 'Não foi possível criar o estabelecimento.' });
  }
}
