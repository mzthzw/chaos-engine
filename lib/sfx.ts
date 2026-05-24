"use client";

const MUTE_KEY = "chaos-engine-sfx";

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  return ctx;
}

export function isMuted(): boolean {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(MUTE_KEY) !== "on";
}

export function setMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(MUTE_KEY, muted ? "off" : "on");
}

type ToneOpts = {
  freq: number;
  endFreq?: number;
  duration: number;
  type?: OscillatorType;
  volume?: number;
  attack?: number;
};

function tone({
  freq,
  endFreq,
  duration,
  type = "square",
  volume = 0.18,
  attack = 0.005,
}: ToneOpts) {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});

  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, endFreq),
      c.currentTime + duration,
    );
  }
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.linearRampToValueAtTime(volume, c.currentTime + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + duration + 0.02);
}

function noise(duration: number, volume = 0.15) {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});

  const bufferSize = Math.floor(c.sampleRate * duration);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const gain = c.createGain();
  gain.gain.setValueAtTime(volume, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);
  src.connect(gain).connect(c.destination);
  src.start();
  src.stop(c.currentTime + duration + 0.02);
}

export function blip(): void {
  tone({ freq: 540, duration: 0.08, type: "square", volume: 0.14 });
}

export function select(): void {
  tone({ freq: 380, endFreq: 720, duration: 0.12, type: "square", volume: 0.16 });
}

export function swoosh(): void {
  noise(0.14, 0.10);
  tone({ freq: 220, endFreq: 90, duration: 0.16, type: "triangle", volume: 0.08 });
}

export function ding(): void {
  tone({ freq: 880, duration: 0.18, type: "triangle", volume: 0.18 });
  setTimeout(() => tone({ freq: 1320, duration: 0.22, type: "triangle", volume: 0.14 }), 60);
}

export function crack(): void {
  noise(0.22, 0.22);
  tone({ freq: 180, endFreq: 60, duration: 0.22, type: "sawtooth", volume: 0.12 });
}
