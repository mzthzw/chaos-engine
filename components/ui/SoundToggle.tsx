"use client";

import { useEffect, useState } from "react";
import { isMuted, setMuted, blip } from "@/lib/sfx";

export default function SoundToggle() {
  const [muted, setMutedState] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMutedState(isMuted());
    setMounted(true);
  }, []);

  if (!mounted) return null;

  function toggle() {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) {
      // Unmuting — play a confirmation blip
      requestAnimationFrame(() => blip());
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
      title={muted ? "Sound off" : "Sound on"}
      className="fixed bottom-3 right-3 z-50 pixel-btn"
      style={{ padding: "0.5rem 0.7rem", fontSize: "0.6rem" }}
    >
      {muted ? "[ SFX OFF ]" : "[ SFX ON ]"}
    </button>
  );
}
