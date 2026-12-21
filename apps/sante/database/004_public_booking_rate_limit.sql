-- SANTÉ / PostgreSQL — migration 004
-- Limite básico de tentativas de agendamento público, sem armazenar IP em texto puro.
CREATE TABLE public_booking_rate_limits (
  ip_hash bytea NOT NULL,
  bucket_start timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  PRIMARY KEY (ip_hash, bucket_start)
);
ALTER TABLE public_booking_rate_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_booking_rate_limits_backend_only
  ON public_booking_rate_limits USING (false) WITH CHECK (false);

CREATE OR REPLACE FUNCTION consume_public_booking_attempt(p_ip_hash bytea)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_attempts integer;
  v_bucket timestamptz := date_trunc('hour', now());
BEGIN
  INSERT INTO public_booking_rate_limits (ip_hash, bucket_start, attempts)
  VALUES (p_ip_hash, v_bucket, 1)
  ON CONFLICT (ip_hash, bucket_start)
  DO UPDATE SET attempts = public_booking_rate_limits.attempts + 1
  RETURNING attempts INTO v_attempts;

  RETURN v_attempts <= 8;
END;
$$;
REVOKE ALL ON FUNCTION consume_public_booking_attempt(bytea) FROM PUBLIC;
