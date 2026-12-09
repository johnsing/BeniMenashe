import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  // Thadou (Kuki) is the community's first language.
  // Hebrew is the local language in Israel; English is kept as a fallback.
  locales: ["td", "he", "en"],
  defaultLocale: "td",

  // `/` serves Thadou, `/he` Hebrew, `/en` English.
  localePrefix: "as-needed",

  // Keep the default predictable until the language preference is chosen.
  localeDetection: false,
});
