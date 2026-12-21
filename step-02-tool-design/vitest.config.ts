import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [cloudflareTest({
    wrangler: { configPath: "./wrangler.jsonc" },
    // Match the local Wrangler dev runtime.
    miniflare: { compatibilityDate: "2026-12-15" },
  })],
});
