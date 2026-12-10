// lib/sefaria.ts — Sefaria API fetching and safe rendering
// Docs: https://www.sefaria.org/api/texts/Genesis.1?context=0&commentary=0

export interface SefariaVerse {
  he: string;
  en: string;
}

export interface SefariaChapter {
  chapter: number;
  startVerse: number;
  verses: SefariaVerse[];
}

export interface SefariaText {
  ref: string;
  heRef: string;
  chapters: SefariaChapter[];
  versionTitle: string;
  heVersionTitle: string;
  license: string;
  heLicense: string;
}

const REVALIDATE = 86400;

// Sefaria responses contain small inline tags. Keep a tiny allowlist and
// discard footnotes so the bilingual reader stays clean.
const ALLOWED = /^<\/?(?:b|i|em|strong|small|sup|u|br)(?:\s[^>]*)?\/?>$/i;

export function sanitizeSefariaHtml(html: string): string {
  return html
    .replace(/\{[פס]\}/g, "")
    .replace(
      /<sup[^>]*class=["'][^"']*footnote-marker[^"']*["'][^>]*>[\s\S]*?<\/sup>/gi,
      "",
    )
    .replace(
      /<i[^>]*class=["'][^"']*footnote[^"']*["'][^>]*>[\s\S]*?<\/i>/gi,
      "",
    )
    .replace(
      /<span[^>]*class=["'][^"']*footnote[^"']*["'][^>]*>[\s\S]*?<\/span>/gi,
      "",
    )
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, (tag) => (ALLOWED.test(tag) ? tag : ""));
}

/** Sefaria text may be flat (one chapter) or nested by chapter (a range). */
function toChapterArrays(data: unknown): string[][] {
  if (typeof data === "string") return [[data]];
  if (!Array.isArray(data)) return [];

  const strings = data.filter(
    (item): item is string => typeof item === "string",
  );

  // A flat array is one chapter (e.g. Genesis.1); a nested array is a range.
  if (strings.length === data.length) return [strings];

  return data.map((item) => {
    if (typeof item === "string") return [item];
    if (Array.isArray(item)) {
      return item.filter((value): value is string => typeof value === "string");
    }
    return [];
  });
}

interface SefariaResponse {
  ref?: string;
  heRef?: string;
  he?: unknown;
  text?: unknown;
  error?: string;
  versionTitle?: string;
  heVersionTitle?: string;
  shortVersionTitle?: string;
  heShortVersionTitle?: string;
  license?: string;
  heLicense?: string;
}

/**
 * Fetch a chapter or range from Sefaria and return paired Hebrew/English
 * verses grouped by chapter. `startChapter`/`startVerse` describe where the
 * requested ref begins so verse numbers stay correct for partial ranges.
 */
export async function getSefariaText(
  ref: string,
  startChapter = 1,
  startVerse = 1,
): Promise<SefariaText | null> {
  const url = `https://www.sefaria.org/api/texts/${encodeURIComponent(
    ref,
  )}?context=0&commentary=0`;

  try {
    const res = await fetch(url, { next: { revalidate: REVALIDATE } });
    if (!res.ok) return null;

    const data = (await res.json()) as SefariaResponse;
    if (data.error) return null;

    const heChapters = toChapterArrays(data.he);
    const enChapters = toChapterArrays(data.text);
    const chapterCount = Math.max(heChapters.length, enChapters.length);
    if (chapterCount === 0) return null;

    const chapters: SefariaChapter[] = [];

    for (let i = 0; i < chapterCount; i += 1) {
      const he = heChapters[i] ?? [];
      const en = enChapters[i] ?? [];
      const verseCount = Math.max(he.length, en.length);
      if (verseCount === 0) continue;

      chapters.push({
        chapter: startChapter + i,
        startVerse: i === 0 ? startVerse : 1,
        verses: Array.from({ length: verseCount }, (_, j) => ({
          he: sanitizeSefariaHtml(he[j] ?? ""),
          en: sanitizeSefariaHtml(en[j] ?? ""),
        })),
      });
    }

    if (chapters.length === 0) return null;

    return {
      ref: data.ref ?? ref,
      heRef: data.heRef ?? ref,
      chapters,
      versionTitle:
        data.shortVersionTitle || data.versionTitle || "Sefaria translation",
      heVersionTitle:
        data.heShortVersionTitle || data.heVersionTitle || "Sefaria Hebrew",
      license: data.license ?? "",
      heLicense: data.heLicense ?? "",
    };
  } catch {
    return null;
  }
}

/** Pull the starting chapter and verse out of a Sefaria range ref. */
export function parseStart(ref: string): { chapter: number; verse: number } {
  const parts = ref.split(".");
  const chapter = Number.parseInt(parts[1] ?? "1", 10) || 1;
  const verse = Number.parseInt((parts[2] ?? "1").split("-")[0], 10) || 1;
  return { chapter, verse };
}

export interface WeeklyParasha {
  /** Sefaria ref, e.g. "Genesis.41.1-44.17" */
  ref: string;
  /** Transliterated name, e.g. "Miketz" */
  name: string;
  /** Hebrew name, e.g. "מקץ" */
  hebrew: string;
  /** Human-readable range, e.g. "Genesis 41:1-44:17" */
  range: string;
}

interface SefariaCalendarItem {
  title?: string | { en?: string; he?: string };
  displayValue?: { en?: string; he?: string };
  url?: string;
  ref?: string;
}

/** The parasha for the upcoming Shabbat, from Sefaria's calendar. */
export async function getWeeklyParasha(): Promise<WeeklyParasha | null> {
  try {
    const res = await fetch("https://www.sefaria.org/api/calendars", {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      calendar_items?: SefariaCalendarItem[];
    };

    const item = data.calendar_items?.find((entry) => {
      const title =
        typeof entry.title === "string" ? entry.title : entry.title?.en ?? "";
      return title.toLowerCase().includes("parashat");
    });

    if (!item?.url || !item.displayValue?.en) return null;

    return {
      ref: item.url,
      name: item.displayValue.en,
      hebrew: item.displayValue.he ?? "",
      range: item.ref ?? item.url,
    };
  } catch {
    return null;
  }
}
