"use client";

import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import type { AppLocale } from "@/i18n/routing";
import { Link, usePathname } from "@/i18n/navigation";
import styles from "./site-header.module.css";

const locales = [
  { locale: "fr", label: "FR" },
  { locale: "en", label: "EN" },
] as const satisfies ReadonlyArray<{ locale: AppLocale; label: string }>;

/** FR / EN links to the current page in each language. */
export function LocaleSwitcher() {
  const t = useTranslations("LocaleSwitcher");
  const current = useLocale();
  const pathname = usePathname();
  const params = useParams();

  return (
    <ul aria-label={t("group")} className={styles.locales}>
      {locales.map(({ locale, label }) => (
        <li key={locale}>
          <Link
            // @ts-expect-error -- pathname and params always come from the same current route.
            href={{ pathname, params }}
            locale={locale}
            lang={locale}
            hrefLang={locale}
            aria-current={locale === current ? "true" : undefined}
            className={styles.locale}
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
