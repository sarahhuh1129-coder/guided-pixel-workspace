CREATE TABLE public.image_daily_usage (
  user_id uuid NOT NULL,
  usage_day date NOT NULL,
  used integer NOT NULL DEFAULT 0 CHECK (used >= 0 AND used <= 5),
  PRIMARY KEY (user_id, usage_day)
);
GRANT SELECT ON public.image_daily_usage TO authenticated;
GRANT ALL ON public.image_daily_usage TO service_role;
ALTER TABLE public.image_daily_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers read own image allowance" ON public.image_daily_usage FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.image_generation_requests (
  request_id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  usage_day date NOT NULL,
  kind text NOT NULL CHECK (kind IN ('concept', 'room')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.image_generation_requests TO service_role;
ALTER TABLE public.image_generation_requests ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.reserve_image_attempt(p_user_id uuid, p_request_id uuid, p_kind text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  d date := (now() AT TIME ZONE 'UTC')::date;
  n integer;
BEGIN
  IF p_user_id IS NULL OR p_request_id IS NULL OR p_kind NOT IN ('concept', 'room') THEN
    RAISE EXCEPTION 'Invalid image request';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  IF EXISTS (SELECT 1 FROM public.image_generation_requests WHERE request_id = p_request_id) THEN
    RETURN jsonb_build_object('allowed', false, 'duplicate', true);
  END IF;
  INSERT INTO public.image_daily_usage(user_id, usage_day, used) VALUES (p_user_id, d, 0) ON CONFLICT DO NOTHING;
  SELECT used INTO n FROM public.image_daily_usage WHERE user_id = p_user_id AND usage_day = d FOR UPDATE;
  IF n >= 5 THEN
    RETURN jsonb_build_object('allowed', false, 'duplicate', false, 'used', n, 'limit', 5);
  END IF;
  UPDATE public.image_daily_usage SET used = used + 1 WHERE user_id = p_user_id AND usage_day = d;
  INSERT INTO public.image_generation_requests(request_id, user_id, usage_day, kind) VALUES (p_request_id, p_user_id, d, p_kind);
  RETURN jsonb_build_object('allowed', true, 'used', n + 1, 'limit', 5);
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_image_attempt(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_image_attempt(uuid, uuid, text) TO service_role;