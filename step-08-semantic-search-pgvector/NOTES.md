https://learn-mcp-step-08.rabiasohail1209.workers.dev/mcp

# Step 08 notes — semantic search with pgvector

## Build and verification notes

- Created separate Step 08 Neon shared, development and enterprise databases, plus a Step 08 D1 auth database and settings KV namespace.
- Added `policy_documents`, line-level `policy_passages`, product descriptions, 1,024-dimensional `vector` columns, cosine HNSW indexes and forced row-level security.
- Added the standard `@cf/baai/bge-m3` Workers AI binding. Local tests use a deterministic hash embedder so the tenant, citation and abstention checks do not depend on a network token.
- Added `search_sales_policy` with a 0.60 similarity threshold and explicit abstention, `find_products`, and admin-only `add_policy_document`.
- The retrieval set contains twelve cases (six per company). The deployed client evidence currently covers one grounded citation and one abstention; the full eval export remains a follow-up.
- The deployed Worker returned `401` on unauthenticated `/mcp` and published the expected protected-resource OAuth metadata. Hyperdrive is the runtime database path; the temporary `DATABASE_URL` binding was removed from the deployed Worker.
- The first client run found a refund passage at similarity `0.77431`, while an unrelated supplier question scored `0.46405`; raising the threshold keeps the grounded answer and rejects the weak match.
- The threshold retest passed in both Claude and ChatGPT: the supplier question returned `abstained: true` with an empty `passages` array. No note, order or policy was changed during the retest.
- The two empty shared-tier demo companies were safely seeded from the operator-only sample data so their catalog can be indexed for the final product-search proof.
- The first product run indexed five rows but returned tied scores because seeded rows retained the generic default description. The seed helper now writes one meaningful sentence per SKU before embedding; existing rows were repaired. ChatGPT initially returned zero because the Bravo Neon seed used a typo in the company ID; the correct D1 company was seeded, and the final ChatGPT run indexed 5 products and returned Rice 5kg first at similarity `0.75159` (limit 3).

| Retrieval measure | Result |
| --- | --- |
| Cases | 12 |
| Found in top three | Refund policy: 1 relevant passage in top three |
| Abstentions | Supplier approval: `abstained: true`, zero passages |
| Threshold | 0.60 |
| Product search | `indexed: 5`; top result `R1 / Rice 5kg` at `0.75159` |

Defence recording: add the link here after recording.

## Reflection

I learned how semantic search combines an embedding model, pgvector distance and citations while tenant RLS remains the final privacy boundary.
The difficult part was keeping inherited migration history intact and proving that a close match from another company can never appear; I fixed it with new numbered migrations and a cross-tenant test.
Next I will learn how MCP Apps can present search citations and abstentions clearly in a generative UI.
