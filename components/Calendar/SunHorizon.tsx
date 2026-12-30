"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { intlLocale } from "@/lib/format";
import {
  SKY_ALTITUDE_MAX,
  SKY_ALTITUDE_MIN,
  computeSkyDay,
  computeSkyInstant,
  type SkyDayData,
} from "@/lib/sky";

interface SunHorizonProps {
  /** Selected day as YYYY-MM-DD. */
  date: string;
  /** Today in the calendar location's timezone. */
  today: string;
  timeZone: string;
  latitude: number | null;
  longitude: number | null;
}

const CHART_INSET_X = 2;
const CHART_TOP = 10;
const CHART_BOTTOM = 94;
const ALTITUDE_RANGE = SKY_ALTITUDE_MAX - SKY_ALTITUDE_MIN;
const CHART_HORIZON_Y = altitudeToY(0);

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function altitudeToY(altitude: number): number {
  const clamped = clamp(altitude, SKY_ALTITUDE_MIN, SKY_ALTITUDE_MAX);
  const fraction = (SKY_ALTITUDE_MAX - clamped) / ALTITUDE_RANGE;
  return CHART_TOP + fraction * (CHART_BOTTOM - CHART_TOP);
}

/** Keep inline percentages short so server HTML and browser CSSOM agree. */
function percent(value: number): string {
  return `${value.toFixed(4)}%`;
}

function timeToX(ms: number, day: SkyDayData): number {
  const fraction = clamp((ms - day.startMs) / (day.endMs - day.startMs), 0, 1);
  return CHART_INSET_X + fraction * (100 - CHART_INSET_X * 2);
}

function curvePointX(index: number, count: number): number {
  return CHART_INSET_X + (index / (count - 1)) * (100 - CHART_INSET_X * 2);
}

function curvePath(curve: readonly number[]): string {
  return curve
    .map((altitude, index) => {
      const x = curvePointX(index, curve.length).toFixed(2);
      const y = altitudeToY(altitude).toFixed(2);
      return `${index === 0 ? "M" : "L"}${x} ${y}`;
    })
    .join(" ");
}

function curveArea(curve: readonly number[]): string {
  const lastX = (100 - CHART_INSET_X).toFixed(2);
  return `${curvePath(curve)} L${lastX} ${CHART_HORIZON_Y.toFixed(
    2,
  )} L${CHART_INSET_X} ${CHART_HORIZON_Y.toFixed(2)} Z`;
}

