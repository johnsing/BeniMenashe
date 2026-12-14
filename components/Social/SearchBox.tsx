"use client";

import { FiSearch } from "react-icons/fi";
import { useLocale, useTranslations } from "next-intl";
import { routing } from "@/i18n/routing";

export default function SearchBox({
  defaultValue = "",
  autoFocus = false,
  compact = false,
}: {
  defaultValue?: string;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("Social.search");
  const action =
    locale === routing.defaultLocale ? "/search" : `/${locale}/search`;

  return (
    <form
      action={action}
      method="get"
      className={compact ? "search-box search-box-compact" : "search-box"}
      role="search"
    >
      <FiSearch aria-hidden="true" />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={t("placeholder")}
        aria-label={t("label")}
        autoFocus={autoFocus}
        maxLength={100}
      />
      <button type="submit" className="sr-only">
        {t("label")}
      </button>
    </form>
  );
}
