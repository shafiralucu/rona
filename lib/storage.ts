"use client";

import { useSyncExternalStore } from "react";
import { QUESTIONS } from "@/data/questions";
import { isHex } from "@/lib/color/convert";
import { SCAN_WARNINGS, type Answers, type PhotoScan, type PhotoSignal } from "@/lib/color/types";

/**
 * The only two things this site ever stores. Both live in localStorage on this device,
 * and neither type has anywhere to put a photo.
 */
export type QuizState = { answers: Answers; step: string };
export type SavedResult = { answers: Answers; photo: PhotoSignal | null; scan: PhotoScan | null; savedAt: string };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Drop anything that does not match a current question, so old or edited data cannot break the page. */
export function cleanAnswers(raw: unknown): Answers {
  if (!isRecord(raw)) return {};
  const answers: Answers = {};
  for (const question of QUESTIONS) {
    const entry = raw[question.id];
    if (!isRecord(entry) || !question.options.some((o) => o.id === entry.option)) continue;
    answers[question.id] = {
      option: String(entry.option),
      ...(entry.strength === "slight" || entry.strength === "clear" ? { strength: entry.strength } : {}),
    };
  }
  return answers;
}

function cleanPhoto(raw: unknown): PhotoSignal | null {
  if (!isRecord(raw)) return null;
  const axis = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(-1, v)) : null);
  return { temperature: axis(raw.temperature), contrast: axis(raw.contrast), whiteBalanced: raw.whiteBalanced === true };
}

export function cleanScan(raw: unknown): PhotoScan | null {
  if (!isRecord(raw)) return null;
  const color = (v: unknown) => (typeof v === "string" && isHex(v) ? v : null);
  const skin = color(raw.skin);
  if (!skin) return null;
  const found = Array.isArray(raw.warnings) ? raw.warnings : [];
  return { skin, brow: color(raw.brow), eye: color(raw.eye), whiteBalanced: raw.whiteBalanced === true, warnings: SCAN_WARNINGS.filter((w) => found.includes(w)) };
}

function createStore<T>(key: string, parse: (raw: Record<string, unknown>) => T | null) {
  const listeners = new Set<() => void>();
  let cachedText: string | null = null;
  let cached: T | null = null;
  /** Used when storage is blocked, so the current visit still works. */
  let memory: string | null = null;

  const readText = () => {
    try { return localStorage.getItem(key) ?? memory; } catch { return memory; }
  };
  const get = (): T | null => {
    const text = readText();
    if (text === cachedText) return cached;
    cachedText = text;
    try {
      const raw: unknown = text ? JSON.parse(text) : null;
      cached = isRecord(raw) ? parse(raw) : null;
    } catch { cached = null; }
    return cached;
  };
  const write = (text: string | null) => {
    memory = text;
    try {
      if (text === null) localStorage.removeItem(key);
      else localStorage.setItem(key, text);
    } catch { /* private mode or full storage: memory copy above still serves this visit */ }
    listeners.forEach((l) => l());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => { listeners.delete(listener); window.removeEventListener("storage", listener); };
  };
  return {
    get,
    set: (value: T) => write(JSON.stringify(value)),
    clear: () => write(null),
    useValue: () => useSyncExternalStore(subscribe, get, () => null),
  };
}

export const quizStore = createStore<QuizState>("rona:quiz:v1", (raw) => ({
  answers: cleanAnswers(raw.answers),
  step: typeof raw.step === "string" ? raw.step : "intro",
}));

export const resultStore = createStore<SavedResult>("rona:result:v1", (raw) => ({
  answers: cleanAnswers(raw.answers),
  photo: cleanPhoto(raw.photo),
  scan: cleanScan(raw.scan),
  savedAt: typeof raw.savedAt === "string" ? raw.savedAt : "",
}));

const noop = () => () => {};
/** False during static render and the first client pass, true afterwards. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);
