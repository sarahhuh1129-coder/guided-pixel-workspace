/**
 * find_supplier_options — pure, rule-based matching of customer requirements against
 * supplier database records. Runs on the server (server function + AI route) and on the
 * client against the same server-retrieved records. Missing data is "unknown", never confirmation.
 * Supplier text is treated as data only.
 */
import type { CheckStatus, Check } from "./matching";
import type { DesignState, Material, Finish, Project } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows mirror workbook columns
type Row = any;
export interface SupplierDataset {
  suppliers: Row[]; capabilities: Row[]; materials: Row[]; availability: Row[];
  performance: Row[]; commercial: Row[]; portfolio: Row[];
  retrievedAt: string;
}

export interface SupplierRequirements {
  furnitureType?: "Shelving" | "Storage cabinet" | undefined;
  intendedUse?: string | undefined;
  location?: string | undefined; // region / area name
  widthMm?: number | undefined; heightMm?: number | undefined; depthMm?: number | undefined;
  material?: string | undefined; // supplier material name, e.g. "Oak"
  excludedMaterials?: string[] | undefined;
  finish?: string | undefined; // supplier finish name, e.g. "Clear finish"
  style?: string | undefined;
  budgetMax?: number | undefined; currency?: string | undefined;
  requiredDate?: string | undefined; // ISO date of finished piece
  dateMeaning?: "delivered" | "collection" | undefined;
  essential?: string[] | undefined; // check keys that are essential, e.g. ["timing","budget"]
}

/** Configurable freshness rules (days). */
export const FRESHNESS = { availabilityDays: 7, recordDays: 30 };

export const APP_TO_SUPPLIER_MATERIAL: Partial<Record<Material, string>> = { oak: "Oak", "birch-ply": "Birch plywood" };
export const APP_TO_SUPPLIER_FINISH: Record<Finish, string> = { oil: "Clear finish", lacquer: "Clear finish", "matte-paint": "Painted" };
const SUPPLIER_TO_APP_MATERIAL: Record<string, Material> = { Oak: "oak", "Birch plywood": "birch-ply" };
const LONDON_AREAS = ["london", "croydon", "bromley", "hackney", "camden", "islington", "southwark"];

export interface SupplierOption {
  supplierId: string; supplierName: string; demo: boolean;
  serviceAreas: string[];
  capability: { id: string; furnitureType: string; construction: string; material: string; finish: string; colours: string; features: string; exclusions: string;
    widthMm: [number | null, number | null]; heightMm: [number | null, number | null]; depthMm: [number | null, number | null]; measurement: string } | null;
  materialAvailability: { status: string; sourcingDays: [number | null, number | null]; restock: string | null; note: string } | null;
  workStatus: string; acceptingEnquiries: string; activelySeeking: string;
  openWindows: { slotId: string; from: string; to: string; open: number }[];
  productionDays: { min: number | null; max: number | null; recentAverage: number | null };
  delivery: { offered: string; minDays: number | null; maxDays: number | null; feeBasis: string; pickup: string };
  minimumProjectValue: { amount: number | null; currency: string; label: string };
  reviews: { average: number | null; count: number; scaleMax: number | null; source: string; verification: string; label: string };
  indicativeCompletion: string | null;
  reasons: string[]; unmet: string[];
  checks: Check[]; overall: CheckStatus; stale: boolean;
  sourceUpdated: { supplier: string | null; capability: string | null; availability: string | null; material: string | null };
  retrievedAt: string;
}
export interface SupplierLookup {
  options: SupplierOption[]; // up to three feasible options
  all: SupplierOption[];
  noMatchReasons: { key: string; label: string; suppliersFailing: number; essential: boolean }[];
  retrievedAt: string; demo: boolean;
}

const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const n = (v: unknown): number | null => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
const DAY = 86400000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const fmt = (d: string | Date) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const ageDays = (t: unknown, now: Date) => (t ? (now.getTime() - new Date(String(t)).getTime()) / DAY : Infinity);

function servesArea(areas: string[], loc?: string) {
  if (!loc) return undefined;
  const l = loc.toLowerCase();
  return areas.some((a) => { const x = a.toLowerCase(); return x === l || (l === "london" && LONDON_AREAS.includes(x)); });
}

