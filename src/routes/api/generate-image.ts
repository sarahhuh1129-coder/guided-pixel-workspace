import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { buildImagePrompt } from '@/lib/fw/imagePrompt';
import { generateImage, readImageBlock } from '@/lib/image-gateway.server';
import { imageCaller, reserveImageAttempt, settleImageAttempt, accountImageResponse } from '@/lib/fw/imageQuota.server';

const inputSchema = z.object({
  design: z.object({
    template: z.literal('shelving'), width: z.number().finite(), height: z.number().finite(), depth: z.number().finite(),
    columns: z.number().finite(), shelves: z.number().finite(), cupboards: z.boolean(), cupboardHeight: z.number().finite(),
    material: z.enum(['oak', 'walnut', 'ash', 'birch-ply', 'painted-mdf']), finish: z.enum(['oil', 'lacquer', 'matte-paint']),
    colour: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
  room: z.string().max(500).optional(), style: z.string().max(500).optional(), stream: z.boolean().default(true),
});
export const Route = createFileRoute('/api/generate-image')({ server: { handlers: {
  POST: async ({ request }) => {
    const parsed = inputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: 'Please provide a valid furniture design.' }, { status: 400 });
    const key = process.env['LOVABLE_API_KEY'];
    if (!key) return Response.json({ error: 'AI pictures are not configured yet.' }, { status: 401 });
    try {
      const caller = await imageCaller(request);
      if (caller instanceof Response) return caller;
      const blocked = await readImageBlock();
      if (blocked) return Response.json({ error: blocked.message }, { status: blocked.status });
      const prompt = buildImagePrompt(parsed.data);
      const rejected = await reserveImageAttempt(request, caller, 'concept');
      if (rejected) return rejected;
      let upstream: Response;
      try { upstream = await generateImage(key, prompt, parsed.data.stream); }
      catch (error) { await settleImageAttempt(request, caller, false); throw error; }
      const response = await accountImageResponse(upstream, request, caller);
      const headers = new Headers({ 'Content-Type': response.headers.get('Content-Type') ?? 'application/json', 'Cache-Control': 'no-cache, no-transform' });
      response.headers.forEach((value, name) => { if (name.startsWith('x-lovable-aig-')) headers.set(name, value); });
      return new Response(response.body, { status: response.status, headers });
    } catch (error) {
      console.error('Image generation unavailable', error);
      return Response.json({ error: 'Pictures could not be created right now. Your 3D preview is still available.' }, { status: 503 });
    }
  },
} } });
