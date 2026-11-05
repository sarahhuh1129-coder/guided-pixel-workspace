import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { findSupplierOptions, type SupplierRequirements } from "./suppliers";

/** Fresh public supplier records for client-side rechecks. */
export const getSupplierDataset = createServerFn({ method: "GET" }).handler(async () => {
  const { loadSupplierDataset } = await import("./suppliers.server");
  return loadSupplierDataset();
});

const reqSchema = z.object({
  furnitureType: z.enum(["Shelving", "Storage cabinet"]).optional(),
  intendedUse: z.string().max(200).optional(), location: z.string().max(100).optional(),
  widthMm: z.number().positive().max(10000).optional(), heightMm: z.number().positive().max(10000).optional(), depthMm: z.number().positive().max(5000).optional(),
  material: z.string().max(60).optional(), excludedMaterials: z.array(z.string().max(60)).max(20).optional(),
  finish: z.string().max(60).optional(), style: z.string().max(100).optional(),
  budgetMax: z.number().nonnegative().optional(), currency: z.string().max(3).optional(),
  requiredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), dateMeaning: z.enum(["delivered", "collection"]).optional(),
  essential: z.array(z.string().max(30)).max(20).optional(),
});

/** find_supplier_options: server-side lookup returning up to three feasible options. */
export const findSupplierOptionsFn = createServerFn({ method: "POST" })
  .inputValidator((input: SupplierRequirements) => reqSchema.parse(input))
  .handler(async ({ data }) => {
    const { loadSupplierDataset } = await import("./suppliers.server");
    const ds = await loadSupplierDataset();
    const r = findSupplierOptions(ds, data);
    return { options: r.options, noMatchReasons: r.noMatchReasons, retrievedAt: r.retrievedAt, demo: r.demo };
  });
