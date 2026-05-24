"use client";

import { useEffect, useRef, useState } from "react";
import { select } from "@/lib/sfx";

interface Props {
  round: number;
  total: number;
  name: string;
  tagline: string;
  onEnter: () => void;
  autoAdvanceMs?: number;
}

export default function PersonaVS({
  round,
  total,
  name,
  tagline,
  onEnter,
  autoAdvanceMs = 5000,
}: Props) {
  const [shaking, setShaking] = useState(true);
  const [paused, setPaused] = useState(false);
  const fired = useRef(false);

  useEffect(() => {
    const stopShake = setTimeout(() => setShaking(false), 460);
    if (paused) {
      return () => clearTimeout(stopShake);
    }
    const auto = setTimeout(() => {
      if (!fired.current) {
        fired.current = true;
        select();
        onEnter();
      }
    }, autoAdvanceMs);
    return () => {
      clearTimeout(stopShake);
      clearTimeout(auto);
    };
  }, [autoAdvanceMs, onEnter, paused]);

  function handleEnter() {
    if (fired.current) return;
    fired.current = true;
    select();
    onEnter();
  }

  return (
    <div className={`flex-1 flex items-center justify-center px-4 ${shaking ? "screen-shake" : ""}`}>
      <div className="flex flex-col items-center gap-6 text-center max-w-xl">
        <div className="font-pixel text-[0.7rem] text-leather tracking-widest">
          ROUND {round} / {total}
        </div>
        <h1 className="font-pixel text-3xl sm:text-5xl text-parchment flicker leading-tight m-0">
          {name}
        </h1>
        <div className="text-leather text-xl">{tagline}</div>
        <button
          type="button"
          onClick={handleEnter}
          className="pixel-btn pixel-btn-primary"
          style={{ fontSize: "0.85rem" }}
        >
          [ ENTER ]
        </button>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="font-pixel text-[0.7rem] text-faded hover:text-parchment"
          aria-label={paused ? "Resume auto-advance" : "Pause auto-advance"}
        >
          {paused ? "[ AUTO-ADVANCE PAUSED ]" : `[ AUTO-ADVANCES IN ${Math.round(autoAdvanceMs / 1000)}s · PAUSE ]`}
        </button>
      </div>
    </div>
  );
}
