-- SANTÉ / PostgreSQL — migration 007
-- Consultas públicas encapsuladas: a credencial da aplicação não precisa de BYPASSRLS.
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
      SELECT jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name) ORDER BY p.display_name)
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

CREATE OR REPLACE FUNCTION get_public_availability(
  p_slug text,
  p_service_id uuid,
  p_professional_id uuid,
  p_date date
)
RETURNS TABLE(starts_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH context AS (
    SELECT
      e.id AS establishment_id, e.timezone,
      p.id AS professional_id, s.id AS service_id,
      s.duration_minutes, p_date AS local_date,
      EXISTS (
        SELECT 1 FROM business_hours specific
        WHERE specific.establishment_id = e.id AND specific.professional_id = p.id
      ) AS has_specific_hours
    FROM establishments e
    JOIN professionals p
      ON p.establishment_id = e.id AND p.id = p_professional_id AND p.active = true
    JOIN services s
      ON s.establishment_id = e.id AND s.id = p_service_id AND s.active = true
    WHERE e.slug = lower(trim(p_slug))
      AND (
        NOT EXISTS (
          SELECT 1 FROM professional_services ps
          WHERE ps.establishment_id = e.id AND ps.professional_id = p.id
        )
        OR EXISTS (
          SELECT 1 FROM professional_services ps
          WHERE ps.establishment_id = e.id
            AND ps.professional_id = p.id AND ps.service_id = s.id
        )
      )
  ),
  hours AS (
    SELECT c.*, h.opens_at, h.closes_at
    FROM context c
    JOIN business_hours h
      ON h.establishment_id = c.establishment_id
     AND h.weekday = extract(dow FROM c.local_date)::smallint
     AND CASE WHEN c.has_specific_hours
              THEN h.professional_id = c.professional_id
              ELSE h.professional_id IS NULL END
  ),
  slots AS (
    SELECT
      h.establishment_id, h.professional_id,
      (generated.local_start AT TIME ZONE h.timezone) AS slot_start,
      (generated.local_start AT TIME ZONE h.timezone)
        + make_interval(mins => h.duration_minutes) AS slot_end
    FROM hours h
    CROSS JOIN LATERAL generate_series(
      h.local_date + h.opens_at,
      h.local_date + h.closes_at - make_interval(mins => h.duration_minutes),
      interval '15 minutes'
    ) AS generated(local_start)
  )
  SELECT s.slot_start
  FROM slots s
  WHERE s.slot_start > now()
    AND NOT EXISTS (
      SELECT 1 FROM blocked_periods b
      WHERE b.establishment_id = s.establishment_id
        AND (b.professional_id IS NULL OR b.professional_id = s.professional_id)
        AND tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(s.slot_start, s.slot_end, '[)')
    )
    AND NOT EXISTS (
      SELECT 1 FROM appointments a
      WHERE a.establishment_id = s.establishment_id
        AND a.professional_id = s.professional_id
        AND a.status IN ('pending','confirmed','in_progress')
        AND (a.status <> 'pending' OR a.expires_at IS NULL OR a.expires_at > now())
        AND tstzrange(a.starts_at, a.ends_at, '[)') && tstzrange(s.slot_start, s.slot_end, '[)')
    )
  ORDER BY s.slot_start;
$$;

REVOKE ALL ON FUNCTION get_public_establishment(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION get_public_availability(text, uuid, uuid, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_public_establishment(text) TO sante_app;
GRANT EXECUTE ON FUNCTION get_public_availability(text, uuid, uuid, date) TO sante_app;
GRANT EXECUTE ON FUNCTION create_public_appointment(text, uuid, uuid, timestamptz, text, text, text) TO sante_app;
GRANT EXECUTE ON FUNCTION consume_public_booking_attempt(bytea) TO sante_app;
