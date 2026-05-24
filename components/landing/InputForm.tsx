"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getStoredCreds,
  setStoredKey,
  setStoredProvider,
} from "@/lib/apiKey";
import { saveSession } from "@/lib/sessionStore";
import type { Provider } from "@/lib/llm";
import type { Mode } from "@/lib/types";

const PROVIDER_HINTS: Record<Provider, string> = {
  anthropic: "Default model: claude-sonnet-4-6. Key starts with sk-ant-.",
  openai: "Default model: gpt-4o. Key starts with sk-.",
  gemini: "Default model: gemini-2.5-pro (Google AI Studio). Key starts with AIza.",
  kimi: "Default model: kimi-k2-0905-preview (Moonshot, OpenAI-compatible). Key starts with sk-.",
};

const PROVIDER_PLACEHOLDERS: Record<Provider, string> = {
  anthropic: "sk-ant-…",
  openai: "sk-…",
  gemini: "AIza…",
  kimi: "sk-…",
};

export default function InputForm() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [provider, setProvider] = useState<Provider>("anthropic");
  const [keyOpen, setKeyOpen] = useState(false);
  const [hovered, setHovered] = useState<Mode | null>(null);
  const [submitting, setSubmitting] = useState<Mode | null>(null);

  useEffect(() => {
    const creds = getStoredCreds();
    setApiKey(creds.apiKey);
    setProvider(creds.provider);
  }, []);

  function persistKey(next: string) {
    setApiKey(next);
    setStoredKey(next);
  }

  function persistProvider(next: Provider) {
    setProvider(next);
    setStoredProvider(next);
  }

  async function enter(mode: Mode) {
    if (input.trim().length < 10) return;
    setSubmitting(mode);
    saveSession({ input: input.trim(), mode, createdAt: Date.now() });
    router.push(`/${mode}`);
  }

  const inputReady = input.trim().length >= 10;

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col gap-3 sm:gap-4">
      <header className="text-center flex flex-col gap-1">
        <h1 className="font-pixel text-xl sm:text-2xl md:text-3xl text-parchment flicker leading-tight">
          CHAOS ENGINE
        </h1>
        <p className="text-leather text-base sm:text-lg">
          Submit your idea. Watch it break.
        </p>
        <p className="text-faded text-xs sm:text-sm max-w-xl mx-auto">
          Six mutations attack what you believe. Defending — or failing to —
          reveals what's solid and what's wishful thinking.
        </p>
      </header>

      <section className="flex flex-col gap-1.5">
        <label
          htmlFor="idea"
          className="font-pixel text-xs text-leather"
        >
          ENTER YOUR IDEA
        </label>
        <textarea
          id="idea"
          autoFocus
          className="pixel-textarea min-h-[110px] scroll-soft"
          placeholder="A startup idea. A career decision. An argument you keep having. A plan you're about to commit to."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={3000}
        />
        <div className="flex justify-between text-faded text-xs">
          <span>{input.length} / 3000</span>
          {!inputReady && input.length > 0 && (
            <span>at least 10 characters</span>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setKeyOpen((o) => !o)}
          className="font-pixel text-xs text-leather hover:text-parchment text-left w-fit"
        >
          {keyOpen ? "▼" : "▶"} API KEY {apiKey ? `[ ${provider.toUpperCase()} SET ]` : "[ OPTIONAL ]"}
        </button>
        {keyOpen && (
          <div className="flex flex-col gap-3 pixel-border p-4 bg-surface">
            <p className="text-faded text-sm">
              If the server doesn&apos;t already have a key set, paste your own
              below. It is stored only in your browser&apos;s localStorage and
              sent as a header to this app&apos;s API routes — never logged.
            </p>
            <div className="flex flex-col gap-2">
              <div className="font-pixel text-[0.7rem] text-leather">PROVIDER</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["anthropic", "ANTHROPIC"],
                    ["openai", "OPENAI"],
                    ["gemini", "GEMINI"],
                    ["kimi", "KIMI"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => persistProvider(id)}
                    className={`pixel-btn pixel-btn-sm ${provider === id ? "pixel-btn-primary" : ""}`}
                    aria-pressed={provider === id}
                  >
                    [ {label} ]
                  </button>
                ))}
              </div>
              <p className="text-faded text-xs">{PROVIDER_HINTS[provider]}</p>
            </div>
            <input
              type="password"
              className="pixel-input"
              placeholder={PROVIDER_PLACEHOLDERS[provider]}
              value={apiKey}
              onChange={(e) => persistKey(e.target.value.trim())}
              autoComplete="off"
              spellCheck={false}
            />
            {apiKey && (
              <button
                type="button"
                onClick={() => persistKey("")}
                className="font-pixel text-xs text-leather hover:text-parchment text-left w-fit"
              >
                [ CLEAR KEY ]
              </button>
            )}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <div className="font-pixel text-xs text-leather text-center">
          CHOOSE YOUR FATE
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <ModeButton
            mode="arena"
            label="ENTER THE ARENA"
            description="6 mutations attack in parallel. You pick which to defend. Generate a battle report when done."
            disabled={!inputReady || submitting !== null}
            submitting={submitting === "arena"}
            onEnter={enter}
            onHover={setHovered}
            isHovered={hovered === "arena"}
          />
          <ModeButton
            mode="interrogation"
            label="INTERROGATION ROOM"
            description="5 personas press you in sequence. No skipping. End with a debrief that names what cracked."
            disabled={!inputReady || submitting !== null}
            submitting={submitting === "interrogation"}
            onEnter={enter}
            onHover={setHovered}
            isHovered={hovered === "interrogation"}
          />
        </div>
      </section>

      <footer className="text-center text-faded text-xs">
        Open source · BYOK · No tracking ·{" "}
        <a
          href="https://github.com/mzthzw/chaos-engine"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-parchment"
        >
          source
        </a>
      </footer>
    </div>
  );
}

function ModeButton({
  mode,
  label,
  description,
  disabled,
  submitting,
  onEnter,
  onHover,
  isHovered,
}: {
  mode: Mode;
  label: string;
  description: string;
  disabled: boolean;
  submitting: boolean;
  onEnter: (m: Mode) => void;
  onHover: (m: Mode | null) => void;
  isHovered: boolean;
}) {
  const accentClass = mode === "arena" ? "border-INVERSION" : "border-BROKE";
  const sigil = mode === "arena" ? "⚔" : "👁";
  return (
    <div
      className={`flex flex-col gap-2 p-3 pixel-card border-l-4 ${accentClass} transition-transform ${isHovered && !disabled ? "translate-y-[-2px]" : ""}`}
      onMouseEnter={() => onHover(mode)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="flex items-center gap-2">
        <div
          className={`font-pixel text-2xl ${mode === "arena" ? "text-mut-inversion" : "text-mut-broke"} ${isHovered ? "flicker" : ""}`}
          aria-hidden
        >
          {sigil}
        </div>
        <div className="font-pixel text-[0.75rem] text-parchment">{label}</div>
      </div>
      <p className="text-leather text-sm leading-snug">{description}</p>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onEnter(mode)}
        className="pixel-btn pixel-btn-primary w-full"
      >
        {submitting
          ? "ENTERING…"
          : disabled
            ? "[ AWAITING IDEA ]"
            : "[ BEGIN ]"}
      </button>
    </div>
  );
}
