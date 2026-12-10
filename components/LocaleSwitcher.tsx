"use client";

import NextLink from "next/link";
import { useLocale } from "next-intl";
import { getPathname, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const LABELS: Record<string, string> = {
  td: "TD",
  he: "עב",
  en: "EN",
};

const NAMES: Record<string, string> = {
  td: "Thadou",
  he: "עברית",
  en: "English",
};

export default function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <div className="locale-switcher" dir="ltr" aria-label="Language">
      {routing.locales.map((item) => (
        <NextLink
          key={item}
          // The default locale stays unprefixed, matching `localePrefix: "as-needed"`.
          href={getPathname({ href: pathname, locale: item })}
          className={item === locale ? "is-active" : undefined}
          aria-current={item === locale ? "page" : undefined}
          hrefLang={item}
          aria-label={NAMES[item]}
          title={NAMES[item]}
        >
          {LABELS[item]}
        </NextLink>
      ))}
    </div>
  );
}
