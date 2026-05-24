import { NextRequest } from "next/server";
import { llmStream, missingKeyResponse, resolveLLM } from "@/lib/llm";
import { arenaReportPrompt, interrogationReportPrompt } from "@/lib/prompts";
import { checkExchanges, checkInput, originGuard } from "@/lib/guard";
import type { ReportRequestBody } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const blocked = originGuard(req);
  if (blocked) return blocked;

  const llm = resolveLLM(req);
  if (!llm) return missingKeyResponse();

  let body: ReportRequestBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.mode || !body.originalInput || !Array.isArray(body.exchanges)) {
    return Response.json({ error: "Missing required fields." }, { status: 400 });
  }

  const inputErr = checkInput(body.originalInput);
  if (inputErr) return inputErr;
  const exErr = checkExchanges(body.exchanges);
  if (exErr) return exErr;

  const systemPrompt =
    body.mode === "arena"
      ? arenaReportPrompt(body.originalInput)
      : interrogationReportPrompt(body.originalInput);

  const transcript = body.exchanges
    .map((ex) => {
      const lines = ex.messages
        .map((m) => `${m.role === "user" ? "USER" : "ENGINE"}: ${m.content}`)
        .join("\n");
      return `=== ${ex.label} ===\n${lines}`;
    })
    .join("\n\n");

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const userPrompt = `Transcript:\n\n${transcript}\n\nWrite the report now.`;
        for await (const chunk of llmStream(
          llm,
          systemPrompt,
          [{ role: "user", content: userPrompt }],
          1500,
        )) {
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
