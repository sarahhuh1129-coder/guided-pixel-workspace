import type { DesignState, Project, Region } from "./types";
import { DEMO_WORKSHOPS, type Workshop } from "./workshops";
import { MATERIALS } from "./template";
import { findSupplierOptions, requirementsFromProject, appMaterialsOf, type SupplierDataset, type SupplierOption } from "./suppliers";

export type CheckStatus = "supported" | "confirm" | "conflict";
export interface Check { key: string; label: string; status: CheckStatus; detail: string }
export interface Match {
  workshop: Workshop;
  checks: Check[];
  overall: CheckStatus;
  outdated: boolean;
  summary: string;
  option?: SupplierOption; // present when matched against the supplier database
}

export const BUDGETS: Record<string, { label: string; max?: number }> = {
  "0-1000": { label: "Under £1,000", max: 1000 },
  "1000-2500": { label: "£1,000–2,500", max: 2500 },
  "2500-5000": { label: "£2,500–5,000", max: 5000 },
  "5000+": { label: "Over £5,000" },
};

const STALE_DAYS = 90;
const today = () => new Date();

export function weeksUntil(dateIso: string) {
  return (new Date(dateIso).getTime() - today().getTime()) / (7 * 86400000);
}

/** Explicit, rule-based checks of a project against one workshop record. Missing data → "confirm", never assumed. */
export function checkWorkshop(w: Workshop, p: Project, design: DesignState = p.design): Match {
  const a = p.answers;
  const checks: Check[] = [];
  const add = (key: string, label: string, status: CheckStatus, detail: string) => checks.push({ key, label, status, detail });

  const region = a.location as Region | "not-sure" | undefined;
  if (!region || region === "not-sure") add("area", "Service area", "confirm", "Your location isn't set yet.");
  else if (w.serviceAreas.includes(region)) add("area", "Service area", "supported", `Covers ${region}.`);
  else add("area", "Service area", "conflict", `Records list ${w.serviceAreas.join(", ")} only.`);

  if (w.categories.includes("shelving") || w.categories.includes("storage"))
    add("category", "Shelving & storage", "supported", w.construction.join(", "));
  else add("category", "Shelving & storage", "conflict", "Category not offered.");

  const dims: [keyof Workshop["limits"], number, string][] = [
    ["maxWidth", design.width, "Width"], ["maxHeight", design.height, "Height"], ["maxDepth", design.depth, "Depth"],
  ];
  for (const [k, v, lbl] of dims) {
    const lim = w.limits[k];
    if (lim === undefined) add(k, `${lbl} ${v} cm`, "confirm", "No limit recorded — needs workshop confirmation.");
    else if (v <= lim) add(k, `${lbl} ${v} cm`, "supported", `Recorded max ${lim} cm.`);
    else add(k, `${lbl} ${v} cm`, "conflict", `Recorded max ${lim} cm.`);
  }
  if (w.limits.maxColumns !== undefined && design.columns > w.limits.maxColumns)
    add("columns", `${design.columns} bays`, "conflict", `Recorded max ${w.limits.maxColumns} bays.`);

  const mat = MATERIALS[design.material].label;
  if (!w.materials.includes(design.material)) add("material", mat, "conflict", `Offers ${w.materials.map((m) => MATERIALS[m].label).join(", ")}.`);
  else {
    const av = w.materialAvailability?.[design.material];
    if (!av) add("material", mat, "confirm", "Offered; current stock not recorded.");
    else if (av === "in stock") add("material", mat, "supported", "Offered and recorded in stock.");
    else add("material", mat, "confirm", `Offered; recorded as ${av}.`);
  }
  if (!w.finishes.includes(design.finish)) add("finish", "Finish", "conflict", "Finish not offered.");

  if (w.acceptingProjects === undefined) add("avail", "New projects", "confirm", "Availability not recorded.");
  else if (w.acceptingProjects) add("avail", "New projects", "supported", "Accepting new projects.");
  else add("avail", "New projects", "conflict", "Not accepting new projects.");

  if (a.date && a.date !== "none") {
    const avail = weeksUntil(a.date);
    if (w.leadTimeWeeks === undefined || w.deliveryWeeks === undefined) {
      add("timing", "Receipt date", "confirm", `Guidance incomplete (production ${w.leadTimeWeeks ?? "?"} wk, delivery ${w.deliveryWeeks ?? "?"} wk) — timing requires confirmation.`);
    } else {
      const need = w.leadTimeWeeks + w.deliveryWeeks;
      if (need <= avail) add("timing", "Receipt date", "confirm", `Guidance ~${need} wk; you have ~${Math.floor(avail)} wk. Still requires workshop confirmation.`);
      else add("timing", "Receipt date", "conflict", `Guidance ~${need} wk; you have ~${Math.max(0, Math.floor(avail))} wk.`);
    }
  }

  const b = a.budget && BUDGETS[a.budget];
  if (b && b.max !== undefined) {
    if (w.minProjectValue === undefined) add("budget", "Budget", "confirm", "No minimum project value recorded.");
    else if (w.minProjectValue <= b.max) add("budget", "Budget", "supported", `Minimum £${w.minProjectValue.toLocaleString()}.`);
    else add("budget", "Budget", "conflict", `Minimum project value £${w.minProjectValue.toLocaleString()}.`);
  }

  const outdated = (today().getTime() - new Date(w.lastUpdated).getTime()) / 86400000 > STALE_DAYS;
  const overall: CheckStatus = checks.some((c) => c.status === "conflict") ? "conflict" : checks.some((c) => c.status === "confirm") || outdated ? "confirm" : "supported";
  const conflicts = checks.filter((c) => c.status === "conflict");
  const summary = conflicts.length
    ? `Conflicts: ${conflicts.map((c) => c.label).join(", ")}`
    : `${checks.filter((c) => c.status === "supported").length} checks supported, ${checks.filter((c) => c.status === "confirm").length} need confirmation`;
  return { workshop: w, checks, overall, outdated, summary };
}

