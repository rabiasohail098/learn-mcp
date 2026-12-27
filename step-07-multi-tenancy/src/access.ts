import { z } from "zod";
import type { TenantContext } from "./tenant";

// A token selects the company. D1 decides whether membership still exists.
const identifier = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
export const actorSchema = z.strictObject({
  orgId: identifier, userId: identifier, role: z.enum(["admin", "member"]),
  tier: z.enum(["shared", "enterprise"]).default("shared"),
});
export type Actor = TenantContext;
const identity = z.object({ sub: identifier, orgId: identifier });

export async function currentActor(db: D1Database, verifiedClaims: unknown): Promise<Actor | null> {
  const parsed = identity.safeParse(verifiedClaims);
  if (!parsed.success) return null;
  const { sub: userId, orgId } = parsed.data;
  const row = await db.prepare(
    "SELECT m.role, COALESCE(t.tier, 'shared') AS tier FROM member m " +
      "LEFT JOIN tenant_config t ON t.organizationId = m.organizationId " +
      "WHERE m.organizationId = ? AND m.userId = ? LIMIT 1",
  ).bind(orgId, userId).first<{ role: string; tier: string }>();
  const actor = actorSchema.safeParse({ orgId, userId, role: row?.role, tier: row?.tier });
  return actor.success ? actor.data : null;
}


export const memberPage = z.object({
  members: z.array(z.object({ name: z.string(), role: z.string() })),
  nextOffset: z.number().int().nullable(),
});

export async function companyMembers(db: D1Database, actor: Actor, offset: number) {
  if (actor.role !== "admin") return null;
  const page = await db.prepare(
    'SELECT u.name, m.role FROM member m INNER JOIN "user" u ON u.id = m.userId ' +
    'WHERE m.organizationId = ? ORDER BY m.id LIMIT 21 OFFSET ?',
  ).bind(actor.orgId, offset).all();
  return memberPage.parse({
    members: page.results.slice(0, 20),
    nextOffset: page.results.length > 20 ? offset + 20 : null,
  });
}
