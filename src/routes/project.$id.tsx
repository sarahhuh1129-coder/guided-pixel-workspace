import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { selectedAvailableWorkshop } from '@/lib/fw/workshopSelection';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { DesignState, Project, QId } from "@/lib/fw/types";
import { getProject, saveProject, uid } from "@/lib/fw/storage";
import { buildQuestion, DIRECTIONS, labelFor, nextQuestionId, STAGES, stageOf } from "@/lib/fw/flow";
import { essentialConflicts, matchAll, viable, setSupplierSource } from "@/lib/fw/matching";
import { requirementsFromProject } from "@/lib/fw/suppliers";
import { getSupplierDataset } from "@/lib/fw/suppliers.functions";
import { useQuery } from "@tanstack/react-query";
import { validateDesign, MATERIALS } from "@/lib/fw/template";
import { WorkshopDetails } from "@/components/fw/WorkshopDetails";
import { DesignControls } from "@/components/fw/DesignControls";
import { BriefReview } from "@/components/fw/BriefReview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import { AiImagePanel, PreviewSwitch, useAiImage } from "@/components/fw/AiImagePanel";
import { CustomerAccount } from '@/components/fw/CustomerAccount';

const Shelf3D = lazy(() => import("@/components/fw/Shelf3D"));

export const Route = createFileRoute("/project/$id")({
  head: () => ({ meta: [
    { title: "Design workspace — Framewright" },
    { name: "description", content: "Shape your furniture idea with a guided conversation and live 3D preview." },
    { property: "og:title", content: "Design workspace — Framewright" },
    { property: "og:description", content: "Shape your furniture idea with a guided conversation and live 3D preview." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Workspace,
});

type Mode = "chat" | "review";
interface Pending { design: DesignState; label: string; before: number; after: number; notes: string[] }

function Workspace() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [p, setP] = useState<Project | null>(null);
  const [missing, setMissing] = useState(false);
  const [mode, setMode] = useState<Mode>("chat");
  const [compareId, setCompareId] = useState<string | null>(null);
  const [preview, setPreview] = useState<"3d" | "image">("3d");
  const aiImage = useAiImage(p);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [askDesigner, setAskDesigner] = useState(false);
  const chatEnd = useRef<HTMLDivElement>(null);

  useEffect(() => { const x = getProject(id); if (x) setP(x); else setMissing(true); }, [id]);
  useEffect(() => { if (p) saveProject(p); }, [p]); // autosave so refreshes keep progress
  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [p?.messages.length, mode, pending]);

  const suppliers = useQuery({ queryKey: ["supplier-dataset"], queryFn: () => getSupplierDataset(), refetchOnWindowFocus: true, staleTime: 30_000, retry: 1 });
  // Source is set before computing matches so every recheck uses the latest supplier records.
  setSupplierSource(suppliers.data ?? "failed");
  const matches = useMemo(() => (p && suppliers.data ? matchAll(p) : []), [p, suppliers.data]);
  if (missing) return <div className="p-10 text-center">Project not found. <Link to="/" className="text-primary underline">Back to projects</Link></div>;
  if (!p) return <div className="grid h-[100dvh] place-items-center"><TypingDots /></div>;

  const conflicts = essentialConflicts(p, matches);
  const qid = nextQuestionId(p);
  const blocked = conflicts.length > 0 && qid !== null && stageOf(qid) >= 5;
  const q = qid ? buildQuestion(qid, p, matches) : null;
  const curStage = mode === "review" || !qid ? 7 : stageOf(qid);
  const submitted = p.status === "submitted";

  const msg = (role: "assistant" | "user", text: string, workshops = false) => ({ id: uid(), role, text, workshops, at: Date.now() });
  const update = (fn: (x: Project) => Project) => setP((x) => (x ? fn(x) : x));

  function answer(id: QId, value: string, extra?: (x: Project) => Project) {
    update((x) => {
      let n: Project = { ...x, answers: { ...x.answers, [id]: value } };
      if (extra) n = extra(n);
      if (id === "material" && value !== "not-sure") n.design = validateDesign({ ...n.design, material: value as DesignState["material"] }).design;
      if (id === "direction") {
        const base = { ...n.design, ...(n.measurements.status !== "missing" ? { width: n.measurements.width!, height: n.measurements.height!, depth: Math.min(n.measurements.depth!, 60) } : {}) };
        const d = validateDesign({ ...base, ...DIRECTIONS[value]!.apply(base) }).design;
        n.design = d;
        n.versions = [...n.versions, { id: uid(), label: DIRECTIONS[value]!.label, design: d, at: Date.now() }];
      }
      const qText = buildQuestion(id, x, matchAll(x)).text;
      n.messages = [...x.messages, msg("assistant", qText), msg("user", labelFor(id, value, n))];
      return n;
    });
  }

  function proposeDesign(patch: Partial<DesignState>, label: string, confirmIfWorse: boolean) {
    const { design, notes } = validateDesign({ ...p!.design, ...patch });
    const before = viable(matches).length;
    const after = viable(matchAll(p!, design)).length;
    if (confirmIfWorse && after < before) { setPending({ design, label, before, after, notes }); return; }
    applyDesign(design, label, notes, before, after);
  }
  function applyDesign(design: DesignState, label: string, notes: string[], before: number, after: number) {
    update((x) => {
      const msgs = [...x.messages];
      const info = [notes.join(" "), after !== before ? `Potential workshop matches: ${before} → ${after}.` : ""].filter(Boolean).join(" ");
      if (info) msgs.push(msg("assistant", info, after !== before));
      return { ...x, design, messages: msgs, versions: [...x.versions, { id: uid(), label, design, at: Date.now() }].slice(-20) };
    });
    setPending(null);
  }
  function undo() {
    update((x) => {
      if (x.versions.length < 2) return x;
      const v = x.versions.slice(0, -1);
      return { ...x, design: v[v.length - 1]!.design, versions: v, messages: [...x.messages, msg("assistant", `Undone — back to "${v[v.length - 1]!.label}".`)] };
    });
  }

  function revisit(stageN: number) {
    const s = STAGES.find((x) => x.n === stageN)!;
    update((x) => {
      const a = { ...x.answers };
      s.qs.forEach((k) => delete a[k as QId]);
      if (stageN >= 5 && stageN < 7) delete a.refine;
      return { ...x, answers: a, messages: [...x.messages, msg("assistant", `Let's revisit ${s.label.toLowerCase()}. Your design is kept as it is until you choose something new.`)] };
    });
    setMode("chat");
  }

  function resolveConflict(key: string, opt: string) {
    update((x) => {
      const a = { ...x.answers };
      const ack = { ...x.acknowledged };
      const ideas = [...x.designerIdeas];
      let reply = "";
      if (opt === "flex") { a[key === "timing" ? "dateFlex" : "budgetFlex"] = "flexible"; reply = "Marked as flexible. Workshop matches will be rechecked."; }
      else if (opt === "change") {
        if (key === "timing") { delete a.date; delete a.dateFlex; }
        if (key === "budget") { delete a.budget; delete a.budgetFlex; }
        if (key === "area") delete a.location;
        if (key === "maxWidth") { delete a.measure; }
        reply = "Okay, let's change that.";
      } else {
        ack[key] = "designer";
        ideas.push({ id: uid(), idea: `Keep as essential: ${key}`, questions: [`Designer to review: ${essentialConflicts(x, matchAll(x)).find((c) => c.key === key)?.message}`], label: "Requires feasibility review" });
        reply = "Kept as essential and flagged for a designer — labelled \"Requires feasibility review\". No maker, price or date is promised.";
      }
      return { ...x, answers: a, acknowledged: ack, designerIdeas: ideas, messages: [...x.messages, msg("assistant", reply, true)] };
    });
  }

  async function sendText(text: string) {
    if (!text.trim()) return;
    update((x) => ({ ...x, messages: [...x.messages, msg("user", text)] }));
    setBusy(true);
    try {
      const r = await fetch("/api/interpret", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        message: text, question: q ? { id: q.id, text: q.text, options: q.options.map((o) => o.value) } : null, design: p!.design,
        context: { answers: p!.answers, template: "shelving", materials: Object.keys(MATERIALS) }, requirements: requirementsFromProject(p!) }) });
      const out = await r.json();
      if (!r.ok) { update((x) => ({ ...x, messages: [...x.messages, msg("assistant", out.error ?? "Something went wrong.")] })); return; }
      update((x) => {
        const n = { ...x, messages: [...x.messages, msg("assistant", out.reply)] };
        if (out.designerIdea) n.designerIdeas = [...x.designerIdeas, { id: uid(), idea: out.designerIdea, questions: out.unresolvedQuestions ?? [], label: "Requires feasibility review" }];
        if (q && out.answer && q.input !== "measure" && q.input !== "photo" && q.id !== "refine" && q.id !== "date") n.answers = { ...n.answers, [q.id]: out.answer };
        return n;
      });
      const patch = Object.fromEntries(Object.entries(out.design ?? {}).filter(([, v]) => v !== null)) as Partial<DesignState>;
      if (Object.keys(patch).length) proposeDesign(patch, `Requested: "${text.slice(0, 40)}"`, true);
    } catch {
      update((x) => ({ ...x, messages: [...x.messages, msg("assistant", "I couldn't reach the assistant. The choices and controls still work.")] }));
    } finally { setBusy(false); }
  }

  async function primary() {
    if (mode === "review") {
      if (!p || submitting || !selectedAvailableWorkshop(p, matches)) return;
      setSubmitting(true);
      try {
      // Recheck the supplier database before submission, even if earlier data is cached.
      const fresh = await suppliers.refetch();
      if (fresh.isError || !fresh.data) { toast.error("Couldn't recheck supplier records. Please try again before submitting."); return; }
      setSupplierSource(fresh.data);
      const now = matchAll(p!);
      const selected = selectedAvailableWorkshop(p, now);
      if (!selected) { toast.error('This workshop is no longer available for your brief. Please choose another.'); return; }
      if (viable(now).length !== viable(matches).length) toast(`Supplier records changed: potential matches ${viable(matches).length} → ${viable(now).length}.`);
      const x = p;
        const { snapshots, messages, ...brief } = x;
        const v = snapshots.length + 1;
        const next: Project = { ...x, selectedWorkshopName: selected.workshop.name, status: "submitted", snapshots: [...snapshots, { version: v, submittedAt: Date.now(), brief: structuredClone(brief) }],
          messages: [...messages, msg("assistant", `${selected.workshop.name} selected for brief v${v}. Continue in Chat with workshop to discuss your design. Demo only — no brief or message has been delivered.`)] };
      saveProject(next);
      setP(next);
      await navigate({ to: '/workshop-chats/$projectId', params: { projectId: next.id } });
      } catch { toast.error('Could not open workshop chat. Please try again.'); }
      finally { setSubmitting(false); }
      return;
    }
    if (!qid || qid === "refine") { if (qid === "refine") answer("refine", "done"); setMode("review"); return; }
    if (blocked) { toast("Please resolve the highlighted conflict first."); return; }
    const skipVal = q!.options.find((o) => ["not-sure", "skipped", "none", "missing"].includes(o.value))?.value;
    if (skipVal) answer(qid, skipVal, qid === "measure" ? (x) => ({ ...x, measurements: { status: "missing" } }) : undefined);
    else if (qid === "direction") answer(qid, "bookcase");
    else toast("Please choose an option to continue.");
  }
  const primaryLabel = mode === "review" ? (submitting ? 'Checking workshop…' : "Choose this workshop & chat") : !qid || qid === "refine" ? "Review my brief" : "Continue";

  const compare = p.versions.find((v) => v.id === compareId);
  const showInspiration = !p.answers.direction;

  return (
    <div className="flex h-[100dvh] flex-col bg-background">
      <header className="flex items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-4">
        <div className="flex shrink-0 items-center gap-1 sm:gap-2"><Button asChild variant="ghost" size="sm" className="gap-1 px-2"><Link to="/" aria-label="Back to projects"><ArrowLeft className="h-4 w-4" />Back</Link></Button><Link to="/" className="font-display text-lg font-semibold">Framewright</Link></div>
        <input value={p.name} onChange={(e) => update((x) => ({ ...x, name: e.target.value }))} className="min-w-0 w-48 flex-1 truncate rounded bg-transparent px-2 py-1 text-center text-sm hover:bg-muted focus:bg-muted focus:outline-none sm:flex-none" aria-label="Project name" />
        <div className="flex shrink-0 items-center gap-2"><span className="hidden text-xs text-muted-foreground sm:block">{submitted ? `Submitted v${p.snapshots.length}` : "Draft"}</span><CustomerAccount compact /></div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* MAIN: large furniture preview */}
        <section className="relative flex h-[38vh] shrink-0 flex-col bg-stage lg:h-auto lg:flex-1">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
            <PreviewSwitch value={preview} onChange={setPreview} />
            <span className="hidden text-xs text-muted-foreground sm:block">{p.design.width} × {p.design.height} × {p.design.depth} cm</span>
          </div>
          <div className="relative min-h-0 flex-1">
          {preview === "image" && <div className="absolute inset-0"><AiImagePanel state={aiImage} enabled={!showInspiration} roomPhoto={p.photos[0]?.dataUrl} /></div>}
          <div className={cn("absolute inset-0", preview === "image" && "invisible pointer-events-none")} aria-hidden={preview === "image"}>
          {showInspiration ? (
            <div className="grid h-full place-items-center p-6 text-center animate-in fade-in duration-700">
              <div className="max-w-sm">
                <p className="font-display text-2xl font-semibold">Let's shape your piece</p>
                <p className="mt-2 text-sm text-muted-foreground">Answer a few questions in the chat. Your 3D preview appears here once you pick a direction.</p>
              </div>
            </div>
          ) : (
            <div className={cn("grid h-full", compare ? "grid-cols-2" : "grid-cols-1")}>
              {compare && (
                <div className="relative border-r">
                  <span className="absolute left-3 top-3 z-10 rounded bg-card px-2 py-1 text-xs">Earlier: {compare.label}</span>
                  <Suspense fallback={null}><Shelf3D design={compare.design} /></Suspense>
                </div>
              )}
              <div className="relative overflow-hidden">
                <Suspense fallback={<div className="grid h-full place-items-center text-sm text-muted-foreground">Loading 3D preview…</div>}>
                  <Shelf3D design={p.design} onSnapshot={aiImage.setSnapshot} />
                </Suspense>
              </div>
            </div>
          )}
          </div>
          {!showInspiration && preview === "3d" && (
            <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2">
              <span className="rounded bg-card/90 px-2 py-1 text-[11px]">Interactive 3D · shelving template (initial supported template) · indicative until designer & artisan review</span>
              <span className="rounded bg-card/90 px-2 py-1 text-[11px] tabular-nums">{p.design.width} × {p.design.height} × {p.design.depth} cm · {MATERIALS[p.design.material].label}</span>
            </div>
          )}
          {!showInspiration && preview === "3d" && (
            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" onClick={undo} disabled={p.versions.length < 2}>Undo</Button>
              {p.versions.length > 1 && (
                <select value={compareId ?? ""} onChange={(e) => setCompareId(e.target.value || null)} className="h-8 rounded-md border bg-card px-2 text-xs" aria-label="Compare with earlier version">
                  <option value="">Compare with…</option>
                  {p.versions.slice(0, -1).map((v, i) => <option key={v.id} value={v.id}>v{i + 1}: {v.label}</option>)}
                </select>
              )}
            </div>
          )}
          {preview === "3d" && !showInspiration && aiImage.image && <Button variant="secondary" onClick={() => setPreview("image")} className="absolute bottom-16 right-3 hidden h-24 w-32 overflow-hidden border p-0 lg:flex" aria-label="Open latest AI picture"><img src={aiImage.image.dataUrl} alt="Latest AI furniture picture" className="h-full w-full object-cover" /></Button>}
          </div>
        </section>

        {/* CHAT PANEL */}
        <aside className="flex min-h-0 flex-1 flex-col border-l lg:w-[440px] lg:flex-none">
          <nav className="flex gap-1 overflow-x-auto border-b px-3 py-2">
            {STAGES.map((s) => (
              <button key={s.n} disabled={s.n > curStage || s.n === 7} onClick={() => revisit(s.n)} title={s.n < curStage ? `Revisit ${s.label}` : undefined}
                className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px]", s.n === curStage ? "bg-primary text-primary-foreground" : s.n < curStage ? "bg-secondary hover:bg-accent" : "text-muted-foreground")}>
                {s.n}. {s.label}
              </button>
            ))}
          </nav>
          {suppliers.isError && (
            <div className="border-b bg-danger-soft px-4 py-1.5 text-[11px] text-destructive">
              Supplier lookup failed — no workshop matches can be shown right now. Nothing has been assumed.
              <button className="ml-2 underline" onClick={() => suppliers.refetch()}>Retry</button>
            </div>
          )}
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {mode === "review" ? (
              <BriefReview p={p} matches={matches} onEdit={revisit} onChange={update} />
            ) : (
              <>
                {p.messages.map((m) => (
                  <div key={m.id} className={cn("max-w-[90%] text-sm animate-in fade-in slide-in-from-bottom-2 duration-300", m.role === "user" ? "ml-auto rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-primary-foreground" : "")}>
                    {m.text}
                    {m.workshops && <WorkshopDetails matches={matches} saved={p.savedWorkshops} onSave={(wid) => update((x) => ({ ...x, savedWorkshops: x.savedWorkshops.includes(wid) ? x.savedWorkshops.filter((y) => y !== wid) : [...x.savedWorkshops, wid] }))} />}
                  </div>
                ))}
                {submitted && <div className="rounded-lg border bg-success-soft p-3 text-sm">{p.selectedWorkshopName ? `${p.selectedWorkshopName} selected. Demo brief saved — not delivered.` : 'Your brief is saved for review.'} {p.selectedWorkshopId && <Link to="/workshop-chats/$projectId" params={{ projectId: p.id }} className="underline">Chat with workshop</Link>}</div>}
                {pending && (
                  <div className="rounded-lg border border-warning bg-warning-soft p-3 text-sm">
                    <p>This change ({pending.label}) would reduce potential workshop matches from {pending.before} to {pending.after}. Your current design is kept unless you apply it.</p>
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" onClick={() => applyDesign(pending.design, pending.label, pending.notes, pending.before, pending.after)}>Apply anyway</Button>
                      <Button size="sm" variant="outline" onClick={() => setPending(null)}>Keep current design</Button>
                    </div>
                  </div>
                )}
                {blocked ? conflicts.slice(0, 1).map((c) => (
                  <div key={c.key} className="rounded-lg border border-destructive/40 bg-danger-soft p-3 text-sm">
                    <p className="font-medium">Before we go into detailed design:</p>
                    <p className="mt-1">{c.message}</p>
                    <div className="mt-2 flex flex-wrap gap-2">{c.options.map((o) => <Button key={o.id} size="sm" variant="outline" onClick={() => resolveConflict(c.key, o.id)}>{o.label}</Button>)}</div>
                    <WorkshopDetails matches={matches} saved={p.savedWorkshops} onSave={() => {}} />
                  </div>
                )) : q && <QuestionCard key={q.id} q={q} p={p} matches={matches} onAnswer={answer} onDesign={(patch, l) => proposeDesign(patch, l, false)} onPhotos={(photos) => update((x) => ({ ...x, photos }))} />}
                {busy && <TypingDots />}
                <div ref={chatEnd} />
              </>
            )}
          </div>
          {mode === "chat" && <Composer onSend={sendText} busy={busy} askDesigner={askDesigner} setAskDesigner={setAskDesigner}
            onIdea={(idea) => update((x) => ({ ...x, designerIdeas: [...x.designerIdeas, { id: uid(), idea, questions: [], label: "Requires feasibility review" }], messages: [...x.messages, msg("user", `Idea for a designer: ${idea}`), msg("assistant", "Saved for a designer, labelled \"Requires feasibility review\". No maker, price or date is promised — keep exploring or review your brief.")] }))} />}
        </aside>
      </div>

      {/* BOTTOM ACTIONS */}
      <footer className="flex items-center justify-between gap-2 border-t bg-card px-4 py-3">
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => { saveProject(p); toast.success("Progress saved"); }}>Save progress</Button>
          {mode === "review" && <Button variant="ghost" onClick={() => setMode("chat")}>Back to chat</Button>}
        </div>
        <Button onClick={primary} disabled={submitting || (mode === 'review' && !selectedAvailableWorkshop(p, matches))} className="h-auto min-h-9 whitespace-normal">{primaryLabel}</Button>
      </footer>
    </div>
  );
}

