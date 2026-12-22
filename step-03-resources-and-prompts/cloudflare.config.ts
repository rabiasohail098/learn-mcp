import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "learn-mcp-step-03",
		compatibilityDate: "2026-12-21",
		entrypoint: "src/index.ts",
		env: {
			NOTES: bindings.kv({ id: "d846914a37064a43bd8e460e1e2be434" }),
		},
	},
});
