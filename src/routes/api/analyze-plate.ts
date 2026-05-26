import { createFileRoute } from "@tanstack/react-router";

type Body = {
  imageBase64: string;
  mimeType?: string;
};

export const Route = createFileRoute("/api/analyze-plate")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        let body: Body;
        try {
          body = (await request.json()) as Body;
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }
        if (!body?.imageBase64) return new Response("imageBase64 required", { status: 400 });

        const dataUrl = body.imageBase64.startsWith("data:")
          ? body.imageBase64
          : `data:${body.mimeType || "image/jpeg"};base64,${body.imageBase64}`;

        const systemPrompt = `You are a nutrition expert. Look at the photo of a prepared meal on a plate. Identify EVERY distinct food/component visible, estimate portion sizes from visual cues (plate size, utensils, typical servings), and compute total nutrition. Respond with ONLY a JSON object, no prose, no markdown. Schema:
{
  "name": string (concise dish/plate name, max 60 chars),
  "calories": number (kcal, integer, sum across all items),
  "protein": number (grams, integer),
  "carbs": number (grams, integer),
  "fat": number (grams, integer),
  "items": Array<{
    "item": string,
    "estimatedAmount": string,
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number
  }>
}`;

        const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Lovable-API-Key": key,
            "X-Lovable-AIG-SDK": "vercel-ai-sdk",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: systemPrompt },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: "Identify every food item on this plate and estimate total nutrition.",
                  },
                  { type: "image_url", image_url: { url: dataUrl } },
                ],
              },
            ],
          }),
        });

        if (!res.ok) {
          const text = await res.text();
          return new Response(text || "AI request failed", { status: res.status });
        }

        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content ?? "";
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(content);
        } catch {
          const m = content.match(/\{[\s\S]*\}/);
          if (!m) return new Response("Model did not return JSON", { status: 502 });
          parsed = JSON.parse(m[0]);
        }

        return Response.json(parsed);
      },
    },
  },
});
