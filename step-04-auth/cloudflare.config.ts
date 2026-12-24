import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ mode }) => ({
  worker: {
    name: "learn-mcp-step-04",
    compatibilityDate: "2026-12-22",
    entrypoint: "src/index.ts",
    workersDev: true,
    previewUrls: false,
    env: {
      NOTES: bindings.kv({ id: "89eeb9f72eca4d008b5abe8d413a85f5" }),
      AUTH_DB: bindings.d1({ name: "learn-mcp-step-04-auth", id: "f91afb31-2685-42b4-b09d-2c1dc1ae94b0" }),
      BETTER_AUTH_URL: bindings.text(
        mode === "development" || mode === "test"
          ? "http://127.0.0.1:8787"
          : "https://learn-mcp-step-04.rabiasohail1209.workers.dev",
      ),
      BETTER_AUTH_SECRET: bindings.secret(),
    },
  },
}));
