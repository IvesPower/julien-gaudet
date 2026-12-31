import { getTranslations } from "next-intl/server";
import {
  FanTabs,
  type FanPoster,
  type FanTab,
} from "@/components/recommendations/fan-tabs";
import { MonthPicks } from "@/components/recommendations/month-picks";
import {
  PeriodExplorer,
  PeriodPanel,
} from "@/components/recommendations/period-explorer";
import { Profiles } from "@/components/recommendations/profiles";
import { RankedFilms } from "@/components/recommendations/ranked-films";
import { YearTop } from "@/components/recommendations/year-recap";
import { getProfile } from "@/lib/content";
import { getLiveLists } from "@/lib/live-lists";
import { resolveLocale } from "@/lib/locale";
import { formatMonth } from "@/lib/month-label";
import { pageMetadata } from "@/lib/page-metadata";
import { catchUpsAnchor } from "@/lib/reco-tabs";
import type { ResolvedRecapFilm } from "@/lib/ranked-film";
import {
  getRecommendations,
  type ResolvedRecoItem,
} from "@/lib/recommendations";
import styles from "./page.module.css";

// Regenerated daily to pick up the changes of the Letterboxd lists.
export const revalidate = 86400;

/** The first posters of a part, for its fan. */
const pickPosters = (items: ResolvedRecoItem[]): FanPoster[] =>
  items
    .slice(0, 3)
    .map(({ title, cover }) => ({ title: title.text, src: cover.src }));
const filmPosters = (films: ResolvedRecapFilm[]): FanPoster[] =>
  films.slice(0, 3).map(({ title, cover }) => ({ title, src: cover?.src }));

export function generateMetadata({
  params,
}: PageProps<"/[locale]/recommandations">) {
  return pageMetadata(params, "RecommendationsPage", "/recommandations");
}

export default async function Page({
  params,
}: PageProps<"/[locale]/recommandations">) {
  const locale = await resolveLocale(params);
  const profile = await getProfile();
  const [t, { months, years }] = await Promise.all([
    getTranslations("RecommendationsPage"),
    getLiveLists(profile.letterboxd).then((live) =>
      getRecommendations(locale, live),
    ),
  ]);
  const wheel = (key: "monthWheel" | "yearWheel") => ({
    label: t(`${key}.label`),
    newer: t(`${key}.newer`),
    older: t(`${key}.older`),
  });
  const monthLabel = (month: string) => formatMonth(month, locale);
  const tops = years.filter(
    ({ topFilms, filmFavorites, favorites }) =>
      topFilms ??
      [filmFavorites, ...Object.values(favorites)].some(
        (items) => items.length > 0,
      ),
  );
  const catchUps = years.flatMap(({ year, catchUps: films }) =>
    films ? [{ year, films }] : [],
  );

  const tabs: FanTab[] = [
    {
      name: t("tabs.months"),
      periods: months.map(({ month, favorites, others }) => ({
        id: month,
        label: monthLabel(month),
        posters: pickPosters([...favorites, ...others]),
      })),
      content: (
        <PeriodExplorer
          title={t("monthsTitle")}
          labels={wheel("monthWheel")}
          periods={months.map(({ month }) => ({
            id: month,
            label: monthLabel(month),
          }))}
        >
          {months.map((month, index) => (
            <PeriodPanel
              key={month.month}
              id={month.month}
              name={monthLabel(month.month)}
              title={t("monthsTitle")}
              label={monthLabel(month.month)}
            >
              <MonthPicks month={month} locale={locale} first={index === 0} />
            </PeriodPanel>
          ))}
        </PeriodExplorer>
      ),
    },
    {
      name: t("tabs.tops"),
      periods: tops.map(({ year, topFilms, filmFavorites, favorites }) => ({
        id: year,
        label: year,
        posters: topFilms
          ? filmPosters(topFilms)
          : pickPosters([filmFavorites, ...Object.values(favorites)].flat()),
      })),
      content: (
        <PeriodExplorer
          title={t("topsTitle")}
          labels={wheel("yearWheel")}
          periods={tops.map(({ year }) => ({ id: year, label: year }))}
        >
          {tops.map((recap) => (
            <PeriodPanel
              key={recap.year}
              id={recap.year}
              name={t("top", { year: recap.year })}
              title={t("topsTitle")}
              label={recap.year}
            >
              <YearTop recap={recap} locale={locale} />
            </PeriodPanel>
          ))}
        </PeriodExplorer>
      ),
    },
    {
      name: t("tabs.catchUps"),
      periods: catchUps.map(({ year, films }) => ({
        id: catchUpsAnchor(year),
        label: year,
        posters: filmPosters(films),
      })),
      content: (
        <PeriodExplorer
          title={t("catchUpsTitle")}
          labels={wheel("yearWheel")}
          periods={catchUps.map(({ year }) => ({
            id: catchUpsAnchor(year),
            label: year,
          }))}
        >
          {catchUps.map(({ year, films }) => (
            <PeriodPanel
              key={year}
              id={catchUpsAnchor(year)}
              name={t("catchUps", { year })}
              title={t("catchUpsTitle")}
              label={year}
            >
              <RankedFilms films={films} />
            </PeriodPanel>
          ))}
        </PeriodExplorer>
      ),
    },
  ].filter(({ periods }) => periods.length > 0);

  const profiles = <Profiles profile={profile} className={styles.profiles} />;

  return (
    <div className={styles.page}>
      {/* The headings on screen belong to the tabs, one at a time. */}
      <h1 className={tabs.length > 0 ? styles.visuallyHidden : styles.title}>
        {t("title")}
      </h1>
      {tabs.length > 0 ? (
        <FanTabs label={t("tabs.label")} tabs={tabs}>
          {profiles}
        </FanTabs>
      ) : (
        <>
          <p>{t("empty")}</p>
          {profiles}
        </>
      )}
    </div>
  );
}
