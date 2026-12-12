// lib/calendarLocation.ts — selected calendar city, persisted in a cookie

export const CALENDAR_LOCATION_COOKIE = "nm_calendar_location";

export interface CalendarLocation {
  id: number;
  name: string;
  tzid: string;
}

export const DEFAULT_CALENDAR_LOCATION: CalendarLocation = {
  id: 3448439,
  name: "São Paulo, Brazil",
  tzid: "America/Sao_Paulo",
};

/** Cities shown before the visitor searches for their own. */
export const POPULAR_CALENDAR_LOCATIONS: CalendarLocation[] = [
  { id: 1279186, name: "Aizawl, Mizoram, India", tzid: "Asia/Kolkata" },
  { id: 1269771, name: "Imphal, Manipur, India", tzid: "Asia/Kolkata" },
  { id: 1273909, name: "Churāchāndpur, Manipur, India", tzid: "Asia/Kolkata" },
  { id: 281184, name: "Jerusalem, Israel", tzid: "Asia/Jerusalem" },
  { id: 293397, name: "Tel Aviv, Israel", tzid: "Asia/Jerusalem" },
  { id: 3448439, name: "São Paulo, Brazil", tzid: "America/Sao_Paulo" },
  { id: 5128581, name: "New York City, New York, USA", tzid: "America/New_York" },
  { id: 2643743, name: "London, England, UK", tzid: "Europe/London" },
  { id: 6167865, name: "Toronto, Ontario, Canada", tzid: "America/Toronto" },
  { id: 1275004, name: "Kolkata, West Bengal, India", tzid: "Asia/Kolkata" },
  { id: 1275339, name: "Mumbai, Maharashtra, India", tzid: "Asia/Kolkata" },
];

const TZID_PATTERN = /^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+$/;

export function isCalendarLocation(value: unknown): value is CalendarLocation {
  if (!value || typeof value !== "object") return false;

  const location = value as Record<string, unknown>;
  return (
    typeof location.id === "number" &&
    Number.isSafeInteger(location.id) &&
    location.id > 0 &&
    typeof location.name === "string" &&
    location.name.trim().length > 0 &&
    location.name.length <= 120 &&
    typeof location.tzid === "string" &&
    location.tzid.length <= 64 &&
    TZID_PATTERN.test(location.tzid)
  );
}

/** Decode the location cookie, falling back to São Paulo when absent/invalid. */
export function parseCalendarLocation(
  value: string | null | undefined,
): CalendarLocation {
  if (!value) return DEFAULT_CALENDAR_LOCATION;

  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(value));
    return isCalendarLocation(parsed) ? parsed : DEFAULT_CALENDAR_LOCATION;
  } catch {
    return DEFAULT_CALENDAR_LOCATION;
  }
}

export function serializeCalendarLocation(location: CalendarLocation): string {
  return encodeURIComponent(
    JSON.stringify({
      id: location.id,
      name: location.name,
      tzid: location.tzid,
    }),
  );
}
