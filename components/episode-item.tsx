import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type { Episode } from "@/lib/schemas";
import { formatDuration } from "@/lib/podcast-feed";
import { ExternalLink } from "@/components/ui/external-link";

/** The date as an `Intl` medium date, read in UTC like the feed. */
function formatEpisodeDate(publishedAt: string, locale: AppLocale): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(publishedAt));
}

/** An ISO 8601 duration such as `PT2H26M`, for the `datetime` attribute. */
function isoDuration(seconds: number): string {
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `PT${hours > 0 ? `${hours}H` : ""}${minutes}M`;
}

/** One podcast episode. Titles and excerpts come from the feed, in French. */
export async function EpisodeItem({
  episode,
  locale,
}: {
  episode: Episode;
  locale: AppLocale;
}) {
  const t = await getTranslations({ locale, namespace: "PodcastPage" });
  return (
    <article>
      <h3 lang="fr">{episode.title}</h3>
      <p>
        <time dateTime={episode.publishedAt}>
          {formatEpisodeDate(episode.publishedAt, locale)}
        </time>
        {episode.durationSeconds ? (
          <>
            {" · "}
            <time dateTime={isoDuration(episode.durationSeconds)}>
              {formatDuration(episode.durationSeconds, locale)}
            </time>
          </>
        ) : null}
      </p>
      <p lang="fr">{episode.excerpt}</p>
      <ExternalLink
        href={episode.url}
        aria-label={t("listen", { title: episode.title })}
      >
        {t("listenShort")}
      </ExternalLink>
    </article>
  );
}
