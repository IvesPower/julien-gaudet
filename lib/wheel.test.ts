import { describe, expect, it } from "vitest";
import { notchReader, wheelIndex, wheelKeyTarget } from "./wheel";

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

describe("notchReader", () => {
  const middle = { first: false, last: false };

  it("turns one row per notch of a mouse wheel", () => {
    const read = notchReader();
    expect(read(100, 0, middle)).toEqual({ step: 1, handled: true });
    expect(read(-100, 1000, middle)).toEqual({ step: -1, handled: true });
  });

  it("adds up the small moves of a trackpad", () => {
    const read = notchReader();
    expect(read(10, 0, middle)).toEqual({ step: 0, handled: true });
    expect(read(10, 16, middle)).toEqual({ step: 0, handled: true });
    expect(read(10, 32, middle)).toEqual({ step: 1, handled: true });
  });

  it("forgets a small move left alone", () => {
    const read = notchReader();
    read(20, 0, middle);
    expect(read(20, 1000, middle).step).toBe(0);
  });

  it("holds the momentum of a swipe while the wheel turns", () => {
    const read = notchReader();
    read(100, 0, middle);
    expect(read(100, 100, middle)).toEqual({ step: 0, handled: true });
    expect(read(100, 300, { first: false, last: true })).toEqual({
      step: 0,
      handled: true,
    });
    expect(read(100, 1000, middle).step).toBe(1);
  });

  it("gives the page back its scroll at an end", () => {
    const read = notchReader();
    expect(read(100, 0, { first: false, last: true })).toEqual({
      step: 0,
      handled: false,
    });
    expect(read(-100, 0, { first: true, last: false })).toEqual({
      step: 0,
      handled: false,
    });
  });
});
