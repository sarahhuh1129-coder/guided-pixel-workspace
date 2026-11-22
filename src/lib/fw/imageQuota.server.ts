import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { createParser } from 'eventsource-parser';

/** Verify identity before privileged, atomic quota accounting. Never accept a client user ID. */
export async function imageCaller(request: Request): Promise<string | Response> {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return Response.json({ error: 'Sign in to create AI pictures.' }, { status: 401 });
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Image account verification is unavailable.');
  const db = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { apikey: key, Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: 'Please sign in again to create AI pictures.' }, { status: 401 });
  return data.user.id;
}

export async function reserveImageAttempt(request: Request, userId: string, kind: 'concept' | 'room'): Promise<Response | null> {
  const id = request.headers.get('x-image-request-id');
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return Response.json({ error: 'Please start a new image request.' }, { status: 400 });
  }
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data, error } = await supabaseAdmin.rpc('reserve_image_attempt', { p_user_id: userId, p_request_id: id, p_kind: kind });
  if (error) throw new Error('Image allowance could not be checked.');
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid image allowance response.');
  if (data['allowed'] === true) return null;
  if (data['duplicate'] === true) return Response.json({ error: 'This image request has already started. Please regenerate to start a new request.' }, { status: 409 });
  const { count, error: countError } = await supabaseAdmin.from('image_generation_requests').select('request_id', { count: 'exact', head: true }).eq('user_id', userId).eq('usage_day', new Date().toISOString().slice(0, 10)).eq('status', 'completed');
  if (countError) throw new Error('Image allowance could not be checked.');
  const exhausted = (count ?? 0) >= 5;
  return Response.json({ error: exhausted ? 'You used up your tokens.' : 'Please wait for your creating pictures to finish.', code: exhausted ? 'daily_image_limit' : 'image_slots_reserved', limit: 5 }, { status: 429 });
}

export async function settleImageAttempt(request: Request, userId: string, completed: boolean) {
  const id = request.headers.get('x-image-request-id');
  if (!id) return;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error } = await supabaseAdmin.rpc('settle_image_attempt', { p_user_id: userId, p_request_id: id, p_completed: completed });
  if (error) throw new Error('Image allowance could not be updated.');
}

/** Count a final image event, not a partial preview or an HTTP 200 alone. */
export async function accountImageResponse(response: Response, request: Request, userId: string): Promise<Response> {
  if (!response.ok || !response.body) {
    await settleImageAttempt(request, userId, false);
    return response;
  }
  if (!response.headers.get('content-type')?.includes('text/event-stream')) {
    const data = await response.clone().json().catch(() => null) as { data?: { b64_json?: string }[] } | null;
    await settleImageAttempt(request, userId, Boolean(data?.data?.[0]?.b64_json));
    return response;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let completed = false;
  let failed = false;
  const parser = createParser({ onEvent(event) {
    try {
      const data = JSON.parse(event.data) as { type?: string; b64_json?: string; error?: unknown };
      const type = event.event === 'message' || !event.event ? data.type : event.event;
      if (type === 'error' || data.error) failed = true;
      if ((type === 'image_generation.completed' || type === 'image_edit.completed') && data.b64_json) completed = true;
    } catch { /* Ignore non-image events. */ }
  } });
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const chunk = await reader.read();
        if (chunk.done) {
          parser.feed(decoder.decode());
          await settleImageAttempt(request, userId, completed && !failed);
          controller.close(); return;
        }
        parser.feed(decoder.decode(chunk.value, { stream: true }));
        controller.enqueue(chunk.value);
      } catch (error) {
        await settleImageAttempt(request, userId, completed && !failed).catch(() => {});
        controller.error(error);
      }
    },
    async cancel() {
      await reader.cancel().catch(() => {});
      await settleImageAttempt(request, userId, completed && !failed);
    },
  });
  return new Response(body, { status: response.status, headers: response.headers });
}