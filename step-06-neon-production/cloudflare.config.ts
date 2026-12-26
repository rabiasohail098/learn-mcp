import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ mode }) => ({
  worker: {
    name: "learn-mcp-step-06",
    compatibilityDate: "2026-12-26",
    entrypoint: "src/index.ts",
    workersDev: true,
    previewUrls: false,
    env: {
      DATABASE_URL: bindings.secret(),
      HYPERDRIVE: bindings.hyperdrive({
        id: "87ccced0dce946f59a9774f416e567f8",
        dev: { connectionString: process.env.STOCKROOM_TEST_URL ?? process.env.DATABASE_URL },
      }),
      AUTH_DB: bindings.d1({ name: "learn-mcp-step-06-auth", id: "bd87b0db-aae2-4a5c-9faa-a4ecdbbd5069" }),
      BETTER_AUTH_URL: bindings.text(
        mode === "development" || mode === "test"
          ? "http://127.0.0.1:8787"
          : "https://learn-mcp-step-06.rabiasohail1209.workers.dev",
      ),
      BETTER_AUTH_SECRET: bindings.secret(),
    },
  },
}));
