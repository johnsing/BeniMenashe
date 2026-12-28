// lib/hebcal.ts — Jewish calendar events from the Hebcal API
// Source: https://www.hebcal.com/hebcal

import {
  DEFAULT_CALENDAR_LOCATION,
  type CalendarLocation,
} from "@/lib/calendarLocation";

export interface CalendarEvent {
  id: string;
  /** YYYY-MM-DD in the calendar location's timezone */
  date: string;
  /** HH:MM in the calendar location's timezone, or null for all-day events */
  time: string | null;
  title: string;
  hebrew: string | null;
  category: string;
  subcat: string | null;
  memo: string | null;
}

export interface CalendarYear {
  title: string;
  location: {
    title: string;
    tzid: string;
    latitude: number | null;
    longitude: number | null;
  };
  events: CalendarEvent[];
}

interface HebcalItem {
  date?: string;
  title?: string;
  hebrew?: string;
  category?: string;
  subcat?: string;
  memo?: string;
}

interface HebcalResponse {
  title?: string;
  location?: {
    title?: string;
    tzid?: string;
    latitude?: unknown;
    longitude?: unknown;
  };
  items?: HebcalItem[];
}

function coordinate(value: unknown, limit: number): number | null {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -limit &&
    value <= limit
    ? value
    : null;
}

function buildUrl(year: number, location: CalendarLocation) {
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
    geonameid: String(location.id),
    M: "on",
    s: "on",
  });

  return `https://www.hebcal.com/hebcal?${params.toString()}`;
}

function cleanTitle(title: string) {
  return title
    .replace(/^Candle lighting:.*$/i, "Candle lighting")
    .replace(/^Havdalah:.*$/i, "Havdalah");
}

function normalizeItems(items: HebcalItem[]): CalendarEvent[] {
  return items
    .map((item, index): CalendarEvent | null => {
      const rawDate = item.date ?? "";
      const date = rawDate.slice(0, 10);
      if (!date || !item.title) return null;

      return {
        id: `${rawDate}-${item.category ?? "event"}-${index}`,
        date,
        time: rawDate.includes("T") ? rawDate.slice(11, 16) : null,
        title: cleanTitle(item.title),
        hebrew: item.hebrew ?? null,
        category: item.category ?? "event",
        subcat: item.subcat ?? null,
        memo: item.memo ?? null,
      };
    })
    .filter((event): event is CalendarEvent => event !== null)
    .sort((a, b) => {
      const left = `${a.date} ${a.time ?? "00:00"}`;
      const right = `${b.date} ${b.time ?? "00:00"}`;
      return left.localeCompare(right);
    });
}

/** Fetch one Gregorian year of holidays, parashot and Shabbat times. */
export async function getCalendarYear(
  year: number,
  location: CalendarLocation = DEFAULT_CALENDAR_LOCATION,
): Promise<CalendarYear | null> {
  try {
    const res = await fetch(buildUrl(year, location), {
      next: { revalidate: 21600 },
    });
    if (!res.ok) return null;

    const data = (await res.json()) as HebcalResponse;
    if (!data.items) return null;

    return {
      title: data.title ?? `Hebcal ${year}`,
      location: {
        title: data.location?.title ?? location.name,
        tzid: data.location?.tzid ?? location.tzid,
        latitude: coordinate(data.location?.latitude, 90),
        longitude: coordinate(data.location?.longitude, 180),
      },
      events: normalizeItems(data.items),
    };
  } catch {
    return null;
  }
}

/** Today as YYYY-MM-DD in the calendar's timezone. */
export function todayInCalendarZone(
  tzid = DEFAULT_CALENDAR_LOCATION.tzid,
): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tzid,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Shift a YYYY-MM key by a number of months. */
export function shiftMonth(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
    2,
    "0",
  )}`;
}
