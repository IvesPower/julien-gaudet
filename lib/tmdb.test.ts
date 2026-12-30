import { afterEach, describe, expect, it, vi } from "vitest";
import { createTmdb } from "./tmdb";

const env = { TMDB_API_KEY: "secret-key" };

/** Answers each path (query left out) with the pages given for it. */
function stubTmdb(answers: Record<string, unknown>) {
  const urls: URL[] = [];
  vi.stubGlobal("fetch", (input: string) => {
    const url = new URL(input);
    urls.push(url);
    const lang = url.searchParams.get("language");
    const path = url.pathname.replace("/3", "");
    const body = answers[`${path} ${lang}`] ?? answers[path];
    return Promise.resolve(
      body === undefined
        ? new Response("{}", { status: 404 })
        : Response.json(body),
    );
  });
  return urls;
}

const result = (id: number, title: string, date: string, original = title) => ({
  id,
  title,
  original_title: original,
  release_date: date,
});
const search = (...results: unknown[]) => ({ results, total_pages: 1 });

afterEach(() => vi.unstubAllGlobals());

const client = () => {
  const tmdb = createTmdb(env);
  if (!tmdb) throw new Error("No client");
  return tmdb;
};

describe("createTmdb", () => {
  it("is off without a key", () => {
    expect(createTmdb({})).toBeUndefined();
  });

  it("never shows the key in an error", async () => {
    stubTmdb({});
    const error = await client()
      .film(1)
      .catch((e: unknown) => String(e));
    expect(error).toContain("404");
    expect(error).not.toContain("secret-key");
  });
});

describe("film", () => {
  it("gives the French title and a poster per language", async () => {
    stubTmdb({
      "/movie/7 fr-FR": { id: 7, title: "Le Voyage", poster_path: "/fr.jpg" },
      "/movie/7 en-US": { id: 7, title: "The Trip", poster_path: "/en.jpg" },
    });
    expect(await client().film(7)).toEqual({
      id: 7,
      title: "Le Voyage",
      poster: { fr: "/fr.jpg", en: "/en.jpg" },
    });
  });

  it("uses the only poster there is, or none", async () => {
    stubTmdb({
      "/movie/7 fr-FR": { id: 7, title: "A", poster_path: null },
      "/movie/7 en-US": { id: 7, title: "A", poster_path: "/en.jpg" },
      "/movie/8": { id: 8, title: "B", poster_path: null },
    });
    expect((await client().film(7)).poster).toEqual({
      fr: "/en.jpg",
      en: "/en.jpg",
    });
    expect(await client().film(8)).toEqual({ id: 8, title: "B" });
  });

  it("does not show a title in another script", async () => {
    stubTmdb({
      "/movie/7 fr-FR": { id: 7, title: "火垂るの墓", poster_path: null },
      "/movie/7 en-US": { id: 7, title: "Fireflies", poster_path: null },
    });
    expect((await client().film(7)).title).toBe("Fireflies");
  });
});

describe("candidates", () => {
  it("keeps the films with this title, original or not", async () => {
    stubTmdb({
      "/search/movie": search(
        result(1, "Taxi", "1998-04-08"),
        result(2, "Taxi Driver", "1976-02-08"),
        result(3, "Cab", "1998-01-01", "Taxi"),
      ),
    });
    expect((await client().candidates("Taxi")).map((c) => c.id)).toEqual([
      1, 3,
    ]);
  });

  it("prefers the year asked, then a year apart", async () => {
    stubTmdb({
      "/search/movie": search(
        result(1, "Hope", "2025-01-01"),
        result(2, "Hope", "2026-01-01"),
        result(3, "Hope", "2013-01-01"),
      ),
    });
    expect((await client().candidates("Hope", 2026)).map((c) => c.id)).toEqual([
      2,
    ]);
    expect((await client().candidates("Hope", 2024)).map((c) => c.id)).toEqual([
      1,
    ]);
    expect(await client().candidates("Hope", 1990)).toEqual([]);
  });

  it("reads the next pages, where a namesake can hide", async () => {
    const urls = stubTmdb({
      "/search/movie": { ...search(result(1, "Here", "")), total_pages: 2 },
    });
    expect(await client().candidates("Here")).toHaveLength(2);
    expect(urls.map((u) => u.searchParams.get("page"))).toEqual(["1", "2"]);
  });
});
