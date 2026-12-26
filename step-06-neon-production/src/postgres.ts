import { Client as NeonClient } from "@neondatabase/serverless";
import { Client as PgClient } from "pg";

// Direct Neon URLs use Neon's Workers-compatible client. Hyperdrive's pooled
// endpoint and the local test cluster use pg; both expose the same API below.
export type Client = PgClient;

function isLocalDatabase(url: string) {
  const hostname = new URL(url).hostname;
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function isNeonDatabase(url: string) {
  return new URL(url).hostname.endsWith(".neon.tech");
}

function createClient(url: string) {
  // Neon connection strings copied from the console may include
  // `channel_binding=require`, which the Workers WebSocket driver does not
  // negotiate. Keep the rest of the connection options intact.
  const useNeonDriver = isNeonDatabase(url);
  const connectionString = isLocalDatabase(url)
    ? url
    : (() => {
        const parsed = new URL(url);
        parsed.searchParams.delete("channel_binding");
        return parsed.toString();
      })();
  const options = {
    connectionString,
    connectionTimeoutMillis: 8000,
    query_timeout: 15000,
    application_name: "learn-mcp-step-06",
  };
  // Hyperdrive exposes a pooled Postgres endpoint, so use pg for it. Direct
  // Neon URLs use Neon's Workers-compatible WebSocket client instead.
  return (useNeonDriver ? new NeonClient(options) : new PgClient(options)) as unknown as Client;
}

// Each request owns one connection. Never log a URL, a query or a customer row.
export async function withDatabase<T>(url: string, work: (db: Client) => Promise<T>) {
  if (!url) throw new Error("Missing database configuration");
  const db = createClient(url);
  let closing = false;
  db.on("error", () => {
    // workerd can signal a closed socket during an intentional end().
    if (!closing) console.warn("PostgreSQL connection interrupted.");
  });
  try {
    await db.connect();
    return await work(db);
  } finally {
    closing = true;
    await db.end();
  }
}

export async function forTenant<T>(
  url: string,
  orgId: string,
  work: (db: Client, org: string) => Promise<T>,
  readOnly = true,
) {
  return withDatabase(url, async db => {
    await db.query(readOnly ? "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY" : "BEGIN ISOLATION LEVEL REPEATABLE READ");
    try {
      await db.query("SELECT set_config('app.tenant_id', $1, true)", [orgId]);
      const result = await work(db, orgId);
      await db.query("COMMIT");
      return result;
    } catch (error) {
      await db.query("ROLLBACK").catch(() => {});
      throw error;
    }
  });
}

export const readSales = <T>(url: string, orgId: string, work: (db: Client, org: string) => Promise<T>) =>
  forTenant(url, orgId, work, true);

export const writeSales = <T>(url: string, orgId: string, work: (db: Client, org: string) => Promise<T>) =>
  forTenant(url, orgId, work, false);
