import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: { alias: { "zod/v4": "zod" } },
  plugins: [cloudflare()],
  server: { host: "127.0.0.1", port: 8787, strictPort: true },
});
