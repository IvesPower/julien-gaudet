// Adds a pick (or the playlist) to a month of the Recommendations page: writes
// its cover under public/recommandations/<month>/ and its entry in
// content/recommandations/<month>.json.
// Usage: see `usage` below.
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { format, resolveConfig } from "prettier";
import { readFeed } from "../lib/letterboxd-feed.ts";
import { readImage, writeCover } from "../lib/recommendations/cover.ts";
import {
  keepHandWritten,
  upsertItem,
} from "../lib/recommendations/month-file.ts";
import {
  bookFromOpenLibrary,
  findFilm,
  slugify,
  titleFromQuery,
} from "../lib/recommendations/sources.ts";
import {
  profileSchema,
  type RecoItem,
  type RecoMonth,
  recoCategorySchema,
  recoMonthSchema,
} from "../lib/schemas.ts";
import { todayInParis } from "../lib/talks.ts";

const usage = `Usage:
  pnpm recos:add <YYYY-MM> film <title|letterboxd-review-url> --creator <director> [--cover <image-url>]
  pnpm recos:add <YYYY-MM> book <isbn> --rating <n>
    (edition unknown to Open Library: add --title --year --creator --url --cover)
  pnpm recos:add <YYYY-MM> series|game --title <fr> --year <n> --creator <s> --rating <n> --url <url> --cover <image-url> [--platform <s>]
  pnpm recos:add <YYYY-MM> playlist <apple-music-url> --cover <image-url>
Common: --favorite --note <fr> --note-en <en> --title-en <en> --id <kebab-case>
Running it again for the same pick keeps its favorite, sentence, English title and platform unless given again; --no-favorite clears the favorite.
A film out of the feed given by its link also needs --title.
Any of --title --year --creator --rating --url --cover overrides what a source found.
An <image-url> may also be the path of a local file.`;

function fail(message: string): never {
  console.error(`${message}\n\n${usage}`);
  process.exit(1);
}

const { values: flags, positionals } = parseArgs({
  allowNegative: true,
  allowPositionals: true,
  options: {
    title: { type: "string" },
    "title-en": { type: "string" },
    year: { type: "string" },
    creator: { type: "string" },
    platform: { type: "string" },
    rating: { type: "string" },
    url: { type: "string" },
    cover: { type: "string" },
    id: { type: "string" },
    favorite: { type: "boolean" },
    note: { type: "string" },
    "note-en": { type: "string" },
  },
});

const [month, kind, source] = positionals;
if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
  fail("Expected a month as YYYY-MM.");
}

const root = new URL("../", import.meta.url);
const monthFile = fileURLToPath(
  new URL(`content/recommandations/${month}.json`, root),
);
const publicDir = fileURLToPath(new URL("public/", root));

async function saveCover(url: string, name: string) {
  const file = `recommandations/${month}/${name}.webp`;
  const size = await writeCover(await readImage(url), `${publicDir}${file}`);
  return { file, ...size };
}

async function readMonth(): Promise<RecoMonth> {
  // A new month comes out today, unless its file is changed by hand.
  if (!existsSync(monthFile)) return { publishedOn: todayInParis(), items: [] };
  return recoMonthSchema.parse(JSON.parse(await readFile(monthFile, "utf8")));
}

async function writeMonth(data: RecoMonth): Promise<void> {
  const checked = recoMonthSchema.parse(data);
  await mkdir(new URL("content/recommandations/", root), { recursive: true });
  const text = await format(JSON.stringify(checked), {
    ...(await resolveConfig(monthFile)),
    filepath: monthFile,
  });
  await writeFile(monthFile, text);
}

const toNumber = (value: string | undefined) =>
  value === undefined ? undefined : Number(value);

try {
  if (kind === "playlist") {
    if (!source || !flags.cover) fail("A playlist needs its URL and --cover.");
    const data = await readMonth();
    const cover = await saveCover(flags.cover, "playlist");
    await writeMonth({ ...data, playlist: { url: source, cover } });
    console.log(`Playlist of ${month} saved.`);
    process.exit(0);
  }

  const category = recoCategorySchema.safeParse(kind);
  if (!category.success) fail(`Unknown kind "${kind ?? ""}".`);

  let found: Partial<Omit<RecoItem, "cover">> & { coverUrl?: string } = {};
  if (category.data === "film") {
    if (!source) fail("A film needs its title or its Letterboxd review link.");
    const profilePath = new URL("content/profile.json", root);
    const profile = profileSchema.parse(
      JSON.parse(await readFile(profilePath, "utf8")),
    );
    if (!profile.letterboxd) fail("content/profile.json has no letterboxd.");
    const film = findFilm(await readFeed(profile.letterboxd), source);
    if (!film && !flags.cover) {
      fail(
        `Film "${source}" is not in the last entries of the Letterboxd feed: pass --cover and the details by hand.`,
      );
    }
    found = film ?? { category: "film", title: titleFromQuery(source) };
  } else if (category.data === "book") {
    if (!source) fail("A book needs its ISBN.");
    // Open Library knows few French editions: with every detail given by hand,
    // it is not asked.
    const byHand =
      flags.title && flags.year && flags.creator && flags.url && flags.cover;
    if (byHand) {
      found = { category: "book" };
    } else {
      const isbn = source.replaceAll("-", "");
      const json: unknown = await (
        await fetch(
          `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
          { signal: AbortSignal.timeout(20_000) },
        )
      ).json();
      found = bookFromOpenLibrary(json, isbn);
    }
  } else {
    found = { category: category.data };
  }

  const titleFr = flags.title ?? found.title?.fr;
  if (!titleFr) fail("Missing --title.");
  const id = flags.id ?? slugify(titleFr);
  const coverUrl = flags.cover ?? found.coverUrl;
  if (!coverUrl) fail("Missing --cover.");

  const data = await readMonth();
  const { titleEn, ...handWritten } = keepHandWritten(
    data.items.find((item) => item.id === id),
    {
      titleEn: flags["title-en"],
      platform: flags.platform,
      favorite: flags.favorite,
      noteFr: flags.note,
      noteEn: flags["note-en"],
    },
  );
  const englishTitle = titleEn ?? found.title?.en;

  const draft = {
    id,
    category: category.data,
    title: {
      fr: titleFr,
      ...(englishTitle ? { en: englishTitle } : {}),
    },
    year: toNumber(flags.year) ?? found.year,
    creator: flags.creator ?? found.creator,
    rating: toNumber(flags.rating) ?? found.rating,
    ...handWritten,
    url: flags.url ?? found.url,
  };
  const missing = (["year", "creator", "rating", "url"] as const).filter(
    (key) => draft[key] === undefined,
  );
  if (missing.length > 0) {
    fail(`Missing ${missing.map((key) => `--${key}`).join(", ")}.`);
  }

  const cover = await saveCover(coverUrl, id);
  await writeMonth(
    upsertItem(
      data,
      recoMonthSchema.shape.items.element.parse({ ...draft, cover }),
    ),
  );
  console.log(`${titleFr} saved in content/recommandations/${month}.json.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
