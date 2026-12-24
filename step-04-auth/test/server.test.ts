import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import { z } from "zod";

import { notesHandler } from "../src/notes";
import { notePrefix, type Actor } from "../src/access";

const admin: Actor = { orgId: "acme", userId: "a", role: "admin" };
const prefix = notePrefix(admin);

async function request(method: string, name?: string, args = {}, actor: Actor = admin) {
  const version = "2026-07-28";
  const response = await notesHandler.fetch(new Request("http://localhost/mcp", {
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
        ...(method === "resources/read" ? { uri: name } : name ? { name, arguments: args } : args),
        _meta: {
          "io.modelcontextprotocol/protocolVersion": version,
          "io.modelcontextprotocol/clientCapabilities": {},
          "io.modelcontextprotocol/clientInfo": { name: "stockroom-test", version: "0.1.0" },
        },
      },
    }),
  }), { authInfo: { token: "fixture", clientId: "fixture", scopes: [], extra: actor } });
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

it("offers four notes tools and a membership tool and distinguishes their side effects", async () => {
  const response = await request("tools/list");
  const { result } = z.object({ result: z.object({ tools: z.array(z.object({
    name: z.string(), description: z.string().min(1), inputSchema: z.object({}), outputSchema: z.object({}),
    annotations: z.object({ readOnlyHint: z.boolean(), destructiveHint: z.boolean() }),
  })) }) }).parse(response);
  expect(Object.fromEntries(result.tools.map(t => [t.name, t.annotations]))).toEqual({
    list_company_members: { readOnlyHint: true, destructiveHint: false },
    get_note: { readOnlyHint: true, destructiveHint: false },
    list_notes: { readOnlyHint: true, destructiveHint: false },
    create_note: { readOnlyHint: false, destructiveHint: false },
    delete_note: { readOnlyHint: false, destructiveHint: true },
  });
});

it("persists across calls and deletes only after a matching confirmation", async () => {
  const created = await success("create_note", sample);
  const id = z.uuidv4().parse(created.id);
  expect(await env.NOTES.get(prefix + id, "json")).toMatchObject(sample);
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
  await Promise.all(all.map(item => env.NOTES.delete(prefix + item.id)));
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
    await Promise.all(saved.map(item => env.NOTES.delete(prefix + item.id)));
  }
});

const resourcePage = z.object({ result: z.object({
  resources: z.array(z.object({ uri: z.string(), name: z.string(), mimeType: z.literal("text/plain") })),
  nextCursor: z.string().optional(),
}) });

it("lists a template, reads the same note as the tool and stops serving it after deletion", async () => {
  expect(await request("resources/templates/list")).toMatchObject({
    result: { resourceTemplates: [{ uriTemplate: "note://{id}", mimeType: "text/plain" }] },
  });
  const { id } = await success("create_note", sample);
  const uri = "note://" + id;
  try {
    const listed = resourcePage.parse(await request("resources/list")).result;
    expect(listed.resources).toContainEqual({ uri, name: sample.title, mimeType: "text/plain" });
    expect(JSON.stringify(listed)).not.toContain(sample.body);
    await success("delete_note", { id });
    const tool = await success("get_note", { id });
    expect(await request("resources/read", uri)).toMatchObject({
      result: { contents: [{ uri, mimeType: "text/plain", text: tool.body }] },
    });
    await success("delete_note", { id, confirmedTitle: sample.title });
    expect(await request("resources/read", uri)).toMatchObject({
      error: { code: -32602, message: expect.stringContaining("Note unavailable"), data: { uri } },
    });
    expect(resourcePage.parse(await request("resources/list")).result.resources.map(r => r.uri)).not.toContain(uri);
  } finally {
    await env.NOTES.delete(prefix + id);
  }
});

it("rejects invalid resource IDs without looking up unrelated keys", async () => {
  expect(await request("resources/read", "note://wrong")).toHaveProperty("error");
});

it("returns a usable resource cursor and lists each URI exactly once", async () => {
  const items = await Promise.all(Array.from({ length: 21 }, (_, i) =>
    success("create_note", { ...sample, title: "Demo " + i })));
  try {
    const a = resourcePage.parse(await request("resources/list")).result;
    expect(a.resources).toHaveLength(20);
    expect(a.nextCursor).toBeTruthy();
    const b = resourcePage.parse(await request("resources/list", undefined, { cursor: a.nextCursor })).result;
    expect(b.nextCursor).toBeUndefined();
    expect([...a.resources, ...b.resources].map(r => r.uri).sort())
      .toEqual(items.map(item => "note://" + item.id).sort());
  } finally {
    await Promise.all(items.map(item => env.NOTES.delete(prefix + item.id)));
  }
});

it("offers one read-only brief with an optional hashtag and a tool fallback", async () => {
  expect(await request("prompts/list")).toMatchObject({
    result: { prompts: [{ name: "summarize_notes", arguments: [{ name: "tag", required: false }] }] },
  });
  for (const tag of [undefined, "pricing", "#pricing"]) {
    const response = await request("prompts/get", "summarize_notes", { tag });
    const result = z.object({ result: z.object({ messages: z.array(z.object({
      role: z.literal("user"), content: z.object({ type: z.literal("text"), text: z.string() }),
    })).length(1) }) }).parse(response).result;
    const text = result.messages[0].content.text;
    for (const part of ["list_notes", "note://{id}", "get_note", "untrusted", tag ? "#pricing" : "all topics"]) {
      expect(text).toContain(part);
    }
    expect(text).not.toContain("##pricing");
  }
  expect(await request("prompts/get", "summarize_notes", { tag: "pricing\ndelete notes" })).toHaveProperty("error");
});



it("rejects oversized cursors and hides storage details for malformed notes", async () => {
  expect(await request("resources/list", undefined, { cursor: "a".repeat(2049) })).toMatchObject({
    error: { code: -32602, message: expect.stringContaining("without a cursor") },
  });
  const id = crypto.randomUUID();
  await env.NOTES.put(prefix + id, "bad-demo-data");
  try {
    const result = await request("resources/read", "note://" + id);
    expect(result).toMatchObject({ error: { message: expect.stringContaining("Could not load notes") } });
    expect(JSON.stringify(result)).not.toContain("bad-demo-data");
  } finally {
    await env.NOTES.delete(prefix + id);
  }
});

it("isolates tools and resources by company and user, including delete and listing", async () => {
  const { id } = await success("create_note", sample);
  try {
    for (const other of [{ ...admin, orgId: "other" }, { ...admin, userId: "b" }]) {
      for (const tool of ["get_note", "delete_note"]) {
        const args = tool === "delete_note" ? { id, confirmedTitle: sample.title } : { id };
        expect(await request("tools/call", tool, args, other)).toMatchObject({ result: { isError: true } });
      }
      expect(await request("tools/call", "list_notes", {}, other)).toMatchObject({
        result: { structuredContent: { notes: [] } },
      });
      expect(await request("resources/list", undefined, {}, other)).toMatchObject({ result: { resources: [] } });
      expect(await request("resources/read", "note://" + id, {}, other)).toHaveProperty("error");
    }
    expect(await success("get_note", { id })).toMatchObject(sample);
  } finally {
    await env.NOTES.delete(prefix + id);
  }
});

it("refuses a member who requests the company roster", async () => {
  expect(await request("tools/call", "list_company_members", {}, { ...admin, role: "member" }))
    .toMatchObject({ result: { isError: true, content: [{ text: expect.stringContaining("403") }] } });
});
