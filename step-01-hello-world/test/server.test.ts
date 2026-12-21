import { exports as worker } from "cloudflare:workers";
import { expect, it } from "vitest";

it("returns each caller's own greeting across 20 concurrent requests", { timeout: 30_000 }, async () => {
  const protocolVersion = "2026-07-28";
  const names = Array.from({ length: 20 }, (_, index) => `Customer ${index + 1}`);

  await Promise.all(names.map(async (name, index) => {
    const id = index + 1;
    const response = await worker.default.fetch("http://localhost/mcp", {
      method: "POST",
      headers: {
        // A loopback binding needs the Host header a real HTTP client sends.
        Host: "localhost",
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "MCP-Protocol-Version": protocolVersion,
        "Mcp-Method": "tools/call",
        "Mcp-Name": "greet",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id,
        method: "tools/call",
        params: {
          name: "greet",
          arguments: { name },
          _meta: {
            "io.modelcontextprotocol/protocolVersion": protocolVersion,
            "io.modelcontextprotocol/clientCapabilities": {},
            "io.modelcontextprotocol/clientInfo": { name: "stockroom-test", version: "0.1.0" },
          },
        },
      }),
    });

    expect(response.status).toBe(200);
    const greeting = `Hello, ${name}!`;
    expect(await response.json()).toMatchObject({
      jsonrpc: "2.0",
      id,
      result: {
        resultType: "complete",
        content: [{ type: "text", text: greeting }],
        structuredContent: { greeting },
      },
    });
  }));
});
