// Run outside the Worker so the subscriber and writer are independent HTTP clients.
import assert from "node:assert/strict";
import { createServer } from "vite";
import { z } from "zod";

const port = 18783;
const endpoint = "http://127.0.0.1:" + port + "/mcp";
const version = "2026-07-28";

async function send(method: string, params: object, name?: string) {
  const response = await fetch(endpoint, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(12000),
    headers: {
      "Content-Type": "application/json", Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": version, "Mcp-Method": method,
      ...(name ? { "Mcp-Name": name } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {
      ...params,
      _meta: {
        "io.modelcontextprotocol/protocolVersion": version,
        "io.modelcontextprotocol/clientCapabilities": {},
        "io.modelcontextprotocol/clientInfo": { name: "stockroom-stream-test", version: "1.0.0" },
      },
    } }),
  });
  assert.equal(response.status, 200);
  return response;
}

async function call(name: string, args: object) {
  const response = await send("tools/call", { name, arguments: args }, name);
  return z.object({ result: z.object({
    isError: z.boolean().optional(),
    structuredContent: z.record(z.string(), z.unknown()).optional(),
  }) }).parse(await response.json()).result;
}

async function checkStream() {
  const response = await send("subscriptions/listen", { notifications: { resourcesListChanged: true } });
  assert.match(response.headers.get("content-type") ?? "", /text\/event-stream/);
  if (!response.body) throw new Error("No event stream");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  async function nextEvent() {
    while (!buffer.includes("\n\n")) {
      const { value, done } = await reader.read();
      if (done) throw new Error("Stream closed early");
      buffer += decoder.decode(value, { stream: true }).replaceAll("\r\n", "\n");
    }
    const end = buffer.indexOf("\n\n");
    const event = buffer.slice(0, end);
    buffer = buffer.slice(end + 2);
    return event;
  }
  const title = "Local stream test " + crypto.randomUUID();
  const changed = "notifications/resources/list_changed";
  let id: string | undefined;
  try {
    assert.match(await nextEvent(), /notifications\/subscriptions\/acknowledged/);
    const created = await call("create_note", { title, body: "Fictional #pricing note" });
    id = z.uuidv4().parse(created.structuredContent?.id);
    assert.ok((await nextEvent()).includes(changed));

    const pending = nextEvent();
    const preview = await call("delete_note", { id });
    assert.equal(preview.structuredContent?.deleted, false);
    assert.equal((await call("delete_note", { id, confirmedTitle: "Wrong" })).isError, true);
    assert.equal(await Promise.race([pending, new Promise(resolve => setTimeout(() => resolve("quiet"), 150))]), "quiet");

    const deleted = await call("delete_note", { id, confirmedTitle: title });
    assert.equal(deleted.structuredContent?.deleted, true);
    id = undefined;
    assert.ok((await pending).includes(changed));
    console.log("PASS: create and confirmed delete notified. Preview and wrong title stayed quiet.");
  } finally {
    await reader.cancel();
    if (id) await call("delete_note", { id, confirmedTitle: title });
  }
}

const local = await createServer({ server: { host: "127.0.0.1", port, strictPort: true } });
try {
  await local.listen();
  await checkStream();
} finally {
  await local.close();
}
