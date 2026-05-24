"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MutationCard from "./MutationCard";
import DefensePanel from "./DefensePanel";
import BattleReport from "./BattleReport";
import { chatHeaders, getStoredCreds } from "@/lib/apiKey";
import {
  loadArenaState,
  loadSession,
  saveArenaState,
} from "@/lib/sessionStore";
import { crack, ding, swoosh } from "@/lib/sfx";
import type { Defense, GeneratedMutation } from "@/lib/types";

type Phase = "loading" | "active" | "report";

export default function ArenaView() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("loading");
  const [input, setInput] = useState("");
  const [mutations, setMutations] = useState<GeneratedMutation[]>([]);
  const [defenses, setDefenses] = useState<Defense[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorStreak, setErrorStreak] = useState(0);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  useEffect(() => {
    const session = loadSession();
    if (!session || session.mode !== "arena") {
      router.replace("/");
      return;
    }
    setInput(session.input);
    const stored = loadArenaState();
    if (stored && stored.mutations.length === 6) {
      setMutations(stored.mutations);
      setDefenses(stored.defenses);
      setPhase("active");
    } else if (session.mutations && session.mutations.length === 6) {
      setMutations(session.mutations);
      setPhase("active");
    } else {
      void generate(session.input);
    }
  }, []);

  // Persist mutations + defenses so a refresh doesn't destroy in-flight work
  useEffect(() => {
    if (mutations.length === 6) {
      saveArenaState({ mutations, defenses });
    }
  }, [mutations, defenses]);

  // Warn before navigating away mid-arena
  useEffect(() => {
    const hasUnsavedWork =
      defenses.some((d) => d.status !== "DEFENDED" && d.status !== "CONCEDED" && d.messages.length > 0);
    if (!hasUnsavedWork) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [defenses]);

  async function generate(text: string) {
    setError(null);
    const { apiKey, provider } = getStoredCreds();
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: chatHeaders(apiKey, provider),
        body: JSON.stringify({ input: text }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Generation failed.");
        setErrorStreak((n) => n + 1);
        return;
      }
      setErrorStreak(0);
      setMutations(json.mutations);
      setPhase("active");
      // Sound: a cascade of swooshes synced with the deal-in animation.
      for (let i = 0; i < json.mutations.length; i++) {
        setTimeout(() => swoosh(), i * 110);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error.");
      setErrorStreak((n) => n + 1);
    }
  }

  function saveDefense(d: Defense) {
    setDefenses((prev) => {
      const prevForIdx = prev.find((x) => x.mutationIndex === d.mutationIndex);
      const others = prev.filter((x) => x.mutationIndex !== d.mutationIndex);
      const transitioned =
        prevForIdx?.status !== d.status &&
        (d.status === "DEFENDED" || d.status === "CONCEDED");
      if (transitioned) {
        if (d.status === "DEFENDED") ding();
        else if (d.status === "CONCEDED") crack();
      }
      return [...others, d].sort((a, b) => a.mutationIndex - b.mutationIndex);
    });
  }

  const addressedCount = defenses.filter(
    (d) => d.status === "DEFENDED" || d.status === "CONCEDED",
  ).length;
  const canReport = addressedCount >= 4;

  if (phase === "loading") {
    return (
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="font-pixel text-xl text-parchment flicker">
            FORGING MUTATIONS…
          </div>
          <div className="text-leather text-lg max-w-md">
            Six adversaries are sharpening their angles. Hold.
          </div>
        </div>
        {!error && (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
            aria-hidden
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-card" />
            ))}
          </div>
        )}
        {error && (
          <div className="flex justify-center">
            <div
              className="text-base border p-3 max-w-md flex flex-col gap-2"
              style={{ borderColor: "var(--mut-assumption)", color: "var(--mut-assumption-text)" }}
              role="alert"
            >
              <div>{error}</div>
              {errorStreak >= 2 && (
                <div className="text-faded text-sm">
                  Keeps failing? Make sure an API key is set — go to{" "}
                  <a href="/" className="underline hover:text-parchment">home</a>{" "}
                  and open the API KEY section.
                </div>
              )}
              <div className="mt-1 flex gap-2">
                <button
                  type="button"
                  className="pixel-btn pixel-btn-sm"
                  onClick={() => void generate(input)}
                >
                  [ RETRY ]
                </button>
                <a href="/" className="pixel-btn pixel-btn-sm">
                  [ HOME ]
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (phase === "report") {
    return (
      <BattleReport
        originalInput={input}
        mutations={mutations}
        defenses={defenses}
        onBack={() => setPhase("active")}
      />
    );
  }

  const activeMutation =
    activeIndex !== null ? mutations[activeIndex] : null;
  const activeDefense =
    activeIndex !== null
      ? defenses.find((d) => d.mutationIndex === activeIndex)
      : undefined;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex flex-col gap-2">
          <h1 className="font-pixel text-xl sm:text-2xl text-parchment">
            THE ARENA
          </h1>
          <p className="text-leather text-base max-w-2xl line-clamp-3">
            &ldquo;{input}&rdquo;
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="font-pixel text-[0.7rem] text-leather">
            {addressedCount} / 6 ADDRESSED
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setGlossaryOpen((o) => !o)}
              className="pixel-btn pixel-btn-sm"
              aria-expanded={glossaryOpen}
              aria-controls="mutation-glossary"
            >
              [ ? GLOSSARY ]
            </button>
            <a href="/" className="pixel-btn pixel-btn-sm">
              [ HOME ]
            </a>
            <button
              type="button"
              disabled={!canReport}
              onClick={() => setPhase("report")}
              className="pixel-btn pixel-btn-primary pixel-btn-md"
            >
              [ GENERATE BATTLE REPORT ]
            </button>
          </div>
        </div>
      </header>

      {glossaryOpen && (
        <div
          id="mutation-glossary"
          className="pixel-border p-4 bg-surface flex flex-col gap-2"
        >
          <div className="font-pixel text-[0.7rem] text-leather">SIX MUTATIONS</div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 m-0 p-0 list-none">
            {[
              ["THE INVERSION", "Flip the premise. The opposite may be the real insight."],
              ["DEAD ASSUMPTION", "There's a load-bearing assumption you haven't named."],
              ["HISTORICAL LENS", "This has happened before. Here's how it ended."],
              ["THE ALIEN", "Strip the cultural context. What is this, really?"],
              ["BROKE USER", "Someone WILL use this in a way you didn't plan for."],
              ["THE SKEPTIC", "The strongest version of the opposition, no strawman."],
            ].map(([name, hint]) => (
              <li key={name} className="text-base">
                <span className="font-pixel text-[0.7rem] text-parchment">{name}</span>
                <span className="text-leather"> — {hint}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {mutations.map((m, i) => {
          const existing = defenses.find((d) => d.mutationIndex === i);
          return (
            <MutationCard
              key={i}
              mutation={m}
              defense={existing}
              dealIndex={i}
              onDefend={() => setActiveIndex(i)}
            />
          );
        })}
      </div>

      {!canReport && (
        <p className="text-faded text-base text-center">
          Address at least 4 mutations to unlock the Battle Report.
        </p>
      )}

      {activeMutation !== null && activeIndex !== null && (
        <DefensePanel
          originalInput={input}
          mutation={activeMutation}
          defense={activeDefense}
          mutationIndex={activeIndex}
          onSave={saveDefense}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </div>
  );
}
