-- SANTÉ / PostgreSQL — migration 001
-- Base inicial; aplicar somente em um banco SANTÉ novo, nunca no banco da HENIZA.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE establishments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
  phone text,
  address text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_subject text NOT NULL UNIQUE,
  full_name text NOT NULL,
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE memberships (
  establishment_id uuid NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner','admin','reception','professional')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (establishment_id, user_id)
);

CREATE TABLE professionals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id uuid NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (establishment_id, id)
);

CREATE TABLE services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id uuid NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  duration_minutes integer NOT NULL CHECK (duration_minutes BETWEEN 5 AND 720),
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (establishment_id, id)
);

CREATE TABLE professional_services (
  establishment_id uuid NOT NULL,
  professional_id uuid NOT NULL,
  service_id uuid NOT NULL,
  PRIMARY KEY (establishment_id, professional_id, service_id),
  FOREIGN KEY (establishment_id, professional_id) REFERENCES professionals(establishment_id, id) ON DELETE CASCADE,
  FOREIGN KEY (establishment_id, service_id) REFERENCES services(establishment_id, id) ON DELETE CASCADE
);

CREATE TABLE clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id uuid NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (establishment_id, id)
);

CREATE TABLE appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id uuid NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
  professional_id uuid NOT NULL,
  service_id uuid NOT NULL,
  client_id uuid NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','confirmed','in_progress','completed','cancelled','no_show','expired')),
  service_name_snapshot text NOT NULL,
  price_cents_snapshot integer NOT NULL CHECK (price_cents_snapshot >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  UNIQUE (establishment_id, id),
  FOREIGN KEY (establishment_id, professional_id) REFERENCES professionals(establishment_id, id),
  FOREIGN KEY (establishment_id, service_id) REFERENCES services(establishment_id, id),
  FOREIGN KEY (establishment_id, client_id) REFERENCES clients(establishment_id, id)
);

-- Bloqueia sobreposição de horários ativos do mesmo profissional no mesmo estabelecimento.
ALTER TABLE appointments ADD CONSTRAINT appointments_no_overlap
  EXCLUDE USING gist (
    establishment_id WITH =,
    professional_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  )
  WHERE (status IN ('pending','confirmed','in_progress'));

CREATE INDEX appointments_establishment_start_idx
  ON appointments (establishment_id, starts_at);
CREATE INDEX appointments_professional_start_idx
  ON appointments (establishment_id, professional_id, starts_at);

CREATE TABLE payment_settings (
  establishment_id uuid PRIMARY KEY REFERENCES establishments(id) ON DELETE CASCADE,
  deposit_mode text NOT NULL DEFAULT 'none' CHECK (deposit_mode IN ('none','fixed','percentage','full')),
  deposit_value integer NOT NULL DEFAULT 0 CHECK (deposit_value >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id uuid NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
  appointment_id uuid NOT NULL,
  provider text NOT NULL,
  provider_payment_id text,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  status text NOT NULL CHECK (status IN ('pending','approved','rejected','refunded','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (establishment_id, appointment_id) REFERENCES appointments(establishment_id, id)
);

-- RLS como camada adicional. O backend autenticado deve definir app.tenant_id
-- por transação, após validar a membership do usuário; nunca confiar em valor do browser.
ALTER TABLE establishments ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE professional_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_establishments ON establishments
  USING (id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (id = nullif(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_memberships ON memberships
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_professionals ON professionals
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_services ON services
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_professional_services ON professional_services
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_clients ON clients
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_appointments ON appointments
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_payment_settings ON payment_settings
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_payments ON payments
  USING (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (establishment_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
