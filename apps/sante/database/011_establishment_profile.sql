-- SANTÉ / PostgreSQL — migration 011
-- Edição rápida do perfil do estabelecimento e da apresentação do profissional.

ALTER TABLE professionals ADD COLUMN IF NOT EXISTS description text;

CREATE OR REPLACE FUNCTION get_establishment_profile_for_user(
  p_auth_subject text,
  p_establishment_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_profile jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth_user WHERE id = p_auth_subject) THEN
    RAISE EXCEPTION 'Sessão não reconhecida' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_user_id FROM users WHERE auth_subject = p_auth_subject;
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = v_user_id AND establishment_id = p_establishment_id
  ) THEN
    RAISE EXCEPTION 'Sem acesso ao estabelecimento' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'establishment', (
      SELECT jsonb_build_object(
        'id', e.id, 'name', e.name, 'slug', e.slug, 'timezone', e.timezone,
        'phone', e.phone, 'address', e.address, 'description', e.description
      ) FROM establishments e WHERE e.id = p_establishment_id
    ),
    'professionals', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.display_name, 'description', p.description, 'active', p.active
      ) ORDER BY p.created_at), '[]'::jsonb)
      FROM professionals p WHERE p.establishment_id = p_establishment_id
    )
  ) INTO v_profile;

  RETURN v_profile;
END;
$$;

CREATE OR REPLACE FUNCTION update_establishment_profile_for_user(
  p_auth_subject text,
  p_establishment_id uuid,
  p_name text,
  p_slug text,
  p_phone text,
  p_address text,
  p_description text,
  p_timezone text,
  p_professional_name text,
  p_professional_description text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_professional_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth_user WHERE id = p_auth_subject) THEN
    RAISE EXCEPTION 'Sessão não reconhecida' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_user_id FROM users WHERE auth_subject = p_auth_subject;
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = v_user_id
      AND establishment_id = p_establishment_id
      AND role IN ('owner','admin')
  ) THEN
    RAISE EXCEPTION 'Sem permissão para editar o perfil' USING ERRCODE = '42501';
  END IF;

  IF p_name IS NULL OR length(trim(p_name)) < 2 OR length(trim(p_name)) > 120
     OR p_slug IS NULL OR p_slug !~ '^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$'
     OR length(coalesce(p_phone,'')) > 40
     OR length(coalesce(p_address,'')) > 240
     OR length(coalesce(p_description,'')) > 1000
     OR length(coalesce(p_professional_name,'')) > 120
     OR length(coalesce(p_professional_description,'')) > 500
     OR p_timezone IS NULL
     OR NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = p_timezone) THEN
    RAISE EXCEPTION 'Dados do perfil inválidos' USING ERRCODE = '22023';
  END IF;

  UPDATE establishments
  SET name = trim(p_name),
      slug = lower(trim(p_slug)),
      phone = nullif(trim(coalesce(p_phone,'')), ''),
      address = nullif(trim(coalesce(p_address,'')), ''),
      description = nullif(trim(coalesce(p_description,'')), ''),
      timezone = p_timezone
  WHERE id = p_establishment_id;

  SELECT id INTO v_professional_id
  FROM professionals
  WHERE establishment_id = p_establishment_id AND active = true
  ORDER BY created_at
  LIMIT 1;

  IF v_professional_id IS NULL THEN
    INSERT INTO professionals(establishment_id, display_name, description)
    VALUES (p_establishment_id, coalesce(nullif(trim(p_professional_name),''),trim(p_name)),
      nullif(trim(coalesce(p_professional_description,'')), ''))
    RETURNING id INTO v_professional_id;
  ELSE
    UPDATE professionals
    SET display_name = coalesce(nullif(trim(p_professional_name),''), display_name),
        description = nullif(trim(coalesce(p_professional_description,'')), '')
    WHERE id = v_professional_id;
  END IF;

  INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, entity_id)
  VALUES (p_establishment_id, v_user_id, 'establishment_profile_updated', 'establishment', p_establishment_id);

  RETURN get_establishment_profile_for_user(p_auth_subject, p_establishment_id);
END;
$$;

CREATE OR REPLACE FUNCTION get_public_establishment(p_slug text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object(
    'name', e.name,
    'slug', e.slug,
    'timezone', e.timezone,
    'phone', e.phone,
    'address', e.address,
    'description', e.description,
    'deposit', COALESCE((
      SELECT jsonb_build_object('mode', ps.deposit_mode, 'value', ps.deposit_value)
      FROM payment_settings ps WHERE ps.establishment_id = e.id
    ), jsonb_build_object('mode', 'none', 'value', 0)),
    'services', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'description', s.description,
        'durationMinutes', s.duration_minutes, 'priceCents', s.price_cents
      ) ORDER BY s.name)
      FROM services s WHERE s.establishment_id = e.id AND s.active = true
    ), '[]'::jsonb),
    'professionals', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.display_name, 'description', p.description
      ) ORDER BY p.display_name)
      FROM professionals p WHERE p.establishment_id = e.id AND p.active = true
    ), '[]'::jsonb),
    'businessHours', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'professionalId', h.professional_id, 'weekday', h.weekday,
        'opensAt', h.opens_at, 'closesAt', h.closes_at
      ) ORDER BY h.weekday, h.opens_at)
      FROM business_hours h WHERE h.establishment_id = e.id
    ), '[]'::jsonb)
  )
  FROM establishments e
  WHERE e.slug = lower(trim(p_slug))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION get_establishment_profile_for_user(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION update_establishment_profile_for_user(text,uuid,text,text,text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_establishment_profile_for_user(text,uuid) TO sante_app;
GRANT EXECUTE ON FUNCTION update_establishment_profile_for_user(text,uuid,text,text,text,text,text,text,text,text) TO sante_app;
