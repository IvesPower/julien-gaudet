import { useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import type { Episode } from "@/lib/schemas";
import { formatDuration } from "@/lib/podcast-feed";
import { ExternalLink } from "@/components/ui/external-link";
import { PlayIcon } from "@/components/ui/play-icon";
import { EpisodeText } from "./episode-text";
import styles from "./episode-item.module.css";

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

/**
 * One podcast episode row: date and duration, title and text, listen
 * link. Titles and texts come from the feed, in French.
 */
export function EpisodeItem({
  episode,
  locale,
}: {
  episode: Episode;
  locale: AppLocale;
}) {
  const t = useTranslations("PodcastPage");
  return (
    <article className={styles.episode}>
      <p className={styles.meta}>
        <time className={styles.date} dateTime={episode.publishedAt}>
          {formatEpisodeDate(episode.publishedAt, locale)}
        </time>
        {episode.durationSeconds ? (
          <time dateTime={isoDuration(episode.durationSeconds)}>
            {formatDuration(episode.durationSeconds, locale)}
          </time>
        ) : null}
      </p>
      <div className={styles.body}>
        <h3 className={styles.title} lang="fr">
          {episode.title}
        </h3>
        <EpisodeText
          title={episode.title}
          excerpt={episode.excerpt}
          paragraphs={episode.description}
        />
      </div>
      <ExternalLink
        href={episode.url}
        className={styles.listen}
        aria-label={t("listen", { title: episode.title })}
      >
        <PlayIcon size={12} />
        {t("listenShort")}
      </ExternalLink>
    </article>
  );
}
