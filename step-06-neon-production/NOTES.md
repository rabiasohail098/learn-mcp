https://learn-mcp-step-06.rabiasohail1209.workers.dev/mcp

# Step 06 notes - Production data tools on Neon

## What changed

- Copied Step 05 source/config into this folder without copying README, secrets, local state or proof images.
- Created the Cloudflare Worker `learn-mcp-step-06` and its separate D1 auth database `learn-mcp-step-06-auth`.
- Created Neon production branch `step-06` from Step 05 and development branch `dev-step-06` from it.
- Added `list_orders` with date, customer and product filters plus cursor pagination.
- Added `get_sales_summary` grouped by month, product or customer.
- Added `create_order`; validation, current product prices and order lines are committed in one transaction.
- Added migration `005_production_security.sql`. It creates `stockroom_connector_06` with `NOBYPASSRLS`, grants only business-table read/write access, denies schema changes and TRUNCATE, and forces tenant policies on all five business tables.
- Tenant context is set with parameterized `set_config(..., true)` inside each transaction. The Worker uses a temporary `DATABASE_URL` for local/testing and falls back to Hyperdrive after that secret is removed from the deployed Worker.

## Verification so far

- Neon migration 005 applied to the `step-06` branch and recorded in `schema_migrations`.
- Local PostgreSQL verification passed: fresh/repeat migrations, seed, constraints, reports, RLS role checks, order paging, summary grouping and atomic order creation.
- MCP/Vitest suite: 19 tests passed. TypeScript typecheck and Cloudflare production build passed.
- Hyperdrive request is prepared in the ignored `hyperdrive.json` file with query caching disabled. The password placeholder must be replaced only by the learner in their own terminal.
- Hyperdrive `87ccced0dce946f59a9774f416e567f8` was created with caching disabled and bound to the Worker. A temporary deployment `DATABASE_URL` was removed afterwards, so production now falls back to Hyperdrive.
- D1 migration was applied remotely. The deployed `/mcp` endpoint returned the expected 401 challenge when called without authorization.
- The production client distinguishes direct `.neon.tech` URLs from Hyperdrive's pooled endpoint: Neon uses its Workers WebSocket client, while Hyperdrive uses `pg`. After this fix, the final deployment returned the same expected 401 auth challenge with `DATABASE_URL` removed.
- After the Step 06 OAuth sign-in, the new company was seeded on the production branch with the fictional sales dataset: 25 orders, 29 order lines and 5 customers. No other company's rows were changed.

## Client verification

- Claude passed both `list_orders` pages, the December summary and one confirmed `create_order` for customer `C1` and SKU `T1` (order `1026`, total PKR 1,800).
- ChatGPT passed the same two-page cursor flow and December summary, then one confirmed `create_order` (order `1027`, total PKR 1,800). The final report showed all four requested checks as PASS.
- The live company now has 27 orders, 31 order lines and 5 customers. The two writes were the requested one-per-client checks; no unrelated records were changed or deleted. Cropped evidence is in `claude.png`, `chatgpt.png` and the supporting `chatgpt-*.png` files.

## Reflection

I learned how Hyperdrive, transactions and tenant policies make a stateless Worker safer for production database traffic.
The hardest part was keeping the pooled connection's tenant setting scoped to one transaction while adding a write path; the `forTenant` helper and RLS tests made that boundary explicit.
Next I will learn how to prove the same isolation through both Claude and ChatGPT connectors and how the later multi-tenant router selects the right database.
