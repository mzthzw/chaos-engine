"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PERSONAS } from "@/lib/personas";
import { streamText } from "@/lib/stream";
import { chatHeaders, getStoredCreds } from "@/lib/apiKey";
import {
  loadInterrogationState,
  loadSession,
  saveInterrogationState,
} from "@/lib/sessionStore";
import ChoiceList from "@/components/ui/ChoiceList";
import IntegrityBar from "@/components/ui/IntegrityBar";
import PersonaVS from "@/components/ui/PersonaVS";
import { crack } from "@/lib/sfx";
import type { ChatMessage, Choice, PersonaExchange } from "@/lib/types";

type Phase = "loading" | "vs" | "active" | "debrief";

const EXCHANGES_PER_PERSONA = 5;
const INTEGRITY_TAIL = /\s*\[INTEGRITY:\s*(\d+)\s*\]\s*$/;

function parseIntegrity(text: string, fallback: number) {
  const m = text.match(INTEGRITY_TAIL);
  if (!m) return { body: text.trim(), integrity: fallback };
  const score = Math.max(0, Math.min(100, parseInt(m[1], 10)));
  return { body: text.replace(INTEGRITY_TAIL, "").trim(), integrity: score };
}

export default function InterrogationView() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("loading");
  const [input, setInput] = useState("");
  const [personaIndex, setPersonaIndex] = useState(0);
  const [exchanges, setExchanges] = useState<PersonaExchange[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [integrity, setIntegrity] = useState(100);
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [debrief, setDebrief] = useState("");
  const [debriefDone, setDebriefDone] = useState(false);
  const [choices, setChoices] = useState<Choice[] | null>(null);
  const [choicesLoading, setChoicesLoading] = useState(false);
  const [choicesError, setChoicesError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const s = loadSession();
    if (!s || s.mode !== "interrogation") {
      router.replace("/");
      return;
    }
    setInput(s.input);
    const stored = loadInterrogationState();
    if (stored && stored.personaIndex < PERSONAS.length) {
      setPersonaIndex(stored.personaIndex);
      setExchanges(stored.exchanges);
    }
    setPhase("vs");
  }, []);

  // Persist persona progress so refresh doesn't restart the whole flow
  useEffect(() => {
    if (phase !== "loading") {
      saveInterrogationState({ personaIndex, exchanges });
    }
  }, [personaIndex, exchanges, phase]);

  // Warn before navigating away mid-interrogation
  useEffect(() => {
    const hasUnsavedWork = phase === "active" && messages.length > 0;
    if (!hasUnsavedWork) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [phase, messages.length]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingText]);

  function enterPersona() {
    setPhase("active");
    setMessages([]);
    setIntegrity(100);
    setChoices(null);
    void runAssistant(input, personaIndex, []);
  }

  async function runAssistant(
    originalInput: string,
    pIndex: number,
    history: ChatMessage[],
  ) {
    setStreaming(true);
    setStreamingText("");
    setError(null);
    setChoices(null);
    setChoicesError(null);
    const { apiKey, provider } = getStoredCreds();
    const { text, error: errMsg } = await streamText(
      "/api/chat",
      {
        mode: "interrogation",
        originalInput,
        context: { personaIndex: pIndex, totalPersonas: PERSONAS.length },
        messages: history,
      },
      apiKey,
      (chunk) => setStreamingText((s) => s + chunk),
      undefined,
      provider,
    );
    if (errMsg) {
      setError(errMsg);
      setStreaming(false);
      return;
    }
    const { body, integrity: nextScore } = parseIntegrity(text, integrity);
    const next: ChatMessage[] = [
      ...history,
      { role: "assistant", content: body },
    ];
    setMessages(next);
    setIntegrity(nextScore);
    setStreamingText("");
    setStreaming(false);

    const userCount = next.filter((m) => m.role === "user").length;
    if (userCount >= EXCHANGES_PER_PERSONA) {
      finishPersona(next, nextScore);
      return;
    }
    void fetchChoices(next, pIndex);
  }

  async function fetchChoices(history: ChatMessage[], pIndex: number) {
    setChoicesLoading(true);
    setChoicesError(null);
    setChoices(null);
    try {
      const { apiKey, provider } = getStoredCreds();
      const res = await fetch("/api/choices", {
        method: "POST",
        headers: chatHeaders(apiKey, provider),
        body: JSON.stringify({
          mode: "interrogation",
          originalInput: input,
          context: { personaIndex: pIndex, totalPersonas: PERSONAS.length },
          messages: history,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setChoicesError(json.error ?? "Could not generate choices.");
        return;
      }
      setChoices(json.choices ?? []);
    } catch (e) {
      setChoicesError(e instanceof Error ? e.message : "Network error.");
    } finally {
      setChoicesLoading(false);
    }
  }

  async function sendUserMessage(body: string) {
    if (!body.trim() || streaming) return;
    const next: ChatMessage[] = [
      ...messages,
      { role: "user", content: body.trim() },
    ];
    setMessages(next);
    setChoices(null);
    await runAssistant(input, personaIndex, next);
  }

  function finishPersona(finalMessages: ChatMessage[], finalIntegrity: number) {
    if (finalIntegrity <= 20) crack();
    const updatedExchanges: PersonaExchange[] = [
      ...exchanges,
      { personaIndex, messages: finalMessages, integrity: finalIntegrity },
    ];
    setExchanges(updatedExchanges);

    const nextIndex = personaIndex + 1;
    if (nextIndex >= PERSONAS.length) {
      setPhase("debrief");
      void runDebrief(updatedExchanges);
      return;
    }
    setPersonaIndex(nextIndex);
    setPhase("vs");
  }

  function skipPersona() {
    finishPersona(messages, integrity);
  }

  async function runDebrief(allExchanges: PersonaExchange[]) {
    const { apiKey, provider } = getStoredCreds();
    const formatted = allExchanges.map((ex) => ({
      label: `${PERSONAS[ex.personaIndex]?.name ?? "UNKNOWN"} (integrity ${ex.integrity ?? "?"})`,
      messages: ex.messages,
    }));
    const { error: errMsg } = await streamText(
      "/api/report",
      {
        mode: "interrogation",
        originalInput: input,
        exchanges: formatted,
      },
      apiKey,
      (chunk) => setDebrief((s) => s + chunk),
      undefined,
      provider,
    );
    if (errMsg) setError(errMsg);
    setDebriefDone(true);
  }

  if (phase === "loading") {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="font-pixel text-parchment flicker">CONNECTING…</div>
      </div>
    );
  }

  if (phase === "vs") {
    const persona = PERSONAS[personaIndex];
    return (
      <PersonaVS
        round={personaIndex + 1}
        total={PERSONAS.length}
        name={persona.name}
        tagline={persona.tagline}
        onEnter={enterPersona}
      />
    );
  }

  if (phase === "debrief") {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 flex flex-col gap-6">
        <header className="text-center flex flex-col gap-2">
          <h1 className="font-pixel text-2xl text-parchment">DEBRIEF</h1>
          <p className="text-leather text-lg">5 interrogators have spoken.</p>
        </header>
        <div
          className="pixel-border p-6 bg-surface min-h-[300px]"
          role="status"
          aria-live="polite"
          aria-busy={!debriefDone}
        >
          <div className="whitespace-pre-wrap font-body text-xl text-parchment leading-relaxed">
            {debrief}
            {!debriefDone && <span className="blink" aria-hidden>▮</span>}
          </div>
          {error && (
            <div
              className="mt-4 p-3 border flex flex-col gap-2"
              style={{ borderColor: "var(--mut-assumption)", color: "var(--mut-assumption-text)" }}
              role="alert"
            >
              <div className="text-base">{error}</div>
              <button
                type="button"
                className="pixel-btn pixel-btn-sm self-start"
                onClick={() => {
                  setError(null);
                  setDebrief("");
                  setDebriefDone(false);
                  void runDebrief(exchanges);
                }}
              >
                [ RETRY ]
              </button>
            </div>
          )}
        </div>
        <div className="flex justify-center">
          <a href="/" className="pixel-btn pixel-btn-primary">
            [ NEW IDEA ]
          </a>
        </div>
      </div>
    );
  }

  const persona = PERSONAS[personaIndex];
  const userMessageCount = messages.filter((m) => m.role === "user").length;

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-4 h-full">
      <header className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex flex-col gap-1 min-w-[60%]">
          <div className="font-pixel text-[0.7rem] text-leather">
            INTERROGATOR {personaIndex + 1} / {PERSONAS.length}
          </div>
          <h1 className="font-pixel text-lg text-parchment m-0">
            {persona.name}
          </h1>
          <div className="text-leather text-base">{persona.tagline}</div>
          <div className="mt-2 max-w-xs">
            <IntegrityBar value={integrity} compact />
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="font-pixel text-[0.7rem] text-faded">
            ROUND {userMessageCount + 1} / {EXCHANGES_PER_PERSONA}
          </div>
          <button
            type="button"
            className="pixel-btn pixel-btn-sm"
            onClick={skipPersona}
            disabled={streaming}
          >
            [ SKIP TO NEXT ]
          </button>
        </div>
      </header>

      <div
        ref={scrollRef}
        className="flex-1 pixel-border bg-surface p-4 overflow-y-auto scroll-soft flex flex-col gap-4 min-h-[300px]"
      >
        {messages.map((m, i) => (
          <Bubble key={i} message={m} />
        ))}
        {streaming && (
          <div role="status" aria-live="polite" aria-atomic="false">
            <Bubble
              message={{
                role: "assistant",
                content: streamingText.replace(INTEGRITY_TAIL, "") || "…",
              }}
              streaming
            />
          </div>
        )}
        {error && (
          <div
            className="p-3 border flex flex-col gap-2"
            style={{ borderColor: "var(--mut-assumption)", color: "var(--mut-assumption-text)" }}
            role="alert"
          >
            <div className="text-base">{error}</div>
            <button
              type="button"
              className="pixel-btn pixel-btn-sm self-start"
              onClick={() => {
                setError(null);
                void runAssistant(input, personaIndex, messages);
              }}
              disabled={streaming}
            >
              [ RETRY ]
            </button>
          </div>
        )}
      </div>

      {!streaming && (
        <ChoiceList
          choices={choices}
          loading={choicesLoading}
          disabled={streaming}
          error={choicesError}
          onPick={sendUserMessage}
          onWriteOwn={sendUserMessage}
        />
      )}

      <div className="flex justify-between">
        <a href="/" className="pixel-btn pixel-btn-sm">
          [ HOME ]
        </a>
      </div>
    </div>
  );
}

function Bubble({
  message,
  streaming,
}: {
  message: ChatMessage;
  streaming?: boolean;
}) {
  const isUser = message.role === "user";
  return (
    <div
      className={`max-w-[92%] ${isUser ? "self-end" : "self-start"} flex flex-col gap-1`}
    >
      <div
        className={`font-pixel text-[0.7rem] ${
          isUser ? "text-leather text-right" : "text-mut-historical"
        }`}
      >
        {isUser ? "YOU" : "INTERROGATOR"}
      </div>
      <div
        className={`pixel-border p-3 text-lg whitespace-pre-wrap ${
          isUser
            ? "bg-surface-raised text-parchment"
            : "bg-background text-parchment"
        }`}
      >
        {message.content}
        {streaming && <span className="blink">▮</span>}
      </div>
    </div>
  );
}
