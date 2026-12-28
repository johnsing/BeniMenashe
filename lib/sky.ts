// lib/sky.ts — local sun & moon calculations for the calendar sky tracker
// Uses Astronomy Engine (MIT) to avoid third-party API calls.

import {
  Body,
  Equator,
  Horizon,
  Illumination,
  MoonPhase,
  Observer,
  SearchHourAngle,
  SearchMoonPhase,
  SearchRiseSet,
} from "astronomy-engine";

/** Number of altitude samples drawn across the selected local day. */
export const SKY_CURVE_SAMPLES = 49;

/** Altitude range mapped by the sky chart, in degrees. */
export const SKY_ALTITUDE_MIN = -90;
export const SKY_ALTITUDE_MAX = 90;

export type MoonPhaseKey =
  | "newMoon"
  | "waxingCrescent"
  | "firstQuarter"
  | "waxingGibbous"
  | "fullMoon"
  | "waningGibbous"
  | "lastQuarter"
  | "waningCrescent";

export interface SkyDayData {
  date: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  startMs: number;
  endMs: number;
  middayMs: number;
  sun: {
    riseMs: number | null;
    setMs: number | null;
    noonMs: number | null;
    dayLengthMinutes: number | null;
    alwaysUp: boolean;
    alwaysDown: boolean;
    curve: number[];
  };
  moon: {
    riseMs: number | null;
    setMs: number | null;
    alwaysUp: boolean;
    alwaysDown: boolean;
    curve: number[];
  };
}

export interface SkyInstant {
  atMs: number;
  sun: {
    altitude: number;
    azimuth: number;
    isUp: boolean;
  };
  moon: {
    altitude: number;
    azimuth: number;
    isUp: boolean;
    elongation: number;
    illumination: number;
    phaseKey: MoonPhaseKey;
  };
  nextNewMoonMs: number | null;
  nextFullMoonMs: number | null;
}

interface DateParts {
  year: number;
  month: number;
  day: number;
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDateKey(dateKey: string): DateParts | null {
  const match = DATE_PATTERN.exec(dateKey);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

function shiftDateParts(parts: DateParts, deltaDays: number): DateParts {
  const date = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + deltaDays),
  );
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

interface ZonedParts extends DateParts {
  hour: number;
  minute: number;
  second: number;
}

/** Wall-clock parts for an instant in an IANA timezone. */
function zonedPartsAt(instantMs: number, timeZone: string): ZonedParts {
  const utcSecond = Math.floor(instantMs / 1000) * 1000;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(utcSecond));

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

/** Milliseconds east of UTC for a given instant and IANA timezone. */
function timeZoneOffsetMs(instantMs: number, timeZone: string): number {
  const utcSecond = Math.floor(instantMs / 1000) * 1000;
  const local = zonedPartsAt(utcSecond, timeZone);
  const asUtc = Date.UTC(
    local.year,
    local.month - 1,
    local.day,
    local.hour,
    local.minute,
    local.second,
  );

  return asUtc - utcSecond;
}

/**
 * Convert a wall-clock date/time in an IANA timezone to a UTC timestamp.
 * Handles DST transitions: nonexistent midnight times resolve to the first
 * instant of that local date, and ambiguous times resolve to the earlier one.
 */
function zonedWallTimeToUtc(
  parts: DateParts,
  hour: number,
  minute: number,
  timeZone: string,
): number {
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, hour, minute);
  const offsets = new Set([
    timeZoneOffsetMs(wall - 86_400_000, timeZone),
    timeZoneOffsetMs(wall, timeZone),
    timeZoneOffsetMs(wall + 86_400_000, timeZone),
  ]);

  let exact: number | null = null;
  let sameDate: number | null = null;

  for (const offset of offsets) {
    const candidate = wall - offset;
    const local = zonedPartsAt(candidate, timeZone);
    if (
      local.year !== parts.year ||
      local.month !== parts.month ||
      local.day !== parts.day
    ) {
      continue;
    }

    if (
      local.hour === hour &&
      local.minute === minute &&
      (exact === null || candidate < exact)
    ) {
      exact = candidate;
    }
    if (sameDate === null || candidate < sameDate) {
      sameDate = candidate;
    }
  }

  if (exact !== null) return exact;
  if (sameDate !== null) return sameDate;

  return wall - timeZoneOffsetMs(wall, timeZone);
}

function findRiseSet(
  body: Body,
  observer: Observer,
  direction: 1 | -1,
  startMs: number,
  endMs: number,
): number | null {
  const event = SearchRiseSet(
    body,
    observer,
    direction,
    new Date(startMs),
    1.25,
  );
  if (!event) return null;

  const ms = event.date.getTime();
  return ms >= startMs && ms < endMs ? ms : null;
}

function findUpperTransit(
  body: Body,
  observer: Observer,
  startMs: number,
  endMs: number,
): number | null {
  const event = SearchHourAngle(body, observer, 0, new Date(startMs));
  const ms = event.time.date.getTime();
  return ms >= startMs && ms < endMs ? ms : null;
}

function horizontalPosition(
  body: Body,
  atMs: number,
  observer: Observer,
): { altitude: number; azimuth: number } {
  const date = new Date(atMs);
  const equator = Equator(body, date, observer, true, true);
  const horizon = Horizon(date, observer, equator.ra, equator.dec, "normal");
  return { altitude: horizon.altitude, azimuth: horizon.azimuth };
}

