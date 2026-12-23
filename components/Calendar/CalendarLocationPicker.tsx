"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  FiCheck,
  FiChevronDown,
  FiLoader,
  FiMapPin,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { useRouter } from "@/i18n/navigation";
import {
  CALENDAR_LOCATION_COOKIE,
  POPULAR_CALENDAR_LOCATIONS,
  serializeCalendarLocation,
  type CalendarLocation,
} from "@/lib/calendarLocation";

interface GeoResult extends CalendarLocation {
  flag?: string;
}

type SearchStatus = "idle" | "loading" | "error";

function isGeoResult(value: unknown): value is GeoResult {
  if (!value || typeof value !== "object") return false;

  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "number" &&
    Number.isSafeInteger(item.id) &&
    item.id > 0 &&
    typeof item.name === "string" &&
    item.name.length > 0 &&
    typeof item.tzid === "string" &&
    item.tzid.length > 0
  );
}

function rememberLocation(location: CalendarLocation) {
  document.cookie = `${CALENDAR_LOCATION_COOKIE}=${serializeCalendarLocation(
    location,
  )}; path=/; max-age=31536000; samesite=lax`;
}

export default function CalendarLocationPicker({
  current,
  label,
}: {
  current: CalendarLocation;
  label: string;
}) {
  const t = useTranslations("Social.calendar.locationPicker");
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="cal-loc cal-loc-btn"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={t("open")}
      >
        <FiMapPin aria-hidden="true" />
        <span dir="auto">{label}</span>
        <FiChevronDown aria-hidden="true" className="cal-loc-chevron" />
      </button>

      {open && (
        <LocationDialog
          current={current}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function LocationDialog({
  current,
  onClose,
}: {
  current: CalendarLocation;
  onClose: () => void;
}) {
  const t = useTranslations("Social.calendar.locationPicker");
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeoResult[]>([]);
  const [status, setStatus] = useState<SearchStatus>("idle");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) dialog.showModal();

    dialog.querySelector<HTMLInputElement>("input")?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    const search = query.trim();
    if (search.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/geo?q=${encodeURIComponent(search)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("search failed");

        const data: unknown = await res.json();
        const list = (data as { results?: unknown }).results;
        setResults(Array.isArray(list) ? list.filter(isGeoResult) : []);
        setStatus("idle");
      } catch {
        if (controller.signal.aborted) return;
        setResults([]);
        setStatus("error");
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function handleQueryChange(value: string) {
    setQuery(value);

    if (value.trim().length < 2) {
      setResults([]);
      setStatus("idle");
    } else {
      setStatus("loading");
    }
  }

  function choose(location: CalendarLocation) {
    rememberLocation(location);
    onClose();
    router.refresh();
  }

  const trimmedQuery = query.trim();

  return (
    <dialog
      ref={dialogRef}
      className="cal-loc-dialog"
      aria-labelledby="cal-loc-title"
      aria-describedby="cal-loc-subtitle"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="cal-loc-dialog-inner">
        <div className="cal-loc-dialog-head">
          <div>
            <p className="cal-kicker">{t("kicker")}</p>
            <h2 id="cal-loc-title">{t("title")}</h2>
            <p className="muted" id="cal-loc-subtitle">
              {t("subtitle")}
            </p>
          </div>

          <button
            type="button"
            className="cal-loc-close"
            onClick={onClose}
            aria-label={t("close")}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <label className="cal-loc-search">
          <FiSearch aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchLabel")}
          />
          {status === "loading" && (
            <FiLoader className="cal-spin" aria-hidden="true" />
          )}
        </label>

        <div className="cal-loc-body">
          {trimmedQuery.length < 2 ? (
            <section className="cal-loc-section">
              <h3>{t("popular")}</h3>
              <div className="cal-loc-popular">
                {POPULAR_CALENDAR_LOCATIONS.map((location) => {
                  const isCurrent = location.id === current.id;

                  return (
                    <button
                      key={location.id}
                      type="button"
                      className={`cal-loc-chip${isCurrent ? " is-current" : ""}`}
                      onClick={() => choose(location)}
                      aria-current={isCurrent ? "true" : undefined}
                    >
                      <FiMapPin aria-hidden="true" />
                      <span dir="auto">{location.name}</span>
                      {isCurrent && <FiCheck aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </section>
          ) : status === "error" ? (
            <p className="cal-loc-status is-error" role="alert">
              {t("error")}
            </p>
          ) : status === "loading" ? (
            <p className="cal-loc-status">
              <FiLoader className="cal-spin" aria-hidden="true" />
              {t("searching")}
            </p>
          ) : results.length === 0 ? (
            <p className="cal-loc-status">{t("noResults")}</p>
          ) : (
            <ul className="cal-loc-results">
              {results.map((location) => {
                const isCurrent = location.id === current.id;

                return (
                  <li key={location.id}>
                    <button
                      type="button"
                      className={`cal-loc-option${
                        isCurrent ? " is-current" : ""
                      }`}
                      onClick={() => choose(location)}
                      aria-current={isCurrent ? "true" : undefined}
                    >
                      <span className="cal-loc-flag" aria-hidden="true">
                        {location.flag ?? "📍"}
                      </span>
                      <span className="cal-loc-option-name" dir="auto">
                        {location.name}
                      </span>
                      {isCurrent && <FiCheck aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <p className="cal-loc-hint">{t("hint")}</p>
        </div>
      </div>
    </dialog>
  );
}
