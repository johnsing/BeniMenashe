"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  isUuid,
  type QaAnswer,
  type QaQuestion,
} from "@/lib/qa";

type QaQuestionRow = {
  id: string;
  title: string;
  body: string;
  author: string;
  tags: string[] | null;
  answer_count: number | null;
  vote_count: number | null;
  view_count: number | null;
  created_at: string;
};

type QaAnswerRow = {
  id: string;
  author: string;
  body: string;
  created_at: string;
};

export type QaAnswersStatus = "loading" | "ready" | "error";

export type QaSnapshot = {
  status: "loading" | "ready" | "error";
  questions: QaQuestion[];
  votedQuestionIds: string[];
  votingIds: string[];
  answersByQuestion: Record<string, QaAnswer[]>;
  answersStatus: Record<string, QaAnswersStatus>;
  error: string | null;
};

export type AddQaQuestionResult =
  | { ok: true; question: QaQuestion }
  | { ok: false; reason: "invalid" | "error" };

export type AddQaAnswerResult =
  | { ok: true; answer: QaAnswer }
  | { ok: false; reason: "invalid" | "error" };

export type ToggleQaVoteResult =
  | { ok: true; voted: boolean }
  | { ok: false; reason: "busy" | "error" };

const QUESTION_COLUMNS =
  "id, title, body, author, tags, answer_count, vote_count, view_count, created_at";
const ANSWER_COLUMNS = "id, author, body, created_at";
const VOTER_KEY_STORAGE = "n-menashe:qa:voter-key";

const SERVER_SNAPSHOT: QaSnapshot = {
  status: "loading",
  questions: [],
  votedQuestionIds: [],
  votingIds: [],
  answersByQuestion: {},
  answersStatus: {},
  error: null,
};

let snapshot: QaSnapshot = SERVER_SNAPSHOT;
let loaded = false;
let loadPromise: Promise<void> | null = null;
let cachedVoterKey: string | null = null;
const answerPromises = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();

function errorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return String(error);
}

function makeVoterKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `qa-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function getVoterKey(): string {
  if (cachedVoterKey) return cachedVoterKey;

  try {
    const existing = window.localStorage.getItem(VOTER_KEY_STORAGE)?.trim();
    if (existing && existing.length >= 8 && existing.length <= 100) {
      cachedVoterKey = existing;
      return existing;
    }

    const generated = makeVoterKey();
    window.localStorage.setItem(VOTER_KEY_STORAGE, generated);
    cachedVoterKey = generated;
    return generated;
  } catch {
    cachedVoterKey = makeVoterKey();
    return cachedVoterKey;
  }
}

function mapQuestionRow(row: QaQuestionRow): QaQuestion {
  const createdAt = Date.parse(row.created_at);

  return {
    id: row.id,
    title: row.title,
    body: row.body,
    author: row.author || "Anonymous",
    tags: Array.isArray(row.tags) ? row.tags : [],
    votes: row.vote_count ?? 0,
    views: row.view_count ?? 0,
    answerCount: row.answer_count ?? 0,
    createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
  };
}

function mapAnswerRow(row: QaAnswerRow): QaAnswer {
  const createdAt = Date.parse(row.created_at);

  return {
    id: row.id,
    author: row.author || "Anonymous",
    body: row.body,
    createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
  };
}

function emit(next: QaSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

function subscribeToQa(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getQaSnapshot(): QaSnapshot {
  return snapshot;
}

function getServerQaSnapshot(): QaSnapshot {
  return SERVER_SNAPSHOT;
}

export function loadQa(force = false): Promise<void> {
  if (loaded && !force) return Promise.resolve();
  if (loadPromise) return loadPromise;

  if (!loaded || snapshot.questions.length === 0) {
    emit({ ...snapshot, status: "loading", error: null });
  }

  loadPromise = (async () => {
    try {
      const supabase = createClient();
      const [questionsResult, votesResult] = await Promise.all([
        supabase
          .from("qa_questions")
          .select(QUESTION_COLUMNS)
          .order("created_at", { ascending: false }),
        supabase.rpc("qa_my_votes", { p_voter_key: getVoterKey() }),
      ]);

      if (questionsResult.error) throw questionsResult.error;
      if (votesResult.error) throw votesResult.error;

      const questions = ((questionsResult.data ?? []) as QaQuestionRow[]).map(
        mapQuestionRow,
      );
      const votedQuestionIds = Array.isArray(votesResult.data)
        ? (votesResult.data as string[])
        : [];

      loaded = true;
      emit({
        ...snapshot,
        status: "ready",
        questions,
        votedQuestionIds,
        error: null,
      });
    } catch (error) {
      console.error("Failed to load Q&A", error);
      emit({ ...snapshot, status: "error", error: errorMessage(error) });
    } finally {
      loadPromise = null;
    }
  })();

  return loadPromise;
}

export function refreshQa(): Promise<void> {
  return loadQa(true);
}

export function useQa(): QaSnapshot {
  const current = useSyncExternalStore(
    subscribeToQa,
    getQaSnapshot,
    getServerQaSnapshot,
  );

  useEffect(() => {
    void loadQa();
  }, []);

  return current;
}

export function loadQaAnswers(
  questionId: string,
  force = false,
): Promise<void> {
  if (!isUuid(questionId)) return Promise.resolve();

  const inFlight = answerPromises.get(questionId);
  if (inFlight) return inFlight;

  if (!force && snapshot.answersStatus[questionId] === "ready") {
    return Promise.resolve();
  }

  emit({
    ...snapshot,
    answersStatus: { ...snapshot.answersStatus, [questionId]: "loading" },
  });

  const promise = (async () => {
    try {
      const { data, error } = await createClient()
        .from("qa_answers")
        .select(ANSWER_COLUMNS)
        .eq("question_id", questionId)
        .order("created_at", { ascending: true });

      if (error) throw error;

      // Merge with anything already in memory so a response that started
      // before a locally posted answer cannot hide that answer.
      const answers = new Map<string, QaAnswer>();
      for (const answer of [
        ...((data ?? []) as QaAnswerRow[]).map(mapAnswerRow),
        ...(snapshot.answersByQuestion[questionId] ?? []),
      ]) {
        answers.set(answer.id, answer);
      }

      emit({
        ...snapshot,
        answersByQuestion: {
          ...snapshot.answersByQuestion,
          [questionId]: [...answers.values()].sort(
            (a, b) => a.createdAt - b.createdAt,
          ),
        },
        answersStatus: {
          ...snapshot.answersStatus,
          [questionId]: "ready",
        },
      });
    } catch (error) {
      console.error("Failed to load answers", error);
      emit({
        ...snapshot,
        answersStatus: {
          ...snapshot.answersStatus,
          [questionId]: "error",
        },
      });
    } finally {
      answerPromises.delete(questionId);
    }
  })();

  answerPromises.set(questionId, promise);
  return promise;
}

export async function addQaQuestion(input: {
  title: string;
  body: string;
  tags: string[];
  author: string;
}): Promise<AddQaQuestionResult> {
  const title = input.title.trim();
  const body = input.body.trim();
  const author = input.author.trim() || "Anonymous";
  const tags = input.tags
    .map((tag) => tag.trim().replace(/^#/, "").slice(0, 24))
    .filter(Boolean)
    .slice(0, 4);

  if (
    title.length < 8 ||
    title.length > 140 ||
    body.length < 20 ||
    body.length > 4000 ||
    author.length > 60
  ) {
    return { ok: false, reason: "invalid" };
  }

  try {
    const { data, error } = await createClient()
      .from("qa_questions")
      .insert({ title, body, author, tags })
      .select(QUESTION_COLUMNS)
      .single();

    if (error) {
      console.error("Failed to add question", error);
      return { ok: false, reason: "error" };
    }

    const question = mapQuestionRow(data as QaQuestionRow);
    loaded = true;
    emit({
      ...snapshot,
      status: "ready",
      questions: [
        question,
        ...snapshot.questions.filter((item) => item.id !== question.id),
      ],
      error: null,
    });

    return { ok: true, question };
  } catch (error) {
    console.error("Failed to add question", error);
    return { ok: false, reason: "error" };
  }
}

export async function addQaAnswer(
  questionId: string,
  input: { body: string; author: string },
): Promise<AddQaAnswerResult> {
  const body = input.body.trim();
  const author = input.author.trim() || "Anonymous";

  if (
    !isUuid(questionId) ||
    body.length < 2 ||
    body.length > 4000 ||
    author.length > 60
  ) {
    return { ok: false, reason: "invalid" };
  }

  try {
    const { data, error } = await createClient()
      .from("qa_answers")
      .insert({ question_id: questionId, author, body })
      .select(ANSWER_COLUMNS)
      .single();

    if (error) {
      console.error("Failed to add answer", error);
      return { ok: false, reason: "error" };
    }

    const answer = mapAnswerRow(data as QaAnswerRow);
    const existingAnswers = snapshot.answersByQuestion[questionId] ?? [];
    const previousStatus = snapshot.answersStatus[questionId];

    emit({
      ...snapshot,
      questions: snapshot.questions.map((question) =>
        question.id === questionId
          ? { ...question, answerCount: question.answerCount + 1 }
          : question,
      ),
      answersByQuestion: {
        ...snapshot.answersByQuestion,
        [questionId]: [...existingAnswers, answer],
      },
      answersStatus: {
        ...snapshot.answersStatus,
        [questionId]: "ready",
      },
    });

    if (previousStatus === "error") {
      // The earlier answers could not be loaded; fetch the full list now that
      // the connection is working again.
      void loadQaAnswers(questionId, true);
    }

    return { ok: true, answer };
  } catch (error) {
    console.error("Failed to add answer", error);
    return { ok: false, reason: "error" };
  }
}

export async function toggleQaVote(
  questionId: string,
): Promise<ToggleQaVoteResult> {
  if (!isUuid(questionId)) return { ok: false, reason: "error" };
  if (snapshot.votingIds.includes(questionId)) {
    return { ok: false, reason: "busy" };
  }

  emit({ ...snapshot, votingIds: [...snapshot.votingIds, questionId] });

  try {
    const { data, error } = await createClient().rpc("toggle_qa_vote", {
      p_question_id: questionId,
      p_voter_key: getVoterKey(),
    });

    if (error || typeof data !== "boolean") {
      if (error) console.error("Failed to toggle vote", error);
      emit({
        ...snapshot,
        votingIds: snapshot.votingIds.filter((id) => id !== questionId),
      });
      return { ok: false, reason: "error" };
    }

    const voted = data;
    const wasVoted = snapshot.votedQuestionIds.includes(questionId);
    const delta = voted === wasVoted ? 0 : voted ? 1 : -1;

    emit({
      ...snapshot,
      votedQuestionIds: voted
        ? [...new Set([...snapshot.votedQuestionIds, questionId])]
        : snapshot.votedQuestionIds.filter((id) => id !== questionId),
      votingIds: snapshot.votingIds.filter((id) => id !== questionId),
      questions: snapshot.questions.map((question) =>
        question.id === questionId
          ? { ...question, votes: Math.max(0, question.votes + delta) }
          : question,
      ),
    });

    return { ok: true, voted };
  } catch (error) {
    console.error("Failed to toggle vote", error);
    emit({
      ...snapshot,
      votingIds: snapshot.votingIds.filter((id) => id !== questionId),
    });
    return { ok: false, reason: "error" };
  }
}

export async function recordQaView(questionId: string): Promise<void> {
  if (!isUuid(questionId)) return;

  try {
    const { data, error } = await createClient().rpc("record_qa_view", {
      p_question_id: questionId,
    });

    if (error) {
      console.error("Failed to record view", error);
      return;
    }

    if (typeof data === "number") {
      emit({
        ...snapshot,
        questions: snapshot.questions.map((question) =>
          question.id === questionId
            ? { ...question, views: data }
            : question,
        ),
      });
    }
  } catch (error) {
    console.error("Failed to record view", error);
  }
}
