-- Tenant routing and per-company settings. Business rows remain shared by default;
-- enterprise tenants can be mapped to the dedicated Hyperdrive binding.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'stockroom_connector_07') THEN
    CREATE ROLE stockroom_connector_07 LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
  END IF;
END $$;
GRANT USAGE ON SCHEMA public TO stockroom_connector_07;
GRANT SELECT, INSERT, UPDATE ON public.customers, public.categories, public.products,
  public.orders, public.order_items TO stockroom_connector_07;
REVOKE CREATE ON SCHEMA public FROM stockroom_connector_07;

CREATE TABLE IF NOT EXISTS public.tenants (
  org_id text PRIMARY KEY,
  tier text NOT NULL CHECK (tier IN ('shared','enterprise')),
  database_binding text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.company_settings (
  org_id text PRIMARY KEY REFERENCES public.tenants(org_id) ON DELETE CASCADE,
  currency text NOT NULL DEFAULT 'PKR' CHECK (currency ~ '^[A-Z]{3}$'),
  fiscal_year_start integer NOT NULL DEFAULT 1 CHECK (fiscal_year_start BETWEEN 1 AND 12),
  sales_threshold numeric(18,2) NOT NULL DEFAULT 100000.00 CHECK (sales_threshold >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.tenants (org_id,tier,database_binding)
SELECT DISTINCT org_id,'shared','HYPERDRIVE' FROM public.customers
ON CONFLICT (org_id) DO NOTHING;
INSERT INTO public.company_settings (org_id)
SELECT org_id FROM public.tenants ON CONFLICT (org_id) DO NOTHING;

ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants FORCE ROW LEVEL SECURITY;
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_settings FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS stockroom_tenant_isolation ON public.tenants;
DROP POLICY IF EXISTS stockroom_tenant_isolation ON public.company_settings;
CREATE POLICY stockroom_tenant_isolation ON public.tenants FOR ALL TO PUBLIC
  USING (org_id = current_setting('app.tenant_id', true))
  WITH CHECK (org_id = current_setting('app.tenant_id', true));
CREATE POLICY stockroom_tenant_isolation ON public.company_settings FOR ALL TO PUBLIC
  USING (org_id = current_setting('app.tenant_id', true))
  WITH CHECK (org_id = current_setting('app.tenant_id', true));

GRANT SELECT, INSERT, UPDATE ON public.tenants, public.company_settings TO stockroom_connector_07;
