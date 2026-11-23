import { describe, expect, it } from 'vitest';
import { newProject } from '@/lib/fw/storage';
import { selectWorkshop, selectedAvailableWorkshop } from '@/lib/fw/workshopSelection';
import { checkWorkshop } from '@/lib/fw/matching';
import { DEMO_WORKSHOPS } from '@/lib/fw/workshops';

function fixture() {
  const w = DEMO_WORKSHOPS[0];
  if (!w) throw new Error('Missing workshop fixture');
  const p = newProject();
  p.answers.location = 'London';
  return { p, m: checkWorkshop(w, p) };
}
describe('workshop selection', () => {
  it('does not select a conflicting workshop', () => {
    const { p, m } = fixture();
    expect(selectWorkshop(p, { ...m, overall: 'conflict' }).selectedWorkshopId).toBeUndefined();
  });
  it('blocks continuing without a selected workshop', () => {
    const { p, m } = fixture();
    expect(selectedAvailableWorkshop(p, [m])).toBeUndefined();
  });
  it('allows one available workshop and replaces the previous selection', () => {
    const { p, m } = fixture();
    const chosen = selectWorkshop(p, m);
    expect(chosen.selectedWorkshopId).toBe(m.workshop.id);
    expect(selectedAvailableWorkshop(chosen, [m])?.workshop.id).toBe(m.workshop.id);
    const other = { ...m, workshop: { ...m.workshop, id: 'second' } };
    expect(selectWorkshop(chosen, other).selectedWorkshopId).toBe('second');
  });
  it('rejects selection when a refreshed match conflicts or disappears', () => {
    const { p, m } = fixture();
    const chosen = selectWorkshop(p, m);
    expect(selectedAvailableWorkshop(chosen, [{ ...m, overall: 'conflict' }])).toBeUndefined();
    expect(selectedAvailableWorkshop(chosen, [])).toBeUndefined();
  });
});