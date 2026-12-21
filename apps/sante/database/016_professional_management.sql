-- SANTÉ / PostgreSQL — migration 016
-- Cadastro e manutenção da equipe, com associação explícita aos serviços.

CREATE OR REPLACE FUNCTION public.get_professionals_for_user(
  p_auth_subject text,
  p_establishment_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_result jsonb;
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
    'id', p.id,
    'name', p.display_name,
    'description', p.description,
    'active', p.active,
    'serviceIds', coalesce((
      SELECT jsonb_agg(ps.service_id ORDER BY ps.service_id)
      FROM professional_services ps
      WHERE ps.establishment_id = p.establishment_id
        AND ps.professional_id = p.id
    ), '[]'::jsonb)
  ) ORDER BY p.display_name), '[]'::jsonb)
  INTO v_result
  FROM professionals p
  WHERE p.establishment_id = p_establishment_id;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.manage_professional_for_user(
  p_auth_subject text,
  p_establishment_id uuid,
  p_professional_id uuid,
  p_name text,
  p_description text,
  p_active boolean,
  p_service_ids jsonb
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_professional_id uuid;
  v_service_ids uuid[];
  v_service_count integer;
  v_selected_count integer;
  v_action text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth_user WHERE id = p_auth_subject) THEN
    RAISE EXCEPTION 'Sessão não reconhecida' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_user_id FROM users WHERE auth_subject = p_auth_subject;
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = v_user_id AND establishment_id = p_establishment_id
      AND role IN ('owner','admin')
  ) THEN
    RAISE EXCEPTION 'Sem permissão para gerenciar a equipe' USING ERRCODE = '42501';
  END IF;

  IF p_name IS NULL OR length(trim(p_name)) < 2 OR length(trim(p_name)) > 120
     OR length(coalesce(p_description,'')) > 500
     OR p_active IS NULL
     OR p_service_ids IS NULL OR jsonb_typeof(p_service_ids) <> 'array'
     OR jsonb_array_length(p_service_ids) > 100 THEN
    RAISE EXCEPTION 'Dados do profissional inválidos' USING ERRCODE = '22023';
  END IF;

  SELECT coalesce(array_agg(value::uuid), ARRAY[]::uuid[])
  INTO v_service_ids
  FROM jsonb_array_elements_text(p_service_ids);

  SELECT count(*) INTO v_selected_count
  FROM (SELECT DISTINCT unnest(v_service_ids) AS id) selected;

  IF v_selected_count <> cardinality(v_service_ids) THEN
    RAISE EXCEPTION 'Há serviços repetidos na seleção' USING ERRCODE = '22023';
  END IF;

  SELECT count(*) INTO v_service_count
  FROM services s
  WHERE s.establishment_id = p_establishment_id
    AND s.active = true
    AND s.id = ANY(v_service_ids);

  IF v_service_count <> cardinality(v_service_ids) THEN
    RAISE EXCEPTION 'Um ou mais serviços não pertencem a este estabelecimento ou estão inativos' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (SELECT 1 FROM services WHERE establishment_id = p_establishment_id AND active = true)
     AND cardinality(v_service_ids) = 0 THEN
    RAISE EXCEPTION 'Selecione ao menos um serviço para o profissional' USING ERRCODE = '22023';
  END IF;

  IF p_professional_id IS NULL THEN
    INSERT INTO professionals(establishment_id, display_name, description, active)
    VALUES (p_establishment_id, trim(p_name), nullif(trim(coalesce(p_description,'')),''), p_active)
    RETURNING id INTO v_professional_id;
    v_action := 'professional_created';
  ELSE
    UPDATE professionals
    SET display_name = trim(p_name),
        description = nullif(trim(coalesce(p_description,'')),''),
        active = p_active
    WHERE id = p_professional_id AND establishment_id = p_establishment_id
    RETURNING id INTO v_professional_id;
    IF v_professional_id IS NULL THEN
      RAISE EXCEPTION 'Profissional não encontrado' USING ERRCODE = 'P0002';
    END IF;
    v_action := CASE WHEN p_active THEN 'professional_updated' ELSE 'professional_deactivated' END;
  END IF;

  DELETE FROM professional_services
  WHERE establishment_id = p_establishment_id
    AND professional_id = v_professional_id;

  INSERT INTO professional_services(establishment_id, professional_id, service_id)
  SELECT p_establishment_id, v_professional_id, selected.id
  FROM unnest(v_service_ids) AS selected(id);

  INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_establishment_id, v_user_id, v_action, 'professional', v_professional_id,
    jsonb_build_object('active', p_active, 'serviceCount', cardinality(v_service_ids))
  );

  RETURN (
    SELECT jsonb_build_object(
      'id', p.id, 'name', p.display_name, 'description', p.description,
      'active', p.active,
      'serviceIds', coalesce((
        SELECT jsonb_agg(ps.service_id ORDER BY ps.service_id)
        FROM professional_services ps
        WHERE ps.establishment_id = p.establishment_id AND ps.professional_id = p.id
      ), '[]'::jsonb)
    )
    FROM professionals p
    WHERE p.id = v_professional_id AND p.establishment_id = p_establishment_id
  );
END;
$$;

-- Serviços novos ficam disponíveis a todos os profissionais ativos por padrão.
CREATE OR REPLACE FUNCTION public.create_service_for_user(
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
    WHERE user_id = v_user_id AND establishment_id = p_establishment_id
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

  FOR v_professional_id IN
    SELECT id FROM professionals
    WHERE establishment_id = p_establishment_id AND active = true
  LOOP
    INSERT INTO professional_services(establishment_id, professional_id, service_id)
    VALUES (p_establishment_id, v_professional_id, v_service_id)
    ON CONFLICT DO NOTHING;
  END LOOP;

  INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, entity_id)
  VALUES (p_establishment_id, v_user_id, 'service_created', 'service', v_service_id);

  RETURN jsonb_build_object(
    'id', v_service_id, 'name', trim(p_name),
    'description', nullif(trim(coalesce(p_description,'')), ''),
    'durationMinutes', p_duration_minutes, 'priceCents', p_price_cents, 'active', true
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_professionals_for_user(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.manage_professional_for_user(text,uuid,uuid,text,text,boolean,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_professionals_for_user(text,uuid) TO sante_app;
GRANT EXECUTE ON FUNCTION public.manage_professional_for_user(text,uuid,uuid,text,text,boolean,jsonb) TO sante_app;
