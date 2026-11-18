DO $$ DECLARE t text; BEGIN
FOREACH t IN ARRAY ARRAY['suppliers','supplier_capabilities','supplier_materials','supplier_availability','supplier_performance','supplier_commercial','supplier_portfolio'] LOOP
  EXECUTE format('DROP POLICY IF EXISTS "Public can read supplier records" ON public.%I', t);
  EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
END LOOP; END $$;