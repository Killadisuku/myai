import { createFileRoute } from "@tanstack/react-router";
import { gatewayFetch, readGatewayError, resolveGateway } from "@/lib/ai/gateway";
import { listGatewayModels } from "@/lib/ai/models";

const SYSTEM_PROMPT =
  "You are My AI Bot, a friendly and helpful assistant. Reply in simple, clear language. If the user writes informal English, reply in easy English. Be practical and brief unless the user asks for detail.";

async function askGemini(message: string) {
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY || "",
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: message }] }],
        generationConfig: { maxOutputTokens: 700 },
      }),
    },
  );
  const data = (await response.json().catch(() => ({}))) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    error?: { message?: string };
  };
  if (!response.ok) {
    throw new Error(data.error?.message || "Gemini request failed");
  }
  return data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();
}

async function askGateway(message: string) {
  const gateway = resolveGateway();
  if (!gateway) {
    throw new Error(
      "AI key is not set in Vercel. Add GEMINI_API_KEY or XAI_API_KEY, then redeploy.",
    );
  }

  const models = await listGatewayModels();
  const model =
    process.env.DEFAULT_MODEL?.trim() ||
    models.defaultModel ||
    (gateway.kind === "xai" ? "grok-4-1-fast-non-reasoning" : "");

  if (!model) {
    throw new Error("No AI model is available. Set DEFAULT_MODEL in Vercel.");
  }

  const { res } = await gatewayFetch("/chat/completions", {
    method: "POST",
    gateway,
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: message },
      ],
      max_tokens: 700,
    }),
  });

  if (!res.ok) {
    throw new Error(await readGatewayError(res));
  }

  const data = (await res.json().catch(() => ({}))) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content?.trim();
}

export const Route = createFileRoute("/api/public-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as {
          message?: unknown;
        };
        const message = String(body.message || "").trim().slice(0, 2000);

        if (!message) {
          return Response.json({ error: "Message is required" }, { status: 400 });
        }

        try {
          const reply = process.env.GEMINI_API_KEY
            ? await askGemini(message)
            : await askGateway(message);
          return Response.json({ reply: reply || "No reply. Please try again." });
        } catch (error) {
          return Response.json(
            {
              error:
                error instanceof Error ? error.message : "AI request failed",
            },
            { status: 502 },
          );
        }
      },
    },
  },
});
