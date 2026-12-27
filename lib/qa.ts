// lib/qa.ts — shared Q&A types and pure helpers

export type QaQuestion = {
  id: string;
  title: string;
  body: string;
  author: string;
  votes: number;
  views: number;
  answerCount: number;
  tags: string[];
  createdAt: number;
};

export type QaAnswer = {
  id: string;
  author: string;
  body: string;
  createdAt: number;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value.trim());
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
