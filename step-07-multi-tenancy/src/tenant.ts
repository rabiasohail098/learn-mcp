import { z } from "zod";

const identifier = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);

export const tenantContextSchema = z.strictObject({
  orgId: identifier,
  userId: identifier,
  role: z.enum(["admin", "member"]),
  tier: z.enum(["shared", "enterprise"]),
});
export type TenantContext = z.infer<typeof tenantContextSchema>;

export type TenantEnvelope = {
  orgId: string;
  userId: string;
  requestId: string;
};

function part(value: string) {
  if (!/^[A-Za-z0-9._:-]{1,128}$/.test(value)) throw new Error("Invalid tenant name part");
  return value;
}

export function tenantKey(ctx: TenantContext, ...parts: string[]) {
  return ["org", part(ctx.orgId), ...parts.map(part)].join(":");
}

export function tenantObjectName(ctx: TenantContext) {
  return tenantKey(ctx, "state");
}

export function tenantEnvelope(ctx: TenantContext, requestId = crypto.randomUUID()): TenantEnvelope {
  return { orgId: ctx.orgId, userId: ctx.userId, requestId };
}

type DatabaseEnv = {
  DATABASE_URL?: string;
  ENTERPRISE_DATABASE_URL?: string;
  HYPERDRIVE?: { connectionString: string };
  ENTERPRISE_HYPERDRIVE?: { connectionString: string };
};

export function tenantDatabaseUrl(env: DatabaseEnv, ctx: TenantContext) {
  if (ctx.tier === "enterprise") {
    return env.ENTERPRISE_DATABASE_URL || env.ENTERPRISE_HYPERDRIVE?.connectionString || "";
  }
  return env.DATABASE_URL || env.HYPERDRIVE?.connectionString || "";
}

export function tenantDatabaseBinding(ctx: TenantContext) {
  return ctx.tier === "enterprise" ? "ENTERPRISE_HYPERDRIVE" : "HYPERDRIVE";
}
