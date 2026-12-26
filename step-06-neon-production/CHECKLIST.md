# Step 06 - Production data tools

- [x] Step 06 README, AGENTS.md aur Hyperdrive guidance parhe.
- [x] Step 05 ka source/config safely copy kiya; README, secrets, notes aur proof files copy nahi kiye.
- [x] Worker, D1 auth database aur compatibility date ko Step 06 ke liye rename kiya.
- [x] Naya Cloudflare D1 `learn-mcp-step-06-auth` banaya.
- [x] Neon production branch `step-06` aur development branch `dev-step-06` banaye.
- [x] `list_orders` filters aur cursor pagination add ki.
- [x] `get_sales_summary` month/product/customer grouping add ki.
- [x] `create_order` strict validation, current-price copy aur atomic transaction ke sath add ki.
- [x] Har business table par ENABLE/FORCE RLS, USING/WITH CHECK policies add ki.
- [x] `stockroom_connector_06` role ko NOBYPASSRLS, no schema-change aur no TRUNCATE privilege ke sath add kiya.
- [x] Local PostgreSQL, repeat migration, RLS/privilege assertions aur MCP tests pass: 19 tests.
- [x] TypeScript typecheck aur production build pass.
- [x] Connector role password set, Hyperdrive config created with caching disabled, and ID bound.
- [x] Remote D1 auth migration applied, Worker deployed, temporary DATABASE_URL removed, and unauthenticated `/mcp` challenge verified.
- [x] Signed-in Step 06 company seeded with the fictional dataset: 25 orders, 29 order lines and 5 customers.
- [x] Claude aur ChatGPT mein paging, summary aur create-order test pass kiye aur cropped proof (`claude.png`, `chatgpt.png` plus supporting screenshots) add kiye.
- [x] NOTES.md mein 3-line reflection review ki.
- [ ] GitHub Desktop se Step 06 commit, `step-06-done` tag aur push karna.
