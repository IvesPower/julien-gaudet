import { readFile } from "node:fs/promises";
import { z } from "zod";
import { normalizeTitle } from "./film-title.ts";
import { type TmdbFilm, tmdbPosterPathSchema } from "./schemas.ts";

/**
 * Reads films from TMDB (https://developer.themoviedb.org/docs). Server-only:
 * the key goes in the request and never in an error or a log.
 */

type Env = Record<string, string | undefined>;

/** A film of a search, before its details are read. */
export type TmdbCandidate = { id: number; title: string; year?: number };

export type Tmdb = {
  /** French title and posters of a film. Throws when TMDB does not answer. */
  film: (id: number) => Promise<TmdbFilm>;
  /**
   * Every film with exactly this title, original or English. With a year,
   * those of that year, else those a year apart (festivals, then theaters).
   */
  candidates: (title: string, year?: number) => Promise<TmdbCandidate[]>;
};

const movieSchema = z.object({
  id: z.int().positive(),
  title: z.string().min(1),
  poster_path: tmdbPosterPathSchema.nullable().catch(null),
});

const searchSchema = z.object({
  total_pages: z.int(),
  results: z.array(
    z.object({
      id: z.int().positive(),
      title: z.string(),
      original_title: z.string(),
      release_date: z.string().optional(),
    }),
  ),
});

/** More pages than this for one title: too common to tell the films apart. */
const MAX_PAGES = 5;

const isLatin = (title: string) =>
  !/\p{L}/u.test(title) || /\p{Script=Latin}/u.test(title);

type Get = (path: string, params: Record<string, string>) => Promise<unknown>;

function networkGet(key: string): Get {
  return async (path, params) => {
    const query = new URLSearchParams({ ...params, api_key: key });
    let res: Response;
    try {
      res = await fetch(`https://api.themoviedb.org/3${path}?${query}`, {
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      // Without the cause: it could show the address, and the key in it.
      throw new Error(`TMDB ${path} unreachable`);
    }
    if (!res.ok) throw new Error(`TMDB ${path} answered ${res.status}`);
    return res.json();
  };
}

/** Answers from a file, keyed by path, then query or language when it matters. */
function fixtureGet(file: string): Get {
  return async (path, params) => {
    const answers = z
      .record(z.string(), z.unknown())
      .parse(JSON.parse(await readFile(file, "utf8")));
    const answer =
      answers[`${path} ${params.query ?? params.language}`] ?? answers[path];
    if (answer === undefined) throw new Error(`TMDB ${path} not in fixture`);
    return answer;
  };
}

/** The client, or undefined without a key. */
export function createTmdb(env: Env = process.env): Tmdb | undefined {
  const get = env.TMDB_FIXTURE_FILE
    ? fixtureGet(env.TMDB_FIXTURE_FILE)
    : env.TMDB_API_KEY
      ? networkGet(env.TMDB_API_KEY)
      : undefined;
  if (!get) return undefined;

  const movie = async (id: number, language: string) =>
    movieSchema.parse(await get(`/movie/${id}`, { language }));

  const search = async (
    title: string,
    filter: Record<string, string> = {},
  ): Promise<TmdbCandidate[]> => {
    const page = async (number: number) =>
      searchSchema.parse(
        await get("/search/movie", {
          query: title,
          language: "en-US",
          ...filter,
          page: String(number),
        }),
      );
    const first = await page(1);
    if (first.total_pages > MAX_PAGES) return [];
    const others = await Promise.all(
      Array.from({ length: Math.max(0, first.total_pages - 1) }, (_, index) =>
        page(index + 2),
      ),
    );
    const wanted = normalizeTitle(title);
    return [first, ...others]
      .flatMap(({ results }) => results)
      .filter((film) =>
        [film.title, film.original_title].some(
          (name) => normalizeTitle(name) === wanted,
        ),
      )
      .map((film) => ({
        id: film.id,
        title: film.title,
        ...(film.release_date
          ? { year: Number(film.release_date.slice(0, 4)) }
          : {}),
      }));
  };

  const ofYear = async (title: string, year: number) =>
    (await search(title, { primary_release_year: String(year) })).filter(
      (film) => film.year === year,
    );

  return {
    film: async (id) => {
      const [fr, en] = await Promise.all([
        movie(id, "fr-FR"),
        movie(id, "en-US"),
      ]);
      const frPoster = fr.poster_path ?? en.poster_path;
      const enPoster = en.poster_path ?? fr.poster_path;
      return {
        id,
        title: isLatin(fr.title) ? fr.title : en.title,
        ...(frPoster && enPoster
          ? { poster: { fr: frPoster, en: enPoster } }
          : {}),
      };
    },
    candidates: async (title, year) => {
      if (year === undefined) return search(title);
      const exact = await ofYear(title, year);
      if (exact.length > 0) return exact;
      const near = await Promise.all([
        ofYear(title, year - 1),
        ofYear(title, year + 1),
      ]);
      return near.flat();
    },
  };
}
