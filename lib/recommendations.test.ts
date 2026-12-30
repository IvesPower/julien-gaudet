import { existsSync } from "node:fs";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentError } from "./content";
import type { ListFilm, LiveLists } from "./live-lists";
import {
  getLatestCovers,
  getNewMonth,
  getRecommendations,
} from "./recommendations";

type Item = Record<string, unknown> & {
  cover: { file: string; width: number; height: number };
};

const item = (
  id: string,
  month: string,
  fields: Record<string, unknown> = {},
): Item => ({
  id,
  category: "film",
  title: { fr: id },
  year: 2024,
  creator: "Someone",
  rating: 3.5,
  url: `https://example.com/${id}`,
  cover: {
    file: `recommandations/${month}/${id}.webp`,
    width: 400,
    height: 600,
  },
  ...fields,
});

async function write(file: string, body: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}

/**
 * Writes month files (name → items) and recaps (year → recap) in a fresh
 * folder.
 */
async function setup(
  months: Record<string, Item[]>,
  recaps: Record<string, unknown> = {},
): Promise<{ contentDir: string }> {
  const root = await mkdtemp(path.join(tmpdir(), "recos-"));
  const contentDir = path.join(root, "content");
  const folder = path.join(contentDir, "recommandations");
  const files = new Map<string, string>();
  for (const [name, items] of Object.entries(months)) {
    files.set(path.join(folder, name), JSON.stringify({ items }));
  }
  for (const [year, recap] of Object.entries(recaps)) {
    files.set(
      path.join(folder, "recap", `${year}.json`),
      JSON.stringify(recap),
    );
  }
  await mkdir(contentDir, { recursive: true });
  await Promise.all([...files].map(([file, body]) => write(file, body)));
  return { contentDir };
}

const load = async (
  dirs: { contentDir: string },
  locale: "fr" | "en" = "fr",
  live?: LiveLists,
) => getRecommendations(locale, live, dirs.contentDir);

describe("getRecommendations", () => {
  it("lists the months newest first", async () => {
    const dirs = await setup({
      "2026-11.json": [item("a", "2026-11")],
      "2026-12.json": [item("b", "2026-12")],
    });
    const { months } = await load(dirs);
    expect(months.map((m) => m.month)).toEqual(["2026-12", "2026-11"]);
  });

  it("puts the favorites apart and gives every item its verdict", async () => {
    const dirs = await setup({
      "2026-12.json": [
        item("a", "2026-12"),
        item("b", "2026-12", { favorite: true, rating: 4.5 }),
        item("c", "2026-12", { rating: 2 }),
      ],
    });
    const [month] = (await load(dirs)).months;
    expect(month?.favorites.map((i) => i.id)).toEqual(["b"]);
    expect(month?.others.map((i) => [i.id, i.verdict])).toEqual([
      ["a", "recommended"],
      ["c", "not-recommended"],
    ]);
    expect(month?.favorites[0]?.verdict).toBe("favorite");
  });

  it("keeps a month of disappointments without favorites", async () => {
    const dirs = await setup({
      "2026-12.json": [item("bad", "2026-12", { rating: 2 })],
    });
    const [month] = (await load(dirs)).months;
    expect(month?.favorites).toEqual([]);
    expect(month?.others[0]?.verdict).toBe("not-recommended");
  });

  it("falls back to French where a translation is missing", async () => {
    const dirs = await setup({
      "2026-12.json": [
        item("klara", "2026-12", {
          category: "book",
          title: { fr: "Klara et le Soleil", en: "Klara and the Sun" },
          note: { fr: "Super." },
        }),
      ],
    });
    const [month] = (await load(dirs, "en")).months;
    const [klara] = month?.others ?? [];
    expect(klara?.note).toEqual({ text: "Super.", lang: "fr" });
    expect(klara?.title).toEqual({ text: "Klara and the Sun", lang: "en" });
  });

  it("refuses a misnamed month file", async () => {
    const dirs = await setup({ "decembre.json": [] });
    await expect(load(dirs)).rejects.toThrow(ContentError);
    await expect(load(dirs)).rejects.toThrow("recommandations/decembre.json");
  });

  it("builds the yearly recaps, newest first", async () => {
    const topFilms = [
      { rank: 1, title: "Digger", year: 2025, url: "https://boxd.it/a" },
    ];
    const dirs = await setup(
      {
        "2026-12.json": [
          item("f", "2026-12", { favorite: true }),
          item("k", "2026-12", { category: "book", favorite: true }),
          item("s", "2026-12", { category: "series" }),
        ],
        "2025-06.json": [item("old", "2025-06")],
      },
      { "2025": { topFilms, catchUps: [] } },
    );
    const { years } = await load(dirs);
    expect(years.map((y) => y.year)).toEqual(["2026", "2025"]);
    const [y2026, y2025] = years;
    expect(y2026?.topFilms).toBeUndefined();
    expect(y2026?.filmFavorites.map((i) => i.id)).toEqual(["f"]);
    expect(y2026?.favorites.book.map((i) => i.id)).toEqual(["k"]);
    expect(y2026?.favorites.series).toEqual([]);
    expect(y2025?.topFilms?.[0]?.title).toBe("Digger");
    expect(y2025?.catchUps).toBeUndefined();
  });

  it("shows a recap year that has no month", async () => {
    const film = { rank: 1, title: "A", year: 2024, url: "https://boxd.it/a" };
    const dirs = await setup(
      {},
      { "2024": { topFilms: [], catchUps: [film] } },
    );
    const { years } = await load(dirs);
    expect(years.map((y) => y.year)).toEqual(["2024"]);
  });

  it("leaves out a year with nothing to recap", async () => {
    const dirs = await setup(
      {
        "2027-01.json": [
          item("a", "2027-01"),
          item("b", "2027-01", { rating: 2 }),
        ],
      },
      { "2024": { topFilms: [], catchUps: [] } },
    );
    const { months, years } = await load(dirs);
    expect(months).toHaveLength(1);
    expect(years).toEqual([]);
  });

  it("is empty without any file", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "recos-"));
    expect(await getRecommendations("fr", undefined, root)).toEqual({
      months: [],
      years: [],
    });
  });

  it("merges the live lists, in the page language", async () => {
    const digger = {
      rank: 1,
      title: "Digger",
      year: 2026,
      url: "https://boxd.it/a",
      tmdb: { id: 1, title: "Le Creuseur" },
    };
    const dirs = await setup(
      {},
      { "2026": { topFilms: [digger], catchUps: [] } },
    );
    const added: ListFilm = {
      rank: 1,
      title: "New",
      url: "https://letterboxd.com/n/",
    };
    const live: LiveLists = {
      slugs: ["mon-top-2026", "mes-rattrapages-2027", "watchlist"],
      merge: (slug, stored) =>
        Promise.resolve(
          live.slugs.includes(slug) ? [added].concat(stored) : stored,
        ),
    };
    const { years } = await load(dirs, "fr", live);
    expect(years.map((y) => y.year)).toEqual(["2027", "2026"]);
    expect(years[0]?.topFilms).toBeUndefined();
    expect(years[0]?.catchUps?.map((f) => f.title)).toEqual(["New"]);
    expect(years[1]?.topFilms?.map((f) => f.title)).toEqual([
      "New",
      "Le Creuseur",
    ]);
  });

  // The page is regenerated in a function without public/: checked here.
  it("cites only covers that exist", async () => {
    const { months, years } = await getRecommendations("fr");
    const covers = [
      ...months.flatMap((m) => [
        ...[...m.favorites, ...m.others].map((i) => i.cover),
        m.playlist?.cover,
      ]),
      ...years.flatMap((y) =>
        [...(y.topFilms ?? []), ...(y.catchUps ?? [])].map((f) => f.cover),
      ),
    ];
    const missing = covers
      .flatMap((cover) => (cover?.src.startsWith("/") ? [cover.src] : []))
      .filter((src) => !existsSync(path.join(process.cwd(), "public", src)));
    expect(months.length).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  });

  it("has a poster for every film of the lists", async () => {
    const { years } = await getRecommendations("fr");
    const bare = years
      .flatMap((y) => [y.topFilms ?? [], y.catchUps ?? []].flat())
      .filter((film) => !film.cover);
    expect(bare).toEqual([]);
  });
});

