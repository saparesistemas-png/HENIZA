import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireWorkshopSession } from '../_lib/platformStore.js';
import { normalizeRole } from '../_lib/sectorStore.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const origin = String(req.headers.origin || '');
  const allowed =
    origin === 'https://heniza.com' ||
    /^https:\/\/[a-z0-9-]+\.heniza\.com$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  // Revalida no servidor: oficina suspensa / usuário desativado ou movido
  // recusam a sessão antiga (platformAdmin continua entrando).
  const session = await requireWorkshopSession(req, res);
  if (!session) return;

  return res.status(200).json({
    ok: true,
    user: {
      id: session.sub,
      name: session.name,
      email: session.email,
      role: session.role,
      workshop: session.workshopName,
      sector: normalizeRole(session.sector || session.role, session.isAdmin),
      isAdmin: Boolean(session.isAdmin),
      workshopId: session.workshopId,
      workshopName: session.workshopName,
      platformAdmin: session.platformAdmin,
    },
    exp: session.exp,
  });
}
