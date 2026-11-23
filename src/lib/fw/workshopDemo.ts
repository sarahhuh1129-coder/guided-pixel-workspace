import type { Project } from './types';
import { MATERIALS, FINISHES } from './template';

export const money = (value: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(value);
export const demoDeposit = (lower: number) => lower * 0.5;
export const submittedBrief = (project: Project) => project.snapshots.at(-1)?.brief ?? project;

export function demoWelcome(project: Project) {
  const d = submittedBrief(project).design;
  return `Hello! Thanks for choosing ${project.selectedWorkshopName ?? 'our workshop'}. We've received your demo brief: ${d.width} × ${d.height} × ${d.depth} cm shelving in ${MATERIALS[d.material].label}. We can prepare a sample quotation and design specification for you. Shall we prepare the documents?`;
}

type ChatNotes = NonNullable<NonNullable<Project['demoQuotation']>['chatNotes']>;
export function createDemoQuotation(project: Project, id: string, at: number, chatNotes?: ChatNotes | null): NonNullable<Project['demoQuotation']> {
  // Illustrative demo amounts, not supplier pricing or a feasibility assessment.
  const budget = submittedBrief(project).answers.budget;
  const lower = budget === '0-1000' ? 800 : budget === '2500-5000' ? 3000 : budget === '5000+' ? 5500 : 1800;
  return { id, createdAt: at, lower, upper: Math.round(lower * 1.2), briefVersion: project.snapshots.length, ...(chatNotes ? { chatNotes } : { chatNotesFailed: chatNotes === null }) };
}

export function workshopDemoReply(project: Project, text: string) {
  if (/quot|document|specification|prepare|yes|price|cost/i.test(text)) {
    return project.demoQuotation ? 'Your sample quotation and design specification are ready below. Review the details, download the PDF, or accept the demo quotation. No payment will be taken.' : 'I’ll prepare your sample quotation and design specification from the submitted brief now. The price and lead time are illustrative, not a real workshop offer.';
  }
  if (/deliver|time|when|schedule/i.test(text)) return 'For this demo, allow 6–8 weeks after measurement confirmation and design approval. A real workshop would confirm its schedule and installation arrangements before an order.';
  if (/change|revise|size|material|finish/i.test(text)) return 'We can discuss revisions. To change the specification, return to your design brief and submit an updated version. These demo documents stay linked to the version you selected.';
  return 'Thanks for your message. We’ve noted it in this demo conversation. Would you like us to prepare the sample quotation and design specification? Final measurements, fitting and any changes would need a real workshop review.';
}

export function quotationLines(project: Project): string[] {
  const q = project.demoQuotation;
  if (!q) return [];
  const brief = submittedBrief(project);
  const d = brief.design;
  return [
    'FRAMEWRIGHT — DEMO QUOTATION & DESIGN SPECIFICATION',
    'SIMULATED DOCUMENT — NOT A REAL OFFER OR CONTRACT',
    `Reference: ${q.id} | Brief v${q.briefVersion}`,
    `Issued: ${new Date(q.createdAt).toLocaleDateString('en-GB')}`,
    `Workshop: ${project.selectedWorkshopName ?? 'Selected workshop'}`,
    `Project: ${project.name}`,
    '', 'DESIGN SPECIFICATION',
    `Shelving: ${d.width} x ${d.height} x ${d.depth} cm (width x height x depth)`,
    `${d.columns} bays; ${d.shelves} shelves per bay; cupboards: ${d.cupboards ? `yes, ${d.cupboardHeight} cm high` : 'no'}`,
    `Material: ${MATERIALS[d.material].label}; finish: ${FINISHES[d.finish]}`,
    ...(d.finish === 'matte-paint' ? [`Colour: ${d.colour}`] : []),
    `Location: ${brief.answers.location ?? 'To confirm'}`,
    `Room: ${brief.answers.room ?? 'To confirm'}`,
    `Requested timing: ${brief.answers.date ?? 'To confirm'}`,
    `Obstacles: ${brief.answers.obstacles ?? 'To confirm'}`,
    '', 'AGREED IN CHAT',
    ...(q.chatNotesFailed ? ['Chat notes could not be added; based on the submitted brief only.'] : !q.chatNotes?.length ? ['No additional requests from the chat.'] : q.chatNotes.map(n => `- ${n.text} (${n.status === 'note' ? 'included as a note' : 'needs a real workshop check'})`)),
    '', 'ILLUSTRATIVE QUOTATION',
    `Sample price range: ${money(q.lower)}–${money(q.upper)}`,
    `Platform deposit: ${money(demoDeposit(q.lower))} (50% of the lower quote bound)`,
    'Sample lead time: 6–8 weeks after measurements and design approval.',
    'Sample scope: manufacture and finish of the shelving described above.',
    'Delivery, installation, tax treatment and site conditions: to confirm.',
    'No real feasibility check, workshop commitment or payment is made in this demo.',
    '', q.acceptedAt ? `Demo accepted: ${new Date(q.acceptedAt).toLocaleString('en-GB')}` : 'Status: awaiting customer demo approval',
    'Acceptance is a simulation only; not a signature, binding contract or paid order.',
  ];
}