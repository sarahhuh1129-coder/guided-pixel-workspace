import { useEffect, useRef, useState } from "react";
import type { DesignState, Project } from "@/lib/fw/types";
import { buildImagePrompt, visualSignature } from "@/lib/fw/imagePrompt";
import { streamImage } from "@/lib/stream-image";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Phase = "idle" | "queued" | "creating" | "done" | "error";
const DEBOUNCE = 1500;

function friendly(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (/ 402/.test(m)) return "AI credits have run out, so no new image can be created. The 3D view still works.";
  if (/ 429/.test(m)) return "Too many images right now. Please try again in a moment.";
  return "The image couldn't be created right now. The 3D view still works.";
}

/** Runs in the background whenever visible design details change. */
export function useAiImage(design: DesignState, answers: Project["answers"], enabled: boolean) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [src, setSrc] = useState<string | null>(null);
  const [isFinal, setFinal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<{ sig: string; src: string; label: string }[]>([]);
  const lastSig = useRef<string | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  const [nonce, setNonce] = useState(0);
  const sig = visualSignature(design, answers);

  useEffect(() => {
    if (!enabled) return;
    if (sig === lastSig.current && nonce === 0) return;
    setPhase("queued");
    const t = setTimeout(async () => {
      ctrl.current?.abort();
      const c = new AbortController();
      ctrl.current = c;
      lastSig.current = sig;
      setError(null); setFinal(false); setPhase("creating");
      try {
        let last = "";
        await streamImage("/api/generate-image", { prompt: buildImagePrompt(design, answers) }, (url, fin) => { last = url; setSrc(url); setFinal(fin); }, c.signal);
        if (c.signal.aborted) return;
        setPhase("done");
        setHistory((h) => [{ sig, src: last, label: `${design.width}×${design.height} · ${design.material}` }, ...h].slice(0, 6));
      } catch (e) {
        if (c.signal.aborted || (e instanceof Error && e.name === "AbortError")) return;
        setError(friendly(e)); setPhase("error");
      }
    }, DEBOUNCE);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, enabled, nonce]);

  return { phase, src, isFinal, error, history, setSrc, regenerate: () => { lastSig.current = null; setNonce((n) => n + 1); } };
}

export type AiImageState = ReturnType<typeof useAiImage>;

export function AiImagePanel({ s, compact }: { s: AiImageState; compact?: boolean }) {
  const busy = s.phase === "queued" || s.phase === "creating";
  const label = s.phase === "queued" ? "Image being created…" : s.phase === "creating" ? "Image creating…" : null;
  return (
    <div className="relative h-full w-full overflow-hidden bg-muted">
      {s.src ? (
        <img src={s.src} alt="AI impression of your shelving in a room" className={cn("h-full w-full object-cover transition-[filter] duration-700", s.isFinal ? "blur-0" : "blur-2xl")} />
      ) : (
        <div className="h-full w-full animate-pulse bg-gradient-to-br from-muted to-secondary" />
      )}
      {label && (
        <div className="absolute inset-0 grid place-items-center">
          <span className="flex items-center gap-2 rounded-full bg-card/90 px-3 py-1.5 text-xs font-medium shadow animate-in fade-in">
            <span className="h-2 w-2 animate-ping rounded-full bg-primary" />{label}
          </span>
        </div>
      )}
      {!compact && s.error && <div className="absolute inset-x-3 top-12 rounded bg-card/95 p-2 text-xs text-destructive">{s.error}</div>}
      {!compact && (
        <>
          <span className="absolute left-3 top-3 rounded bg-card/90 px-2 py-1 text-[11px]">AI impression · not to scale — the 3D model shows exact measurements</span>
          <div className="absolute inset-x-3 bottom-14 flex items-end justify-between gap-2">
            <div className="flex gap-1.5 overflow-x-auto">
              {s.history.map((h, i) => (
                <button key={i} onClick={() => s.setSrc(h.src)} title={h.label} className={cn("h-12 w-16 shrink-0 overflow-hidden rounded border-2", s.src === h.src ? "border-primary" : "border-card")}>
                  <img src={h.src} alt={h.label} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
            <Button size="sm" variant="secondary" disabled={busy} onClick={s.regenerate}>Regenerate</Button>
          </div>
        </>
      )}
    </div>
  );
}
