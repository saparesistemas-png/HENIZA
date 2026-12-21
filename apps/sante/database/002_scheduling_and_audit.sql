-- SANTÉ / PostgreSQL — migration 002
-- Regras de agenda, bloqueios, trilha de auditoria e idempotência.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_users ON users
  USING (EXISTS (
    SELECT 1 FROM memberships m
    WHERE m.user_id = users.id
      AND m.establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM memberships m
    WHERE m.user_id = users.id
      AND m.establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid
  ));

CREATE TABLE business_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id uuid NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
  professional_id uuid,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  opens_at time NOT NULL,
  closes_at time NOT NULL,
  CHECK (closes_at > opens_at),
  FOREIGN KEY (establishment_id, professional_id) REFERENCES professionals(establishment_id, id) ON DELETE CASCADE
);
CREATE INDEX business_hours_lookup_idx ON business_hours(establishment_id, weekday);

CREATE TABLE blocked_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id uuid NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
  professional_id uuid,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  FOREIGN KEY (establishment_id, professional_id) REFERENCES professionals(establishment_id, id) ON DELETE CASCADE
);
CREATE INDEX blocked_periods_lookup_idx ON blocked_periods(establishment_id, professional_id, starts_at, ends_at);

ALTER TABLE appointments ADD COLUMN expires_at timestamptz;
CREATE INDEX appointments_pending_expiry_idx ON appointments(expires_at)
  WHERE status = 'pending' AND expires_at IS NOT NULL;

ALTER TABLE payments ADD COLUMN idempotency_key text;
CREATE UNIQUE INDEX payments_provider_ref_unique
  ON payments(provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;
CREATE UNIQUE INDEX payments_idempotency_unique
  ON payments(establishment_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TABLE webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  provider_event_id text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','processed','ignored','failed')),
  UNIQUE(provider, provider_event_id)
);

CREATE TABLE audit_logs (
  id bigserial PRIMARY KEY,
  establishment_id uuid NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_tenant_created_idx ON audit_logs(establishment_id, created_at DESC);

ALTER TABLE business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_business_hours ON business_hours
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
CREATE POLICY tenant_blocked_periods ON blocked_periods
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
CREATE POLICY tenant_audit_logs ON audit_logs
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
-- Eventos de webhook são acessados somente pelo backend com role de serviço.
CREATE POLICY webhook_backend_only ON webhook_events
  USING (false) WITH CHECK (false);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER establishments_set_updated_at
  BEFORE UPDATE ON establishments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER payment_settings_set_updated_at
  BEFORE UPDATE ON payment_settings FOR EACH ROW EXECUTE FUNCTION set_updated_at();
