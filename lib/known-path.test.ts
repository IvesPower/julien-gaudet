import { describe, expect, it } from "vitest";
import { isKnownPath, NOT_FOUND_PATHNAME } from "./known-path";

describe("isKnownPath", () => {
  it.each([
    "/",
    "/parcours",
    "/conferences",
    "/mentions-legales",
    "/recommandations",
  ])("knows the page %s", (path) => {
    expect(isKnownPath(path)).toBe(true);
  });

  it.each([
    "/opengraph-image",
    "/conferences/opengraph-image",
    "/recommandations/opengraph-image",
    "/conferences/opengraph-image-1x2y3z",
  ])("knows the share image %s", (path) => {
    expect(isKnownPath(path)).toBe(true);
  });

  it.each([
    "/nope",
    "/projets/anything",
    "/conferences/x/opengraph-image",
    "/opengraph-image/x",
    "/photo/opengraph-imagefoo",
  ])("does not know %s", (path) => {
    expect(isKnownPath(path)).toBe(false);
  });

  it("does not know the 404 page itself, so a direct request answers 404", () => {
    expect(isKnownPath(NOT_FOUND_PATHNAME)).toBe(false);
  });
});
