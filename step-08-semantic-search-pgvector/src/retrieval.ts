import { z } from "zod";
import type { Client } from "./postgres.ts";
import { splitPolicy, vectorLiteral, EMBEDDING_DIMENSIONS } from "./embeddings.ts";

export const searchPolicyInput = z.strictObject({ question: z.string().trim().min(1).max(1000), limit: z.number().int().min(1).max(5).optional() });
export const findProductsInput = z.strictObject({ query: z.string().trim().min(1).max(1000), limit: z.number().int().min(1).max(5).optional() });
export const policyDocumentInput = z.strictObject({
  documentId: z.string().regex(/^[a-z0-9][a-z0-9_-]{1,127}$/),
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(20000),
});

export const policySearchOutput = z.object({
  question: z.string(), abstained: z.boolean(), passages: z.array(z.object({ documentId: z.string(), line: z.number(), content: z.string(), similarity: z.string() })),
});
export const productSearchOutput = z.object({
  query: z.string(), products: z.array(z.object({ sku: z.string(), productName: z.string(), description: z.string(), similarity: z.string() })),
});
export const policyDocumentOutput = z.object({ documentId: z.string(), title: z.string(), passageCount: z.number() });
export const indexProductsOutput = z.object({ indexed: z.number() });
export const POLICY_SIMILARITY_THRESHOLD = 0.60;

export async function searchPolicy(db: Client, orgId: string, embedding: number[], question: string, limit = 3) {
  const rows = (await db.query(`SELECT document_id AS "documentId", line, content,
      (1 - (embedding <=> $2::vector))::numeric(8,5)::text AS similarity
    FROM public.policy_passages WHERE org_id=$1 AND embedding IS NOT NULL
    ORDER BY embedding <=> $2::vector LIMIT $3`, [orgId, vectorLiteral(embedding), limit])).rows as Array<{documentId:string; line:number; content:string; similarity:string}>;
  const passages = rows.filter(row => Number(row.similarity) >= POLICY_SIMILARITY_THRESHOLD);
  return { question, abstained: passages.length === 0, passages };
}

export async function findProducts(db: Client, orgId: string, embedding: number[], query: string, limit = 3) {
  const rows = (await db.query(`SELECT sku, product_name AS "productName", description,
      (1 - (description_embedding <=> $2::vector))::numeric(8,5)::text AS similarity
    FROM public.products WHERE org_id=$1 AND description_embedding IS NOT NULL
    ORDER BY description_embedding <=> $2::vector LIMIT $3`, [orgId, vectorLiteral(embedding), limit])).rows as Array<{sku:string; productName:string; description:string; similarity:string}>;
  return { query, products: rows };
}

export async function addPolicyDocument(db: Client, orgId: string, input: z.infer<typeof policyDocumentInput>, embeddings: number[][]) {
  const passages = splitPolicy(input.content);
  if (!passages.length || passages.length !== embeddings.length || embeddings.some(vector => vector.length !== EMBEDDING_DIMENSIONS)) throw new Error("Policy content could not be embedded.");
  await db.query("DELETE FROM public.policy_documents WHERE org_id=$1 AND document_id=$2", [orgId, input.documentId]);
  await db.query("INSERT INTO public.policy_documents (org_id,document_id,title) VALUES ($1,$2,$3)", [orgId, input.documentId, input.title]);
  for (const [index, passage] of passages.entries()) {
    await db.query("INSERT INTO public.policy_passages (org_id,document_id,line,content,embedding) VALUES ($1,$2,$3,$4,$5::vector)", [orgId, input.documentId, passage.line, passage.content, vectorLiteral(embeddings[index])]);
  }
  return { documentId: input.documentId, title: input.title, passageCount: passages.length };
}

export async function indexProducts(db: Client, orgId: string, products: Array<{ sku: string; embedding: number[] }>) {
  for (const product of products) {
    await db.query("UPDATE public.products SET description_embedding=$1::vector WHERE org_id=$2 AND sku=$3", [vectorLiteral(product.embedding), orgId, product.sku]);
  }
  return { indexed: products.length };
}
