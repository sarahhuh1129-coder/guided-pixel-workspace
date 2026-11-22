ALTER TABLE public.image_generation_requests ADD COLUMN status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed'));
GRANT SELECT ON public.image_generation_requests TO authenticated;
CREATE POLICY "Customers read own image request status" ON public.image_generation_requests FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE FUNCTION public.settle_image_attempt(p_user_id uuid, p_request_id uuid, p_completed boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE r public.image_generation_requests%ROWTYPE;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  SELECT * INTO r FROM public.image_generation_requests WHERE user_id = p_user_id AND request_id = p_request_id FOR UPDATE;
  IF NOT FOUND OR r.status <> 'pending' THEN RETURN; END IF;
  UPDATE public.image_generation_requests SET status = CASE WHEN p_completed THEN 'completed' ELSE 'failed' END WHERE request_id = p_request_id;
  IF NOT p_completed THEN
    UPDATE public.image_daily_usage SET used = greatest(0, used - 1) WHERE user_id = p_user_id AND usage_day = r.usage_day;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.settle_image_attempt(uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_image_attempt(uuid, uuid, boolean) TO service_role;
COMMENT ON COLUMN public.image_daily_usage.used IS 'Completed images plus pending reservations; failed reservations are released.';