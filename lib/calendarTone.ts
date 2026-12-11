// lib/calendarTone.ts — shared event palette and labels for the calendar UI
import type { CalendarEvent } from "./hebcal";

export type CalendarTone =
  | "major"
  | "minor"
  | "fast"
  | "shabbat"
  | "rosh"
  | "parasha"
  | "quiet";

export function calendarTone(event: CalendarEvent): CalendarTone {
  if (event.category === "holiday") {
    if (event.subcat === "major") return "major";
    if (event.subcat === "fast") return "fast";
    if (event.subcat === "shabbat") return "shabbat";
    return "minor";
  }
  if (event.category === "roshchodesh") return "rosh";
  if (event.category === "parashat") return "parasha";
  if (event.category === "candles" || event.category === "havdalah") {
    return "shabbat";
  }
  return "quiet";
}

/** Translation key (under `Social.calendar.categories`) for an event. */
export function calendarCategoryKey(event: CalendarEvent): string {
  switch (event.category) {
    case "parashat":
      return "parasha";
    case "roshchodesh":
      return "roshchodesh";
    case "candles":
      return "candles";
    case "havdalah":
      return "havdalah";
    case "mevarchim":
      return "mevarchim";
    case "zmanim":
      return "zmanim";
    case "holiday":
      if (event.subcat === "fast") return "fast";
      if (event.subcat === "shabbat") return "shabbat";
      if (event.subcat === "modern") return "modern";
      return "holiday";
    default:
      return "event";
  }
}

/** Primary event title for the active locale. */
export function calendarDisplayTitle(
  event: CalendarEvent,
  locale: string,
): string {
  if (locale === "he" && event.hebrew) return event.hebrew;
  return event.title;
}

/** Secondary title shown next to the primary one, when available. */
export function calendarSecondaryTitle(
  event: CalendarEvent,
  locale: string,
): string | null {
  if (locale === "he") return event.title;
  return event.hebrew;
}

export function calendarShortLabel(
  event: CalendarEvent,
  locale: string,
): string {
  return calendarDisplayTitle(event, locale).replace(
    /^(Parashat|פרשת)\s+/i,
    "",
  );
}
