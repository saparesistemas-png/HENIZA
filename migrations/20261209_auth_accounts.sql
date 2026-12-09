-- HENIZA / OficIA — contas online e limitação persistente de login
-- Revisar e aplicar explicitamente antes de habilitar cadastro/autenticação online.
-- Esta migração não foi executada no banco de produção.

CREATE TABLE IF NOT EXISTS heniza_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  workshop TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Administrador', 'Técnico Especialista', 'Operador de Oficina')),
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'recusado')),
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS heniza_users_email_lower_uq
  ON heniza_users (LOWER(email));

CREATE INDEX IF NOT EXISTS heniza_users_workshop_status_idx
  ON heniza_users (workshop, status);

CREATE TABLE IF NOT EXISTS heniza_auth_attempts (
  attempt_key TEXT PRIMARY KEY,
  window_started TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  attempts INTEGER NOT NULL DEFAULT 0,
  blocked_until TIMESTAMPTZ
);
