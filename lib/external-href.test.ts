import { describe, expect, it } from "vitest";
import { isExternalHref } from "./external-href";

describe("isExternalHref", () => {
  it("treats http and https URLs as other sites", () => {
    expect(isExternalHref("https://vercel.com")).toBe(true);
    expect(isExternalHref("http://example.com/x")).toBe(true);
  });

  it("keeps anchors, paths and mail links on this site", () => {
    for (const href of ["#main", "/fr/projets", "projets", "mailto:a@b.c"]) {
      expect(isExternalHref(href)).toBe(false);
    }
  });
});