/** Supplier source: "legacy" = built-in fictional records (tests), dataset = supplier database, "failed" = lookup failed (no matches shown). */
let source: SupplierDataset | "legacy" | "failed" = "legacy";
export function setSupplierSource(s: SupplierDataset | "legacy" | "failed") { source = s; }
export const supplierSource = () => source;

function optionToMatch(o: SupplierOption, ds: SupplierDataset): Match {
  const c = o.capability;
  const workshop: Workshop = {
    id: o.supplierId, demo: o.demo, name: `${o.supplierName}${o.demo ? " (demo data)" : ""}`,
    serviceAreas: o.serviceAreas as Region[],
    profile: c ? `${c.construction} ${c.furnitureType.toLowerCase()} in ${c.material} · ${c.features} · ${c.exclusions}` : "No matching capability record.",
    categories: c ? [c.furnitureType.toLowerCase()] : [], construction: c ? [c.construction] : [],
    materials: appMaterialsOf(o, ds), finishes: [], limits: {},
    portfolio: [], lastUpdated: o.sourceUpdated.supplier ?? o.retrievedAt,
    ...(o.minimumProjectValue.amount !== null ? { pricingNote: `Minimum project value £${o.minimumProjectValue.amount.toLocaleString()} (not a quote)` } : {}),
  };
  const conflicts = o.checks.filter((x) => x.status === "conflict");
  return { workshop, checks: o.checks, overall: o.overall, outdated: o.stale, option: o,
    summary: conflicts.length ? `Conflicts: ${conflicts.map((x) => x.label).join(", ")}` : `${o.checks.filter((x) => x.status === "supported").length} checks supported, ${o.checks.filter((x) => x.status === "confirm").length} need confirmation` };
}

export function matchAll(p: Project, design: DesignState = p.design): Match[] {
  if (source === "failed") return [];
  if (source !== "legacy") { const ds = source; return findSupplierOptions(ds, requirementsFromProject(p, design)).all.map((o) => optionToMatch(o, ds)); }
  const order = { supported: 0, confirm: 1, conflict: 2 };
  return DEMO_WORKSHOPS.map((w) => checkWorkshop(w, p, design)).sort((x, y) => order[x.overall] - order[y.overall]);
}

export const viable = (ms: Match[]) => ms.filter((m) => m.overall !== "conflict");

export interface Conflict { key: string; message: string; options: { id: string; label: string }[] }

/** Essential requirements that no recorded workshop can meet. Must be resolved before detailed design. */
export function essentialConflicts(p: Project, ms: Match[]): Conflict[] {
  const out: Conflict[] = [];
  const allFail = (key: string) => ms.length > 0 && ms.every((m) => m.checks.find((c) => c.key === key)?.status === "conflict");
  const ack = (k: string) => !!p.acknowledged[k];
  if (p.answers.dateFlex === "essential" && allFail("timing") && !ack("timing"))
    out.push({ key: "timing", message: "Your essential receipt date is earlier than every workshop's recorded production and delivery guidance.", options: [
      { id: "flex", label: "Make the date flexible" }, { id: "change", label: "Choose a different date" }, { id: "designer", label: "Ask a designer" } ] });
  if (p.answers.budgetFlex === "essential" && allFail("budget") && !ack("budget"))
    out.push({ key: "budget", message: "Your fixed budget is below every recorded workshop minimum. (No price is quoted here — artisans quote later.)", options: [
      { id: "flex", label: "Make budget flexible" }, { id: "change", label: "Change budget" }, { id: "designer", label: "Ask a designer" } ] });
  if (allFail("area") && !ack("area"))
    out.push({ key: "area", message: "No recorded workshop serves your area yet.", options: [
      { id: "change", label: "Change location" }, { id: "designer", label: "Ask a designer" } ] });
  if (p.measurements.status !== "missing" && allFail("maxWidth") && !ack("maxWidth"))
    out.push({ key: "maxWidth", message: "Your measured width is larger than every recorded workshop limit.", options: [
      { id: "designer", label: "Ask a designer (e.g. split into units)" }, { id: "change", label: "Re-enter measurements" } ] });
  return out;
}
