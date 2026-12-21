-- SANTÉ / PostgreSQL — migration 012
-- Edição de serviços sem alterar snapshots de atendimentos já registrados.

CREATE OR REPLACE FUNCTION update_service_for_user(
  p_auth_subject text,
  p_establishment_id uuid,
  p_service_id uuid,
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
  v_service jsonb;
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
    RAISE EXCEPTION 'Sem permissão para editar serviços' USING ERRCODE = '42501';
  END IF;

  IF p_name IS NULL OR length(trim(p_name)) < 2 OR length(trim(p_name)) > 100
     OR p_duration_minutes NOT BETWEEN 5 AND 720
     OR p_price_cents < 0 OR p_price_cents > 100000000
     OR length(coalesce(p_description,'')) > 500 THEN
    RAISE EXCEPTION 'Dados do serviço inválidos' USING ERRCODE = '22023';
  END IF;

  UPDATE services
  SET name = trim(p_name),
      description = nullif(trim(coalesce(p_description,'')), ''),
      duration_minutes = p_duration_minutes,
      price_cents = p_price_cents
  WHERE id = p_service_id
    AND establishment_id = p_establishment_id
    AND active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Serviço não encontrado' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, entity_id)
  VALUES (p_establishment_id, v_user_id, 'service_updated', 'service', p_service_id);

  SELECT jsonb_build_object(
    'id', s.id, 'name', s.name, 'description', s.description,
    'durationMinutes', s.duration_minutes, 'priceCents', s.price_cents, 'active', s.active
  ) INTO v_service
  FROM services s
  WHERE s.id = p_service_id AND s.establishment_id = p_establishment_id;

  RETURN v_service;
END;
$$;

REVOKE ALL ON FUNCTION update_service_for_user(text,uuid,uuid,text,text,integer,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION update_service_for_user(text,uuid,uuid,text,text,integer,integer) TO sante_app;
