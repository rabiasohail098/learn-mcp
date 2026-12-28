import type { Client } from "pg";
import { z } from "zod";

// Only these fixed SQL fragments are composed. All caller values are bound.
const lines = ` FROM public.orders o
  JOIN public.order_items i USING (org_id,order_id)
  JOIN public.customers c USING (org_id,customer_id)
  JOIN public.products p USING (org_id,sku)
  JOIN public.categories k USING (org_id,category_id)
  WHERE o.org_id=$1 AND ($2::text IS NULL OR to_char(o.ordered_on,'YYYY-MM')=$2) `;
const revenue = "sum(i.quantity*i.unit_price)";
const questions = {
  monthly_revenue: `SELECT to_char(o.ordered_on,'YYYY-MM') AS month, ${revenue} AS revenue
    ${lines} GROUP BY 1 ORDER BY 1`,
  top_products: `SELECT p.sku, p.product_name, sum(i.quantity) AS units, ${revenue} AS revenue
    ${lines} GROUP BY 1,2 ORDER BY units DESC, p.sku`,
  best_customers: `SELECT c.customer_id,c.customer_name, ${revenue} AS revenue
    ${lines} GROUP BY 1,2 ORDER BY revenue DESC, c.customer_id`,
  revenue_by_city: `SELECT c.city, ${revenue} AS revenue ${lines} GROUP BY 1 ORDER BY 1`,
  revenue_by_category: `SELECT k.category_name, ${revenue} AS revenue
    ${lines} GROUP BY 1 ORDER BY revenue DESC, k.category_name`,
  order_totals: `SELECT o.order_id::text, to_char(o.ordered_on,'YYYY-MM-DD') AS sold_on,
    c.customer_name, ${revenue} AS revenue ${lines}
    GROUP BY o.order_id,o.ordered_on,c.customer_name ORDER BY o.ordered_on DESC,o.order_id DESC`,
  average_order_value: `SELECT round(avg(total),2) AS average_order_value
    FROM (SELECT ${revenue} AS total ${lines} GROUP BY o.order_id) totals HAVING count(*)>0`,
  repeat_customers: `SELECT c.customer_id,c.customer_name,count(DISTINCT o.order_id) AS orders
    ${lines} GROUP BY 1,2 HAVING count(DISTINCT o.order_id)>1 ORDER BY orders DESC,c.customer_id`,
  monthly_orders: `SELECT to_char(o.ordered_on,'YYYY-MM') AS month,count(DISTINCT o.order_id) AS orders
    ${lines} GROUP BY 1 ORDER BY 1`,
  price_changes: `SELECT p.sku,p.product_name,i.unit_price AS sale_price,p.catalog_price,sum(i.quantity) AS units
    ${lines} AND i.unit_price<>p.catalog_price GROUP BY 1,2,3,4 ORDER BY 1,3`,
};
type Question = keyof typeof questions;
export const question = z.enum(Object.keys(questions) as [Question, ...Question[]]);
const month = z.string().regex(/^[1-9][0-9]{3}-(0[1-9]|1[0-2])$/);
export const reportInput = z.strictObject({
  question: question.describe("Choose a fixed report. Top products ranks units, best customers ranks revenue."),
  month: month.optional().describe("Optional YYYY-MM. Omit for all sales. The sample covers 2026."),
});
export const reportOutput = z.strictObject({
  question, month: month.nullable(), currency: z.literal("PKR"),
  rows: z.array(z.record(z.string(), z.string())).max(50), truncated: z.boolean(),
});
export async function report(db: Client, org: string, input: z.infer<typeof reportInput>) {
  const { question, month } = reportInput.parse(input);
  const { rows } = await db.query(questions[question] + " LIMIT 51", [org,month ?? null]);
  return reportOutput.parse({ question, month: month ?? null, currency: "PKR",
    rows: rows.slice(0,50), truncated: rows.length > 50 });
}

