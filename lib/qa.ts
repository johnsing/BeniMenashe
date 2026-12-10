// lib/qa.ts — client-side Q&A storage and formatting helpers

import {
  INITIAL_QUESTIONS,
  type Answer,
  type Question,
} from "@/content/qa";

export const STORAGE_Q = "n-menashe:qa";
export const STORAGE_VOTED = "n-menashe:qa-voted";
export const STORAGE_ANSWERS = "n-menashe:qa-answers";

const QA_STORAGE_CHANGE = "qa-storage-change";
let cachedSnapshot: string | null = null;

/** Stable snapshot for useSyncExternalStore (hydrated client state). */
export function getQaSnapshot(): string {
  if (cachedSnapshot === null) {
    cachedSnapshot = JSON.stringify({
      questions: loadQuestions(),
      answers: loadAnswers(),
      voted: [...loadVoted()],
    });
  }
  return cachedSnapshot;
}

export function subscribeToQa(onStoreChange: () => void): () => void {
  const onChange = () => {
    cachedSnapshot = null;
    onStoreChange();
  };
  window.addEventListener("storage", onChange);
  window.addEventListener(QA_STORAGE_CHANGE, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(QA_STORAGE_CHANGE, onChange);
  };
}

export function publishQaChange(): void {
  cachedSnapshot = null;
  window.dispatchEvent(new Event(QA_STORAGE_CHANGE));
}

/** Timestamp helper for event handlers (keeps render pure). */
export function nowMs(): number {
  return Date.now();
}

// ── storage helpers (safe on server: return defaults) ──────

export function loadQuestions(): Question[] {
  if (typeof window === "undefined") return INITIAL_QUESTIONS;
  try {
    const raw = window.localStorage.getItem(STORAGE_Q);
    if (!raw) return INITIAL_QUESTIONS;
    const parsed = JSON.parse(raw) as Question[];
    // Tolerate older stored shapes missing newer fields.
    return parsed.map((q) => ({
      ...q,
      answers: q.answers ?? 0,
      views: q.views ?? 0,
      tags: q.tags ?? [],
      createdAtTs: q.createdAtTs ?? Date.now(),
    }));
  } catch {
    return INITIAL_QUESTIONS;
  }
}

export function saveQuestions(questions: Question[]): void {
  try {
    window.localStorage.setItem(STORAGE_Q, JSON.stringify(questions));
  } catch {
    /* private mode */
  }
}

export function loadVoted(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_VOTED);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function saveVoted(voted: Set<string>): void {
  try {
    window.localStorage.setItem(STORAGE_VOTED, JSON.stringify([...voted]));
  } catch {
    /* private mode */
  }
}

export type AnswersStore = Record<string, Answer[]>;

export function loadAnswers(): AnswersStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_ANSWERS);
    return raw ? (JSON.parse(raw) as AnswersStore) : {};
  } catch {
    return {};
  }
}

export function saveAnswers(store: AnswersStore): void {
  try {
    window.localStorage.setItem(STORAGE_ANSWERS, JSON.stringify(store));
  } catch {
    /* private mode */
  }
}

// ── misc helpers ────────────────────────────────────────────

export const relTime = (ts: number): string => {
  const diffMin = Math.round((Date.now() - ts) / 60_000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return rtf.format(-diffMin, "minute");
  const h = Math.round(diffMin / 60);
  if (h < 24) return rtf.format(-h, "hour");
  return rtf.format(-Math.round(h / 24), "day");
};

export const initials = (name: string): string =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
