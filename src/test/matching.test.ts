import { describe, it, expect } from "vitest";
import { newProject } from "@/lib/fw/storage";
import { checkWorkshop } from "@/lib/fw/matching";
import { DEMO_WORKSHOPS } from "@/lib/fw/workshops";

const w = (id: string) => DEMO_WORKSHOPS.find((x) => x.id === id)!;

describe("workshop checks", () => {
  it("flags width over a recorded limit as a conflict", () => {
    const p = newProject();
    p.design = { ...p.design, width: 320 };
    expect(checkWorkshop(w("w-hartwell"), p).checks.find((c) => c.key === "maxWidth")?.status).toBe("conflict");
  });
  it("treats an unrecorded limit as needing confirmation, not supported", () => {
    const p = newProject();
    expect(checkWorkshop(w("w-oldmill"), p).checks.find((c) => c.key === "maxWidth")?.status).toBe("confirm");
  });
  it("budget below a workshop minimum conflicts", () => {
    const p = newProject();
    p.answers.budget = "0-1000";
    expect(checkWorkshop(w("w-marlow"), p).checks.find((c) => c.key === "budget")?.status).toBe("conflict");
  });
});
