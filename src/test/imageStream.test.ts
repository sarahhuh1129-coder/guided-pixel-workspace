// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { streamImage } from '@/lib/stream-image';

const frame = (type: string, body: object) => `event: ${type}\ndata: ${JSON.stringify(body)}\n\n`;
afterEach(() => vi.unstubAllGlobals());
describe('progressive image stream', () => {
  it('renders separate previews after metadata and split frames, then final', async () => {
    let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
    const response = new Response(new ReadableStream<Uint8Array>({ start(c) { controller = c; } }));
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
    const seen: boolean[] = [];
    const done = streamImage('/api/generate-image', {}, (_data, final) => seen.push(final));
    const encoder = new TextEncoder();
    controller?.enqueue(encoder.encode(': heartbeat\n\n'));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(seen).toEqual([]);
    const partial = frame('image_generation.partial_image', { b64_json: 'cHJldmlldw==' });
    controller?.enqueue(encoder.encode(partial.slice(0, 25)));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(seen).toEqual([]);
    controller?.enqueue(encoder.encode(partial.slice(25)));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(seen).toEqual([false]);
    controller?.enqueue(encoder.encode(frame('image_generation.completed', { b64_json: 'ZmluYWw=' })));
    controller?.close();
    await done;
    expect(seen).toEqual([false, true]);
  });
  it('stops a provider error without replaying or accepting later frames', async () => {
    const text = frame('error', { error: { message: 'Provider access denied' } }) + frame('image_generation.completed', { b64_json: 'ZmluYWw=' });
    const fetchMock = vi.fn().mockResolvedValue(new Response(text));
    vi.stubGlobal('fetch', fetchMock);
    const onFrame = vi.fn();
    await expect(streamImage('/api/generate-image', {}, onFrame)).rejects.toThrow('Provider access denied');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onFrame).not.toHaveBeenCalled();
  });
  it('does not replay an incomplete stream after a partial image', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(frame('image_generation.partial_image', { b64_json: 'cHJldmlldw==' })));
    vi.stubGlobal('fetch', fetchMock);
    await expect(streamImage('/api/generate-image', {}, vi.fn())).rejects.toThrow('without a completed event');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
