import { describe, it, expect } from "vitest";
import { findSupplierOptions, type SupplierDataset } from "@/lib/fw/suppliers";

const NOW = new Date("2026-11-05T12:00:00Z");
const upd = "2026-11-05T09:00:00Z";
function ds(over: Partial<{ booked: number; delivery: number | null; supplierUpdated: string }> = {}): SupplierDataset {
  const total = 3, booked = over.booked ?? 1;
  return {
    retrievedAt: NOW.toISOString(),
    suppliers: [{ supplier_id: "S1", supplier_name: "Demo Oak", service_areas: "London", work_status: "Available", accepting_enquiries: "Yes", actively_seeking_work: "Yes", last_updated_utc: over.supplierUpdated ?? upd, record_source: "demo" }],
    capabilities: [{ capability_id: "C1", supplier_id: "S1", furniture_type: "Shelving", construction_type: "Freestanding", material: "Oak", finish: "Clear finish", min_width_mm: 400, max_width_mm: 2200, min_height_mm: 400, max_height_mm: 2400, min_depth_mm: 200, max_depth_mm: 600, typical_production_min_days: 10, typical_production_max_days: 18, offer_status: "Offered", last_updated_utc: upd }],
    materials: [{ supplier_id: "S1", material: "Oak", availability: "In stock", last_updated_utc: upd }],
    availability: [{ slot_id: "A1", supplier_id: "S1", start_window_from: "2026-11-09", start_window_to: "2026-11-15", total_start_slots: total, booked_start_slots: booked, open_start_slots: total - booked, slot_status: booked >= total ? "Full" : "Open", taking_reservations: "Yes", last_updated_utc: upd }],
    performance: [{ supplier_id: "S1", period_end: "2026-10-31", reviews_count: 10, avg_customer_rating: 4.7, rating_scale_max: 5, verification_status: "Unverified", review_source: "Demo supplier-uploaded review summary" }],
    commercial: [{ supplier_id: "S1", currency: "GBP", min_project_value: 450, delivery_offered: "By arrangement", delivery_min_days: 2, delivery_max_days: "delivery" in over ? over.delivery : 5 }],
    portfolio: [],
  };
}
const base = { location: "London", widthMm: 1200, heightMm: 2000, depthMm: 350, material: "Oak", finish: "Clear finish" };

describe("find_supplier_options", () => {
  it("returns a feasible option for a supported configuration", () => {
    expect(findSupplierOptions(ds(), base, NOW).options).toHaveLength(1);
  });
  it("excludes unsupported materials", () => {
    expect(findSupplierOptions(ds(), { ...base, material: "Walnut" }, NOW).options).toHaveLength(0);
  });
  it("excludes dimensions outside the capability range", () => {
    const r = findSupplierOptions(ds(), { ...base, widthMm: 2500 }, NOW);
    expect(r.options).toHaveLength(0);
    expect(r.noMatchReasons[0]?.key).toBe("maxWidth");
  });
  it("does not offer a full production window", () => {
    const r = findSupplierOptions(ds({ booked: 3 }), base, NOW);
    expect(r.all[0]!.openWindows).toHaveLength(0);
    expect(r.options).toHaveLength(0);
  });
  it("changing availability changes recommendations", () => {
    expect(findSupplierOptions(ds({ booked: 1 }), base, NOW).options).toHaveLength(1);
    expect(findSupplierOptions(ds({ booked: 3 }), base, NOW).options).toHaveLength(0);
  });
  it("missing delivery time never produces a deadline", () => {
    const o = findSupplierOptions(ds({ delivery: null }), { ...base, requiredDate: "2027-03-01" }, NOW).all[0]!;
    expect(o.indicativeCompletion).toBeNull();
    expect(o.checks.find((c) => c.key === "timing")?.status).toBe("confirm");
  });
  it("a date that fits is still only 'confirm', never supported", () => {
    const o = findSupplierOptions(ds(), { ...base, requiredDate: "2027-03-01" }, NOW).all[0]!;
    expect(o.checks.find((c) => c.key === "timing")?.status).toBe("confirm");
  });
  it("flags stale availability", () => {
    expect(findSupplierOptions(ds({ supplierUpdated: "2026-10-20T10:00:00Z" }), base, NOW).all[0]!.stale).toBe(true);
  });
  it("demo reviews are never labelled verified", () => {
    expect(findSupplierOptions(ds(), base, NOW).all[0]!.reviews.label).toMatch(/unverified/i);
  });
  it("budget below the minimum project value conflicts", () => {
    const o = findSupplierOptions(ds(), { ...base, budgetMax: 300 }, NOW).all[0]!;
    expect(o.checks.find((c) => c.key === "budget")?.status).toBe("conflict");
  });
});
