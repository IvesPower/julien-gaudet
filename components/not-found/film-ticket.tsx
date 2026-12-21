import Image from "next/image";
import { useTranslations } from "next-intl";
import { ExternalLink } from "@/components/ui/external-link";
import type { AppLocale } from "@/i18n/routing";
import { formatSessionDate } from "@/lib/format-session-date";
import { formatStars, isRecommended } from "@/lib/letterboxd-feed";
import type { LastFilm } from "@/lib/schemas";
import styles from "./film-ticket.module.css";

/** The cinema ticket of the 404: the last film rated on Letterboxd. */
export function FilmTicket({
  film,
  locale,
}: {
  film: LastFilm;
  locale: AppLocale;
}) {
  const t = useTranslations("NotFoundPage");
  const recommended = isRecommended(film.rating);
  return (
    <article className={styles.ticket} aria-labelledby="film-ticket-heading">
      <h2 id="film-ticket-heading" className={styles.heading}>
        {t("lastFilm")}
      </h2>
      <div className={styles.film}>
        {film.posterUrl && (
          <Image
            className={styles.poster}
            src={film.posterUrl}
            alt={t("posterAlt", { title: film.title })}
            width={230}
            height={345}
            quality={90}
            sizes="(max-width: 760px) 40vw, 230px"
          />
        )}
        <div className={styles.details}>
          <p className={styles.title}>
            <ExternalLink href={film.reviewUrl} className={styles.link}>
              {film.title}
            </ExternalLink>
          </p>
          <p className={styles.year}>{film.year}</p>
          <p className={styles.stars}>
            <span aria-hidden="true">{formatStars(film.rating)}</span>
            <span className={styles.visuallyHidden}>
              {t("rating", { rating: film.rating })}
            </span>
          </p>
        </div>
      </div>
      <p className={styles.stub}>
        <span>{t("seat")}</span>
        <span>
          {t("watched", {
            date: formatSessionDate(film.watchedDate, locale, { time: false }),
          })}
        </span>
      </p>
      <p className={styles.stamp}>
        {recommended ? t("recommended") : t("notRecommended")}
      </p>
    </article>
  );
}
