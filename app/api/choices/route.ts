import { NextRequest } from "next/server";
import { llmGenerate, missingKeyResponse, resolveLLM } from "@/lib/llm";
import { MUTATIONS } from "@/lib/mutations";
import { PERSONAS } from "@/lib/personas";
import { choicesPrompt } from "@/lib/prompts";
import { checkInput, checkMessages, originGuard } from "@/lib/guard";
import type { Choice, ChoicesRequestBody } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const INTEGRITY_TAIL = /\s*\[INTEGRITY:\s*\d+\s*\]\s*$/;

function stripIntegrity(text: string): string {
  return text.replace(INTEGRITY_TAIL, "").trim();
}

export async function POST(req: NextRequest) {
  const blocked = originGuard(req);
  if (blocked) return blocked;

  const llm = resolveLLM(req);
  if (!llm) return missingKeyResponse();

  let body: ChoicesRequestBody;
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

  const lastAssistant = [...body.messages]
    .reverse()
    .find((m) => m.role === "assistant");
  if (!lastAssistant) {
    return Response.json(
      { error: "No assistant message to respond to yet." },
      { status: 400 },
    );
  }
  const lastAttack = stripIntegrity(lastAssistant.content);

  let adversaryLabel: string;
  let modeLabel: string;

  if (body.mode === "arena") {
    const def = MUTATIONS.find((m) => m.type === body.context.mutationType);
    if (!def) {
      return Response.json({ error: "Unknown mutation type." }, { status: 400 });
    }
    adversaryLabel = `the mutation "${def.type}" (${def.tagline})`;
    modeLabel = "Arena";
  } else if (body.mode === "interrogation") {
    const persona = PERSONAS[body.context.personaIndex];
    if (!persona) {
      return Response.json({ error: "Unknown persona index." }, { status: 400 });
    }
    adversaryLabel = `the interrogator "${persona.name}" (${persona.tagline})`;
    modeLabel = "Interrogation Room";
  } else {
    return Response.json({ error: "Unknown mode." }, { status: 400 });
  }

  const prompt = choicesPrompt(
    modeLabel,
    body.originalInput,
    adversaryLabel,
    lastAttack,
  );

  try {
    const raw = await llmGenerate(llm, prompt, "Return the JSON now.", 800);
    const jsonStart = raw.indexOf("{");
    const jsonEnd = raw.lastIndexOf("}");
    if (jsonStart < 0 || jsonEnd < 0) {
      return Response.json(
        { error: "Model returned malformed JSON.", raw },
        { status: 502 },
      );
    }
    const parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1)) as {
      choices: Choice[];
    };
    if (!Array.isArray(parsed.choices) || parsed.choices.length === 0) {
      return Response.json({ error: "Empty choices." }, { status: 502 });
    }
    const choices = parsed.choices
      .filter(
        (c) => typeof c?.label === "string" && typeof c?.body === "string",
      )
      .slice(0, 4)
      .map((c) => ({
        label: c.label.toUpperCase().trim().slice(0, 32),
        body: c.body.trim(),
      }));
    if (choices.length === 0) {
      return Response.json({ error: "No valid choices." }, { status: 502 });
    }
    return Response.json({ choices });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: message }, { status: 502 });
  }
}
