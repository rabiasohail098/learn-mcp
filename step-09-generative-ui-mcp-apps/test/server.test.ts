import { expect, it } from "vitest";
import { salesHandler } from "../src/sales";
import type { Actor } from "../src/access";

const member: Actor = { orgId: "acme", userId: "demo-member", role: "member", tier: "shared" };
type Reply = { error?: unknown; result?: {
  tools: { name: string; annotations: { readOnlyHint: boolean }; _meta?: { ui?: { resourceUri?: string } } }[];
  isError?: boolean; structuredContent?: Record<string, unknown>; content: {text: string}[];
} };
async function request(name?: string, args = {}, actor = member) {
  const method = name ? "tools/call" : "tools/list";
  const version = "2026-07-28";
  const response = await salesHandler.fetch(new Request("http://localhost/mcp", {
    method: "POST",
    headers: { Host: "localhost", "Content-Type": "application/json", Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": version, "Mcp-Method": method, ...(name ? { "Mcp-Name": name } : {}) },
    body: JSON.stringify({
      jsonrpc: "2.0", id: 1, method, params: {
        ...(name ? { name, arguments: args } : {}),
        _meta: {
          "io.modelcontextprotocol/protocolVersion": version, "io.modelcontextprotocol/clientCapabilities": {},
          "io.modelcontextprotocol/clientInfo": { name: "stockroom-test", version: "0.1.0" },
        },
      },
    }),
  }), { authInfo: { token: "fixture", clientId: "fixture", scopes: [], extra: actor } });
  expect(response.status).toBe(200);
  return await response.json() as Reply;
}

it("advertises tenant tools and the existing sales tools with read-only hints", async () => {
  const tools = (await request()).result!.tools;
  expect(tools.map(t => t.name).sort()).toEqual(["add_policy_document","answer_business_question","compare_designs","create_order","describe_schema","find_products","get_company_settings","get_sales_summary","index_products","invite_member","list_company_members","list_my_companies","list_orders","remove_member","search_sales_policy","update_company_settings"]);
  expect(tools.filter(t => !["add_policy_document","create_order","index_products","invite_member","remove_member","update_company_settings"].includes(t.name)).every(t => t.annotations.readOnlyHint)).toBe(true);
  expect(tools.find(t => t.name === "create_order")?.annotations.readOnlyHint).toBe(false);
  expect(tools.find(t => t.name === "list_orders")?._meta).toMatchObject({ ui: { resourceUri: "ui://stockroom/orders-table.html" } });
  expect(tools.find(t => t.name === "get_sales_summary")?._meta).toMatchObject({ ui: { resourceUri: "ui://stockroom/sales-chart.html" } });
  expect(tools.find(t => t.name === "create_order")?._meta).toMatchObject({ ui: { resourceUri: "ui://stockroom/order-form.html" } });
  expect((await request("list_company_members")).result?.isError).toBe(true);
});
it.each([
  ["answer_business_question",{question:"arbitrary"}],
  ["answer_business_question",{question:"monthly_revenue",month:"2026-13"}],
  ["answer_business_question",{question:"top_products",orgId:"demo"}],
  ["compare_designs",{userId:"other"}],
  ["describe_schema",{sql:"SELECT 1"}],
  ["search_sales_policy",{question:""}],
  ["find_products",{query:"", orgId:"other"}],
  ["add_policy_document",{documentId:"not valid",title:"x",content:"y"}],
] as const)("rejects invalid inputs for %s", async (name, args) => {
  const reply = await request(name,args);
  expect(Boolean(reply.error || reply.result?.isError)).toBe(true);
});
it("runs reports over MCP using the actor's company and mirrors the result in text", async () => {
  const args = {question:"monthly_revenue",month:"2026-12"};
  const a = (await request("answer_business_question",args)).result!;
  expect(a.isError, a.content[0].text).toBeFalsy();
  expect(a.structuredContent).toMatchObject({rows:[{month:"2026-12",revenue:"10590.00"}]});
  expect(a.content[0].text).toContain("10590.00");
  const b = (await request("answer_business_question",args,{...member,orgId:"empty"})).result!;
  expect(b.structuredContent).toMatchObject({rows:[]});
  expect((await request("describe_schema")).result?.structuredContent?.tables).toHaveLength(5);
  expect((await request("compare_designs")).result?.structuredContent?.conflicts).toHaveLength(1);
},20000);

it("pages orders, groups summaries and creates one atomic order", async () => {
  const first = (await request("list_orders", { limit: 2 })).result!;
  expect(first.isError, first.content[0].text).toBeFalsy();
  expect(first.structuredContent?.orders).toHaveLength(2);
  const cursor = first.structuredContent?.nextCursor;
  expect(typeof cursor).toBe("string");
  const second = (await request("list_orders", { limit: 2, cursor })).result!;
  expect(second.structuredContent?.orders).toHaveLength(2);
  expect((second.structuredContent?.orders as { orderId: string }[]).map(row => row.orderId))
    .not.toEqual((first.structuredContent?.orders as { orderId: string }[]).map(row => row.orderId));
  const summary = (await request("get_sales_summary", { groupBy: "month", month: "2026-12-01" })).result!;
  expect(summary.structuredContent).toMatchObject({ groupBy: "month", rows: [{ label: "2026-12" }] });
  const created = (await request("create_order", { orderedOn: "2026-12-31", customerId: "C1", items: [{ sku: "T1", quantity: 2 }] })).result!;
  expect(created.isError, created.content[0].text).toBeFalsy();
  expect(created.structuredContent).toMatchObject({ soldOn: "2026-12-31", customerId: "C1", items: [{ sku: "T1", quantity: "2" }] });
});
