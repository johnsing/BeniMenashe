"use client";

import { useMemo, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  calendarCategoryKey,
  calendarDisplayTitle,
  calendarSecondaryTitle,
  calendarShortLabel,
  calendarTone,
} from "@/lib/calendarTone";
import { intlLocale } from "@/lib/format";
import type { CalendarEvent } from "@/lib/hebcal";
import type { ZmanimData } from "@/lib/zmanim";
import CalendarSky from "./CalendarSky";
import CalendarZmanim from "./CalendarZmanim";

const WEEKDAY_DATES = [
  "2024-01-07",
  "2024-01-08",
  "2024-01-09",
  "2024-01-10",
  "2024-01-11",
  "2024-01-12",
  "2024-01-13",
] as const;

function isGridEvent(event: CalendarEvent): boolean {
  return event.category !== "mevarchim" && event.category !== "zmanim";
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

function weekdayLabels(locale: string): string[] {
  const format = new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "short",
    timeZone: "UTC",
  });

  return WEEKDAY_DATES.map((date) =>
    format.format(new Date(`${date}T12:00:00Z`)),
  );
}

export default function CalendarMonth({
  monthKey,
  monthLabel,
  today,
  events,
  prevMonth,
  nextMonth,
  initialSelectedDay,
  initialZmanim,
  locationId,
  locationName,
  latitude,
  longitude,
  timeZone,
}: {
  monthKey: string;
  monthLabel: string;
  today: string;
  events: CalendarEvent[];
  prevMonth: string;
  nextMonth: string;
  initialSelectedDay: string;
  initialZmanim: ZmanimData | null;
  locationId: number;
  locationName: string;
  latitude: number | null;
  longitude: number | null;
  timeZone: string;
}) {
  const t = useTranslations("Social.calendar");
  const locale = useLocale();
  const [year, month] = monthKey.split("-").map(Number);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();

    for (const event of events) {
      const list = map.get(event.date);
      if (list) list.push(event);
      else map.set(event.date, [event]);
    }

    return map;
  }, [events]);

  const [selectedDay, setSelectedDay] = useState(initialSelectedDay);

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedEvents = eventsByDate.get(selectedDay) ?? [];
  const weekdays = weekdayLabels(locale);

  return (
    <>
      <section className="cal-card" aria-labelledby="calendar-month">
        <div className="cal-toolbar">
          <div className="cal-nav">
            <Link
              className="cal-nav-btn"
              href={`/calendar?month=${prevMonth}`}
              aria-label={t("previousMonth")}
            >
              <FiChevronLeft aria-hidden="true" className="dir-icon" />
            </Link>
            <h2 id="calendar-month" className="cal-month-title">
              {monthLabel}
            </h2>
            <Link
              className="cal-nav-btn"
              href={`/calendar?month=${nextMonth}`}
              aria-label={t("nextMonth")}
            >
              <FiChevronRight aria-hidden="true" className="dir-icon" />
            </Link>
          </div>

          <Link className="cal-today" href="/calendar">
            {t("today")}
          </Link>
        </div>

        <div className="cal-grid" role="group" aria-label={monthLabel}>
          {weekdays.map((weekday) => (
            <div key={weekday} className="cal-weekday" aria-hidden="true">
              {weekday}
            </div>
          ))}

          {cells.map((day, index) => {
            if (!day) {
              return (
                <div
                  key={`blank-${index}`}
                  className="cal-cell is-empty"
                  aria-hidden="true"
                />
              );
            }

            const dateKey = `${monthKey}-${String(day).padStart(2, "0")}`;
            const dayEvents = eventsByDate.get(dateKey) ?? [];
            const visibleEvents = dayEvents.filter(isGridEvent);
            const classes = ["cal-cell"];

            if (dateKey === today) classes.push("is-today");
            if (dateKey === selectedDay) classes.push("is-selected");

            return (
              <button
                key={dateKey}
                type="button"
                className={classes.join(" ")}
                onClick={() => setSelectedDay(dateKey)}
                aria-pressed={dateKey === selectedDay}
                aria-label={`${formatLongDate(dateKey, locale)}${
                  visibleEvents.length > 0
                    ? `, ${t("eventCount", { count: visibleEvents.length })}`
                    : ""
                }`}
              >
                <span className="cal-daynum">{day}</span>

                <span className="cal-cell-chips">
                  {visibleEvents.slice(0, 2).map((event) => (
                    <span
                      key={event.id}
                      className={`cal-chip tone-${calendarTone(event)}`}
                    >
                      {event.category === "candles" ||
                      event.category === "havdalah"
                        ? t(`categories.${event.category}`)
                        : calendarShortLabel(event, locale)}
                    </span>
                  ))}
                  {visibleEvents.length > 2 && (
                    <span className="cal-more">
                      {t("more", { count: visibleEvents.length - 2 })}
                    </span>
                  )}
                </span>

                <span className="cal-cell-dots" aria-hidden="true">
                  {visibleEvents.slice(0, 4).map((event) => (
                    <span
                      key={event.id}
                      className={`cal-dot tone-${calendarTone(event)}`}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        <div className="cal-selected">
          <div className="cal-selected-head">
            <div>
              <p className="cal-kicker">{t("selectedDay")}</p>
              <h3>{formatLongDate(selectedDay, locale)}</h3>
            </div>
            <span className="cal-count">
              {t("eventCount", { count: selectedEvents.length })}
            </span>
          </div>

          {selectedEvents.length === 0 ? (
            <p className="cal-empty">{t("noEvents")}</p>
          ) : (
            <ul className="cal-event-list">
              {selectedEvents.map((event) => {
                const primary = calendarDisplayTitle(event, locale);
                const secondary = calendarSecondaryTitle(event, locale);
                const secondaryIsEnglish = locale === "he";

                return (
                  <li
                    key={event.id}
                    className={`cal-event tone-${calendarTone(event)}`}
                  >
                    <span className="cal-event-dot" aria-hidden="true" />
                    <div className="cal-event-body">
                      <div className="cal-event-title">
                        <strong>{primary}</strong>
                        {secondary && (
                          <span
                            className={
                              secondaryIsEnglish
                                ? "cal-event-alt"
                                : "cal-event-he"
                            }
                            lang={secondaryIsEnglish ? "en" : "he"}
                            dir={secondaryIsEnglish ? "ltr" : "rtl"}
                          >
                            {secondary}
                          </span>
                        )}
                      </div>
                      <div className="cal-event-meta">
                        {event.time && (
                          <span className="cal-event-time" dir="ltr">
                            {event.time}
                          </span>
                        )}
                        <span>
                          {t(`categories.${calendarCategoryKey(event)}`)}
                        </span>
                        {event.memo &&
                          event.category === "candles" &&
                          locale !== "he" && <span>{event.memo}</span>}
                      </div>
                      {event.memo &&
                        event.category !== "candles" &&
                        locale !== "he" && (
                          <p className="cal-event-memo">{event.memo}</p>
                        )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="cal-legend">
          <span className="tone-major">
            <i aria-hidden="true" /> {t("legend.holiday")}
          </span>
          <span className="tone-shabbat">
            <i aria-hidden="true" /> {t("legend.shabbat")}
          </span>
          <span className="tone-rosh">
            <i aria-hidden="true" /> {t("legend.rosh")}
          </span>
          <span className="tone-parasha">
            <i aria-hidden="true" /> {t("legend.parasha")}
          </span>
          <span className="tone-fast">
            <i aria-hidden="true" /> {t("legend.fast")}
          </span>
        </div>
      </section>

      <CalendarZmanim
        key={locationId}
        date={selectedDay}
        today={today}
        initial={initialZmanim}
        locationId={locationId}
        locationName={locationName}
      />

      <CalendarSky
        key={`sky-${locationId}`}
        date={selectedDay}
        today={today}
        locationName={locationName}
        timeZone={timeZone}
        latitude={latitude}
        longitude={longitude}
      />
    </>
  );
}
