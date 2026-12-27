// Verify the local HTTP boundary with a real client. A listener must sign in
// before any stream opens. Never use a deployed URL or a stored access token.
import assert from "node:assert/strict";
import { createServer } from "vite";
const origin = "http://127.0.0.1:8787";
const local = await createServer();
try {
  await local.listen();
  const response = await fetch(origin + "/mcp", {
    method: "POST", signal: AbortSignal.timeout(12000), redirect: "error",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream",
      "Mcp-Method": "subscriptions/listen", "MCP-Protocol-Version": "2026-07-28" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "subscriptions/listen",
      params: { notifications: { resourcesListChanged: true } } }),
  });
  assert.equal(response.status, 401);
  assert.match(response.headers.get("www-authenticate") ?? "", /resource_metadata/);
  await response.text();
  const metadata = await fetch(origin + "/.well-known/oauth-protected-resource/mcp", { redirect: "error" });
  assert.equal((await metadata.json() as { resource: string }).resource, origin + "/mcp");
  console.log("PASS: signed-out listeners get a 401 challenge and valid discovery metadata.");
} finally {
  await local.close();
}
