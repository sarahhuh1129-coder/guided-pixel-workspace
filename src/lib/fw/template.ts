import type { DesignState, Finish, Material } from "./types";

// Shelving/storage is the initial supported template. Other categories plug in as new modules.
export const SHELVING_RULES = {
  width: { min: 40, max: 360 },
  height: { min: 60, max: 260 },
  depth: { min: 20, max: 60 },
  columns: { min: 1, max: 6 },
  shelves: { min: 1, max: 8 },
  cupboardHeight: { min: 40, max: 100 },
  maxBayWidth: 100, // cm; wider unsupported spans sag
};

export const MATERIALS: Record<Material, { label: string; color: string }> = {
  oak: { label: "Solid oak", color: "#c49a6c" },
  walnut: { label: "American walnut", color: "#6b4630" },
  ash: { label: "White ash", color: "#dcc7a4" },
  "birch-ply": { label: "Birch plywood", color: "#e3cfa5" },
  "painted-mdf": { label: "Painted MDF", color: "#9aa58c" },
};
export const FINISHES: Record<Finish, string> = {
  oil: "Hardwax oil",
  lacquer: "Matt lacquer",
  "matte-paint": "Matt paint",
};
export const PAINT_COLOURS = [
  { name: "Sage", hex: "#9aa58c" },
  { name: "Chalk", hex: "#e9e4d8" },
  { name: "Ink", hex: "#2f3640" },
  { name: "Clay", hex: "#b57a5c" },
];

export const DEFAULT_DESIGN: DesignState = {
  template: "shelving",
  width: 160,
  height: 200,
  depth: 35,
  columns: 2,
  shelves: 4,
  cupboards: false,
  cupboardHeight: 70,
  material: "oak",
  finish: "oil",
  colour: "#9aa58c",
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Applies template rules. Returns the valid design plus notes about anything adjusted. */
export function validateDesign(d: DesignState): { design: DesignState; notes: string[] } {
  const r = SHELVING_RULES;
  const notes: string[] = [];
  const out = { ...d };
  for (const k of ["width", "height", "depth", "columns", "shelves", "cupboardHeight"] as const) {
    const v = Math.round(out[k]);
    const c = clamp(v, r[k].min, r[k].max);
    if (c !== v) notes.push(`${k} limited to ${c}${k === "columns" || k === "shelves" ? "" : " cm"} (template range ${r[k].min}–${r[k].max}).`);
    out[k] = c;
  }
  if (out.cupboards && out.cupboardHeight > out.height - 30) {
    out.cupboardHeight = Math.max(r.cupboardHeight.min, out.height - 30);
    notes.push(`Cupboard height reduced to ${out.cupboardHeight} cm to leave room for shelves.`);
  }
  const minCols = Math.ceil(out.width / r.maxBayWidth);
  if (out.columns < minCols) {
    out.columns = Math.min(r.columns.max, minCols);
    notes.push(`Bays can't be wider than ${r.maxBayWidth} cm, so columns increased to ${out.columns}.`);
  }
  if (out.material === "painted-mdf") out.finish = "matte-paint";
  else if (out.finish === "matte-paint") out.finish = "oil";
  return { design: out, notes };
}
