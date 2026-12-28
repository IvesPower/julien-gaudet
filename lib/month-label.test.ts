import { describe, expect, it } from "vitest";
import { formatMonth } from "./month-label";

describe("formatMonth", () => {
  it("names the month in the page language, capitalised", () => {
    expect(formatMonth("2026-01", "fr")).toBe("Janvier 2026");
    expect(formatMonth("2026-01", "en")).toBe("January 2026");
    expect(formatMonth("2026-08", "fr")).toBe("Août 2026");
  });
});
