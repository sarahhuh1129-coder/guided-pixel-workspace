# Select a workshop and continue to workshop chat

## What changes
1. **Workshop picker in the brief review** – the "Potential workshop matches" list becomes selectable cards (name, status, key facts). Workshops with a conflict are shown but can't be picked. One workshop can be selected at a time; the choice is saved with the project.
2. **Main button changes** – instead of only "Submit for designer review", the review ends with **"Choose this workshop & chat"** (enabled once a workshop is selected). Pressing it rechecks the workshop's records, saves the brief version, and opens that workshop's chat.
3. **Workshop chat page** – the "Chat with workshop" page lists your selected workshops by project. Opening one shows the workshop's name, your brief summary, and a message box. For the demo, the messages you send are saved on your device and labelled "Demo — the workshop hasn't received this yet". No fake workshop replies.
4. **Sidebar** – "Chat with workshop" shows the selected workshop conversations.
5. The chat assistant says which workshop was selected and points to the chat.

## Not included
Real delivery of messages to workshops, workshop replies or quotes (later stage).

## Technical details
- `Project` gets `selectedWorkshopId?` and `workshopChat: {id, text, at}[]` (localStorage, defaults in `storage.ts` migration).
- `BriefReview` gets `selected`/`onSelect`; selection disabled when `overall === "conflict"`.
- Submit handler in `project.$id.tsx` requires a selection, rechecks matches, then `navigate({ to: "/workshop-chats/$projectId" })`.
- New route `src/routes/workshop-chats.$projectId.tsx`; `workshop-chats.tsx` renders the list + `<Outlet />`.
- Test: conflicting workshop can't be selected; submit blocked without selection.
