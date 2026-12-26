-- Production guardrails. The owner runs migrations; the Worker uses this
-- separate connector role after its password is set outside the repository.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'stockroom_connector_06') THEN
    CREATE ROLE stockroom_connector_06 LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO stockroom_connector_06;
GRANT SELECT, INSERT, UPDATE ON public.customers, public.categories, public.products,
  public.orders, public.order_items TO stockroom_connector_06;
REVOKE ALL ON SCHEMA staging FROM stockroom_connector_06;
REVOKE ALL ON ALL TABLES IN SCHEMA staging FROM stockroom_connector_06;
REVOKE CREATE ON SCHEMA public FROM stockroom_connector_06;
REVOKE TRUNCATE ON public.customers, public.categories, public.products,
  public.orders, public.order_items FROM stockroom_connector_06;

DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['customers','categories','products','orders','order_items'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS stockroom_tenant_isolation ON public.%I', table_name);
    EXECUTE format(
      'CREATE POLICY stockroom_tenant_isolation ON public.%I FOR ALL TO PUBLIC USING (org_id = current_setting(''app.tenant_id'', true)) WITH CHECK (org_id = current_setting(''app.tenant_id'', true))',
      table_name
    );
  END LOOP;
END $$;
