import { describe, expect, it } from "vitest";
import { wheelIndex, wheelKeyTarget } from "./wheel";

describe("wheelIndex", () => {
  it("reads the row nearest to the middle of the wheel", () => {
    expect(wheelIndex(0, 70, 3)).toBe(0);
    expect(wheelIndex(34, 70, 3)).toBe(0);
    expect(wheelIndex(36, 70, 3)).toBe(1);
    expect(wheelIndex(140, 70, 3)).toBe(2);
  });

  it("stays on a row when the scroll bounces past an end", () => {
    expect(wheelIndex(-40, 70, 3)).toBe(0);
    expect(wheelIndex(900, 70, 3)).toBe(2);
  });

  it("reads the first row while the wheel has no size", () => {
    expect(wheelIndex(0, 0, 3)).toBe(0);
  });
});

describe("wheelKeyTarget", () => {
  it("moves one row per arrow, to an end with Home and End", () => {
    expect(wheelKeyTarget("ArrowDown", 0, 3)).toBe(1);
    expect(wheelKeyTarget("ArrowUp", 2, 3)).toBe(1);
    expect(wheelKeyTarget("Home", 2, 3)).toBe(0);
    expect(wheelKeyTarget("End", 0, 3)).toBe(2);
  });

  it("stops at the ends", () => {
    expect(wheelKeyTarget("ArrowUp", 0, 3)).toBe(0);
    expect(wheelKeyTarget("ArrowDown", 2, 3)).toBe(2);
  });

  it("leaves the other keys to the page", () => {
    expect(wheelKeyTarget("Tab", 0, 3)).toBeUndefined();
  });
});
