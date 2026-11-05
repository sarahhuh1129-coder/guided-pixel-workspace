import type { DesignState, Project, QId } from "./types";
import { MATERIALS } from "./template";
import { BUDGETS, matchAll, viable, supplierSource, type Match } from "./matching";
import { DEMO_WORKSHOPS } from "./workshops";

export const STAGES = [
  { n: 1, label: "Purpose", qs: ["purpose", "location"] },
  { n: 2, label: "Space", qs: ["room", "photo", "measure", "obstacles"] },
  { n: 3, label: "Timing", qs: ["date", "dateFlex"] },
  { n: 4, label: "Budget", qs: ["budget", "budgetFlex"] },
  { n: 5, label: "Style", qs: ["material", "style"] },
  { n: 6, label: "Design", qs: ["direction", "refine"] },
  { n: 7, label: "Review", qs: [] },
] as const satisfies readonly { n: number; label: string; qs: readonly QId[] }[];

export type Input = "text" | "date" | "measure" | "photo" | "none";
export interface Option { value: string; label: string; hint?: string }
export interface Question { id: QId; text: string; options: Option[]; input: Input; workshops?: boolean }

const NS: Option = { value: "not-sure", label: "Not sure" };
export const REGIONS = ["London", "South East", "South West", "Midlands", "North West", "North East", "Scotland", "Wales"];

export const DIRECTIONS: Record<string, { label: string; apply: (d: DesignState) => Partial<DesignState> }> = {
  bookcase: { label: "Open bookcase", apply: () => ({ cupboards: false, shelves: 5 }) },
  storage: { label: "Shelves over cupboards", apply: (d) => ({ cupboards: true, cupboardHeight: Math.min(80, Math.round(d.height * 0.35)), shelves: 3 }) },
  low: { label: "Low media/storage unit", apply: () => ({ height: 70, cupboards: true, cupboardHeight: 50, shelves: 1, depth: 45 }) },
};

export function stageOf(id: QId) {
  return STAGES.find((s) => (s.qs as readonly QId[]).includes(id))!.n;
}

function skip(id: QId, p: Project) {
  const a = p.answers;
  if (id === "obstacles") return p.photos.length === 0;
  if (id === "dateFlex") return !a.date || a.date === "none";
  if (id === "budgetFlex") return !a.budget || a.budget === "not-sure";
  return false;
}

/** First unanswered, non-skipped question. Answered questions are never re-asked. */
export function nextQuestionId(p: Project): QId | null {
  for (const s of STAGES) for (const q of s.qs) if (p.answers[q] === undefined && !skip(q, p)) return q;
  return null;
}

export function buildQuestion(id: QId, p: Project, ms: Match[] = matchAll(p)): Question {
  const v = viable(ms);
  switch (id) {
    case "purpose":
      return { id, input: "text", text: "Let's start simply. What will this piece mostly be for?", options: [
        { value: "Books & display", label: "Books & display" }, { value: "Living-room storage", label: "Living-room storage" },
        { value: "Home office", label: "Home office" }, { value: "Hallway / utility", label: "Hallway / utility" }, NS ] };
    case "location": {
      return { id, input: "none", workshops: true, text: "Where is the project? That decides which partner workshops can reach you.",
        options: [...REGIONS.map((r) => ({ value: r, label: r, hint: `${areaCount(r)} workshops` })), NS] };
    }
    case "room":
      return { id, input: "text", text: "Which room will it go in?", options: ["Living room", "Bedroom", "Study", "Hallway", "Dining room"].map((x) => ({ value: x, label: x })).concat(NS) };
    case "photo":
      return { id, input: "photo", text: "Could you add a photo of the wall or area? Use your camera or upload one. I can't measure from photos — they help the designer see placement.", options: [{ value: "skipped", label: "Skip for now" }] };
    case "measure":
      return { id, input: "measure", text: "What space is available? Enter width, height and depth in centimetres. (Room scanning isn't available in this version — manual entry only.)", options: [{ value: "missing", label: "I don't have measurements yet" }] };
    case "obstacles":
      return { id, input: "text", text: "Looking at your photo, please confirm anything near the area: sockets, radiators, skirting, windows or doors? I can't reliably detect these from an image.", options: [
        { value: "None", label: "Nothing in the way" }, { value: "Sockets / switches", label: "Sockets / switches" }, { value: "Radiator", label: "Radiator" },
        { value: "Window or door nearby", label: "Window or door nearby" }, { value: "Skirting board", label: "Skirting board" }, NS ] };
    case "date":
      return { id, input: "date", text: "When would you like to receive the finished piece?", options: [{ value: "none", label: "No fixed date" }] };
    case "dateFlex":
      return { id, input: "none", workshops: true, text: "Is that date essential, or could it move if a better-suited workshop needs longer?", options: [
        { value: "essential", label: "Essential" }, { value: "flexible", label: "Flexible" }, NS ] };
    case "budget":
      return { id, input: "none", text: "What budget do you have in mind? This is recorded for the artisans — I won't produce a price.", options: [
        ...Object.entries(BUDGETS).map(([value, b]) => ({ value, label: b.label })), NS ] };
    case "budgetFlex":
      return { id, input: "none", text: "Is that budget a firm limit or flexible?", options: [{ value: "essential", label: "Firm limit" }, { value: "flexible", label: "Flexible" }, NS] };
    case "material": {
      const opts = (Object.keys(MATERIALS) as (keyof typeof MATERIALS)[]).map((m) => {
        const n = v.filter((x) => x.workshop.materials.includes(m)).length;
        return { value: m, label: MATERIALS[m].label, hint: n ? `${n} potential workshop${n > 1 ? "s" : ""}` : "no current match" };
      });
      return { id, input: "none", workshops: true, text: `Which material appeals? I've noted how many of the ${v.length} potential workshops offer each, based on their records.`, options: [...opts, NS] };
    }
    case "style":
      return { id, input: "text", text: "Any style direction? Here are portfolio pieces from potential workshops for inspiration.", workshops: true, options: [
        { value: "Minimal", label: "Minimal" }, { value: "Traditional / panelled", label: "Traditional" }, { value: "Mid-century", label: "Mid-century" }, { value: "Scandinavian", label: "Scandinavian" }, NS ] };
    case "direction":
      return { id, input: "none", workshops: true, text: "Here are three directions that fit your answers and what these workshops make. Pick one to load into the preview.",
        options: Object.entries(DIRECTIONS).map(([value, d]) => ({ value, label: d.label })) };
    case "refine":
      return { id, input: "text", text: "Adjust the design with the controls below, or just tell me — e.g. \"make it 20 cm narrower\" or \"add cupboards\". When you're happy, review your brief.", options: [{ value: "done", label: "Looks good — review my brief" }] };
  }
}

