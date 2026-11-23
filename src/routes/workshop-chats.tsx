import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/workshop-chats')({
  head: () => ({ meta: [
    { title: 'Workshop chats — Framewright' },
    { name: 'description', content: 'Your workshop conversation space in Framewright.' },
    { property: 'og:title', content: 'Workshop chats — Framewright' },
    { property: 'og:description', content: 'Your workshop conversation space in Framewright.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <Outlet />,
});