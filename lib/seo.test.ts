import { describe, expect, it } from "vitest";
import { isIndexable, robotsRules, sitemapEntries } from "./seo";

const site = new URL("https://julien-gaudet.fr");

describe("sitemapEntries", () => {
  it("lists every page in both languages", () => {
    const urls = sitemapEntries(site).map((entry) => entry.url);
    expect(urls).toHaveLength(14);
    expect(urls).toContain("https://julien-gaudet.fr/fr");
    expect(urls).toContain("https://julien-gaudet.fr/en/talks");
    expect(urls).toContain("https://julien-gaudet.fr/en/legal-notice");
  });

  it("gives each entry its alternates", () => {
    const entry = sitemapEntries(site).find(
      (candidate) =>
        candidate.url === "https://julien-gaudet.fr/fr/conferences",
    );
    expect(entry?.alternates?.languages).toEqual({
      fr: "https://julien-gaudet.fr/fr/conferences",
      en: "https://julien-gaudet.fr/en/talks",
      "x-default": "https://julien-gaudet.fr/",
    });
    expect(entry).not.toHaveProperty("lastModified");
  });
});

describe("isIndexable", () => {
  it.each([
    [
      {
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "julien-gaudet.fr",
      },
      true,
    ],
    [
      {
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "julien-gaudet.vercel.app",
      },
      false,
    ],
    [
      {
        VERCEL_ENV: "preview",
        VERCEL_PROJECT_PRODUCTION_URL: "julien-gaudet.fr",
      },
      false,
    ],
    [{}, false],
  ])("isIndexable(%o) is %s", (env, expected) => {
    expect(isIndexable(env)).toBe(expected);
  });
});

describe("robotsRules", () => {
  it("opens the site and points to the sitemap when indexable", () => {
    expect(
      robotsRules(site, {
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "julien-gaudet.fr",
      }),
    ).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://julien-gaudet.fr/sitemap.xml",
    });
  });

  it("closes the site otherwise, with no sitemap", () => {
    expect(robotsRules(site, {})).toEqual({
      rules: { userAgent: "*", disallow: "/" },
    });
  });
});
