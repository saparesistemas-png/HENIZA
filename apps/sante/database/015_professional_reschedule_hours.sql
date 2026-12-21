-- SANTÉ / PostgreSQL — migration 015
-- Corrige a remarcação para respeitar o expediente específico do profissional,
-- seguindo a mesma regra usada pela disponibilidade pública.

CREATE OR REPLACE FUNCTION public.manage_appointment_for_user(
  p_auth_subject text,
  p_establishment_id uuid,
  p_appointment_id uuid,
  p_action text,
  p_new_starts_at timestamptz DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_appointment appointments%ROWTYPE;
  v_establishment establishments%ROWTYPE;
  v_duration interval;
  v_new_ends_at timestamptz;
  v_local_start timestamp;
  v_local_end timestamp;
  v_weekday smallint;
  v_start_time time;
  v_end_time time;
  v_has_specific_hours boolean;
BEGIN
  SELECT id INTO v_user_id
  FROM users
  WHERE auth_subject = p_auth_subject;

  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = v_user_id
      AND establishment_id = p_establishment_id
      AND role IN ('owner','admin','reception')
  ) THEN
    RAISE EXCEPTION 'Sem permissão para gerenciar atendimentos' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_appointment
  FROM appointments
  WHERE id = p_appointment_id
    AND establishment_id = p_establishment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Atendimento não encontrado' USING ERRCODE = 'P0002';
  END IF;

  IF v_appointment.status NOT IN ('pending','confirmed') THEN
    RAISE EXCEPTION 'Somente atendimentos pendentes ou confirmados podem ser alterados' USING ERRCODE = '22023';
  END IF;

  IF p_action = 'cancel' THEN
    UPDATE appointments
    SET status = 'cancelled'
    WHERE id = p_appointment_id
      AND establishment_id = p_establishment_id;

    INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, entity_id, metadata)
    VALUES (
      p_establishment_id, v_user_id, 'appointment_cancelled', 'appointment', p_appointment_id,
      jsonb_build_object('previousStatus', v_appointment.status)
    );

  ELSIF p_action = 'reschedule' THEN
    IF p_new_starts_at IS NULL
       OR p_new_starts_at <= now()
       OR p_new_starts_at > now() + interval '90 days' THEN
      RAISE EXCEPTION 'Escolha uma nova data dentro dos próximos 90 dias' USING ERRCODE = '22023';
    END IF;

    v_duration := v_appointment.ends_at - v_appointment.starts_at;
    v_new_ends_at := p_new_starts_at + v_duration;

    SELECT * INTO v_establishment
    FROM establishments
    WHERE id = p_establishment_id;

    v_local_start := p_new_starts_at AT TIME ZONE v_establishment.timezone;
    v_local_end := v_new_ends_at AT TIME ZONE v_establishment.timezone;

    -- Um atendimento não pode atravessar a meia-noite local.
    IF v_local_start::date <> v_local_end::date THEN
      RAISE EXCEPTION 'O atendimento precisa terminar no mesmo dia local' USING ERRCODE = 'P0001';
    END IF;

    v_weekday := extract(dow FROM v_local_start)::smallint;
    v_start_time := v_local_start::time;
    v_end_time := v_local_end::time;

    SELECT EXISTS (
      SELECT 1 FROM business_hours h
      WHERE h.establishment_id = p_establishment_id
        AND h.professional_id = v_appointment.professional_id
    ) INTO v_has_specific_hours;

    IF NOT EXISTS (
      SELECT 1
      FROM business_hours h
      WHERE h.establishment_id = p_establishment_id
        AND h.weekday = v_weekday
        AND h.opens_at <= v_start_time
        AND h.closes_at >= v_end_time
        AND CASE
          WHEN v_has_specific_hours THEN h.professional_id = v_appointment.professional_id
          ELSE h.professional_id IS NULL
        END
    ) THEN
      RAISE EXCEPTION 'O novo horário está fora do expediente do estabelecimento ou profissional' USING ERRCODE = 'P0001';
    END IF;

    IF EXISTS (
      SELECT 1 FROM blocked_periods b
      WHERE b.establishment_id = p_establishment_id
        AND (b.professional_id IS NULL OR b.professional_id = v_appointment.professional_id)
        AND tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_new_starts_at, v_new_ends_at, '[)')
    ) THEN
      RAISE EXCEPTION 'O novo horário está bloqueado' USING ERRCODE = 'P0001';
    END IF;

    -- appointments_no_overlap protege também contra remarcações concorrentes.
    UPDATE appointments
    SET starts_at = p_new_starts_at,
        ends_at = v_new_ends_at
    WHERE id = p_appointment_id
      AND establishment_id = p_establishment_id;

    INSERT INTO audit_logs(establishment_id, actor_user_id, action, entity_type, entity_id, metadata)
    VALUES (
      p_establishment_id, v_user_id, 'appointment_rescheduled', 'appointment', p_appointment_id,
      jsonb_build_object(
        'previousStartsAt', v_appointment.starts_at,
        'newStartsAt', p_new_starts_at
      )
    );
  ELSE
    RAISE EXCEPTION 'Ação inválida' USING ERRCODE = '22023';
  END IF;

  RETURN jsonb_build_object(
    'id', p_appointment_id,
    'status', CASE WHEN p_action = 'cancel' THEN 'cancelled' ELSE v_appointment.status END,
    'startsAt', CASE WHEN p_action = 'reschedule' THEN p_new_starts_at ELSE v_appointment.starts_at END,
    'endsAt', CASE WHEN p_action = 'reschedule' THEN v_new_ends_at ELSE v_appointment.ends_at END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.manage_appointment_for_user(text,uuid,uuid,text,timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_appointment_for_user(text,uuid,uuid,text,timestamptz) TO sante_app;
