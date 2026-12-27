# Step 07 tenancy decision

## Isolation models considered

| Model | Isolation | Cost and operations | Decision |
| --- | --- | --- | --- |
| Shared tables with row-level security | Every business row carries `org_id`; PostgreSQL policies enforce the transaction tenant even if a query is wrong. | Lowest cost and one migration path, but a noisy neighbour and a policy mistake require careful tests. | Default for Stockroom companies. |
| Schema per company | Each company gets a PostgreSQL schema. | Stronger naming separation, but every migration and catalog operation is repeated for every company. | Not chosen for the default tier. |
| Dedicated Neon database | A company has its own database and Hyperdrive route. | Best compliance, backup and noisy-neighbour boundary; higher cost and migrations must run everywhere. | Enterprise tier only. |

## Stockroom's choice

The verified request resolves one `{ orgId, userId, role, tier }` context. Shared companies use the shared Hyperdrive transaction with `set_config('app.tenant_id', ...)` and forced RLS. Enterprise companies use a dedicated Hyperdrive binding, while the tools remain unaware of the routing decision. `tenantKey(ctx, ...)` scopes KV keys and future Durable Object names as `org:<orgId>:...`; `TenantEnvelope` carries the company, user and request ID for later background work.

Membership and role are read from D1 on every request, so removal or demotion takes effect on the next call. A connector token cannot switch companies and no tool accepts an `orgId` or `userId` input. An admin can create a pending invitation or remove another member; the organization-plugin browser flow must still be used by a verified invitee to accept an invitation, and this server sends no email.

## Company data paths

- D1 holds sign-in, organization membership, the tenant tier/binding registry and pending invitations.
- Neon holds tenant-scoped sales tables and company settings under RLS; `company_settings` is cached in KV only under `org:<orgId>:settings`.
- Every sales tool receives the single request context. Resources, prompts, logs and future queues/workflows must carry the same tenant envelope and must never trust a company ID supplied by a model.
- The shared connector role has only business-table data privileges, cannot bypass RLS, cannot change the schema and cannot truncate tables.

## Verification

- The local PostgreSQL suite passed fresh and repeat migrations, RLS policies, the non-bypass connector role, constraints, reports and read-only transactions.
- The MCP/Vitest suite passed **21 tests in 3 files**, including tenant-derived key/binding isolation and rejection of unsafe key parts.
- The remote D1 auth and tenancy migrations were applied to the Step 07 database. The shared and dedicated Step 07 Neon branches have the numbered migrations and tenant/settings tables.
- Client screenshots and the cross-company Claude/ChatGPT checks remain learner evidence to collect after deployment and sign-in.
