import { createFileRoute } from "@tanstack/react-router";

type Body = {
  ingredients: string; // free-form, e.g. "2 eggs\n100g spinach\n1 tbsp olive oil"
  name?: string;
};

export const Route = createFileRoute("/api/analyze-meal")({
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
        if (!body?.ingredients?.trim())
          return new Response("ingredients required", { status: 400 });

        const systemPrompt = `You are a nutrition expert. Given a list of ingredients (with amounts when provided; estimate typical amounts otherwise), compute the TOTAL nutrition for the whole meal. Respond with ONLY a JSON object, no prose, no markdown. Schema:
{
  "name": string (concise meal name, max 60 chars),
  "calories": number (kcal, integer, sum of all ingredients),
  "protein": number (grams, integer),
  "carbs": number (grams, integer),
  "fat": number (grams, integer),
  "breakdown": Array<{ "item": string, "calories": number }>
}`;

        const userPrompt = `${
          body.name?.trim() ? `Meal name: ${body.name.trim()}\n` : ""
        }Ingredients:\n${body.ingredients.trim()}`;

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
              { role: "user", content: userPrompt },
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
