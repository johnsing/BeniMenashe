// lib/zmanim.ts — halachic times (zmanim) from the Hebcal API
// Source: https://www.hebcal.com/zmanim

import type { CalendarLocation } from "@/lib/calendarLocation";

/** All zmanim shown on the Zmanim page, grouped separately below. */
export const ZMANIM_KEYS = [
  "chatzotNight",
  "alotHaShachar",
  "misheyakir",
  "misheyakirMachmir",
  "dawn",
  "sunrise",
  "sofZmanShma",
  "sofZmanShmaMGA",
  "sofZmanTfilla",
  "sofZmanTfillaMGA",
  "chatzot",
  "minchaGedola",
  "minchaKetana",
  "plagHaMincha",
  "sunset",
  "dusk",
  "beinHaShmashos",
  "tzeit7083deg",
  "tzeit85deg",
  "tzeit42min",
  "tzeit50min",
  "tzeit72min",
  "alosBaalHatanya",
  "sofZmanShmaBaalHatanya",
  "sofZmanTfilaBaalHatanya",
  "minchaGedolaBaalHatanya",
  "minchaKetanaBaalHatanya",
  "plagHaminchaBaalHatanya",
  "tzaisBaalHatanya",
] as const;

export type ZmanimKey = (typeof ZMANIM_KEYS)[number];

export type ZmanimTimes = Partial<Record<ZmanimKey, string>>;

export type ZmanimGroupId =
  | "night"
  | "morning"
  | "afternoon"
  | "nightfall"
  | "baalHatanya";

export interface ZmanimGroup {
  id: ZmanimGroupId;
  keys: readonly ZmanimKey[];
  /** Spans both columns on wide screens. */
  wide?: boolean;
}

/** Groups used by the Zmanim UI; each key appears exactly once. */
export const ZMANIM_GROUPS: readonly ZmanimGroup[] = [
  {
    id: "night",
    keys: [
      "chatzotNight",
      "alotHaShachar",
      "misheyakir",
      "misheyakirMachmir",
      "dawn",
    ],
  },
  {
    id: "morning",
    keys: [
      "sunrise",
      "sofZmanShma",
      "sofZmanShmaMGA",
      "sofZmanTfilla",
      "sofZmanTfillaMGA",
    ],
  },
  {
    id: "afternoon",
    keys: ["chatzot", "minchaGedola", "minchaKetana", "plagHaMincha"],
  },
  {
    id: "nightfall",
    keys: [
      "sunset",
      "dusk",
      "beinHaShmashos",
      "tzeit7083deg",
      "tzeit85deg",
      "tzeit42min",
      "tzeit50min",
      "tzeit72min",
    ],
  },
  {
    id: "baalHatanya",
    keys: [
      "alosBaalHatanya",
      "sofZmanShmaBaalHatanya",
      "sofZmanTfilaBaalHatanya",
      "minchaGedolaBaalHatanya",
      "minchaKetanaBaalHatanya",
      "plagHaminchaBaalHatanya",
      "tzaisBaalHatanya",
    ],
    wide: true,
  },
];

/** Headline times shown above the full list. */
export const ZMANIM_ESSENTIALS: readonly ZmanimKey[] = [
  "sunrise",
  "sofZmanShma",
  "sunset",
  "tzeit7083deg",
];

export interface ZmanimData {
  /** YYYY-MM-DD */
  date: string;
  location: {
    title: string;
    tzid: string;
    latitude: number | null;
    longitude: number | null;
  };
  times: ZmanimTimes;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isZmanimDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;

  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

const REVALIDATE = 86400;
const FETCH_ATTEMPTS = 2;
const FETCH_TIMEOUT_MS = 6_000;
const RETRY_AFTER_CAP_MS = 1_000;
const RETRYABLE_STATUSES = new Set([408, 425, 429, 500, 502, 503, 504]);

interface HebcalZmanimResponse {
  date?: unknown;
  location?: {
    title?: unknown;
    tzid?: unknown;
    latitude?: unknown;
    longitude?: unknown;
  };
  times?: unknown;
}

function coordinate(value: unknown, limit: number): number | null {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -limit &&
    value <= limit
    ? value
    : null;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retryDelay(res: Response | null, attempt: number): number {
  const retryAfter = res?.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.min(seconds * 1000, RETRY_AFTER_CAP_MS);
    }
    const date = Date.parse(retryAfter);
    if (!Number.isNaN(date)) {
      return Math.min(Math.max(0, date - Date.now()), RETRY_AFTER_CAP_MS);
    }
  }
  return 300 * 2 ** attempt;
}

/** Fetch JSON with one retry for rate limits and transient upstream errors. */
async function fetchZmanimJson(url: string): Promise<HebcalZmanimResponse | null> {
  for (let attempt = 0; attempt < FETCH_ATTEMPTS; attempt += 1) {
    let res: Response | null = null;
    try {
      res = await fetch(url, {
        next: { revalidate: REVALIDATE },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (res.ok) return (await res.json()) as HebcalZmanimResponse;
      if (!RETRYABLE_STATUSES.has(res.status)) return null;
    } catch {
      res = null;
    }

    if (attempt < FETCH_ATTEMPTS - 1) {
      await wait(retryDelay(res, attempt));
    }
  }

  return null;
}

/** Fetch halachic times for one date and city, keeping only the keys we show. */
export async function getZmanim(
  date: string,
  location: CalendarLocation,
): Promise<ZmanimData | null> {
  if (!isZmanimDate(date)) return null;

  const params = new URLSearchParams({
    cfg: "json",
    geonameid: String(location.id),
    date,
  });

  const data = await fetchZmanimJson(
    `https://www.hebcal.com/zmanim?${params.toString()}`,
  );
  if (!data || !data.times || typeof data.times !== "object") return null;

  const rawTimes = data.times as Record<string, unknown>;
  const times: ZmanimTimes = {};

  for (const key of ZMANIM_KEYS) {
    const value = rawTimes[key];
    if (typeof value === "string" && value.length > 0) {
      times[key] = value;
    }
  }

  if (Object.keys(times).length === 0) return null;

  return {
    date: isZmanimDate(data.date) ? data.date : date,
    location: {
      title:
        typeof data.location?.title === "string" && data.location.title
          ? data.location.title
          : location.name,
      tzid:
        typeof data.location?.tzid === "string" && data.location.tzid
          ? data.location.tzid
          : location.tzid,
      latitude: coordinate(data.location?.latitude, 90),
      longitude: coordinate(data.location?.longitude, 180),
    },
    times,
  };
}
