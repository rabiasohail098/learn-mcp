import type { Client } from "./postgres";
import { z } from "zod";

const date = z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/);
const cursorSchema = z.string().min(1).max(256);

export const listOrdersInput = z.strictObject({
  from: date.optional().describe("Inclusive YYYY-MM-DD start date."),
  to: date.optional().describe("Inclusive YYYY-MM-DD end date."),
  customerId: z.string().trim().min(1).max(128).optional(),
  sku: z.string().trim().min(1).max(128).optional(),
  limit: z.number().int().min(1).max(50).optional(),
  cursor: cursorSchema.optional().describe("Cursor returned by the previous page."),
});

const order = z.strictObject({
  orderId: z.string(), soldOn: z.string(), customerId: z.string(), customerName: z.string(),
  revenue: z.string(), itemCount: z.string(),
});
export const listOrdersOutput = z.strictObject({ orders: z.array(order).max(50), nextCursor: z.string().nullable() });

function encodeCursor(orderedOn: string, orderId: string) {
  return btoa(JSON.stringify({ orderedOn, orderId })).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function decodeCursor(value: string) {
  try {
    const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
    const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
    const parsed = JSON.parse(atob(padded)) as { orderedOn?: unknown; orderId?: unknown };
    if (typeof parsed.orderedOn !== "string" || typeof parsed.orderId !== "string" || !date.safeParse(parsed.orderedOn).success) {
      throw new Error("bad cursor");
    }
    const orderId = Number(parsed.orderId);
    if (!Number.isInteger(orderId) || orderId < 0) throw new Error("bad cursor");
    return { orderedOn: parsed.orderedOn, orderId };
  } catch {
    throw new Error("Invalid order cursor. Start again without a cursor.");
  }
}

export async function listOrders(db: Client, org: string, raw: z.infer<typeof listOrdersInput>) {
  const input = listOrdersInput.parse(raw);
  const limit = input.limit ?? 20;
  const cursor = input.cursor ? decodeCursor(input.cursor) : null;
  const { rows } = await db.query(`
    SELECT o.order_id::text AS "orderId", to_char(o.ordered_on,'YYYY-MM-DD') AS "soldOn",
      c.customer_id AS "customerId", c.customer_name AS "customerName",
      sum(i.quantity*i.unit_price)::numeric(18,2)::text AS revenue,
      count(*)::text AS "itemCount"
    FROM public.orders o
    JOIN public.order_items i USING (org_id, order_id)
    JOIN public.customers c USING (org_id, customer_id)
    WHERE o.org_id=$1
      AND ($2::date IS NULL OR o.ordered_on >= $2::date)
      AND ($3::date IS NULL OR o.ordered_on <= $3::date)
      AND ($4::text IS NULL OR o.customer_id=$4)
      AND ($5::text IS NULL OR EXISTS (
        SELECT 1 FROM public.order_items filter_i
        WHERE filter_i.org_id=o.org_id AND filter_i.order_id=o.order_id AND filter_i.sku=$5
      ))
      AND ($6::date IS NULL OR o.ordered_on < $6::date OR (o.ordered_on=$6::date AND o.order_id < $7::integer))
    GROUP BY o.order_id,o.ordered_on,c.customer_id,c.customer_name
    ORDER BY o.ordered_on DESC,o.order_id DESC
    LIMIT $8`, [org, input.from ?? null, input.to ?? null, input.customerId ?? null, input.sku ?? null,
      cursor?.orderedOn ?? null, cursor?.orderId ?? null, limit + 1]);
  const page = rows.slice(0, limit).map(row => ({ ...row, revenue: String(row.revenue), itemCount: String(row.itemCount) }));
  const next = rows.length > limit && page.length ? encodeCursor(page.at(-1)!.soldOn, page.at(-1)!.orderId) : null;
  return listOrdersOutput.parse({ orders: page, nextCursor: next });
}

export const summaryInput = z.strictObject({
  groupBy: z.enum(["month", "product", "customer"]),
  month: date.regex(/^[0-9]{4}-(0[1-9]|1[0-2])-01$/).optional().describe("First day of YYYY-MM, for a monthly filter."),
});
export const summaryOutput = z.strictObject({
  groupBy: z.enum(["month", "product", "customer"]), month: z.string().nullable(), currency: z.literal("PKR"),
  rows: z.array(z.record(z.string(), z.string())).max(50),
});

export async function salesSummary(db: Client, org: string, raw: z.infer<typeof summaryInput>) {
  const input = summaryInput.parse(raw);
  const select = input.groupBy === "month"
    ? "to_char(o.ordered_on,'YYYY-MM') AS label"
    : input.groupBy === "product"
      ? "p.product_name AS label"
      : "c.customer_name AS label";
  const { rows } = await db.query(`
    SELECT ${select}, sum(i.quantity*i.unit_price)::numeric(18,2)::text AS revenue,
      sum(i.quantity)::text AS units, count(DISTINCT o.order_id)::text AS orders
    FROM public.orders o
    JOIN public.order_items i USING (org_id, order_id)
    JOIN public.customers c USING (org_id, customer_id)
    JOIN public.products p USING (org_id, sku)
    WHERE o.org_id=$1 AND ($2::date IS NULL OR o.ordered_on >= $2::date)
    GROUP BY label ORDER BY revenue DESC,label LIMIT 51`, [org, input.month ?? null]);
  if (rows.length > 50) throw new Error("Summary too large. Narrow the request.");
  return summaryOutput.parse({ groupBy: input.groupBy, month: input.month ? input.month.slice(0,7) : null,
    currency: "PKR", rows: rows.map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, String(value)]))) });
}

