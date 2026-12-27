# Step 07 - Multi-tenancy

- [x] Step 06 source/config copied without README, NOTES, secrets, local state or build output.
- [x] Worker, compatibility date and D1 auth database renamed for Step 07.
- [x] Step 07 Neon production/dev branches created; shared and dedicated tenant databases prepared.
- [x] Shared and enterprise Hyperdrive configs created with caching disabled.
- [x] Tenant context, membership/role re-check and shared/dedicated router added.
- [x] Tenant-scoped KV/object helpers, company settings and admin membership tools added.
- [x] Forced RLS, tenant/settings tables and least-privilege `stockroom_connector_07` migration applied.
- [x] Remote D1 auth/tenant migration applied.
- [x] Local PostgreSQL and MCP/Vitest checks passed: 21 tests in 3 files.
- [x] TypeScript typecheck and Cloudflare production build passed.
- [x] Deploy Worker, remove the temporary database secret and verify the unauthenticated `/mcp` challenge.
- [x] Connect Step 07 in Claude and ChatGPT with two separate companies/users; supplied read-only runs passed 4/4 calls in each client.
- [x] Add cropped `claude.png` and `chatgpt.png` plus supporting client proof screenshots with browser URL bars removed.
- [x] Capture client screenshots of an explicit cross-company `orgId` argument being refused in Claude and ChatGPT.
- [x] Add the final client results and three-line reflection to `NOTES.md`.
- [ ] GitHub Desktop: commit, create tag `step-07-done`, push origin, and sync fork.
