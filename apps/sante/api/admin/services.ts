import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../_lib/db.js';
import { hasSameOrigin, requireSession } from '../_lib/session.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método não permitido.' });
  }
  if (!hasSameOrigin(req)) return res.status(403).json({ error: 'Origem não autorizada.' });

  const session = await requireSession(req, res);
  if (!session) return;

  const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
  const establishmentId = typeof body.establishmentId === 'string' ? body.establishmentId : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const duration = Number(body.durationMinutes);
  const price = Number(body.priceCents);

  if (!UUID_RE.test(establishmentId) || name.length < 2 || name.length > 100 ||
      !Number.isInteger(duration) || duration < 5 || duration > 720 ||
      !Number.isInteger(price) || price < 0 || price > 100000000 ||
      description.length > 500) {
    return res.status(400).json({ error: 'Confira nome, duração e preço do serviço.' });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT create_service_for_user(
        ${session.user.id}, ${establishmentId}::uuid, ${name},
        ${description}, ${duration}, ${price}
      ) AS service
    `;
    return res.status(201).json(rows[0]?.service || {});
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === '42501') return res.status(403).json({ error: 'Você não tem permissão para alterar este estabelecimento.' });
    if (code === '22023') return res.status(400).json({ error: 'Confira os dados do serviço.' });
    return res.status(500).json({ error: 'Não foi possível salvar o serviço.' });
  }
}
