/**
 * OficIA — workflow persistente de solicitação de exclusão de evidências.
 * Este módulo NÃO remove objetos do R2. A exclusão física permanece desativada.
 */
import crypto from 'node:crypto';
import { withClient } from './pg.js';
import { caseContainsPhotoId } from './photoManifest.js';

export type DeletionAction = 'request' | 'approve' | 'cancel' | 'legal_hold' | 'release_legal_hold';

export type DeletionResult = {
  id: string;
  status: string;
  legalHold: boolean;
  created: boolean;
};

function makeId(): string {
  return 'pdel-' + crypto.randomUUID();
}

export async function managePhotoDeletion(input: {
  action: DeletionAction;
  workshopId: string;
  caseId: string;
  photoId: string;
  actorId: string;
  reason?: string;
  idempotencyKey?: string;
  requestId?: string;
}): Promise<DeletionResult | null> {
  if (!input.workshopId || !input.caseId || !input.photoId || !input.actorId) {
    throw new Error('PHOTO_DELETION_INPUT_INVALID');
  }
  if (input.action === 'request' && (!input.reason || input.reason.trim().length < 3)) {
    throw new Error('PHOTO_DELETION_REASON_REQUIRED');
  }

  return withClient(async (client) => {
    await client.query('BEGIN');
    try {
      const caseResult = await client.query(
        'SELECT snapshot FROM heniza_cases WHERE id = $1 AND workshop_id = $2 FOR UPDATE',
        [input.caseId, input.workshopId]
      );
      const storedCase = caseResult.rows[0] as { snapshot?: unknown } | undefined;
      if (!storedCase) throw new Error('PHOTO_DELETION_CASE_NOT_FOUND');

      let snapshot = storedCase.snapshot;
      if (typeof snapshot === 'string') {
        try { snapshot = JSON.parse(snapshot); } catch { throw new Error('PHOTO_DELETION_MANIFEST_INVALID'); }
      }
      if (!caseContainsPhotoId(snapshot, input.photoId)) {
        throw new Error('PHOTO_DELETION_NOT_IN_MANIFEST');
      }

      if (input.action === 'request') {
        const idem = (input.idempotencyKey || '').trim().slice(0, 160);
        if (idem.length < 8) throw new Error('PHOTO_DELETION_IDEMPOTENCY_REQUIRED');
        const id = makeId();
        const inserted = await client.query(
          `INSERT INTO heniza_photo_deletion_requests
            (id, workshop_id, case_id, photo_id, requested_by, reason, idempotency_key)
           VALUES ($1,$2,$3,$4,$5,$6,$7)
           ON CONFLICT (workshop_id, idempotency_key) DO NOTHING
           RETURNING id, status, legal_hold`,
          [id, input.workshopId, input.caseId, input.photoId, input.actorId, input.reason!.trim().slice(0, 1000), idem]
        );
        let row = inserted.rows[0] as { id: string; status: string; legal_hold: boolean } | undefined;
        const created = Boolean(row);
        if (!row) {
          const existing = await client.query(
            `SELECT id, status, legal_hold, case_id, photo_id FROM heniza_photo_deletion_requests
             WHERE workshop_id=$1 AND idempotency_key=$2 FOR UPDATE`,
            [input.workshopId, idem]
          );
          row = existing.rows[0] as typeof row;
          const prior = existing.rows[0] as { case_id?: string; photo_id?: string } | undefined;
          if (prior && (prior.case_id !== input.caseId || prior.photo_id !== input.photoId)) {
            throw new Error('PHOTO_DELETION_IDEMPOTENCY_CONFLICT');
          }
        }
        if (!row || row.status === 'cancelled') throw new Error('PHOTO_DELETION_REQUEST_CONFLICT');
        if (created) {
          await client.query(
            `INSERT INTO heniza_photo_deletion_audit (request_id, workshop_id, actor_id, action, reason, outcome)
             VALUES ($1,$2,$3,'requested',$4,'accepted')`,
            [row.id, input.workshopId, input.actorId, input.reason!.trim().slice(0, 1000)]
          );
        }
        await client.query('COMMIT');
        return { id: row.id, status: row.status, legalHold: row.legal_hold, created };
      }

      if (!input.requestId) throw new Error('PHOTO_DELETION_REQUEST_ID_REQUIRED');
      const selected = await client.query(
        `SELECT * FROM heniza_photo_deletion_requests
         WHERE id=$1 AND workshop_id=$2 AND case_id=$3 AND photo_id=$4 FOR UPDATE`,
        [input.requestId, input.workshopId, input.caseId, input.photoId]
      );
      const request = selected.rows[0] as Record<string, unknown> | undefined;
      if (!request) throw new Error('PHOTO_DELETION_REQUEST_NOT_FOUND');

      let status = String(request.status);
      let legalHold = request.legal_hold === true;
      let auditAction = '';
      let auditReason = input.reason?.trim().slice(0, 1000) || null;

      if (input.action === 'approve') {
        if (request.requested_by === input.actorId) throw new Error('PHOTO_DELETION_SELF_APPROVAL_FORBIDDEN');
        if (legalHold) throw new Error('PHOTO_DELETION_LEGAL_HOLD');
        if (status !== 'deletion_requested') throw new Error('PHOTO_DELETION_INVALID_STATE');
        status = 'deletion_approved';
        await client.query(
          `UPDATE heniza_photo_deletion_requests SET status=$2, approved_by=$3, approved_at=NOW(), updated_at=NOW()
           WHERE id=$1`,
          [input.requestId, status, input.actorId]
        );
        auditAction = 'approved';
      } else if (input.action === 'cancel') {
        if (status !== 'deletion_requested' || request.requested_by !== input.actorId) {
          throw new Error('PHOTO_DELETION_CANCEL_FORBIDDEN');
        }
        status = 'cancelled';
        await client.query(
          'UPDATE heniza_photo_deletion_requests SET status=$2, updated_at=NOW() WHERE id=$1',
          [input.requestId, status]
        );
        auditAction = 'cancelled';
      } else if (input.action === 'legal_hold') {
        if (status === 'cancelled' || status === 'deleted') throw new Error('PHOTO_DELETION_INVALID_STATE');
        if (!auditReason || auditReason.length < 3) throw new Error('PHOTO_DELETION_LEGAL_HOLD_REASON_REQUIRED');
        legalHold = true;
        status = 'legal_hold';
        await client.query(
          `UPDATE heniza_photo_deletion_requests
           SET legal_hold=TRUE, legal_hold_reason=$2, legal_hold_set_by=$3, legal_hold_set_at=NOW(),
               status='legal_hold', updated_at=NOW() WHERE id=$1`,
          [input.requestId, auditReason, input.actorId]
        );
        auditAction = 'legal_hold_set';
      } else if (input.action === 'release_legal_hold') {
        if (!legalHold) throw new Error('PHOTO_DELETION_LEGAL_HOLD_NOT_SET');
        legalHold = false;
        status = 'deletion_requested';
        await client.query(
          `UPDATE heniza_photo_deletion_requests
           SET legal_hold=FALSE, legal_hold_reason=NULL, legal_hold_set_by=NULL, legal_hold_set_at=NULL,
               status='deletion_requested', updated_at=NOW() WHERE id=$1`,
          [input.requestId]
        );
        auditAction = 'legal_hold_released';
      }

      await client.query(
        `INSERT INTO heniza_photo_deletion_audit (request_id, workshop_id, actor_id, action, reason, outcome)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [input.requestId, input.workshopId, input.actorId, auditAction, auditReason, status]
      );
      await client.query('COMMIT');
      return { id: input.requestId, status, legalHold, created: false };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  });
}
