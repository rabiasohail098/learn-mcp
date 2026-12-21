import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "learn-mcp-step-02",
		compatibilityDate: "2026-12-21",
		entrypoint: "src/index.ts",
		env: {
			NOTES: bindings.kv({ id: "8846ca47128141318395f2879b3523f2" }),
		},
	},
});
