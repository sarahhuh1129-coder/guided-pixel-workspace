import type { DesignState, Finish, Material } from "@/lib/fw/types";
import { FINISHES, MATERIALS, PAINT_COLOURS, SHELVING_RULES as R } from "@/lib/fw/template";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

function Row({ label, value, unit, min, max, step = 1, onChange }: { label: string; value: number; unit?: string; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs"><span>{label}</span><span className="font-medium tabular-nums">{value}{unit ? ` ${unit}` : ""}</span></div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={([v]) => v !== undefined && onChange(v)} />
    </div>
  );
}

export function DesignControls({ d, onChange }: { d: DesignState; onChange: (patch: Partial<DesignState>, label: string) => void }) {
  return (
    <div className="mt-3 space-y-3 rounded-lg border bg-card p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Shelving template · design controls</div>
      <Row label="Width" unit="cm" value={d.width} min={R.width.min} max={R.width.max} step={5} onChange={(v) => onChange({ width: v }, `Width ${v} cm`)} />
      <Row label="Height" unit="cm" value={d.height} min={R.height.min} max={R.height.max} step={5} onChange={(v) => onChange({ height: v }, `Height ${v} cm`)} />
      <Row label="Depth" unit="cm" value={d.depth} min={R.depth.min} max={R.depth.max} onChange={(v) => onChange({ depth: v }, `Depth ${v} cm`)} />
      <Row label="Bays" value={d.columns} min={R.columns.min} max={R.columns.max} onChange={(v) => onChange({ columns: v }, `${v} bays`)} />
      <Row label="Shelves per bay" value={d.shelves} min={R.shelves.min} max={R.shelves.max} onChange={(v) => onChange({ shelves: v }, `${v} shelves`)} />
      <label className="flex items-center justify-between text-xs">Lower cupboards
        <Switch checked={d.cupboards} onCheckedChange={(c) => onChange({ cupboards: c }, c ? "Added cupboards" : "Removed cupboards")} />
      </label>
      {d.cupboards && <Row label="Cupboard height" unit="cm" value={d.cupboardHeight} min={R.cupboardHeight.min} max={R.cupboardHeight.max} onChange={(v) => onChange({ cupboardHeight: v }, `Cupboards ${v} cm`)} />}
      <div>
        <div className="mb-1 text-xs">Material</div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(MATERIALS) as Material[]).map((m) => (
            <button key={m} onClick={() => onChange({ material: m }, MATERIALS[m].label)} className={cn("rounded-full border px-2.5 py-1 text-xs", d.material === m ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted")}>{MATERIALS[m].label}</button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1 text-xs">Finish</div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(FINISHES) as Finish[]).filter((f) => (d.material === "painted-mdf") === (f === "matte-paint")).map((f) => (
            <button key={f} onClick={() => onChange({ finish: f }, FINISHES[f])} className={cn("rounded-full border px-2.5 py-1 text-xs", d.finish === f ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted")}>{FINISHES[f]}</button>
          ))}
        </div>
      </div>
      {d.material === "painted-mdf" && (
        <div>
          <div className="mb-1 text-xs">Colour</div>
          <div className="flex gap-2">
            {PAINT_COLOURS.map((c) => (
              <button key={c.hex} title={c.name} aria-label={c.name} onClick={() => onChange({ colour: c.hex }, `Colour ${c.name}`)} style={{ background: c.hex }} className={cn("h-7 w-7 rounded-full border-2", d.colour === c.hex ? "border-primary" : "border-border")} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
