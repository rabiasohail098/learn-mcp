https://learn-mcp-step-05.rabiasohail1209.workers.dev/mcp

# Step 05 notes - Relational sales data

**Route** FDE Hackathon
**Time spent** To be recorded by the learner.

## What changed

Stockroom answers sales questions for the company selected at sign-in. Better Auth keeps accounts, sessions and memberships in a separate Cloudflare D1 database. A verified token selects the company and D1 checks current membership on each request. Neon Postgres stores sales. The Step 04 notes binding, tools, note resource and prompt stay in Step 04.

The Worker uses Neon's WebSocket-compatible `@neondatabase/serverless` client for the remote database and keeps `pg` for the local embedded-Postgres test cluster through [one database helper](src/postgres.ts). Each request opens a connection with an error listener and timeout, uses a read-only transaction and closes it. Each sales query binds the verified company as `$1`. A month, when present, is `$2`. The model cannot supply SQL, company IDs or user IDs. The metadata tool lists only the five business tables. The existing member directory still requires an admin.

## From a spreadsheet to sales tables

The import is a fictional 2026 price history in PKR. A table describes one kind of record and a row gives one instance. For example, row 1001 in the demo company's `orders` records an order on 5 January. The pair `(org_id, order_id)` identifies it. An item points back to it with a foreign key containing both values. A valid order number in another company cannot satisfy that key.

| Migration | What goes wrong | How this step changes the data |
| --- | --- | --- |
| [001 Flat sales](db/migrations/001_flat.sql) | 25 spreadsheet rows repeat names, email, city, product and price. Four rows pack two products together. | Keep an unchanged source copy in `staging.flat_sales` for comparison. |
| [002 First normal form](db/migrations/002_first_normal_form.sql) | A cell should contain one value. Order 1006 packs two SKUs, names, categories, quantities and prices into parallel lists. | Check list lengths and expand all lists in parallel. The order becomes two rows, 2 teas at 900 and 3 coffees at 450. There are now 29 lines. |
| [003 Second normal form](db/migrations/003_second_normal_form.sql) | Facts must depend on the whole key. Within one company, `ordered_on` depends on the order alone and `product_name` on the SKU alone. | Split the 25 headers and 5 catalog entries from the 29 items. The line key is `(org_id, order_id, sku)`. This import permits one line per SKU in an order. |
| [004 Third normal form](db/migrations/004_third_normal_form.sql) | Facts must not depend transitively on a non-key field. Customer ID determines the name, email and city. Category ID determines the category name. | Store these facts once in 5 customer rows and 2 category rows. Orders reference customers, products reference categories and items join orders to products. |

The catalog starts with the most recent observed price. `order_items.unit_price` preserves the amount actually charged. On order 1001, two packs of tea sold for 850 each. Repricing that order at the current 900 would overstate January revenue by 100. Positive quantities, nonnegative prices and required columns are enforced in SQL. Email and category name are unique within a company.

## Entity relationships

```mermaid
erDiagram
    customers ||--o{ orders : places
    orders ||--|{ order_items : contains
    products ||--o{ order_items : appears_in
    categories ||--o{ products : groups
    customers {
        text org_id PK
        text customer_id PK
        text customer_name
        text email
        text city
    }
    orders {
        text org_id PK,FK
        int order_id PK
        date ordered_on
        text customer_id FK
    }
    order_items {
        text org_id PK,FK
        int order_id PK,FK
        text sku PK,FK
        int quantity
        decimal unit_price
    }
    products {
        text org_id PK,FK
        text sku PK
        text product_name
        text category_id FK
        decimal catalog_price
    }
    categories {
        text org_id PK
        text category_id PK
        text category_name
    }
```

## Three anomalies observed on Neon

1. **Update.** Harbour Foods appears under both Lahore and Karachi. The import takes the latest city, breaking same-day ties by order number. Under this current-city reporting rule the January sale of 1,700 moves to Karachi. Actual shipping history would require an address snapshot on each order.
2. **Insertion.** The source requires both an order ID and SKU. A new customer with no order cannot be recorded there. The customer table permits that.
3. **Deletion.** River Shop has only order 1025. Removing that source row would lose the only record of the customer. Grouping the rows demonstrates this without deleting anything.

| City | Spreadsheet PKR | Current city PKR | Change PKR |
| --- | ---: | ---: | ---: |
| Karachi | 11,060 | 12,760 | +1,700 |
| Lahore | 23,950 | 22,250 | −1,700 |
| All five cities | 73,600 | 73,600 | 0 |

## Running the project

