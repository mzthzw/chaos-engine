"use client";

import { useEffect, useRef, useState } from "react";
import { streamText } from "@/lib/stream";
import { chatHeaders, getStoredCreds } from "@/lib/apiKey";
import { mutationTagClass } from "@/lib/colorMap";
import ChoiceList from "@/components/ui/ChoiceList";
import IntegrityBar from "@/components/ui/IntegrityBar";
import type {
  ChatMessage,
  Choice,
  Defense,
  GeneratedMutation,
} from "@/lib/types";

interface Props {
  originalInput: string;
  mutation: GeneratedMutation;
  defense: Defense | undefined;
  onSave: (next: Defense) => void;
  onClose: () => void;
  mutationIndex: number;
}

const INTEGRITY_TAIL = /\s*\[INTEGRITY:\s*(\d+)\s*\]\s*$/;

function parseIntegrity(text: string, fallback: number): {
  body: string;
  integrity: number;
} {
  const m = text.match(INTEGRITY_TAIL);
  if (!m) return { body: text.trim(), integrity: fallback };
  const score = Math.max(0, Math.min(100, parseInt(m[1], 10)));
  return { body: text.replace(INTEGRITY_TAIL, "").trim(), integrity: score };
}

export default function DefensePanel({
  originalInput,
  mutation,
  defense,
  onSave,
  onClose,
  mutationIndex,
}: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(
    defense?.messages ?? [],
  );
  const [integrity, setIntegrity] = useState<number>(defense?.integrity ?? 100);
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [choices, setChoices] = useState<Choice[] | null>(null);
  const [choicesLoading, setChoicesLoading] = useState(false);
  const [choicesError, setChoicesError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const concededRef = useRef(false);
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const [confirmingConcede, setConfirmingConcede] = useState(false);

  const status = defense?.status ?? "UNDEFENDED";
  const terminal = status === "DEFENDED" || status === "CONCEDED";
  const userExchanges = messages.filter((m) => m.role === "user").length;
  const canMarkDefended = !terminal && userExchanges >= 3 && integrity >= 70;

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    if (messages.length === 0) {
      void runStream([]);
    } else {
      // Resuming — fetch choices if last message is assistant
      const last = messages[messages.length - 1];
      if (last?.role === "assistant" && !terminal) {
        void fetchChoices(messages);
      }
    }
  }, []);

  // Modal a11y: focus management + Escape + focus trap
  useEffect(() => {
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocusedRef.current?.focus();
    };
  }, [onClose]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingText]);

  // Auto-CONCEDE at integrity 0 — fire once, never again
  useEffect(() => {
    if (concededRef.current) return;
    if (integrity > 0 || terminal || messages.length === 0) return;
    concededRef.current = true;
    onSave({
      mutationIndex,
      messages,
      status: "CONCEDED",
      integrity: 0,
    });
    const t = setTimeout(onClose, 900);
    return () => clearTimeout(t);
    // onSave/onClose excluded — captured at fire time, ref guard prevents re-runs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [integrity, terminal, messages.length, mutationIndex]);

  async function runStream(history: ChatMessage[]) {
    setStreaming(true);
    setStreamingText("");
    setError(null);
    setChoices(null);
    setChoicesError(null);

    const { apiKey, provider } = getStoredCreds();
    const { text, error: errMsg } = await streamText(
      "/api/chat",
      {
        mode: "arena",
        originalInput,
        context: {
          mutationType: mutation.type,
          challenge: mutation.challenge,
          argument: mutation.argument,
        },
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
      setStreamingText("");
      return;
    }

    const { body, integrity: nextScore } = parseIntegrity(text, integrity);
    const updated: ChatMessage[] = [
      ...history,
      { role: "assistant", content: body },
    ];
    setMessages(updated);
    setIntegrity(nextScore);
    setStreamingText("");
    setStreaming(false);
    onSave({
      mutationIndex,
      messages: updated,
      status: defense?.status === "DEFENDED" ? "DEFENDED" : "DEFENDING",
      integrity: nextScore,
    });

    if (nextScore > 0) {
      void fetchChoices(updated);
    }
  }

  async function fetchChoices(history: ChatMessage[]) {
    setChoicesLoading(true);
    setChoicesError(null);
    setChoices(null);
    try {
      const { apiKey, provider } = getStoredCreds();
      const res = await fetch("/api/choices", {
        method: "POST",
        headers: chatHeaders(apiKey, provider),
        body: JSON.stringify({
          mode: "arena",
          originalInput,
          context: {
            mutationType: mutation.type,
            challenge: mutation.challenge,
            argument: mutation.argument,
          },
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
    await runStream(next);
  }

  function markDefended() {
    onSave({
      mutationIndex,
      messages,
      status: "DEFENDED",
      integrity,
    });
    onClose();
  }

  function markConceded() {
    onSave({
      mutationIndex,
      messages,
      status: "CONCEDED",
      integrity,
    });
    onClose();
  }

  function requestConcede() {
    if (confirmingConcede) {
      markConceded();
    } else {
      setConfirmingConcede(true);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="presentation">
      <div
        className="absolute inset-0 bg-black/60"
        onClick={() => {
          // Don't let an accidental backdrop click kill an in-flight stream
          if (streaming) return;
          onClose();
        }}
        aria-hidden
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="defense-panel-title"
        className="relative w-full max-w-xl h-full bg-surface pixel-border-strong flex flex-col"
      >
        <header
          className={`pixel-card-banner ${mutationTagClass(
            mutation.type,
          )} flex items-center justify-between`}
        >
          <span id="defense-panel-title">DEFEND VS {mutation.type}</span>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="font-pixel text-[0.7rem] text-background hover:text-parchment focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ outlineColor: "var(--focus-ring)" }}
            aria-label="Close defense panel"
          >
            [ X ]
          </button>
        </header>

        <div className="p-4 border-b border-border-warm/50 flex flex-col gap-3">
          <p className="text-parchment text-lg leading-tight">
            {mutation.challenge}
          </p>
          <IntegrityBar value={integrity} />
        </div>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto scroll-soft p-4 flex flex-col gap-4"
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
                  void runStream(messages);
                }}
                disabled={streaming}
              >
                [ RETRY ]
              </button>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-border-warm/50 flex flex-col gap-3">
          {!terminal && !streaming && (
            <ChoiceList
              choices={choices}
              loading={choicesLoading}
              disabled={streaming}
              error={choicesError}
              onPick={sendUserMessage}
              onWriteOwn={sendUserMessage}
            />
          )}
          <div className="flex flex-wrap gap-2 justify-between">
            <button
              type="button"
              className="pixel-btn pixel-btn-sm"
              onClick={requestConcede}
              onBlur={() => setConfirmingConcede(false)}
              disabled={streaming || terminal}
              aria-label={confirmingConcede ? "Confirm concede" : "Concede this mutation"}
            >
              {confirmingConcede ? "[ CONFIRM CONCEDE ]" : "[ CONCEDE ]"}
            </button>
            <button
              type="button"
              className={`pixel-btn pixel-btn-sm ${canMarkDefended ? "pixel-btn-primary" : ""}`}
              onClick={markDefended}
              disabled={streaming || terminal || messages.length < 2}
              title={
                canMarkDefended
                  ? "Lock in your win"
                  : userExchanges < 3
                    ? "Defend at least 3 times first"
                    : "Get integrity to 70 first"
              }
            >
              [ MARK DEFENDED ]
            </button>
          </div>
        </div>
      </aside>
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
      className={`max-w-[90%] ${isUser ? "self-end" : "self-start"} flex flex-col gap-1`}
    >
      <div
        className={`font-pixel text-[0.7rem] ${
          isUser ? "text-leather text-right" : "text-mut-inversion"
        }`}
      >
        {isUser ? "YOU" : "ENGINE"}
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
