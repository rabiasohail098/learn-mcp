import { betterAuth, type BetterAuthOptions } from "better-auth";
import { jwt, organization } from "better-auth/plugins";
import { cimd } from "@better-auth/cimd";
import { mcp } from "@better-auth/mcp";
import { clientMetadata } from "./client-metadata";

export function createAuth(origin: string, secret: string, database: BetterAuthOptions["database"], db?: D1Database) {
  if (!secret || secret.length < 32 || secret.startsWith("replace-")) throw new Error("Set BETTER_AUTH_SECRET");
  return betterAuth({
    appName: "Stockroom",
    baseURL: origin, secret, database,
    trustedOrigins: [origin],
    disabledPaths: ["/token"],
    emailAndPassword: { enabled: true, minPasswordLength: 12 },
    databaseHooks: {
      user: { create: { after: async (user: { name: string; id: string }) => {
        if (!db) throw new Error("Auth database required");
        const org = crypto.randomUUID();
        const now = Date.now();
        await db.batch([
          db.prepare("INSERT INTO organization (id,name,slug,createdAt) VALUES (?,?,?,?)")
            .bind(org, user.name + "'s workspace", "personal-" + org, now),
          db.prepare("INSERT INTO member (id,organizationId,userId,role,createdAt) VALUES (?,?,?,?,?)")
            .bind(crypto.randomUUID(), org, user.id, "admin", now),
          db.prepare("INSERT INTO tenant_config (organizationId,tier,databaseBinding,createdAt) VALUES (?,?,?,?)")
            .bind(org, "shared", "HYPERDRIVE", now),
        ]);
      } } },
    },
    plugins: [
      organization({ allowUserToCreateOrganization: false, creatorRole: "admin" }),
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        resource: origin + "/mcp", loginPage: "/sign-in", consentPage: "/consent",
        allowDynamicClientRegistration: true, allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: "infer",
        postLogin: {
          page: "/company",
          shouldRedirect: async ({ session, user, isContinuation }) => {
            if (!isContinuation || !db || typeof session.activeOrganizationId !== "string") return true;
            const row = await db.prepare("SELECT id FROM member WHERE organizationId=? AND userId=?")
              .bind(session.activeOrganizationId, user.id).first();
            return !row;
          },
          consentReferenceId: ({ session }) => {
            if (typeof session.activeOrganizationId !== "string") throw new Error("Select a company");
            return session.activeOrganizationId;
          },
        },
        customAccessTokenClaims: ({ referenceId }) => ({ orgId: referenceId }),
      }),
      cimd({ metadataProfile: "mcp-2026-07-28", fetchClientMetadataResource: clientMetadata }),
    ],
  });
}
