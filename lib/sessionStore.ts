"use client";

import type { Defense, GeneratedMutation, Mode, PersonaExchange } from "./types";

const KEY = "chaos-engine-session";
const ARENA_KEY = "chaos-engine-arena-state";
const INTERROGATION_KEY = "chaos-engine-interrogation-state";

export interface StoredSession {
  input: string;
  mode: Mode;
  mutations?: GeneratedMutation[];
  createdAt: number;
}

export interface ArenaState {
  mutations: GeneratedMutation[];
  defenses: Defense[];
}

export interface InterrogationState {
  personaIndex: number;
  exchanges: PersonaExchange[];
}

export function saveSession(s: StoredSession): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(KEY, JSON.stringify(s));
}

export function loadSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(KEY);
  window.sessionStorage.removeItem(ARENA_KEY);
  window.sessionStorage.removeItem(INTERROGATION_KEY);
}

export function saveArenaState(state: ArenaState): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(ARENA_KEY, JSON.stringify(state));
}

export function loadArenaState(): ArenaState | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(ARENA_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ArenaState;
  } catch {
    return null;
  }
}

export function saveInterrogationState(state: InterrogationState): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(INTERROGATION_KEY, JSON.stringify(state));
}

export function loadInterrogationState(): InterrogationState | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(INTERROGATION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as InterrogationState;
  } catch {
    return null;
  }
}
