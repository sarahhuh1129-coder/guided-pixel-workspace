import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Project } from "@/lib/fw/types";
import { deleteProject, loadProjects, newProject, saveProject } from "@/lib/fw/storage";
import { Button } from "@/components/ui/button";
import hero from "@/assets/portfolio-oak-alcove.jpg";
import { CustomerAccount } from '@/components/fw/CustomerAccount';

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Framewright — shape your furniture idea" },
    { name: "description", content: "Explore furniture ideas in your space, guided by what partner workshops can offer." },
    { property: "og:title", content: "Framewright — shape your furniture idea" },
    { property: "og:description", content: "Explore furniture ideas in your space, guided by what partner workshops can offer." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Home,
});

function Home() {
  const nav = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => setProjects(loadProjects()), []);
  const start = () => { const p = newProject(); saveProject(p); nav({ to: "/project/$id", params: { id: p.id } }); };
  return (
    <main className="min-h-screen">
      <div className="mx-auto flex max-w-6xl justify-end px-6 pt-5"><CustomerAccount /></div>
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 lg:grid-cols-2 lg:items-center lg:py-20">
        <div>
          <p className="text-sm font-medium text-primary">Framewright</p>
          <h1 className="mt-3 text-4xl leading-tight lg:text-6xl">Explore furniture ideas in your space, guided by what partner workshops can offer.</h1>
          <p className="mt-5 max-w-lg text-muted-foreground">Answer a few questions, shape a piece in 3D, and send a clear brief to a designer. No instant prices — artisans quote later.</p>
          <Button size="lg" className="mt-8" onClick={start}>Start a new project</Button>
        </div>
        <img src={hero} alt="Oak alcove bookcase from a demo workshop portfolio" width={1024} height={768} className="aspect-[4/3] w-full rounded-2xl object-cover" />
      </div>
      {projects.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pb-16">
          <h2 className="text-2xl">Your saved projects</h2>
          <ul className="mt-4 divide-y rounded-xl border bg-card">
            {projects.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <Link to="/project/$id" params={{ id: p.id }} className="flex-1">
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.status === "submitted" ? `Submitted v${p.snapshots.length}` : "Draft"} · updated {new Date(p.updatedAt).toLocaleString("en-GB")}</div>
                </Link>
                <Button variant="ghost" size="sm" onClick={() => { deleteProject(p.id); setProjects(loadProjects()); }}>Delete</Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="px-6 pb-8 text-center text-xs text-muted-foreground">All workshops shown are fictional demonstration records.</p>
    </main>
  );
}
