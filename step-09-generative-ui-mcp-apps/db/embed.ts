import { embedTexts, splitPolicy, vectorLiteral } from "../src/embeddings.ts";
import { withDatabase } from "../src/postgres.ts";

const databaseUrl = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const token = process.env.WORKERS_AI_API_TOKEN;
if (!databaseUrl || !accountId || !token) throw new Error("Set DATABASE_URL, CLOUDFLARE_ACCOUNT_ID and WORKERS_AI_API_TOKEN in the ignored environment file.");

const service = {
  async run(model: string, input: { text: string[] }) {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(input),
    });
    if (!response.ok) throw new Error(`Workers AI embedding request failed (${response.status}).`);
    const payload = await response.json() as { result?: unknown };
    return payload.result;
  },
};

const policy = [
  ["returns", "Returns policy", "Customers may request a refund within seven days of delivery.\nDamaged goods must be reported with a photo within 48 hours.\nApproved refunds are returned to the original payment method."],
  ["discounts", "Discount policy", "Wholesale orders over PKR 100,000 may receive an admin-approved discount.\nNew customer discounts require written approval from a company admin."],
  ["shipping", "Shipping policy", "Orders received before 14:00 ship on the next business day.\nSame-day delivery is available only in Karachi."],
  ["catalog", "Catalog policy", "Catalog prices are shown in PKR and may change without notice.\nOut-of-stock items cannot be added to a new order.\nSeasonal products are marked in the catalog description."],
] as const;

await withDatabase(databaseUrl, async db => {
  const products = (await db.query("SELECT DISTINCT org_id,sku,description FROM public.products WHERE description IS NOT NULL ORDER BY org_id,sku")).rows as Array<{org_id:string;sku:string;description:string}>;
  const productVectors = await embedTexts(service, products.map(product => product.description));
  for (const [index, product] of products.entries()) {
    await db.query("UPDATE public.products SET description_embedding=$1::vector WHERE org_id=$2 AND sku=$3", [vectorLiteral(productVectors[index]), product.org_id, product.sku]);
  }
  const orgIds = (process.env.POLICY_ORG_IDS ?? "").split(",").map(value => value.trim()).filter(Boolean);
  for (const orgId of orgIds) {
    for (const [documentId, title, content] of policy) {
      const passages = splitPolicy(content);
      const vectors = await embedTexts(service, passages.map(passage => passage.content));
      await db.query("BEGIN");
      try {
        await db.query("SELECT set_config('app.tenant_id',$1,true)", [orgId]);
        await db.query("DELETE FROM public.policy_documents WHERE org_id=$1 AND document_id=$2", [orgId, documentId]);
        await db.query("INSERT INTO public.policy_documents (org_id,document_id,title) VALUES ($1,$2,$3)", [orgId, documentId, title]);
        for (const [index, passage] of passages.entries()) {
          await db.query("INSERT INTO public.policy_passages (org_id,document_id,line,content,embedding) VALUES ($1,$2,$3,$4,$5::vector)", [orgId, documentId, passage.line, passage.content, vectorLiteral(vectors[index])]);
        }
        await db.query("COMMIT");
      } catch (error) {
        await db.query("ROLLBACK");
        throw error;
      }
    }
  }
  console.log(`Embedded ${products.length} product descriptions and ${orgIds.length * policy.length} policy documents.`);
});
