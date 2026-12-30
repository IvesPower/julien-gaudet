import { describe, expect, it } from "vitest";
import { featuredSession } from "./talks-nav";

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
