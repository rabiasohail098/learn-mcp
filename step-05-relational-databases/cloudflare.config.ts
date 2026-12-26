import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ mode }) => ({
  worker: {
    name: "learn-mcp-step-05",
    compatibilityDate: "2026-12-24",
    entrypoint: "src/index.ts",
    workersDev: true,
    previewUrls: false,
    env: {
      DATABASE_URL: bindings.secret(),
      AUTH_DB: bindings.d1({ name: "learn-mcp-step-05-auth", id: "7dcb0148-d84c-4256-bb71-c8a66a08204f" }),
      BETTER_AUTH_URL: bindings.text(
        mode === "development" || mode === "test"
          ? "http://127.0.0.1:8787"
          : "https://learn-mcp-step-05.rabiasohail1209.workers.dev",
      ),
      BETTER_AUTH_SECRET: bindings.secret(),
    },
  },
}));
