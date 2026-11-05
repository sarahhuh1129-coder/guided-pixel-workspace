import oak from "@/assets/portfolio-oak-alcove.jpg";
import walnut from "@/assets/portfolio-walnut-wall.jpg";
import ply from "@/assets/portfolio-ply-office.jpg";
import painted from "@/assets/portfolio-painted-hall.jpg";
import type { Material, Finish, Region } from "./types";

export interface Workshop {
  id: string;
  demo: boolean; // fictional demonstration record — kept separate from real records
  name: string;
  serviceAreas: Region[];
  profile: string;
  categories: string[];
  construction: string[];
  materials: Material[];
  finishes: Finish[];
  limits: { maxWidth?: number; maxHeight?: number; maxDepth?: number; maxColumns?: number };
  materialAvailability?: Partial<Record<Material, "in stock" | "limited" | "on order">>;
  acceptingProjects?: boolean; // undefined = not recorded
  leadTimeWeeks?: number;
  deliveryWeeks?: number;
  deliveryNote?: string;
  minProjectValue?: number; // £
  pricingNote?: string;
  portfolio: { src: string; caption: string }[];
  lastUpdated: string; // ISO date
}

// Clearly-labelled FICTIONAL demonstration records. No real workshops are represented.
export const DEMO_WORKSHOPS: Workshop[] = [
  {
    id: "w-hartwell",
    demo: true,
    name: "Hartwell Joinery (demo)",
    serviceAreas: ["London", "South East"],
    profile: "Small team building fitted alcove units and bookcases in solid hardwood.",
    categories: ["shelving", "storage", "fitted"],
    construction: ["Solid timber", "Scribed to walls", "Panelled doors"],
    materials: ["oak", "ash", "painted-mdf"],
    finishes: ["oil", "lacquer", "matte-paint"],
    limits: { maxWidth: 300, maxHeight: 260, maxDepth: 50 },
    materialAvailability: { oak: "in stock", ash: "limited" },
    acceptingProjects: true,
    leadTimeWeeks: 8,
    deliveryWeeks: 1,
    deliveryNote: "Fitting included within service area.",
    minProjectValue: 1500,
    pricingNote: "Minimum project value £1,500.",
    portfolio: [{ src: oak, caption: "Oak alcove bookcase with lower cupboards" }],
    lastUpdated: "2026-10-12",
  },
  {
    id: "w-marlow",
    demo: true,
    name: "Marlow & Finch (demo)",
    serviceAreas: ["London", "South East", "Midlands", "South West"],
    profile: "Contemporary storage walls in walnut and oak veneers.",
    categories: ["shelving", "storage", "media units"],
    construction: ["Veneered panels", "Push-to-open doors", "Integrated lighting"],
    materials: ["walnut", "oak"],
    finishes: ["oil", "lacquer"],
    limits: { maxWidth: 360, maxHeight: 240, maxDepth: 60, maxColumns: 6 },
    materialAvailability: { walnut: "on order", oak: "in stock" },
    acceptingProjects: true,
    leadTimeWeeks: 12,
    deliveryWeeks: 2,
    minProjectValue: 3000,
    pricingNote: "Typical projects start around £3,000.",
    portfolio: [{ src: walnut, caption: "Walnut storage wall with cupboards" }],
    lastUpdated: "2026-09-28",
  },
  {
    id: "w-northply",
    demo: true,
    name: "Northply Studio (demo)",
    serviceAreas: ["North West", "North East", "Scotland", "Midlands"],
    profile: "CNC-cut birch plywood modular shelving, flat-packed or assembled.",
    categories: ["shelving", "desks"],
    construction: ["CNC plywood", "Slot-together joints"],
    materials: ["birch-ply"],
    finishes: ["oil", "lacquer"],
    limits: { maxWidth: 240, maxHeight: 220, maxDepth: 40, maxColumns: 5 },
    acceptingProjects: true,
    leadTimeWeeks: 4,
    deliveryWeeks: 1,
    deliveryNote: "Nationwide courier for flat-pack orders.",
    // no minimum recorded
    portfolio: [{ src: ply, caption: "Birch ply modular office shelving" }],
    lastUpdated: "2026-10-30",
  },
  {
    id: "w-oldmill",
    demo: true,
    name: "Old Mill Furniture (demo)",
    serviceAreas: ["South West", "Wales"],
    profile: "Painted hallway and kitchen-style storage.",
    categories: ["storage", "shelving"],
    construction: ["Painted MDF carcasses", "Shaker doors"],
    materials: ["painted-mdf", "oak"],
    finishes: ["matte-paint", "oil"],
    limits: { maxHeight: 250 }, // width/depth limits not recorded
    // availability not recorded
    leadTimeWeeks: 10,
    // delivery guidance not recorded
    minProjectValue: 1200,
    portfolio: [{ src: painted, caption: "Painted hallway storage with oak top" }],
    lastUpdated: "2026-03-02", // older than 90 days → flagged as outdated
  },
];
