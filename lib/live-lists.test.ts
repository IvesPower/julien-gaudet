import { writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getLiveLists, type ListFilm } from "./live-lists";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

type FeedFilm = [slug: string, title: string];

const list = (slug: string, films: FeedFilm[]) =>
  `<item><title>${slug}</title><link>https://letterboxd.com/ivespower/list/${slug}/</link><guid isPermaLink="false">letterboxd-list-1</guid><description><![CDATA[ <p>Intro <a href="https://example.com/">x</a></p> <ul>${films
    .map(
      ([film, title]) =>
        `<li> <a href="https://letterboxd.com/film/${film}/">${title}</a> </li>`,
    )
    .join(
      "",
    )}</ul> <p>...plus 9 more. <a href="https://letterboxd.com/ivespower/list/${slug}/">View the full list on Letterboxd</a>.</p> ]]></description></item>`;

const rated = (
  slug: string,
  title: string,
  year: number,
  rating: string,
  id?: number,
) =>
  `<item><title>x</title><link>https://letterboxd.com/ivespower/film/${slug}/1/</link><guid>letterboxd-review-1</guid><letterboxd:filmTitle>${title}</letterboxd:filmTitle><letterboxd:filmYear>${year}</letterboxd:filmYear><letterboxd:memberRating>${rating}</letterboxd:memberRating>${id ? `<tmdb:movieId>${id}</tmdb:movieId>` : ""}</item>`;

async function live(items: string[], tmdb: Record<string, unknown> = {}) {
  const dir = path.join(tmpdir(), `live-${crypto.randomUUID()}`);
  await writeFile(
    `${dir}.xml`,
    `<rss><channel><title>T</title>${items.join("")}</channel></rss>`,
  );
  await writeFile(`${dir}.json`, JSON.stringify(tmdb));
  const lists = await getLiveLists("IvesPower", {
    LETTERBOXD_FEED_FILE: `${dir}.xml`,
    TMDB_FIXTURE_FILE: `${dir}.json`,
  });
  if (!lists) throw new Error("No live lists");
  return lists;
}

const film = (
  rank: number,
  title: string,
  year: number,
  more: Partial<ListFilm> = {},
): ListFilm => ({
  rank,
  title,
  year,
  url: `https://boxd.it/${rank}`,
  ...more,
});

const titles = (films: ListFilm[]) => films.map((f) => `${f.rank} ${f.title}`);

const TOP = "mon-top-2026";

