import { describe, expect, it } from "vitest";
import { formatSessionDate } from "./format-session-date";

describe("formatSessionDate", () => {
  it("writes a day as a long date in the page language", () => {
    expect(formatSessionDate("2026-11-26", "fr")).toBe("26 novembre 2026");
    expect(formatSessionDate("2026-11-26", "en")).toBe("November 26, 2026");
  });

  it("keeps the authored precision", () => {
    expect(formatSessionDate("2026-11", "fr")).toBe("novembre 2026");
    expect(formatSessionDate("2026", "en")).toBe("2026");
    expect(formatSessionDate("2026-11-26T19:00", "fr")).toBe(
      "26 novembre 2026 19:00",
    );
  });

  it("drops the time when asked", () => {
    expect(formatSessionDate("2026-11-26T19:00", "fr", { time: false })).toBe(
      "26 novembre 2026",
    );
  });
});
