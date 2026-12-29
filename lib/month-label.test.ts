import { describe, expect, it } from "vitest";
import { formatMonth, monthName } from "./month-label";

describe("formatMonth", () => {
  it("names the month in the page language, capitalised", () => {
    expect(formatMonth("2026-01", "fr")).toBe("Janvier 2026");
    expect(formatMonth("2026-01", "en")).toBe("January 2026");
    expect(formatMonth("2026-08", "fr")).toBe("Août 2026");
  });
});

describe("monthName", () => {
  it("names the month alone, as written inside a sentence", () => {
    expect(monthName("2026-11", "fr")).toEqual({
      name: "novembre",
      vowel: false,
    });
    expect(monthName("2026-11", "en")).toEqual({
      name: "November",
      vowel: false,
    });
  });

  it.each(["2026-04", "2026-08", "2026-10"])(
    "tells that %s starts with a vowel (d'avril, d'août, d'octobre)",
    (month) => {
      expect(monthName(month, "fr").vowel).toBe(true);
    },
  );
});
