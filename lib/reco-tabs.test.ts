import { describe, expect, it } from "vitest";
import { tabFromHash, tabTarget, yearOfAnchor } from "./reco-tabs";

const months = ["2026-12", "2026-11"];
const tops = ["2026", "2025"];
const catchUps = ["rattrapages-2026", "rattrapages-2025"];
const tabs = [months, tops, catchUps];

describe("tabFromHash", () => {
  it("opens the tab that holds the anchor", () => {
    expect(tabFromHash("#2026-11", tabs)).toBe(0);
    expect(tabFromHash("#2025", tabs)).toBe(1);
    expect(tabFromHash("#rattrapages-2025", tabs)).toBe(2);
  });

  it("opens the first tab for no anchor, or one that names nothing", () => {
    for (const hash of ["", "#main", "#rattrapages-2027", "#%E0%A4%A"]) {
      expect(tabFromHash(hash, tabs)).toBe(0);
    }
  });
});

describe("tabTarget", () => {
  it("keeps the year from one yearly tab to the other", () => {
    expect(tabTarget(catchUps, "2025")).toBe("rattrapages-2025");
    expect(tabTarget(tops, "2025")).toBe("2025");
  });

  it("falls back to the newest period", () => {
    expect(tabTarget(catchUps, "2024")).toBe("rattrapages-2026");
    expect(tabTarget(catchUps, undefined)).toBe("rattrapages-2026");
  });
});

describe("yearOfAnchor", () => {
  it("reads the year of a yearly anchor only", () => {
    expect(yearOfAnchor("#2025")).toBe("2025");
    expect(yearOfAnchor("#rattrapages-2025")).toBe("2025");
    expect(yearOfAnchor("#2026-11")).toBeUndefined();
    expect(yearOfAnchor("")).toBeUndefined();
  });
});
