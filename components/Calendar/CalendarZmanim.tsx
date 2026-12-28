"use client";

import { useEffect, useId, useState } from "react";
import {
  FiAlertCircle,
  FiBookOpen,
  FiClock,
  FiInfo,
  FiMoon,
  FiRefreshCw,
  FiStar,
  FiSun,
  FiSunrise,
  FiSunset,
} from "react-icons/fi";
import { useLocale, useTranslations } from "next-intl";
import { intlLocale } from "@/lib/format";
import {
  ZMANIM_ESSENTIALS,
  ZMANIM_GROUPS,
  ZMANIM_KEYS,
  type ZmanimData,
  type ZmanimGroupId,
  type ZmanimKey,
} from "@/lib/zmanim";

interface CalendarZmanimProps {
  /** Selected day as YYYY-MM-DD. */
  date: string;
  /** Today in the calendar location's timezone. */
  today: string;
  /** Server-fetched zmanim for this date, when available. */
  initial: ZmanimData | null;
  locationId: number;
  locationName: string;
}

interface ZmanEntry {
  iso: string;
  ts: number;
  time: string;
}

function isZmanimData(value: unknown): value is ZmanimData {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;

  if (typeof data.date !== "string") return false;
  if (!data.location || typeof data.location !== "object") return false;
  if (!data.times || typeof data.times !== "object") return false;

  const location = data.location as Record<string, unknown>;
  if (typeof location.title !== "string" || typeof location.tzid !== "string") {
    return false;
  }

  return ZMANIM_KEYS.some(
    (key) =>
      typeof (data.times as Record<string, unknown>)[key] === "string",
  );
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

const ISO_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})$/;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** Format the wall-clock time carried by Hebcal's ISO timestamp. */
function formatZmanTime(iso: string, locale: string): string | null {
  const match = ISO_PATTERN.exec(iso);
  if (!match) return null;

  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (hour > 23 || minute > 59) return null;

  if (locale === "he") return `${pad2(hour)}:${pad2(minute)}`;

  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${pad2(minute)} ${period}`;
}

/** UTC offset such as "GMT-3", derived from the timestamp's offset. */
function timeZoneLabel(iso: string): string | null {
  const match = ISO_PATTERN.exec(iso);
  if (!match) return null;

  const offset = match[7];
  if (offset === "Z") return "GMT";

  const sign = offset.startsWith("-") ? "-" : "+";
  const hours = Number(offset.slice(1, 3));
  const minutes = Number(offset.slice(4, 6));
  if (hours === 0 && minutes === 0) return "GMT";

  return `GMT${sign}${hours}${minutes ? `:${pad2(minutes)}` : ""}`;
}

function GroupIcon({ id }: { id: ZmanimGroupId }) {
  switch (id) {
    case "night":
      return <FiMoon aria-hidden="true" />;
    case "morning":
      return <FiSunrise aria-hidden="true" />;
    case "afternoon":
      return <FiSun aria-hidden="true" />;
    case "nightfall":
      return <FiSunset aria-hidden="true" />;
    default:
      return <FiStar aria-hidden="true" />;
  }
}

function EssentialIcon({ zmanKey }: { zmanKey: ZmanimKey }) {
  switch (zmanKey) {
    case "sunrise":
      return <FiSunrise aria-hidden="true" />;
    case "sofZmanShma":
      return <FiBookOpen aria-hidden="true" />;
    case "sunset":
      return <FiSunset aria-hidden="true" />;
    default:
      return <FiMoon aria-hidden="true" />;
  }
}

export default function CalendarZmanim({
  date,
  today,
  initial,
  locationId,
  locationName,
}: CalendarZmanimProps) {
  const t = useTranslations("Social.calendar.zmanim");
  const locale = useLocale();
  const idPrefix = useId();
  const headingId = `${idPrefix}-title`;
  const requestKey = `${locationId}:${date}`;

  const [cache, setCache] = useState<Record<string, ZmanimData>>(() => {
    if (initial && initial.date === date) {
      return { [requestKey]: initial };
    }
    return {};
  });
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [expandedKey, setExpandedKey] = useState<ZmanimKey | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (cache[requestKey]) return;

    const controller = new AbortController();
    let active = true;

    fetch(`/api/zmanim?date=${encodeURIComponent(date)}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("zmanim request failed");
        const json: unknown = await res.json();
        if (!isZmanimData(json) || json.date !== date) {
          throw new Error("invalid zmanim response");
        }
        return json;
      })
      .then((fetched) => {
        if (!active) return;
        setCache((previous) => ({ ...previous, [requestKey]: fetched }));
      })
      .catch(() => {
        if (!active) return;
        setErrorKey(requestKey);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [cache, date, requestKey, retryTick]);

  const isToday = date === today;

  useEffect(() => {
    if (!isToday) return;

    const tick = () => setNow(Date.now());
    const start = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 30_000);

    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
    };
  }, [isToday, date]);

  const data = cache[requestKey] ?? null;
  const hasError = !data && errorKey === requestKey;
  const loading = !data && !hasError;

  const timeByKey = new Map<ZmanimKey, ZmanEntry>();
  if (data) {
    for (const key of ZMANIM_KEYS) {
      const iso = data.times[key];
      if (!iso) continue;

      const ts = Date.parse(iso);
      const time = formatZmanTime(iso, locale);
      if (!Number.isFinite(ts) || !time) continue;

      timeByKey.set(key, { iso, ts, time });
    }
  }

  let nextKey: ZmanimKey | null = null;
  if (isToday && now !== null) {
    let nextTs = Number.POSITIVE_INFINITY;
    for (const [key, entry] of timeByKey) {
      if (entry.ts > now && entry.ts < nextTs) {
        nextKey = key;
        nextTs = entry.ts;
      }
    }
  }

  let tzLabel: string | null = null;
  if (data) {
    for (const key of ZMANIM_KEYS) {
      const iso = data.times[key];
      if (iso) {
        tzLabel = timeZoneLabel(iso);
        break;
      }
    }
  }

  const dateLabel = formatLongDate(date, locale);

  const essentialRows = ZMANIM_ESSENTIALS.flatMap((key) => {
    const entry = timeByKey.get(key);
    if (!entry) return [];

    return [
      {
        key,
        time: entry.time,
        isNext: key === nextKey,
        isPast: isToday && now !== null && entry.ts <= now,
      },
    ];
  });

  const groups = ZMANIM_GROUPS.map((group) => ({
    ...group,
    entries: group.keys
      .flatMap((key) => {
        const entry = timeByKey.get(key);
        return entry ? [{ key, ...entry }] : [];
      })
      .sort((a, b) => a.ts - b.ts),
  })).filter((group) => group.entries.length > 0);

  return (
    <section
      className="cal-zmanim"
      aria-labelledby={headingId}
      aria-busy={loading || undefined}
    >
      <header className="cal-zmanim-head">
        <div className="cal-zmanim-head-copy">
          <p className="cal-kicker">{t("kicker")}</p>
          <h2 id={headingId}>{dateLabel}</h2>
          <p className="cal-zmanim-sub">
            {t("subtitle", { location: locationName })}
          </p>
        </div>
        {data && (
          <span className="cal-zmanim-stamp">
            <FiClock aria-hidden="true" />
            <span dir="ltr">{tzLabel ?? data.location.tzid}</span>
          </span>
        )}
      </header>

      {loading ? (
        <div className="cal-zmanim-skeleton" role="status">
          <span className="sr-only">{t("loading")}</span>
          <div className="cal-zmanim-essentials" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="cal-skel-tile" />
            ))}
          </div>
          <div className="cal-zmanim-groups" aria-hidden="true">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="cal-skel-group" />
            ))}
          </div>
        </div>
      ) : hasError || !data ? (
        <div className="cal-zmanim-error" role="alert">
          <FiAlertCircle aria-hidden="true" />
          <div>
            <h3>{t("errorTitle")}</h3>
            <p>{t("errorBody")}</p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setErrorKey(null);
              setRetryTick((tick) => tick + 1);
            }}
          >
            <FiRefreshCw aria-hidden="true" />
            {t("retry")}
          </button>
        </div>
      ) : (
        <>
          {essentialRows.length > 0 && (
            <div className="cal-zmanim-essentials">
              {essentialRows.map((row) => (
                <div
                  key={row.key}
                  className={[
                    "cal-zmanim-essential",
                    row.isNext ? "is-next" : "",
                    row.isPast ? "is-past" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <span className="cal-zmanim-essential-top">
                    <EssentialIcon zmanKey={row.key} />
                    <span>{t(`essentials.${row.key}`)}</span>
                  </span>
                  <strong dir="ltr">{row.time}</strong>
                </div>
              ))}
            </div>
          )}

          <div className="cal-zmanim-groups">
            {groups.map((group) => {
              const groupHeadingId = `${idPrefix}-group-${group.id}`;

              return (
                <section
                  key={group.id}
                  className={`cal-zmanim-group${group.wide ? " is-wide" : ""}`}
                  aria-labelledby={groupHeadingId}
                >
                  <h3 id={groupHeadingId}>
                    <GroupIcon id={group.id} />
                    <span>{t(`groups.${group.id}`)}</span>
                  </h3>

                  <ul className="cal-zmanim-list">
                    {group.entries.map(({ key, time, ts }) => {
                      const label = t(`times.${key}.label`);
                      const description = t(`times.${key}.desc`);
                      const isNext = key === nextKey;
                      const isPast = isToday && now !== null && ts <= now;
                      const isOpen = expandedKey === key;
                      const descId = `${idPrefix}-${key}-desc`;

                      return (
                        <li
                          key={key}
                          className={[
                            "cal-zmanim-item",
                            isNext ? "is-next" : "",
                            isPast ? "is-past" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          <div className="cal-zmanim-row">
                            <div className="cal-zmanim-row-main">
                              <span className="cal-zmanim-label">{label}</span>
                              {isNext && (
                                <span className="cal-zmanim-next">
                                  {t("next")}
                                </span>
                              )}
                              <button
                                type="button"
                                className={`cal-zmanim-info${
                                  isOpen ? " is-open" : ""
                                }`}
                                aria-expanded={isOpen}
                                aria-controls={descId}
                                aria-label={t("about", { name: label })}
                                title={t("about", { name: label })}
                                onClick={() =>
                                  setExpandedKey((current) =>
                                    current === key ? null : key,
                                  )
                                }
                              >
                                <FiInfo aria-hidden="true" />
                              </button>
                            </div>
                            <span className="cal-zmanim-time" dir="ltr">
                              {time}
                            </span>
                          </div>

                          {isOpen && (
                            <p id={descId} className="cal-zmanim-desc">
                              {description}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
