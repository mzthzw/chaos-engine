import type { NextRequest } from "next/server";
import type { ChatMessage } from "@/lib/types";

export const MAX_INPUT_CHARS = 4000;
export const MAX_MESSAGE_CHARS = 4000;
export const MAX_TRANSCRIPT_CHARS = 50_000;

// Reject cross-origin POSTs. Same-origin (or origin-less server-to-server / curl) only.
export function originGuard(req: NextRequest): Response | null {
  const origin = req.headers.get("origin");
  if (!origin) return null;
  const host = req.headers.get("host");
  if (!host) return badOrigin();
  try {
    const parsed = new URL(origin);
    if (parsed.host !== host) return badOrigin();
  } catch {
    return badOrigin();
  }
  return null;
}

function badOrigin(): Response {
  return Response.json({ error: "Cross-origin request rejected." }, { status: 403 });
}

export function tooLong(field: string): Response {
  return Response.json({ error: `${field} exceeds size limit.` }, { status: 413 });
}

export function checkInput(input: unknown): Response | null {
  if (typeof input !== "string") return Response.json({ error: "originalInput must be a string." }, { status: 400 });
  if (input.length > MAX_INPUT_CHARS) return tooLong("originalInput");
  return null;
}

export function checkMessages(messages: ChatMessage[]): Response | null {
  let total = 0;
  for (const m of messages) {
    if (typeof m?.content !== "string") {
      return Response.json({ error: "Message content must be a string." }, { status: 400 });
    }
    if (m.content.length > MAX_MESSAGE_CHARS) return tooLong("message content");
    total += m.content.length;
    if (total > MAX_TRANSCRIPT_CHARS) return tooLong("transcript");
  }
  return null;
}

export function checkExchanges(
  exchanges: { messages: ChatMessage[] }[],
): Response | null {
  let total = 0;
  for (const ex of exchanges) {
    if (!Array.isArray(ex?.messages)) {
      return Response.json({ error: "Exchange messages must be an array." }, { status: 400 });
    }
    for (const m of ex.messages) {
      if (typeof m?.content !== "string") {
        return Response.json({ error: "Message content must be a string." }, { status: 400 });
      }
      if (m.content.length > MAX_MESSAGE_CHARS) return tooLong("message content");
      total += m.content.length;
      if (total > MAX_TRANSCRIPT_CHARS) return tooLong("transcript");
    }
  }
  return null;
}