export function labelFor(id: QId, value: string, p: Project): string {
  if (value === "not-sure") return "Not sure";
  if (id === "budget") return BUDGETS[value]?.label ?? value;
  if (id === "material") return MATERIALS[value as keyof typeof MATERIALS]?.label ?? value;
  if (id === "direction") return DIRECTIONS[value]?.label ?? value;
  if (id === "measure") return value === "missing" ? "No measurements yet" : `W ${p.measurements.width} × H ${p.measurements.height} × D ${p.measurements.depth} cm (entered manually)`;
  if (id === "date") return value === "none" ? "No fixed date" : new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  if (id === "photo") return value === "skipped" ? "Skipped photo" : `${p.photos.length} photo(s) added`;
  if (id === "dateFlex" || id === "budgetFlex") return value === "essential" ? "Essential" : "Flexible";
  if (id === "refine") return "Design approved for review";
  return value;
}

export function essentialsAndFlexible(p: Project) {
  const a = p.answers;
  const ess: string[] = [];
  const flex: string[] = [];
  if (p.measurements.status !== "missing") ess.push(`Fits ${p.measurements.width} × ${p.measurements.height} × ${p.measurements.depth} cm space`);
  if (a.date && a.date !== "none") (a.dateFlex === "essential" ? ess : flex).push(`Receive by ${labelFor("date", a.date, p)}`);
  if (a.budget && a.budget !== "not-sure") (a.budgetFlex === "essential" ? ess : flex).push(`Budget ${labelFor("budget", a.budget, p)}`);
  if (a.material && a.material !== "not-sure") flex.push(`Material: ${labelFor("material", a.material, p)}`);
  if (a.style && a.style !== "not-sure") flex.push(`Style: ${a.style}`);
  if (a.obstacles && a.obstacles !== "None" && a.obstacles !== "not-sure") ess.push(`Work around: ${a.obstacles}`);
  return { ess, flex };
}

export function unresolved(p: Project, ms: Match[]) {
  const out: string[] = [];
  if (p.measurements.status === "missing") out.push("Measurements still missing.");
  if (p.photos.length === 0) out.push("No space photos provided.");
  if (viable(ms).length === 0) out.push("No recorded workshop currently matches — needs designer review.");
  if (ms.some((m) => m.outdated && m.overall !== "conflict")) out.push("Some workshop records are over 90 days old.");
  if (p.answers.date && p.answers.date !== "none") out.push("Receipt date requires workshop confirmation.");
  p.designerIdeas.forEach((d) => d.questions.forEach((q) => out.push(q)));
  out.push("Artisan quote required.");
  return out;
}

function areaCount(r: string) {
  const src = supplierSource();
  if (src === "failed") return 0;
  if (src === "legacy") return DEMO_WORKSHOPS.filter((w) => w.serviceAreas.includes(r as never)).length;
  const london = ["london", "croydon", "bromley"];
  return src.suppliers.filter((s) => String(s.service_areas ?? "").split(";").map((x) => x.trim().toLowerCase()).some((a) => a === r.toLowerCase() || (r === "London" && london.includes(a)))).length;
}