function sampleAltitudeCurve(
  body: Body,
  observer: Observer,
  startMs: number,
  endMs: number,
): number[] {
  return Array.from({ length: SKY_CURVE_SAMPLES }, (_, index) => {
    const atMs = startMs + ((endMs - startMs) * index) / (SKY_CURVE_SAMPLES - 1);
    return horizontalPosition(body, atMs, observer).altitude;
  });
}

export function moonPhaseKeyFor(elongation: number): MoonPhaseKey {
  const angle = ((elongation % 360) + 360) % 360;

  if (angle < 22.5 || angle >= 337.5) return "newMoon";
  if (angle < 67.5) return "waxingCrescent";
  if (angle < 112.5) return "firstQuarter";
  if (angle < 157.5) return "waxingGibbous";
  if (angle < 202.5) return "fullMoon";
  if (angle < 247.5) return "waningGibbous";
  if (angle < 292.5) return "lastQuarter";
  return "waningCrescent";
}

/** Compute the selected local day's solar/lunar events and altitude curves. */
export function computeSkyDay(
  dateKey: string,
  latitude: number,
  longitude: number,
  timeZone: string,
): SkyDayData | null {
  const parts = parseDateKey(dateKey);
  if (!parts) return null;
  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  try {
    const observer = new Observer(latitude, longitude, 0);
    const nextParts = shiftDateParts(parts, 1);

    const startMs = zonedWallTimeToUtc(parts, 0, 0, timeZone);
    const endMs = zonedWallTimeToUtc(nextParts, 0, 0, timeZone);
    const middayMs = zonedWallTimeToUtc(parts, 12, 0, timeZone);
    if (endMs <= startMs) return null;

    const sunRiseMs = findRiseSet(Body.Sun, observer, 1, startMs, endMs);
    const sunSetMs = findRiseSet(Body.Sun, observer, -1, startMs, endMs);
    const sunNoonMs = findUpperTransit(Body.Sun, observer, startMs, endMs);

    const sunPolar = sunRiseMs === null && sunSetMs === null;
    const sunMiddayAltitude = sunPolar
      ? horizontalPosition(Body.Sun, middayMs, observer).altitude
      : 0;

    let dayLengthMinutes: number | null = null;
    if (sunRiseMs !== null && sunSetMs !== null && sunSetMs > sunRiseMs) {
      dayLengthMinutes = Math.round((sunSetMs - sunRiseMs) / 60_000);
    } else if (sunPolar) {
      // Polar day or polar night: the sun stays above/below the horizon.
      dayLengthMinutes = sunMiddayAltitude > 0 ? 1440 : 0;
    }

    const moonRiseMs = findRiseSet(Body.Moon, observer, 1, startMs, endMs);
    const moonSetMs = findRiseSet(Body.Moon, observer, -1, startMs, endMs);
    const moonGone = moonRiseMs === null && moonSetMs === null;
    const moonMiddayAltitude = moonGone
      ? horizontalPosition(Body.Moon, middayMs, observer).altitude
      : 0;

    return {
      date: dateKey,
      latitude,
      longitude,
      timeZone,
      startMs,
      endMs,
      middayMs,
      sun: {
        riseMs: sunRiseMs,
        setMs: sunSetMs,
        noonMs: sunNoonMs,
        dayLengthMinutes,
        alwaysUp: sunPolar && sunMiddayAltitude > 0,
        alwaysDown: sunPolar && sunMiddayAltitude <= 0,
        curve: sampleAltitudeCurve(Body.Sun, observer, startMs, endMs),
      },
      moon: {
        riseMs: moonRiseMs,
        setMs: moonSetMs,
        alwaysUp: moonGone && moonMiddayAltitude > 0,
        alwaysDown: moonGone && moonMiddayAltitude <= 0,
        curve: sampleAltitudeCurve(Body.Moon, observer, startMs, endMs),
      },
    };
  } catch {
    return null;
  }
}

/**
 * Compute positions and lunar phase at an instant for an already-computed day.
 * Next-phase searches begin at `phaseFromMs` (defaults to `atMs`).
 */
export function computeSkyInstant(
  day: SkyDayData,
  atMs: number,
  phaseFromMs = atMs,
): SkyInstant {
  const observer = new Observer(day.latitude, day.longitude, 0);
  const at = new Date(atMs);

  const sun = horizontalPosition(Body.Sun, atMs, observer);
  const moon = horizontalPosition(Body.Moon, atMs, observer);

  const elongation = ((MoonPhase(at) % 360) + 360) % 360;
  const illumination = Math.min(
    1,
    Math.max(0, Illumination(Body.Moon, at).phase_fraction),
  );

  const nextNew = SearchMoonPhase(0, new Date(phaseFromMs), 40);
  const nextFull = SearchMoonPhase(180, new Date(phaseFromMs), 40);

  return {
    atMs,
    sun: { ...sun, isUp: sun.altitude > 0 },
    moon: {
      ...moon,
      isUp: moon.altitude > 0,
      elongation,
      illumination,
      phaseKey: moonPhaseKeyFor(elongation),
    },
    nextNewMoonMs: nextNew ? nextNew.date.getTime() : null,
    nextFullMoonMs: nextFull ? nextFull.date.getTime() : null,
  };
}