function Composer({ onSend, busy, askDesigner, setAskDesigner, onIdea }: { onSend: (t: string) => void; busy: boolean; askDesigner: boolean; setAskDesigner: (b: boolean) => void; onIdea: (t: string) => void }) {
  const [t, setT] = useState("");
  return (
    <form className="border-t p-3" onSubmit={(e) => { e.preventDefault(); if (askDesigner) { if (t.trim()) onIdea(t.trim()); setAskDesigner(false); } else onSend(t); setT(""); }}>
      {askDesigner && <p className="mb-1 text-xs text-muted-foreground">Describe the idea you'd like a designer to review:</p>}
      <div className="flex gap-2">
        <Input autoFocus value={t} onChange={(e) => setT(e.target.value)} placeholder={askDesigner ? "e.g. curved ends with built-in lighting" : "Type an answer or a change…"} disabled={busy} />
        <Button type="submit" disabled={busy || !t.trim()}>Send</Button>
      </div>
      <button type="button" onClick={() => setAskDesigner(!askDesigner)} className="mt-1.5 text-xs text-primary hover:underline">{askDesigner ? "Cancel" : "Ask a designer about an idea outside these options"}</button>
    </form>
  );
}

function resizeImage(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * s; c.height = img.height * s;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

function QuestionCard({ q, p, matches, onAnswer, onDesign, onPhotos }: {
  q: ReturnType<typeof buildQuestion>; p: Project; matches: ReturnType<typeof matchAll>;
  onAnswer: (id: QId, v: string, extra?: (x: Project) => Project) => void; onDesign: (patch: Partial<DesignState>, l: string) => void; onPhotos: (ph: Project["photos"]) => void;
}) {
  const [m, setM] = useState({ width: p.measurements.width?.toString() ?? "", height: p.measurements.height?.toString() ?? "", depth: p.measurements.depth?.toString() ?? "" });
  const [date, setDate] = useState("");
  const [cam, setCam] = useState(false);
  const [marker, setMarker] = useState<{ x: number; y: number } | null>(null);
  const upload = async (files: FileList | null) => {
    if (!files) return;
    const added = await Promise.all(Array.from(files).slice(0, 4).map(async (f) => ({ id: uid(), dataUrl: await resizeImage(f) })));
    onPhotos([...p.photos, ...added]);
  };
  const okM = ["width", "height", "depth"].every((k) => Number(m[k as keyof typeof m]) > 0);
  return (
    <div className="space-y-2 text-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
      <p>{q.text}</p>
      {q.workshops && <WorkshopDetails matches={matches} saved={p.savedWorkshops} onSave={() => {}} />}
      {q.input === "photo" && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setCam(true)} className="rounded-md border bg-card px-3 py-1.5 text-xs hover:bg-muted">Take photo</button>
            <label className="cursor-pointer rounded-md border bg-card px-3 py-1.5 text-xs hover:bg-muted">Upload photos<input type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} /></label>
          </div>
          {cam && <CameraCapture onClose={() => setCam(false)} onShot={(dataUrl) => { onPhotos([...p.photos, { id: uid(), dataUrl }]); setCam(false); }} onFallback={(files) => { setCam(false); upload(files); }} />}
          {p.photos[0] && (
            <>
              <p className="text-xs text-muted-foreground">Tap the photo to mark where the piece should go.</p>
              <div className="relative cursor-crosshair overflow-hidden rounded-lg" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMarker({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }); }}>
                <img src={p.photos[0].dataUrl} alt="Your space" className="w-full" />
                {marker && <span className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary-foreground bg-primary" style={{ left: `${marker.x * 100}%`, top: `${marker.y * 100}%` }} />}
              </div>
              <Button size="sm" onClick={() => onAnswer("photo", "added", (x) => ({ ...x, photos: x.photos.map((ph, i) => i === 0 && marker ? { ...ph, note: `Target area marked at ${Math.round(marker.x * 100)}% across, ${Math.round(marker.y * 100)}% down` } : ph) }))}>Use {p.photos.length > 1 ? "these photos" : "this photo"}</Button>
            </>
          )}
        </div>
      )}
      {q.input === "measure" && (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {(["width", "height", "depth"] as const).map((k) => (
              <label key={k} className="text-xs capitalize">{k}
                <div className="flex items-center gap-1"><Input inputMode="numeric" value={m[k]} onChange={(e) => setM({ ...m, [k]: e.target.value.replace(/[^\d.]/g, "") })} /><span className="text-muted-foreground">cm</span></div>
              </label>
            ))}
          </div>
          <Button size="sm" disabled={!okM} onClick={() => onAnswer("measure", "manual", (x) => ({ ...x, measurements: { width: +m.width, height: +m.height, depth: +m.depth, status: "manual" } }))}>Save measurements</Button>
        </div>
      )}
      {q.input === "date" && (
        <div className="flex gap-2">
          <Input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} className="w-auto" />
          <Button size="sm" disabled={!date} onClick={() => onAnswer("date", date)}>Set date</Button>
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {q.options.map((o) => (
          <button key={o.value} onClick={() => onAnswer(q.id, o.value, q.id === "measure" ? (x) => ({ ...x, measurements: { status: "missing" } }) : undefined)} className="rounded-full border bg-card px-3 py-1.5 text-xs hover:border-primary hover:bg-muted">
            {o.label}{o.hint && <span className="ml-1 text-muted-foreground">· {o.hint}</span>}
          </button>
        ))}
      </div>
      {q.id === "refine" && <DesignControls d={p.design} onChange={onDesign} />}
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex w-fit items-center gap-1 rounded-2xl bg-muted px-3 py-2.5 animate-in fade-in" role="status" aria-label="Assistant is typing">
      {[0, 150, 300].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60" style={{ animationDelay: `${d}ms` }} />)}
    </div>
  );
}

