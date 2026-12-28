// app/[locale]/calendar/page.tsx — Jewish calendar powered by Hebcal
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { FiAlertCircle, FiExternalLink } from "react-icons/fi";
import CalendarMonth from "@/components/Calendar/CalendarMonth";
import CalendarLocationPicker from "@/components/Calendar/CalendarLocationPicker";
import {
  calendarCategoryKey,
  calendarDisplayTitle,
  calendarSecondaryTitle,
  calendarTone,
} from "@/lib/calendarTone";
import {
  CALENDAR_LOCATION_COOKIE,
  DEFAULT_CALENDAR_LOCATION,
  parseCalendarLocation,
} from "@/lib/calendarLocation";
import {
  getCalendarYear,
  shiftMonth,
  todayInCalendarZone,
} from "@/lib/hebcal";
import { getZmanim } from "@/lib/zmanim";
import { intlLocale } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.calendar" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

function normalizeMonth(value?: string | string[]): string | null {
  const month = Array.isArray(value) ? value[0] : value;
  return month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : null;
}

function dateBadge(dateKey: string, locale: string) {
  const date = new Date(`${dateKey}T12:00:00Z`);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(intlLocale(locale), {
      ...options,
      timeZone: "UTC",
    }).format(date);

  return {
    weekday: format({ weekday: "short" }),
    day: format({ day: "numeric" }),
    month: format({ month: "short" }),
  };
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const { month: rawMonth } = await searchParams;
  const cookieStore = await cookies();
  const location = parseCalendarLocation(
    cookieStore.get(CALENDAR_LOCATION_COOKIE)?.value,
  );
  const today = todayInCalendarZone(location.tzid);
  const selectedMonth = normalizeMonth(rawMonth) ?? today.slice(0, 7);
  const [yearString, monthString] = selectedMonth.split("-");
  const year = Number(yearString);
  const monthNumber = Number(monthString);

  const [yearData, t, locale] = await Promise.all([
    getCalendarYear(year, location),
    getTranslations("Social.calendar"),
    getLocale(),
  ]);

  const monthEvents =
    yearData?.events.filter((event) => event.date.startsWith(selectedMonth)) ??
    [];
  const initialSelectedDay = today.startsWith(selectedMonth)
    ? today
    : (monthEvents.find((event) => event.date.startsWith(selectedMonth))
        ?.date ?? `${selectedMonth}-01`);
  const initialZmanim = yearData
    ? await getZmanim(initialSelectedDay, location)
    : null;
  const locationLabel =
    location.id === DEFAULT_CALENDAR_LOCATION.id
      ? t("location")
      : location.name;
  const latitude = yearData?.location.latitude ?? null;
  const longitude = yearData?.location.longitude ?? null;

  const monthLabel = new Intl.DateTimeFormat(intlLocale(locale), {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));

  const upcoming = (yearData?.events ?? [])
    .filter(
      (event) =>
        event.date > today &&
        ["holiday", "parashat", "roshchodesh"].includes(event.category),
    )
    .slice(0, 6);

  return (
    <div className="page-shell">
      <main className="cal-page">
        <section className="cal-hero">
          <div className="cal-hero-copy">
            <p className="cal-kicker">{t("kicker")}</p>
            <h1>{t("title")}</h1>
            <p>{t("subtitle", { location: locationLabel })}</p>
            <CalendarLocationPicker
              current={location}
              label={locationLabel}
            />
          </div>
          <span className="cal-hero-mark" aria-hidden="true">
            לוּחַ
          </span>
        </section>

        {!yearData ? (
          <div className="cal-error" role="alert">
            <FiAlertCircle aria-hidden="true" />
            <div>
              <h2>{t("errorTitle")}</h2>
              <p className="muted">{t("errorBody")}</p>
            </div>
            <a
              href="https://www.hebcal.com/hebcal"
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              {t("openHebcal")}
              <FiExternalLink aria-hidden="true" />
            </a>
          </div>
        ) : (
          <>
            <CalendarMonth
              key={selectedMonth}
              monthKey={selectedMonth}
              monthLabel={monthLabel}
              today={today}
              events={monthEvents}
              prevMonth={shiftMonth(selectedMonth, -1)}
              nextMonth={shiftMonth(selectedMonth, 1)}
              initialSelectedDay={initialSelectedDay}
              initialZmanim={initialZmanim}
              locationId={location.id}
              locationName={locationLabel}
              latitude={latitude}
              longitude={longitude}
              timeZone={yearData.location.tzid}
            />

            {upcoming.length > 0 && (
              <section
                className="cal-upcoming"
                aria-labelledby="calendar-upcoming"
              >
                <div className="cal-section-head">
                  <h2 id="calendar-upcoming">{t("comingUp")}</h2>
                  <span className="muted">{t("comingUpSubtitle")}</span>
                </div>

                <div className="cal-upcoming-list">
                  {upcoming.map((event) => {
                    const badge = dateBadge(event.date, locale);
                    const primary = calendarDisplayTitle(event, locale);
                    const secondary = calendarSecondaryTitle(event, locale);
                    const secondaryIsEnglish = locale === "he";

                    return (
                      <div
                        key={event.id}
                        className={`cal-upcoming-item tone-${calendarTone(event)}`}
                      >
                        <div className="cal-date-badge" aria-hidden="true">
                          <span>{badge.weekday}</span>
                          <strong>{badge.day}</strong>
                          <span>{badge.month}</span>
                        </div>

                        <div className="cal-upcoming-copy">
                          <strong>{primary}</strong>
                          {secondary && (
                            <span
                              className={`cal-upcoming-alt${
                                secondaryIsEnglish ? " is-en" : ""
                              }`}
                              lang={secondaryIsEnglish ? "en" : "he"}
                              dir={secondaryIsEnglish ? "ltr" : "rtl"}
                            >
                              {secondary}
                            </span>
                          )}
                        </div>

                        <span className="cal-cat">
                          {t(`categories.${calendarCategoryKey(event)}`)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
