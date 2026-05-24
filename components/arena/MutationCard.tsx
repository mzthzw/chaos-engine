"use client";

import type { Defense, GeneratedMutation, MutationStatus } from "@/lib/types";
import { mutationBorderClass, mutationTagClass } from "@/lib/colorMap";
import IntegrityBar from "@/components/ui/IntegrityBar";
import Stamp from "@/components/ui/Stamp";

const STATUS_LABEL: Record<MutationStatus, string> = {
  UNDEFENDED: "☐ UNDEFENDED",
  DEFENDING: "⚔ DEFENDING",
  DEFENDED: "✓ DEFENDED",
  CONCEDED: "✗ CONCEDED",
};

const MUTATION_HINTS: Record<string, string> = {
  "THE INVERSION": "Flip the premise. The opposite may be the real insight.",
  "DEAD ASSUMPTION": "There's a load-bearing assumption you haven't named.",
  "HISTORICAL LENS": "This has happened before. Here's how it ended.",
  "THE ALIEN": "Strip the cultural context. What is this, really?",
  "BROKE USER": "Someone WILL use this in a way you didn't plan for.",
  "THE SKEPTIC": "The strongest version of the opposition, no strawman.",
};

interface Props {
  mutation: GeneratedMutation;
  defense: Defense | undefined;
  onDefend: () => void;
  dealIndex?: number;
}

export default function MutationCard({
  mutation,
  defense,
  onDefend,
  dealIndex = 0,
}: Props) {
  const status = defense?.status ?? "UNDEFENDED";
  const integrity = defense?.integrity ?? 100;
  const hasDefense =
    defense !== undefined && defense.messages.length > 0;

  const stateClass =
    status === "DEFENDED"
      ? "victory-glow"
      : status === "CONCEDED"
        ? "crack-shade"
        : status === "DEFENDING"
          ? "defending-active"
          : "";

  return (
    <div
      className={`pixel-card deal-in flex flex-col h-full border-l-4 ${mutationBorderClass(mutation.type)} ${stateClass} relative`}
      style={{ animationDelay: `${dealIndex * 110}ms` }}
    >
      <div
        className={`pixel-card-banner ${mutationTagClass(mutation.type)}`}
        title={MUTATION_HINTS[mutation.type] ?? undefined}
      >
        {mutation.type}
      </div>
      <div className="flex flex-col gap-3 p-4 flex-1">
        <h2 className="text-parchment text-xl leading-snug m-0" style={{ fontWeight: 600, letterSpacing: "0.01em" }}>
          {mutation.challenge}
        </h2>
        <p className="text-leather text-base flex-1 m-0">
          {mutation.argument}
        </p>
        {mutation.question && (
          <p className="text-faded text-base italic border-t border-faded/30 pt-2 m-0">
            &ldquo;{mutation.question}&rdquo;
          </p>
        )}
        {hasDefense && (
          <div className="pt-1">
            <IntegrityBar value={integrity} compact />
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 p-3 border-t border-border-warm/50 bg-background/50">
        <span className="font-pixel text-[0.7rem] text-leather">
          {STATUS_LABEL[status]}
        </span>
        <button
          type="button"
          onClick={onDefend}
          className="pixel-btn pixel-btn-sm"
        >
          {status === "DEFENDED" || status === "CONCEDED"
            ? "[ REVIEW ]"
            : "[ DEFEND ]"}
        </button>
      </div>
      {(status === "DEFENDED" || status === "CONCEDED") && (
        <Stamp kind={status} />
      )}
    </div>
  );
}
