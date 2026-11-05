import { createClient } from "@supabase/supabase-js";
import type { SupplierDataset } from "./suppliers";

/** Reads public supplier records (never private contacts) with the publishable key. */
export async function loadSupplierDataset(): Promise<SupplierDataset> {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const h = new Headers(init?.headers);
      if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
      h.set("apikey", key);
      return fetch(input, { ...init, headers: h });
    } },
  });
  const tables = ["suppliers", "supplier_capabilities", "supplier_materials", "supplier_availability", "supplier_performance", "supplier_commercial", "supplier_portfolio"] as const;
  const res = await Promise.all(tables.map((t) => db.from(t).select("*")));
  const err = res.find((r) => r.error);
  if (err?.error) throw new Error(`Supplier lookup failed: ${err.error.message}`);
  const [suppliers, capabilities, materials, availability, performance, commercial, portfolio] = res.map((r) => (r.data ?? []) as Record<string, unknown>[]);
  return { suppliers: suppliers!, capabilities: capabilities!, materials: materials!, availability: availability!, performance: performance!, commercial: commercial!, portfolio: portfolio!, retrievedAt: new Date().toISOString() };
}
