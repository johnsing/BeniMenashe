// app/[locale]/zmanim/page.tsx — halachic times and sun/moon tracker from Hebcal
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import CalendarLocationPicker from "@/components/Calendar/CalendarLocationPicker";
import CalendarSky, {
  CalendarSkyChart,
} from "@/components/Calendar/CalendarSky";
import CalendarZmanim from "@/components/Calendar/CalendarZmanim";
import ZmanimDayNav from "@/components/Calendar/ZmanimDayNav";
import {
  CALENDAR_LOCATION_COOKIE,
  DEFAULT_CALENDAR_LOCATION,
  parseCalendarLocation,
} from "@/lib/calendarLocation";
import { todayInCalendarZone } from "@/lib/hebcal";
import { getZmanim, isZmanimDate } from "@/lib/zmanim";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.zmanim" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

function normalizeDate(value?: string | string[]): string | null {
  const date = Array.isArray(value) ? value[0] : value;
  return isZmanimDate(date) ? date : null;
}

export default async function ZmanimPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const [{ date: rawDate }, cookieStore] = await Promise.all([
    searchParams,
    cookies(),
  ]);
  const location = parseCalendarLocation(
    cookieStore.get(CALENDAR_LOCATION_COOKIE)?.value,
  );
  const today = todayInCalendarZone(location.tzid);
  const selectedDate = normalizeDate(rawDate) ?? today;

  const [t, initialZmanim] = await Promise.all([
    getTranslations("Social.zmanim"),
    getZmanim(selectedDate, location),
  ]);

  const locationLabel =
    location.id === DEFAULT_CALENDAR_LOCATION.id
      ? t("location")
      : location.name;
  const timeZone = initialZmanim?.location.tzid ?? location.tzid;
  const latitude = initialZmanim?.location.latitude ?? null;
  const longitude = initialZmanim?.location.longitude ?? null;

  return (
    <div className="page-shell">
      <main className="cal-page zmanim-page">
        <section className="cal-hero zmanim-hero">
          <div className="cal-hero-copy">
            <p className="cal-kicker">{t("kicker")}</p>
            <h1>{t("title")}</h1>
            <p>{t("subtitle", { location: locationLabel })}</p>
            <CalendarLocationPicker
              current={location}
              label={locationLabel}
            />
          </div>
          <CalendarSkyChart
            key={`sky-chart-${location.id}`}
            date={selectedDate}
            today={today}
            timeZone={timeZone}
            latitude={latitude}
            longitude={longitude}
          />
          <span className="cal-hero-mark" aria-hidden="true">
            זְמַנִּים
          </span>
        </section>

        <ZmanimDayNav date={selectedDate} today={today} />

        <CalendarZmanim
          key={`${location.id}:${selectedDate}`}
          date={selectedDate}
          today={today}
          initial={initialZmanim}
          locationId={location.id}
          locationName={locationLabel}
        />

        <CalendarSky
          key={`sky-${location.id}`}
          date={selectedDate}
          today={today}
          locationName={locationLabel}
          timeZone={timeZone}
          latitude={latitude}
          longitude={longitude}
        />
      </main>
    </div>
  );
}
