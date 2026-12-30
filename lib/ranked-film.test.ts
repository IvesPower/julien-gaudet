import { describe, expect, it } from "vitest";
import { resolveFilm } from "./ranked-film";

const film = {
  rank: 1,
  title: "Die Hard",
  url: "https://boxd.it/a",
  rating: 4.5,
  tmdb: {
    id: 562,
    title: "Piège de cristal",
    poster: { fr: "/fr.jpg", en: "/en.jpg" },
  },
};

describe("resolveFilm", () => {
  it("speaks the language of the page", () => {
    expect(resolveFilm(film, "fr")).toEqual({
      rank: 1,
      title: "Piège de cristal",
      url: "https://boxd.it/a",
      rating: 4.5,
      cover: {
        src: "https://image.tmdb.org/t/p/w780/fr.jpg",
        width: 780,
        height: 1170,
      },
    });
    expect(resolveFilm(film, "en")).toMatchObject({
      title: "Die Hard",
      cover: { src: "https://image.tmdb.org/t/p/w780/en.jpg" },
    });
  });

  it("prefers the poster chosen by hand", () => {
    const cover = { file: "podcast/saison-1/a.webp", width: 4, height: 6 };
    expect(resolveFilm({ ...film, cover }, "fr").cover).toEqual({
      src: "/podcast/saison-1/a.webp",
      width: 4,
      height: 6,
    });
  });

  it("keeps the Letterboxd title and no poster without TMDB", () => {
    const { tmdb: _, ...bare } = film;
    const resolved = resolveFilm(bare, "fr");
    expect(resolved.title).toBe("Die Hard");
    expect(resolved.cover).toBeUndefined();
  });
});
