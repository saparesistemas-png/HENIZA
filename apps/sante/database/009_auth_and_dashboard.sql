-- SANTÉ / PostgreSQL — migration 009
-- Autenticação server-side, provisionamento de usuário e leitura segura do painel.
-- Better Auth usa tabelas próprias; não reutiliza a tabela interna public.users.

CREATE TABLE auth_user (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  image text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE auth_session (
  id text PRIMARY KEY,
  "expiresAt" timestamptz NOT NULL,
  token text NOT NULL UNIQUE,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES auth_user(id) ON DELETE CASCADE
);
CREATE INDEX auth_session_user_id_idx ON auth_session("userId");

CREATE TABLE auth_account (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES auth_user(id) ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_account_user_id_idx ON auth_account("userId");
CREATE UNIQUE INDEX auth_account_provider_unique ON auth_account("providerId", "accountId");

CREATE TABLE auth_verification (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_verification_identifier_idx ON auth_verification(identifier);

REVOKE ALL ON auth_user, auth_session, auth_account, auth_verification FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON auth_user, auth_session, auth_account, auth_verification TO sante_app;

CREATE OR REPLACE FUNCTION ensure_sante_user(
  p_auth_subject text,
  p_full_name text,
  p_email text
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE v_user_id uuid;
BEGIN
  IF p_auth_subject IS NULL OR length(trim(p_auth_subject)) < 1
     OR p_full_name IS NULL OR length(trim(p_full_name)) < 2 THEN
    RAISE EXCEPTION 'Usuário inválido' USING ERRCODE = '22023';
  END IF;

  INSERT INTO users(auth_subject, full_name, email)
  VALUES (p_auth_subject, trim(p_full_name), nullif(lower(trim(coalesce(p_email,''))), ''))
  ON CONFLICT (auth_subject) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = coalesce(EXCLUDED.email, users.email)
  RETURNING id INTO v_user_id;

  RETURN v_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION create_establishment_for_user(
  p_auth_subject text,
  p_full_name text,
  p_email text,
  p_name text,
  p_slug text,
  p_timezone text DEFAULT 'America/Sao_Paulo'
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_establishment_id uuid;
  v_professional_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth_user WHERE id = p_auth_subject) THEN
    RAISE EXCEPTION 'Sessão não reconhecida' USING ERRCODE = '42501';
  END IF;
  IF p_name IS NULL OR length(trim(p_name)) < 2 OR length(trim(p_name)) > 120
     OR p_slug !~ '^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$'
     OR p_timezone IS NULL OR NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = p_timezone) THEN
    RAISE EXCEPTION 'Dados do estabelecimento inválidos' USING ERRCODE = '22023';
  END IF;

  v_user_id := ensure_sante_user(p_auth_subject, p_full_name, p_email);

  INSERT INTO establishments(name, slug, timezone)
  VALUES (trim(p_name), lower(trim(p_slug)), p_timezone)
  RETURNING id INTO v_establishment_id;

  INSERT INTO memberships(establishment_id, user_id, role)
  VALUES (v_establishment_id, v_user_id, 'owner');

  INSERT INTO professionals(establishment_id, display_name)
  VALUES (v_establishment_id, trim(p_full_name))
  RETURNING id INTO v_professional_id;

  INSERT INTO payment_settings(establishment_id) VALUES (v_establishment_id);

  INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, entity_id)
  VALUES (v_establishment_id, v_user_id, 'establishment_created', 'establishment', v_establishment_id);

  RETURN jsonb_build_object(
    'id', v_establishment_id,
    'name', trim(p_name),
    'slug', lower(trim(p_slug)),
    'professionalId', v_professional_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION get_dashboard_for_user(
  p_auth_subject text,
  p_full_name text,
  p_email text,
  p_local_date date
) RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_establishment_id uuid;
  v_result jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth_user WHERE id = p_auth_subject) THEN
    RAISE EXCEPTION 'Sessão não reconhecida' USING ERRCODE = '42501';
  END IF;

  v_user_id := ensure_sante_user(p_auth_subject, p_full_name, p_email);

  SELECT e.id INTO v_establishment_id
  FROM memberships m
  JOIN establishments e ON e.id = m.establishment_id
  WHERE m.user_id = v_user_id
  ORDER BY m.created_at, e.name
  LIMIT 1;

  IF v_establishment_id IS NULL THEN
    RETURN jsonb_build_object(
      'establishments', '[]'::jsonb,
      'selectedEstablishment', null,
      'appointments', '[]'::jsonb,
      'services', '[]'::jsonb,
      'professionals', '[]'::jsonb
    );
  END IF;

  SELECT jsonb_build_object(
    'establishments', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', e.id, 'name', e.name, 'slug', e.slug, 'role', m.role
      ) ORDER BY m.created_at, e.name), '[]'::jsonb)
      FROM memberships m
      JOIN establishments e ON e.id = m.establishment_id
      WHERE m.user_id = v_user_id
    ),
    'selectedEstablishment', (
      SELECT jsonb_build_object('id', e.id, 'name', e.name, 'slug', e.slug, 'timezone', e.timezone, 'phone', e.phone, 'address', e.address, 'description', e.description)
      FROM establishments e WHERE e.id = v_establishment_id
    ),
    'appointments', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id, 'startsAt', a.starts_at, 'endsAt', a.ends_at,
        'status', a.status, 'client', c.full_name, 'phone', c.phone,
        'service', a.service_name_snapshot, 'priceCents', a.price_cents_snapshot,
        'professional', p.display_name
      ) ORDER BY a.starts_at), '[]'::jsonb)
      FROM appointments a
      JOIN clients c ON c.id = a.client_id AND c.establishment_id = a.establishment_id
      JOIN professionals p ON p.id = a.professional_id AND p.establishment_id = a.establishment_id
      WHERE a.establishment_id = v_establishment_id
        AND (a.starts_at AT TIME ZONE (SELECT timezone FROM establishments WHERE id=v_establishment_id))::date = p_local_date
        AND a.status NOT IN ('cancelled','expired','no_show')
    ),
    'services', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'description', s.description,
        'durationMinutes', s.duration_minutes, 'priceCents', s.price_cents, 'active', s.active
      ) ORDER BY s.active DESC, s.name), '[]'::jsonb)
      FROM services s WHERE s.establishment_id = v_establishment_id
    ),
    'professionals', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.display_name, 'active', p.active
      ) ORDER BY p.display_name), '[]'::jsonb)
      FROM professionals p WHERE p.establishment_id = v_establishment_id
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION create_service_for_user(
  p_auth_subject text,
  p_establishment_id uuid,
  p_name text,
  p_description text,
  p_duration_minutes integer,
  p_price_cents integer
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_service_id uuid;
  v_professional_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth_user WHERE id = p_auth_subject) THEN
    RAISE EXCEPTION 'Sessão não reconhecida' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_user_id FROM users WHERE auth_subject = p_auth_subject;
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário interno não provisionado' USING ERRCODE = 'P0002';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = v_user_id
      AND establishment_id = p_establishment_id
      AND role IN ('owner','admin')
  ) THEN
    RAISE EXCEPTION 'Sem permissão para alterar serviços' USING ERRCODE = '42501';
  END IF;

  IF p_name IS NULL OR length(trim(p_name)) < 2 OR length(trim(p_name)) > 100
     OR p_duration_minutes NOT BETWEEN 5 AND 720
     OR p_price_cents < 0 OR p_price_cents > 100000000 THEN
    RAISE EXCEPTION 'Dados do serviço inválidos' USING ERRCODE = '22023';
  END IF;

  INSERT INTO services(establishment_id, name, description, duration_minutes, price_cents)
  VALUES (p_establishment_id, trim(p_name), nullif(trim(coalesce(p_description,'')),''), p_duration_minutes, p_price_cents)
  RETURNING id INTO v_service_id;

  SELECT id INTO v_professional_id FROM professionals
  WHERE establishment_id = p_establishment_id AND active = true
  ORDER BY created_at LIMIT 1;

  IF v_professional_id IS NOT NULL THEN
    INSERT INTO professional_services(establishment_id, professional_id, service_id)
    VALUES (p_establishment_id, v_professional_id, v_service_id)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, entity_id)
  VALUES (p_establishment_id, v_user_id, 'service_created', 'service', v_service_id);

  RETURN jsonb_build_object(
    'id', v_service_id, 'name', trim(p_name),
    'description', nullif(trim(coalesce(p_description,'')),''),
    'durationMinutes', p_duration_minutes, 'priceCents', p_price_cents, 'active', true
  );
END;
$$;

REVOKE ALL ON FUNCTION ensure_sante_user(text,text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION create_establishment_for_user(text,text,text,text,text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION get_dashboard_for_user(text,text,text,date) FROM PUBLIC;
REVOKE ALL ON FUNCTION create_service_for_user(text,uuid,text,text,integer,integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION ensure_sante_user(text,text,text) TO sante_app;
GRANT EXECUTE ON FUNCTION create_establishment_for_user(text,text,text,text,text,text) TO sante_app;
GRANT EXECUTE ON FUNCTION get_dashboard_for_user(text,text,text,date) TO sante_app;
GRANT EXECUTE ON FUNCTION create_service_for_user(text,uuid,text,text,integer,integer) TO sante_app;
