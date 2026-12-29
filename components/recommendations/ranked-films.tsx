import { ExternalLink } from "@/components/ui/external-link";
import type { ResolvedRecapFilm } from "@/lib/recommendations";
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
export function Podium({ films }: { films: ResolvedRecapFilm[] }) {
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
export function PosterRow({ films }: { films: ResolvedRecapFilm[] }) {
  return (
    <ol className={styles.posters} start={films[0]?.rank}>
      {films.map((film) => (
        <PosterItem
          key={film.rank}
          film={film}
          sizes="(max-width: 760px) 130px, (max-width: 1000px) 25vw, 170px"
        />
      ))}
    </ol>
  );
}

/** The other films, as text. */
export function FilmList({ films }: { films: ResolvedRecapFilm[] }) {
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
