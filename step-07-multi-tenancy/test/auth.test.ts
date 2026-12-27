import { exports as worker, env } from "cloudflare:workers";
import { applyD1Migrations } from "cloudflare:test";
import { beforeAll, expect, it, vi } from "vitest";
import { currentActor, companyMembers } from "../src/access";
import { clientMetadata } from "../src/client-metadata";


declare global {
  namespace Cloudflare {
    interface Env { TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1] }
  }
}
const origin = "http://127.0.0.1:8787";
const resource = origin + "/mcp";
const send = (path: string, options: RequestInit = {}) => {
  if (!worker.default) throw new Error("No Worker");
  return worker.default.fetch(origin + path, options);
};
beforeAll(async () => { await applyD1Migrations(env.AUTH_DB, env.TEST_MIGRATIONS); });

it("challenges anonymous requests, rejects invalid tokens and provides discovery", async () => {
  for (const headers of [new Headers(), new Headers({ Authorization: "Bearer invalid" })]) {
    const response = await send("/mcp", { method: "POST", headers });
    expect(response.status).toBe(401);
    expect(response.headers.get("WWW-Authenticate")).toContain("resource_metadata");
  }
  const meta = await send("/.well-known/oauth-protected-resource/mcp");
  expect(meta.status).toBe(200);
  expect(await meta.json()).toMatchObject({ resource, authorization_servers: [origin + "/api/auth"] });
  const server = await send("/.well-known/oauth-authorization-server/api/auth");
  expect(await server.json()).toMatchObject({
    client_id_metadata_document_supported: true, registration_endpoint: origin + "/api/auth/oauth2/register",
  });
});

it("creates a personal admin, rechecks demotion and rejects removed membership", async () => {
  const signup = await send("/api/auth/sign-up/email", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ email: "owner@example.com", password: crypto.randomUUID(), name: "Demo" }),
  });
  expect(signup.status).toBe(200);
  const { user } = await signup.json<{ user: { id: string } }>();
  const db = env.AUTH_DB;
  const orgId = await db.prepare("SELECT organizationId FROM member WHERE userId=?").bind(user.id).first<string>("organizationId");
  const identity = { sub: user.id, orgId };
  const actor = await currentActor(db, identity);
  expect(actor?.role).toBe("admin");
  expect(await companyMembers(db, actor!, 0)).toEqual({ members: [{ name: "Demo", role: "admin" }], nextOffset: null });
  expect(await currentActor(db, { sub: user.id, orgId: "other" })).toBeNull();
  await db.prepare("UPDATE member SET role='member' WHERE userId=?").bind(user.id).run();
  const demoted = await currentActor(db, identity);
  expect(demoted?.role).toBe("member");
  expect(await companyMembers(db, demoted!, 0)).toBeNull();
  await db.prepare("DELETE FROM member WHERE userId=?").bind(user.id).run();
  expect(await currentActor(db, identity)).toBeNull();
}, 20000);

it.each([301, 302, 303, 307, 308, 304])("checks metadata status %i without following redirects", async status => {
  const stub = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status }));
  try {
    const result = clientMetadata("https://chatgpt.com/oauth/client.json");
    if (status === 304) expect((await result).status).toBe(304);
    else await expect(result).rejects.toThrow("redirect refused");
    expect(stub).toHaveBeenCalledTimes(1);
  } finally {
    stub.mockRestore();
  }
});

it("refuses metadata from unrelated hosts and requests from an unrelated browser", async () => {
  await expect(clientMetadata("https://example.com/client.json")).rejects.toThrow("Unsupported");
  expect((await send("/mcp", { method: "POST", headers: { Origin: "https://example.com" } })).status).toBe(403);
});

