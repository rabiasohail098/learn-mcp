// Only ever run against a cluster started by this process, even with a live .dev.vars.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, realpath, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import { migrate, seed } from "../db/tasks.ts";
import { withDatabase, readSales } from "../src/postgres.ts";
import { compareDesigns, describe, report, question } from "../src/reports.ts";
import { embedTexts, vectorLiteral } from "../src/embeddings.ts";

const listener = createServer();
const port = await new Promise<number>((resolve, reject) => {
  listener.on("error", reject).listen(0, "127.0.0.1", () => {
    const address = listener.address();
    if (!address || typeof address === "string") throw new Error("No TCP port");
    listener.close(() => resolve(address.port));
  });
});
const password = randomBytes(32).toString("hex");
const temp = await realpath(tmpdir());
const databaseDir = await mkdtemp(join(temp, "stockroom-08-"));
const cluster = new EmbeddedPostgres({
  databaseDir, persistent: true,
  port, user: "postgres", password, authMethod: "scram-sha-256",
  postgresFlags: ["-h", "127.0.0.1"], initdbFlags: ["--no-locale", "--encoding=UTF8"],
  autoRehydrateSymlinks: true, onLog: () => {},
});
const url = `postgresql://postgres:${password}@127.0.0.1:${port}/postgres`;
try {
  await cluster.initialise();
  await cluster.start();
  await withDatabase(url, async db => {
    assert.equal((await migrate(db)).length, 8);
    assert.deepEqual(await migrate(db), []);
    await seed(db, "acme");
    await assert.rejects(seed(db, "acme"), /already contains/);
    const [acmeVector, otherVector] = await embedTexts(undefined, ["refunds are allowed within seven days", "unrelated private policy"]);
    await db.query("INSERT INTO policy_documents (org_id,document_id,title) VALUES ($1,$2,$3),($4,$5,$6)",
      ["acme","returns","Returns policy","other","private","Private policy"]);
    const vectorCast = process.env.STOCKROOM_TEST_EMBEDDER === "1" ? "text" : "vector";
    await db.query(`INSERT INTO policy_passages (org_id,document_id,line,content,embedding) VALUES ($1,$2,1,$3,$4::${vectorCast}),($5,$6,1,$7,$8::${vectorCast})`,
      ["acme","returns","Refunds are allowed within seven days.",vectorLiteral(acmeVector),"other","private","Unrelated private policy.",vectorLiteral(otherVector)]);
    // The embedded cluster connects as its superuser for migrations. Exercise
    // the real connector role for the RLS assertions that follow.
    await db.query("SET ROLE stockroom_connector_08");
    await db.query("SELECT set_config('app.tenant_id', 'acme', false)");
    const counts = (await db.query(`SELECT count(*) AS lines,sum(quantity*unit_price) AS total
      FROM order_items WHERE org_id='acme'`)).rows[0];
    assert.deepEqual(counts,{ lines: "29", total: "73600.00" });
    await assert.rejects(db.query("INSERT INTO orders VALUES ('unrelated',1,current_date,'C1')"), { code: "42501" });
    await assert.rejects(db.query("INSERT INTO order_items VALUES ('acme',1001,'H1',0,1)"), { code: "23514" });
    await assert.rejects(db.query("INSERT INTO customers SELECT org_id,'new',customer_name,email,city FROM customers WHERE org_id='acme' LIMIT 1"), { code: "23505" });
    await assert.rejects(db.query("INSERT INTO categories VALUES ('acme','X',NULL)"), { code: "23502" });
    assert.equal((await db.query("SELECT rolbypassrls FROM pg_roles WHERE rolname='stockroom_connector_08'"))
      .rows[0].rolbypassrls, false);
    assert.equal((await db.query("SELECT has_table_privilege('stockroom_connector_08','public.orders','TRUNCATE') AS allowed"))
      .rows[0].allowed, false);
    const policy = await db.query("SELECT document_id FROM policy_passages ORDER BY document_id");
    assert.deepEqual(policy.rows.map(row => row.document_id), ["returns"]);
  });
  await readSales(url, "acme", async (db,org) => {
    const schema = await describe(db);
    assert.equal(schema.tables.length,5);
    assert.ok(schema.tables.every(t => t.keys.some(k => k.startsWith("PRIMARY KEY (org_id,"))));
    const compare = await compareDesigns(db,org);
    assert.deepEqual(compare.differences, [{city:"Karachi",change:"1700.00"},{city:"Lahore",change:"-1700.00"}]);
    assert.deepEqual(compare.singleOrderCustomers, ["River Shop"]);
    assert.deepEqual(compare.conflicts,[{customer_name:"Harbour Foods",cities:["Karachi","Lahore"]}]);
    for (const name of question.options) {
      const result = await report(db,org,{question:name});
      assert.ok(result.rows.length > 0, name);
      assert.deepEqual((await report(db,"empty",{question:name})).rows, []);
      assert.deepEqual((await report(db,org,{question:name,month:"2025-01"})).rows, []);
    }
    assert.equal((await report(db,org,{question:"average_order_value"})).rows[0].average_order_value,"2944.00");
    assert.equal((await report(db,org,{question:"monthly_revenue"})).rows.length,12);
    assert.deepEqual((await report(db,org,{question:"top_products"})).rows[0],
      {sku:"T1",product_name:"Tea 500g",units:"33",revenue:"29150.00"});
    assert.equal((await report(db,org,{question:"best_customers"})).rows[0].customer_name,"Garden Mart");
    assert.equal((await report(db,org,{question:"revenue_by_category"})).rows[0].revenue,"39050.00");
    assert.equal((await report(db,org,{question:"monthly_orders",month:"2026-12"})).rows[0].orders,"3");
    assert.equal((await report(db,org,{question:"repeat_customers"})).rows.length,4);
    assert.equal((await report(db,org,{question:"order_totals"})).rows.length,25);
    assert.deepEqual((await compareDesigns(db,"empty")).flat, []);
  });
  await assert.rejects(readSales(url, "acme", db => db.query("CREATE TABLE should_fail (n int)")), {code:"25006"});
  console.log("PASS PostgreSQL: fresh + repeat migrations, seed, constraints, historical prices, ten reports, two companies and read-only transactions.");
  const child = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs","run"], {
    stdio: "inherit", env: { ...process.env, STOCKROOM_TEST_URL: url }, windowsHide: true,
  });
  if (child.error) throw child.error;
  process.exitCode = child.status ?? 1;
} finally {
  await cluster.stop();
  // Windows can hold a handle briefly after the test server exits.
  const target = await realpath(databaseDir);
  if (dirname(target) !== temp || target !== databaseDir || !/^stockroom-08-[a-zA-Z0-9]{6}$/.test(basename(target))) {
    throw new Error("Unexpected database path. Skipping cleanup.");
  }
  await rm(target, { recursive: true, maxRetries: 12, retryDelay: 150 });
}
