import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../_lib/db.js';
import { hasSameOrigin, requireSession } from '../_lib/session.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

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
        SELECT get_establishment_profile_for_user(
          ${session.user.id}, ${establishmentId}::uuid
        ) AS profile
      `;
      return res.status(200).json(rows[0]?.profile || {});
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const timezone = typeof body.timezone === 'string' ? body.timezone : 'America/Sao_Paulo';
    const professionalName = typeof body.professionalName === 'string' ? body.professionalName.trim() : '';
    const professionalDescription = typeof body.professionalDescription === 'string' ? body.professionalDescription.trim() : '';

    if (name.length < 2 || name.length > 120 || !SLUG_RE.test(slug) ||
        phone.length > 40 || address.length > 240 || description.length > 1000 ||
        professionalName.length > 120 || professionalDescription.length > 500) {
      return res.status(400).json({ error: 'Confira os dados do perfil.' });
    }

    const rows = await sql`
      SELECT update_establishment_profile_for_user(
        ${session.user.id}, ${establishmentId}::uuid,
        ${name}, ${slug}, ${phone}, ${address}, ${description},
        ${timezone}, ${professionalName}, ${professionalDescription}
      ) AS profile
    `;
    return res.status(200).json(rows[0]?.profile || {});
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === '23505') return res.status(409).json({ error: 'Este endereço já está em uso. Escolha outro.' });
    if (code === '42501') return res.status(403).json({ error: 'Você não tem permissão para editar este perfil.' });
    if (code === '22023') return res.status(400).json({ error: 'Confira os dados do perfil.' });
    return res.status(500).json({ error: 'Não foi possível carregar ou salvar o perfil.' });
  }
}
