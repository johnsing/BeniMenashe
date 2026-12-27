// lib/qa.ts — client-side Q&A store (clean slate, versioned)

export type QaQuestion = {
  id: string;
  title: string;
  body: string;
  author: string;
  votes: number;
  views: number;
  tags: string[];
  createdAt: number;
};

export type QaAnswer = {
  id: string;
  author: string;
  body: string;
  createdAt: number;
};

export type QaStore = {
  questions: QaQuestion[];
  answers: Record<string, QaAnswer[]>;
  votes: string[];
};

/** The old Q&A keys are deliberately removed so no legacy demo data survives. */
const LEGACY_STORAGE_KEYS = [
  "n-menashe:qa",
  "n-menashe:qa-voted",
  "n-menashe:qa-answers",
];

const STORAGE_KEY = "n-menashe:qa:v2";
const QA_STORAGE_CHANGE = "qa-storage-change";

const EMPTY_STORE: QaStore = { questions: [], answers: {}, votes: [] };
const EMPTY_SNAPSHOT = JSON.stringify(EMPTY_STORE);

let cachedSnapshot: string | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isQuestion(value: unknown): value is QaQuestion {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.body === "string" &&
    typeof value.author === "string" &&
    typeof value.createdAt === "number" &&
    Number.isFinite(value.createdAt)
  );
}

function isAnswer(value: unknown): value is QaAnswer {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.author === "string" &&
    typeof value.body === "string" &&
    typeof value.createdAt === "number" &&
    Number.isFinite(value.createdAt)
  );
}

function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.trim().replace(/^#/, "").slice(0, 24))
    .filter(Boolean)
    .slice(0, 4);
}

function normalizeQuestion(question: QaQuestion): QaQuestion {
  return {
    ...question,
    title: question.title.trim().slice(0, 140),
    body: question.body.trim().slice(0, 4000),
    author: question.author.trim().slice(0, 60) || "Anonymous",
    votes: Number.isFinite(question.votes)
      ? Math.max(0, Math.floor(question.votes))
      : 0,
    views: Number.isFinite(question.views)
      ? Math.max(0, Math.floor(question.views))
      : 0,
    tags: normalizeTags(question.tags),
  };
}

function normalizeAnswer(answer: QaAnswer): QaAnswer {
  return {
    ...answer,
    body: answer.body.trim().slice(0, 4000),
    author: answer.author.trim().slice(0, 60) || "Anonymous",
  };
}

function normalizeStore(value: unknown): QaStore {
  if (!isRecord(value)) return { questions: [], answers: {}, votes: [] };

  const questions: QaQuestion[] = [];
  const questionIds = new Set<string>();

  if (Array.isArray(value.questions)) {
    for (const entry of value.questions) {
      if (!isQuestion(entry) || questionIds.has(entry.id)) continue;
      questionIds.add(entry.id);
      questions.push(normalizeQuestion(entry));
    }
  }

  const answers: Record<string, QaAnswer[]> = {};
  if (isRecord(value.answers)) {
    for (const [questionId, entries] of Object.entries(value.answers)) {
      if (!questionIds.has(questionId) || !Array.isArray(entries)) continue;
      answers[questionId] = entries
        .filter(isAnswer)
        .map(normalizeAnswer);
    }
  }

  const seenVotes = new Set<string>();
  const votes: string[] = [];
  if (Array.isArray(value.votes)) {
    for (const id of value.votes) {
      if (typeof id !== "string" || !questionIds.has(id)) continue;
      if (seenVotes.has(id)) continue;
      seenVotes.add(id);
      votes.push(id);
    }
  }

  return { questions, answers, votes };
}

function purgeLegacyStorage() {
  if (typeof window === "undefined") return;
  try {
    for (const key of LEGACY_STORAGE_KEYS) window.localStorage.removeItem(key);
  } catch {
    // Private mode or blocked storage: nothing to clean up.
  }
}

purgeLegacyStorage();

export function loadQaStore(): QaStore {
  if (typeof window === "undefined") {
    return { questions: [], answers: {}, votes: [] };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { questions: [], answers: {}, votes: [] };
    return normalizeStore(JSON.parse(raw));
  } catch {
    return { questions: [], answers: {}, votes: [] };
  }
}

function saveQaStore(store: QaStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Private mode: the UI still works for the current render.
  }
}

/** Stable snapshot for useSyncExternalStore. */
export function getQaSnapshot(): string {
  if (cachedSnapshot === null) cachedSnapshot = JSON.stringify(loadQaStore());
  return cachedSnapshot;
}

/** Server and first-hydration snapshot: no browser storage exists yet. */
export function getServerQaSnapshot(): string {
  return EMPTY_SNAPSHOT;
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

function publishQaChange(): void {
  if (typeof window === "undefined") return;
  cachedSnapshot = null;
  window.dispatchEvent(new Event(QA_STORAGE_CHANGE));
}

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function addQaQuestion(input: {
  title: string;
  body: string;
  tags: string[];
  author: string;
}): QaQuestion {
  const store = loadQaStore();
  const question: QaQuestion = {
    id: makeId("q"),
    title: input.title.trim().slice(0, 140),
    body: input.body.trim().slice(0, 4000),
    tags: normalizeTags(input.tags),
    author: input.author.trim().slice(0, 60) || "Anonymous",
    votes: 0,
    views: 0,
    createdAt: Date.now(),
  };

  store.questions.unshift(question);
  saveQaStore(store);
  publishQaChange();
  return question;
}

export function addQaAnswer(
  questionId: string,
  input: { body: string; author: string },
): QaAnswer | null {
  const store = loadQaStore();
  if (!store.questions.some((question) => question.id === questionId)) {
    return null;
  }

  const answer: QaAnswer = {
    id: makeId("a"),
    body: input.body.trim().slice(0, 4000),
    author: input.author.trim().slice(0, 60) || "Anonymous",
    createdAt: Date.now(),
  };

  store.answers[questionId] = [...(store.answers[questionId] ?? []), answer];
  saveQaStore(store);
  publishQaChange();
  return answer;
}

export function toggleQaVote(questionId: string): boolean {
  const store = loadQaStore();
  const question = store.questions.find((item) => item.id === questionId);
  if (!question) return false;

  const hasVoted = store.votes.includes(questionId);
  if (hasVoted) {
    store.votes = store.votes.filter((id) => id !== questionId);
    question.votes = Math.max(0, question.votes - 1);
  } else {
    store.votes.push(questionId);
    question.votes += 1;
  }

  saveQaStore(store);
  publishQaChange();
  return !hasVoted;
}

export function recordQaView(questionId: string): void {
  const store = loadQaStore();
  const question = store.questions.find((item) => item.id === questionId);
  if (!question) return;

  question.views += 1;
  saveQaStore(store);
  publishQaChange();
}

export function answerCount(store: QaStore, questionId: string): number {
  return store.answers[questionId]?.length ?? 0;
}

export function sanitizeTags(value: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const part of value.split(",")) {
    const tag = part.trim().replace(/^#/, "").replace(/\s+/g, " ");
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag.slice(0, 24));
    if (tags.length === 4) break;
  }

  return tags;
}