function CameraCapture({ onClose, onShot, onFallback }: { onClose: () => void; onShot: (d: string) => void; onFallback: (f: FileList | null) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let stream: MediaStream | null = null;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => { stream = s; if (video.current) { video.current.srcObject = s; video.current.play().catch(() => {}); } })
      .catch(() => setErr("Couldn't open the camera. Allow camera access, or use your device camera below."));
    if (!navigator.mediaDevices) setErr("This browser can't open the camera here. Use your device camera below.");
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, []);
  const snap = () => {
    const v = video.current; if (!v || !v.videoWidth) return;
    const s = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas"); c.width = v.videoWidth * s; c.height = v.videoHeight * s;
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    onShot(c.toDataURL("image/jpeg", 0.8));
  };
  return (
    <div className="space-y-2 rounded-lg border bg-card p-2 animate-in fade-in">
      {err ? <p className="text-xs text-destructive">{err}</p> : <video ref={video} playsInline muted className="aspect-[4/3] w-full rounded bg-muted object-cover" />}
      <div className="flex flex-wrap gap-2">
        {!err && <Button size="sm" onClick={snap}>Capture</Button>}
        {err && <label className="cursor-pointer rounded-md border px-3 py-1.5 text-xs hover:bg-muted">Open device camera<input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFallback(e.target.files)} /></label>}
        <Button size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
      </div>
    </div>
  );
}