export const createOrderInput = z.strictObject({
  orderedOn: date,
  customerId: z.string().trim().min(1).max(128),
  items: z.array(z.strictObject({ sku: z.string().trim().min(1).max(128), quantity: z.number().int().min(1).max(100000) }))
    .min(1).max(50).superRefine((items, ctx) => {
      const seen = new Set<string>();
      items.forEach((item, index) => { if (seen.has(item.sku)) ctx.addIssue({ code: "custom", path: [index, "sku"], message: "Duplicate SKU" }); seen.add(item.sku); });
    }),
});
export const createOrderOutput = z.strictObject({
  orderId: z.string(), soldOn: z.string(), customerId: z.string(), total: z.string(),
  items: z.array(z.strictObject({ sku: z.string(), quantity: z.string(), unitPrice: z.string() })),
});

export async function createOrder(db: Client, org: string, raw: z.infer<typeof createOrderInput>) {
  const input = createOrderInput.parse(raw);
  await db.query("SELECT pg_advisory_xact_lock(hashtext($1))", [org]);
  const customer = await db.query("SELECT 1 FROM public.customers WHERE org_id=$1 AND customer_id=$2", [org, input.customerId]);
  const skus = input.items.map(item => item.sku);
  const products = await db.query("SELECT sku,catalog_price::numeric(12,2)::text AS price FROM public.products WHERE org_id=$1 AND sku=ANY($2::text[])", [org, skus]);
  if (!customer.rowCount || products.rowCount !== skus.length) throw new Error("Order could not be created: customer or product not found.");
  const prices = new Map(products.rows.map(row => [String(row.sku), String(row.price)]));
  const next = await db.query("SELECT (COALESCE(MAX(order_id),1000)+1)::text AS id FROM public.orders WHERE org_id=$1", [org]);
  const orderId = String(next.rows[0].id);
  await db.query("INSERT INTO public.orders(org_id,order_id,ordered_on,customer_id) VALUES ($1,$2,$3,$4)", [org, orderId, input.orderedOn, input.customerId]);
  let total = 0;
  const items = [];
  for (const item of input.items) {
    const unitPrice = prices.get(item.sku)!;
    await db.query("INSERT INTO public.order_items(org_id,order_id,sku,quantity,unit_price) VALUES ($1,$2,$3,$4,$5)", [org, orderId, item.sku, item.quantity, unitPrice]);
    total += item.quantity * Number(unitPrice);
    items.push({ sku: item.sku, quantity: String(item.quantity), unitPrice });
  }
  return createOrderOutput.parse({ orderId, soldOn: input.orderedOn, customerId: input.customerId, total: total.toFixed(2), items });
}