function formatLongDate(dateKey: string, locale: string): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${dateKey}T12:00:00Z`));
}

function timeFormatOptions(locale: string): Intl.DateTimeFormatOptions {
  return locale === "he"
    ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
    : { hour: "numeric", minute: "2-digit", hourCycle: "h12" };
}

function formatClockTime(
  ms: number | null,
  locale: string,
  timeZone: string,
): string {
  if (ms === null) return "—";

  return new Intl.DateTimeFormat(intlLocale(locale), {
    ...timeFormatOptions(locale),
    timeZone,
  }).format(new Date(ms));
}

function formatTickTime(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(ms));
}

function formatAltitude(altitude: number): string {
  const value = Math.abs(altitude) < 0.05 ? 0 : altitude;
  return `${value.toFixed(1)}°`;
}

export default function SunHorizon({
  date,
  today,
  timeZone,
  latitude,
  longitude,
}: SunHorizonProps) {
  const t = useTranslations("Social.calendar.sky");
  const locale = useLocale();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const isToday = date === today;

  const [now, setNow] = useState<number | null>(null);
  const liveNow = isToday ? now : null;

  useEffect(() => {
    if (!isToday) return;

    const tick = () => setNow(Date.now());
    const start = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 30_000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [date, isToday]);

  const dayData = useMemo(() => {
    if (latitude === null || longitude === null) return null;
    return computeSkyDay(date, latitude, longitude, timeZone);
  }, [date, latitude, longitude, timeZone]);

  const referenceMs = dayData
    ? clamp(
        liveNow !== null ? liveNow : dayData.middayMs,
        dayData.startMs,
        dayData.endMs - 1,
      )
    : 0;

  const instant = useMemo(() => {
    if (!dayData) return null;
    return computeSkyInstant(dayData, referenceMs);
  }, [dayData, referenceMs]);

  const geometry = useMemo(() => {
    if (!dayData || !instant) return null;

    const sunBand =
      dayData.sun.riseMs !== null &&
      dayData.sun.setMs !== null &&
      dayData.sun.setMs > dayData.sun.riseMs
        ? {
            x: timeToX(dayData.sun.riseMs, dayData),
            width:
              timeToX(dayData.sun.setMs, dayData) -
              timeToX(dayData.sun.riseMs, dayData),
          }
        : dayData.sun.alwaysUp
          ? { x: CHART_INSET_X, width: 100 - CHART_INSET_X * 2 }
          : null;

    return {
      sunPath: curvePath(dayData.sun.curve),
      sunArea: curveArea(dayData.sun.curve),
      sunBand,
      refX: timeToX(instant.atMs, dayData),
      sunY: altitudeToY(instant.sun.altitude),
    };
  }, [dayData, instant]);

  if (!dayData || !instant || !geometry) return null;

  const dateLabel = formatLongDate(date, locale);
  const referenceTime = formatClockTime(instant.atMs, locale, timeZone);
  const referenceLabel =
    liveNow !== null
      ? t("now", { time: referenceTime })
      : t("midday", { time: referenceTime });
  const altitudeLabel = formatAltitude(instant.sun.altitude);

  const axisTicks = [0, 0.25, 0.5, 0.75, 1].map((fraction, index) => {
    if (index === 4) return "24:00";
    const ms = dayData.startMs + (dayData.endMs - dayData.startMs) * fraction;
    return formatTickTime(ms, timeZone);
  });

  const sunFillId = `${uid}-sun-fill`;
  const sunLineId = `${uid}-sun-line`;
  const dayFillId = `${uid}-day-fill`;
  const aboveClipId = `${uid}-above`;

  return (
    <div className="sun-horizon">
      <div className="sun-horizon-top">
        <span className="sun-horizon-legend">
          <span className="sun-horizon-legend-orb" aria-hidden="true" />
          {t("sun.title")}
          <span className="sun-horizon-alt" dir="ltr">
            {altitudeLabel}
          </span>
        </span>
        <span className={`sun-horizon-ref${isToday ? " is-live" : ""}`}>
          {referenceLabel}
        </span>
      </div>

      <div className="sun-horizon-plot" dir="ltr">
        <svg
          className="sun-horizon-chart"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={t("chartLabel", { date: dateLabel })}
        >
          <defs>
            <linearGradient id={sunFillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.03" />
            </linearGradient>
            <linearGradient
              id={sunLineId}
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="0"
              x2="100"
              y2="0"
            >
              <stop offset="0%" stopColor="#fb923c" />
              <stop offset="50%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#fb923c" />
            </linearGradient>
            <linearGradient id={dayFillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f6c453" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#f6c453" stopOpacity="0.02" />
            </linearGradient>
            <clipPath id={aboveClipId}>
              <rect x="0" y="0" width="100" height={CHART_HORIZON_Y} />
            </clipPath>
          </defs>

          {geometry.sunBand && (
            <rect
              x={geometry.sunBand.x}
              y="0"
              width={geometry.sunBand.width}
              height={CHART_HORIZON_Y}
              fill={`url(#${dayFillId})`}
            />
          )}

          <rect
            x="0"
            y={CHART_HORIZON_Y}
            width="100"
            height={100 - CHART_HORIZON_Y}
            fill="rgba(2, 6, 23, 0.3)"
          />

          <g clipPath={`url(#${aboveClipId})`}>
            <path d={geometry.sunArea} fill={`url(#${sunFillId})`} />
          </g>

          <line
            x1="0"
            x2="100"
            y1={CHART_HORIZON_Y}
            y2={CHART_HORIZON_Y}
            className="sun-horizon-horizon-line"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={geometry.sunPath}
            className="sun-horizon-sun-line"
            stroke={`url(#${sunLineId})`}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={geometry.refX}
            x2={geometry.refX}
            y1="0"
            y2="100"
            className="sun-horizon-now-line"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <span
          className="sun-horizon-horizon-label"
          style={{ top: percent(CHART_HORIZON_Y) }}
          dir="auto"
        >
          {t("horizon")}
        </span>

        <span
          className={`sun-horizon-marker${
            instant.sun.isUp ? "" : " is-below"
          }`}
          style={{
            left: percent(geometry.refX),
            top: percent(geometry.sunY),
          }}
          aria-hidden="true"
        >
          <span className="sun-horizon-rays" />
          <span className="sun-horizon-core" />
        </span>
      </div>

      <div className="sun-horizon-axis" dir="ltr" aria-hidden="true">
        {axisTicks.map((label, index) => (
          <span key={index}>{label}</span>
        ))}
      </div>
    </div>
  );
}
