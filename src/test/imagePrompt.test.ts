import { describe, it, expect } from "vitest";
import { visualSignature, buildImagePrompt } from "@/lib/fw/imagePrompt";
import { DEFAULT_DESIGN } from "@/lib/fw/template";

describe("visualSignature", () => {
  it("ignores non-visual answers", () => {
    expect(visualSignature(DEFAULT_DESIGN, { budget: "£1000" })).toBe(visualSignature(DEFAULT_DESIGN, { budget: "£5000", date: "soon" }));
  });
  it("changes when material changes", () => {
    expect(visualSignature({ ...DEFAULT_DESIGN, material: "walnut" }, {})).not.toBe(visualSignature({ ...DEFAULT_DESIGN, material: "oak" }, {}));
  });
  it("prompt reflects bays", () => {
    expect(buildImagePrompt({ ...DEFAULT_DESIGN, columns: 4 }, {})).toContain("Exactly 4 vertical bays");
  });
});
