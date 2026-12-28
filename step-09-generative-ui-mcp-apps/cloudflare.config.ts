import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ mode }) => ({
  worker: {
    name: "learn-mcp-step-09",
    compatibilityDate: "2026-12-28",
    entrypoint: "src/index.ts",
    workersDev: true,
    previewUrls: false,
    env: {
      HYPERDRIVE: bindings.hyperdrive({
        id: "b0a10c8db1fb48c7b586102efde0c4ac",
        dev: { connectionString: process.env.STOCKROOM_TEST_URL ?? process.env.DATABASE_URL },
      }),
      ENTERPRISE_HYPERDRIVE: bindings.hyperdrive({
        id: "1949eca0560d4ec5ae6232b9dadf97ed",
        dev: { connectionString: process.env.STOCKROOM_ENTERPRISE_TEST_URL ?? process.env.STOCKROOM_TEST_URL ?? process.env.ENTERPRISE_DATABASE_URL },
      }),
      SETTINGS_KV: bindings.kv({ id: "2ab5890e9e8d4a3d9d6219b63abe26ec" }),
      AUTH_DB: bindings.d1({ name: "learn-mcp-step-09-auth", id: "ff1ff9de-68b4-4eea-8590-b89c33a9d99b" }),
      AI: bindings.ai(),
      BETTER_AUTH_URL: bindings.text(
        mode === "development" || mode === "test"
          ? "http://127.0.0.1:8787"
          : "https://learn-mcp-step-09.rabiasohail1209.workers.dev",
      ),
      BETTER_AUTH_SECRET: bindings.secret(),
    },
  },
}));
