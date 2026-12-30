"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { FiAlertCircle, FiSun } from "react-icons/fi";
import { useLocale, useTranslations } from "next-intl";
import { intlLocale } from "@/lib/format";
import {
  SKY_ALTITUDE_MAX,
  SKY_ALTITUDE_MIN,
  computeSkyDay,
  computeSkyInstant,
  type SkyDayData,
} from "@/lib/sky";

interface CalendarSkyProps {
  /** Selected day as YYYY-MM-DD. */
  date: string;
  /** Today in the calendar location's timezone. */
  today: string;
  locationName: string;
  timeZone: string;
  latitude: number | null;
  longitude: number | null;
}

const CHART_INSET_X = 2;
const CHART_TOP = 8;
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

function formatEventDateTime(
  ms: number | null,
  locale: string,
  timeZone: string,
): string {
  if (ms === null) return "—";

  return new Intl.DateTimeFormat(intlLocale(locale), {
    ...timeFormatOptions(locale),
    timeZone,
    month: "short",
    day: "numeric",
    year: "numeric",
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

function formatAzimuth(azimuth: number): string {
  const normalized = ((azimuth % 360) + 360) % 360;
  return `${Math.round(normalized) % 360}°`;
}

function MoonDisc({
  elongation,
  southern,
}: {
  elongation: number;
  southern: boolean;
}) {
  const radians = (elongation * Math.PI) / 180;
  const illumination = (1 - Math.cos(radians)) / 2;
  const waxing = elongation < 180;
  const gibbous = illumination >= 0.5;
  // In the northern hemisphere a waxing moon is lit on its right side.
  const rightLit = southern ? !waxing : waxing;
  const outerSweep = rightLit ? 1 : 0;
  const terminatorSweep = rightLit === gibbous ? 1 : 0;
  const center = 22;
  const radius = 19;
  const terminatorRx = Math.max(
    0.01,
    Math.abs(Math.cos(radians)) * radius,
  );

  const litPath =
    illumination <= 0.001
      ? null
      : illumination >= 0.999
        ? null
        : `M ${center} ${center - radius} A ${radius} ${radius} 0 0 ${outerSweep} ${center} ${
            center + radius
          } A ${terminatorRx.toFixed(2)} ${radius} 0 0 ${terminatorSweep} ${center} ${
            center - radius
          } Z`;

  return (
    <svg
      className="cal-sky-moon-disc"
      viewBox="0 0 44 44"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx={center}
        cy={center}
        r={radius}
        className="cal-sky-moon-shadow"
      />
      {illumination >= 0.999 ? (
        <circle cx={center} cy={center} r={radius} className="cal-sky-moon-lit" />
      ) : (
        litPath && <path d={litPath} className="cal-sky-moon-lit" />
      )}
      <circle
        cx={center}
        cy={center}
        r={radius}
        className="cal-sky-moon-rim"
      />
    </svg>
  );
}

function useSkyModel({
  date,
  today,
  timeZone,
  latitude,
  longitude,
}: Omit<CalendarSkyProps, "locationName">) {
  const locale = useLocale();
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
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
  const phaseFromMs = dayData ? (isToday ? referenceMs : dayData.startMs) : 0;

  const instant = useMemo(() => {
    if (!dayData) return null;
    return computeSkyInstant(dayData, referenceMs, phaseFromMs);
  }, [dayData, phaseFromMs, referenceMs]);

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
      moonPath: curvePath(dayData.moon.curve),
      sunArea: curveArea(dayData.sun.curve),
      moonArea: curveArea(dayData.moon.curve),
      sunBand,
      refX: timeToX(instant.atMs, dayData),
      sunY: altitudeToY(instant.sun.altitude),
      moonY: altitudeToY(instant.moon.altitude),
    };
  }, [dayData, instant]);

  return {
    dateLabel: formatLongDate(date, locale),
    dayData,
    geometry,
    instant,
    isToday,
    liveNow,
    locale,
    uid,
  };
}

type CalendarSkyChartProps = Omit<CalendarSkyProps, "locationName">;

