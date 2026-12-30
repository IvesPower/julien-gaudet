import { describe, expect, it } from "vitest";
import {
  clampIndex,
  formatCounter,
  indexFromHash,
  keepEntryHash,
} from "./panel-nav";

const slugs = ["axa-france-2024", "bold-2022"];

describe("indexFromHash", () => {
  it("opens the entry an alias names", () => {
    const aliases = { talk: "b" };
    expect(indexFromHash("#talk", ["a", "b"], aliases)).toBe(1);
    expect(indexFromHash("#constructor", ["a", "b"], aliases)).toBe(0);
  });

  it("finds the entry of a known anchor", () => {
    expect(indexFromHash("#bold-2022", slugs)).toBe(1);
  });

  it("accepts an anchor without the hash sign", () => {
    expect(indexFromHash("bold-2022", slugs)).toBe(1);
  });

  it("decodes an encoded anchor", () => {
    expect(indexFromHash("#bold%2D2022", slugs)).toBe(1);
  });

  it("opens the first entry on an empty or unknown anchor", () => {
    expect(indexFromHash("", slugs)).toBe(0);
    expect(indexFromHash("#nope", slugs)).toBe(0);
  });

  it("does not throw on a malformed encoding", () => {
    expect(indexFromHash("#%E0%A4%A", slugs)).toBe(0);
  });
});

describe("clampIndex", () => {
  it("keeps the index inside the list", () => {
    expect(clampIndex(-1, 12)).toBe(0);
    expect(clampIndex(12, 12)).toBe(11);
    expect(clampIndex(4, 12)).toBe(4);
  });
});

describe("formatCounter", () => {
  it("pads both numbers to two digits", () => {
    expect(formatCounter(0, 12)).toBe("01 / 12");
    expect(formatCounter(11, 12)).toBe("12 / 12");
    expect(formatCounter(2, 5)).toBe("03 / 05");
  });
});

describe("keepEntryHash", () => {
  it("takes an anchor that names an entry", () => {
    expect(keepEntryHash("#bold-2022", "#axa-france-2024", slugs)).toBe(
      "#bold-2022",
    );
  });

  it("keeps the previous entry on any other anchor", () => {
    expect(keepEntryHash("#main", "#bold-2022", slugs)).toBe("#bold-2022");
    expect(keepEntryHash("", "#bold-2022", slugs)).toBe("#bold-2022");
  });
});
