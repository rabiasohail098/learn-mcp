import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { URL } from "node:url";
import type { Client } from "pg";

const folder = new URL("./migrations/", import.meta.url);

async function atomic<T>(db: Client, action: () => Promise<T>) {
  await db.query("BEGIN");
  try {
    // Keep simultaneous CLI runs from applying or seeding the same data twice.
    await db.query("SELECT pg_advisory_xact_lock(5052026)");
    const result = await action();
    await db.query("COMMIT");
    return result;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

export async function migrate(db: Client) {
  const files = (await readdir(folder)).filter(f => f.endsWith(".sql")).sort();
  if (!files.length || files.some((f, i) => !/^\d{3}_[a-z0-9_]+\.sql$/.test(f) || Number(f.slice(0,3)) !== i+1)) {
    throw new Error("Expected consecutive numbered SQL files starting at 001.");
  }
  return atomic(db, async () => {
    await db.query(`CREATE TABLE IF NOT EXISTS public.schema_migrations (
  filename text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
)`);
    const history = (await db.query("SELECT filename, checksum FROM public.schema_migrations ORDER BY filename")).rows;
    if (history.length > files.length) throw new Error("Missing migration files.");
    const applied = [];
    for (const [index, file] of files.entries()) {
      const sql = (await readFile(new URL(file, folder), "utf8")).replaceAll("\r\n", "\n");
      const checksum = createHash("sha256").update(sql).digest("hex");
      if (history[index]) {
        if (history[index].filename !== file || history[index].checksum !== checksum) {
          throw new Error("Applied migration changed. Add a new file instead.");
        }
        continue;
      }
      await db.query(sql);
      await db.query("INSERT INTO public.schema_migrations (filename,checksum) VALUES ($1,$2)", [file,checksum]);
      applied.push(file);
    }
    return applied;
  });
}

// Only the operator can seed a company. Never mix demo rows with existing sales.
const copies = [
  ["staging.flat_sales", "source_row,order_id,ordered_on,customer_id,customer_name,email,city,sku,product_name,category_id,category_name,quantity,unit_price"],
  ["public.customers", "customer_id,customer_name,email,city"],
  ["public.categories", "category_id,category_name"],
  ["public.products", "sku,product_name,category_id,catalog_price"],
  ["public.orders", "order_id,ordered_on,customer_id"],
  ["public.order_items", "order_id,sku,quantity,unit_price"],
] as const;

export async function seed(db: Client, orgId: string) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(orgId) || orgId === "demo") throw new Error("Check the target company.");
  return atomic(db, async () => {
    await db.query("SELECT set_config('app.tenant_id', $1, true)", [orgId]);
    for (const [table] of copies) {
      const found = await db.query(`SELECT 1 FROM ${table} WHERE org_id=$1 LIMIT 1`, [orgId]);
      if (found.rowCount) throw new Error("Company already contains data. Nothing added.");
    }
    for (const [table, fields] of copies) {
      const result = await db.query(
        `INSERT INTO ${table} (org_id,${fields}) SELECT $1,${fields} FROM ${table} WHERE org_id='demo'`, [orgId]);
      if (!result.rowCount) throw new Error("Missing sample data.");
    }
  });
}
