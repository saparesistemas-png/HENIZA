-- SANTÉ / PostgreSQL — migration 003
-- Criação pública de agendamento com validação centralizada no banco.
CREATE OR REPLACE FUNCTION create_public_appointment(
  p_establishment_slug text,
  p_professional_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_client_name text,
  p_client_phone text,
  p_client_email text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_establishment establishments%ROWTYPE;
  v_professional professionals%ROWTYPE;
  v_service services%ROWTYPE;
  v_client_id uuid;
  v_appointment_id uuid;
  v_ends_at timestamptz;
  v_local_start timestamp;
  v_local_end timestamp;
  v_has_specific_hours boolean;
  v_is_open boolean;
  v_deposit_mode text;
  v_hold_minutes integer := 15;
BEGIN
  IF length(trim(coalesce(p_client_name, ''))) < 2 OR length(trim(coalesce(p_client_name, ''))) > 120 THEN
    RAISE EXCEPTION 'Nome do cliente inválido' USING ERRCODE = '22023';
  END IF;
  IF length(regexp_replace(coalesce(p_client_phone, ''), '[^0-9]', '', 'g')) < 10 THEN
    RAISE EXCEPTION 'Telefone inválido' USING ERRCODE = '22023';
  END IF;
  IF p_starts_at IS NULL OR p_starts_at <= now() THEN
    RAISE EXCEPTION 'Horário indisponível' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_establishment
  FROM establishments
  WHERE slug = lower(trim(p_establishment_slug));
  IF NOT FOUND THEN RAISE EXCEPTION 'Estabelecimento não encontrado' USING ERRCODE = 'P0002'; END IF;

  SELECT * INTO v_professional
  FROM professionals
  WHERE id = p_professional_id
    AND establishment_id = v_establishment.id
    AND active = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Profissional indisponível' USING ERRCODE = 'P0002'; END IF;

  SELECT * INTO v_service
  FROM services
  WHERE id = p_service_id
    AND establishment_id = v_establishment.id
    AND active = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Serviço indisponível' USING ERRCODE = 'P0002'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_establishment.id::text || ':' || v_professional.id::text, 0));

  v_ends_at := p_starts_at + make_interval(mins => v_service.duration_minutes);
  v_local_start := p_starts_at AT TIME ZONE v_establishment.timezone;
  v_local_end := v_ends_at AT TIME ZONE v_establishment.timezone;

  SELECT EXISTS (
    SELECT 1 FROM business_hours
    WHERE establishment_id = v_establishment.id
      AND professional_id = v_professional.id
  ) INTO v_has_specific_hours;

  SELECT EXISTS (
    SELECT 1 FROM business_hours
    WHERE establishment_id = v_establishment.id
      AND (CASE WHEN v_has_specific_hours THEN professional_id = v_professional.id ELSE professional_id IS NULL END)
      AND weekday = extract(dow FROM v_local_start)::smallint
      AND (v_local_start::time >= opens_at)
      AND (v_local_end::time <= closes_at)
      AND v_local_start::date = v_local_end::date
  ) INTO v_is_open;

  IF NOT v_is_open THEN RAISE EXCEPTION 'Horário fora do expediente' USING ERRCODE = 'P0001'; END IF;

  IF EXISTS (
    SELECT 1 FROM blocked_periods b
    WHERE b.establishment_id = v_establishment.id
      AND (b.professional_id IS NULL OR b.professional_id = v_professional.id)
      AND tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  ) THEN
    RAISE EXCEPTION 'Horário bloqueado' USING ERRCODE = 'P0001';
  END IF;

  SELECT deposit_mode INTO v_deposit_mode
  FROM payment_settings WHERE establishment_id = v_establishment.id;
  v_deposit_mode := coalesce(v_deposit_mode, 'none');

  SELECT id INTO v_client_id
  FROM clients
  WHERE establishment_id = v_establishment.id
    AND regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') =
        regexp_replace(coalesce(p_client_phone, ''), '[^0-9]', '', 'g')
  LIMIT 1;

  IF v_client_id IS NULL THEN
    INSERT INTO clients (establishment_id, full_name, phone, email)
    VALUES (v_establishment.id, trim(p_client_name), trim(p_client_phone), nullif(trim(coalesce(p_client_email, '')), ''))
    RETURNING id INTO v_client_id;
  ELSE
    UPDATE clients
    SET full_name = trim(p_client_name),
        email = coalesce(nullif(trim(coalesce(p_client_email, '')), ''), email)
    WHERE id = v_client_id;
  END IF;

  INSERT INTO appointments (
    establishment_id, professional_id, service_id, client_id,
    starts_at, ends_at, status, service_name_snapshot,
    price_cents_snapshot, expires_at
  ) VALUES (
    v_establishment.id, v_professional.id, v_service.id, v_client_id,
    p_starts_at, v_ends_at,
    CASE WHEN v_deposit_mode = 'none' THEN 'confirmed' ELSE 'pending' END,
    v_service.name, v_service.price_cents,
    CASE WHEN v_deposit_mode = 'none' THEN NULL ELSE now() + make_interval(mins => v_hold_minutes) END
  )
  RETURNING id INTO v_appointment_id;

  INSERT INTO audit_logs (establishment_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_establishment.id, 'public_booking_created', 'appointment', v_appointment_id,
    jsonb_build_object('service_id', v_service.id, 'professional_id', v_professional.id)
  );

  RETURN v_appointment_id;
END;
$$;

REVOKE ALL ON FUNCTION create_public_appointment(text, uuid, uuid, timestamptz, text, text, text) FROM PUBLIC;
