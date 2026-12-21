-- SANTÉ / PostgreSQL — migration 008
-- Retorna o estado público da reserva sem conceder SELECT direto nas tabelas privadas.
CREATE OR REPLACE FUNCTION create_public_appointment_result(
  p_establishment_slug text,
  p_professional_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_client_name text,
  p_client_phone text,
  p_client_email text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_appointment_id uuid;
  v_status text;
BEGIN
  v_appointment_id := create_public_appointment(
    p_establishment_slug, p_professional_id, p_service_id,
    p_starts_at, p_client_name, p_client_phone, p_client_email
  );

  SELECT status INTO v_status
  FROM appointments
  WHERE id = v_appointment_id;

  RETURN jsonb_build_object(
    'appointmentId', v_appointment_id,
    'status', v_status
  );
END;
$$;

REVOKE ALL ON FUNCTION create_public_appointment_result(text, uuid, uuid, timestamptz, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION create_public_appointment_result(text, uuid, uuid, timestamptz, text, text, text) TO sante_app;
