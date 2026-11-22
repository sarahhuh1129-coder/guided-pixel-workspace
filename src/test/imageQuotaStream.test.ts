// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
const { rpc } = vi.hoisted(() => ({ rpc: vi.fn().mockResolvedValue({ data: null, error: null }) }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { rpc } }));
import { accountImageResponse } from '@/lib/fw/imageQuota.server';

const request = () => new Request('http://localhost:8080/api/generate-image', { headers: { 'x-image-request-id': '11111111-1111-4111-8111-111111111111' } });
const response = (frames: string) => new Response(frames, { headers: { 'Content-Type': 'text/event-stream' } });
beforeEach(() => rpc.mockClear());
describe('completion-based quota accounting', () => {
  it('counts only the completed frame after partial previews', async () => {
    const upstream = response('data: {"type":"image_generation.partial_image","b64_json":"partial"}\n\ndata: {"type":"image_generation.completed","b64_json":"final"}\n\n');
    await (await accountImageResponse(upstream, request(), 'customer')).text();
    expect(rpc).toHaveBeenCalledWith('settle_image_attempt', expect.objectContaining({ p_completed: true }));
  });
  it('releases a partial followed by a terminal provider failure', async () => {
    const upstream = response('data: {"type":"image_generation.partial_image","b64_json":"partial"}\n\nevent: error\ndata: {"error":{"message":"failed"}}\n\n');
    await (await accountImageResponse(upstream, request(), 'customer')).text();
    expect(rpc).toHaveBeenCalledWith('settle_image_attempt', expect.objectContaining({ p_completed: false }));
  });
  it('releases an incomplete stream', async () => {
    await (await accountImageResponse(response('data: {"type":"image_generation.partial_image","b64_json":"partial"}\n\n'), request(), 'customer')).text();
    expect(rpc).toHaveBeenCalledWith('settle_image_attempt', expect.objectContaining({ p_completed: false }));
  });
  it('counts a completed room-placement image in the same allowance', async () => {
    await (await accountImageResponse(response('data: {"type":"image_edit.completed","b64_json":"final"}\n\n'), request(), 'customer')).text();
    expect(rpc).toHaveBeenCalledWith('settle_image_attempt', expect.objectContaining({ p_completed: true }));
  });
});