import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { AppLocale } from "@/i18n/routing";
import { ContentError, validate } from "@/lib/content";
import { listSlug, listTarget } from "@/lib/list-target";
import type { ListFilm, LiveLists } from "@/lib/live-lists";
import { type ResolvedRecapFilm, resolveFilm } from "@/lib/ranked-film";
import { podcastSeasonSchema } from "@/lib/schemas";

const FOLDER = "podcast-saisons";

export type PodcastSeasonTop = {
  season: number;
  /** From best to worst. */
  films: ResolvedRecapFilm[];
};

const defaultContentDir = () => path.join(process.cwd(), "content");

/**
 * The films of each podcast season, latest season first, from
 * `content/podcast-saisons/<n>.json`, brought up to date by `live`, new seasons
 * included. Server-only. Posters are checked by the
 * unit tests: the page regenerates in a function without them.
 */
export async function getPodcastSeasons(
  locale: AppLocale,
  live?: LiveLists,
  contentDir: string = defaultContentDir(),
): Promise<PodcastSeasonTop[]> {
  const stored = await readSeasons(contentDir);
  for (const slug of live?.slugs ?? []) {
    const target = listTarget(slug);
    const season = Number(target?.key);
    if (target?.kind === "season" && !stored.has(season)) {
      stored.set(season, []);
    }
  }
  const seasons = await Promise.all(
    [...stored].map(async ([season, films]): Promise<PodcastSeasonTop> => {
      const slug = listSlug({ kind: "season", key: String(season) });
      const current = (await live?.merge(slug, films)) ?? films;
      return {
        season,
        films: current.map((film) => resolveFilm(film, locale)),
      };
    }),
  );
  return seasons
    .filter(({ films }) => films.length > 0)
    .toSorted((a, b) => b.season - a.season);
}

/** The season files: number → films. */
async function readSeasons(
  contentDir: string,
): Promise<Map<number, ListFilm[]>> {
  const dir = path.join(contentDir, FOLDER);
  let names: string[];
  try {
    names = (await readdir(dir)).filter((name) => name.endsWith(".json"));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return new Map();
    }
    throw error;
  }
  const seasons = await Promise.all(
    names.map(async (name): Promise<[number, ListFilm[]]> => {
      const file = `${FOLDER}/${name}`;
      const season = /^([1-9]\d*)\.json$/.exec(name)?.[1];
      if (!season) {
        throw new ContentError(file, "", "expected a <season>.json file name");
      }
      const { films } = validate(
        podcastSeasonSchema,
        JSON.parse(await readFile(path.join(dir, name), "utf8")),
        file,
      );
      return [Number(season), films];
    }),
  );
  return new Map(seasons);
}
