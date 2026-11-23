import type { Project } from "@/lib/fw/types";
import type { Match } from "@/lib/fw/matching";
import { essentialsAndFlexible, labelFor, unresolved } from "@/lib/fw/flow";
import { FINISHES, MATERIALS } from "@/lib/fw/template";
import { StatusPill } from "./WorkshopDetails";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { selectWorkshop } from '@/lib/fw/workshopSelection';

function Section({ title, stage, onEdit, children }: { title: string; stage?: number; onEdit: (n: number) => void; children: React.ReactNode }) {
  return (
    <section className="border-b pb-3">
      <div className="mb-1 flex items-center justify-between">
        <h3 className="text-base font-semibold">{title}</h3>
        {stage && <button onClick={() => onEdit(stage)} className="text-xs text-primary hover:underline">Edit</button>}
      </div>
      <div className="space-y-1 text-sm">{children}</div>
    </section>
  );
}

export function BriefReview({ p, matches, onEdit, onChange }: { p: Project; matches: Match[]; onEdit: (n: number) => void; onChange: (fn: (x: Project) => Project) => void }) {
  const a = p.answers;
  const d = p.design;
  const { ess, flex } = essentialsAndFlexible(p);
  const show = (k: keyof typeof a) => (a[k] ? labelFor(k, a[k]!, p) : "—");
  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-2xl">Your design brief</h2>
        <p className="text-xs text-muted-foreground">Assembled from your answers. Edit anything before submitting. Artisan quote required — no price is generated.</p>
      </div>
      <Section title="Intended use" stage={1} onEdit={onEdit}><p>{show("purpose")} · {show("location")}</p></Section>
      <Section title="Space" stage={2} onEdit={onEdit}>
        <p>Room: {show("room")}</p>
        <p>Measurements: {p.measurements.status === "missing" ? "Missing" : `${p.measurements.width} × ${p.measurements.height} × ${p.measurements.depth} cm`} <span className="text-muted-foreground">({p.measurements.status === "manual" ? "entered manually" : p.measurements.status === "scan" ? "from scan" : "still missing"})</span></p>
        <p>Obstacles (customer-confirmed): {show("obstacles")}</p>
        {p.photos.length > 0 && <div className="flex gap-2">{p.photos.map((ph) => <img key={ph.id} src={ph.dataUrl} alt="Space photo" className="h-16 w-16 rounded object-cover" />)}</div>}
        {p.photos[0]?.note && <p className="text-xs text-muted-foreground">{p.photos[0].note}</p>}
      </Section>
      <Section title="Selected configuration" stage={6} onEdit={onEdit}>
        <p>Shelving template · {d.width} × {d.height} × {d.depth} cm · {d.columns} bays · {d.shelves} shelves per bay{d.cupboards ? ` · lower cupboards ${d.cupboardHeight} cm` : ""}</p>
        <p>{MATERIALS[d.material].label} · {FINISHES[d.finish]}{d.material === "painted-mdf" ? ` · colour ${d.colour}` : ""} · style {show("style")}</p>
        <p className="text-xs text-muted-foreground">{p.versions.length} preview version(s) kept. Indicative until designer and artisan review.</p>
      </Section>
      <Section title="Timing & budget" stage={3} onEdit={onEdit}>
        <p>Requested receipt: {show("date")} {a.dateFlex && `(${show("dateFlex").toLowerCase()})`} — <span className="text-warning">not a workshop commitment; requires confirmation</span></p>
        <p>Budget: {show("budget")} {a.budgetFlex && `(${show("budgetFlex").toLowerCase()})`} · <span className="font-medium">Artisan quote required</span></p>
      </Section>
      <Section title="Essential vs flexible" onEdit={onEdit}>
        <p><span className="font-medium">Essential:</span> {ess.join("; ") || "None set"}</p>
        <p><span className="font-medium">Flexible:</span> {flex.join("; ") || "None set"}</p>
      </Section>
      {p.designerIdeas.length > 0 && (
        <Section title="Ideas for designer" onEdit={onEdit}>
          {p.designerIdeas.map((i) => <p key={i.id}>{i.idea} <span className="rounded bg-warning-soft px-1.5 text-[11px] text-warning">{i.label}</span></p>)}
        </Section>
      )}
      <Section title="Potential workshop matches" onEdit={onEdit}>
        <p className="text-xs text-muted-foreground">Choose a workshop to discuss your brief. Demo records — availability and quotes need confirmation.</p>
        {matches.length === 0 && <p>No workshop options available. Try changing your requirements or retry the workshop lookup.</p>}
        {matches.map((m) => (
          <div key={m.workshop.id} className="space-y-2 rounded-lg border bg-card p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{m.workshop.name}</span><StatusPill s={m.overall} short /></div>
            <p className="text-xs text-muted-foreground">{m.workshop.serviceAreas.join(' · ')} · {m.summary}</p>
            {m.option && <p className="text-xs">{m.option.workStatus} · {m.option.productionDays.min !== null ? `${m.option.productionDays.min}–${m.option.productionDays.max} days production` : 'Production time to confirm'}</p>}
            {m.overall === 'conflict' && <p className="text-xs text-destructive">{m.checks.filter((c) => c.status === 'conflict').map((c) => `${c.label}: ${c.detail}`).join(' · ')}</p>}
            <Button size="sm" variant={p.selectedWorkshopId === m.workshop.id ? 'default' : 'outline'} disabled={m.overall === 'conflict'} aria-pressed={p.selectedWorkshopId === m.workshop.id} onClick={() => onChange((x) => selectWorkshop(x, m))}>
              {m.overall === 'conflict' ? 'Unavailable for this brief' : p.selectedWorkshopId === m.workshop.id ? 'Selected' : 'Select workshop'}
            </Button>
          </div>
        ))}
      </Section>
      <Section title="Your references & notes" onEdit={onEdit}>
        <Textarea value={p.references} onChange={(e) => onChange((x) => ({ ...x, references: e.target.value }))} placeholder="Links, notes, anything else for the designer" />
      </Section>
      <Section title="Unresolved questions" onEdit={onEdit}>
        <ul className="list-disc pl-5">{unresolved(p, matches).map((u, i) => <li key={i}>{u}</li>)}</ul>
      </Section>
      {p.snapshots.length > 0 && <p className="text-xs text-muted-foreground">Previously submitted versions: {p.snapshots.map((s) => `v${s.version} (${new Date(s.submittedAt).toLocaleString("en-GB")})`).join(", ")}</p>}
    </div>
  );
}
