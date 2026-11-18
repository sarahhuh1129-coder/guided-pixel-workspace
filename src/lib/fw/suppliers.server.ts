import type { SupplierDataset } from "./suppliers";

/** Reads supplier records (never private contacts) server-side only; tables have no public access. */
export async function loadSupplierDataset(): Promise<SupplierDataset> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const tables = ["suppliers", "supplier_capabilities", "supplier_materials", "supplier_availability", "supplier_performance", "supplier_commercial", "supplier_portfolio"] as const;
  const res = await Promise.all(tables.map((t) => db.from(t).select("*")));
  const err = res.find((r) => r.error);
  if (err?.error) throw new Error(`Supplier lookup failed: ${err.error.message}`);
  const [suppliers, capabilities, materials, availability, performance, commercial, portfolio] = res.map((r) => (r.data ?? []) as Record<string, unknown>[]);
  return { suppliers: suppliers!, capabilities: capabilities!, materials: materials!, availability: availability!, performance: performance!, commercial: commercial!, portfolio: portfolio!, retrievedAt: new Date().toISOString() };
}