function evaluate(ds: SupplierDataset, sup: Row, cap: Row | null, req: SupplierRequirements, now: Date): SupplierOption {
  const id = s(sup.supplier_id);
  const checks: Check[] = [];
  const add = (key: string, label: string, status: CheckStatus, detail: string) => checks.push({ key, label, status, detail });
  const areas = s(sup.service_areas).split(";").map((x) => x.trim()).filter(Boolean);
  const mat = ds.materials.find((m) => s(m.supplier_id) === id && (!cap || s(m.material) === s(cap.material))) ?? null;
  const com = ds.commercial.find((c) => s(c.supplier_id) === id) ?? {};
  const perf = ds.performance.filter((p) => s(p.supplier_id) === id).sort((a, b) => s(b.period_end).localeCompare(s(a.period_end)))[0] ?? {};
  const today = iso(now);
  const slots = ds.availability.filter((a) => s(a.supplier_id) === id);
  const openWindows = slots
    .filter((a) => (n(a.open_start_slots) ?? 0) > 0 && s(a.slot_status) === "Open" && s(a.taking_reservations) === "Yes" && s(a.start_window_to) >= today)
    .sort((a, b) => s(a.start_window_from).localeCompare(s(b.start_window_from)))
    .map((a) => ({ slotId: s(a.slot_id), from: s(a.start_window_from), to: s(a.start_window_to), open: n(a.open_start_slots) ?? 0 }));

  // Service area
  const serves = servesArea(areas, req.location);
  if (serves === undefined) add("area", "Service area", "confirm", "Your location isn't set yet.");
  else if (serves) add("area", "Service area", "supported", `Covers ${req.location}.`);
  else add("area", "Service area", "conflict", `Records list ${areas.join(", ")} only.`);

  // Capability (one complete record, never combined)
  if (!cap) add("category", req.furnitureType ?? "Furniture type", "conflict", "No capability record for this furniture type and material.");
  else if (s(cap.offer_status) !== "Offered") add("category", `${s(cap.furniture_type)} (${s(cap.material)})`, "conflict", `Capability is ${s(cap.offer_status).toLowerCase() || "not offered"}.`);
  else add("category", `${s(cap.furniture_type)} (${s(cap.material)})`, "supported", `${s(cap.construction_type)} · ${s(cap.supported_features)}. ${s(cap.exclusions)}.`);

  // Dimensions
  const dims: [string, string, number | undefined, unknown, unknown][] = [
    ["maxWidth", "Width", req.widthMm, cap?.min_width_mm, cap?.max_width_mm],
    ["maxHeight", "Height", req.heightMm, cap?.min_height_mm, cap?.max_height_mm],
    ["maxDepth", "Depth", req.depthMm, cap?.min_depth_mm, cap?.max_depth_mm],
  ];
  for (const [key, lbl, v, lo, hi] of dims) {
    if (v === undefined || !cap) continue;
    const min = n(lo), max = n(hi), label = `${lbl} ${v / 10} cm`;
    if (min === null || max === null) add(key, label, "confirm", "Range not recorded — needs workshop confirmation.");
    else if (v < min || v > max) add(key, label, "conflict", `Supported ${min / 10}–${max / 10} cm.`);
    else add(key, label, "supported", `Supported ${min / 10}–${max / 10} cm.`);
  }

  // Material + availability
  if (req.excludedMaterials?.length && cap && req.excludedMaterials.includes(s(cap.material))) add("material", s(cap.material), "conflict", "You excluded this material.");
  if (req.material) {
    if (!cap || s(cap.material) !== req.material) {
      const offered = [...new Set(ds.capabilities.filter((c) => s(c.supplier_id) === id).map((c) => s(c.material)))];
      add("material", req.material, "conflict", `Offers ${offered.join(", ") || "no recorded materials"}.`);
    } else if (!mat || !mat.availability || s(mat.availability) === "Unknown") add("material", req.material, "confirm", "Offered; current stock unknown.");
    else if (s(mat.availability) === "In stock") add("material", req.material, "supported", "Recorded in stock (not reserved for you).");
    else add("material", req.material, "confirm", `Recorded as ${s(mat.availability).toLowerCase()}${n(mat.sourcing_max_days) !== null ? `; sourcing ${n(mat.sourcing_min_days)}–${n(mat.sourcing_max_days)} days` : ""}${mat.expected_restock_date ? `; restock expected ${fmt(s(mat.expected_restock_date))}` : ""}.`);
  }
  if (req.finish && cap && s(cap.finish) !== req.finish) add("finish", "Finish", "conflict", `Offers ${s(cap.finish)} only for this capability.`);

  // Work status
  const ws = s(sup.work_status);
  if (s(sup.accepting_enquiries) !== "Yes") add("avail", "New projects", "conflict", `Not accepting enquiries (${ws || "status unknown"}).`);
  else if (/fully booked|paused/i.test(ws)) add("avail", "New projects", "conflict", `${ws}.`);
  else if (!ws) add("avail", "New projects", "confirm", "Work status not recorded.");
  else if (/limited/i.test(ws) || s(sup.actively_seeking_work) !== "Yes") add("avail", "New projects", "confirm", `${ws} — selective about new work.`);
  else add("avail", "New projects", "supported", `${ws}, accepting enquiries.`);

  // Production start windows (full windows are never offered)
  if (openWindows.length === 0) add("slots", "Production start", "conflict", "No open production-start windows recorded.");
  else add("slots", "Production start", "confirm", `Next open window ${fmt(openWindows[0]!.from)}–${fmt(openWindows[0]!.to)} (${openWindows[0]!.open} slot${openWindows[0]!.open > 1 ? "s" : ""}). Not reserved.`);

  // Timing vs required finished-piece date
  const prodMax = n(cap?.typical_production_max_days);
  const delMax = n(com.delivery_max_days);
  const sourcing = mat && s(mat.availability) !== "In stock" ? n(mat.sourcing_max_days) : 0;
  let indicativeCompletion: string | null = null;
  if (openWindows.length && prodMax !== null && sourcing !== null && (req.dateMeaning === "collection" || delMax !== null)) {
    const start = Math.max(new Date(openWindows[0]!.from).getTime(), now.getTime() + (sourcing ?? 0) * DAY);
    indicativeCompletion = iso(new Date(start + (prodMax + (req.dateMeaning === "collection" ? 0 : delMax ?? 0)) * DAY));
  }
  if (req.requiredDate) {
    const what = req.dateMeaning === "collection" ? "ready for collection" : "delivered";
    if (!openWindows.length) add("timing", "Finished-piece date", "conflict", "No open start window, so no date can be offered.");
    else if (!indicativeCompletion) add("timing", "Finished-piece date", "confirm", `Can't estimate: ${prodMax === null ? "production time" : delMax === null ? "delivery time" : "material sourcing time"} not recorded. No date is guaranteed.`);
    else if (indicativeCompletion <= req.requiredDate) add("timing", "Finished-piece date", "confirm", `Indicatively ${what} by ~${fmt(indicativeCompletion)} (latest typical). Excludes design approval; requires workshop confirmation.`);
    else add("timing", "Finished-piece date", "conflict", `Indicatively ${what} ~${fmt(indicativeCompletion)}, after your date.`);
  }

  // Budget vs minimum project value
  const minVal = n(com.min_project_value);
  if (req.budgetMax !== undefined) {
    if (minVal === null) add("budget", "Budget", "confirm", "No minimum project value recorded.");
    else if (minVal <= req.budgetMax) add("budget", "Budget", "supported", `Minimum project value £${minVal.toLocaleString()} (a minimum, not a quote).`);
    else add("budget", "Budget", "conflict", `Minimum project value £${minVal.toLocaleString()} exceeds your budget.`);
  }

  // Freshness
  const availUpdated = slots.map((a) => s(a.last_updated_utc)).sort().pop() ?? null;
  const stale = ageDays(sup.last_updated_utc, now) > FRESHNESS.availabilityDays || ageDays(availUpdated, now) > FRESHNESS.availabilityDays
    || (cap ? ageDays(cap.last_updated_utc, now) > FRESHNESS.recordDays : false);
  if (stale) add("fresh", "Record freshness", "confirm", `Workload last updated ${sup.last_updated_utc ? fmt(s(sup.last_updated_utc)) : "unknown"} — reconfirmation requested.`);

  const overall: CheckStatus = checks.some((c) => c.status === "conflict") ? "conflict" : checks.some((c) => c.status === "confirm") ? "confirm" : "supported";
  const avg = n(perf.avg_customer_rating), cnt = n(perf.reviews_count) ?? 0;
  const verification = s(perf.verification_status) || "Unknown";
  const demo = s(sup.record_source) !== "live";
  return {
    supplierId: id, supplierName: s(sup.supplier_name), demo, serviceAreas: areas,
    capability: cap ? { id: s(cap.capability_id), furnitureType: s(cap.furniture_type), construction: s(cap.construction_type), material: s(cap.material), finish: s(cap.finish), colours: s(cap.colours),
      features: s(cap.supported_features), exclusions: s(cap.exclusions), measurement: s(cap.measurement_requirement),
      widthMm: [n(cap.min_width_mm), n(cap.max_width_mm)], heightMm: [n(cap.min_height_mm), n(cap.max_height_mm)], depthMm: [n(cap.min_depth_mm), n(cap.max_depth_mm)] } : null,
    materialAvailability: mat ? { status: s(mat.availability) || "Unknown", sourcingDays: [n(mat.sourcing_min_days), n(mat.sourcing_max_days)], restock: mat.expected_restock_date ? s(mat.expected_restock_date) : null, note: s(mat.notes) } : null,
    workStatus: ws || "Unknown", acceptingEnquiries: s(sup.accepting_enquiries) || "Unknown", activelySeeking: s(sup.actively_seeking_work) || "Unknown",
    openWindows,
    productionDays: { min: n(cap?.typical_production_min_days), max: prodMax, recentAverage: n(perf.avg_production_days) },
    delivery: { offered: s(com.delivery_offered) || "Unknown", minDays: n(com.delivery_min_days), maxDays: delMax, feeBasis: s(com.delivery_fee_basis), pickup: s(com.pickup_available) || "Unknown" },
    minimumProjectValue: { amount: minVal, currency: s(com.currency) || "GBP", label: "Minimum project value — not a quote" },
    reviews: { average: avg, count: cnt, scaleMax: n(perf.rating_scale_max), source: s(perf.review_source), verification,
      label: cnt === 0 ? "No reviews recorded" : `${demo ? "Demo" : ""} ${verification.toLowerCase() === "verified" && !demo ? "verified" : "unverified"} review summary`.trim() },
    indicativeCompletion,
    reasons: checks.filter((c) => c.status === "supported").map((c) => `${c.label}: ${c.detail}`),
    unmet: checks.filter((c) => c.status !== "supported").map((c) => `${c.label}: ${c.detail}`),
    checks, overall, stale,
    sourceUpdated: { supplier: (sup.last_updated_utc as string) ?? null, capability: (cap?.last_updated_utc as string) ?? null, availability: availUpdated, material: (mat?.last_updated_utc as string) ?? null },
    retrievedAt: ds.retrievedAt,
  };
}

