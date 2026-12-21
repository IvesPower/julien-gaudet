import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatStars,
  getLastFilm,
  isRecommended,
  parseLastFilm,
  parseRatedFilms,
  readFeed,
} from "./letterboxd-feed";

const fixturePath = resolve(
  __dirname,
  "../features/fixtures/letterboxd-feed.xml",
);
const fixture = readFileSync(fixturePath, "utf8");

function feedWithItem(itemBody: string): string {
  return `<?xml version="1.0"?><rss version="2.0" xmlns:letterboxd="https://letterboxd.com"><channel><title>T</title><item>${itemBody}</item></channel></rss>`;
}

function filmItem({
  rating = "3.0",
  poster = "https://a.ltrbxd.com/resized/film-poster/x.jpg",
}: { rating?: string; poster?: string } = {}): string {
  return `<title>X</title><link>https://letterboxd.com/ivespower/film/x/</link><guid>letterboxd-review-9</guid><letterboxd:watchedDate>2026-12-01</letterboxd:watchedDate><letterboxd:filmTitle>X</letterboxd:filmTitle><letterboxd:filmYear>2026</letterboxd:filmYear><letterboxd:memberRating>${rating}</letterboxd:memberRating><description><![CDATA[ <p><img src="${poster}"/></p> ]]></description>`;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("parseLastFilm", () => {
  it("skips lists and unrated entries", () => {
    expect(parseLastFilm(fixture)).toEqual({
      title: "Avengers: Doomsday",
      year: 2026,
      watchedDate: "2026-12-19",
      rating: 2,
      reviewUrl: "https://letterboxd.com/ivespower/film/avengers-doomsday/",
      posterUrl:
        "https://a.ltrbxd.com/resized/film-poster/avengers-doomsday.jpg",
    });
  });

  it("returns undefined when no entry is rated", () => {
    const xml = feedWithItem(
      "<title>Mon top</title><link>https://letterboxd.com/ivespower/list/top/</link><guid>letterboxd-list-1</guid>",
    );
    expect(parseLastFilm(xml)).toBeUndefined();
  });

  it("drops a poster outside a.ltrbxd.com", () => {
    const film = parseLastFilm(
      feedWithItem(filmItem({ poster: "https://example.test/x.jpg" })),
    );
    expect(film?.title).toBe("X");
    expect(film?.posterUrl).toBeUndefined();
  });

  it("drops a poster outside the allowed /resized/ path", () => {
    const film = parseLastFilm(
      feedWithItem(
        filmItem({ poster: "https://a.ltrbxd.com/sm/upload/x.jpg" }),
      ),
    );
    expect(film?.posterUrl).toBeUndefined();
  });

  it("throws on an out-of-range rating", () => {
    expect(() =>
      parseLastFilm(feedWithItem(filmItem({ rating: "7.0" }))),
    ).toThrow(/rating/);
  });
});

describe("parseRatedFilms", () => {
  it("returns every rated entry in feed order", () => {
    const films = parseRatedFilms(fixture);
    expect(films.map((f) => f.title)).toEqual([
      "Avengers: Doomsday",
      "In Waves",
    ]);
    expect(films[0]).toEqual(parseLastFilm(fixture));
  });
});

describe("isRecommended", () => {
  it("does not recommend 2.5", () => {
    expect(isRecommended(2.5)).toBe(false);
  });

  it("recommends 3", () => {
    expect(isRecommended(3)).toBe(true);
  });
});

describe("formatStars", () => {
  it.each([
    [2, "★★"],
    [2.5, "★★½"],
    [5, "★★★★★"],
    [0.5, "½"],
  ])("%s → %s", (rating, stars) => {
    expect(formatStars(rating)).toBe(stars);
  });
});

describe("readFeed", () => {
  it("reads LETTERBOXD_FEED_FILE", async () => {
    const xml = await readFeed("IvesPower", {
      LETTERBOXD_FEED_FILE: fixturePath,
    });
    expect(xml).toBe(fixture);
  });

  it("lowercases the username in the URL", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response("<rss/>"));
    vi.stubGlobal("fetch", fetchMock);
    await readFeed("IvesPower", {});
    expect(fetchMock).toHaveBeenCalledWith(
      "https://letterboxd.com/ivespower/rss/",
      expect.anything(),
    );
  });
});

describe("getLastFilm", () => {
  it("returns the film of the feed", async () => {
    const film = await getLastFilm("IvesPower", {
      LETTERBOXD_FEED_FILE: fixturePath,
    });
    expect(film?.title).toBe("Avengers: Doomsday");
  });

  it("returns undefined for an unreadable feed", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html><body>Oops")),
    );
    expect(await getLastFilm("IvesPower", {})).toBeUndefined();
    expect(console.warn).toHaveBeenCalledOnce();
  });

  it("returns undefined when the feed answers 403", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Forbidden", { status: 403 })),
    );
    expect(await getLastFilm("IvesPower", {})).toBeUndefined();
  });

  it("returns undefined without a username and fetches nothing", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);
    expect(await getLastFilm(undefined, {})).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
