import type { Project } from "./types";
import { DEFAULT_DESIGN } from "./template";

const KEY = "framewright.projects.v1";

export function loadProjects(): Project[] {
  if (typeof window === "undefined") return [];
  try { return (JSON.parse(localStorage.getItem(KEY) || "[]") as Project[]).map((p) => ({ ...p, workshopChat: p.workshopChat ?? [] })); } catch { return []; }
}
export function saveProject(p: Project) {
  const all = loadProjects().filter((x) => x.id !== p.id);
  all.unshift({ ...p, updatedAt: Date.now() });
  localStorage.setItem(KEY, JSON.stringify(all));
}
export function getProject(id: string) { return loadProjects().find((p) => p.id === id); }
export function deleteProject(id: string) {
  localStorage.setItem(KEY, JSON.stringify(loadProjects().filter((p) => p.id !== id)));
}
export const uid = () => Math.random().toString(36).slice(2, 10);

export function newProject(name = "My furniture idea"): Project {
  const now = Date.now();
  return {
    id: uid(), name, createdAt: now, updatedAt: now, answers: {}, measurements: { status: "missing" }, photos: [],
    design: { ...DEFAULT_DESIGN }, versions: [], acknowledged: {}, designerIdeas: [], savedWorkshops: [], references: "",
    status: "draft", snapshots: [], workshopChat: [],
    messages: [{ id: uid(), role: "assistant", at: now, text: "Hi, I'm here to help you shape your idea into a clear brief for a designer. One question at a time — you can always go back." }],
  };
}
