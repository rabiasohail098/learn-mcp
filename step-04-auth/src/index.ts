import { requireMcpAuth } from "@better-auth/mcp";
import { currentActor } from "./access";
import { createAuth } from "./auth";
import { notesHandler } from "./notes";
import { accountPage } from "./account-page";

function denied(status: number, message: string) {
  return new Response(message, { status, headers: { "Cache-Control": "no-store" } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = env.BETTER_AUTH_URL;
    if (!origin || !env.BETTER_AUTH_SECRET) return denied(503, "Configure sign-in first.");
    if (url.origin !== origin) return denied(400, "Use the configured Stockroom address.");
    if (["/sign-in", "/company", "/consent"].includes(url.pathname)) {
      return accountPage(url.pathname);
    }

    const auth = createAuth(origin, env.BETTER_AUTH_SECRET, env.AUTH_DB, env.AUTH_DB);
    if (url.pathname.startsWith("/api/auth/") || url.pathname.startsWith("/.well-known/")) {
      return auth.handler(request);
    }
    if (url.pathname !== "/mcp") return denied(404, "Use /mcp.");
    const caller = request.headers.get("Origin");
    if (caller && caller !== origin) return denied(403, "Origin not allowed.");
    const protectedHandler = requireMcpAuth(auth, async (req, claims) => {
      const actor = await currentActor(env.AUTH_DB, claims);
      if (!actor) return denied(403, "Company membership required. Reconnect to Stockroom.");
      return notesHandler.fetch(req, {
        authInfo: {
          token: req.headers.get("Authorization")?.split(" ")[1] ?? "",
          clientId: String(claims.client_id ?? claims.azp ?? ""),
          scopes: typeof claims.scope === "string" ? claims.scope.split(" ") : [],
          extra: actor,
        },
      });
    }, { resource: origin + "/mcp" });
    const response = await protectedHandler(request);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "private, no-store");
    return new Response(response.body, { status: response.status, headers });
  },
} satisfies ExportedHandler<Env>;
