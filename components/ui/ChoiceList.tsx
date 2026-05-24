"use client";

import { useEffect, useRef, useState } from "react";
import { blip } from "@/lib/sfx";
import type { Choice } from "@/lib/types";

interface Props {
  choices: Choice[] | null;
  loading: boolean;
  disabled: boolean;
  onPick: (body: string) => void;
  onWriteOwn: (body: string) => void;
  error?: string | null;
}

export default function ChoiceList({
  choices,
  loading,
  disabled,
  onPick,
  onWriteOwn,
  error,
}: Props) {
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (writing) textareaRef.current?.focus();
  }, [writing]);

  if (writing) {
    return (
      <div className="flex flex-col gap-2">
        <textarea
          ref={textareaRef}
          className="pixel-textarea min-h-[88px]"
          placeholder="Your defense in your own words…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              if (draft.trim()) {
                onWriteOwn(draft.trim());
                setDraft("");
                setWriting(false);
              }
            }
          }}
          disabled={disabled}
        />
        <div className="flex justify-between">
          <button
            type="button"
            className="pixel-btn pixel-btn-sm"
            onClick={() => {
              setWriting(false);
              setDraft("");
            }}
          >
            [ BACK TO CHOICES ]
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn-primary pixel-btn-sm"
            onClick={() => {
              if (!draft.trim()) return;
              onWriteOwn(draft.trim());
              setDraft("");
              setWriting(false);
            }}
            disabled={disabled || !draft.trim()}
          >
            [ SEND ]
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="font-pixel text-[0.7rem] text-faded flicker py-2">
        FORGING OPTIONS…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-2">
        <div
          className="text-sm border p-2"
          style={{ borderColor: "var(--mut-assumption)", color: "var(--mut-assumption-text)" }}
          role="alert"
        >
          {error}
        </div>
        <button
          type="button"
          className="pixel-btn pixel-btn-sm"
          onClick={() => setWriting(true)}
        >
          [ WRITE YOUR OWN ]
        </button>
      </div>
    );
  }

  if (!choices || choices.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      {choices.map((c, i) => (
        <button
          key={`${c.label}-${i}`}
          type="button"
          disabled={disabled}
          onClick={() => {
            blip();
            onPick(c.body);
          }}
          className="choice-btn pixel-btn"
          style={{
            ["--delay" as string]: `${i * 60}ms`,
            padding: "0.7rem 0.9rem",
            fontSize: "0.6rem",
          }}
        >
          <div className="flex flex-col gap-1 text-left items-start">
            <div className="font-pixel text-mut-historical">[ {c.label} ]</div>
            <div className="font-body text-base text-parchment normal-case">
              {c.body}
            </div>
          </div>
        </button>
      ))}
      <button
        type="button"
        className="pixel-btn pixel-btn-sm self-end"
        onClick={() => setWriting(true)}
      >
        [ WRITE YOUR OWN ]
      </button>
    </div>
  );
}
