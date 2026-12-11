/**
 * POST /api/sync — outbox Dexie → Postgres (cases) + feed
 * GET /api/sync?pull=1&since=ISO — pull de OS da oficina autenticada
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authFromRequest, hasPermission } from './_lib/authTokens';
import { publishFeedEvent } from './_lib/realtimeStore';
import { upsertCase, getCase, listCasesSince, caseCount } from './_lib/caseStore';
import { isPostgresEnabled } from './_lib/pg';
import { createPrivatePhotoReadUrl, isPrivatePhotoStorageConfigured, storePrivatePhoto } from './_lib/privatePhotoStorage';

declare global {
  // eslint-disable-next-line no-var
  var __henizaSyncIdem: Set<string> | undefined;
}

function caseContainsPhotoId(snapshot: unknown, photoId: string, expectedStage?: string, expectedSlotId?: string): boolean {
  if (!snapshot || typeof snapshot !== 'object') return false;
  const stages = (snapshot as Record<string, unknown>).stages;
  if (!stages || typeof stages !== 'object') return false;
  return Object.entries(stages as Record<string, unknown>).some(([stageName, stage]) => {
    if (expectedStage && stageName !== expectedStage) return false;
    if (!stage || typeof stage !== 'object') return false;
    const slots = (stage as Record<string, unknown>).photoSlots;
    return Array.isArray(slots) && slots.some((slot) =>
      Boolean(
        slot &&
        typeof slot === 'object' &&
        (slot as Record<string, unknown>).photoId === photoId &&
        (!expectedSlotId || (slot as Record<string, unknown>).slotId === expectedSlotId)
      )
    );
  });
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
    if (type !== 'PHOTO_UPLOAD' && scopedKey && keys.has(scopedKey)) return res.status(200).json({ ok: true, deduped: true });

    const rememberSuccess = () => {
      // PUT to the deterministic object key is idempotent, but repeated uploads may contain a replacement photo.
      if (!scopedKey || type === 'PHOTO_UPLOAD') return;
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
      const dataUrl = String(payload?.dataUrl || '');
      if (!caseId || !slotId || !photoId || !['entrada', 'diagnostico', 'servico', 'conclusao', 'saida'].includes(stage) || payload?.validationOk !== true) {
        return res.status(400).json({ ok: false, error: 'Metadados de evidência inválidos.' });
      }
      if (!isPostgresEnabled() || !isPrivatePhotoStorageConfigured()) {
        return res.status(503).json({ ok: false, fileStored: false, error: 'Armazenamento privado ainda não está configurado.' });
      }
      const match = dataUrl.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/);
      if (!match || match[1].length % 4 !== 0) {
        return res.status(400).json({ ok: false, fileStored: false, error: 'A evidência precisa ser uma imagem JPEG válida.' });
      }
      const estimatedBytes = Math.floor((match[1].length * 3) / 4) - (match[1].endsWith('==') ? 2 : match[1].endsWith('=') ? 1 : 0);
      if (estimatedBytes < 1024 || estimatedBytes > 3 * 1024 * 1024) {
        return res.status(413).json({ ok: false, fileStored: false, error: 'A foto excede o limite seguro de 3 MB.' });
      }

      // Require a durable OS record before accepting evidence for cross-device storage.
      const ownedCase = await getCase(caseId, targetWorkshop);
      if (!ownedCase) {
        return res.status(404).json({ ok: false, fileStored: false, error: 'Ordem de serviço não encontrada nesta oficina.' });
      }
      if (!caseContainsPhotoId(ownedCase.snapshot, photoId, stage, slotId)) {
        return res.status(409).json({ ok: false, fileStored: false, error: 'A evidência não consta no manifesto da OS.' });
      }

      const bytes = Buffer.from(match[1], 'base64');
      try {
        const stored = await storePrivatePhoto({ workshopId: targetWorkshop, caseId, photoId, bytes });
        try {
          await publishFeedEvent({
            type: 'photo',
            workshopId: targetWorkshop,
            caseId,
            title: 'Evidência armazenada · ' + slotId,
            authorId: user.sub,
            authorName: user.name,
          });
        } catch {
          /* feed is best-effort; private object storage is authoritative */
        }
        rememberSuccess();
        return res.status(200).json({
          ok: true,
          photoId,
          received: true,
          fileStored: true,
          bytes: stored.bytes,
          sha256: stored.sha256,
          storage: 'private-r2',
        });
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'PRIVATE_PHOTO_STORAGE_FAILED';
        if (reason === 'PRIVATE_PHOTO_STORAGE_NOT_CONFIGURED') {
          return res.status(503).json({ ok: false, fileStored: false, error: 'Armazenamento privado ainda não está configurado.' });
        }
        return res.status(502).json({ ok: false, fileStored: false, error: 'Falha ao gravar a foto no armazenamento privado.' });
      }
    }

    if (type === 'PHOTO_DOWNLOAD_URL') {
      const caseId = String(payload?.caseId || '').slice(0, 120);
      const photoId = String(payload?.photoId || '').slice(0, 160);
      if (!caseId || !photoId) return res.status(400).json({ ok: false, error: 'Identificação da evidência inválida.' });
      if (!hasPermission(user, 'os:read')) return res.status(403).json({ ok: false, error: 'Seu perfil não pode consultar evidências.' });
      if (!isPostgresEnabled() || !isPrivatePhotoStorageConfigured()) {
        return res.status(503).json({ ok: false, error: 'Armazenamento privado ainda não está configurado.' });
      }
      const ownedCase = await getCase(caseId, targetWorkshop);
      if (!ownedCase) return res.status(404).json({ ok: false, error: 'Ordem de serviço não encontrada nesta oficina.' });
      if (!caseContainsPhotoId(ownedCase.snapshot, photoId)) {
        return res.status(404).json({ ok: false, error: 'Evidência não vinculada a esta OS.' });
      }
      try {
        const signed = await createPrivatePhotoReadUrl({ workshopId: targetWorkshop, caseId, photoId, expiresInSeconds: 120 });
        return res.status(200).json({ ok: true, ...signed });
      } catch (error) {
        const reason = error instanceof Error ? error.message : '';
        if (reason === 'PRIVATE_PHOTO_NOT_FOUND') {
          return res.status(404).json({ ok: false, error: 'Arquivo da evidência não encontrado no armazenamento privado.' });
        }
        return res.status(502).json({ ok: false, error: 'Não foi possível gerar acesso temporário à evidência.' });
      }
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
