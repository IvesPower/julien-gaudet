import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { AppLocale } from "@/i18n/routing";
import {
  assertPublicFile,
  ContentError,
  type ResolvedText,
  resolveText,
  validate,
} from "@/lib/content";
import { isRecommended } from "@/lib/letterboxd-feed";
import {
  type Recap,
  recapSchema,
  type RecoCategory,
  type RecoCover,
  type RecoItem,
  type RecoMonth,
  recoMonthFileSchema,
  recoMonthSchema,
} from "@/lib/schemas";

/**
 * Reads `content/recommandations/` at build time: one file per month and one
 * optional recap per year (`recap/<YYYY>.json`). Server-only.
 */

const FOLDER = "recommandations";
const RECAP_FOLDER = "recap";

export type RecoVerdict = "favorite" | "recommended" | "not-recommended";
export type ResolvedCover = { src: string; width: number; height: number };

export type ResolvedRecoItem = {
  id: string;
  category: RecoCategory;
  title: ResolvedText;
  year: number;
  creator: string;
  platform?: string;
  rating: number;
  verdict: RecoVerdict;
  note?: ResolvedText;
  url: string;
  cover: ResolvedCover;
};

export type ResolvedRecoMonth = {
  /** "2026-12", also the page anchor. */
  month: string;
  favorites: ResolvedRecoItem[];
  others: ResolvedRecoItem[];
  playlist?: { url: string; cover: ResolvedCover };
  counts: { favorite: number; recommended: number; notRecommended: number };
};

export type ResolvedRecapFilm = {
  rank: number;
  title: string;
  year: number;
  url: string;
  rating?: number;
  cover?: ResolvedCover;
};

export type ResolvedRecapYear = {
  /** "2026", also the page anchor. */
  year: string;
  /** From recap/<year>.json; absent while the year has no recap file. */
  topFilms?: ResolvedRecapFilm[];
  catchUps?: ResolvedRecapFilm[];
  /** Film favorites of the year's months, shown only when topFilms is absent. */
  filmFavorites: ResolvedRecoItem[];
  /** Favorites of the year's months by category, newest month first. */
  favorites: Record<"book" | "series" | "game", ResolvedRecoItem[]>;
};

export type ResolvedRecommendations = {
  /** Newest first: the first one is "this month". */
  months: ResolvedRecoMonth[];
  /** Newest first. */
  years: ResolvedRecapYear[];
};

const defaultContentDir = () => path.join(process.cwd(), "content");
const defaultPublicDir = () => path.join(process.cwd(), "public");

async function listJson(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith(".json"))
      .map((e) => e.name)
      .toSorted()
      .toReversed();
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return [];
    }
    throw error;
  }
}

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(file, "utf8"));
}

type RawMonth = { month: string; data: RecoMonth; file: string };

/** Month files, newest first, validated. */
async function readMonths(contentDir: string): Promise<RawMonth[]> {
  const dir = path.join(contentDir, FOLDER);
  const names = await listJson(dir);
  return Promise.all(
    names.map(async (name) => {
      const file = `${FOLDER}/${name}`;
      if (!recoMonthFileSchema.safeParse(name).success) {
        throw new ContentError(file, "", "expected a YYYY-MM.json file name");
      }
      const data = validate(
        recoMonthSchema,
        await readJson(path.join(dir, name)),
        file,
      );
      return { month: name.slice(0, -".json".length), data, file };
    }),
  );
}

const coverOf = (cover: RecoCover): ResolvedCover => ({
  src: `/${cover.file}`,
  width: cover.width,
  height: cover.height,
});

/** Throws when a cover cited by `file` is not under `publicDir`. */
async function checkCover(
  publicDir: string,
  cover: RecoCover,
  file: string,
  field: string,
): Promise<void> {
  const slash = cover.file.lastIndexOf("/");
  await assertPublicFile(
    publicDir,
    cover.file.slice(0, slash),
    cover.file.slice(slash + 1),
    file,
    field,
  );
}

function verdictOf(item: RecoItem): RecoVerdict {
  if (item.favorite) return "favorite";
  return isRecommended(item.rating) ? "recommended" : "not-recommended";
}

function resolveItem(item: RecoItem, locale: AppLocale): ResolvedRecoItem {
  return {
    id: item.id,
    category: item.category,
    title: resolveText(item.title, locale),
    year: item.year,
    creator: item.creator,
    platform: item.platform,
    rating: item.rating,
    verdict: verdictOf(item),
    note: item.note && resolveText(item.note, locale),
    url: item.url,
    cover: coverOf(item.cover),
  };
}

