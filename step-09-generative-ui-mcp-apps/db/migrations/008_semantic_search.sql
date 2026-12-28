CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT 'General Stockroom product.';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_embedding vector(1024);

UPDATE public.products SET description = CASE sku
  WHEN 'T1' THEN 'Tea 500g black tea for everyday retail orders.'
  WHEN 'R1' THEN 'Rice 5kg packaged rice for grocery customers.'
  WHEN 'C1' THEN 'Coffee 100g ground coffee for cafe and retail customers.'
  WHEN 'S1' THEN 'Sugar 1kg refined sugar for grocery replenishment.'
  WHEN 'H1' THEN 'Honey 250g natural honey for premium retail orders.'
  ELSE description
END;

CREATE TABLE IF NOT EXISTS public.policy_documents (
  org_id text NOT NULL,
  document_id text NOT NULL,
  title text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, document_id)
);

CREATE TABLE IF NOT EXISTS public.policy_passages (
  org_id text NOT NULL,
  document_id text NOT NULL,
  line integer NOT NULL CHECK (line > 0),
  content text NOT NULL CHECK (length(content) BETWEEN 1 AND 2000),
  embedding vector(1024) NOT NULL,
  PRIMARY KEY (org_id, document_id, line),
  FOREIGN KEY (org_id, document_id) REFERENCES public.policy_documents(org_id, document_id) ON DELETE CASCADE
);

ALTER TABLE public.policy_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.policy_documents FORCE ROW LEVEL SECURITY;
ALTER TABLE public.policy_passages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.policy_passages FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS stockroom_policy_documents_tenant ON public.policy_documents;
DROP POLICY IF EXISTS stockroom_policy_passages_tenant ON public.policy_passages;
CREATE POLICY stockroom_policy_documents_tenant ON public.policy_documents FOR ALL TO PUBLIC
  USING (org_id = current_setting('app.tenant_id', true))
  WITH CHECK (org_id = current_setting('app.tenant_id', true));
CREATE POLICY stockroom_policy_passages_tenant ON public.policy_passages FOR ALL TO PUBLIC
  USING (org_id = current_setting('app.tenant_id', true))
  WITH CHECK (org_id = current_setting('app.tenant_id', true));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.policy_documents, public.policy_passages TO stockroom_connector_08;
GRANT UPDATE (description, description_embedding) ON public.products TO stockroom_connector_08;

CREATE INDEX IF NOT EXISTS policy_passages_embedding_hnsw
  ON public.policy_passages USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS products_description_embedding_hnsw
  ON public.products USING hnsw (description_embedding vector_cosine_ops)
  WHERE description_embedding IS NOT NULL;
