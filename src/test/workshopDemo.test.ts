import { describe, expect, it } from 'vitest';
import { newProject } from '@/lib/fw/storage';
import { createDemoQuotation, demoDeposit, quotationLines, workshopDemoReply } from '@/lib/fw/workshopDemo';

describe('Workshop document demo', () => {
  it('uses 50% of the lower quotation bound for the deposit', () => {
    expect(demoDeposit(1800)).toBe(900);
    expect(demoDeposit(3000)).toBe(1500);
  });
  it('uses the submitted version rather than later draft changes', () => {
    const p = newProject();
    p.answers.budget = '1000-2500';
    p.design.width = 120;
    const { snapshots: _snapshots, messages: _messages, ...brief } = structuredClone(p);
    p.snapshots = [{ version: 1, submittedAt: 1, brief }];
    p.design.width = 300;
    p.answers.budget = '2500-5000';
    p.demoQuotation = createDemoQuotation(p, 'demo-1', 1);
    expect(p.demoQuotation.lower).toBe(1800);
    expect(quotationLines(p).some(line => line.includes('120 x'))).toBe(true);
    expect(quotationLines(p).some(line => line.includes('300 x'))).toBe(false);
  });
  it('does not change an existing quotation when answering a message', () => {
    const p = newProject();
    p.demoQuotation = createDemoQuotation(p, 'demo-1', 1);
    const before = structuredClone(p.demoQuotation);
    workshopDemoReply(p, 'Can I get a price?');
    expect(p.demoQuotation).toEqual(before);
  });
});
describe('Chat notes in demo documents', () => {
  it('keeps prices and deposit unchanged when chat notes exist', () => {
    const p = newProject(); p.answers.budget = '1000-2500';
    const q = createDemoQuotation(p, 'd', 1, [{ text: 'Add LED lighting', status: 'needs-check' }]);
    expect(q.lower).toBe(1800); expect(demoDeposit(q.lower)).toBe(900);
    p.demoQuotation = q;
    expect(quotationLines(p)).toContain('- Add LED lighting (needs a real workshop check)');
  });
  it('falls back to brief-only when notes failed', () => {
    const p = newProject(); p.demoQuotation = createDemoQuotation(p, 'd', 1, null);
    expect(quotationLines(p).some(l => l.includes('could not be added'))).toBe(true);
  });
});
