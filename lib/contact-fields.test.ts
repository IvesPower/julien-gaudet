import { describe, expect, it } from "vitest";

import { topicFromSearch } from "./contact-fields";

describe("topicFromSearch", () => {
  it.each([
    ["?sujet=conference", "fr", "talk"],
    ["?sujet=projet", "fr", "project"],
    ["?sujet=question", "fr", "question"],
    ["?topic=talk", "en", "talk"],
    ["?topic=project", "en", "project"],
  ] as const)("reads %s in %s as %s", (search, locale, expected) => {
    expect(topicFromSearch(search, locale)).toBe(expected);
  });

  it.each([
    ["?sujet=photo", "fr"],
    ["?sujet=", "fr"],
    ["?sujet=projet", "en"],
    ["", "fr"],
  ] as const)("reads %j in %s as null", (search, locale) => {
    expect(topicFromSearch(search, locale)).toBeNull();
  });
});
