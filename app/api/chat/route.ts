import { NextRequest } from "next/server";
import { llmStream, missingKeyResponse, resolveLLM, type LLMMessage } from "@/lib/llm";
import { MUTATIONS } from "@/lib/mutations";
import { PERSONAS } from "@/lib/personas";
import { INTEGRITY_SUFFIX } from "@/lib/prompts";
import { checkInput, checkMessages, originGuard } from "@/lib/guard";
import type { ChatMessage, ChatRequestBody } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const blocked = originGuard(req);
  if (blocked) return blocked;

  const llm = resolveLLM(req);
  if (!llm) return missingKeyResponse();

  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.mode || !body.originalInput || !Array.isArray(body.messages)) {
    return Response.json({ error: "Missing required fields." }, { status: 400 });
  }

  const inputErr = checkInput(body.originalInput);
  if (inputErr) return inputErr;
  const msgErr = checkMessages(body.messages);
  if (msgErr) return msgErr;

  let systemPrompt: string;

  if (body.mode === "arena") {
    const def = MUTATIONS.find((m) => m.type === body.context.mutationType);
    if (!def) return Response.json({ error: "Unknown mutation type." }, { status: 400 });
    systemPrompt = def.systemPrompt(body.originalInput, {
      type: body.context.mutationType,
      challenge: body.context.challenge,
      argument: body.context.argument,
      question: "",
    });
  } else if (body.mode === "interrogation") {
    const persona = PERSONAS[body.context.personaIndex];
    if (!persona) return Response.json({ error: "Unknown persona index." }, { status: 400 });
    systemPrompt = persona.systemPrompt(
      body.originalInput,
      body.context.personaIndex,
      body.context.totalPersonas,
    );
  } else {
    return Response.json({ error: "Unknown mode." }, { status: 400 });
  }

  const messages: LLMMessage[] = body.messages.map((m: ChatMessage) => ({
    role: m.role,
    content: m.content,
  }));

  if (messages.length === 0) {
    messages.push({ role: "user", content: "Begin." });
  }

  const finalSystem = systemPrompt + INTEGRITY_SUFFIX;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of llmStream(llm, finalSystem, messages, 1500)) {
          controller.enqueue(encoder.encode(chunk));
        }
        controller.close();
      } catch (err) {
        const message = err instanceof Error ? err.message : "stream error";
        // NUL byte separates streamed text from out-of-band error metadata
        controller.enqueue(encoder.encode(`\u0000${message}`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
