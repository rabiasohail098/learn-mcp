-- Step 08 gets its own connector role. Migration 006 is inherited from Step 07
-- and must remain byte-for-byte unchanged for existing Neon branches.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'stockroom_connector_08') THEN
    CREATE ROLE stockroom_connector_08 LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO stockroom_connector_08;
GRANT SELECT, INSERT, UPDATE ON
  public.customers, public.categories, public.products, public.orders, public.order_items,
  public.tenants, public.company_settings TO stockroom_connector_08;
REVOKE CREATE ON SCHEMA public FROM stockroom_connector_08;
