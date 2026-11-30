import type { AppLocale } from "@/i18n/routing";
import type { SessionDate } from "@/lib/schemas";

/**
 * A session date as an `Intl` long date. The authored precision is kept: a
 * year, a month, a day, or a day with a time (Paris time, shown as written).
 */
export function formatSessionDate(
  date: SessionDate,
  locale: AppLocale,
): string {
  const [day = "", time] = date.split("T");
  const options: Intl.DateTimeFormatOptions =
    day.length === 4
      ? { year: "numeric" }
      : day.length === 7
        ? { year: "numeric", month: "long" }
        : { dateStyle: "long" };
  const formatted = new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: "UTC",
  }).format(new Date(day.length === 4 ? `${day}-01-01` : day));
  return time ? `${formatted} ${time}` : formatted;
}
