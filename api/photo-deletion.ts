import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authFromRequest, hasPermission } from './_lib/authTokens.js';
import { isPostgresEnabled } from './_lib/pg.js';
import { managePhotoDeletion, type DeletionAction } from './_lib/photoDeletionStore.js';

const actions: DeletionAction[] = ['request', 'approve', 'cancel', 'legal_hold', 'release_legal_hold'];

const statusByError: Record<string, number> = {
  PHOTO_DELETION_INPUT_INVALID: 400,
  PHOTO_DELETION_REASON_REQUIRED: 400,
  PHOTO_DELETION_IDEMPOTENCY_REQUIRED: 400,
  PHOTO_DELETION_REQUEST_ID_REQUIRED: 400,
  PHOTO_DELETION_LEGAL_HOLD_REASON_REQUIRED: 400,
  PHOTO_DELETION_CASE_NOT_FOUND: 404,
  PHOTO_DELETION_NOT_IN_MANIFEST: 409,
  PHOTO_DELETION_MANIFEST_INVALID: 409,
  PHOTO_DELETION_REQUEST_NOT_FOUND: 404,
  PHOTO_DELETION_REQUEST_CONFLICT: 409,
  PHOTO_DELETION_IDEMPOTENCY_CONFLICT: 409,
  PHOTO_DELETION_LEGAL_HOLD: 409,
  PHOTO_DELETION_INVALID_STATE: 409,
  PHOTO_DELETION_CANCEL_FORBIDDEN: 403,
  PHOTO_DELETION_SELF_APPROVAL_FORBIDDEN: 403,
  PHOTO_DELETION_LEGAL_HOLD_NOT_SET: 409,
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const actor = authFromRequest(req);
  if (!actor) return res.status(401).json({ ok: false, error: 'Autenticação necessária.' });
  if (!isPostgresEnabled()) return res.status(503).json({ ok: false, error: 'Banco persistente não configurado.' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const action = String(body.action || '') as DeletionAction;
    if (!actions.includes(action)) return res.status(400).json({ ok: false, error: 'Ação de exclusão inválida.' });

    if (action === 'request' && !hasPermission(actor, 'os:write')) {
      return res.status(403).json({ ok: false, error: 'Seu perfil não pode solicitar alterações em evidências.' });
    }
    if (action !== 'request' && action !== 'cancel' && actor.isAdmin !== true) {
      return res.status(403).json({ ok: false, error: 'Aprovação e bloqueio legal exigem administrador.' });
    }

    const workshopId = actor.isAdmin === true
      ? String(body.workshopId || actor.workshop || '').trim()
      : String(actor.workshop || '').trim();
    if (!workshopId) return res.status(403).json({ ok: false, error: 'Oficina não identificada.' });

    const idempotencyKey = String(req.headers['idempotency-key'] || body.idempotencyKey || '');
    const result = await managePhotoDeletion({
      action,
      workshopId,
      caseId: String(body.caseId || '').trim().slice(0, 120),
      photoId: String(body.photoId || '').trim().slice(0, 160),
      actorId: actor.sub,
      reason: typeof body.reason === 'string' ? body.reason : undefined,
      idempotencyKey,
      requestId: typeof body.requestId === 'string' ? body.requestId : undefined,
    });

    if (!result) return res.status(503).json({ ok: false, error: 'Banco persistente indisponível.' });
    return res.status(200).json({ ok: true, request: result, physicalDeletion: false });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'PHOTO_DELETION_FAILED';
    const status = statusByError[code] || 503;
    return res.status(status).json({
      ok: false,
      error: status === 503 ? 'Não foi possível registrar a operação de evidência.' : code,
    });
  }
}
