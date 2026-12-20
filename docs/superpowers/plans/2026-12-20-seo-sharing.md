# Search and Sharing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the site findable for "Julien Gaudet" and recognisable when shared: home description, `Person` structured data, sitemap, robots, one Open Graph image per page, Vercel Web Analytics.

**Architecture:** Pure, unit-tested functions build the data (`lib/structured-data.ts` for JSON-LD, `lib/seo.ts` for sitemap entries and robots rules, `lib/og-tokens.ts` for image colours). Next.js file conventions expose them (`app/sitemap.ts`, `app/robots.ts`, one `opengraph-image.tsx` per page), all prerendered at build time. A shared component in `lib/og-image.tsx` draws the option B image.

**Tech Stack:** Next.js 16.4.6 App Router (`next/og` `ImageResponse`, metadata file conventions), next-intl 4, Zod 4, `@vercel/analytics` 2.0.1 (checked on npm, 20 December 2026), Vitest, Playwright BDD.

**Spec:** [docs/superpowers/specs/2026-12-19-seo-sharing-design.md](../specs/2026-12-19-seo-sharing-design.md) (French). Read it before starting.

## Global Constraints

- TypeScript strict, no `any`. Code, comments and logs in English; site copy in French and English.
- No city anywhere: not in descriptions, not in `Person`, not in images (Julien's decision).
- Every page under `app/[locale]/` stays prerendered (`pnpm check:static`); OG images are generated at build time, never per request.
- Colours come only from `app/tokens.css`; `lib/og-tokens.ts` mirrors the values it needs and a test keeps them equal.
- Content comes from `content/` and `messages/`; nothing hard-coded in pages.
- URLs: absolute ones from `getSiteUrl()` (`lib/site-url.ts`); localized paths from `getPathname` (`i18n/navigation`), as in `lib/alternates.ts`.
- Robots: allow only when `VERCEL_ENV === "production"` **and** `VERCEL_PROJECT_PRODUCTION_URL` does not end with `.vercel.app`; otherwise disallow everything.
- Versions: check any new dependency on its official source before installing (project memory); pin exact versions like the other dependencies.
- Commits: `type(scope): English / français`, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Branch: `feat/seo-sharing`.

## Review Focus

1. `profile.json` without `instagram` or `sessionize`: `sameAs` lists only the links that exist, with no `undefined` or empty string (`personJsonLd` test, Task 1).
2. Production build on `julien-gaudet.vercel.app` (no domain yet): robots disallows everything and gives no sitemap line (`robotsRules` test, Task 2).
3. English page with a translated path (`/en/talks`, `/en/experience`, `/en/legal-notice`): its `og:image` URL answers 200 `image/png`, with no redirect loop through next-intl (BDD, Task 4).
4. A long page title in an image (« Mentions légales », “Legal notice”, « Photographie »): it stays on one line inside the left column, never under the avatar panel (manual check of all 14 images, Task 4).
5. JSON-LD with a value containing `</script>` (a talk abstract): still escaped by `jsonLdScript` on the home page too (`jsonLdScript` used for the `Person` script, Task 1).

---

### Task 1: Home description and `Person` structured data

**Files:**

- Modify: `lib/schemas.ts:81-88` (`profileSchema`), `content/profile.json`, `lib/structured-data.ts`, `lib/structured-data.test.ts`, `app/[locale]/page.tsx`, `app/[locale]/conferences/page.tsx:36,108`, `app/[locale]/podcast/page.tsx:29,76`, `messages/fr.json`, `messages/en.json` (`HomePage.description`)
- Create: `features/seo.feature`, `features/steps/seo.steps.ts`

**Interfaces:**

- Produces (in `lib/structured-data.ts`):
  ```ts
  export function personId(siteUrl: URL): string; // `${siteUrl.origin}/#person`
  export function personJsonLd(
    profile: Profile,
    homeUrl: string,
    siteUrl: URL,
    locale: AppLocale,
  ): Record<string, unknown>;
  export function talkEventsJsonLd(
    talks: ResolvedTalk[],
    pageUrl: string,
    siteUrl: URL,
  ): Record<string, unknown>[];
  export function podcastSeriesJsonLd(
    podcast: ResolvedPodcast,
    pageUrl: string,
    siteUrl: URL,
  ): Record<string, unknown>;
  ```
- Produces (in `lib/schemas.ts`): `profileSchema` gains `jobTitle: localizedTextSchema` and `worksFor: nonEmpty` (both required).

- [ ] **Step 1: Write the failing tests** in `lib/structured-data.test.ts`

  ```ts
  const site = new URL("https://example.com");
  const profile: Profile = {
    linkedin: "https://www.linkedin.com/in/juliengaudet/",
    github: "IvesPower",
    email: "a@example.com",
    jobTitle: { fr: "Développeur front", en: "Front-end developer" },
    worksFor: "AXA France",
  };

  it("describes Julien as a Person with a stable id", () => {
    expect(personJsonLd(profile, "https://example.com/en", site, "en")).toEqual(
      {
        "@context": "https://schema.org",
        "@type": "Person",
        "@id": "https://example.com/#person",
        name: "Julien Gaudet",
        url: "https://example.com/en",
        jobTitle: "Front-end developer",
        worksFor: { "@type": "Organization", name: "AXA France" },
        sameAs: [
          "https://www.linkedin.com/in/juliengaudet/",
          "https://github.com/IvesPower",
        ],
      },
    );
  });

  it("adds Sessionize and Instagram to sameAs only when set", () => {
    const person = personJsonLd(
      {
        ...profile,
        sessionize: "https://sessionize.com/julien-gaudet/",
        instagram: "https://instagram.com/x",
      },
      "https://example.com/fr",
      site,
      "fr",
    );
    expect(person.sameAs).toEqual([
      "https://www.linkedin.com/in/juliengaudet/",
      "https://github.com/IvesPower",
      "https://sessionize.com/julien-gaudet/",
      "https://instagram.com/x",
    ]);
    expect(person.jobTitle).toBe("Développeur front");
  });

  it("never gives an address or a location", () => {
    const json = JSON.stringify(
      personJsonLd(profile, "https://example.com/fr", site, "fr"),
    );
    expect(json).not.toMatch(/address|homeLocation|Lille/);
  });
  ```

  Update the existing `talkEventsJsonLd` / `podcastSeriesJsonLd` tests to pass `site` and assert:
  - Event `performer[0]` equals `{ "@type": "Person", "@id": "https://example.com/#person", name: "Julien Gaudet" }`; a co-speaker stays `{ "@type": "Person", name: "Johnathan Meunier" }`.
  - Podcast with `hosts: ["Franck", "Julien"]`: `author` equals `[{ "@type": "Person", name: "Franck" }, { "@type": "Person", "@id": "https://example.com/#person", name: "Julien" }]`.

- [ ] **Step 2: Run them to verify they fail**

  Run: `pnpm test lib/structured-data.test.ts`
  Expected: FAIL (`personJsonLd` is not exported; arity mismatches).

- [ ] **Step 3: Implement**

  - `profileSchema`: add `jobTitle` and `worksFor`. `content/profile.json`: add `"jobTitle": { "fr": "Développeur front", "en": "Front-end developer" }` and `"worksFor": "AXA France"`.
  - `lib/structured-data.ts`: add `const SELF_FIRST_NAME = "Julien";` next to `SPEAKER`; the podcast host equal to it becomes the `@id` reference. `jobTitle` is resolved with `resolveText` from `lib/content.ts`. GitHub URL: `https://github.com/${profile.github}`. `sameAs` order: LinkedIn, GitHub, Sessionize, Instagram.
  - `app/[locale]/page.tsx`: render `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(personJsonLd(...)) }} />`, with `homeUrl = \`${getSiteUrl().origin}${getPathname({ locale, href: "/" })}\``, like the podcast page builds `pageUrl`.
  - Conferences and podcast pages: pass `getSiteUrl()` as the new last argument.
  - `HomePage.description`:
    - fr: `Julien Gaudet, développeur front chez AXA France. Conférences, photographie et le podcast Pizza Ananar.`
    - en: `Julien Gaudet, front-end developer at AXA France. Talks, photography and the Pizza Ananar podcast.`

- [ ] **Step 4: Run unit tests and the content test**

  Run: `pnpm test`
  Expected: PASS (including `lib/content.test.ts` "loads the real profile").

- [ ] **Step 5: Write the BDD scenario** in `features/seo.feature`

  ```gherkin
  Feature: Search and sharing
    Google finds the site and knows whose it is.

    Scenario Outline: The home page describes Julien
      When I open "<path>"
      Then the meta description is "<description>"
      And the page has a "Person" JSON-LD with sameAs "https://github.com/IvesPower"

      Examples:
        | path | description |
        | /fr  | Julien Gaudet, développeur front chez AXA France. Conférences, photographie et le podcast Pizza Ananar. |
        | /en  | Julien Gaudet, front-end developer at AXA France. Talks, photography and the Pizza Ananar podcast. |
  ```

  Steps go in `features/steps/seo.steps.ts`, using `Then` from `./fixtures`. The JSON-LD step parses every `script[type="application/ld+json"]` and finds the object whose `@type` is the given one.

- [ ] **Step 6: Run the scenario**

  Run: `pnpm build:e2e && pnpm test:e2e features/seo.feature`
  Expected: PASS. Also run `pnpm test:e2e features/talks.feature features/podcast.feature`: PASS.

- [ ] **Step 7: Commit**

  `feat(seo): describe Julien to search engines / décrire Julien aux moteurs de recherche`

---

### Task 2: Sitemap and robots

**Files:**

- Create: `lib/seo.ts`, `lib/seo.test.ts`, `app/sitemap.ts`, `app/robots.ts`
- Modify: `features/seo.feature`, `features/steps/seo.steps.ts`

**Interfaces:**

- Consumes: `StaticPathname` from `lib/alternates.ts`; `routing` from `i18n/routing.ts`; `getPathname` from `i18n/navigation`.
- Produces (in `lib/seo.ts`):

  ```ts
  import type { MetadataRoute } from "next";
  export function sitemapEntries(siteUrl: URL): MetadataRoute.Sitemap;
  export function isIndexable(
    env: Readonly<Record<string, string | undefined>>,
  ): boolean;
  export function robotsRules(
    siteUrl: URL,
    env: Readonly<Record<string, string | undefined>>,
  ): MetadataRoute.Robots;
  ```

- [ ] **Step 1: Write the failing tests** in `lib/seo.test.ts`

  ```ts
  const site = new URL("https://julien-gaudet.fr");

  it("lists every page in both languages", () => {
    const urls = sitemapEntries(site).map((e) => e.url);
    expect(urls).toHaveLength(14);
    expect(urls).toContain("https://julien-gaudet.fr/fr");
    expect(urls).toContain("https://julien-gaudet.fr/en/talks");
    expect(urls).toContain("https://julien-gaudet.fr/en/legal-notice");
  });

  it("gives each entry its alternates", () => {
    const entry = sitemapEntries(site).find(
      (e) => e.url === "https://julien-gaudet.fr/fr/conferences",
    );
    expect(entry?.alternates?.languages).toEqual({
      fr: "https://julien-gaudet.fr/fr/conferences",
      en: "https://julien-gaudet.fr/en/talks",
      "x-default": "https://julien-gaudet.fr/",
    });
    expect(entry).not.toHaveProperty("lastModified");
  });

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
  ```

- [ ] **Step 2: Run them to verify they fail**

  Run: `pnpm test lib/seo.test.ts`
  Expected: FAIL (module not found).

- [ ] **Step 3: Implement** `lib/seo.ts`, then `app/sitemap.ts` (`export default () => sitemapEntries(getSiteUrl())`) and `app/robots.ts` (`export default () => robotsRules(getSiteUrl(), process.env)`).

  The static pathnames are the keys of `routing.pathnames` without `[`, like `scripts/check-static.mts`. `isIndexable` checks the hostname with `.endsWith(".vercel.app")`.

- [ ] **Step 4: Run the tests**

  Run: `pnpm test lib/seo.test.ts`
  Expected: PASS.

- [ ] **Step 5: Add the BDD scenarios** to `features/seo.feature`

  ```gherkin
  Scenario: The sitemap lists the pages in both languages
    When I fetch "/sitemap.xml"
    Then the response contains "/en/talks"
    And the response contains "/fr/mentions-legales"
    And the response contains 'hreflang="x-default"'

  Scenario: A local build is closed to search engines
    When I fetch "/robots.txt"
    Then the response contains "Disallow: /"
  ```

  `I fetch {string}` uses `request.get` and stores the body; `the response contains {string}` checks it.

- [ ] **Step 6: Run them**

  Run: `pnpm build:e2e && pnpm test:e2e features/seo.feature`
  Expected: PASS.

- [ ] **Step 7: Commit**

  `feat(seo): add the sitemap and robots rules / ajouter le sitemap et les règles robots`

---

### Task 3: Open Graph and Twitter tags

**Files:**

- Modify: `lib/page-metadata.ts`, `features/seo.feature`, `features/steps/seo.steps.ts`

**Interfaces:**

- Consumes: `getAlternates` (`lib/alternates.ts`), `Layout.siteName` message.
- Produces: `pageMetadata` returns, in addition to today's fields, `openGraph: { type: "website", siteName, title, description?, url: canonical, locale: "fr_FR" | "en_US", alternateLocale: [the other one] }` and `twitter: { card: "summary_large_image" }`. Title is the page title without the site name template (the home page title is already the site name).

- [ ] **Step 1: Write the failing BDD scenario**

  ```gherkin
  Scenario Outline: A shared page has its Open Graph tags
    When I open "<path>"
    Then the meta property "og:title" is "<title>"
    And the meta property "og:locale" is "<locale>"
    And the meta property "og:url" ends with "<path>"
    And the meta name "twitter:card" is "summary_large_image"

    Examples:
      | path             | title        | locale |
      | /fr/conferences  | Conférences  | fr_FR  |
      | /en/talks        | Talks        | en_US  |
      | /fr              | Julien Gaudet | fr_FR |
  ```

- [ ] **Step 2: Run it to verify it fails**

  Run: `pnpm build:e2e && pnpm test:e2e features/seo.feature`
  Expected: FAIL on `og:title`.

- [ ] **Step 3: Implement** the fields in `pageMetadata`.

- [ ] **Step 4: Run it**

  Run: `pnpm build:e2e && pnpm test:e2e features/seo.feature features/hreflang.feature`
  Expected: PASS.

- [ ] **Step 5: Commit**

  `feat(seo): add Open Graph and Twitter tags to every page / ajouter les balises Open Graph et Twitter à chaque page`

---

### Task 4: Open Graph images (option B)

**Files:**

- Create: `lib/og-tokens.ts`, `lib/og-tokens.test.ts`, `lib/og-image.tsx`, `assets/fonts/Inter-Regular.ttf`, `assets/fonts/InterTight-Medium.ttf`, `assets/fonts/OFL.txt`, and `opengraph-image.tsx` in `app/[locale]/`, `app/[locale]/parcours/`, `app/[locale]/projets/`, `app/[locale]/photo/`, `app/[locale]/conferences/`, `app/[locale]/podcast/`, `app/[locale]/mentions-legales/`
- Possibly create: `assets/og/{wave,desk,stage,mic}.png` (Step 1 decides); possibly modify `proxy.ts` (Step 1 decides)
- Modify: `features/seo.feature`, `features/steps/seo.steps.ts`

**Interfaces:**

- Consumes: `PageNamespace` (`lib/page-metadata.ts`), `getProfile`, `getSiteUrl`, `resolveLocale`.
- Produces:

  ```ts
  // lib/og-tokens.ts
  export const OG_COLORS: {
    bg: string;
    surface: string;
    accent: string;
    text: string;
    textMuted: string;
  };
  // lib/og-image.tsx
  export type OgAvatar = "wave" | "desk" | "stage" | "mic";
  export const OG_SIZE: { width: 1200; height: 630 };
  export function ogImage(
    params: Promise<{ locale: string }>,
    namespace: PageNamespace,
    avatar: OgAvatar,
  ): Promise<ImageResponse>;
  export function ogAlt(
    params: Promise<{ locale: string }>,
    namespace: PageNamespace,
  ): Promise<string>; // "Julien Gaudet · <title>", or "Julien Gaudet" on the home page
  ```

- [ ] **Step 1: Spike the two unknowns (throwaway, not committed)**

  One `app/[locale]/conferences/opengraph-image.tsx` that returns an `ImageResponse` with `<img src="data:image/webp;base64,…">` of `public/avatars/stage.webp`. Run `pnpm build && pnpm start`, then:
  - `curl -sI` the `og:image` URL from the `<head>` of `/en/talks` and of `/fr/conferences`: both must be `200` and `image/png`. If the English one redirects or 404s, add `opengraph-image` to the exclusions of the `matcher` in `proxy.ts` and retry.
  - Open the image: if the avatar is missing or the build errors on WebP, convert the four avatars to PNG into `assets/og/` (`sips -s format png` on macOS) and read those instead.

  Note both outcomes for the commit message and `docs/features/seo.md`.

- [ ] **Step 2: Write the failing token test** in `lib/og-tokens.test.ts`

  It reads `app/tokens.css` and asserts `OG_COLORS` equals `{ bg: "#fbf2f1", surface: "#f4e1dc", accent: "#94380c", text: "#141414", textMuted: "#5e4a44" }`, parsed from `--color-bg`, `--color-surface`, `--color-accent`, `--color-text` and `--color-text-muted`, not copied into the test.

- [ ] **Step 3: Run it to verify it fails**

  Run: `pnpm test lib/og-tokens.test.ts`
  Expected: FAIL (module not found).

- [ ] **Step 4: Implement** `lib/og-tokens.ts`, then run `pnpm test lib/og-tokens.test.ts` to see it PASS.

- [ ] **Step 5: Add the fonts.** Inter 400 and Inter Tight 500 as static `.ttf`, from the official Google Fonts repository (`github.com/google/fonts`, `ofl/inter` and `ofl/intertight`). Ask Julien before downloading, with the file names, source and sizes. Keep `OFL.txt` next to them.

- [ ] **Step 6: Implement** `lib/og-image.tsx` and the seven `opengraph-image.tsx` files

  Layout, from the mockup `.superpowers/brainstorm/47052-1797696476/content/og-image.html` option B, at full size: background `bg`; left column, padding 80 × 88 px, with the `JG` monogram (Inter Tight 500, `accent`, letter spacing −0.06 em) at the top; the page title (`textMuted`, 36 px) above "Julien Gaudet" (Inter Tight 500, `text`, about 104 px, −0.035 em, on two lines); at the bottom, `jobTitle` from `profile.json` and the site host from `getSiteUrl()` in `accent`. Right panel 500 px wide, `surface`, avatar bottom-centred. No page title on the home page. Fonts and avatars are read once at module scope.

  Each page file exports `size = OG_SIZE`, `contentType = "image/png"`, `generateImageMetadata` or `alt` built from `ogAlt` so the alt text follows the language, and a default `Image({ params })` calling `ogImage`. Avatars: home `wave`, parcours `desk`, projets `desk`, photo `wave`, conferences `stage`, podcast `mic`, mentions-legales `desk`.

- [ ] **Step 7: Write the BDD scenario**

  ```gherkin
  Scenario Outline: Every page has a share image
    When I open "<path>"
    Then the "og:image" image answers as "image/png"

    Examples:
      | path                 |
      | /fr                  |
      | /en/experience       |
      | /fr/projets          |
      | /en/photo            |
      | /en/talks            |
      | /fr/podcast          |
      | /en/legal-notice     |
  ```

- [ ] **Step 8: Run the checks**

  Run: `pnpm build:e2e && pnpm test:e2e features/seo.feature && pnpm check:static`
  Expected: PASS. The `next build` output lists every `opengraph-image` route as prerendered (● or ○), never ƒ.

- [ ] **Step 9: Look at all 14 images** (7 pages × 2 languages), opened from `pnpm start`. Check that no title overflows under the panel (Review Focus 4), that there is no city, and that each page has the right avatar. Save one screenshot per language for the PR.

- [ ] **Step 10: Commit**

  `feat(seo): draw a share image for every page / dessiner une image de partage pour chaque page`

---

### Task 5: Vercel Web Analytics and the cookies notice

**Files:**

- Modify: `package.json`, `pnpm-lock.yaml`, `app/[locale]/layout.tsx`, `content/mentions-legales.fr.mdx`, `content/mentions-legales.en.mdx`, `features/legal.feature`

- [ ] **Step 1: Write the failing BDD check.** In `features/legal.feature`, add the column `analytics`, with `Vercel Web Analytics` on both rows, and the step `And the page contains "<analytics>"`.

- [ ] **Step 2: Run it to verify it fails**

  Run: `pnpm build:e2e && pnpm test:e2e features/legal.feature`
  Expected: FAIL.

- [ ] **Step 3: Implement**

  - Check the current version on npm, then run `pnpm add --save-exact @vercel/analytics@<version>` (2.0.1 on 20 December 2026). Render `<Analytics />` (import from `@vercel/analytics/next`) in `app/[locale]/layout.tsx`, as the last child of `<body>`.
  - Cookies section, replacing its single sentence:
    - fr: « Le site n’utilise pas de cookie publicitaire ni de suivi. L’audience est mesurée par Vercel Web Analytics, sans cookie et sans donnée personnelle : seules des statistiques agrégées sont conservées. »
    - en: “This site uses no advertising or tracking cookies. Audience is measured by Vercel Web Analytics, without cookies or personal data: only aggregated statistics are kept.”

- [ ] **Step 4: Run the checks**

  Run: `pnpm build:e2e && pnpm test:e2e && pnpm check:static`
  Expected: PASS. `/_vercel/insights/script.js` 404s locally and in the e2e run: that is expected, and the console is clean apart from it.

- [ ] **Step 5: Commit**

  `feat(analytics): measure the audience with Vercel Web Analytics / mesurer l'audience avec Vercel Web Analytics`

---

### Task 6: Documentation and final checks

**Files:**

- Create: `docs/features/seo.md`
- Modify: `CLAUDE.md` (structure section: one line pointing to `docs/features/seo.md`), local design doc `julien-gaudet - Document de conception.md` (lot 5: tick "Vercel Web Analytics, images Open Graph, sitemap", leave "audit axe et Lighthouse, traductions EN relues" open; not in the repo, so not committed)

- [ ] **Step 1: Write `docs/features/seo.md`** (French, like the other feature docs). It covers:
  - what each file does (`lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts`, `lib/structured-data.ts`, `lib/og-image.tsx`, `lib/og-tokens.ts`);
  - the robots rule and why it waits for the domain;
  - how to give a new page its sitemap entry (automatic) and its image (an `opengraph-image.tsx` and an avatar);
  - the outcomes of the Task 4 spike;
  - Julien's checklist once the domain is live: verify the domain in Google Search Console (DNS), submit `/sitemap.xml`, enable Web Analytics in the Vercel dashboard, add the site URL to LinkedIn, GitHub, Sessionize and the speaker pages, and run Google's Rich Results Test on the home page.

- [ ] **Step 2: Run everything**

  Run: `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build:e2e && pnpm test:e2e && pnpm check:static`
  Expected: all PASS.

- [ ] **Step 3: Commit**

  `docs(seo): document search and sharing / documenter le référencement et le partage`
