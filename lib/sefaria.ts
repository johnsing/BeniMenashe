// lib/sefaria.ts — Sefaria API fetching and safe rendering
// Docs: https://www.sefaria.org/api/texts/Genesis.1?context=0&commentary=0

import { PARASHIYOT } from "@/content/parashat";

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

/** Today as YYYY-MM-DD in Jerusalem, where the weekly portion is read. */
function todayInJerusalem(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function getWeeklyParashaFromSefaria(
  day: string,
): Promise<WeeklyParasha | null> {
  const [year, month, date] = day.split("-");
  const params = new URLSearchParams({ year, month, day: date });

  try {
    const res = await fetch(
      `https://www.sefaria.org/api/calendars?${params.toString()}`,
      { next: { revalidate: 3600 } },
    );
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

interface HebcalParashaItem {
  date: string;
  title?: string;
  hebrew?: string;
  category?: string;
  leyning?: { torah?: string };
}

/** Turn a Hebcal Torah reading (e.g. "Genesis 47:28-50:26") into a ref. */
function hebcalReadingToRef(
  reading: string,
): { ref: string; range: string } | null {
  // Special-Shabbat readings can list an additional aliyah after a comma;
  // the first range is the weekly portion itself.
  const primary = reading.split(/[;,|]/)[0]?.trim();
  if (!primary) return null;

  const match = /^(.+?)\s+(\d+):(\d+)-(\d+):(\d+)$/.exec(primary);
  if (!match) return null;

  const [, book, chapter, verse, endChapter, endVerse] = match;
  return {
    ref: `${book}.${chapter}.${verse}-${endChapter}.${endVerse}`,
    range: `${book} ${chapter}:${verse}-${endChapter}:${endVerse}`,
  };
}

function weeklyParashaFromHebcalItem(
  item: HebcalParashaItem,
): WeeklyParasha | null {
  if (!item.title) return null;
  const name = item.title.replace(/^Parashat\s+/i, "").trim();
  if (!name) return null;

  // Prefer the local portion list so single portions keep our display range
  // and slug-friendly names; combined portions fall back to Hebcal's range.
  const local = PARASHIYOT.find(
    (portion) => portion.name.toLowerCase() === name.toLowerCase(),
  );
  if (local) {
    return {
      ref: local.ref,
      name: local.name,
      hebrew: local.hebrew,
      range: local.range,
    };
  }

  const reading = item.leyning?.torah
    ? hebcalReadingToRef(item.leyning.torah)
    : null;
  if (!reading) return null;

  const hebrew = (item.hebrew ?? "").replace(/^פרשת\s+/, "").trim();
  return {
    ref: reading.ref,
    name,
    hebrew: hebrew || name,
    range: reading.range,
  };
}

async function fetchHebcalParashot(year: number): Promise<HebcalParashaItem[]> {
  const params = new URLSearchParams({
    v: "1",
    cfg: "json",
    maj: "on",
    min: "on",
    mod: "on",
    nx: "on",
    year: String(year),
    month: "x",
    ss: "on",
    mf: "on",
    c: "on",
    geo: "geoname",
    geonameid: "281184",
    M: "on",
    s: "on",
    leyning: "on",
  });

  try {
    const res = await fetch(
      `https://www.hebcal.com/hebcal?${params.toString()}`,
      { next: { revalidate: 21600 } },
    );
    if (!res.ok) return [];

    const data = (await res.json()) as { items?: HebcalParashaItem[] };
    return (data.items ?? []).filter(
      (item): item is HebcalParashaItem & { date: string } =>
        item.category === "parashat" && typeof item.date === "string",
    );
  } catch {
    return [];
  }
}

/** Fallback when Sefaria's calendar is unavailable: ask Hebcal. */
async function getWeeklyParashaFromHebcal(
  day: string,
): Promise<WeeklyParasha | null> {
  const year = Number.parseInt(day.slice(0, 4), 10) || new Date().getUTCFullYear();

  for (const targetYear of [year, year + 1]) {
    const items = await fetchHebcalParashot(targetYear);
    const upcoming = items
      .filter((item) => item.date >= day)
      .sort((a, b) => a.date.localeCompare(b.date));

    for (const item of upcoming) {
      const weekly = weeklyParashaFromHebcalItem(item);
      if (weekly) return weekly;
    }
  }

  return null;
}

/** The parasha for the upcoming Shabbat, from Sefaria with a Hebcal fallback. */
export async function getWeeklyParasha(): Promise<WeeklyParasha | null> {
  const today = todayInJerusalem();
  const fromSefaria = await getWeeklyParashaFromSefaria(today);
  if (fromSefaria) return fromSefaria;

  return getWeeklyParashaFromHebcal(today);
}
