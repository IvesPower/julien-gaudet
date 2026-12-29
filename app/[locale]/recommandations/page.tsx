import { getTranslations } from "next-intl/server";
import { MonthPicks } from "@/components/recommendations/month-picks";
import {
  PeriodExplorer,
  PeriodPanel,
} from "@/components/recommendations/period-explorer";
import { Profiles } from "@/components/recommendations/profiles";
import { YearRecap } from "@/components/recommendations/year-recap";
import { getProfile } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { formatMonth } from "@/lib/month-label";
import { pageMetadata } from "@/lib/page-metadata";
import { getRecommendations } from "@/lib/recommendations";
import styles from "./page.module.css";

export function generateMetadata({
  params,
}: PageProps<"/[locale]/recommandations">) {
  return pageMetadata(params, "RecommendationsPage", "/recommandations");
}

export default async function Page({
  params,
}: PageProps<"/[locale]/recommandations">) {
  const locale = await resolveLocale(params);
  const [t, { months, years }, profile] = await Promise.all([
    getTranslations("RecommendationsPage"),
    getRecommendations(locale),
    getProfile(),
  ]);
  const wheel = (key: "monthWheel" | "yearWheel") => ({
    label: t(`${key}.label`),
    newer: t(`${key}.newer`),
    older: t(`${key}.older`),
  });

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t("title")}</h1>
      <p className={styles.intro}>{t("intro")}</p>
      <Profiles profile={profile} />
      {months.length > 0 ? (
        <PeriodExplorer
          className={styles.block}
          title={t("monthsTitle")}
          labels={wheel("monthWheel")}
          periods={months.map(({ month }) => ({
            id: month,
            label: formatMonth(month, locale),
          }))}
        >
          {months.map((month) => (
            <PeriodPanel
              key={month.month}
              id={month.month}
              name={formatMonth(month.month, locale)}
              title={t("monthsTitle")}
              label={formatMonth(month.month, locale)}
            >
              <MonthPicks month={month} locale={locale} />
            </PeriodPanel>
          ))}
        </PeriodExplorer>
      ) : (
        <p className={styles.block}>{t("empty")}</p>
      )}
      {years.length > 0 && (
        <PeriodExplorer
          className={`${styles.block} ${styles.recaps}`}
          title={t("yearsTitle")}
          labels={wheel("yearWheel")}
          periods={years.map(({ year }) => ({ id: year, label: year }))}
        >
          {years.map((recap) => (
            <PeriodPanel
              key={recap.year}
              id={recap.year}
              name={t("recap", { year: recap.year })}
              title={t("yearsTitle")}
              label={recap.year}
            >
              <YearRecap recap={recap} locale={locale} />
            </PeriodPanel>
          ))}
        </PeriodExplorer>
      )}
    </div>
  );
}
