import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { buildPlacementPrompt } from '@/lib/fw/imagePrompt';
import { editImage, readImageBlock } from '@/lib/image-gateway.server';
import { imageCaller, reserveImageAttempt, settleImageAttempt, accountImageResponse } from '@/lib/fw/imageQuota.server';

const MAX = 8 * 1024 * 1024;
const designSchema = z.object({
  template: z.literal('shelving'), width: z.number().finite(), height: z.number().finite(), depth: z.number().finite(),
  columns: z.number().finite(), shelves: z.number().finite(), cupboards: z.boolean(), cupboardHeight: z.number().finite(),
  material: z.enum(['oak', 'walnut', 'ash', 'birch-ply', 'painted-mdf']), finish: z.enum(['oil', 'lacquer', 'matte-paint']),
  colour: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});
const isImage = (v: FormDataEntryValue | null): v is File => v instanceof File && v.size > 0 && v.size <= MAX && /^image\//.test(v.type);

export const Route = createFileRoute('/api/place-image')({ server: { handlers: {
  POST: async ({ request }) => {
    const form = await request.formData().catch(() => null);
    if (!form) return Response.json({ error: 'Please send a room photo and design.' }, { status: 400 });
    const room = form.get('room'); const model = form.get('model3d');
    let design: unknown; try { design = JSON.parse(String(form.get('design') ?? '')); } catch { design = null; }
    const parsed = designSchema.safeParse(design);
    if (!parsed.success || !isImage(room) || !isImage(model)) return Response.json({ error: 'Please provide a room photo and a valid furniture design.' }, { status: 400 });
    const key = process.env['LOVABLE_API_KEY'];
    if (!key) return Response.json({ error: 'AI pictures are not configured yet.' }, { status: 401 });
    try {
      const caller = await imageCaller(request);
      if (caller instanceof Response) return caller;
      const blocked = await readImageBlock();
      if (blocked) return Response.json({ error: blocked.message }, { status: blocked.status });
      const prompt = buildPlacementPrompt({ design: parsed.data });
      const rejected = await reserveImageAttempt(request, caller, 'room');
      if (rejected) return rejected;
      let upstream: Response;
      try { upstream = await editImage(key, prompt, [room, model], form.get('stream') !== 'false'); }
      catch (error) { await settleImageAttempt(request, caller, false); throw error; }
      const response = await accountImageResponse(upstream, request, caller);
      const headers = new Headers({ 'Content-Type': response.headers.get('Content-Type') ?? 'application/json', 'Cache-Control': 'no-cache, no-transform' });
      return new Response(response.body, { status: response.status, headers });
    } catch (error) {
      console.error('Room placement unavailable', error);
      return Response.json({ error: 'The room picture could not be created right now. Your 3D preview is still available.' }, { status: 503 });
    }
  },
} } });
