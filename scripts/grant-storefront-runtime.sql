-- Execute after secure-storefront-tables.sql, as the table-owning migration role.
-- storefront_runtime must already exist as a dedicated login with no memberships
-- and no superuser, table ownership, role creation, or BYPASSRLS privileges.
BEGIN;
DO $guard$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'storefront_runtime'
     AND rolcanlogin AND NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication))
     OR EXISTS (SELECT 1 FROM pg_auth_members WHERE member = 'storefront_runtime'::regrole)
  THEN
    RAISE EXCEPTION 'storefront_runtime must be an unprivileged dedicated login';
  END IF;
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO storefront_runtime', current_database());
END;
$guard$;
GRANT USAGE ON SCHEMA public TO storefront_runtime;

REVOKE ALL ON TABLE public."user", public.account, public.session, public.verification,
  public.designs, public.garments, public.materials, public.user_avatars,
  public.orders, public.avatars, public.avatar_sessions FROM storefront_runtime;
GRANT SELECT, INSERT, UPDATE ON TABLE public."user", public.avatar_sessions TO storefront_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.account, public.session, public.verification,
  public.avatars TO storefront_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_avatars TO storefront_runtime;
GRANT SELECT, INSERT ON TABLE public.designs, public.orders TO storefront_runtime;
GRANT SELECT ON TABLE public.garments, public.materials TO storefront_runtime;
REVOKE ALL ON SEQUENCE public.designs_id_seq, public.garments_id_seq, public.materials_id_seq,
  public.user_avatars_id_seq, public.orders_id_seq, public.avatars_id_seq FROM storefront_runtime;
GRANT USAGE ON SEQUENCE public.designs_id_seq, public.user_avatars_id_seq,
  public.orders_id_seq, public.avatars_id_seq TO storefront_runtime;

DO $policies$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['user','account','session','verification','designs','orders','avatars','user_avatars','avatar_sessions','garments','materials']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS storefront_runtime_server ON public.%I', t);
    IF t IN ('garments','materials') THEN
      EXECUTE format('CREATE POLICY storefront_runtime_server ON public.%I FOR SELECT TO storefront_runtime USING (true)', t);
    ELSE
      EXECUTE format('CREATE POLICY storefront_runtime_server ON public.%I FOR ALL TO storefront_runtime USING (true) WITH CHECK (true)', t);
    END IF;
  END LOOP;
END;
$policies$;
COMMIT;
