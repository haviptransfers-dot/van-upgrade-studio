import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createOpenAI } from "npm:@ai-sdk/openai";
import { streamText, type ModelMessage } from "npm:ai";
import { createLovableAiGatewayRunIdFetch, getLovableAiGatewayRunId } from "./run-id.ts";
import { LEGACY_PROMPT, SYSTEM_PROMPT } from "./concierge-prompt.ts";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
const MODEL = "openai/gpt-6-astra";

const jsonError = (status: number, message: string) =>
  new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // --- Validate input ---
    const { messages, handover } = await req.json();
    if (!Array.isArray(messages)) {
      return jsonError(400, "messages must be an array");
    }
    // Only visitor-written messages are accepted: client-supplied "assistant"
    // messages would let anyone script fake answers into the model's context.
    const history: ModelMessage[] = messages
      .filter((m: { role?: string; content?: unknown }) => m?.role === "user" && typeof m?.content === "string")
      .map((m: { role: string; content: string }) => ({
        role: "user" as const,
        content: m.content.slice(0, 4000),
      }))
      .slice(-20);
    if (history.length === 0) {
      return jsonError(400, "messages must not be empty");
    }

    // --- Stream from the Lovable AI Gateway ---
    const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(req));
    const provider = createOpenAI({
      baseURL: GATEWAY_URL,
      apiKey: LOVABLE_API_KEY,
      headers: { "Lovable-API-Key": LOVABLE_API_KEY, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
      fetch: runIdFetch.fetch,
    });

    const result = streamText({
      model: provider.responses(MODEL),
      instructions: `${handover === true ? SYSTEM_PROMPT : LEGACY_PROMPT}\n\nCurrent date and time in Athens (Europe/Athens): ${new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Athens", dateStyle: "full", timeStyle: "short", hourCycle: "h23" }).format(new Date())}.`,
      messages: history,
      abortSignal: req.signal,
      providerOptions: {
        openai: {
          store: false,
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          include: ["reasoning.encrypted_content"],
        },
      },
    });

    // Re-emit as the OpenAI-style SSE the chat client already parses.
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const delta of result.textStream) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: delta } }] })}\n\n`),
            );
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } catch (e) {
          console.error("gateway stream error:", e);
        } finally {
          controller.close();
        }
      },
      cancel() {
        req.signal.aborted || result.consumeStream().catch(() => {});
      },
    });

    return new Response(stream, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return jsonError(500, e instanceof Error ? e.message : "Unknown error");
  }
});
