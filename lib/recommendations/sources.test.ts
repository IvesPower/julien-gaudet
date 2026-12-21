import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { bookFromOpenLibrary, findFilm, slugify } from "./sources";

const feed = readFileSync(
  resolve(__dirname, "../../features/fixtures/letterboxd-feed.xml"),
  "utf8",
);
const openLibrary: unknown = JSON.parse(
  readFileSync(resolve(__dirname, "fixtures/openlibrary-isbn.json"), "utf8"),
);

describe("findFilm", () => {
  const avengers = {
    id: "avengers-doomsday",
    category: "film",
    title: { fr: "Avengers: Doomsday" },
    year: 2026,
    rating: 2,
    url: "https://letterboxd.com/ivespower/film/avengers-doomsday/",
    coverUrl: "https://a.ltrbxd.com/resized/film-poster/avengers-doomsday.jpg",
  };

  it("finds a film by title, whatever the case", () => {
    expect(findFilm(feed, "avengers: DOOMSDAY")).toEqual(avengers);
  });

  it("finds a film by its Letterboxd link", () => {
    expect(
      findFilm(
        feed,
        "https://letterboxd.com/ivespower/film/avengers-doomsday/",
      ),
    ).toEqual(avengers);
  });

  it("finds nothing for an unknown film", () => {
    expect(findFilm(feed, "Heat")).toBeUndefined();
  });
});

describe("bookFromOpenLibrary", () => {
  it("reads the title, the first author and the year", () => {
    expect(bookFromOpenLibrary(openLibrary, "9780571364886")).toEqual({
      id: "klara-and-the-sun",
      category: "book",
      title: { fr: "Klara and the Sun" },
      year: 2021,
      creator: "Kazuo Ishiguro",
      url: "https://openlibrary.org/isbn/9780571364886",
      coverUrl: "https://covers.openlibrary.org/b/id/12727446-L.jpg",
    });
  });

  it("throws when Open Library does not know the ISBN", () => {
    expect(() => bookFromOpenLibrary({}, "9780000000000")).toThrow(
      "Open Library has no book for ISBN 9780000000000",
    );
  });
});

describe("slugify", () => {
  it("drops accents, punctuation and repeated spaces", () => {
    expect(slugify("Dune : Deuxième  partie")).toBe("dune-deuxieme-partie");
    expect(slugify("L’Été dernier !")).toBe("l-ete-dernier");
  });
});
