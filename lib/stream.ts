import { chatHeaders } from "@/lib/apiKey";
import type { Provider } from "@/lib/llm";

// Server emits a single NUL byte to mark the boundary between streamed text
// and an error message. The byte is otherwise impossible in normal model output,
// so anything after it is treated as out-of-band error metadata and never displayed.
export const STREAM_ERROR_SENTINEL = "\u0000";

export async function streamText(
  url: string,
  body: unknown,
  apiKey: string,
  onChunk: (chunk: string) => void,
  signal?: AbortSignal,
  provider?: Provider,
): Promise<{ text: string; error: string | null }> {
  const headers = chatHeaders(apiKey, provider);

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let error = "Request failed.";
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.error === "string") error = parsed.error;
    } catch {
      if (text) error = text;
    }
    return { text: "", error };
  }

  if (!res.body) return { text: "", error: "No response body." };

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = "";
  let errorBuf: string | null = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });

    if (errorBuf !== null) {
      errorBuf += chunk;
      continue;
    }

    const sIdx = chunk.indexOf(STREAM_ERROR_SENTINEL);
    if (sIdx < 0) {
      full += chunk;
      onChunk(chunk);
      continue;
    }

    const pre = chunk.slice(0, sIdx);
    if (pre) {
      full += pre;
      onChunk(pre);
    }
    errorBuf = chunk.slice(sIdx + STREAM_ERROR_SENTINEL.length);
  }
  if (errorBuf !== null) {
    errorBuf += decoder.decode();
    return { text: full, error: errorBuf.trim() || "Stream error." };
  }
  full += decoder.decode();
  return { text: full, error: null };
}
