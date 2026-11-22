// @vitest-environment node
import { createClient } from '@supabase/supabase-js';
import { afterAll, describe, expect, it } from 'vitest';
import type { Database } from '@/integrations/supabase/types';

const url = process.env['SUPABASE_URL'];
const key = process.env['SUPABASE_SERVICE_ROLE_KEY'];
const db = url && key ? createClient<Database>(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith('sb_')) headers.delete('Authorization');
    headers.set('apikey', key);
    return fetch(input, { ...init, headers });
  } },
}) : null;
const owners: string[] = [];
const owner = () => { const id = crypto.randomUUID(); owners.push(id); return id; };
async function reserve(userId: string, requestId = crypto.randomUUID(), kind = 'concept') {
  if (!db) throw new Error('Integration database unavailable');
  const result = await db.rpc('reserve_image_attempt', { p_user_id: userId, p_request_id: requestId, p_kind: kind });
  if (result.error) throw new Error(result.error.code);
  const data = result.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid reservation');
  return data;
}
afterAll(async () => {
  if (!db || !owners.length) return;
  await db.from('image_generation_requests').delete().in('user_id', owners);
  await db.from('image_daily_usage').delete().in('user_id', owners);
});

describe.skipIf(!db)('live atomic daily allowance', () => {
  it('allows exactly five of twelve concurrent reservations', async () => {
    const userId = owner();
    const results = await Promise.all(Array.from({ length: 12 }, () => reserve(userId)));
    expect(results.filter((r) => r['allowed'] === true)).toHaveLength(5);
    expect(results.filter((r) => r['allowed'] === false)).toHaveLength(7);
  });
  it('does not count duplicate request IDs twice', async () => {
    const userId = owner(); const id = crypto.randomUUID();
    expect((await reserve(userId, id))['allowed']).toBe(true);
    expect((await reserve(userId, id))['duplicate']).toBe(true);
    expect((await reserve(userId))['used']).toBe(2);
  });
  it('releases a confirmed failure exactly once', async () => {
    if (!db) throw new Error('Integration database unavailable');
    const userId = owner(); const id = crypto.randomUUID();
    await reserve(userId, id);
    const args = { p_user_id: userId, p_request_id: id, p_completed: false };
    expect((await db.rpc('settle_image_attempt', args)).error).toBeNull();
    expect((await db.rpc('settle_image_attempt', args)).error).toBeNull();
    expect((await reserve(userId))['used']).toBe(1);
  });
  it('shares five completed images across concepts and room placement', async () => {
    if (!db) throw new Error('Integration database unavailable');
    const userId = owner();
    for (let i = 0; i < 5; i++) {
      const id = crypto.randomUUID();
      expect((await reserve(userId, id, i % 2 ? 'room' : 'concept'))['allowed']).toBe(true);
      expect((await db.rpc('settle_image_attempt', { p_user_id: userId, p_request_id: id, p_completed: true })).error).toBeNull();
    }
    expect((await reserve(userId))['allowed']).toBe(false);
  });
  it('a previous UTC day does not reduce today’s allowance', async () => {
    if (!db) throw new Error('Integration database unavailable');
    const userId = owner();
    expect((await db.from('image_daily_usage').insert({ user_id: userId, usage_day: '2000-01-01', used: 5 })).error).toBeNull();
    expect((await reserve(userId))['used']).toBe(1);
  });
});