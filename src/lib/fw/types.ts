export type Material = "oak" | "walnut" | "ash" | "birch-ply" | "painted-mdf";
export type Finish = "oil" | "lacquer" | "matte-paint";
export type Region =
  | "London" | "South East" | "South West" | "Midlands" | "North West" | "North East" | "Scotland" | "Wales";

export interface DesignState {
  template: "shelving";
  width: number; // cm
  height: number;
  depth: number;
  columns: number;
  shelves: number; // shelves per column, above cupboards
  cupboards: boolean;
  cupboardHeight: number;
  material: Material;
  finish: Finish;
  colour: string; // only used for painted finishes (hex)
}

export type MeasureStatus = "manual" | "scan" | "missing";

export type QId =
  | "purpose" | "location" | "room" | "photo" | "measure" | "obstacles" | "date" | "dateFlex"
  | "budget" | "budgetFlex" | "material" | "style" | "direction" | "refine";

export interface ChatMsg {
  id: string;
  role: "assistant" | "user";
  text: string;
  workshops?: boolean; // show "View workshop details"
  at: number;
}

export interface DesignerIdea {
  id: string;
  idea: string;
  questions: string[];
  label: "Requires feasibility review";
}

export interface Version {
  id: string;
  label: string;
  design: DesignState;
  at: number;
}

export interface Snapshot {
  version: number;
  submittedAt: number;
  brief: Omit<Project, "snapshots" | "messages">;
}

export interface GeneratedImage {
  id: string;
  dataUrl: string;
  signature: string;
  at: number;
  label: string;
  kind?: 'concept' | 'room';
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  answers: Partial<Record<QId, string>>;
  measurements: { width?: number; height?: number; depth?: number; status: MeasureStatus };
  photos: { id: string; dataUrl: string; note?: string }[];
  design: DesignState;
  versions: Version[];
  messages: ChatMsg[];
  acknowledged: Record<string, string>; // conflict key -> resolution
  designerIdeas: DesignerIdea[];
  savedWorkshops: string[];
  selectedWorkshopId?: string;
  selectedWorkshopName?: string;
  workshopChat: { id: string; text: string; at: number; role?: 'customer' | 'workshop' }[];
  demoQuotation?: { id: string; createdAt: number; lower: number; upper: number; briefVersion: number; acceptedAt?: number; chatNotes?: { text: string; status: 'note' | 'needs-check' }[]; chatNotesFailed?: boolean };
  references: string;
  status: "draft" | "in-review" | "submitted";
  snapshots: Snapshot[];
}
