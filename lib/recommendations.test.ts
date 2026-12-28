import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentError } from "./content";
import { getLatestCovers, getRecommendations } from "./recommendations";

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
 * folder, with every cover they cite under public/ unless `missing` names it.
 */
async function setup(
  months: Record<string, Item[]>,
  recaps: Record<string, unknown> = {},
  missing: string[] = [],
): Promise<{ contentDir: string; publicDir: string }> {
  const root = await mkdtemp(path.join(tmpdir(), "recos-"));
  const contentDir = path.join(root, "content");
  const publicDir = path.join(root, "public");
  const folder = path.join(contentDir, "recommandations");
  const files = new Map<string, string>();
  for (const [name, items] of Object.entries(months)) {
    files.set(path.join(folder, name), JSON.stringify({ items }));
    for (const { cover } of items) {
      if (!missing.includes(cover.file)) {
        files.set(path.join(publicDir, cover.file), "");
      }
    }
  }
  for (const [year, recap] of Object.entries(recaps)) {
    files.set(
      path.join(folder, "recap", `${year}.json`),
      JSON.stringify(recap),
    );
  }
  await mkdir(contentDir, { recursive: true });
  await Promise.all([...files].map(([file, body]) => write(file, body)));
  return { contentDir, publicDir };
}

const load = async (
  dirs: { contentDir: string; publicDir: string },
  locale: "fr" | "en" = "fr",
) => getRecommendations(locale, dirs.contentDir, dirs.publicDir);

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
    expect(month?.counts).toEqual({
      favorite: 1,
      recommended: 1,
      notRecommended: 1,
    });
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

  it("refuses a missing cover", async () => {
    const dirs = await setup({ "2026-12.json": [item("x", "2026-12")] }, {}, [
      "recommandations/2026-12/x.webp",
    ]);
    await expect(load(dirs)).rejects.toThrow(
      "missing file public/recommandations/2026-12/x.webp",
    );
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
    expect(y2025?.catchUps).toEqual([]);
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
    expect(
      await getRecommendations("fr", root, path.join(root, "public")),
    ).toEqual({ months: [], years: [] });
  });

  it("reads the real content", async () => {
    await expect(getRecommendations("fr")).resolves.toBeDefined();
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