export const schemaOutput = z.strictObject({ tables: z.array(z.strictObject({
  name: z.string(), columns: z.array(z.string()), keys: z.array(z.string()),
})) });
export async function describe(db: Client) {
  // Metadata is shared by design. Never enumerate auth tables or customer rows.
  const { rows } = await db.query(`SELECT t.relname AS name,
    ARRAY(SELECT a.attname || ' ' || format_type(a.atttypid,a.atttypmod)
          FROM pg_attribute a WHERE a.attrelid=t.oid AND a.attnum>0 AND NOT a.attisdropped
          ORDER BY a.attnum) AS columns,
    ARRAY(SELECT pg_get_constraintdef(c.oid) FROM pg_constraint c
          WHERE c.conrelid=t.oid AND c.contype IN ('p','f','u') ORDER BY c.conname) AS keys
    FROM pg_class t WHERE t.relnamespace='public'::regnamespace AND t.relkind='r'
      AND t.relname IN ('customers','orders','order_items','products','categories')
    ORDER BY t.relname`);
  return schemaOutput.parse({ tables: rows });
}

const cities = z.array(z.strictObject({ city: z.string(), revenue: z.string() }));
export const comparisonOutput = z.strictObject({
  question: z.literal("revenue_by_city"), currency: z.literal("PKR"),
  flat: cities, normalized: cities,
  conflicts: z.array(z.strictObject({ customer_name: z.string(), cities: z.array(z.string()) })),
  differences: z.array(z.strictObject({ city: z.string(), change: z.string() })),
  singleOrderCustomers: z.array(z.string()),
  explanation: z.string(),
});
export async function compareDesigns(db: Client, org: string) {
  // Split independently of the 1NF import so a bad conversion is observable.
  const flat = await db.query(`SELECT f.city, sum(q::integer*price::numeric)::numeric(18,2) AS revenue
    FROM staging.flat_sales f
    CROSS JOIN LATERAL unnest(string_to_array(f.quantity,'|'),string_to_array(f.unit_price,'|')) x(q,price)
    WHERE f.org_id=$1 GROUP BY f.city ORDER BY f.city LIMIT 51`, [org]);
  const normalized = await report(db, org, { question: "revenue_by_city" });
  if (flat.rows.length > 50 || normalized.truncated) throw new Error("Comparison too large");
  const conflicts = await db.query(`SELECT customer_name,array_agg(DISTINCT city ORDER BY city) AS cities
    FROM staging.flat_sales WHERE org_id=$1 GROUP BY customer_id,customer_name
    HAVING count(DISTINCT city)>1 ORDER BY customer_id LIMIT 10`,[org]);
  const single = await db.query(`SELECT customer_name FROM staging.flat_sales
    WHERE org_id=$1 GROUP BY customer_id,customer_name
    HAVING count(DISTINCT order_id)=1 ORDER BY customer_id LIMIT 10`,[org]);
  const totals = (rows: { city: string; revenue: string }[]) =>
    new Map(rows.map(r => [r.city, BigInt(r.revenue.replace(".", ""))]));
  const a = totals(cities.parse(flat.rows));
  const b = totals(cities.parse(normalized.rows));
  const differences = [...new Set([...a.keys(), ...b.keys()])].flatMap(city => {
    const delta = (b.get(city) ?? 0n) - (a.get(city) ?? 0n);
    const cents = (delta < 0n ? -delta : delta).toString().padStart(3,"0");
    return delta === 0n ? [] : [{ city, change: (delta < 0n ? "-" : "") + cents.slice(0,-2) + "." + cents.slice(-2) }];
  });
  return comparisonOutput.parse({
    question: "revenue_by_city", currency: "PKR", flat: flat.rows, normalized: normalized.rows,
    differences, conflicts: conflicts.rows, singleOrderCustomers: single.rows.map(row => row.customer_name),
    explanation: "Change is normalized minus flat. The import uses the latest customer city for all orders. " +
      "Repeated city values can disagree. The sheet requires an order to add a customer. " +
      "Deleting the only order loses the customer record. Examples are limited to ten per anomaly.",
  });
}
