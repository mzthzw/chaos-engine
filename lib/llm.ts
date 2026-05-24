import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

export type Provider = "anthropic" | "kimi";

export const DEFAULT_MODEL: Record<Provider, string> = {
  anthropic: "claude-sonnet-4-6",
  kimi: "kimi-k2-0905-preview",
};

const KIMI_BASE_URL = "https://api.moonshot.ai/v1";

export type LLMMessage = { role: "user" | "assistant"; content: string };

export type LLMConfig = {
  provider: Provider;
  apiKey: string;
  model: string;
};

function isProvider(v: string | null | undefined): v is Provider {
  return v === "anthropic" || v === "kimi";
}

export function resolveLLM(request: Request): LLMConfig | null {
  const headerKey = request.headers.get("x-chaos-key");
  const headerProvider = request.headers.get("x-llm-provider")?.toLowerCase() ?? null;

  if (headerKey && headerKey.length > 10) {
    const provider: Provider = isProvider(headerProvider) ? headerProvider : "anthropic";
    return { provider, apiKey: headerKey, model: DEFAULT_MODEL[provider] };
  }

  const envProvider = process.env.LLM_PROVIDER?.toLowerCase();
  const anthropicEnv = process.env.ANTHROPIC_API_KEY;
  const kimiEnv = process.env.MOONSHOT_API_KEY ?? process.env.KIMI_API_KEY;

  if (envProvider === "kimi" && kimiEnv && kimiEnv.length > 10) {
    return { provider: "kimi", apiKey: kimiEnv, model: DEFAULT_MODEL.kimi };
  }
  if (envProvider === "anthropic" && anthropicEnv && anthropicEnv.length > 10) {
    return { provider: "anthropic", apiKey: anthropicEnv, model: DEFAULT_MODEL.anthropic };
  }
  if (anthropicEnv && anthropicEnv.length > 10) {
    return { provider: "anthropic", apiKey: anthropicEnv, model: DEFAULT_MODEL.anthropic };
  }
  if (kimiEnv && kimiEnv.length > 10) {
    return { provider: "kimi", apiKey: kimiEnv, model: DEFAULT_MODEL.kimi };
  }
  return null;
}

export function missingKeyResponse(): Response {
  return new Response(
    JSON.stringify({
      error:
        "No API key found. Set ANTHROPIC_API_KEY or MOONSHOT_API_KEY on the server, or paste a key (with a provider) on the home page.",
    }),
    { status: 401, headers: { "Content-Type": "application/json" } },
  );
}

export async function llmGenerate(
  config: LLMConfig,
  system: string,
  user: string,
  maxTokens: number,
): Promise<string> {
  if (config.provider === "anthropic") {
    const client = new Anthropic({ apiKey: config.apiKey });
    const res = await client.messages.create({
      model: config.model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
    });
    const block = res.content.find((b) => b.type === "text");
    return block && block.type === "text" ? block.text : "";
  }
  const client = new OpenAI({ apiKey: config.apiKey, baseURL: KIMI_BASE_URL });
  const res = await client.chat.completions.create({
    model: config.model,
    max_tokens: maxTokens,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  return res.choices[0]?.message?.content ?? "";
}

export async function* llmStream(
  config: LLMConfig,
  system: string,
  messages: LLMMessage[],
  maxTokens: number,
): AsyncGenerator<string> {
  if (config.provider === "anthropic") {
    const client = new Anthropic({ apiKey: config.apiKey });
    const stream = client.messages.stream({
      model: config.model,
      max_tokens: maxTokens,
      system,
      messages,
    });
    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        yield event.delta.text;
      }
    }
    return;
  }
  const client = new OpenAI({ apiKey: config.apiKey, baseURL: KIMI_BASE_URL });
  const stream = await client.chat.completions.create({
    model: config.model,
    max_tokens: maxTokens,
    stream: true,
    messages: [
      { role: "system", content: system },
      ...messages,
    ],
  });
  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) yield delta;
  }
}
