import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authFromRequest, hasPermission } from './_lib/authTokens';
import { listFeedSince, publishFeedEvent } from './_lib/realtimeStore';
import { isPostgresEnabled } from './_lib/pg';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(204).end();

  const user = authFromRequest(req);
  if (!user) {
    return res.status(401).json({ ok: false, error: 'Login online necessário para o feed' });
  }

  // Usuários comuns só consultam a própria oficina. Administradores podem filtrar
  // uma oficina específica ou consultar o feed operacional global.
  const requestedWorkshop = String(req.query.workshopId || '');
  const workshopId = user.isAdmin
    ? (requestedWorkshop || undefined)
    : (user.workshop || undefined);

  if (!user.isAdmin && !workshopId) {
    return res.status(403).json({ ok: false, error: 'Usuário sem oficina vinculada.' });
  }

  if (req.method === 'GET') {
    if (!hasPermission(user, 'os:read')) return res.status(403).json({ ok: false, error: 'Seu perfil não pode consultar o painel operacional.' });
    const since = String(req.query.since || '');
    const plate = String(req.query.plate || '');
    const chassis = String(req.query.chassis || '');
    const events = await listFeedSince({
      since: since || undefined,
      plate: plate || undefined,
      chassis: chassis || undefined,
      workshopId,
      limit: 80,
    });
    return res.status(200).json({
      ok: true,
      serverTime: new Date().toISOString(),
      events,
      storage: isPostgresEnabled() ? 'postgres' : 'memory',
      user: { id: user.sub, email: user.email },
    });
  }

  if (req.method === 'POST') {
    if (!hasPermission(user, 'os:write')) return res.status(403).json({ ok: false, error: 'Seu perfil não pode registrar eventos operacionais.' });
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const targetWorkshop = user.isAdmin
        ? String(body.workshopId || user.workshop || '')
        : String(user.workshop || '');

      if (!targetWorkshop) {
        return res.status(403).json({ ok: false, error: 'Não foi possível determinar a oficina do evento.' });
      }

      const evt = await publishFeedEvent({
        type: String(body.type || 'system').slice(0, 40),
        workshopId: targetWorkshop,
        plate: body.plate ? String(body.plate).toUpperCase().slice(0, 8) : undefined,
        chassis: body.chassis ? String(body.chassis).toUpperCase().slice(0, 17) : undefined,
        vehicleId: body.vehicleId ? String(body.vehicleId).slice(0, 120) : undefined,
        caseId: body.caseId ? String(body.caseId).slice(0, 120) : undefined,
        title: String(body.title || 'Evento').slice(0, 200),
        body: body.body ? String(body.body).slice(0, 1000) : undefined,
        codes: Array.isArray(body.codes) ? body.codes.slice(0, 30).map((code: unknown) => String(code).slice(0, 30)) : undefined,
        odometerKm: body.odometerKm != null && Number.isFinite(Number(body.odometerKm))
          ? Number(body.odometerKm)
          : undefined,
        authorId: user.sub,
        authorName: user.name,
        payload: body.payload,
      });
      return res.status(200).json({ ok: true, event: evt, storage: isPostgresEnabled() ? 'postgres' : 'memory' });
    } catch (e: any) {
      return res.status(500).json({ ok: false, error: e?.message || 'feed error' });
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
