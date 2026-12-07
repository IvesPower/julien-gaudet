import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { EpisodeItem } from "@/components/podcast/episode-item";
import { Link, getPathname } from "@/i18n/navigation";
import { getPodcast } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import { getSiteUrl } from "@/lib/site-url";
import { jsonLdScript, podcastSeriesJsonLd } from "@/lib/structured-data";
import { ExternalLink } from "@/components/ui/external-link";

// Regenerated daily to pick up new episodes from the RSS feed.
export const revalidate = 86400;

/** Renders `<link>` in the "editing" message as a link to the projects page. */
function projectsLink(chunks: ReactNode) {
  return <Link href="/projets">{chunks}</Link>;
}

export function generateMetadata({ params }: PageProps<"/[locale]/podcast">) {
  return pageMetadata(params, "PodcastPage", "/podcast");
}

export default async function Page({ params }: PageProps<"/[locale]/podcast">) {
  const locale = await resolveLocale(params);
  const [t, podcast] = await Promise.all([
    getTranslations("PodcastPage"),
    getPodcast(locale),
  ]);
  const pageUrl = `${getSiteUrl().origin}${getPathname({ locale, href: "/podcast" })}`;
  const allEpisodesUrl = podcast.listen[0]?.url;

  return (
    <>
      <h1>{t("heading")}</h1>
      <p lang={langAttr(podcast.tagline, locale)}>{podcast.tagline.text}</p>
      <p lang={langAttr(podcast.intro, locale)}>{podcast.intro.text}</p>
      <section aria-labelledby="podcast-listen">
        <h2 id="podcast-listen">{t("listenOn")}</h2>
        <ul>
          {podcast.listen.map((link) => (
            <li key={link.platform}>
              <ExternalLink href={link.url}>
                {t(`platforms.${link.platform}`)}
              </ExternalLink>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="podcast-latest">
        <h2 id="podcast-latest">{t("latest")}</h2>
        {podcast.episodes.map((episode) => (
          <EpisodeItem key={episode.url} episode={episode} locale={locale} />
        ))}
        {allEpisodesUrl ? (
          <p>
            <ExternalLink href={allEpisodesUrl}>
              {t("allEpisodes")}
            </ExternalLink>
          </p>
        ) : null}
      </section>
      <section aria-labelledby="podcast-follow">
        <h2 id="podcast-follow">{t("follow")}</h2>
        <ul>
          {podcast.follow.map((link) => (
            <li key={link.url}>
              <ExternalLink href={link.url}>
                {t(`networks.${link.network}`)}
              </ExternalLink>{" "}
              {link.handle}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="podcast-editing">
        <h2 id="podcast-editing">{t("editing")}</h2>
        <p>{t.rich("editingText", { link: projectsLink })}</p>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(podcastSeriesJsonLd(podcast, pageUrl)),
        }}
      />
    </>
  );
}
