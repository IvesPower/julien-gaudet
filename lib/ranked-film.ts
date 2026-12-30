import type { AppLocale } from "@/i18n/routing";
import type { ListFilm } from "@/lib/live-lists";
import type { RecoCover } from "@/lib/schemas";

export type ResolvedCover = { src: string; width: number; height: number };

/** A film of a ranked list, in the page language. */
export type ResolvedRecapFilm = {
  rank: number;
  title: string;
  url: string;
  rating?: number;
  cover?: ResolvedCover;
};

export const coverOf = (cover: RecoCover): ResolvedCover => ({
  src: `/${cover.file}`,
  width: cover.width,
  height: cover.height,
});

/** Must match images.remotePatterns in next.config.ts. TMDB posters are 2:3. */
const tmdbCover = (path: string): ResolvedCover => ({
  src: `https://image.tmdb.org/t/p/w780${path}`,
  width: 780,
  height: 1170,
});

/** Title and poster for `locale`; a poster chosen by hand comes first. */
export function resolveFilm(
  { rank, title, url, rating, cover, tmdb }: ListFilm,
  locale: AppLocale,
): ResolvedRecapFilm {
  const poster = tmdb?.poster?.[locale];
  return {
    rank,
    title: locale === "fr" ? (tmdb?.title ?? title) : title,
    url,
    rating,
    cover: cover
      ? coverOf(cover)
      : poster === undefined
        ? undefined
        : tmdbCover(poster),
  };
}
