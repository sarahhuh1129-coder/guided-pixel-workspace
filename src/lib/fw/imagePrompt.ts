import type { DesignState, Project } from "./types";
import { FINISHES, MATERIALS } from "./template";

/** Only fields that change what the piece looks like. */
export function visualSignature(d: DesignState, answers: Project["answers"]): string {
  return JSON.stringify([d.width, d.height, d.depth, d.columns, d.shelves, d.cupboards, d.cupboards ? d.cupboardHeight : 0, d.material, d.finish, d.material === "painted-mdf" ? d.colour : "", answers.room ?? "", answers.style ?? ""]);
}

export function buildImagePrompt(d: DesignState, answers: Project["answers"]): string {
  const mat = d.material === "painted-mdf" ? `painted MDF in colour ${d.colour}` : MATERIALS[d.material].label;
  const parts = [
    `Photorealistic interior photograph of a bespoke freestanding shelving unit made of ${mat}, ${FINISHES[d.finish]} finish.`,
    `Exactly ${d.columns} vertical bays, each with ${d.shelves} evenly spaced shelves${d.cupboards ? `, above a row of ${d.columns} closed lower cupboard doors about ${d.cupboardHeight} cm tall` : ", no cupboards or doors"}.`,
    `Overall ${d.width} cm wide, ${d.height} cm tall, ${d.depth} cm deep; simple straight lines, plinth base, back panel.`,
    answers.room ? `Placed in a ${answers.room}.` : "Placed in a calm, lived-in living room.",
    answers.style ? `Style: ${answers.style}.` : "",
    "Natural daylight, styled with a few books and objects, eye-level camera, no people, no text.",
  ];
  return parts.filter(Boolean).join(" ");
}
