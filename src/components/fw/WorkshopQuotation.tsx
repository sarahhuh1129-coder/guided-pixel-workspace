import { Check, Download, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Project } from '@/lib/fw/types';
import { demoDeposit, money, quotationLines } from '@/lib/fw/workshopDemo';

export function WorkshopQuotation({ project, onAccept }: { project: Project; onAccept: () => void }) {
  const q = project.demoQuotation;
  if (!q) return null;
  async function download() {
    const { downloadDemoQuotation } = await import('@/lib/fw/workshopDocument');
    downloadDemoQuotation(project);
  }
  return <section aria-label="Demo quotation" className="space-y-5 border-y py-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-xs uppercase text-muted-foreground">Documents · Brief v{q.briefVersion}</p><h2 className="mt-1 flex items-center gap-2 text-2xl"><FileText className="size-5" />Quotation & design specification</h2></div>
      <span className="text-sm text-success">{q.acceptedAt ? 'Demo accepted' : 'Ready for review'}</span>
    </header>
    <div className="grid gap-4 sm:grid-cols-3">
      <div><p className="text-sm text-muted-foreground">Sample quotation</p><p className="text-xl">{money(q.lower)}–{money(q.upper)}</p></div>
      <div><p className="text-sm text-muted-foreground">Sample deposit</p><p className="text-xl">{money(demoDeposit(q.lower))}</p><p className="text-xs text-muted-foreground">50% of the lower price</p></div>
      <div><p className="text-sm text-muted-foreground">Sample lead time</p><p className="text-xl">6–8 weeks</p></div>
    </div>
    <details className="border-l-2 pl-4"><summary className="cursor-pointer text-sm font-medium">Review full document</summary><div className="mt-4 space-y-2">{quotationLines(project).map((line, i) => <p key={i} className="break-words text-sm">{line || '\u00a0'}</p>)}</div></details>
    <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={() => void download()}><Download />Download demo PDF</Button><Button onClick={onAccept} disabled={Boolean(q.acceptedAt)}><Check />{q.acceptedAt ? 'Demo quotation accepted' : 'Accept demo quotation'}</Button></div>
    <p className="text-xs text-muted-foreground">Simulated prices and documents. Not a real offer or contract. No payment is taken.</p>
  </section>;
}