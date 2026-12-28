import Image from "next/image";
import { useTranslations } from "next-intl";
import { ExternalLink } from "@/components/ui/external-link";
import type { AppLocale } from "@/i18n/routing";
import { langAttr } from "@/lib/lang-attr";
import type {
  ResolvedRecapFilm,
  ResolvedRecapYear,
  ResolvedRecoItem,
} from "@/lib/recommendations";
import { RatingStars } from "./rating-stars";
import styles from "./recap.module.css";

/** Films of the top shown as posters; the next ones are a folded list. */
const POSTERS = 10;

function FilmList({ films }: { films: ResolvedRecapFilm[] }) {
  return (
    <ol className={styles.list} start={films[0]?.rank}>
      {films.map((film) => (
        <li key={film.rank} data-rank={film.rank}>
          <ExternalLink href={film.url}>{film.title}</ExternalLink>{" "}
          <span className={styles.year}>{film.year}</span>{" "}
          {film.rating !== undefined && <RatingStars rating={film.rating} />}
        </li>
      ))}
    </ol>
  );
}

function FavoriteList({
  items,
  locale,
}: {
  items: ResolvedRecoItem[];
  locale: AppLocale;
}) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.url}>
          <ExternalLink href={item.url} lang={langAttr(item.title, locale)}>
            {item.title.text}
          </ExternalLink>{" "}
          <span className={styles.year}>{item.creator}</span>{" "}
          <RatingStars rating={item.rating} />
        </li>
      ))}
    </ul>
  );
}

/** The recap of a year: ranked films, catch-ups, then favorites by category. */
export function YearRecap({
  recap,
  locale,
}: {
  recap: ResolvedRecapYear;
  locale: AppLocale;
}) {
  const t = useTranslations("RecommendationsPage");
  const { year, topFilms, catchUps, filmFavorites, favorites } = recap;
  const posters = topFilms?.slice(0, POSTERS) ?? [];
  const more = topFilms?.slice(POSTERS) ?? [];
  const lists = [
    ["film", topFilms ? [] : filmFavorites],
    ["book", favorites.book],
    ["series", favorites.series],
    ["game", favorites.game],
  ] as const;
  return (
    <section
      id={year}
      className={styles.recap}
      aria-labelledby={`recap-${year}`}
    >
      <h2 id={`recap-${year}`} className={styles.heading}>
        {t("recap", { year })}
      </h2>
      {posters.length > 0 && (
        <>
          <h3 className={styles.subheading}>{t("topFilms")}</h3>
          <ol className={styles.posters}>
            {posters.map((film) => (
              <li key={film.rank} data-rank={film.rank}>
                <div className={styles.poster}>
                  {film.cover ? (
                    <Image
                      src={film.cover.src}
                      alt=""
                      width={film.cover.width}
                      height={film.cover.height}
                      quality={90}
                      sizes="(max-width: 760px) 150px, 240px"
                    />
                  ) : (
                    <span aria-hidden="true" className={styles.noPoster}>
                      {film.title}
                    </span>
                  )}
                  <span aria-hidden="true" className={styles.rank}>
                    {film.rank}
                  </span>
                </div>
                <ExternalLink href={film.url} className={styles.filmTitle}>
                  {film.title}
                </ExternalLink>
                {film.rating !== undefined && (
                  <RatingStars rating={film.rating} />
                )}
              </li>
            ))}
          </ol>
        </>
      )}
      {more.length > 0 && (
        <details className={styles.more}>
          <summary>
            {t("topFilmsMore", {
              from: more[0]?.rank ?? 0,
              to: more.at(-1)?.rank ?? 0,
            })}
          </summary>
          <FilmList films={more} />
        </details>
      )}
      {catchUps && catchUps.length > 0 && (
        <>
          <h3 className={styles.subheading}>{t("catchUps")}</h3>
          <FilmList films={catchUps} />
        </>
      )}
      {lists.map(
        ([category, items]) =>
          items.length > 0 && (
            <div key={category}>
              <h3 className={styles.subheading}>
                {t(`yearFavorites.${category}`)}
              </h3>
              <FavoriteList items={items} locale={locale} />
            </div>
          ),
      )}
    </section>
  );
}
