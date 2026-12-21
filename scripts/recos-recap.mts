// Writes the recap of a year (content/recommandations/recap/<YYYY>.json) from
// the Letterboxd lists "mon-top-<YYYY>" and "mes-rattrapages-<YYYY>" of a data
// export, with posters for the first 10 films of the top.
// Usage: pnpm recos:recap <YYYY> <export-folder> [--poster <rank>=<image-url> …]
import { existsSync } from "node:fs";
import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { format, resolveConfig } from "prettier";
import { writeCover } from "../lib/recommendations/cover.ts";
import {
  buildRecap,
  type ExportFilm,
  parseListExport,
  parseRatings,
} from "../lib/recommendations/letterboxd-export.ts";
import { slugify } from "../lib/recommendations/sources.ts";
import {
  type RecapFilm,
  type RecoCover,
  recapSchema,
  recoMonthSchema,
} from "../lib/schemas.ts";

const usage =
  "Usage: pnpm recos:recap <YYYY> <export-folder> [--poster <rank>=<image-url> …]";
/** Only the first films of the top are shown as posters. */
const POSTERS = 10;

function fail(message: string): never {
  console.error(`${message}\n${usage}`);
  process.exit(1);
}

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: { poster: { type: "string", multiple: true, default: [] } },
});
const [year, folder] = positionals;
if (!year || !/^\d{4}$/.test(year)) fail("Expected a year as YYYY.");
if (!folder) fail("Expected the folder of the Letterboxd export.");
const exportDir =
  folder === "~" || folder.startsWith("~/")
    ? join(homedir(), folder.slice(1))
    : folder;

const posters = new Map<number, string>();
for (const value of flags.poster) {
  const match = /^(\d+)=(https:\/\/.+)$/.exec(value);
  if (!match?.[1] || !match[2]) fail(`Invalid --poster "${value}".`);
  posters.set(Number(match[1]), match[2]);
}

const root = new URL("../", import.meta.url);
const contentDir = fileURLToPath(new URL("content/recommandations/", root));
const publicDir = fileURLToPath(new URL("public/", root));
const recapFile = join(contentDir, "recap", `${year}.json`);

async function readList(name: string): Promise<ExportFilm[]> {
  const file = join(exportDir, "lists", `${name}.csv`);
  if (!existsSync(file)) {
    console.warn(`No list ${name}: its part of the recap stays empty.`);
    return [];
  }
  return parseListExport(await readFile(file, "utf8"));
}

/** Covers of the films already picked in a month, by "title|year". */
async function monthCovers(): Promise<Map<string, RecoCover>> {
  const covers = new Map<string, RecoCover>();
  const names = existsSync(contentDir) ? await readdir(contentDir) : [];
  const months = await Promise.all(
    names
      .filter((name) => /^\d{4}-\d{2}\.json$/.test(name))
      .map(async (name) =>
        recoMonthSchema.parse(
          JSON.parse(await readFile(join(contentDir, name), "utf8")),
        ),
      ),
  );
  for (const item of months.flatMap((m) => m.items)) {
    if (item.category === "film") {
      covers.set(`${item.title.fr.toLowerCase()}|${item.year}`, item.cover);
    }
  }
  return covers;
}

/** Covers of the current recap file, by film link, kept on a new run. */
async function previousCovers(): Promise<Map<string, RecoCover>> {
  if (!existsSync(recapFile)) return new Map();
  const recap = recapSchema.parse(
    JSON.parse(await readFile(recapFile, "utf8")),
  );
  return new Map(
    recap.topFilms.flatMap((f) => (f.cover ? [[f.url, f.cover]] : [])),
  );
}

async function posterOf(
  film: RecapFilm,
  picked: Map<string, RecoCover>,
  previous: Map<string, RecoCover>,
): Promise<RecoCover | undefined> {
  const file = `recommandations/recap/${year}/${slugify(film.title)}.webp`;
  const url = posters.get(film.rank);
  if (url) {
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    const size = await writeCover(
      Buffer.from(await res.arrayBuffer()),
      join(publicDir, file),
    );
    return { file, ...size };
  }
  const kept = previous.get(film.url);
  if (kept) return kept;
  const fromMonth = picked.get(`${film.title.toLowerCase()}|${film.year}`);
  if (fromMonth) {
    await mkdir(join(publicDir, `recommandations/recap/${year}`), {
      recursive: true,
    });
    await copyFile(join(publicDir, fromMonth.file), join(publicDir, file));
    return { ...fromMonth, file };
  }
  console.warn(
    `No poster for #${film.rank} ${film.title} (${film.year}): pass --poster ${film.rank}=<image-url>.`,
  );
  return undefined;
}

try {
  const ratingsFile = join(exportDir, "ratings.csv");
  const ratings = existsSync(ratingsFile)
    ? parseRatings(await readFile(ratingsFile, "utf8"))
    : new Map<string, number>();
  const recap = buildRecap(
    await readList(`mon-top-${year}`),
    await readList(`mes-rattrapages-${year}`),
    ratings,
  );
  const [picked, previous] = await Promise.all([
    monthCovers(),
    previousCovers(),
  ]);
  const topFilms = await Promise.all(
    recap.topFilms.map(async (film) => {
      if (film.rank > POSTERS) return film;
      const cover = await posterOf(film, picked, previous);
      return cover ? { ...film, cover } : film;
    }),
  );
  const checked = recapSchema.parse({ ...recap, topFilms });
  await mkdir(join(contentDir, "recap"), { recursive: true });
  const text = await format(JSON.stringify(checked), {
    ...(await resolveConfig(recapFile)),
    filepath: recapFile,
  });
  await writeFile(recapFile, text);
  console.log(
    `Recap ${year}: ${checked.topFilms.length} top films, ${checked.catchUps.length} catch-ups.`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
