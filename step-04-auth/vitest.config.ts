import { randomBytes } from "node:crypto";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "zod/v4": "zod" } },
  plugins: [cloudflareTest(async () => ({
    config: "./cloudflare.config.ts",
    miniflare: {
      bindings: {
        TEST_MIGRATIONS: await readD1Migrations("./migrations"),
        BETTER_AUTH_SECRET: randomBytes(36).toString("hex"),
        BETTER_AUTH_URL: "http://127.0.0.1:8787",
      },
    },
  }))],
});
