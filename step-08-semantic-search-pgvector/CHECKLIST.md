# Step 08 checklist

- [x] Copied only Step 07 source/config files; kept this README unchanged.
- [x] Created the Step 08 D1 auth database and settings KV namespace.
- [x] Created separate Step 08 shared and development Neon branches.
- [x] Added pgvector policy passages, product descriptions, HNSW indexes and forced tenant RLS.
- [x] Added the `bge-m3` Workers AI binding and deterministic test embedder.
- [x] Added `search_sales_policy`, `find_products`, admin-only `add_policy_document` and `index_products` tools.
- [x] Added a twelve-case retrieval evaluation set and tenant-isolation test.
- [x] Chose and documented a `0.60` policy abstention threshold after the deployed relevance check.
- [x] Applied all eight migrations to the shared, development and enterprise databases.
- [x] Create both Hyperdrive configs, disable caching and put their IDs in `cloudflare.config.ts`.
- [x] Run typecheck, tests and retrieval evaluation after Hyperdrive IDs are set.
- [x] Deploy and verify the protected `/mcp` endpoint and OAuth discovery.
- [x] It works in Claude (policy citation and abstention retest captured).
- [x] It works in ChatGPT (policy citation and abstention retest captured).
- [x] Seeded-company `index_products` and `find_products` result captured in Claude and ChatGPT (`indexed: 5`; `R1 / Rice 5kg` ranked first; see `chatgpt-products.png` and `chatgpt-products-summary.png`).
- [x] Add cropped `claude.png` and `chatgpt.png` showing an abstention; the refund citation is recorded from the first client run.
- [ ] Add the defence link and live URL to `NOTES.md`.
- [ ] Fork is synced, commit is reviewed, tag `step-08-done` is created and pushed in GitHub Desktop.

## Reflection

- I learned how pgvector, Workers AI embeddings and forced tenant RLS work together to keep semantic search useful and private.
- The hardest part was preserving the inherited migration checksums while adding a new connector role; I solved it by restoring Step 07's migration and adding numbered Step 08 migrations.
- Next I will learn how to design the Step 09 MCP App widget so search evidence is easy for a client to inspect.
