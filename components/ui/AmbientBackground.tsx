"use client";

import { useEffect, useMemo, useState } from "react";

const EMBER_COUNT = 14;

const SCENES = [
  "/bg/bg-archive.png",
  "/bg/bg-alchemist.png",
  "/bg/bg-library.png",
];

type Ember = {
  left: number;
  delay: number;
  duration: number;
  drift: number;
  size: number;
};

function seedEmbers(): Ember[] {
  // Deterministic-ish — seeded by index, not Math.random per render
  return Array.from({ length: EMBER_COUNT }, (_, i) => {
    const t = (i + 1) / EMBER_COUNT;
    const jitter = (n: number) => Math.sin(i * 12.9898 + n * 78.233) * 43758.5453 % 1;
    return {
      left: (t * 100 + jitter(1) * 12) % 100,
      delay: Math.abs(jitter(2) * 8),
      duration: 7 + Math.abs(jitter(3) * 6),
      drift: (jitter(4) - 0.3) * 60,
      size: 3 + Math.abs(jitter(5)) * 3,
    };
  });
}

export default function AmbientBackground() {
  const embers = useMemo(seedEmbers, []);
  const [scene, setScene] = useState<string | null>(null);

  useEffect(() => {
    setScene(SCENES[Math.floor(Math.random() * SCENES.length)]);
  }, []);

  return (
    <div
      aria-hidden
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{ zIndex: 0 }}
    >
      {scene && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${scene})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            imageRendering: "pixelated",
            opacity: 0.55,
          }}
        />
      )}

      {/* Torches in top corners */}
      <Torch className="absolute top-4 left-4 torch-flicker" />
      <Torch className="absolute top-4 right-4 torch-flicker" style={{ animationDelay: "0.6s" }} />

      {/* Embers */}
      {embers.map((e, i) => (
        <span
          key={i}
          className="ember"
          style={{
            ["--x" as string]: `${e.left}%`,
            ["--delay" as string]: `${e.delay}s`,
            ["--duration" as string]: `${e.duration}s`,
            ["--drift" as string]: `${e.drift}px`,
            width: `${e.size}px`,
            height: `${e.size}px`,
          }}
        />
      ))}

      {/* Subtle vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at center, transparent 50%, rgba(0,0,0,0.55) 100%)",
        }}
      />
    </div>
  );
}

function Torch({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`${className}`}
      style={{ width: 40, height: 64, ...style }}
    >
      <svg viewBox="0 0 32 64" width="40" height="64" shapeRendering="crispEdges">
        {/* handle */}
        <rect x="14" y="28" width="4" height="32" fill="#6b4423" />
        <rect x="13" y="28" width="6" height="4" fill="#8a5d2f" />
        {/* flame */}
        <rect x="12" y="18" width="8" height="10" fill="#d4722a" />
        <rect x="10" y="14" width="12" height="6" fill="#c8960c" />
        <rect x="13" y="10" width="6" height="6" fill="#f0ddb0" />
        <rect x="14" y="6" width="4" height="6" fill="#f0ddb0" opacity="0.7" />
        {/* spark dots */}
        <rect x="16" y="2" width="2" height="2" fill="#f0ddb0" opacity="0.5" />
      </svg>
    </div>
  );
}
