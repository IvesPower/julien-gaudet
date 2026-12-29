import type { AppLocale } from "@/i18n/routing";

/** "2026-11" → "Novembre 2026" / "November 2026". */
export function formatMonth(month: string, locale: AppLocale): string {
  const label = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

/**
 * The month alone, as written inside a sentence ("novembre", "November"),
 * and whether French elides "de" before it ("d'octobre").
 */
export function monthName(
  month: string,
  locale: AppLocale,
): { name: string; vowel: boolean } {
  const name = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
  return { name, vowel: /^[aeiou]/i.test(name) };
}
