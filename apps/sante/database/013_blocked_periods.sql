-- SANTÉ / PostgreSQL — migration 013
-- Gestão segura de bloqueios de agenda pelo painel.

CREATE OR REPLACE FUNCTION get_blocked_periods_for_user(
  p_auth_subject text,
  p_establishment_id uuid,
  p_from timestamptz,
  p_to timestamptz
) RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_result jsonb;
BEGIN
  IF p_to <= p_from OR p_to - p_from > interval '100 days' THEN
    RAISE EXCEPTION 'Intervalo inválido' USING ERRCODE = '22023';
  END IF;
  SELECT id INTO v_user_id FROM users WHERE auth_subject = p_auth_subject;
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = v_user_id AND establishment_id = p_establishment_id
      AND role IN ('owner','admin')
  ) THEN
    RAISE EXCEPTION 'Sem permissão para consultar bloqueios' USING ERRCODE = '42501';
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id, 'professionalId', b.professional_id,
    'professionalName', p.display_name,
    'startsAt', b.starts_at, 'endsAt', b.ends_at, 'reason', b.reason
  ) ORDER BY b.starts_at), '[]'::jsonb)
  INTO v_result
  FROM blocked_periods b
  LEFT JOIN professionals p
    ON p.id = b.professional_id AND p.establishment_id = b.establishment_id
  WHERE b.establishment_id = p_establishment_id
    AND b.starts_at < p_to AND b.ends_at > p_from;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION create_blocked_period_for_user(
  p_auth_subject text,
  p_establishment_id uuid,
  p_professional_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_reason text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_block blocked_periods%ROWTYPE;
BEGIN
  SELECT id INTO v_user_id FROM users WHERE auth_subject = p_auth_subject;
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = v_user_id AND establishment_id = p_establishment_id
      AND role IN ('owner','admin')
  ) THEN
    RAISE EXCEPTION 'Sem permissão para bloquear horários' USING ERRCODE = '42501';
  END IF;

  IF p_starts_at IS NULL OR p_ends_at IS NULL
     OR p_starts_at <= now()
     OR p_ends_at <= p_starts_at
     OR p_starts_at > now() + interval '90 days'
     OR p_ends_at > now() + interval '91 days'
     OR length(coalesce(p_reason,'')) > 160 THEN
    RAISE EXCEPTION 'Dados do bloqueio inválidos' USING ERRCODE = '22023';
  END IF;

  IF p_professional_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM professionals
    WHERE id = p_professional_id AND establishment_id = p_establishment_id AND active = true
  ) THEN
    RAISE EXCEPTION 'Profissional não encontrado' USING ERRCODE = 'P0002';
  END IF;

  IF EXISTS (
    SELECT 1 FROM appointments a
    WHERE a.establishment_id = p_establishment_id
      AND (p_professional_id IS NULL OR a.professional_id = p_professional_id)
      AND a.status IN ('pending','confirmed','in_progress')
      AND tstzrange(a.starts_at, a.ends_at, '[)') && tstzrange(p_starts_at, p_ends_at, '[)')
  ) THEN
    RAISE EXCEPTION 'O bloqueio coincide com um atendimento já marcado' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO blocked_periods(establishment_id, professional_id, starts_at, ends_at, reason)
  VALUES (p_establishment_id, p_professional_id, p_starts_at, p_ends_at, nullif(trim(coalesce(p_reason,'')), ''))
  RETURNING * INTO v_block;

  INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, entity_id)
  VALUES (p_establishment_id, v_user_id, 'blocked_period_created', 'blocked_period', v_block.id);

  RETURN jsonb_build_object(
    'id', v_block.id, 'professionalId', v_block.professional_id,
    'startsAt', v_block.starts_at, 'endsAt', v_block.ends_at, 'reason', v_block.reason
  );
END;
$$;

CREATE OR REPLACE FUNCTION delete_blocked_period_for_user(
  p_auth_subject text,
  p_establishment_id uuid,
  p_blocked_period_id uuid
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  SELECT id INTO v_user_id FROM users WHERE auth_subject = p_auth_subject;
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = v_user_id AND establishment_id = p_establishment_id
      AND role IN ('owner','admin')
  ) THEN
    RAISE EXCEPTION 'Sem permissão para remover bloqueios' USING ERRCODE = '42501';
  END IF;

  DELETE FROM blocked_periods
  WHERE id = p_blocked_period_id AND establishment_id = p_establishment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Bloqueio não encontrado' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, entity_id)
  VALUES (p_establishment_id, v_user_id, 'blocked_period_deleted', 'blocked_period', p_blocked_period_id);
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION get_blocked_periods_for_user(text,uuid,timestamptz,timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION create_blocked_period_for_user(text,uuid,uuid,timestamptz,timestamptz,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION delete_blocked_period_for_user(text,uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_blocked_periods_for_user(text,uuid,timestamptz,timestamptz) TO sante_app;
GRANT EXECUTE ON FUNCTION create_blocked_period_for_user(text,uuid,uuid,timestamptz,timestamptz,text) TO sante_app;
GRANT EXECUTE ON FUNCTION delete_blocked_period_for_user(text,uuid,uuid) TO sante_app;
