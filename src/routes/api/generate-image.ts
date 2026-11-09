import { createFileRoute } from "@tanstack/react-router";
import { generateImage, imageSettings } from "@/lib/image-gateway.server";

export const Route = createFileRoute("/api/generate-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { prompt, stream = true } = (await request.json()) as { prompt?: string; stream?: boolean };
        if (!prompt || prompt.length > 3000) return new Response("Invalid prompt", { status: 400 });
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return new Response("Missing LOVABLE_API_KEY", { status: 500 });
        try {
          const upstream = await generateImage({ ...imageSettings, apiKey }, prompt, stream, request.signal);
          return new Response(upstream.body, { status: upstream.status, headers: { "Content-Type": upstream.headers.get("Content-Type") ?? "application/json", "Cache-Control": "no-cache" } });
        } catch (e) {
          if (request.signal.aborted || (e instanceof Error && e.name === "AbortError")) return new Response(null, { status: 499 });
          throw e;
        }
      },
    },
  },
});