function resolveMonth(raw: RawMonth, locale: AppLocale): ResolvedRecoMonth {
  const items = raw.data.items.map((item) => resolveItem(item, locale));
  const count = (verdict: RecoVerdict) =>
    items.filter((i) => i.verdict === verdict).length;
  return {
    month: raw.month,
    favorites: items.filter((i) => i.verdict === "favorite"),
    others: items.filter((i) => i.verdict !== "favorite"),
    playlist: raw.data.playlist && {
      url: raw.data.playlist.url,
      cover: coverOf(raw.data.playlist.cover),
    },
    counts: {
      favorite: count("favorite"),
      recommended: count("recommended"),
      notRecommended: count("not-recommended"),
    },
  };
}

const resolveRecapFilms = (films: Recap["topFilms"]): ResolvedRecapFilm[] =>
  films.map((film) => ({
    rank: film.rank,
    title: film.title,
    year: film.year,
    url: film.url,
    rating: film.rating,
    cover: film.cover && coverOf(film.cover),
  }));

/** The monthly picks and the yearly recaps, in the page language. */
export async function getRecommendations(
  locale: AppLocale,
  contentDir: string = defaultContentDir(),
  publicDir: string = defaultPublicDir(),
): Promise<ResolvedRecommendations> {
  const rawMonths = await readMonths(contentDir);
  const recapDir = path.join(contentDir, FOLDER, RECAP_FOLDER);
  const recaps = new Map<string, Recap>(
    await Promise.all(
      (await listJson(recapDir)).map(async (name): Promise<[string, Recap]> => {
        const file = `${FOLDER}/${RECAP_FOLDER}/${name}`;
        if (!/^\d{4}\.json$/.test(name)) {
          throw new ContentError(file, "", "expected a YYYY.json file name");
        }
        const recap = validate(
          recapSchema,
          await readJson(path.join(recapDir, name)),
          file,
        );
        return [name.slice(0, 4), recap];
      }),
    ),
  );

  await Promise.all([
    ...rawMonths.flatMap(({ data, file }) => [
      ...data.items.map((item, index) =>
        checkCover(publicDir, item.cover, file, `items.${index}.cover`),
      ),
      ...(data.playlist
        ? [checkCover(publicDir, data.playlist.cover, file, "playlist.cover")]
        : []),
    ]),
    ...[...recaps].flatMap(([year, recap]) =>
      (["topFilms", "catchUps"] as const).flatMap((list) =>
        recap[list].flatMap((film, index) =>
          film.cover
            ? [
                checkCover(
                  publicDir,
                  film.cover,
                  `${FOLDER}/${RECAP_FOLDER}/${year}.json`,
                  `${list}.${index}.cover`,
                ),
              ]
            : [],
        ),
      ),
    ),
  ]);

  const months = rawMonths.map((raw) => resolveMonth(raw, locale));
  const yearIds = [
    ...new Set([...months.map((m) => m.month.slice(0, 4)), ...recaps.keys()]),
  ]
    .toSorted()
    .toReversed();
  const allYears = yearIds.map((year): ResolvedRecapYear => {
    const favorites = months
      .filter((m) => m.month.startsWith(`${year}-`))
      .flatMap((m) => m.favorites);
    const ofCategory = (category: RecoCategory) =>
      favorites.filter((i) => i.category === category);
    const recap = recaps.get(year);
    return {
      year,
      topFilms: recap && resolveRecapFilms(recap.topFilms),
      catchUps: recap && resolveRecapFilms(recap.catchUps),
      filmFavorites: ofCategory("film"),
      favorites: {
        book: ofCategory("book"),
        series: ofCategory("series"),
        game: ofCategory("game"),
      },
    };
  });
  // A year without favorites or lists yet would only show its heading.
  const years = allYears.filter((year) =>
    [
      year.topFilms ?? [],
      year.catchUps ?? [],
      year.filmFavorites,
      ...Object.values(year.favorites),
    ].some((list) => list.length > 0),
  );
  return { months, years };
}

/**
 * Covers of the latest month, favorites first, at most `limit`. The files are
 * not checked: the home regenerates in a function without them; the
 * recommendations page checks them at build time.
 */
export async function getLatestCovers(
  limit: number,
  contentDir: string = defaultContentDir(),
): Promise<ResolvedCover[]> {
  const [latest] = await readMonths(contentDir);
  if (!latest) return [];
  const items = latest.data.items;
  return [
    ...items.filter((i) => i.favorite),
    ...items.filter((i) => !i.favorite),
  ]
    .slice(0, limit)
    .map((item) => coverOf(item.cover));
}
