/**
 * POST /api/sync — outbox Dexie → Postgres (cases) + feed
 * GET /api/sync?pull=1&since=ISO — pull de OS da oficina autenticada
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authFromRequest, hasPermission } from './_lib/authTokens';
import { publishFeedEvent } from './_lib/realtimeStore';
import { upsertCase, getCase, listCasesSince, caseCount } from './_lib/caseStore';
import { isPostgresEnabled } from './_lib/pg';

declare global {
  // eslint-disable-next-line no-var
  var __henizaSyncIdem: Set<string> | undefined;
}

function seenKeys(): Set<string> {
  if (!global.__henizaSyncIdem) global.__henizaSyncIdem = new Set();
  return global.__henizaSyncIdem;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const user = authFromRequest(req);
  if (!user) return res.status(401).json({ ok: false, error: 'Autenticação necessária.' });

  const requestedWorkshop = String(req.query.workshopId || '');
  const readWorkshop = user.isAdmin ? (requestedWorkshop || undefined) : (user.workshop || '');
  if (!user.isAdmin && !readWorkshop) {
    return res.status(403).json({ ok: false, error: 'Usuário sem oficina vinculada.' });
  }

  if (req.method === 'GET') {
    if (!hasPermission(user, 'os:read')) return res.status(403).json({ ok: false, error: 'Seu perfil não pode consultar ordens de serviço.' });
    if (String(req.query.pull || '') === '1') {
      const since = String(req.query.since || '');
      const cases = await listCasesSince(since || undefined, 80, readWorkshop || undefined);
      return res.status(200).json({
        ok: true,
        cases,
        storage: isPostgresEnabled() ? 'postgres' : 'memory',
        serverTime: new Date().toISOString(),
      });
    }
    return res.status(200).json({
      ok: true,
      service: 'heniza-sync',
      cases: await caseCount(readWorkshop || undefined),
      storage: isPostgresEnabled() ? 'postgres' : 'memory',
    });
  }

  if (!hasPermission(user, 'os:write')) return res.status(403).json({ ok: false, error: 'Seu perfil não pode sincronizar alterações de OS.' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const type = String(body.type || '');
    const targetWorkshop = user.isAdmin
      ? String(body.workshopId || user.workshop || '')
      : String(user.workshop || '');
    if (!targetWorkshop) {
      return res.status(403).json({ ok: false, error: 'Não foi possível determinar a oficina do registro.' });
    }

    const idempotencyKey = String((req.headers['idempotency-key'] as string) || body.idempotencyKey || '').slice(0, 160);
    const scopedKey = idempotencyKey ? `${targetWorkshop}:${idempotencyKey}` : '';
    const keys = seenKeys();
    if (scopedKey && keys.has(scopedKey)) return res.status(200).json({ ok: true, deduped: true });

    const rememberSuccess = () => {
      if (!scopedKey) return;
      keys.add(scopedKey);
      if (keys.size > 5000) {
        const first = keys.values().next().value;
        if (first) keys.delete(first);
      }
    };

    const payload = body.payload;
    if (type === 'CASE_UPSERT') {
      const c = payload?.case || payload;
      const id = String(c?.id || body.clientId || '').slice(0, 120);
      if (!id) return res.status(400).json({ ok: false, error: 'case id missing' });

      const result = await upsertCase({
        id,
        workshopId: targetWorkshop,
        plate: c?.plate ? String(c.plate).toUpperCase().slice(0, 8) : undefined,
        chassis: c?.chassis ? String(c.chassis).toUpperCase().slice(0, 17) : undefined,
        make: c?.make ? String(c.make).slice(0, 100) : undefined,
        model: c?.model ? String(c.model).slice(0, 100) : undefined,
        currentStage: c?.currentStage ? String(c.currentStage).slice(0, 80) : undefined,
        rev: Number.isFinite(Number(payload?.rev ?? c?.rev)) ? Number(payload?.rev ?? c?.rev) : 1,
        snapshot: c,
        deviceId: body.deviceId ? String(body.deviceId).slice(0, 120) : undefined,
      });

      if (result.forbidden) {
        return res.status(404).json({ ok: false, error: 'Registro não encontrado nesta oficina.' });
      }
      if (result.conflict) {
        return res.status(409).json({
          ok: false,
          conflict: true,
          serverCase: result.case,
          serverRev: result.serverRev,
        });
      }

      try {
        await publishFeedEvent({
          type: 'case',
          workshopId: targetWorkshop,
          plate: c?.plate,
          chassis: c?.chassis,
          caseId: id,
          title: `OS ${id} · ${c?.currentStage || 'atualizada'}`,
          body: `${c?.make || ''} ${c?.model || ''}`.trim(),
          authorId: user.sub,
          authorName: user.name,
        });
      } catch {
        /* feed is best-effort; case persistence remains authoritative */
      }

      rememberSuccess();
      return res.status(200).json({
        ok: true,
        id,
        serverRev: result.serverRev,
        storage: isPostgresEnabled() ? 'postgres' : 'memory',
      });
    }

    if (type === 'PHOTO_UPLOAD') {
      const caseId = String(payload?.caseId || '').slice(0, 120);
      const stage = String(payload?.stage || '');
      const slotId = String(payload?.slotId || '').slice(0, 80);
      const photoId = String(payload?.photoId || '').slice(0, 160);
      if (!caseId || !slotId || !photoId || !['entrada', 'diagnostico', 'servico', 'conclusao', 'saida'].includes(stage)) {
        return res.status(400).json({ ok: false, error: 'Metadados de evidência inválidos.' });
      }

      // Never accept photo metadata for an OS outside the authenticated workshop.
      const ownedCase = await getCase(caseId, targetWorkshop);
      if (!ownedCase) {
        return res.status(404).json({ ok: false, error: 'Ordem de serviço não encontrada nesta oficina.' });
      }

      try {
        await publishFeedEvent({
          type: 'photo',
          workshopId: targetWorkshop,
          caseId,
          title: 'Foto ' + slotId + ' · OS ' + caseId,
          authorId: user.sub,
          authorName: user.name,
        });
      } catch {
        /* best effort metadata event */
      }
      rememberSuccess();
      return res.status(200).json({
        ok: true,
        photoId,
        received: true,
        fileStored: false,
        note: 'Somente metadados recebidos; arquivo permanece no dispositivo.',
      });
    }

    if (type === 'DIAGNOSIS_ENRICH' || type === 'diagnosis' ||
        type === 'BUDGET_CONFIRM' || type === 'budget' ||
        type === 'ERP_MANIFEST' || type === 'stock' || type === 'history') {
      return res.status(501).json({
        ok: false,
        implemented: false,
        error: 'Esta operação ainda não possui persistência no servidor; nenhum dado foi gravado.',
      });
    }

    return res.status(400).json({ ok: false, error: 'Tipo de sincronização não reconhecido.' });
  } catch {
    return res.status(500).json({ ok: false, error: 'Não foi possível sincronizar os dados.' });
  }
}