export function findSupplierOptions(ds: SupplierDataset, req: SupplierRequirements, now = new Date()): SupplierLookup {
  const type = req.furnitureType ?? "Shelving";
  const all = ds.suppliers.map((sup) => {
    const caps = ds.capabilities.filter((c) => s(c.supplier_id) === s(sup.supplier_id) && s(c.furniture_type) === type);
    if (!caps.length) return evaluate(ds, sup, null, req, now);
    // Evaluate each complete capability on its own and keep the best one.
    const evs = caps.map((c) => evaluate(ds, sup, c, req, now));
    const score = (o: SupplierOption) => o.checks.filter((c) => c.status === "conflict").length * 100 + o.checks.filter((c) => c.status === "confirm").length;
    return evs.sort((a, b) => score(a) - score(b))[0]!;
  });
  const order = { supported: 0, confirm: 1, conflict: 2 };
  const confirms = (o: SupplierOption) => o.checks.filter((c) => c.status === "confirm").length;
  all.sort((a, b) => order[a.overall] - order[b.overall] || confirms(a) - confirms(b) || (b.reviews.average ?? 0) - (a.reviews.average ?? 0));
  const options = all.filter((o) => o.overall !== "conflict").slice(0, 3);
  const fail = new Map<string, { label: string; count: number }>();
  if (!options.length) for (const o of all) for (const c of o.checks) if (c.status === "conflict") {
    const k = fail.get(c.key) ?? { label: c.label.replace(/ \d+ cm$/, ""), count: 0 }; k.count++; fail.set(c.key, k);
  }
  return {
    options, all,
    noMatchReasons: [...fail].map(([key, v]) => ({ key, label: v.label, suppliersFailing: v.count, essential: !!req.essential?.includes(key) })).sort((a, b) => b.suppliersFailing - a.suppliersFailing),
    retrievedAt: ds.retrievedAt, demo: all.every((o) => o.demo),
  };
}

