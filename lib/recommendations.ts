import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { AppLocale } from "@/i18n/routing";
import {
  ContentError,
  type ResolvedText,
  resolveText,
  validate,
} from "@/lib/content";
import { isRecommended } from "@/lib/letterboxd-feed";
import { listSlug, listTarget } from "@/lib/list-target";
import type { LiveLists } from "@/lib/live-lists";
import {
  coverOf,
  type ResolvedCover,
  type ResolvedRecapFilm,
  resolveFilm,
} from "@/lib/ranked-film";
import {
  type Recap,
  recapSchema,
  type RecoCategory,
  type RecoItem,
  type RecoMonth,
  recoMonthFileSchema,
  recoMonthSchema,
} from "@/lib/schemas";

/**
 * Reads `content/recommandations/`: one file per month and one optional recap
 * per year (`recap/<YYYY>.json`), kept current by the live lists. Server-only.
 * The unit tests check that the covers exist: the page regenerates in a
 * function without them.
 */

const FOLDER = "recommandations";
const RECAP_FOLDER = "recap";

export type RecoVerdict = "favorite" | "recommended" | "not-recommended";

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
};

export type ResolvedRecapYear = {
  /** "2026", also the page anchor. */
  year: string;
  /** From the Letterboxd lists of the year; absent while there is none. */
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
  return {
    month: raw.month,
    favorites: items.filter((i) => i.verdict === "favorite"),
    others: items.filter((i) => i.verdict !== "favorite"),
    playlist: raw.data.playlist && {
      url: raw.data.playlist.url,
      cover: coverOf(raw.data.playlist.cover),
    },
  };
}

/**
 * The monthly picks and the yearly recaps, in the page language. `live` brings
 * the lists up to date, new years included; without it, they are as stored.
 */
export async function getRecommendations(
  locale: AppLocale,
  live?: LiveLists,
  contentDir: string = defaultContentDir(),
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

  const months = rawMonths.map((raw) => resolveMonth(raw, locale));
  const yearIds = [
    ...new Set([
      ...months.map((m) => m.month.slice(0, 4)),
      ...recaps.keys(),
      ...(live?.slugs ?? []).flatMap((slug) => {
        const target = listTarget(slug);
        return target && target.kind !== "season" ? [target.key] : [];
      }),
    ]),
  ]
    .toSorted()
    .toReversed();
  /** The films of a list; undefined rather than empty. */
  const filmsOf = async (kind: "top" | "catch-ups", year: string) => {
    const recap = recaps.get(year);
    const stored = recap?.[kind === "top" ? "topFilms" : "catchUps"] ?? [];
    const films =
      (await live?.merge(listSlug({ kind, key: year }), stored)) ?? stored;
    return films.length > 0
      ? films.map((film) => resolveFilm(film, locale))
      : undefined;
  };
  const resolveYear = async (year: string): Promise<ResolvedRecapYear> => {
    const [topFilms, catchUps] = await Promise.all([
      filmsOf("top", year),
      filmsOf("catch-ups", year),
    ]);
    const favorites = months
      .filter((m) => m.month.startsWith(`${year}-`))
      .flatMap((m) => m.favorites);
    const ofCategory = (category: RecoCategory) =>
      favorites.filter((i) => i.category === category);
    return {
      year,
      topFilms,
      catchUps,
      filmFavorites: ofCategory("film"),
      favorites: {
        book: ofCategory("book"),
        series: ofCategory("series"),
        game: ofCategory("game"),
      },
    };
  };
  const allYears = await Promise.all(yearIds.map(resolveYear));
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

/** Days the home page announces a month, the first one included. */
const NEW_DAYS = 7;

/** The newest month that came out in the last week ("2026-11"), if any. */
export async function getNewMonth(
  today: string,
  contentDir: string = defaultContentDir(),
): Promise<string | undefined> {
  const months = await readMonths(contentDir);
  return months.find(({ data: { publishedOn } }) => {
    if (!publishedOn) return false;
    const age = (Date.parse(today) - Date.parse(publishedOn)) / 86_400_000;
    return age >= 0 && age < NEW_DAYS;
  })?.month;
}

/**
 * Covers of the latest month, favorites first, at most `limit`.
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
