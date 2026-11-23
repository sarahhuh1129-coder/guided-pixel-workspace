import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { FolderOpen, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CustomerAccount } from '@/components/fw/CustomerAccount';
import { deleteProject, loadProjects, newProject, saveProject } from '@/lib/fw/storage';
import type { Project } from '@/lib/fw/types';

export const Route = createFileRoute('/projects')({
  head: () => ({ meta: [
    { title: 'Your projects — Framewright' },
    { name: 'description', content: 'Return to your saved furniture designs and customer conversations in Framewright.' },
    { property: 'og:title', content: 'Your projects — Framewright' },
    { property: 'og:description', content: 'Return to your saved furniture designs and customer conversations in Framewright.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Projects,
});

function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const navigate = useNavigate();
  useEffect(() => setProjects(loadProjects()), []);
  const start = () => {
    const project = newProject(); saveProject(project);
    void navigate({ to: '/project/$id', params: { id: project.id } });
  };
  return <main className="mx-auto w-full max-w-5xl px-6 py-6">
    <div className="flex justify-end"><CustomerAccount /></div>
    <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-4xl">Projects</h1>
      <Button onClick={start}><Plus />Start a new project</Button>
    </div>
    {projects.length === 0 ? <div className="grid justify-items-center gap-4 py-24 text-center">
      <FolderOpen className="size-10 text-muted-foreground" />
      <h2 className="text-2xl">No projects yet</h2>
      <Button variant="outline" onClick={start}><Plus />Start a new project</Button>
    </div> : <ul className="mt-8 divide-y border-y">
      {projects.map((project) => <li key={project.id} className="flex items-center gap-4 py-5">
        <FolderOpen className="size-5 shrink-0 text-primary" />
        <Link to="/project/$id" params={{ id: project.id }} className="min-w-0 flex-1">
          <div className="break-words font-medium">{project.name}</div>
          <div className="mt-1 text-xs text-muted-foreground">{project.status === 'submitted' ? 'Submitted' : 'Draft'} · {new Date(project.updatedAt).toLocaleDateString('en-GB')}</div>
        </Link>
        <Button variant="ghost" size="icon" aria-label={`Delete ${project.name}`} title="Delete project" onClick={() => { deleteProject(project.id); setProjects(loadProjects()); }}><Trash2 /></Button>
      </li>)}
    </ul>}
  </main>;
}