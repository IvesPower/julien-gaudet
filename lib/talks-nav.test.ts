import { describe, expect, it } from "vitest";
import { allSlugs, featuredSession, selectionFromHash } from "./talks-nav";

const talks = [
  { slug: "a", sessions: ["a1", "a2"], featured: 0 },
  { slug: "b", sessions: ["b1", "b2", "b3"], featured: 1 },
];

describe("selectionFromHash", () => {
  it("opens a talk on its featured session", () => {
    expect(selectionFromHash("#b", talks)).toEqual({ talk: 1, session: 1 });
  });

  it("opens a session in its talk", () => {
    expect(selectionFromHash("#b3", talks)).toEqual({ talk: 1, session: 2 });
    expect(selectionFromHash("a2", talks)).toEqual({ talk: 0, session: 1 });
  });

  it("opens the first talk on an empty, unknown or malformed anchor", () => {
    for (const hash of ["", "#nope", "#%E0%A4%A"]) {
      expect(selectionFromHash(hash, talks)).toEqual({ talk: 0, session: 0 });
    }
  });
});

describe("featuredSession", () => {
  it("picks the soonest upcoming session (sessions are newest first)", () => {
    expect(
      featuredSession([
        { upcoming: true },
        { upcoming: true },
        { upcoming: false },
      ]),
    ).toBe(1);
  });

  it("picks the most recent session when none is upcoming", () => {
    expect(featuredSession([{ upcoming: false }, { upcoming: false }])).toBe(0);
  });
});

describe("allSlugs", () => {
  it("lists each talk then its sessions", () => {
    expect(allSlugs(talks)).toEqual(["a", "a1", "a2", "b", "b1", "b2", "b3"]);
  });
});
