-- HENIZA / OficIA — fluxo persistente de solicitação e auditoria de exclusão de evidências
-- Preparação não destrutiva. NÃO aplicar até revisão e autorização explícita.
-- Esta migração não define prazo de retenção, não ativa TTL e não remove objetos.

CREATE TABLE IF NOT EXISTS heniza_photo_deletion_requests (
  id TEXT PRIMARY KEY,
  workshop_id TEXT NOT NULL,
  case_id TEXT NOT NULL,
  photo_id TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 3 AND 1000),
  status TEXT NOT NULL DEFAULT 'deletion_requested'
    CHECK (status IN (
      'deletion_requested',
      'deletion_approved',
      'deletion_pending',
      'deleted',
      'deletion_failed',
      'legal_hold',
      'cancelled'
    )),
  idempotency_key TEXT NOT NULL,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error_code TEXT,
  legal_hold BOOLEAN NOT NULL DEFAULT FALSE,
  legal_hold_reason TEXT,
  legal_hold_set_by TEXT,
  legal_hold_set_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workshop_id, idempotency_key),
  CHECK (
    (status <> 'deletion_approved' AND status <> 'deletion_pending' AND status <> 'deleted')
    OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)
  ),
  CHECK (
    (status <> 'deleted') OR completed_at IS NOT NULL
  ),
  CHECK (
    (legal_hold = FALSE) OR
    (legal_hold_reason IS NOT NULL AND legal_hold_set_by IS NOT NULL AND legal_hold_set_at IS NOT NULL)
  ),
  CHECK ((status <> 'legal_hold') OR legal_hold = TRUE)
);

CREATE INDEX IF NOT EXISTS heniza_photo_deletion_workshop_status_idx
  ON heniza_photo_deletion_requests (workshop_id, status, requested_at);

CREATE INDEX IF NOT EXISTS heniza_photo_deletion_photo_idx
  ON heniza_photo_deletion_requests (workshop_id, case_id, photo_id);

CREATE TABLE IF NOT EXISTS heniza_photo_deletion_audit (
  id BIGSERIAL PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES heniza_photo_deletion_requests(id),
  workshop_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN (
    'requested',
    'approved',
    'cancelled',
    'legal_hold_set',
    'legal_hold_released',
    'deletion_started',
    'deletion_succeeded',
    'deletion_failed',
    'reconciled'
  )),
  reason TEXT,
  outcome TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS heniza_photo_deletion_audit_request_idx
  ON heniza_photo_deletion_audit (request_id, created_at);

CREATE INDEX IF NOT EXISTS heniza_photo_deletion_audit_workshop_idx
  ON heniza_photo_deletion_audit (workshop_id, created_at DESC);

COMMENT ON TABLE heniza_photo_deletion_requests IS
  'Solicitações persistentes de exclusão de evidências OficIA; não executar sem endpoint/worker autorizados.';
COMMENT ON TABLE heniza_photo_deletion_audit IS
  'Trilha de auditoria de exclusão de evidências; preservar mesmo após remoção do objeto R2.';