/** Month files (month → publication day) in a fresh folder. */
const publish = async (days: Record<string, string | undefined>) => {
  const { contentDir } = await setup({});
  await Promise.all(
    Object.entries(days).map(([month, publishedOn]) =>
      write(
        path.join(contentDir, "recommandations", `${month}.json`),
        JSON.stringify({ publishedOn, items: [item("a", month)] }),
      ),
    ),
  );
  return contentDir;
};

describe("getNewMonth", () => {
  it.each([
    ["2026-12-31", undefined],
    ["2027-01-01", "2026-12"],
    ["2027-01-07", "2026-12"],
    ["2027-01-08", undefined],
  ])("announces a month for a week: on %s, %s", async (today, month) => {
    const dir = await publish({ "2026-12": "2027-01-01" });
    expect(await getNewMonth(today, dir)).toBe(month);
  });

  it("announces the newest of two months", async () => {
    const dir = await publish({
      "2026-11": "2027-01-02",
      "2026-12": "2027-01-01",
    });
    expect(await getNewMonth("2027-01-03", dir)).toBe("2026-12");
  });

  it("announces nothing without a publication day", async () => {
    const dir = await publish({ "2026-12": undefined });
    expect(await getNewMonth("2027-01-01", dir)).toBeUndefined();
  });
});

describe("getLatestCovers", () => {
  it("gives the favorites' covers first, up to the limit", async () => {
    const dirs = await setup({
      "2026-11.json": [item("old", "2026-11")],
      "2026-12.json": [
        item("a", "2026-12"),
        item("b", "2026-12"),
        item("c", "2026-12", { favorite: true }),
      ],
    });
    const covers = await getLatestCovers(2, dirs.contentDir);
    expect(covers.map((c) => c.src)).toEqual([
      "/recommandations/2026-12/c.webp",
      "/recommandations/2026-12/a.webp",
    ]);
  });

  it("is empty without any month", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "recos-"));
    expect(await getLatestCovers(4, root)).toEqual([]);
  });
});
