"use client";

import { FiCalendar, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";

/** Shift a YYYY-MM-DD key by whole days without local-timezone drift. */
function shiftDate(dateKey: string, delta: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day + delta);

  return `${String(date.getUTCFullYear()).padStart(4, "0")}-${String(
    date.getUTCMonth() + 1,
  ).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export default function ZmanimDayNav({
  date,
  today,
}: {
  /** Selected day as YYYY-MM-DD. */
  date: string;
  /** Today in the calendar location's timezone. */
  today: string;
}) {
  const t = useTranslations("Social.zmanim.dayNav");
  const router = useRouter();
  const previous = shiftDate(date, -1);
  const next = shiftDate(date, 1);
  const isToday = date === today;

  return (
    <nav className="cal-daynav" aria-label={t("label")}>
      <div className="cal-daynav-main">
        <Link
          className="cal-nav-btn"
          href={`/zmanim?date=${previous}`}
          aria-label={t("previousDay")}
          title={t("previousDay")}
        >
          <FiChevronLeft aria-hidden="true" className="dir-icon" />
        </Link>

        <label className="cal-daynav-field">
          <FiCalendar aria-hidden="true" />
          <span className="sr-only">{t("pickDate")}</span>
          <input
            type="date"
            value={date}
            onChange={(event) => {
              const value = event.target.value;
              if (value && value !== date) {
                router.push(`/zmanim?date=${value}`);
              }
            }}
          />
        </label>

        <Link
          className="cal-nav-btn"
          href={`/zmanim?date=${next}`}
          aria-label={t("nextDay")}
          title={t("nextDay")}
        >
          <FiChevronRight aria-hidden="true" className="dir-icon" />
        </Link>
      </div>

      <Link
        className={`cal-today${isToday ? " is-current" : ""}`}
        href="/zmanim"
        aria-current={isToday ? "date" : undefined}
      >
        {t("today")}
      </Link>
    </nav>
  );
}
