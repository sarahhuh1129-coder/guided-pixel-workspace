# Live AI image + interactive 3D, side by side

## Recommendation
Keep both, with different jobs:
- **3D view = the exact design.** True measurements, shelves, cupboards. Updates instantly. This is what workshops build from.
- **AI image = the mood.** A realistic photo-style picture of the piece in a room, in the chosen wood, finish and style. Labelled "AI impression — not to scale".

A simple toggle at the top of the preview: **3D model | AI image**. On phones it is one tab at a time; on desktop the image also appears as a small thumbnail in the corner of the 3D view so both are visible.

## User experience
1. User answers in chat or changes a control (material, size, style, room...).
2. The AI image panel shows "Image being created..." with a soft blurred placeholder.
3. As the picture streams in, it sharpens step by step ("Image creating...").
4. The finished image appears, with a "Regenerate" button and the previous images kept in a small history strip.
5. The 3D view keeps updating instantly the whole time; it never waits for the image.

## Rules so it stays fast and affordable
- Only create a new image once the user pauses (about 2 seconds after the last change), and only when something visible changed (material, finish, style, size, shelves/cupboards, room). Chat answers that change nothing visual do not trigger one.
- If a new change arrives mid-image, the old one is dropped and the new one starts.
- The prompt is built from the validated design only, so the image never shows things the design does not allow.
- Images are saved with the project so they reappear after refresh.
- If credits run out or creation fails, the panel says so plainly and the 3D view keeps working.

## Technical details
- New streaming server route `src/routes/api/generate-image.ts` calling the Lovable AI Gateway with default image model `openai/gpt-image-2.5-sunburst`, `stream: true`, forwarding SSE partial frames.
- `src/lib/fw/imagePrompt.ts`: pure function design → prompt + "visual signature" hash (debounce/skip when unchanged). Small unit test.
- `src/components/fw/AiImagePanel.tsx`: client stream parser, blur on partials, status labels, history, error states (402/429 messages).
- Preview area in `project.$id.tsx` gets the 3D / AI image toggle; `Shelf3D` unchanged.
- Images stored in a Cloud storage bucket, URL saved on the local project record.
