-- SANTÉ / PostgreSQL — migration 010
-- Expediente editável pelo estabelecimento e criação de atendimento pela equipe.

CREATE OR REPLACE FUNCTION get_business_hours_for_user(
  p_auth_subject text,
  p_establishment_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_hours jsonb;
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

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', h.id, 'weekday', h.weekday, 'opensAt', to_char(h.opens_at,'HH24:MI'),
    'closesAt', to_char(h.closes_at,'HH24:MI')
  ) ORDER BY h.weekday, h.opens_at), '[]'::jsonb)
  INTO v_hours
  FROM business_hours h
  WHERE h.establishment_id = p_establishment_id AND h.professional_id IS NULL;

  RETURN v_hours;
END;
$$;

CREATE OR REPLACE FUNCTION replace_business_hours_for_user(
  p_auth_subject text,
  p_establishment_id uuid,
  p_hours jsonb
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_count integer;
  v_result jsonb;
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
    RAISE EXCEPTION 'Sem permissão para alterar expediente' USING ERRCODE = '42501';
  END IF;

  IF p_hours IS NULL OR jsonb_typeof(p_hours) <> 'array' OR jsonb_array_length(p_hours) > 14 THEN
    RAISE EXCEPTION 'Expediente inválido' USING ERRCODE = '22023';
  END IF;

  WITH input_rows AS (
    SELECT
      (item->>'weekday')::smallint AS weekday,
      (item->>'opensAt')::time AS opens_at,
      (item->>'closesAt')::time AS closes_at,
      ordinality
    FROM jsonb_array_elements(p_hours) WITH ORDINALITY AS rows(item, ordinality)
  )
  SELECT count(*) INTO v_count
  FROM input_rows
  WHERE weekday BETWEEN 0 AND 6 AND opens_at < closes_at;

  IF v_count <> jsonb_array_length(p_hours) THEN
    RAISE EXCEPTION 'Dia ou faixa de horário inválidos' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    WITH input_rows AS (
      SELECT
        (item->>'weekday')::smallint AS weekday,
        (item->>'opensAt')::time AS opens_at,
        (item->>'closesAt')::time AS closes_at,
        ordinality
      FROM jsonb_array_elements(p_hours) WITH ORDINALITY AS rows(item, ordinality)
    )
    SELECT 1 FROM input_rows a JOIN input_rows b
      ON a.weekday = b.weekday AND a.ordinality < b.ordinality
     AND tsrange(
       (date '2000-01-03' + a.weekday) + a.opens_at,
       (date '2000-01-03' + a.weekday) + a.closes_at,
       '[)'
     ) && tsrange(
       (date '2000-01-03' + b.weekday) + b.opens_at,
       (date '2000-01-03' + b.weekday) + b.closes_at,
       '[)'
     )
  ) THEN
    RAISE EXCEPTION 'Há faixas de expediente sobrepostas' USING ERRCODE = '22023';
  END IF;

  DELETE FROM business_hours
  WHERE establishment_id = p_establishment_id AND professional_id IS NULL;

  INSERT INTO business_hours(establishment_id, professional_id, weekday, opens_at, closes_at)
  SELECT p_establishment_id, NULL,
    (item->>'weekday')::smallint,
    (item->>'opensAt')::time,
    (item->>'closesAt')::time
  FROM jsonb_array_elements(p_hours) AS rows(item);

  INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, metadata)
  VALUES (p_establishment_id, v_user_id, 'business_hours_updated', 'business_hours',
    jsonb_build_object('intervals', jsonb_array_length(p_hours)));

  SELECT get_business_hours_for_user(p_auth_subject, p_establishment_id) INTO v_result;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION create_staff_appointment_result(
  p_auth_subject text,
  p_establishment_id uuid,
  p_professional_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_client_name text,
  p_client_phone text,
  p_client_email text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_slug text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth_user WHERE id = p_auth_subject) THEN
    RAISE EXCEPTION 'Sessão não reconhecida' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_user_id FROM users WHERE auth_subject = p_auth_subject;
  SELECT slug INTO v_slug FROM establishments WHERE id = p_establishment_id;

  IF v_user_id IS NULL OR v_slug IS NULL OR NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = v_user_id AND establishment_id = p_establishment_id
  ) THEN
    RAISE EXCEPTION 'Sem acesso ao estabelecimento' USING ERRCODE = '42501';
  END IF;

  RETURN create_public_appointment_result(
    v_slug, p_professional_id, p_service_id, p_starts_at,
    p_client_name, p_client_phone, p_client_email
  );
END;
$$;

REVOKE ALL ON FUNCTION get_business_hours_for_user(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION replace_business_hours_for_user(text,uuid,jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION create_staff_appointment_result(text,uuid,uuid,uuid,timestamptz,text,text,text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION get_business_hours_for_user(text,uuid) TO sante_app;
GRANT EXECUTE ON FUNCTION replace_business_hours_for_user(text,uuid,jsonb) TO sante_app;
GRANT EXECUTE ON FUNCTION create_staff_appointment_result(text,uuid,uuid,uuid,timestamptz,text,text,text) TO sante_app;
