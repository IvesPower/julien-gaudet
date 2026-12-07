import { describe, expect, it } from "vitest";
import {
  arrowStep,
  dismissSwipe,
  isPhotoKeyTarget,
  nearestIndex,
  swipeStep,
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

describe("swipeStep", () => {
  it("goes to the next photo on a swipe to the left", () => {
    expect(swipeStep(-80, 10)).toBe(1);
  });

  it("goes to the previous photo on a swipe to the right", () => {
    expect(swipeStep(80, 10)).toBe(-1);
  });

  it("ignores a short move", () => {
    expect(swipeStep(-30, 0)).toBe(0);
  });

  it("leaves a mostly vertical move to the page", () => {
    expect(swipeStep(-80, 120)).toBe(0);
  });
});

describe("dismissSwipe", () => {
  it("closes on a swipe down", () => {
    expect(dismissSwipe(10, 120)).toBe(true);
  });

  it("ignores a short move", () => {
    expect(dismissSwipe(0, 40)).toBe(false);
  });

  it("ignores a mostly sideways move", () => {
    expect(dismissSwipe(150, 100)).toBe(false);
  });

  it("ignores a swipe up", () => {
    expect(dismissSwipe(0, -120)).toBe(false);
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
