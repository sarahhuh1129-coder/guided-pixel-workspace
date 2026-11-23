import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { MessagesSquare, ArrowRight } from 'lucide-react';
import { CustomerAccount } from '@/components/fw/CustomerAccount';
import { Button } from '@/components/ui/button';
import { loadProjects } from '@/lib/fw/storage';
import type { Project } from '@/lib/fw/types';

export const Route = createFileRoute('/workshop-chats/')({
  head: () => ({ meta: [
    { title: 'Your workshop conversations — Framewright' },
    { name: 'description', content: 'Return to selected workshops and saved demo conversations for your furniture projects.' },
    { property: 'og:title', content: 'Your workshop conversations — Framewright' },
    { property: 'og:description', content: 'Your selected workshops and furniture project conversations.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: WorkshopChats,
});

function WorkshopChats() {
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => setProjects(loadProjects().filter((p) => p.selectedWorkshopId && p.status === 'submitted')), []);
  return <main className="mx-auto w-full max-w-5xl px-6 py-6">
    <div className="flex justify-end"><CustomerAccount /></div>
    <h1 className="mt-10 text-4xl">Chat with workshop</h1>
    {projects.length ? <ul className="mt-8 divide-y border-y">{projects.map((p) => <li key={p.id} className="flex items-center gap-4 py-5">
      <MessagesSquare className="size-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1"><h2 className="break-words font-medium">{p.selectedWorkshopName ?? 'Selected workshop'}</h2><p className="text-sm text-muted-foreground">{p.name} · Demo · {p.workshopChat.length} message(s)</p></div>
      <Button asChild variant="outline" size="icon"><Link to="/workshop-chats/$projectId" params={{ projectId: p.id }} aria-label={`Open chat for ${p.name}`} title="Open chat"><ArrowRight /></Link></Button>
    </li>)}</ul> : <div className="grid justify-items-center gap-4 py-24 text-center"><MessagesSquare className="size-10 text-muted-foreground" /><h2 className="text-2xl">No workshop conversations yet</h2><Button asChild variant="outline"><Link to="/projects">Choose a project</Link></Button></div>}
  </main>;
}