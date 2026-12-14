import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  // English is the default; Hebrew is the local language in Israel.
  locales: ["he", "en"],
  defaultLocale: "en",

  // `/` serves English, `/he` Hebrew.
  localePrefix: "as-needed",

  // Keep the default predictable until the language preference is chosen.
  localeDetection: false,
});
