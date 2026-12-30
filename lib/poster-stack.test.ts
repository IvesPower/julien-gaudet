import { describe, expect, it } from "vitest";
import { dotShare, placePoster, ringDistance, STEP } from "./poster-stack";

describe("ringDistance", () => {
  it("takes the shortest way around, also between two slots", () => {
    expect(ringDistance(1, 0, 12)).toBe(1);
    expect(ringDistance(11, 0, 12)).toBe(-1);
    expect(ringDistance(0, 11.5, 12)).toBe(0.5);
    expect(ringDistance(0, -13, 12)).toBe(1);
  });
});

describe("placePoster", () => {
  it("shows the centre poster at full size", () => {
    expect(placePoster(0)).toEqual({
      offset: 0,
      scale: 1,
      opacity: 1,
      shade: 0,
      zIndex: 100,
    });
  });

  it("mirrors both sides and moves by one step per poster", () => {
    expect(placePoster(1).offset).toBeCloseTo(STEP);
    expect(placePoster(-1).offset).toBeCloseTo(-STEP);
    expect(placePoster(0.5).offset).toBeCloseTo(STEP / 2);
    expect(placePoster(0.5).scale).toBeCloseTo(0.9);
  });

  it("fades the third poster in as it comes closer", () => {
    expect(placePoster(2).opacity).toBe(1);
    expect(placePoster(2.5).opacity).toBe(0.5);
    expect(placePoster(3).opacity).toBe(0);
    expect(placePoster(6).opacity).toBe(0);
  });
});

describe("dotShare", () => {
  it("shares one dot between the two nearest", () => {
    expect(dotShare(0, 0, 6)).toBe(1);
    expect(dotShare(0, 0.25, 6)).toBe(0.75);
    expect(dotShare(1, 0.25, 6)).toBe(0.25);
    expect(dotShare(3, 0.25, 6)).toBe(0);
  });

  it("goes from the last dot to the first", () => {
    expect(dotShare(5, -0.5, 6)).toBe(0.5);
    expect(dotShare(0, 5.5, 6)).toBe(0.5);
  });
});
