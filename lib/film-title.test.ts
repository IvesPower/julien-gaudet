import { describe, expect, it } from "vitest";
import { normalizeTitle, yearInSlug } from "./film-title";

describe("normalizeTitle", () => {
  it("ignores case, accents, punctuation and the kind of and", () => {
    expect(normalizeTitle("Astérix & Obélix : Mission Cléopâtre")).toBe(
      normalizeTitle("asterix and obelix mission cleopatre"),
    );
    expect(normalizeTitle("Quatre Garçons pleins d'avenir")).toBe(
      normalizeTitle("Quatre garçons pleins d’avenir"),
    );
  });

  it("keeps titles in other scripts apart", () => {
    expect(normalizeTitle("君の名は。")).not.toBe(normalizeTitle("火垂るの墓"));
  });
});

describe("yearInSlug", () => {
  it("reads the year Letterboxd adds to tell films apart", () => {
    expect(yearInSlug("nosferatu-2024", "Nosferatu")).toBe(2024);
    expect(yearInSlug("in-waves", "In Waves")).toBeUndefined();
  });

  it("does not take a number of the title for a year", () => {
    expect(
      yearInSlug("blade-runner-2049", "Blade Runner 2049"),
    ).toBeUndefined();
  });
});
