import { createFileRoute } from '@tanstack/react-router';
import { MessagesSquare } from 'lucide-react';
import { CustomerAccount } from '@/components/fw/CustomerAccount';

export const Route = createFileRoute('/workshop-chats')({
  head: () => ({ meta: [
    { title: 'Workshop chats — Framewright' },
    { name: 'description', content: 'Your workshop conversation space in Framewright.' },
    { property: 'og:title', content: 'Workshop chats — Framewright' },
    { property: 'og:description', content: 'Your workshop conversation space in Framewright.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: WorkshopChats,
});

function WorkshopChats() {
  return <main className="mx-auto w-full max-w-5xl px-6 py-6">
    <div className="flex justify-end"><CustomerAccount /></div>
    <h1 className="mt-10 text-4xl">Chat with workshop</h1>
    <div className="grid justify-items-center gap-4 py-24 text-center">
      <MessagesSquare className="size-10 text-muted-foreground" />
      <h2 className="text-2xl">No workshop conversations yet</h2>
      <p className="text-sm text-muted-foreground">Workshop messaging is not available yet.</p>
    </div>
  </main>;
}