import type { Provider } from "@/lib/llm";

const KEY_STORAGE = "chaos-engine-api-key";
const PROVIDER_STORAGE = "chaos-engine-provider";

export type StoredCreds = {
  apiKey: string;
  provider: Provider;
};

function isProvider(v: string | null): v is Provider {
  return v === "anthropic" || v === "openai" || v === "gemini" || v === "kimi";
}

export function getStoredCreds(): StoredCreds {
  if (typeof window === "undefined") return { apiKey: "", provider: "anthropic" };
  const apiKey = window.localStorage.getItem(KEY_STORAGE) ?? "";
  const rawProvider = window.localStorage.getItem(PROVIDER_STORAGE);
  const provider: Provider = isProvider(rawProvider) ? rawProvider : "anthropic";
  return { apiKey, provider };
}

export function getStoredKey(): string {
  return getStoredCreds().apiKey;
}

export function getStoredProvider(): Provider {
  return getStoredCreds().provider;
}

export function setStoredKey(key: string): void {
  if (typeof window === "undefined") return;
  if (key) window.localStorage.setItem(KEY_STORAGE, key);
  else window.localStorage.removeItem(KEY_STORAGE);
}

export function setStoredProvider(provider: Provider): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PROVIDER_STORAGE, provider);
}

export function chatHeaders(
  apiKey: string | null | undefined,
  provider?: Provider,
): HeadersInit {
  const base: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) {
    base["x-chaos-key"] = apiKey;
    base["x-llm-provider"] = provider ?? "anthropic";
  }
  return base;
}
