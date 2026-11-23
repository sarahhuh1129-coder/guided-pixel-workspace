<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Framewright domain logic lives in `src/lib/fw/` (flow, rule-based workshop matching, template rules); UI only calls it. Why: supplier constraints must be checked explicitly, not by the AI.
- Projects persist in localStorage for the customer-only MVP; move to Lovable Cloud when role dashboards are added. Why: no accounts yet.
- AI (`/api/interpret`) only converts free text into structured answers/design patches; all changes pass `validateDesign` and match rechecks.
- AI pictures use a validated design-to-prompt module and a streaming gateway route; image history stays in IndexedDB, separate from localStorage briefs, to avoid quota failures and keep customer images private without accounts.
- AI room previews use the image-edit route with an uploaded photo and a design-keyed 3D snapshot; keep the 3D canvas mounted while viewing images. Why: every generated preview must use the current model rather than a stale render or an invented room.
- Image provider access denials persist in a service-only Cloud table and gate new image calls; this prevents automatic replay across refreshes and server restarts.
- Customer identity is supplied by one root auth subscription; image APIs verify bearer identity before service-only atomic daily quota reservations. Why: cross-device limits must withstand concurrent calls, forged user IDs and duplicate requests.
- Customer navigation uses a shared collapsible sidebar; selected workshops open project-specific local demo chats with explicit non-delivery labels. Why: customers can demonstrate selection without implying real messaging or quotes.
- Workshop selection is validated through the pure workshopSelection helpers and freshly fetched matches before saving a brief and navigating; chat summaries use the saved brief version. Why: stale or conflicting selections must not proceed and the displayed brief must match the selection.
- Workshop demo replies and quotation values are deterministic helpers; documents use the submitted snapshot and local persistence with explicit simulation labels. Why: the demo must not imply real supplier offers, delivery, signatures or payments.
- Supplier records live in Lovable Cloud tables mirroring the workbook sheets (`suppliers`, `supplier_*`); derived values are generated columns, private contacts sit in `supplier_contacts` with no customer access. Matching is the pure `findSupplierOptions` in `src/lib/fw/suppliers.ts`, run server-side (server fn + `/api/interpret`) and client-side on server-fetched records. Why: one rule set, AI only explains its results.
