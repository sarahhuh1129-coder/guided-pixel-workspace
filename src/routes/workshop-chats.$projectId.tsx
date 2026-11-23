import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowLeft, Send, FileText, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { getProject, saveProject, uid } from '@/lib/fw/storage';
import type { Project } from '@/lib/fw/types';
import { MATERIALS, FINISHES } from '@/lib/fw/template';
import { WorkshopQuotation } from '@/components/fw/WorkshopQuotation';
import { createDemoQuotation, demoWelcome, submittedBrief, workshopDemoReply } from '@/lib/fw/workshopDemo';

export const Route = createFileRoute('/workshop-chats/$projectId')({
  head: () => ({ meta: [
    { title: 'Workshop chat & brief — Framewright' },
    { name: 'description', content: 'Discuss your selected furniture brief in a local demo workshop conversation.' },
    { property: 'og:title', content: 'Workshop chat & brief — Framewright' },
    { property: 'og:description', content: 'Your selected workshop, design brief and saved demo messages.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: WorkshopChat,
});

function WorkshopChat() {
  const { projectId } = Route.useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    let saved = getProject(projectId) ?? null;
    if (saved?.selectedWorkshopId && saved.status === 'submitted' && !saved.workshopChat.some(m => m.role === 'workshop')) {
      saved = { ...saved, workshopChat: [...saved.workshopChat, { id: uid(), role: 'workshop', text: demoWelcome(saved), at: Date.now() }] };
      saveProject(saved);
    }
    setProject(saved); setLoaded(true); setText(''); setPending(null);
  }, [projectId]);
  useEffect(() => {
    if (pending === null) return;
    const timer = window.setTimeout(async () => {
      const current = getProject(projectId);
      if (!current) { setPending(null); return; }
      const reply = workshopDemoReply(current, pending);
      const next: Project = { ...current, workshopChat: [...current.workshopChat, { id: uid(), role: 'workshop', text: reply, at: Date.now() }] };
      if (!next.demoQuotation && /quot|document|specification|prepare|yes|price|cost/i.test(pending)) {
        let notes: { text: string; status: 'note' | 'needs-check' }[] | null = null;
        try {
          const res = await fetch('/api/workshop-notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brief: { design: submittedBrief(current).design, answers: submittedBrief(current).answers }, chat: current.workshopChat.map(m => ({ role: m.role, text: m.text })) }) });
          if (res.ok) notes = ((await res.json()) as { notes: typeof notes }).notes ?? [];
        } catch { notes = null; }
        next.demoQuotation = createDemoQuotation(next, `DEMO-${uid().toUpperCase()}`, Date.now(), notes);
        const picked = notes?.length ? ` From our chat I've noted: ${notes.map(n => n.text).join('; ')}.` : notes === null ? ' I couldn\'t add notes from our chat, so it is based on your submitted brief.' : '';
        next.workshopChat.push({ id: uid(), role: 'workshop', text: `Your sample documents are ready below.${picked} Please review before accepting the demo.`, at: Date.now() });
      }
      saveProject(next); setProject(next); setPending(null);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [pending, projectId]);
  if (!loaded) return <main className="p-6">Loading conversation…</main>;
  if (!project?.selectedWorkshopId || project.status !== 'submitted') return <main className="p-6">No selected workshop for this project. <Link to="/projects" className="text-primary underline">Back to projects</Link></main>;
  const brief = submittedBrief(project);
  const d = brief.design;
  function send(value = text) {
    if (!project || !value.trim() || pending !== null) return;
    const next: Project = { ...project, workshopChat: [...project.workshopChat, { id: uid(), role: 'customer', text: value.trim(), at: Date.now() }] };
    saveProject(next); setProject(next); setText(''); setPending(value.trim());
  }
  function accept() {
    if (!project?.demoQuotation || project.demoQuotation.acceptedAt) return;
    const at = Date.now();
    const next: Project = { ...project, demoQuotation: { ...project.demoQuotation, acceptedAt: at }, workshopChat: [...project.workshopChat,
      { id: uid(), role: 'customer', text: 'I accept this demo quotation and design specification.', at },
      { id: uid(), role: 'workshop', text: 'Thank you! Your demo approval is saved and included in the downloadable document. In a real order, we would confirm measurements and final terms before signatures and the platform deposit. No order or payment has been made here.', at },
    ] };
    saveProject(next); setProject(next);
  }
  return <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6">
    <header className="space-y-4"><Button asChild variant="ghost" size="sm"><Link to="/workshop-chats"><ArrowLeft />Workshop chats</Link></Button>
      <h1 className="break-words text-3xl">{project.selectedWorkshopName ?? 'Selected workshop'}</h1><p className="text-muted-foreground">{project.name}</p>
    </header>
    <p className="border-l-2 border-warning bg-warning-soft px-4 py-3 text-sm">Demo — simulated workshop replies and sample documents. Saved on this device only; nothing is sent to a real workshop.</p>
    <section className="space-y-2 border-y py-4"><h2 className="text-xl">Selected brief · v{project.snapshots.length}</h2>
      <p className="text-sm">{d.width} × {d.height} × {d.depth} cm · {d.columns} bays · {d.shelves} shelves per bay</p>
      <p className="text-sm">{MATERIALS[d.material].label} · {FINISHES[d.finish]} · {brief.answers.location ?? 'Location to confirm'}</p>
      <Button asChild variant="outline" size="sm"><Link to="/project/$id" params={{ id: project.id }}>View design brief</Link></Button>
    </section>
    <section aria-label="Workshop messages" className="flex min-h-40 flex-col gap-3">
      {!project.workshopChat.length && <p className="text-sm text-muted-foreground">No messages yet.</p>}
      {project.workshopChat.map((m) => <div key={m.id} className={`max-w-[90%] rounded-md px-4 py-3 motion-safe:animate-in motion-safe:fade-in ${m.role === 'workshop' ? 'mr-auto border bg-card text-card-foreground' : 'ml-auto bg-primary text-primary-foreground'}`}><p className="whitespace-pre-wrap break-words text-sm">{m.text}</p><p className="mt-2 text-xs">{m.role === 'workshop' ? `${project.selectedWorkshopName ?? 'Workshop'} · Simulated` : 'You'} · {new Date(m.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p></div>)}
      {pending !== null && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 motion-safe:animate-spin" />{!project.demoQuotation && /quot|document|specification|prepare|yes|price|cost/i.test(pending) ? 'Workshop preparing demo documents…' : 'Workshop typing…'}</p>}
    </section>
    {!project.demoQuotation && <div><Button variant="outline" disabled={pending !== null} onClick={() => send('Please prepare my demo quotation and design specification.')}><FileText />Request demo documents</Button></div>}
    {project.demoQuotation && <WorkshopQuotation project={project} onAccept={accept} />}
    <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-3 border-t pt-4"><Textarea aria-label="Message to workshop" placeholder="Message to workshop" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0" /><Button type="submit" size="icon" disabled={!text.trim() || pending !== null} aria-label="Send demo message" title="Send demo message"><Send /></Button></form>
  </main>;
}