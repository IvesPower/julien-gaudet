import { getTranslations } from "next-intl/server";
import { MonthPicks } from "@/components/recommendations/month-picks";
import { OpenHashDetails } from "@/components/recommendations/open-hash-details";
import { YearRecap } from "@/components/recommendations/year-recap";
import { ExternalLink } from "@/components/ui/external-link";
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
  const [latest, ...previous] = months;

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>{t("title")}</h1>
          <p className={styles.intro}>{t("intro")}</p>
        </div>
        {profile.letterboxd && (
          <ExternalLink
            href={`https://letterboxd.com/${profile.letterboxd}/`}
            className={styles.profile}
          >
            Letterboxd
          </ExternalLink>
        )}
      </div>
      {latest ? (
        <section
          id={latest.month}
          className={styles.month}
          aria-labelledby="latest-month"
        >
          <p className={styles.kicker}>{t("latestMonth")}</p>
          <h2 id="latest-month" className={styles.heading}>
            {formatMonth(latest.month, locale)}
          </h2>
          <MonthPicks month={latest} locale={locale} />
        </section>
      ) : (
        <p>{t("empty")}</p>
      )}
      {previous.length > 0 && (
        <section className={styles.previous} aria-labelledby="previous-months">
          <h2 id="previous-months" className={styles.heading}>
            {t("previousMonths")}
          </h2>
          {previous.map((month) => (
            <details
              key={month.month}
              id={month.month}
              className={styles.folded}
            >
              <summary>
                <span className={styles.monthName}>
                  {formatMonth(month.month, locale)}
                </span>{" "}
                <span className={styles.summary}>
                  {[
                    month.counts.favorite > 0 &&
                      t("count.favorite", { count: month.counts.favorite }),
                    month.counts.recommended > 0 &&
                      t("count.recommended", {
                        count: month.counts.recommended,
                      }),
                    month.counts.notRecommended > 0 &&
                      t("count.notRecommended", {
                        count: month.counts.notRecommended,
                      }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </summary>
              <MonthPicks month={month} locale={locale} />
            </details>
          ))}
          <OpenHashDetails />
        </section>
      )}
      {years.map((recap) => (
        <YearRecap key={recap.year} recap={recap} locale={locale} />
      ))}
    </div>
  );
}
