import { withDatabase } from "../src/postgres.ts";
import { migrate, seed } from "./tasks.ts";
import { compareDesigns } from "../src/reports.ts";

const [, , action, org] = process.argv;
const url = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
const allUrls = process.env.MIGRATION_DATABASE_URLS ? JSON.parse(process.env.MIGRATION_DATABASE_URLS) as string[] : [];
if (action === "migrate-all") {
  if (!allUrls.length) throw new Error("Set MIGRATION_DATABASE_URLS to a JSON array of tenant database URLs.");
  for (const target of allUrls) {
    await withDatabase(target, async db => {
      const applied = await migrate(db);
      console.log(applied.length ? `Applied ${applied.length} migration(s).` : "Already up to date.");
    });
  }
  process.exit(0);
}
if (!url) throw new Error("Set the database connection in the ignored .dev.vars file.");
try {
  await withDatabase(url, async db => {
    if (action === "migrate") {
      const applied = await migrate(db);
      console.log(applied.length ? applied.join("\n") : "Already up to date.");
    } else if (action === "seed" && org) {
      await seed(db, org);
      console.log("Copied demo sales to the empty company.");
    } else if (action === "check") {
      await db.query("BEGIN");
      await db.query("SELECT set_config('app.tenant_id', $1, true)", [org || "demo"]);
      console.log(await compareDesigns(db, org || "demo"));
      await db.query("COMMIT");
    } else throw new Error("Use migrate, check or seed with a verified company ID.");
  });
} catch (error) {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  console.error("Database task failed.", /^[A-Z0-9_]+$/.test(code) ? code : "",
    "Check connection, permissions, migration history and whether the seed target is empty.");
  process.exitCode = 1;
}
