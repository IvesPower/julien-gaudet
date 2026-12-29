import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { EditingCard } from "@/components/podcast/editing-card";
import { EpisodeItem } from "@/components/podcast/episode-item";
import { FollowGrid } from "@/components/podcast/follow-grid";
import { PodcastHero } from "@/components/podcast/podcast-hero";
import {
  PeriodExplorer,
  PeriodPanel,
} from "@/components/recommendations/period-explorer";
import { FilmList, Podium } from "@/components/recommendations/ranked-films";
import { ExternalLink } from "@/components/ui/external-link";
import { getPathname } from "@/i18n/navigation";
import { getPodcast } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import { getPodcastSeasons } from "@/lib/podcast-seasons";
import { getSiteUrl } from "@/lib/site-url";
import { jsonLdScript, podcastSeriesJsonLd } from "@/lib/structured-data";
import styles from "./page.module.css";

// Regenerated daily to pick up new episodes from the RSS feed.
export const revalidate = 86400;

/** Films of a season on the podium; the next ones are a list. */
const PODIUM = 3;

export function generateMetadata({ params }: PageProps<"/[locale]/podcast">) {
  return pageMetadata(params, "PodcastPage", "/podcast");
}

export default async function Page({ params }: PageProps<"/[locale]/podcast">) {
  const locale = await resolveLocale(params);
  const [t, podcast, seasons] = await Promise.all([
    getTranslations("PodcastPage"),
    getPodcast(locale),
    getPodcastSeasons(),
  ]);
  const pageUrl = `${getSiteUrl().origin}${getPathname({ locale, href: "/podcast" })}`;
  const allEpisodesUrl = podcast.listen[0]?.url;

  return (
    <>
      <PodcastHero podcast={podcast} locale={locale} />
      <section className={styles.band} aria-labelledby="podcast-latest">
        <div className={styles.inner}>
          <Image
            src="/podcast/pizza-ananar.webp"
            width={900}
            height={883}
            alt={t("logoAlt")}
            sizes="320px"
            className={styles.logo}
          />
          <div className={styles.head}>
            <h2 id="podcast-latest" className={styles.heading}>
              {t("latest")}
            </h2>
            {allEpisodesUrl ? (
              <ExternalLink href={allEpisodesUrl} className={styles.all}>
                {t("allEpisodes")} <span aria-hidden="true">→</span>
              </ExternalLink>
            ) : null}
          </div>
          <ol className={styles.episodes}>
            {podcast.episodes.map((episode) => (
              <li key={episode.url}>
                <EpisodeItem episode={episode} locale={locale} />
              </li>
            ))}
          </ol>
        </div>
      </section>
      {seasons.length > 0 && (
        <div className={styles.seasons}>
          <PeriodExplorer
            className={styles.inner}
            title={t("seasonsTitle")}
            labels={{
              label: t("seasonWheel.label"),
              newer: t("seasonWheel.newer"),
              older: t("seasonWheel.older"),
            }}
            periods={seasons.map(({ season }) => ({
              id: `saison-${season}`,
              label: String(season),
            }))}
          >
            {seasons.map(({ season, films }) => (
              <PeriodPanel
                key={season}
                id={`saison-${season}`}
                name={t("seasonName", { season })}
                title={t("seasonsTitle")}
                label={String(season)}
              >
                <p className={styles.seasonIntro}>{t("seasonsIntro")}</p>
                <Podium films={films.slice(0, PODIUM)} />
                {films.length > PODIUM && (
                  <div className={styles.others} data-enter="">
                    <FilmList films={films.slice(PODIUM)} />
                  </div>
                )}
              </PeriodPanel>
            ))}
          </PeriodExplorer>
        </div>
      )}
      <section className={styles.follow} aria-labelledby="podcast-follow">
        <div className={styles.inner}>
          <div className={styles.followCard}>
            <h2 id="podcast-follow" className={styles.heading}>
              {t("follow")}
            </h2>
            <FollowGrid follow={podcast.follow} />
          </div>
          <EditingCard />
        </div>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            podcastSeriesJsonLd(podcast, pageUrl, getSiteUrl()),
          ),
        }}
      />
    </>
  );
}