export function CalendarSkyChart({
  date,
  today,
  timeZone,
  latitude,
  longitude,
}: CalendarSkyChartProps) {
  const t = useTranslations("Social.calendar.sky");
  const {
    dateLabel,
    dayData,
    geometry,
    instant,
    isToday,
    liveNow,
    locale,
    uid,
  } = useSkyModel({ date, today, timeZone, latitude, longitude });

  if (!dayData || !instant || !geometry) return null;

  const referenceTime = formatClockTime(instant.atMs, locale, timeZone);
  const referenceLabel =
    liveNow !== null
      ? t("now", { time: referenceTime })
      : t("midday", { time: referenceTime });

  const axisTicks = [0, 0.25, 0.5, 0.75, 1].map((fraction, index) => {
    if (index === 4) return "24:00";
    const ms = dayData.startMs + (dayData.endMs - dayData.startMs) * fraction;
    return formatTickTime(ms, timeZone);
  });

  const sunFillId = `${uid}-sun-fill`;
  const moonFillId = `${uid}-moon-fill`;
  const dayFillId = `${uid}-day-fill`;
  const aboveClipId = `${uid}-above`;

  return (
    <div className="cal-sky-stage cal-hero-sky">
      <div className="cal-sky-stage-top">
        <div className="cal-sky-legend">
          <span>
            <i className="cal-sky-swatch is-sun" aria-hidden="true" />
            {t("sun.title")}
          </span>
          <span>
            <i className="cal-sky-swatch is-moon" aria-hidden="true" />
            {t("moon.title")}
          </span>
        </div>
        <span className={`cal-sky-ref${isToday ? " is-live" : ""}`}>
          {referenceLabel}
        </span>
      </div>

      <div className="cal-sky-plot" dir="ltr">
        <svg
          className="cal-sky-chart"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={t("chartLabel", { date: dateLabel })}
        >
          <defs>
            <linearGradient id={sunFillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f5c518" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#f5c518" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id={moonFillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#bfdbfe" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#bfdbfe" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id={dayFillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f6c453" stopOpacity="0.15" />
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
            <path d={geometry.moonArea} fill={`url(#${moonFillId})`} />
            <path d={geometry.sunArea} fill={`url(#${sunFillId})`} />
          </g>

          <line
            x1="0"
            x2="100"
            y1={CHART_HORIZON_Y}
            y2={CHART_HORIZON_Y}
            className="cal-sky-horizon-line"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={geometry.moonPath}
            className="cal-sky-moon-line"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={geometry.sunPath}
            className="cal-sky-sun-line"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={geometry.refX}
            x2={geometry.refX}
            y1="0"
            y2="100"
            className="cal-sky-now-line"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <span
          className="cal-sky-horizon-label"
          style={{ top: percent(CHART_HORIZON_Y) }}
          dir="auto"
        >
          {t("horizon")}
        </span>

        <span
          className={`cal-sky-marker is-sun${
            instant.sun.isUp ? "" : " is-below"
          }`}
          style={{
            left: percent(geometry.refX),
            top: percent(geometry.sunY),
          }}
          aria-hidden="true"
        />
        <span
          className={`cal-sky-marker is-moon${
            instant.moon.isUp ? "" : " is-below"
          }`}
          style={{
            left: percent(geometry.refX),
            top: percent(geometry.moonY),
          }}
          aria-hidden="true"
        />
      </div>

      <div className="cal-sky-axis" dir="ltr" aria-hidden="true">
        {axisTicks.map((label, index) => (
          <span key={index}>{label}</span>
        ))}
      </div>
    </div>
  );
}

export default function CalendarSky({
  date,
  today,
  locationName,
  timeZone,
  latitude,
  longitude,
}: CalendarSkyProps) {
  const t = useTranslations("Social.calendar.sky");
  const { dateLabel, dayData, instant, isToday, locale, uid } = useSkyModel({
    date,
    today,
    timeZone,
    latitude,
    longitude,
  });
  const headingId = `${uid}-title`;

  if (!dayData || !instant) {
    return (
      <section className="cal-sky" aria-labelledby={headingId}>
        <header className="cal-sky-head">
          <div className="cal-sky-head-copy">
            <p className="cal-kicker">{t("kicker")}</p>
            <h2 id={headingId}>{t("title")}</h2>
            <p className="cal-sky-sub">
              {t("subtitle", { date: dateLabel, location: locationName })}
            </p>
          </div>
        </header>
        <div className="cal-sky-unavailable" role="status">
          <FiAlertCircle aria-hidden="true" />
          <div>
            <h3>{t("unavailableTitle")}</h3>
            <p>{t("unavailableBody")}</p>
          </div>
        </div>
      </section>
    );
  }

  const formatRiseSet = (
    ms: number | null,
    alwaysUp: boolean,
    alwaysDown: boolean,
  ) => {
    if (ms !== null) {
      return (
        <span className="cal-sky-ltr" dir="ltr">
          {formatClockTime(ms, locale, timeZone)}
        </span>
      );
    }
    if (alwaysUp) return t("alwaysUp");
    if (alwaysDown) return t("alwaysDown");
    return "—";
  };

  const phaseName = t(`phases.${instant.moon.phaseKey}`);
  const illumination = new Intl.NumberFormat(intlLocale(locale), {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(instant.moon.illumination);

  const dayLengthMinutes = dayData.sun.dayLengthMinutes;
  const dayLengthLabel =
    dayLengthMinutes === null
      ? "—"
      : t("duration", {
          hours: Math.floor(dayLengthMinutes / 60),
          minutes: dayLengthMinutes % 60,
        });

  const sunStatus = instant.sun.isUp
    ? t("aboveHorizon")
    : t("belowHorizon");
  const moonStatus = instant.moon.isUp
    ? t("aboveHorizon")
    : t("belowHorizon");

  return (
    <section className="cal-sky" aria-labelledby={headingId}>
      <header className="cal-sky-head">
        <div className="cal-sky-head-copy">
          <p className="cal-kicker">{t("kicker")}</p>
          <h2 id={headingId}>{t("title")}</h2>
          <p className="cal-sky-sub">
            {t("subtitle", { date: dateLabel, location: locationName })}
          </p>
        </div>
        <span className={`cal-sky-mode${isToday ? " is-live" : ""}`}>
          {isToday && <span className="cal-sky-live-dot" aria-hidden="true" />}
          {isToday ? t("live") : t("selectedDay")}
        </span>
      </header>

      <div className="cal-sky-panels">
        <section className="cal-sky-panel" aria-labelledby={`${uid}-sun`}>
          <header className="cal-sky-panel-head">
            <span className="cal-sky-orb is-sun" aria-hidden="true">
              <FiSun />
            </span>
            <div className="cal-sky-panel-copy">
              <h3 id={`${uid}-sun`}>{t("sun.title")}</h3>
              <p>{t("sun.subtitle")}</p>
            </div>
            <span
              className={`cal-sky-status${instant.sun.isUp ? " is-up" : ""}`}
            >
              {sunStatus}
            </span>
          </header>

          <dl className="cal-sky-stats">
            <div className="cal-sky-stat">
              <dt>{t("fields.sunrise")}</dt>
              <dd>
                {formatRiseSet(
                  dayData.sun.riseMs,
                  dayData.sun.alwaysUp,
                  dayData.sun.alwaysDown,
                )}
              </dd>
            </div>
            <div className="cal-sky-stat">
              <dt>{t("fields.sunset")}</dt>
              <dd>
                {formatRiseSet(
                  dayData.sun.setMs,
                  dayData.sun.alwaysUp,
                  dayData.sun.alwaysDown,
                )}
              </dd>
            </div>
            <div className="cal-sky-stat">
              <dt>{t("fields.dayLength")}</dt>
              <dd>{dayLengthLabel}</dd>
            </div>
            <div className="cal-sky-stat">
              <dt>{t("fields.solarNoon")}</dt>
              <dd>
                <span className="cal-sky-ltr" dir="ltr">
                  {formatClockTime(dayData.sun.noonMs, locale, timeZone)}
                </span>
              </dd>
            </div>
            <div className="cal-sky-stat">
              <dt>{t("fields.altitude")}</dt>
              <dd>
                <span className="cal-sky-ltr" dir="ltr">
                  {formatAltitude(instant.sun.altitude)}
                </span>
              </dd>
            </div>
            <div className="cal-sky-stat">
              <dt>{t("fields.azimuth")}</dt>
              <dd>
                <span className="cal-sky-ltr" dir="ltr">
                  {formatAzimuth(instant.sun.azimuth)}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        <section className="cal-sky-panel" aria-labelledby={`${uid}-moon`}>
          <header className="cal-sky-panel-head">
            <span className="cal-sky-orb is-moon" aria-hidden="true">
              <MoonDisc
                elongation={instant.moon.elongation}
                southern={latitude !== null && latitude < 0}
              />
            </span>
            <div className="cal-sky-panel-copy">
              <h3 id={`${uid}-moon`}>{t("moon.title")}</h3>
              <p>{t("phaseMeta", { phase: phaseName, percent: illumination })}</p>
            </div>
            <span
              className={`cal-sky-status${instant.moon.isUp ? " is-up" : ""}`}
            >
              {moonStatus}
            </span>
          </header>

          <dl className="cal-sky-stats">
            <div className="cal-sky-stat">
              <dt>{t("fields.moonrise")}</dt>
              <dd>
                {formatRiseSet(
                  dayData.moon.riseMs,
                  dayData.moon.alwaysUp,
                  dayData.moon.alwaysDown,
                )}
              </dd>
            </div>
            <div className="cal-sky-stat">
              <dt>{t("fields.moonset")}</dt>
              <dd>
                {formatRiseSet(
                  dayData.moon.setMs,
                  dayData.moon.alwaysUp,
                  dayData.moon.alwaysDown,
                )}
              </dd>
            </div>
            <div className="cal-sky-stat">
              <dt>{t("fields.nextFullMoon")}</dt>
              <dd>
                {formatEventDateTime(
                  instant.nextFullMoonMs,
                  locale,
                  timeZone,
                )}
              </dd>
            </div>
            <div className="cal-sky-stat">
              <dt>{t("fields.nextNewMoon")}</dt>
              <dd>
                {formatEventDateTime(
                  instant.nextNewMoonMs,
                  locale,
                  timeZone,
                )}
              </dd>
            </div>
            <div className="cal-sky-stat">
              <dt>{t("fields.altitude")}</dt>
              <dd>
                <span className="cal-sky-ltr" dir="ltr">
                  {formatAltitude(instant.moon.altitude)}
                </span>
              </dd>
            </div>
            <div className="cal-sky-stat">
              <dt>{t("fields.azimuth")}</dt>
              <dd>
                <span className="cal-sky-ltr" dir="ltr">
                  {formatAzimuth(instant.moon.azimuth)}
                </span>
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </section>
  );
}
