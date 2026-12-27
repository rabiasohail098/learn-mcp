import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ mode }) => ({
  worker: {
    name: "learn-mcp-step-07",
    compatibilityDate: "2026-12-26",
    entrypoint: "src/index.ts",
    workersDev: true,
    previewUrls: false,
    env: {
      DATABASE_URL: bindings.secret(),
      HYPERDRIVE: bindings.hyperdrive({
        id: "fb602e49c8514bad96c175f885963952",
        dev: { connectionString: process.env.STOCKROOM_TEST_URL ?? process.env.DATABASE_URL },
      }),
      ENTERPRISE_HYPERDRIVE: bindings.hyperdrive({
        id: "06421a3936ec4737a1a127b58da9eb0f",
        dev: { connectionString: process.env.STOCKROOM_ENTERPRISE_TEST_URL ?? process.env.STOCKROOM_TEST_URL ?? process.env.ENTERPRISE_DATABASE_URL },
      }),
      SETTINGS_KV: bindings.kv({ id: "6373d457f60a443788737f47f716ec95" }),
      AUTH_DB: bindings.d1({ name: "learn-mcp-step-07-auth", id: "318f4f49-6784-424b-a234-276222f16dff" }),
      BETTER_AUTH_URL: bindings.text(
        mode === "development" || mode === "test"
          ? "http://127.0.0.1:8787"
          : "https://learn-mcp-step-07.rabiasohail1209.workers.dev",
      ),
      BETTER_AUTH_SECRET: bindings.secret(),
    },
  },
}));
