import { z } from "zod";

// A token selects the company. D1 decides whether membership still exists.
const identifier = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
export const actorSchema = z.strictObject({
  orgId: identifier, userId: identifier, role: z.enum(["admin", "member"]),
});
export type Actor = z.infer<typeof actorSchema>;
const identity = z.object({ sub: identifier, orgId: identifier });

export async function currentActor(db: D1Database, verifiedClaims: unknown): Promise<Actor | null> {
  const parsed = identity.safeParse(verifiedClaims);
  if (!parsed.success) return null;
  const { sub: userId, orgId } = parsed.data;
  const row = await db.prepare(
    "SELECT role FROM member WHERE organizationId = ? AND userId = ? LIMIT 1",
  ).bind(orgId, userId).first<{ role: string }>();
  const actor = actorSchema.safeParse({ orgId, userId, role: row?.role });
  return actor.success ? actor.data : null;
}

export function notePrefix(actor: Actor) {
  return `org:${actor.orgId}:user:${actor.userId}:note:`;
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
