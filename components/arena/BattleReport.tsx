"use client";

import { useEffect, useRef, useState } from "react";
import { streamText } from "@/lib/stream";
import { getStoredCreds } from "@/lib/apiKey";
import type { Defense, GeneratedMutation } from "@/lib/types";

interface Props {
  originalInput: string;
  mutations: GeneratedMutation[];
  defenses: Defense[];
  onBack: () => void;
}

export default function BattleReport({
  originalInput,
  mutations,
  defenses,
  onBack,
}: Props) {
  const [report, setReport] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
  }, []);

  async function run() {
    setError(null);
    setReport("");
    setDone(false);
    const { apiKey, provider } = getStoredCreds();
    const exchanges = defenses
      .filter((d) => d.messages.length > 0)
      .map((d) => ({
        label: `${mutations[d.mutationIndex]?.type ?? "UNKNOWN"} (${d.status})`,
        messages: d.messages,
      }));

    const { error: errMsg } = await streamText(
      "/api/report",
      {
        mode: "arena",
        originalInput,
        exchanges,
      },
      apiKey,
      (chunk) => setReport((s) => s + chunk),
      undefined,
      provider,
    );
    if (errMsg) setError(errMsg);
    setDone(true);
  }

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 flex flex-col gap-6">
      <header className="text-center flex flex-col gap-2">
        <h1 className="font-pixel text-2xl text-parchment">BATTLE REPORT</h1>
        <p className="text-leather text-lg">The arena has spoken.</p>
      </header>

      <div
        className="pixel-border p-6 bg-surface min-h-[300px]"
        role="status"
        aria-live="polite"
        aria-busy={!done}
      >
        <div className="whitespace-pre-wrap font-body text-xl text-parchment leading-relaxed">
          {report}
          {!done && <span className="blink" aria-hidden>▮</span>}
        </div>
        {error && (
          <div className="mt-4 p-3 border" style={{ borderColor: "var(--mut-assumption)", color: "var(--mut-assumption-text)" }} role="alert">
            <div className="text-base">{error}</div>
            <button
              type="button"
              className="pixel-btn pixel-btn-sm mt-3"
              onClick={() => void run()}
            >
              [ RETRY ]
            </button>
          </div>
        )}
      </div>

      <div className="flex justify-between gap-2 flex-wrap">
        <button type="button" className="pixel-btn" onClick={onBack}>
          [ BACK TO ARENA ]
        </button>
        <a href="/" className="pixel-btn">
          [ NEW IDEA ]
        </a>
      </div>
    </div>
  );
}
