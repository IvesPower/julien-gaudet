import { describe, expect, it } from "vitest";
import {
  arrowStep,
  isPhotoKeyTarget,
  nearestIndex,
  wheelStep,
} from "./photo-rail";

describe("nearestIndex", () => {
  it("returns the index of the closest centre", () => {
    expect(nearestIndex([10, 50, 90], 60)).toBe(1);
    expect(nearestIndex([10, 50, 90], 500)).toBe(2);
  });

  it("prefers the lower index on a tie", () => {
    expect(nearestIndex([10, 50, 90], 30)).toBe(0);
  });

  it("returns 0 for an empty rail", () => {
    expect(nearestIndex([], 5)).toBe(0);
  });
});

describe("wheelStep", () => {
  it("steps in the direction of the wheel", () => {
    expect(wheelStep(40, 1000, 0)).toBe(1);
    expect(wheelStep(-40, 1000, 0)).toBe(-1);
  });

  it("ignores a tiny wheel movement", () => {
    expect(wheelStep(5, 1000, 0)).toBe(0);
  });

  it("steps once per interval", () => {
    expect(wheelStep(40, 1200, 1000)).toBe(0);
    expect(wheelStep(40, 1350, 1000)).toBe(1);
  });
});

describe("arrowStep", () => {
  it("maps the arrow keys to a step", () => {
    expect(arrowStep("ArrowLeft")).toBe(-1);
    expect(arrowStep("ArrowUp")).toBe(-1);
    expect(arrowStep("ArrowDown")).toBe(1);
    expect(arrowStep("ArrowRight")).toBe(1);
  });

  it("ignores other keys", () => {
    expect(arrowStep("Enter")).toBe(0);
  });
});

describe("isPhotoKeyTarget", () => {
  const key = {
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
  };

  it("accepts a plain key on the page", () => {
    expect(isPhotoKeyTarget({ ...key, target: { tagName: "BODY" } })).toBe(
      true,
    );
  });

  it("leaves form fields and editable content alone", () => {
    expect(isPhotoKeyTarget({ ...key, target: { tagName: "INPUT" } })).toBe(
      false,
    );
    expect(
      isPhotoKeyTarget({
        ...key,
        target: { tagName: "DIV", isContentEditable: true },
      }),
    ).toBe(false);
  });

  it("leaves modified keys to the browser", () => {
    expect(isPhotoKeyTarget({ ...key, metaKey: true, target: null })).toBe(
      false,
    );
  });
});
