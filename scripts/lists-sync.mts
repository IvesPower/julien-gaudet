// oxlint-disable no-await-in-loop -- one film at a time: TMDB limits the requests per second
// Writes every ranked list of the site from a Letterboxd data export: the tops
// ("mon-top-<YYYY>") and catch-ups ("mes-rattrapages-<YYYY>") of each year, and
// the podcast seasons ("pizza-ananar-saison-<n>"), with Julien's ratings and,
// from TMDB, the French titles and the posters.
// Usage: pnpm lists:sync <export-folder> [--tmdb "<title> (<year>)=<id>" …]
//        [--poster <list>:<rank>=<image> …]
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { format, resolveConfig } from "prettier";
import { listTarget } from "../lib/list-target.ts";
import { readImage, writeCover } from "../lib/recommendations/cover.ts";
import {
  expandHome,
  parsePosterFlags,
  parseTmdbFlags,
} from "../lib/recommendations/export-options.ts";
import {
  parseListExport,
  parseRatings,
  rankFilms,
} from "../lib/recommendations/letterboxd-export.ts";
import { slugify } from "../lib/recommendations/sources.ts";
import {
  podcastSeasonSchema,
  type RecapFilm,
  recapSchema,
} from "../lib/schemas.ts";
import { createTmdb, type Tmdb } from "../lib/tmdb.ts";

const usage =
  'Usage: pnpm lists:sync <export-folder> [--tmdb "<title> (<year>)=<id>" …] [--poster <list>:<rank>=<image> …]';

const root = new URL("../", import.meta.url);
const contentDir = fileURLToPath(new URL("content/", root));
const publicDir = fileURLToPath(new URL("public/", root));

const nameOf = (film: RecapFilm) => `${film.title} (${film.year})`;

async function readStored(file: string): Promise<unknown> {
  return existsSync(file)
    ? JSON.parse(await readFile(file, "utf8"))
    : undefined;
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(
    file,
    await format(JSON.stringify(data), {
      ...(await resolveConfig(file)),
      filepath: file,
    }),
  );
}

/** Films TMDB could not settle, with a line of help for each. */
const unsettled = new Map<string, string>();

/** What TMDB says of a film: the chosen id, else the only exact match. */
async function findOnTmdb(
  film: RecapFilm,
  tmdb: Tmdb,
  chosen: Map<string, number>,
): Promise<RecapFilm["tmdb"]> {
  const name = nameOf(film);
  let id = chosen.get(name);
  if (id === undefined) {
    const found = await tmdb.candidates(film.title, film.year);
    if (found.length !== 1) {
      unsettled.set(
        name,
        found.length === 0
          ? "not found"
          : found
              .map(
                (c) =>
                  `${c.id} "${c.title}" ${c.year ?? "?"} https://www.themoviedb.org/movie/${c.id}`,
              )
              .join("\n      "),
      );
      return undefined;
    }
    id = found[0]?.id;
  }
  if (id === undefined) return undefined;
  const details = await tmdb.film(id);
  if (!details.poster) unsettled.set(name, `${id} has no poster`);
  return details;
}

try {
  const { values: flags, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      tmdb: { type: "string", multiple: true, default: [] },
      poster: { type: "string", multiple: true, default: [] },
    },
  });
  const [folder] = positionals;
  if (!folder) throw new Error(usage);
  const posters = parsePosterFlags(flags.poster);
  const chosen = parseTmdbFlags(flags.tmdb);
  const tmdb = createTmdb();
  if (!tmdb) throw new Error("TMDB_API_KEY is missing from .env.local.");

  const exportDir = expandHome(folder);
  const listsDir = join(exportDir, "lists");
  const ratings = parseRatings(
    await readFile(join(exportDir, "ratings.csv"), "utf8"),
  );
  const lists = (await readdir(listsDir)).toSorted().flatMap((name) => {
    const slug = name.replace(/\.csv$/, "");
    const target = listTarget(slug);
    return target ? [{ slug, ...target }] : [];
  });
  if (lists.length === 0) throw new Error(`No known list in ${listsDir}.`);

  const complete = async (
    slug: string,
    coverDir: string,
    stored: RecapFilm[],
  ): Promise<RecapFilm[]> => {
    const films = rankFilms(
      parseListExport(await readFile(join(listsDir, `${slug}.csv`), "utf8")),
      ratings,
    );
    const previous = new Map(stored.map((film) => [film.url, film]));
    const done: RecapFilm[] = [];
    for (const film of films) {
      const old = previous.get(film.url);
      const found =
        old?.tmdb && !chosen.has(nameOf(film))
          ? old.tmdb
          : await findOnTmdb(film, tmdb, chosen);
      const source = posters.get(`${slug}:${film.rank}`);
      let cover = old?.cover;
      if (source) {
        const file = `${coverDir}/${slugify(film.title)}.webp`;
        cover = {
          file,
          ...(await writeCover(await readImage(source), join(publicDir, file))),
        };
      }
      done.push({
        ...film,
        ...(cover ? { cover } : {}),
        ...(found ? { tmdb: found } : {}),
      });
      // A film with its own poster only needs TMDB for its French title.
      if (cover && found) unsettled.delete(nameOf(film));
    }
    console.log(`${slug}: ${done.length} films.`);
    return done;
  };

  for (const { slug, kind, key } of lists) {
    if (kind === "season") {
      const file = join(contentDir, "podcast-saisons", `${key}.json`);
      const stored = podcastSeasonSchema
        .optional()
        .parse(await readStored(file));
      const films = await complete(
        slug,
        `podcast/saison-${key}`,
        stored?.films ?? [],
      );
      await writeJson(file, podcastSeasonSchema.parse({ films }));
    } else {
      const file = join(contentDir, "recommandations/recap", `${key}.json`);
      const recap = recapSchema.optional().parse(await readStored(file)) ?? {
        topFilms: [],
        catchUps: [],
      };
      const list = kind === "top" ? "topFilms" : "catchUps";
      const films = await complete(
        slug,
        `recommandations/recap/${key}`,
        recap[list],
      );
      await writeJson(file, recapSchema.parse({ ...recap, [list]: films }));
    }
  }

  if (unsettled.size > 0) {
    console.warn(
      `\n${unsettled.size} films to settle with --tmdb "<title> (<year>)=<id>" or --poster:`,
    );
    for (const [name, help] of unsettled)
      console.warn(`- ${name}\n      ${help}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
