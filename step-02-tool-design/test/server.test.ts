import { env, exports as worker } from "cloudflare:workers";
import { expect, it } from "vitest";
import { z } from "zod";

async function request(method: string, name?: string, args = {}) {
  const version = "2026-07-28";
  if (!worker.default) throw new Error("The Worker needs a default entrypoint for MCP requests.");
  const response = await worker.default.fetch("http://localhost/mcp", {
    method: "POST",
    headers: {
      Host: "localhost",
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": version,
      "Mcp-Method": method,
      ...(name ? { "Mcp-Name": name } : {}),
    },
    body: JSON.stringify({
      jsonrpc: "2.0", id: 1, method,
      params: {
        ...(name ? { name, arguments: args } : {}),
        _meta: {
          "io.modelcontextprotocol/protocolVersion": version,
          "io.modelcontextprotocol/clientCapabilities": {},
          "io.modelcontextprotocol/clientInfo": { name: "stockroom-test", version: "0.1.0" },
        },
      },
    }),
  });
  expect(response.status).toBe(200);
  return response.json();
}

async function call(name: string, args = {}) {
  const response = await request("tools/call", name, args);
  return z.object({ result: z.object({
    content: z.array(z.object({ type: z.literal("text"), text: z.string().min(1) })).min(1),
    isError: z.boolean().optional(),
    structuredContent: z.record(z.string(), z.unknown()).optional(),
  }) }).parse(response).result;
}

async function success(name: string, args = {}) {
  const result = await call(name, args);
  expect(result.isError, result.content[0].text).toBeFalsy();
  return z.record(z.string(), z.unknown()).parse(result.structuredContent);
}

const sample = { title: "Karachi Foods", body: "Send a sample price list on Friday." };

it("offers only the four notes tools and distinguishes their side effects", async () => {
  const response = await request("tools/list");
  const { result } = z.object({ result: z.object({ tools: z.array(z.object({
    name: z.string(), description: z.string().min(1), inputSchema: z.object({}), outputSchema: z.object({}),
    annotations: z.object({ readOnlyHint: z.boolean(), destructiveHint: z.boolean() }),
  })) }) }).parse(response);
  expect(Object.fromEntries(result.tools.map(t => [t.name, t.annotations]))).toEqual({
    get_note: { readOnlyHint: true, destructiveHint: false },
    list_notes: { readOnlyHint: true, destructiveHint: false },
    create_note: { readOnlyHint: false, destructiveHint: false },
    delete_note: { readOnlyHint: false, destructiveHint: true },
  });
});

it("persists across calls and deletes only after a matching confirmation", async () => {
  const created = await success("create_note", sample);
  const id = z.uuidv4().parse(created.id);
  expect(await env.NOTES.get("note:" + id, "json")).toMatchObject(sample);
  expect(await success("get_note", { id })).toMatchObject({ ...sample, id });
  expect(await success("delete_note", { id })).toMatchObject({ id, deleted: false });
  expect((await call("delete_note", { id, confirmedTitle: "Wrong" })).isError).toBe(true);
  expect(await success("get_note", { id })).toMatchObject(sample);
  expect(await success("delete_note", { id, confirmedTitle: sample.title })).toMatchObject({ id, deleted: true });
  for (const tool of ["get_note", "delete_note"]) {
    const result = await call(tool, { id });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("list_notes");
  }
});

it("paginates concurrent writes without leaking bodies or mixing IDs", async () => {
  const saved = await Promise.all(Array.from({ length: 20 }, (_, i) =>
    success("create_note", { ...sample, title: "Follow up " + i })));
  const page = z.object({ notes: z.array(z.strictObject({
    id: z.uuidv4(), title: z.string(), createdAt: z.iso.datetime(),
  })), nextCursor: z.string().nullable() });
  const first = page.parse(await success("list_notes", { limit: 7 }));
  expect(first.notes).toHaveLength(7);
  expect(first.nextCursor).toBeTruthy();
  const second = page.parse(await success("list_notes", { limit: 20, cursor: first.nextCursor }));
  expect(second.nextCursor).toBeNull();
  const all = [...first.notes, ...second.notes];
  expect(all).toHaveLength(20);
  expect(all).toEqual(expect.arrayContaining(saved));
  // This runtime shares its local KV between cases in the same file.
  await Promise.all(all.map(item => env.NOTES.delete("note:" + item.id)));
});

it.each([
  ["create_note", { ...sample, title: " " }],
  ["create_note", { ...sample, body: "x".repeat(2001) }],
  ["create_note", { ...sample, orgId: "other" }],
  ["get_note", { id: "wrong" }],
  ["delete_note", { id: "note:other" }],
  ["list_notes", { limit: 21 }],
  ["list_notes", { limit: 1.5 }],
] as const)("rejects invalid %s arguments without changing storage", async (name, args) => {
  const before = await env.NOTES.list();
  const result = await call(name, args);
  expect(result.isError).toBe(true);
  expect(result.content[0].text).toMatch(/title|body|orgId|id|limit/i);
  expect(await env.NOTES.list()).toEqual(before);
});

it("shows IDs, titles and cursors to text-only clients without listing note bodies", async () => {
  const saved = await Promise.all(["Karachi Foods", "Lahore Foods"].map(title =>
    success("create_note", { title, body: sample.body })));
  try {
    const first = await call("list_notes", { limit: 1 });
    const { notes, nextCursor } = z.object({
      notes: z.array(z.object({ title: z.string(), id: z.uuidv4() })).length(1),
      nextCursor: z.string().min(1),
    }).parse(first.structuredContent);
    const { id, title } = notes[0];
    const text = first.content[0].text;
    expect(text).toContain(id);
    expect(text).toContain(title);
    expect(text).toContain(nextCursor);
    expect(text).not.toContain(sample.body);
    const read = await call("get_note", { id });
    expect(read.content[0].text).toContain(title);
    expect(read.content[0].text).toContain(sample.body);
    const preview = await call("delete_note", { id });
    expect(preview.content[0].text).toContain(id);
    expect(preview.content[0].text).toContain(title);
    expect(preview.structuredContent).toMatchObject({ deleted: false });
  } finally {
    await Promise.all(saved.map(item => env.NOTES.delete("note:" + item.id)));
  }
});
