import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { ContentError, validate } from "@/lib/content";
import type { ResolvedRecapFilm } from "@/lib/recommendations";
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
 * `content/podcast-saisons/<n>.json`. Server-only. Posters are checked by the
 * unit tests: the page regenerates in a function without them.
 */
export async function getPodcastSeasons(
  contentDir: string = defaultContentDir(),
): Promise<PodcastSeasonTop[]> {
  const dir = path.join(contentDir, FOLDER);
  let names: string[];
  try {
    names = (await readdir(dir)).filter((name) => name.endsWith(".json"));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return [];
    }
    throw error;
  }
  const seasons = await Promise.all(
    names.map(async (name): Promise<PodcastSeasonTop> => {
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
      return {
        season: Number(season),
        films: films.map(({ rank, title, year, url, rating, cover }) => ({
          rank,
          title,
          year,
          url,
          rating,
          cover: cover && {
            src: `/${cover.file}`,
            width: cover.width,
            height: cover.height,
          },
        })),
      };
    }),
  );
  return seasons.toSorted((a, b) => b.season - a.season);
}
