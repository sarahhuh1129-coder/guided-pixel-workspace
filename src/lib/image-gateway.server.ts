import { createParser } from 'eventsource-parser';
import { createLovableAiGatewayRunIdFetch } from './fw/run-id.server';

export const imageSettings = { baseURL: 'https://ai.gateway.lovable.dev', model: 'openai/gpt-image-2.5-sunburst' };
const BLOCK_ID = 'image-generation';
export async function readImageBlock() {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data, error } = await supabaseAdmin.from('ai_image_access_state').select('status,message').eq('id', BLOCK_ID).maybeSingle();
  if (error) throw new Error('Image availability could not be checked. Please try again later.');
  return data;
}
async function persistImageBlock(status: number, message: string) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error } = await supabaseAdmin.from('ai_image_access_state').upsert({ id: BLOCK_ID, status, message });
  if (error) console.error('Could not persist image access block', error.code);
}
function providerDenied(error: { type?: string; code?: string; message?: string }) {
  return /permission_error|access_denied|provider_access_denied/.test(`${error.type} ${error.code}`);
}

export async function generateImage(apiKey: string, prompt: string, stream: boolean) {
  const run = createLovableAiGatewayRunIdFetch();
  const upstream = await run.fetch(`${imageSettings.baseURL}/v1/images/generations`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'X-Lovable-AIG-SDK': 'fetch' },
    body: JSON.stringify({ model: imageSettings.model, prompt, ...(stream ? { stream: true, partial_images: 1 } : {}) }),
  });
  return handleUpstream(upstream, stream);
}

export async function editImage(apiKey: string, prompt: string, images: Blob[], stream: boolean) {
  const run = createLovableAiGatewayRunIdFetch();
  const form = new FormData();
  form.append('model', imageSettings.model);
  form.append('prompt', prompt);
  images.forEach((image, i) => form.append('image[]', image, `image-${i + 1}.png`));
  if (stream) { form.append('stream', 'true'); form.append('partial_images', '1'); }
  const upstream = await run.fetch(`${imageSettings.baseURL}/v1/images/edits`, {
    method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'X-Lovable-AIG-SDK': 'fetch' }, body: form,
  });
  return handleUpstream(upstream, stream);
}

async function handleUpstream(upstream: Response, stream: boolean) {
  if (!upstream.ok) {
    const body = await upstream.text();
    let message = body;
    let kind = '';
    try { const out = JSON.parse(body); message = out.message ?? out.error?.message ?? body; kind = out.type ?? out.error?.type ?? ''; } catch { /* Safe plain response */ }
    if (upstream.status === 402 || (upstream.status === 403 && !/region|retention|vendor/.test(kind))) await persistImageBlock(upstream.status, message);
    return new Response(JSON.stringify({ error: message }), { status: upstream.status, headers: { 'Content-Type': 'application/json' } });
  }
  if (!upstream.body || !stream) return upstream;
  // Tee preserves the gateway's untouched SSE bytes for the browser; the other branch
  // observes terminal access denials so reloads cannot automatically replay them.
  const [browserBody, monitorBody] = upstream.body.tee();
  void observeDenials(monitorBody).catch((error) => console.error('Image denial monitor failed', error));
  return new Response(browserBody, { status: upstream.status, headers: upstream.headers });
}
async function observeDenials(body: ReadableStream<Uint8Array>) {
  let denial: { status: number; message: string } | undefined;
  const parser = createParser({ onEvent(event) {
    try {
      const payload = JSON.parse(event.data);
      const error = payload.error ?? payload;
      if (event.event === 'error' || payload.type === 'error') {
        const message = error.message ?? 'Image provider access is denied.';
        const kind = `${error.type ?? ''} ${error.code ?? ''}`;
        if (providerDenied(error)) denial = { status: 403, message };
        else if (/insufficient_credits|credit_limit|ai_disabled|insufficient_balance/.test(kind)) denial = { status: /limit|disabled/.test(kind) ? 403 : 402, message };
      }
    } catch { /* Ignore metadata */ }
  } });
  const reader = body.getReader();
  const decoder = new TextDecoder();
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      parser.feed(decoder.decode(chunk.value, { stream: true }));
      if (denial) { await persistImageBlock(denial.status, denial.message); denial = undefined; }
    }
  } finally { reader.releaseLock(); }
}