describe("merge", () => {
  it("puts the films of the feed first, then the stored ones, renumbered", async () => {
    const lists = await live([
      list(TOP, [
        ["c", "C"],
        ["a", "A"],
      ]),
    ]);
    const stored = [film(1, "A", 2026), film(2, "B", 2026), film(3, "C", 2026)];
    const merged = await lists.merge(TOP, stored);
    expect(titles(merged)).toEqual(["1 C", "2 A", "3 B"]);
    expect(merged[0]?.url).toBe("https://boxd.it/3");
  });

  it("takes the newest rating, below the first ten too", async () => {
    const lists = await live([
      list(TOP, [["a", "A"]]),
      rated("a", "A", 2026, "4.0"),
      rated("b", "B", 2026, "2.5"),
      rated("a", "A", 2026, "1.0"),
    ]);
    const merged = await lists.merge(TOP, [
      film(1, "A", 2026, { rating: 3 }),
      film(2, "B", 2026, { rating: 5 }),
      film(3, "C", 2026, { rating: 0.5 }),
    ]);
    expect(merged.map((f) => f.rating)).toEqual([4, 2.5, 0.5]);
  });

  it("does not give a remake the rating of its original", async () => {
    const lists = await live([rated("nosferatu", "Nosferatu", 1922, "5.0")]);
    const [merged] = await lists.merge(TOP, [film(1, "Nosferatu", 2024)]);
    expect(merged?.rating).toBeUndefined();
  });

  it("recognises escaped titles", async () => {
    const lists = await live([
      list(TOP, [
        ["x", "Quatre Garçons pleins d&#039;avenir"],
        ["y", "Fast &amp; Furious"],
      ]),
    ]);
    const merged = await lists.merge(TOP, [
      film(1, "Fast & Furious", 2009),
      film(2, "Quatre Garçons pleins d'avenir", 1997),
    ]);
    expect(titles(merged)).toEqual([
      "1 Quatre Garçons pleins d'avenir",
      "2 Fast & Furious",
    ]);
  });

  it("keeps two films with the same title, told apart by year", async () => {
    const lists = await live([
      list(TOP, [
        ["nosferatu-2024", "Nosferatu"],
        ["nosferatu", "Nosferatu"],
      ]),
    ]);
    const merged = await lists.merge(TOP, [
      film(1, "Nosferatu", 1922),
      film(2, "Nosferatu", 2024),
    ]);
    expect(merged.map((f) => f.year)).toEqual([2024, 1922]);
  });

  it("leaves a list the feed does not have as it is", async () => {
    const lists = await live([]);
    const stored = [film(1, "A", 2026)];
    expect(await lists.merge(TOP, stored)).toEqual(stored);
  });

  it("shows a list that exists only in the feed", async () => {
    const lists = await live([list("pizza-ananar-saison-3", [["new", "New"]])]);
    expect(lists.slugs).toEqual(["pizza-ananar-saison-3"]);
    expect(await lists.merge("pizza-ananar-saison-3", [])).toEqual([
      { rank: 1, title: "New", url: "https://letterboxd.com/film/new/" },
    ]);
  });
});

describe("a film new in the feed", () => {
  const movie = {
    "/movie/7": { id: 7, title: "Nouveau", poster_path: "/p.jpg" },
  };
  const tmdb = {
    id: 7,
    title: "Nouveau",
    poster: { fr: "/p.jpg", en: "/p.jpg" },
  };

  it("takes the TMDB id of its rating", async () => {
    const lists = await live(
      [list(TOP, [["new", "New"]]), rated("new", "New", 2026, "4.5", 7)],
      movie,
    );
    expect(await lists.merge(TOP, [])).toEqual([
      {
        rank: 1,
        title: "New",
        year: 2026,
        url: "https://letterboxd.com/film/new/",
        rating: 4.5,
        tmdb,
      },
    ]);
  });

  const found = (...ids: number[]) => ({
    ...movie,
    "/search/movie": {
      total_pages: 1,
      results: ids.map((id) => ({
        id,
        title: "New",
        original_title: "New",
        release_date: "2026-01-01",
      })),
    },
  });

  it("is searched, and kept when a single film matches", async () => {
    const one = await live([list(TOP, [["new", "New"]])], found(7));
    expect((await one.merge(TOP, []))[0]?.tmdb).toEqual(tmdb);
    const two = await live([list(TOP, [["new", "New"]])], found(7, 8));
    expect((await two.merge(TOP, []))[0]?.tmdb).toBeUndefined();
  });

  it("is the stored one when Letterboxd only renamed it", async () => {
    const lists = await live([list(TOP, [["new", "New"]])], found(7));
    const merged = await lists.merge(TOP, [
      film(1, "Old Name", 2026, { tmdb, rating: 4 }),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ title: "New", rating: 4 });
  });

  it("keeps its Letterboxd title when TMDB is down", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const lists = await live([
      list(TOP, [["new", "New"]]),
      rated("new", "New", 2026, "4.5", 7),
    ]);
    const [merged] = await lists.merge(TOP, []);
    expect(merged).toMatchObject({ title: "New", rating: 4.5 });
    expect(merged?.tmdb).toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
  });
});

describe("getLiveLists", () => {
  it("is undefined, with a line in the log, when the feed is down", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", () => Promise.reject(new Error("down")));
    expect(await getLiveLists("IvesPower", {})).toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
  });

  it("is undefined without a profile", async () => {
    expect(await getLiveLists(undefined, {})).toBeUndefined();
  });
});
