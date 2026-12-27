import type { Client } from "./postgres";
import { z } from "zod";

export const settingsSchema = z.strictObject({
  currency: z.string().regex(/^[A-Z]{3}$/),
  fiscalYearStart: z.number().int().min(1).max(12),
  salesThreshold: z.string().regex(/^\d+(\.\d{1,2})?$/),
});
export type CompanySettings = z.infer<typeof settingsSchema>;

export const defaultSettings: CompanySettings = {
  currency: "PKR", fiscalYearStart: 1, salesThreshold: "100000.00",
};

export const updateSettingsInput = z.strictObject({
  currency: z.string().regex(/^[A-Z]{3}$/).optional(),
  fiscalYearStart: z.number().int().min(1).max(12).optional(),
  salesThreshold: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
}).refine(value => Object.keys(value).length > 0, "At least one setting is required");

export async function getSettings(db: Client, orgId: string) {
  const row = await db.query(
    "SELECT currency, fiscal_year_start AS \"fiscalYearStart\", sales_threshold::text AS \"salesThreshold\" FROM public.company_settings WHERE org_id=$1",
    [orgId],
  );
  if (!row.rowCount) return defaultSettings;
  return settingsSchema.parse({
    currency: row.rows[0].currency,
    fiscalYearStart: Number(row.rows[0].fiscalYearStart),
    salesThreshold: String(row.rows[0].salesThreshold),
  });
}

export async function updateSettings(db: Client, orgId: string, raw: unknown) {
  const patch = updateSettingsInput.parse(raw);
  const current = await getSettings(db, orgId);
  const next = settingsSchema.parse({ ...current, ...patch });
  await db.query(`
    INSERT INTO public.tenants (org_id,tier,database_binding)
    VALUES ($1,'shared','HYPERDRIVE')
    ON CONFLICT (org_id) DO NOTHING`, [orgId]);
  await db.query(`
    INSERT INTO public.company_settings (org_id,currency,fiscal_year_start,sales_threshold)
    VALUES ($1,$2,$3,$4)
    ON CONFLICT (org_id) DO UPDATE SET currency=EXCLUDED.currency,
      fiscal_year_start=EXCLUDED.fiscal_year_start,
      sales_threshold=EXCLUDED.sales_threshold`,
    [orgId, next.currency, next.fiscalYearStart, next.salesThreshold]);
  return next;
}
