https://learn-mcp-step-07.rabiasohail1209.workers.dev/mcp

# Step 07 notes - Multi-tenancy

## What changed

- Copied Step 06 into its own folder and created separate Step 07 Cloudflare, D1, KV and Neon resources.
- Added one verified tenant context per request: company, user, role and tier are re-checked from D1 membership data.
- Added a tenant router: shared companies use RLS on the shared Hyperdrive database, while enterprise companies route to a dedicated Neon database.
- Added tenant-scoped settings, company listing, admin invitations/removal and settings caching under an `org:<orgId>:` key.
- Added forced RLS and the least-privilege `stockroom_connector_07` role; no tool accepts a company or user ID as input.

## Verification so far

- Local PostgreSQL migration, RLS, privilege and report checks passed.
- MCP/Vitest suite passed **21 tests in 3 files**.
- Remote D1 migrations and Step 07 Neon migrations were applied successfully to the shared and dedicated paths.
- Worker deployed at the URL above; the temporary `DATABASE_URL` was removed so production uses Hyperdrive, and unauthenticated `/mcp` returned the expected 401 challenge.
- Claude and ChatGPT each completed the four read-only checks (`list_my_companies`, `get_company_settings`, `describe_schema`, `list_orders`) successfully for separate signed-in workspaces. Cropped proof is in `claude.png`, `chatgpt.png` and the supporting `*-settings.png`, `*-schema.png`, `*-orders.png` files.
- After those checks, the fictional sales dataset was seeded separately for both verified workspaces on the shared RLS branch; the final client runs returned non-empty tenant-specific rows and rejected the attempted `orgId` override.

## Client verification

- Claude (Bravo workspace) returned two tenant-scoped orders and rejected an attempted `orgId` override with `Unrecognized key: "orgId"`.
- ChatGPT (Alice workspace) returned two tenant-scoped orders and reported 3/3 checks passed: company retrieval, normal order retrieval and unauthorized extra-argument rejection.
- Both clients confirmed that no data was created, modified or deleted. Final cropped evidence is in `claude.png`, `claude-final.png`, `chatgpt.png` and the supporting validation images.

## Reflection

I learned how one verified tenant context can route both shared RLS data and a dedicated enterprise database without changing tool code.
The hardest part was keeping D1 membership, Neon policies and KV keys aligned; focused tenant helpers and negative tests made the boundary explicit.
Next I will learn how to prove the same isolation with two signed-in companies in Claude and ChatGPT.
