-- SANTÉ smoke test — execute com role de banco de desenvolvimento.
-- Cria dados temporários e força rollback ao final; não deixa fixtures no banco.
DO $test$
DECLARE
  v_establishment uuid;
  v_professional uuid;
  v_service uuid;
  v_start timestamptz;
  v_slug text := 'sante-test-' || replace(gen_random_uuid()::text, '-', '');
  v_first uuid;
  v_second uuid;
  v_status text;
BEGIN
  BEGIN
    INSERT INTO establishments (name, slug)
    VALUES ('SANTÉ teste automático', v_slug)
    RETURNING id INTO v_establishment;

    INSERT INTO professionals (establishment_id, display_name)
    VALUES (v_establishment, 'Profissional de teste')
    RETURNING id INTO v_professional;

    INSERT INTO services (establishment_id, name, duration_minutes, price_cents)
    VALUES (v_establishment, 'Serviço de teste', 45, 5000)
    RETURNING id INTO v_service;

    INSERT INTO payment_settings (establishment_id, deposit_mode, deposit_value)
    VALUES (v_establishment, 'percentage', 30);

    v_start := (
      date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo')
      + interval '7 days' + interval '10 hours'
    ) AT TIME ZONE 'America/Sao_Paulo';

    INSERT INTO business_hours (
      establishment_id, professional_id, weekday, opens_at, closes_at
    ) VALUES (
      v_establishment, v_professional,
      extract(dow FROM v_start AT TIME ZONE 'America/Sao_Paulo')::smallint,
      '09:00', '18:00'
    );

    v_first := create_public_appointment(
      v_slug, v_professional, v_service, v_start,
      'Cliente Primeiro', '12999990001', NULL
    );

    UPDATE appointments
    SET expires_at = now() - interval '1 minute'
    WHERE id = v_first;

    v_second := create_public_appointment(
      v_slug, v_professional, v_service, v_start,
      'Cliente Segundo', '12999990002', NULL
    );

    SELECT status INTO v_status FROM appointments WHERE id = v_first;
    IF v_status <> 'expired' THEN
      RAISE EXCEPTION 'A reserva vencida não foi expirada';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM appointments WHERE id = v_second AND status = 'pending'
    ) THEN
      RAISE EXCEPTION 'A nova reserva pendente não foi criada';
    END IF;

    BEGIN
      PERFORM create_public_appointment(
        v_slug, v_professional, v_service, v_start,
        'Terceiro Cliente', '12999990003', NULL
      );
      RAISE EXCEPTION 'A terceira reserva deveria ter sido bloqueada'
        USING ERRCODE = 'P0001';
    EXCEPTION WHEN exclusion_violation THEN
      NULL;
    END;

    RAISE EXCEPTION 'rollback_test' USING ERRCODE = 'P0001';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> 'rollback_test' THEN
      RAISE;
    END IF;
  END;
END;
$test$;
