import { describe, expect, it } from "vitest";
import {
  randomOther,
  readLastArrival,
  shuffledOrder,
  wrapIndex,
  writeLastArrival,
} from "./photo-order";

const ids = ["a", "b", "c", "d", "e"];

/** A repeatable random source (linear congruential generator). */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
}

describe("shuffledOrder", () => {
  it("keeps every photo exactly once", () => {
    for (let run = 0; run < 50; run += 1) {
      expect(shuffledOrder(ids, {}).toSorted()).toEqual(ids);
    }
  });

  it("puts the photo named by the link first", () => {
    expect(shuffledOrder(ids, { first: "c" })[0]).toBe("c");
  });

  it("never starts on the photo to avoid", () => {
    // A source that would keep "a" in place.
    expect(shuffledOrder(ids, { avoid: "a" }, () => 0.999)[0]).not.toBe("a");
    for (let run = 0; run < 50; run += 1) {
      expect(shuffledOrder(ids, { avoid: "b" })[0]).not.toBe("b");
    }
  });

  it("keeps a single photo even when it should be avoided", () => {
    expect(shuffledOrder(["a"], { avoid: "a" })).toEqual(["a"]);
  });

  it("is repeatable with the same random source", () => {
    expect(shuffledOrder(ids, {}, seeded(7))).toEqual(
      shuffledOrder(ids, {}, seeded(7)),
    );
  });
});

describe("wrapIndex", () => {
  it("loops past both ends", () => {
    expect(wrapIndex(-1, 5)).toBe(4);
    expect(wrapIndex(5, 5)).toBe(0);
    expect(wrapIndex(2, 5)).toBe(2);
  });
});

describe("randomOther", () => {
  it("never draws the current photo", () => {
    for (let run = 0; run < 100; run += 1) {
      expect(randomOther(5, 2)).not.toBe(2);
    }
  });

  it("stays on the only photo", () => {
    expect(randomOther(1, 0)).toBe(0);
  });
});

describe("last arrival memory", () => {
  it("reads the stored photo", () => {
    expect(readLastArrival({ getItem: () => "kirkjufell-dusk" })).toBe(
      "kirkjufell-dusk",
    );
  });

  it("reads nothing when storage is missing or failing", () => {
    expect(readLastArrival(undefined)).toBeUndefined();
    expect(readLastArrival({ getItem: () => null })).toBeUndefined();
    expect(
      readLastArrival({
        getItem: () => {
          throw new Error("denied");
        },
      }),
    ).toBeUndefined();
  });

  it("does not throw when storage refuses to write", () => {
    expect(() =>
      writeLastArrival(
        {
          setItem: () => {
            throw new Error("quota");
          },
        },
        "a",
      ),
    ).not.toThrow();
    expect(() => writeLastArrival(undefined, "a")).not.toThrow();
  });

  it("writes under the photo:last-arrival key", () => {
    const written: [string, string][] = [];
    writeLastArrival({ setItem: (k, v) => written.push([k, v]) }, "a");
    expect(written).toEqual([["photo:last-arrival", "a"]]);
  });
});