it("takes a local OAuth client from sign-up through company choice, consent and a protected tool call", async () => {
  const callback = "http://127.0.0.1:41000/callback";
  const post = async (path: string, body: object, cookie = "") => {
    const res = await send("/api/auth/" + path, {
      method: "POST", headers: { "Content-Type": "application/json", Origin: origin,
        Accept: "application/json", ...(cookie ? { Cookie: cookie } : {}) },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json<{ error?: string; code?: string }>().catch(() => ({}));
      throw new Error(path + " HTTP " + res.status + " " + ("error" in err ? err.error : "code" in err ? err.code : ""));
    }
    return res;
  };
  const reg = await post("oauth2/register", {
    client_name: "Local test client", redirect_uris: [callback], token_endpoint_auth_method: "none",
    response_types: ["code"], grant_types: ["authorization_code"],
  });
  const { client_id } = await reg.json<{ client_id: string }>();
  const verifier = crypto.randomUUID() + crypto.randomUUID();
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(hash))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  const params = new URLSearchParams({ client_id, redirect_uri: callback, response_type: "code", resource,
    code_challenge: challenge, code_challenge_method: "S256", state: crypto.randomUUID(), scope: "openid profile" });
  const start = await send("/api/auth/oauth2/authorize?" + params, { headers: { Accept: "application/json" } });
  async function next(response: Response, expected: string) {
    const location = response.headers.get("Location") ?? (await response.json<{ url: string }>()).url;
    if (!location) throw new Error("Missing OAuth location at " + expected + " status " + response.status);
    const url = new URL(location, origin);
    expect(url.searchParams.get("error")).toBeNull();
    expect(url.pathname).toBe(expected);
    return url.search.slice(1);
  }
  const login = await next(start, "/sign-in");
  const signup = await post("sign-up/email", {
    email: "test-auth@example.com", name: "Fictional Admin", password: crypto.randomUUID(), oauth_query: login,
  });
  const cookie = signup.headers.getSetCookie().map(c => c.split(";")[0]).join("; ");
  if (!cookie) throw new Error("Missing login cookie");
  const choose = await next(signup, "/company");
  const companies = await send("/api/auth/organization/list", { headers: { Cookie: cookie } });
  const [company] = await companies.json<{ id: string }[]>();
  await post("organization/set-active", { organizationId: company.id }, cookie);
  const resume = await post("oauth2/continue", { postLogin: true, oauth_query: choose }, cookie);
  const consent = await next(resume, "/consent");
  const accept = await post("oauth2/consent", { accept: true, oauth_query: consent }, cookie);
  const redirect = new URLSearchParams(await next(accept, "/callback"));
  expect(redirect.get("state")).toBe(params.get("state"));
  const result = await send("/api/auth/oauth2/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", client_id, redirect_uri: callback,
      resource, code_verifier: verifier, code: redirect.get("code")! }).toString(),
  });
  expect(result.status, "OAuth code exchange").toBe(200);
  const { access_token } = await result.json<{ access_token: string }>();
  const version = "2026-07-28";
  const tool = () => send("/mcp", {
    method: "POST",
    headers: { Host: "127.0.0.1:8787", Authorization: "Bearer " + access_token, "Content-Type": "application/json",
      Accept: "application/json, text/event-stream", "MCP-Protocol-Version": version,
      "Mcp-Method": "tools/call", "Mcp-Name": "list_company_members" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: {
      name: "list_company_members", arguments: {}, _meta: {
        "io.modelcontextprotocol/protocolVersion": version, "io.modelcontextprotocol/clientCapabilities": {},
        "io.modelcontextprotocol/clientInfo": { name: "test-client", version: "1.0.0" },
      },
    } }),
  });
  const response = await tool();
  if (response.status !== 200) {
    const why = await response.text();
    throw new Error("Protected call HTTP " + response.status + " " +
      (why.includes("Company membership") ? "membership" : why.includes("Host") ? "host" : "request rejected"));
  }
  expect(await response.json()).toMatchObject({
    result: { structuredContent: { members: [{ name: "Fictional Admin", role: "admin" }] } },
  });
  await env.AUTH_DB.prepare("DELETE FROM member WHERE organizationId=?").bind(company.id).run();
  expect((await tool()).status).toBe(403);
}, 30000);

it("serves private login, company and consent pages without reflecting caller-supplied names", async () => {
  for (const path of ["/sign-in", "/company", "/consent"]) {
    const r = await send(path + "?client_id=never-embed-this-raw");
    expect(r.headers.get("cache-control")).toContain("no-store");
    expect(r.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    const html = await r.text();
    expect(html).toContain('<form method="post">');
    expect(html).not.toContain("never-embed-this-raw");
  }
});