Use Node 24 in this folder. On a new clone, copy `.dev.vars.example` to the ignored `.dev.vars`, generate a fresh local sign-in secret, and use the `dev` branch's `stockroom_reader` connection for `DATABASE_URL`. Only the operator's local migration and seed tasks need an owner connection in `MIGRATION_DATABASE_URL`. Keep that value out of Worker settings. The automated tests create their own PostgreSQL cluster.

- `npm ci`, `npm run db:local` and `npm run typecheck` install the pinned dependencies, initialize local D1 and verify types.
- `npm test` checks the SQL and runs the Cloudflare Vitest suite. `npm run test:stream` checks the local signed-out challenge. `npm run build` bundles the Worker.
- `npm run db:migrate` loads numbered files in order. A transaction and lock protect the history table. Checksums detect edited migrations. An unchanged second run skips the files.
- `npm run db:check` compares the demo company. After verifying the newly signed-in Step 05 company's ID in D1, an operator can use `npm run db:seed -- <company-id>` once. It refuses a company with existing data and never grants an empty company access to the demo tenant.
- `npm run dev` serves `http://127.0.0.1:8787/mcp`. Production uses separate credentials.

## Verification

- Applied `0001_auth.sql` to both local D1 and the separate remote `learn-mcp-step-05-auth` database.
- Created Neon project `stockroom-learn-mcp` with `dev` branched from the empty `step-05`. Applied the four SQL files on `dev`, then on `step-05`. Both reported 25 orders, 29 lines and PKR 73,600. The read-only role read both schemas and had no insert privilege on orders or delete privilege on the source sheet.
- Local PostgreSQL passed the repeat migration, safe seed, key and value constraints, price history, all ten reports, empty company and write rejection checks. All 18 Workers tests passed. Type checking, the build, the HTTP challenge and the deployment dry run passed.
- MCP Inspector CLI 2.18.0 used a temporary local OAuth client to list the four tools, inspect keys, read monthly revenue and compare both designs. December revenue was PKR 10,590.
- Cloudflare published the Worker after the learner set both secrets. An anonymous request and an invalid token each returned a 401 challenge. Both OAuth metadata endpoints returned 200 and advertised the Step 05 origin. The sign-in, company and consent forms returned 200. The first ChatGPT deployment used the remote URL with the `pg` TCP client and could not reach Neon from Workers; switching remote connections to `@neondatabase/serverless` and removing the unsupported `channel_binding=require` option fixed the live connection. The `DATABASE_URL` secret was then re-entered from the Neon `stockroom_reader` connection string without exposing it in the repository.
- The ten fixed queries also ran directly on the `step-05` Neon branch under `stockroom_reader`. These checks used the demo company. The signed-in Step 05 company was then seeded safely and returned 25 orders, 29 lines, 5 customers and PKR 73,600.
- The business queries filter by company in Step 05. Database row-level security and Hyperdrive follow in Step 06.

## Client checks after sign-in and seeding

Use the same fictional data in Claude and ChatGPT. Verify the tool results against these figures from Neon.

| Request | Tool or question | Expected result |
| --- | --- | --- |
| Explain the sales tables and the foreign key from a line to an order. | `describe_schema` | Five tables. Both company and order ID are required. |
| Show monthly revenue for December 2026. | `monthly_revenue` | PKR 10,590 |
| Rank products by units for all of 2026. | `top_products` | Tea 500g, 33 units |
| Which customer spent the most in 2026? | `best_customers` | Garden Mart, PKR 22,250 |
| Why did the spreadsheet show two cities for Harbour Foods? | `compare_designs` | Repeated city data moved PKR 1,700 between cities. |

Claude proof is saved as `claude.png`. The five requested read-only checks passed. Claude also suggested three old Wrangler troubleshooting commands below the result. They were ignored because this project uses the Cloudflare `cf` CLI.

ChatGPT's five read-only checks also passed after the connection fix: `describe_schema`, December 2026 `monthly_revenue`, `top_products`, `best_customers` and `compare_designs`. The report returned PKR 10,590 for December, Tea 500g as the unit leader, Garden Mart as the highest-spending customer and the Harbour Foods Karachi/Lahore normalization difference. No rows were created, modified or deleted. The browser URL and taskbar were removed with lossless crops; `chatgpt.png` is the final 5/5 scorecard and the supporting `chatgpt-*.png` files preserve the detailed proof screens.

## Reflection

I learned how normalized Neon tables and fixed read-only MCP reports turn sales data into reliable answers.
The hardest part was making the Worker reach Neon safely; I solved it by switching to the serverless driver and removing the unsupported channel-binding option.
Next I will learn how Hyperdrive pooling and row-level security protect production queries for multiple companies.
