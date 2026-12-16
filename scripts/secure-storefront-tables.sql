-- Review and apply separately when baselining an existing project. Do not replay 0000 on it.
-- This app uses server-side Better Auth/Postgres, not browser-side Supabase table access.
DO $block$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['user','account','session','verification','designs','garments','materials','user_avatars','orders','avatars','avatar_sessions']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', t);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM authenticated', t);
    END IF;
  END LOOP;
END;
$block$;
