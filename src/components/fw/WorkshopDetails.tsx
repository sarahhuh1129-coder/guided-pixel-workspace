import { useState } from "react";
import type { Match, CheckStatus } from "@/lib/fw/matching";
import type { SupplierOption } from "@/lib/fw/suppliers";
import { cn } from "@/lib/utils";

export const statusStyle: Record<CheckStatus, string> = {
  supported: "bg-success-soft text-success",
  confirm: "bg-warning-soft text-warning",
  conflict: "bg-danger-soft text-destructive",
};
export const statusLabel: Record<CheckStatus, string> = {
  supported: "Supported by workshop records",
  confirm: "Requires workshop confirmation",
  conflict: "Conflicts with a recorded constraint",
};

export function StatusPill({ s, short }: { s: CheckStatus; short?: boolean }) {
  const t = short ? { supported: "Supported", confirm: "Confirm", conflict: "Conflict" }[s] : statusLabel[s];
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium", statusStyle[s])}>{t}</span>;
}

export function WorkshopDetails({ matches, saved, onSave }: { matches: Match[]; saved: string[]; onSave: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const n = matches.filter((m) => m.overall !== "conflict").length;
  return (
    <div className="mt-2">
      <button onClick={() => setOpen(!open)} className="text-xs font-medium text-primary underline-offset-4 hover:underline">
        {open ? "Hide matching workshops" : `View matching workshops (${n} potential match${n === 1 ? "" : "es"})`}
      </button>
      {open && (
        <div className="mt-2 space-y-3">
          <p className="text-[11px] text-muted-foreground">
            Demo data — fictional example records, not a live supplier connection. A potential match is not an assigned artisan, a quote or an approved design.
          </p>
          {matches.map((m) => (
            <div key={m.workshop.id} className={cn("rounded-lg border bg-card p-3", m.overall === "conflict" && "opacity-70")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{m.workshop.name}</div>
                  <div className="text-[11px] text-muted-foreground">{m.workshop.serviceAreas.join(" · ")}</div>
                </div>
                <StatusPill s={m.overall} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{m.workshop.profile}</p>
              {m.workshop.portfolio[0] && <figure className="mt-2">
                <img src={m.workshop.portfolio[0].src} alt={m.workshop.portfolio[0].caption} loading="lazy" width={1024} height={768} className="aspect-[4/3] w-full rounded-md object-cover" />
                <figcaption className="mt-1 text-[11px] text-muted-foreground">Workshop portfolio example (demo) — {m.workshop.portfolio[0].caption}. Not your design.</figcaption>
              </figure>}
              {m.option && <OptionFacts o={m.option} />}
              <ul className="mt-2 space-y-1">
                {m.checks.map((c) => (
                  <li key={c.key} className="flex items-start gap-2 text-xs">
                    <StatusPill s={c.status} short />
                    <span><span className="font-medium">{c.label}:</span> {c.detail}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span>
                  Record updated {new Date(m.workshop.lastUpdated).toLocaleDateString("en-GB")}
                  {m.option && ` · checked ${new Date(m.option.retrievedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`}
                  {m.outdated && <span className="ml-1 font-medium text-warning">· Outdated — may have changed</span>}
                  {m.workshop.pricingNote && ` · ${m.workshop.pricingNote}`}
                </span>
                <button onClick={() => onSave(m.workshop.id)} className="font-medium text-primary hover:underline">
                  {saved.includes(m.workshop.id) ? "Saved to brief ✓" : "Save example to brief"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const d = (x: string) => new Date(x).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
function OptionFacts({ o }: { o: SupplierOption }) {
  const r = o.reviews;
  return (
    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
      <dt className="text-muted-foreground">Work status</dt><dd>{o.workStatus}</dd>
      <dt className="text-muted-foreground">Material</dt><dd>{o.materialAvailability?.status ?? "Unknown"}</dd>
      <dt className="text-muted-foreground">Open start windows</dt>
      <dd>{o.openWindows.length ? o.openWindows.slice(0, 2).map((w) => `${d(w.from)}–${d(w.to)}`).join(", ") : "None open"}</dd>
      <dt className="text-muted-foreground">Typical production</dt>
      <dd>{o.productionDays.min !== null ? `${o.productionDays.min}–${o.productionDays.max} days` : "Unknown"}</dd>
      <dt className="text-muted-foreground">Delivery</dt>
      <dd>{o.delivery.maxDays !== null ? `${o.delivery.minDays}–${o.delivery.maxDays} days, ${o.delivery.offered.toLowerCase()}` : "Not recorded"}</dd>
      <dt className="text-muted-foreground">Minimum value</dt>
      <dd>{o.minimumProjectValue.amount !== null ? `£${o.minimumProjectValue.amount.toLocaleString()} minimum — not a quote` : "Not recorded"}</dd>
      <dt className="text-muted-foreground">Reviews</dt>
      <dd>{r.count && r.average !== null ? `${r.average.toFixed(1)}/${r.scaleMax ?? 5} from ${r.count} · ${r.label}` : r.label}</dd>
      {o.indicativeCompletion && <><dt className="text-muted-foreground">Indicative finish</dt><dd>~{d(o.indicativeCompletion)} (not confirmed)</dd></>}
    </dl>
  );
}
