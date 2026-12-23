const LOCALE_MAP: Record<string, string> = {
  he: "he",
  en: "en",
};

export function intlLocale(locale: string) {
  return LOCALE_MAP[locale] ?? "en";
}

export function relativeTime(timestamp: number, locale: string) {
  const diff = timestamp - Date.now();
  const absolute = Math.abs(diff);
  const formatter = new Intl.RelativeTimeFormat(intlLocale(locale), {
    numeric: "auto",
  });

  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;
  const month = 30 * day;
  const year = 365 * day;

  if (absolute < minute) return formatter.format(0, "second");
  if (absolute < hour) return formatter.format(Math.round(diff / minute), "minute");
  if (absolute < day) return formatter.format(Math.round(diff / hour), "hour");
  if (absolute < week) return formatter.format(Math.round(diff / day), "day");
  if (absolute < month) return formatter.format(Math.round(diff / week), "week");
  if (absolute < year) return formatter.format(Math.round(diff / month), "month");
  return formatter.format(Math.round(diff / year), "year");
}

export function initials(name: string) {
  const parts = name
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function avatarHue(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % 360;
}
