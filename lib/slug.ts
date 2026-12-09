import { randomUUID } from "node:crypto";

export function slugify(value: string) {
  const base = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return `${base || "post"}-${randomUUID().slice(0, 8)}`;
}

export function normalizeTag(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 24);
}
