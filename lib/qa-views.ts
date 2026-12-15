import "server-only";

import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { db } from "@/lib/db";

const MAX_QUESTION_ID_LENGTH = 120;
const MAX_QUERY_IDS = 200;
const HASH_SALT = process.env.QA_VIEW_SALT ?? "n-menashe:qa-views:v1";

function normalizeQuestionId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim();
  if (!id || id.length > MAX_QUESTION_ID_LENGTH) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return null;
  return id;
}

function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const forwardedIp = forwarded?.split(",")[0]?.trim();
  if (forwardedIp) return forwardedIp;

  return (
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("true-client-ip")?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "127.0.0.1"
  );
}

/** Stable viewer identity: account for signed-in users, IP for anonymous. */
export async function qaViewerKey(request: NextRequest): Promise<string> {
  const viewer = await getViewer();
  const identity = viewer
    ? `user:${viewer.id}`
    : `ip:${clientIp(request)}`;

  return createHash("sha256")
    .update(`${HASH_SALT}:${identity}`)
    .digest("hex");
}

export function recordQaView(questionId: string, viewerKey: string): number {
  const id = normalizeQuestionId(questionId);
  if (!id) return 0;

  db.prepare(
    `INSERT OR IGNORE INTO qa_views (question_id, viewer_key, created_at)
     VALUES (?, ?, ?)`,
  ).run(id, viewerKey, Date.now());

  const row = db
    .prepare("SELECT COUNT(*) AS count FROM qa_views WHERE question_id = ?")
    .get(id) as { count: number } | undefined;

  return Number(row?.count ?? 0);
}

export function getQaViewCounts(
  questionIds: readonly string[],
): Record<string, number> {
  const ids = [
    ...new Set(
      questionIds
        .map(normalizeQuestionId)
        .filter((id): id is string => id !== null),
    ),
  ].slice(0, MAX_QUERY_IDS);

  if (ids.length === 0) return {};

  const placeholders = ids.map(() => "?").join(", ");
  const rows = db
    .prepare(
      `SELECT question_id AS questionId, COUNT(*) AS count
       FROM qa_views
       WHERE question_id IN (${placeholders})
       GROUP BY question_id`,
    )
    .all(...ids) as Array<{ questionId: string; count: number }>;

  const counts: Record<string, number> = {};
  for (const row of rows) {
    counts[String(row.questionId)] = Number(row.count);
  }
  return counts;
}
