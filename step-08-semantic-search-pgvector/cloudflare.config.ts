import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ mode }) => ({
  worker: {
    name: "learn-mcp-step-08",
    compatibilityDate: "2026-12-26",
    entrypoint: "src/index.ts",
    workersDev: true,
    previewUrls: false,
    env: {
      HYPERDRIVE: bindings.hyperdrive({
        id: "1d6718cfac294f6ca7dcc9bfc0533c12",
        dev: { connectionString: process.env.STOCKROOM_TEST_URL ?? process.env.DATABASE_URL },
      }),
      ENTERPRISE_HYPERDRIVE: bindings.hyperdrive({
        id: "6883ab454de24ca5b466f14f3da77338",
        dev: { connectionString: process.env.STOCKROOM_ENTERPRISE_TEST_URL ?? process.env.STOCKROOM_TEST_URL ?? process.env.ENTERPRISE_DATABASE_URL },
      }),
      SETTINGS_KV: bindings.kv({ id: "97664b97da404e3d95a68bf20e7545c5" }),
      AUTH_DB: bindings.d1({ name: "learn-mcp-step-08-auth", id: "cfaeb417-7524-42d0-8cc3-e26677695864" }),
      AI: bindings.ai(),
      BETTER_AUTH_URL: bindings.text(
        mode === "development" || mode === "test"
          ? "http://127.0.0.1:8787"
          : "https://learn-mcp-step-08.rabiasohail1209.workers.dev",
      ),
      BETTER_AUTH_SECRET: bindings.secret(),
    },
  },
}));
