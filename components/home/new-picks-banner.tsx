import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { formatMonth } from "@/lib/month-label";
import { Banner } from "./banner";
import styles from "./banner.module.css";

/** The picks of a month that just came out, linked to that month. */
export async function NewPicksBanner({
  month,
  locale,
}: {
  month: string;
  locale: AppLocale;
}) {
  const t = await getTranslations("HomePage");
  return (
    <Banner
      href={{ pathname: "/recommandations", hash: month }}
      tag={t("newPicks.tag")}
    >
      {t("newPicks.text")}{" "}
      <span className={styles.month}>· {formatMonth(month, locale)}</span>
    </Banner>
  );
}
