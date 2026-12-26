import { Client as NeonClient } from "@neondatabase/serverless";
import { Client as PgClient } from "pg";

// Cloudflare Workers cannot use pg's direct TCP socket. Keep pg for the local
// embedded-Postgres test cluster, and use Neon's WebSocket-compatible client for
// a remote URL. Both clients expose the node-postgres Client API used below.
type Client = PgClient;

function isLocalDatabase(url: string) {
  const hostname = new URL(url).hostname;
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function createClient(url: string) {
  // Neon connection strings copied from the console may include
  // `channel_binding=require`, which the Workers WebSocket driver does not
  // negotiate. Keep the rest of the connection options intact.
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
    application_name: "learn-mcp-step-05",
  };
  return (isLocalDatabase(url) ? new PgClient(options) : new NeonClient(options)) as unknown as Client;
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

export async function readSales<T>(url: string, orgId: string, work: (db: Client, org: string) => Promise<T>) {
  return withDatabase(url, async db => {
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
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
