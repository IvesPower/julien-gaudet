import { normalizeTitle, yearInSlug } from "./film-title.ts";
import {
  type FeedListFilm,
  type FeedRating,
  parseFeedLists,
  parseFeedRatings,
  readFeed,
} from "./letterboxd-feed.ts";
import type { RecapFilm } from "./schemas.ts";
import { createTmdb, type Tmdb } from "./tmdb.ts";

/**
 * Keeps the lists of the repository current between two exports: the profile
 * feed holds the first 10 films of each list and the latest ratings.
 */

/** A film of a list; one that is new in the feed may have no known year. */
export type ListFilm = Omit<RecapFilm, "year"> & { year?: number };

export type LiveLists = {
  /** Slugs of the lists in the feed, e.g. "mon-top-2026". */
  slugs: string[];
  /**
   * The current films of a list: those of the feed in their order, then the
   * stored ones it does not show, renumbered. Never throws.
   */
  merge: (slug: string, stored: ListFilm[]) => Promise<ListFilm[]>;
};

type Wanted = { title: string; year?: number; tmdbId?: number };

const near = (a: number, b: number) => Math.abs(a - b) <= 1;

/** The film of `films` that is `wanted`: same TMDB id, else title and year. */
function findFilm(films: ListFilm[], wanted: Wanted): ListFilm | undefined {
  const byId =
    wanted.tmdbId !== undefined &&
    films.find((film) => film.tmdb?.id === wanted.tmdbId);
  if (byId) return byId;
  const { year } = wanted;
  const title = normalizeTitle(wanted.title);
  const named = films.filter((film) => normalizeTitle(film.title) === title);
  if (year === undefined) return named[0];
  return (
    named.find((film) => film.year === year) ??
    named.find((film) => film.year === undefined || near(film.year, year))
  );
}

const reasonOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/** A film the repository does not know yet, with what TMDB says of it. */
async function newFilm(
  { title, url }: FeedListFilm,
  wanted: Wanted,
  tmdb: Tmdb | undefined,
): Promise<Omit<ListFilm, "rank">> {
  const film = {
    title,
    ...(wanted.year === undefined ? {} : { year: wanted.year }),
    url,
  };
  if (!tmdb) return film;
  try {
    let id = wanted.tmdbId;
    if (id === undefined) {
      const found = await tmdb.candidates(title, wanted.year);
      // Two films with this title: no guess, no wrong poster.
      id = found.length === 1 ? found[0]?.id : undefined;
    }
    return id === undefined ? film : { ...film, tmdb: await tmdb.film(id) };
  } catch (error) {
    console.warn(`lists: no poster for "${title}" (${reasonOf(error)})`);
    return film;
  }
}

async function mergeList(
  feed: FeedListFilm[],
  stored: ListFilm[],
  ratings: FeedRating[],
  tmdb: Tmdb | undefined,
): Promise<ListFilm[]> {
  const left = [...stored];
  const take = (wanted: Wanted): ListFilm | undefined => {
    const film = findFilm(left, wanted);
    if (film) left.splice(left.indexOf(film), 1);
    return film;
  };

  const heads = feed.map((film) => {
    const rating = ratings.find((r) => r.slug === film.slug);
    const wanted: Wanted = {
      title: film.title,
      year: rating?.year ?? yearInSlug(film.slug, film.title),
      tmdbId: rating?.tmdbId,
    };
    return { film, wanted, known: take(wanted) };
  });
  const fresh = await Promise.all(
    heads.map(({ film, wanted, known }) =>
      known ? undefined : newFilm(film, wanted, tmdb),
    ),
  );
  const first = heads.map(({ film, known }, index) => {
    if (known) return known;
    const found = fresh[index] ?? { title: film.title, url: film.url };
    // Letterboxd can rename a film: TMDB then tells it is a stored one.
    const renamed = found.tmdb
      ? left.find((other) => other.tmdb?.id === found.tmdb?.id)
      : undefined;
    if (renamed) left.splice(left.indexOf(renamed), 1);
    return { ...renamed, ...found };
  });

  const films: ListFilm[] = [...first, ...left].map((film, index) => ({
    ...film,
    rank: index + 1,
  }));
  // Oldest first: the newest rating of a film watched again wins.
  for (const { rating, ...wanted } of ratings.toReversed()) {
    const film = findFilm(films, wanted);
    if (film) film.rating = rating;
  }
  return films;
}

/**
 * The lists of `username` as its feed shows them now, or undefined when the
 * feed cannot be read: the site then shows the lists of the repository.
 */
export async function getLiveLists(
  username: string | undefined,
  env: Record<string, string | undefined> = process.env,
): Promise<LiveLists | undefined> {
  if (!username) return undefined;
  try {
    const xml = await readFeed(username, env);
    const lists = new Map(
      parseFeedLists(xml).map(({ slug, films }) => [slug, films]),
    );
    const ratings = parseFeedRatings(xml);
    const tmdb = createTmdb(env);
    return {
      slugs: [...lists.keys()],
      merge: (slug, stored) =>
        mergeList(lists.get(slug) ?? [], stored, ratings, tmdb),
    };
  } catch (error) {
    console.warn(`lists: feed not read (${reasonOf(error)})`);
    return undefined;
  }
}
