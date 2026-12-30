import { useTranslations } from "next-intl";
import { ExternalLink } from "@/components/ui/external-link";
import type { ResolvedRecapFilm } from "@/lib/ranked-film";
import { PosterFrame } from "./poster-frame";
import { RatingStars } from "./rating-stars";
import styles from "./ranked-films.module.css";

function PosterItem({
  film,
  sizes,
}: {
  film: ResolvedRecapFilm;
  sizes: string;
}) {
  return (
    <li data-rank={film.rank} data-enter="">
      <div className={styles.poster}>
        {film.cover ? (
          <PosterFrame cover={film.cover} alt="" sizes={sizes} />
        ) : (
          <span aria-hidden="true" className={styles.noPoster} data-poster="">
            {film.title}
          </span>
        )}
        <span aria-hidden="true" className={styles.rank}>
          {film.rank}
        </span>
      </div>
      <div>
        <ExternalLink href={film.url} className={styles.filmTitle}>
          {film.title}
        </ExternalLink>
        {film.rating !== undefined && <RatingStars rating={film.rating} />}
      </div>
    </li>
  );
}

/** The top 3, side by side, the first one in the middle and larger. */
function Podium({ films }: { films: ResolvedRecapFilm[] }) {
  return (
    <ol className={styles.podium}>
      {films.map((film) => (
        <PosterItem
          key={film.rank}
          film={film}
          sizes="(max-width: 760px) 40vw, 360px"
        />
      ))}
    </ol>
  );
}

/** The next films, as smaller posters. */
function PosterRow({ films }: { films: ResolvedRecapFilm[] }) {
  return (
    <ol className={styles.posters} start={films[0]?.rank}>
      {films.map((film) => (
        <PosterItem
          key={film.rank}
          film={film}
          sizes="(max-width: 760px) 33vw, (max-width: 1000px) 25vw, 170px"
        />
      ))}
    </ol>
  );
}

/** Films on the podium, then shown as posters; the rest is folded. */
const PODIUM = 3;
const POSTERS = 10;

/** A ranked list, a poster for each film: the first 10, then the rest folded. */
export function RankedFilms({
  films,
  podium = false,
}: {
  films: ResolvedRecapFilm[];
  /** True to put the top 3 on a podium. */
  podium?: boolean;
}) {
  const t = useTranslations("RecommendationsPage");
  const onPodium = podium ? films.slice(0, PODIUM) : [];
  const shown = films.slice(onPodium.length, POSTERS);
  const more = films.slice(POSTERS);
  return (
    <>
      {onPodium.length > 0 && <Podium films={onPodium} />}
      {shown.length > 0 && <PosterRow films={shown} />}
      {more.length > 0 && (
        <details className={styles.more} data-enter="">
          <summary>
            {t("moreFilms", {
              count: more.length,
              from: POSTERS + 1,
              to: films.length,
            })}
          </summary>
          <PosterRow films={more} />
        </details>
      )}
    </>
  );
}
