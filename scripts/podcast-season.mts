// Writes the films of a Pizza Ananar season (content/podcast-saisons/<n>.json)
// from the Letterboxd list "pizza-ananar-saison-<n>" of a data export, with
// Julien's ratings and posters for the top 3.
// Usage: pnpm podcast:season <n> <export-folder> [--poster <rank>=<image> …]
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { format, resolveConfig } from "prettier";
import { readImage, writeCover } from "../lib/recommendations/cover.ts";
import {
  expandHome,
  parsePosterFlags,
} from "../lib/recommendations/export-options.ts";
import {
  parseListExport,
  parseRatings,
} from "../lib/recommendations/letterboxd-export.ts";
import { slugify } from "../lib/recommendations/sources.ts";
import { type PodcastSeason, podcastSeasonSchema } from "../lib/schemas.ts";

const usage =
  "Usage: pnpm podcast:season <n> <export-folder> [--poster <rank>=<image> …]";
/** Only the podium shows posters. */
const POSTERS = 3;

try {
  const { values: flags, positionals } = parseArgs({
    allowPositionals: true,
    options: { poster: { type: "string", multiple: true, default: [] } },
  });
  const [season, folder] = positionals;
  if (!season || !/^[1-9]\d*$/.test(season) || !folder) throw new Error(usage);
  const posters = parsePosterFlags(flags.poster);

  const root = new URL("../", import.meta.url);
  const contentDir = fileURLToPath(new URL("content/podcast-saisons/", root));
  const publicDir = fileURLToPath(new URL("public/", root));
  const seasonFile = join(contentDir, `${season}.json`);

  const list = parseListExport(
    await readFile(
      join(expandHome(folder), "lists", `pizza-ananar-saison-${season}.csv`),
      "utf8",
    ),
  );
  const ratings = parseRatings(
    await readFile(join(expandHome(folder), "ratings.csv"), "utf8"),
  );
  // Posters of the current file, by film link, kept on a new run.
  const previous = new Map(
    existsSync(seasonFile)
      ? podcastSeasonSchema
          .parse(JSON.parse(await readFile(seasonFile, "utf8")))
          .films.map((film) => [film.url, film.cover])
      : [],
  );

  const films = await Promise.all(
    list.map(
      async ({
        position,
        name,
        year,
        url,
      }): Promise<PodcastSeason["films"][number]> => {
        const film: PodcastSeason["films"][number] = {
          rank: position,
          title: name,
          year,
          url,
        };
        const rating = ratings.get(url);
        if (rating !== undefined) film.rating = rating;
        if (position > POSTERS) return film;
        const source = posters.get(position);
        if (source) {
          const file = `podcast/saison-${season}/${slugify(name)}.webp`;
          const image = await readImage(source);
          const size = await writeCover(image, join(publicDir, file));
          film.cover = { file, ...size };
          return film;
        }
        const cover = previous.get(url);
        if (cover) {
          film.cover = cover;
          return film;
        }
        console.warn(
          `No poster for #${position} ${name} (${year}): pass --poster ${position}=<image>.`,
        );
        return film;
      },
    ),
  );

  const checked = podcastSeasonSchema.parse({ films });
  await mkdir(contentDir, { recursive: true });
  await writeFile(
    seasonFile,
    await format(JSON.stringify(checked), {
      ...(await resolveConfig(seasonFile)),
      filepath: seasonFile,
    }),
  );
  console.log(`Season ${season}: ${checked.films.length} films.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
