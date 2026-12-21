import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildRecap,
  parseCsv,
  parseListExport,
  parseRatings,
} from "./letterboxd-export";

const fixture = (name: string) =>
  readFileSync(resolve(__dirname, "fixtures", name), "utf8");

describe("parseCsv", () => {
  it("reads quotes, doubled quotes, commas and CRLF", () => {
    expect(parseCsv('a,"b, c","d ""e"""\r\n1,2,3\r\n')).toEqual([
      ["a", "b, c", 'd "e"'],
      ["1", "2", "3"],
    ]);
  });
});

describe("parseListExport", () => {
  it("returns the films after the list header, titles intact", () => {
    expect(parseListExport(fixture("list.csv"))).toEqual([
      { position: 1, name: "Digger", year: 2026, url: "https://boxd.it/LwDC" },
      {
        position: 2,
        name: "Crouching Tiger, Hidden Dragon",
        year: 2000,
        url: "https://boxd.it/1yQq",
      },
      {
        position: 3,
        name: 'The "Best" Film',
        year: 2024,
        url: "https://boxd.it/Zzzz",
      },
    ]);
  });

  it("throws on a file that is not a list export", () => {
    expect(() => parseListExport("a,b\n1,2\n")).toThrow(
      "not a Letterboxd list export",
    );
  });
});

describe("parseRatings", () => {
  it("maps each film link to its rating", () => {
    const ratings = parseRatings(fixture("ratings.csv"));
    expect(ratings.get("https://boxd.it/LwDC")).toBe(4.5);
    expect(ratings.get("https://boxd.it/1yQq")).toBe(4);
  });
});

describe("buildRecap", () => {
  it("ranks the films and adds the known ratings", () => {
    const top = parseListExport(fixture("list.csv"));
    const recap = buildRecap(top, [], parseRatings(fixture("ratings.csv")));
    expect(recap.topFilms[0]).toEqual({
      rank: 1,
      title: "Digger",
      year: 2026,
      url: "https://boxd.it/LwDC",
      rating: 4.5,
    });
    expect(recap.topFilms[2]).not.toHaveProperty("rating");
    expect(recap.catchUps).toEqual([]);
  });
});
