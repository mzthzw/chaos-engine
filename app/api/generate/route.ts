import { NextRequest } from "next/server";
import { llmGenerate, missingKeyResponse, resolveLLM } from "@/lib/llm";
import { ALL_MUTATION_TYPES, GENERATION_SYSTEM_PROMPT, generationUserPrompt } from "@/lib/prompts";
import { MAX_INPUT_CHARS, originGuard, tooLong } from "@/lib/guard";
import type { GeneratedMutation, MutationType } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const blocked = originGuard(req);
  if (blocked) return blocked;

  const llm = resolveLLM(req);
  if (!llm) return missingKeyResponse();

  let body: { input?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const input = (body.input ?? "").trim();
  if (input.length < 10) {
    return Response.json(
      { error: "Input is too short. Give the Engine something to chew on (at least 10 characters)." },
      { status: 400 },
    );
  }
  if (input.length > MAX_INPUT_CHARS) return tooLong("input");

  try {
    const text = await llmGenerate(
      llm,
      GENERATION_SYSTEM_PROMPT,
      generationUserPrompt(input),
      2500,
    );

    const raw = text.trim();
    if (!raw) {
      return Response.json({ error: "Empty response from model." }, { status: 502 });
    }

    const jsonStart = raw.indexOf("{");
    const jsonEnd = raw.lastIndexOf("}");
    if (jsonStart < 0 || jsonEnd < 0) {
      return Response.json({ error: "Model returned malformed JSON.", raw }, { status: 502 });
    }

    let parsed: { mutations: GeneratedMutation[] };
    try {
      parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1));
    } catch {
      return Response.json({ error: "Model returned unparseable JSON.", raw }, { status: 502 });
    }

    if (!Array.isArray(parsed.mutations) || parsed.mutations.length !== 6) {
      return Response.json({ error: "Model did not return 6 mutations.", raw }, { status: 502 });
    }

    const ordered: GeneratedMutation[] = ALL_MUTATION_TYPES.map((type) => {
      const found = parsed.mutations.find((m) => m.type === type);
      if (!found) {
        return {
          type: type as MutationType,
          challenge: "(model omitted this mutation)",
          argument: "",
          question: "",
        };
      }
      return found;
    });

    return Response.json({ mutations: ordered });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: message }, { status: 502 });
  }
}
