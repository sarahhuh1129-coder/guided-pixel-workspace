import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { getProject, saveProject, uid } from '@/lib/fw/storage';
import type { Project } from '@/lib/fw/types';
import { MATERIALS, FINISHES } from '@/lib/fw/template';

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
  useEffect(() => { setProject(getProject(projectId) ?? null); setLoaded(true); setText(''); }, [projectId]);
  if (!loaded) return <main className="p-6">Loading conversation…</main>;
  if (!project?.selectedWorkshopId || project.status !== 'submitted') return <main className="p-6">No selected workshop for this project. <Link to="/projects" className="text-primary underline">Back to projects</Link></main>;
  const brief = project.snapshots.at(-1)?.brief ?? project;
  const d = brief.design;
  function send() {
    if (!project || !text.trim()) return;
    const next = { ...project, workshopChat: [...project.workshopChat, { id: uid(), text: text.trim(), at: Date.now() }] };
    saveProject(next); setProject(next); setText('');
  }
  return <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6">
    <header className="space-y-4"><Button asChild variant="ghost" size="sm"><Link to="/workshop-chats"><ArrowLeft />Workshop chats</Link></Button>
      <h1 className="break-words text-3xl">{project.selectedWorkshopName ?? 'Selected workshop'}</h1><p className="text-muted-foreground">{project.name}</p>
    </header>
    <p className="border-l-2 border-warning bg-warning-soft px-4 py-3 text-sm">Demo — the workshop hasn't received this yet. Messages stay on this device; no workshop replies or quotes are connected.</p>
    <section className="space-y-2 border-y py-4"><h2 className="text-xl">Selected brief · v{project.snapshots.length}</h2>
      <p className="text-sm">{d.width} × {d.height} × {d.depth} cm · {d.columns} bays · {d.shelves} shelves per bay</p>
      <p className="text-sm">{MATERIALS[d.material].label} · {FINISHES[d.finish]} · {brief.answers.location ?? 'Location to confirm'}</p>
      <Button asChild variant="outline" size="sm"><Link to="/project/$id" params={{ id: project.id }}>View design brief</Link></Button>
    </section>
    <section aria-label="Workshop messages" className="flex min-h-40 flex-col gap-3">
      {!project.workshopChat.length && <p className="text-sm text-muted-foreground">No messages yet.</p>}
      {project.workshopChat.map((m) => <div key={m.id} className="ml-auto max-w-[90%] rounded-lg bg-primary px-4 py-3 text-primary-foreground"><p className="whitespace-pre-wrap break-words text-sm">{m.text}</p><p className="mt-2 text-xs">You · {new Date(m.at).toLocaleString('en-GB')} · Saved locally</p></div>)}
    </section>
    <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-3 border-t pt-4"><Textarea aria-label="Message to workshop" placeholder="Message to workshop" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0" /><Button type="submit" size="icon" disabled={!text.trim()} aria-label="Save demo message" title="Save demo message"><Send /></Button></form>
  </main>;
}