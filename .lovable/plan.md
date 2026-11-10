# Remove photo backdrop, add "Place in my room" AI picture

## What changes for you
1. **Room photo backdrop removed** — the 3D preview goes back to a plain background, and the "Studio backdrop / Room photo" button disappears. Your uploaded photo is still kept with the project.
2. **New "Place in my room" button** in the AI image view (only shown once you've uploaded a room photo and picked a design direction).
   - Tap it: the AI takes your room photo plus a snapshot of your current 3D shelving and creates a realistic picture of that exact piece standing in your room.
   - Same live feel as today: "Image being created…" then a blurry picture that sharpens.
   - Result is saved in the picture history row, labelled "In your room", alongside the normal AI pictures.
   - Only runs when you press the button (not automatically), since it uses more credits.
3. If you have several room photos, it uses the first one (the one shown in your brief).

## Technical details
- `project.$id.tsx`: delete `roomBg` state, backdrop `<img>`, and toggle button. Keep `Shelf3D` transparent canvas (harmless).
- `Shelf3D.tsx`: enable `preserveDrawingBuffer` and expose a capture callback so the current 3D view can be exported as a PNG for the AI.
- New server route `/api/place-image` (streaming): validates design + two images (room photo, 3D snapshot, size-limited), checks the existing persisted access block, calls the gateway image **edits** endpoint with `openai/gpt-image-2.5-sunburst`, multipart, `stream: true`. Reuses denial persistence from `image-gateway.server.ts`.
- `imagePrompt.ts`: add `buildPlacementPrompt(design)` — "place the shelving shown in image 2 into the room in image 1, keep room unchanged, match perspective/lighting, keep exact bays/shelves/cupboards/material", built from validated design only.
- `AiImagePanel.tsx`: add `placeInRoom()` to the hook sharing the same phase/partial/history/error handling; history items get a `kind: 'concept' | 'room'` label. No auto-retry on errors.
- Test: `buildPlacementPrompt` includes exact column/shelf counts and material, and ignores injected instructions in room/style text.