export function requirementsFromProject(p: Project, design: DesignState = p.design): SupplierRequirements {
  const a = p.answers;
  const budgetMax = a.budget === "0-1000" ? 1000 : a.budget === "1000-2500" ? 2500 : a.budget === "2500-5000" ? 5000 : undefined;
  const essential = [a.dateFlex === "essential" && "timing", a.budgetFlex === "essential" && "budget", "area", p.measurements.status !== "missing" && "maxWidth"].filter(Boolean) as string[];
  return {
    furnitureType: design.cupboards ? "Storage cabinet" : "Shelving",
    intendedUse: a.purpose,
    location: a.location && a.location !== "not-sure" ? a.location : undefined,
    widthMm: design.width * 10, heightMm: design.height * 10, depthMm: design.depth * 10,
    material: APP_TO_SUPPLIER_MATERIAL[design.material] ?? design.material,
    finish: APP_TO_SUPPLIER_FINISH[design.finish],
    style: a.style, budgetMax, currency: "GBP",
    requiredDate: a.date && a.date !== "none" ? a.date : undefined, dateMeaning: "delivered", essential,
  };
}

export const appMaterialsOf = (o: SupplierOption, ds: SupplierDataset): Material[] =>
  [...new Set(ds.capabilities.filter((c) => s(c.supplier_id) === o.supplierId && s(c.offer_status) === "Offered").map((c) => SUPPLIER_TO_APP_MATERIAL[s(c.material)]).filter(Boolean) as Material[])];
