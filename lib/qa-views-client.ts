const MAX_IDS = 200;

function normalizeCounts(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const counts: Record<string, number> = {};
  for (const [questionId, count] of Object.entries(value)) {
    const numeric = Number(count);
    if (Number.isFinite(numeric) && numeric >= 0) {
      counts[questionId] = Math.floor(numeric);
    }
  }
  return counts;
}

/** Returns null when the request fails so callers can keep local fallbacks. */
export async function fetchQaViewCounts(
  questionIds: readonly string[],
): Promise<Record<string, number> | null> {
  const ids = [...new Set(questionIds)].filter(Boolean).slice(0, MAX_IDS);
  if (ids.length === 0) return {};

  try {
    const params = new URLSearchParams({ ids: ids.join(",") });
    const response = await fetch(`/api/qa/views?${params.toString()}`, {
      cache: "no-store",
    });
    if (!response.ok) return null;

    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || !("counts" in data)) return null;

    return normalizeCounts((data as { counts?: unknown }).counts);
  } catch {
    return null;
  }
}

/** Records one unique view and returns the latest server count. */
export async function recordQaView(
  questionId: string,
): Promise<number | null> {
  try {
    const response = await fetch("/api/qa/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId }),
      keepalive: true,
    });
    if (!response.ok) return null;

    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || !("count" in data)) return null;

    const count = Number((data as { count?: unknown }).count);
    return Number.isFinite(count) && count >= 0 ? Math.floor(count) : null;
  } catch {
    return null;
  }
}
