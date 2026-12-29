# Recommendations Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the « Recommandations » / « Recommendations » section: monthly picks (films, series, books, games, playlist) with ratings and verdicts, previous months folded, a yearly recap from Letterboxd lists, helper scripts, a project skill, a nav link and a home poster.

**Architecture:** One JSON per month under `content/recommandations/` and one optional recap JSON per year under `content/recommandations/recap/`, validated by Zod in `lib/schemas.ts` and resolved by `lib/recommendations.ts` (the page never reads files). Covers live in `public/recommandations/<YYYY-MM>/` (and `public/recommandations/recap/<YYYY>/`), written by `pnpm recos:add` / `pnpm recos:recap`, whose pure logic sits in `lib/recommendations/` and is tested without network. The page is static; the only client script opens the `<details>` targeted by the URL hash.

**Tech Stack:** Next.js 16 App Router, TypeScript strict, Zod, next-intl, CSS Modules, `next/image`, `sharp`, `fast-xml-parser`, Vitest, playwright-bdd + axe.

**Spec:** `docs/superpowers/specs/2026-12-21-recommendations-design.md`

## Global Constraints

- Route: `"/recommandations": { fr: "/recommandations", en: "/recommendations" }`.
- Nav label: « Recos » (fr) / « Picks » (en), sixth link, after Podcast.
- Verdict: recommended iff `rating > 2.5` (reuse `isRecommended` from `lib/letterboxd-feed.ts`); otherwise not recommended. `favorite: true` is refused when `rating <= 2.5`.
- `rating`: 0.5 to 5, step 0.5, required on every item.
- Categories: `film`, `series`, `book`, `game`.
- Month file name `YYYY-MM.json`; month anchor `#YYYY-MM`, year anchor `#YYYY`.
- Top films: the first 10 shown as numbered posters, the rest as a folded numbered list.
- No data fetched at build time from Letterboxd, Open Library, TMDB or IGDB; no Apple Music embed.
- CSS Modules with tokens of `app/tokens.css` only (`lib/css-colors.test.ts` enforces it); `next/image`; WCAG AA; `prefers-reduced-motion`; no hard-coded copy in pages (`messages/` or `content/`).
- Code, comments, script output in English. Commits: `type(scope): English / français` + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Adding a month must not touch code.

## Review Focus

1. A month with only "not recommended" items: no empty favorites row, no empty heading — loader test in Task 2, e2e is not possible on real content.
2. A misnamed month file (`2026-13.json`, `decembre.json`) or a favorite rated ≤ 2.5: the build fails with a `ContentError` naming the file — Task 1 and Task 2 tests.
3. A link to a folded month (`/fr/recommandations#2026-11` once November exists, or any non-first month): it opens on arrival — Task 6 unit test of the hash helper + e2e once a second month exists.
4. A Letterboxd CSV title containing a comma or quotes (`"Crouching Tiger, Hidden Dragon"`): parsed as one field — Task 4 test.
5. The English page with an item whose `note.en` is missing: the French sentence is shown with `lang="fr"` — Task 2 test.

---

### Task 1: Schemas

**Files:**

- Modify: `lib/schemas.ts`
- Test: `lib/schemas.test.ts`

**Interfaces:**

- Produces:
  - `recoCategorySchema = z.enum(["film", "series", "book", "game"])`, `type RecoCategory`.
  - `recoCoverSchema = z.strictObject({ file, width, height })`, `file` matching `/^recommandations\/(\d{4}-(0[1-9]|1[0-2])|recap\/\d{4})\/[a-z0-9]+(-[a-z0-9]+)*\.webp$/`.
  - `recoRatingSchema`: number, `>= 0.5`, `<= 5`, multiple of 0.5.
  - `recoItemSchema = z.strictObject({ id: slug, category, title: localizedTextSchema, year: z.int(), creator: nonEmpty, platform: nonEmpty.optional(), rating, favorite: z.boolean().default(false), note: localizedTextSchema.optional(), url: z.url(), cover: recoCoverSchema })` refined: favorite ⇒ `rating > 2.5` (message `"a favorite must be rated above 2.5"`, path `["favorite"]`). `type RecoItem`.
  - `recoMonthSchema = z.strictObject({ playlist: z.strictObject({ url: z.url().startsWith("https://music.apple.com/"), cover: recoCoverSchema }).optional(), items: z.array(recoItemSchema) })` with unique `id`s (message `duplicate item "<id>"`). `type RecoMonth`.
  - `recapFilmSchema = z.strictObject({ rank: z.int().positive(), title: nonEmpty, year: z.int(), url: z.url(), rating: recoRatingSchema.optional(), cover: recoCoverSchema.optional() })`.
  - `recapSchema = z.strictObject({ topFilms: z.array(recapFilmSchema), catchUps: z.array(recapFilmSchema) })`. `type Recap`.
  - `recoMonthFileSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])\.json$/)`.

- [ ] **Step 1: Write the failing tests** in `lib/schemas.test.ts`, `describe("recommendations")`:
  - a valid month (one film, rating 4.5, favorite) parses, `favorite` defaults to `false` when absent;
  - `rating: 4.3`, `0`, `5.5` are rejected;
  - `favorite: true, rating: 2.5` fails with path `items.0.favorite`;
  - two items with id `"dune"` fail with `duplicate item "dune"`;
  - a cover `"photos/x.webp"` is rejected; `"recommandations/2026-12/perfect-days.webp"` and `"recommandations/recap/2026/digger.webp"` pass;
  - `recoMonthFileSchema` accepts `2026-12.json`, rejects `2026-13.json` and `decembre.json`;
  - a playlist URL outside `music.apple.com` is rejected.
- [ ] **Step 2: Run** `pnpm test lib/schemas.test.ts` — expected FAIL (exports missing).
- [ ] **Step 3: Implement the schemas** above in `lib/schemas.ts`, after the `lastFilmSchema` block.
- [ ] **Step 4: Run** `pnpm test lib/schemas.test.ts` — expected PASS; `pnpm typecheck` clean.
- [ ] **Step 5: Commit** `feat(recommendations): validate the monthly picks and yearly recaps / valider les recommandations du mois et les récaps annuels`.

### Task 2: Content loader

**Files:**

- Create: `lib/recommendations.ts`
- Test: `lib/recommendations.test.ts` (fixtures written to a temp dir in each test, like `lib/content.test.ts`)

**Interfaces:**

- Consumes: Task 1 schemas; `validate`, `resolveText`, `assertPublicFile`, `ContentError`, `ResolvedText` from `lib/content.ts`; `isRecommended` from `lib/letterboxd-feed.ts`.
- Produces:

```ts
export type RecoVerdict = "favorite" | "recommended" | "not-recommended";
export type ResolvedCover = { src: string; width: number; height: number };
export type ResolvedRecoItem = {
  id: string;
  category: RecoCategory;
  title: ResolvedText;
  year: number;
  creator: string;
  platform?: string;
  rating: number;
  verdict: RecoVerdict;
  note?: ResolvedText;
  url: string;
  cover: ResolvedCover;
};
export type ResolvedRecoMonth = {
  month: string; // "2026-12", also the anchor
  favorites: ResolvedRecoItem[]; // file order
  others: ResolvedRecoItem[]; // file order
  playlist?: { url: string; cover: ResolvedCover };
  counts: { favorite: number; recommended: number; notRecommended: number };
};
export type ResolvedRecapFilm = {
  rank: number;
  title: string;
  year: number;
  url: string;
  rating?: number;
  cover?: ResolvedCover;
};
export type ResolvedRecapYear = {
  year: string; // "2026", also the anchor
  /** From recap/<year>.json; absent while the year has no recap file. */
  topFilms?: ResolvedRecapFilm[];
  catchUps?: ResolvedRecapFilm[];
  /** Film favorites of the year's months, shown only when topFilms is absent. */
  filmFavorites: ResolvedRecoItem[];
  /** Favorites of the year's months by category, newest month first. */
  favorites: {
    book: ResolvedRecoItem[];
    series: ResolvedRecoItem[];
    game: ResolvedRecoItem[];
  };
};
export type ResolvedRecommendations = {
  months: ResolvedRecoMonth[]; // newest first; months[0] is "this month"
  years: ResolvedRecapYear[]; // newest first
};
export async function getRecommendations(
  locale: AppLocale,
  contentDir?: string, // default <cwd>/content
  publicDir?: string, // default <cwd>/public
): Promise<ResolvedRecommendations>;
/** The latest month's covers, favorites first, at most `limit` (home poster). */
export async function getLatestCovers(
  limit: number,
  contentDir?: string,
): Promise<ResolvedCover[]>;
```

- [ ] **Step 1: Write the failing tests:**
  - two months `2026-11.json`, `2026-12.json` → `months.map(m => m.month)` is `["2026-12", "2026-11"]`;
  - a month with items `[recommended A, favorite B, not-recommended C]` → `favorites` = `[B]`, `others` = `[A, C]`, verdicts `"favorite"`, `"recommended"`, `"not-recommended"`, counts `{1, 1, 1}`;
  - a month with only a 2-star film → `favorites` is `[]`, `others` has it with verdict `"not-recommended"`;
  - `locale: "en"`, `note: { fr: "Super." }` → `note` is `{ text: "Super.", lang: "fr" }`; `title: { fr: "Klara et le Soleil", en: "Klara and the Sun" }` → `{ text: "Klara and the Sun", lang: "en" }`;
  - `decembre.json` in the folder → throws `ContentError` whose message contains `recommandations/decembre.json`;
  - a cover file missing from `publicDir` → throws `missing file public/recommandations/2026-12/x.webp`;
  - years: months `2026-12` (favorite film F, favorite book K) and `2025-06` plus `recap/2025.json` → `years.map(y => y.year)` is `["2026", "2025"]`; 2026 has no `topFilms` and `filmFavorites` = `[F]`, `favorites.book` = `[K]`; 2025 has `topFilms` from the file;
  - a recap file for a year without months still yields that year;
  - an empty or missing `content/recommandations/` → `{ months: [], years: [] }`;
  - `getLatestCovers(3)` returns favorites' covers first, then the others, capped at 3, and `[]` with no month.
- [ ] **Step 2: Run** `pnpm test lib/recommendations.test.ts` — expected FAIL.
- [ ] **Step 3: Implement** in `lib/recommendations.ts`: `readdir` the folder (ignore `recap/`, a missing folder means no months), validate each file name with `recoMonthFileSchema` then its JSON, check every cover with `assertPublicFile`, verdict = `favorite ? "favorite" : isRecommended(rating) ? "recommended" : "not-recommended"`. `getLatestCovers` does not check files (the home is ISR, see Task 7).
- [ ] **Step 4: Run** `pnpm test lib/recommendations.test.ts` — expected PASS.
- [ ] **Step 5: Commit** `feat(recommendations): load the months and the yearly recaps / charger les mois et les récaps annuels`.

### Task 3: `pnpm recos:add`

**Files:**

- Modify: `lib/letterboxd-feed.ts` (export `parseRatedFilms(xml): LastFilm[]`; `parseLastFilm` becomes `parseRatedFilms(xml)[0]`)
- Create: `lib/recommendations/sources.ts`, `lib/recommendations/cover.ts`, `lib/recommendations/month-file.ts`, `scripts/recos-add.mts`
- Modify: `package.json` (`"recos:add": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/recos-add.mts"`)
- Test: `lib/letterboxd-feed.test.ts`, `lib/recommendations/sources.test.ts`, `lib/recommendations/cover.test.ts`, `lib/recommendations/month-file.test.ts`; fixtures `lib/recommendations/fixtures/openlibrary-isbn.json` (a real `openlibrary.org/api/books?bibkeys=ISBN:…&format=json&jscmd=data` answer, trimmed)

**Interfaces:**

- Consumes: Task 1 `RecoItem`, `RecoMonth`, `recoMonthSchema`; `features/fixtures/letterboxd-feed.xml`.
- Produces:

```ts
// sources.ts — no network inside: callers pass the fetched text.
export type ItemDraft = Omit<RecoItem, "cover" | "favorite" | "note"> & {
  coverUrl?: string;
};
/** The feed has no director: `creator` comes from the required --creator flag. */
export type FilmDraft = Omit<ItemDraft, "creator">;
export function findFilm(feedXml: string, query: string): FilmDraft | undefined; // by Letterboxd link or case-insensitive title
export function bookFromOpenLibrary(json: unknown, isbn: string): ItemDraft; // throws when the ISBN is absent
export function slugify(title: string): string; // "Dune : Deuxième partie" → "dune-deuxieme-partie"
// cover.ts
export async function writeCover(
  image: Buffer,
  outFile: string,
): Promise<{ width: number; height: number }>; // WebP, long side ≤ 600, never upscaled
// month-file.ts
export function upsertItem(month: RecoMonth, item: RecoItem): RecoMonth; // replaces same id in place, else appends
```

- CLI: `pnpm recos:add <YYYY-MM> film <title|letterboxd-url> --creator <director> [--cover <image-url>]`, `… book <isbn>`, `… series|game --title <fr> --year <n> --creator <s> --rating <n> --cover <image-url> [--platform <s>] [--url <url>]`. Common flags: `--favorite`, `--note <fr>`, `--note-en <en>`, `--title-en <en>`. Writes `public/recommandations/<month>/<id>.webp` and `content/recommandations/<month>.json` (validated with `recoMonthSchema`, 2-space JSON + newline, then Prettier). Film source: the feed of `profile.letterboxd` (`https://letterboxd.com/<user>/rss/`); a film missing from the feed exits 1 with `Film "<query>" is not in the last entries of the Letterboxd feed: pass --cover and the details by hand.` Book cover: `https://covers.openlibrary.org/b/isbn/<isbn>-L.jpg?default=false`.

- [ ] **Step 1: Write the failing tests:**
  - `parseRatedFilms(fixture)` returns every rated entry in feed order, and `parseLastFilm` still equals its first;
  - `findFilm(fixture, "Avengers: Doomsday")` and `findFilm(fixture, "https://letterboxd.com/ivespower/film/avengers-doomsday/")` return the same draft (category `film`, title `{ fr: "Avengers: Doomsday" }`, year, rating, url, coverUrl on `a.ltrbxd.com`); unknown title → `undefined`;
  - `bookFromOpenLibrary(fixture, isbn)` gives title, first author as `creator`, year from `publish_date`, url `https://openlibrary.org/isbn/<isbn>`;
  - `slugify` handles accents, colons and repeated spaces;
  - `writeCover` on a 1200×1800 generated PNG (sharp) writes a 400×600 WebP and returns those dimensions; a 300×450 image stays 300×450;
  - `upsertItem` replaces an existing id at its position and appends a new one.
- [ ] **Step 2: Run** the four test files — expected FAIL.
- [ ] **Step 3: Implement** the modules, then the script (argument parsing like `scripts/photos-meta.mts`, `fetch` for the feed, Open Library and images, usage line printed on bad arguments, exit 1 on any error with a one-line message).
- [ ] **Step 4: Run** the tests — PASS. Smoke: `pnpm recos:add 2099-01 book 9780571364886` in a scratch copy, inspect the JSON and WebP, delete them.
- [ ] **Step 5: Commit** `feat(recommendations): add a pick and its cover from Letterboxd or Open Library / ajouter une recommandation et sa couverture depuis Letterboxd ou Open Library`.

### Task 4: `pnpm recos:recap`

**Files:**

- Create: `lib/recommendations/letterboxd-export.ts`, `scripts/recos-recap.mts`
- Modify: `package.json` (`"recos:recap": …`, same pattern)
- Test: `lib/recommendations/letterboxd-export.test.ts`, fixtures `lib/recommendations/fixtures/list.csv` and `ratings.csv` (shape of the real export, invented rows, one title with a comma and one with `""` quotes)

**Interfaces:**

- Consumes: Task 1 `Recap`; Task 2 `getRecommendations` (to reuse covers); Task 3 `writeCover`, `slugify`.
- Produces:

```ts
export type ExportFilm = {
  position: number;
  name: string;
  year: number;
  url: string;
};
export function parseCsv(text: string): string[][]; // RFC 4180: quotes, "" escapes, commas, CRLF
export function parseListExport(text: string): ExportFilm[]; // skips the header block up to the "Position,Name,Year,URL,Description" row
export function parseRatings(text: string): Map<string, number>; // "Letterboxd URI" → Rating
export function buildRecap(
  top: ExportFilm[],
  catchUps: ExportFilm[],
  ratings: Map<string, number>,
): Recap; // no covers
```

- CLI: `pnpm recos:recap <YYYY> <export-folder> [--poster <rank>=<image-url> …]`. Reads `lists/mon-top-<YYYY>.csv`, `lists/mes-rattrapages-<YYYY>.csv` (a missing list gives `[]` and a warning), `ratings.csv`. For ranks 1–10 of `topFilms`: reuse a month item's cover when a `film` item has the same title (case-insensitive, fr title) and year, copying it to `public/recommandations/recap/<YYYY>/<slug>.webp`; else use `--poster`; else no cover, and print `No poster for #<rank> <title> (<year>): pass --poster <rank>=<image-url>.` Writes `content/recommandations/recap/<YYYY>.json`.

- [ ] **Step 1: Write the failing tests:**
  - `parseListExport(fixture)` returns the films with positions 1…n, `"Crouching Tiger, Hidden Dragon"` intact and the `""`-escaped title unescaped; the header block (`Mon top 2026` row) is not a film;
  - `parseRatings` maps `https://boxd.it/…` to `4.5`;
  - `buildRecap` sets `rank` from `position`, `rating` when known and leaves it out otherwise;
  - `parseCsv` handles CRLF line ends.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** the module and the script.
- [ ] **Step 4: Run** — PASS. Smoke on Julien's export: `pnpm recos:recap 2026 ~/Desktop/letterboxd-ivespower-2026-12-21-19-21-utc` produces about 64 top films (rank 1 « Digger ») and about 18 catch-ups (rank 1 « Grave of the Fireflies »). Do not commit this output yet (Task 5 does, with posters).
- [ ] **Step 5: Commit** `feat(recommendations): build the yearly recap from the Letterboxd export / construire le récap annuel depuis l'export Letterboxd`.

### Task 5: Project skill and the first real content (with Julien)

**Files:**

- Create: `.claude/skills/recommandations/SKILL.md`
- Create: `content/recommandations/2026-12.json`, `content/recommandations/recap/2025.json`, `content/recommandations/recap/2026.json`, covers under `public/recommandations/`

**Interfaces:**

- Consumes: `pnpm recos:add`, `pnpm recos:recap` (Tasks 3–4).

- [ ] **Step 1: Write the skill** (frontmatter `name: recommandations`, description in English: "Use when Julien wants to publish his monthly picks or a yearly recap on the Recommendations page"). Body, in English: accept loose input (titles, ratings, sentences, favorites); for each work run `recos:add` (film by title or link, book by ISBN — look the ISBN up and confirm it with Julien, series/game with a cover image URL Julien gives or approves); ask only for what is missing (rating, creator of a film, English sentence is optional); never invent a sentence for Julien; playlist: ask for the Apple Music link and cover; yearly: `recos:recap` with the export path, then ask for missing top-10 posters; verify with `pnpm test`, `pnpm build`, a look at `/fr/recommandations` in the browser; branch `feat/recos-<YYYY-MM>`, commit `feat(content): add the <month> picks / ajouter les recommandations de <mois>`, PR per the global rules.
- [ ] **Step 2: Use the skill with Julien** for December 2026: he gives the works; run the scripts; review the JSON with him.
- [ ] **Step 3: Run** `pnpm recos:recap 2026 <export>` and `pnpm recos:recap 2025 <export>`, asking Julien for missing top-10 posters.
- [ ] **Step 4: Run** `pnpm test` — `lib/recommendations.test.ts` plus a new test in it that loads the real `content/` without throwing — PASS.
- [ ] **Step 5: Commit** skill and content separately: `feat(recommendations): add the project skill to publish picks / ajouter le skill du projet pour publier les recommandations`, then `feat(content): add the December 2026 picks and the 2025 and 2026 recaps / ajouter les recommandations de décembre 2026 et les récaps 2025 et 2026`.

### Task 6: The page

**Files:**

- Modify: `i18n/routing.ts`, `messages/fr.json`, `messages/en.json`
- Create: `app/[locale]/recommandations/page.tsx`, `page.module.css`, `opengraph-image.tsx`
- Create: `components/recommendations/` — `favorite-card.tsx`, `pick-row.tsx`, `playlist-card.tsx`, `month-picks.tsx` (one month's content), `previous-month.tsx` (`<details id="YYYY-MM">`), `year-recap.tsx`, `verdict-stamp.tsx`, `rating-stars.tsx`, `open-hash-details.tsx` (`"use client"`), each with a `.module.css`
- Create: `lib/month-label.ts` + `lib/month-label.test.ts`, `lib/hash-details.ts` + `lib/hash-details.test.ts`
- Create: `features/recommendations.feature` (+ steps in `features/steps/` only where existing steps do not fit)
- Modify: `features/seo.feature`, `features/hreflang.feature` example tables (add both paths), `lib/known-path.test.ts` (`/recommandations` and its share image are known)

**Interfaces:**

- Consumes: `getRecommendations`, `ResolvedRecoMonth`, `ResolvedRecapYear`, `formatStars` (`lib/letterboxd-feed.ts`), `ExternalLink`, `pageMetadata(params, "RecommendationsPage", "/recommandations")`, `ogImage(params, "RecommendationsPage", <avatar>)`.
- Produces:
  - `formatMonth(month: string, locale: AppLocale): string` — `"2026-12"` → `"Décembre 2026"` / `"December 2026"` (`Intl.DateTimeFormat`, `timeZone: "UTC"`, first letter capitalised).
  - `hashTarget(hash: string): string | undefined` — `"#2026-11"` → `"2026-11"`, `"#2026"` → `"2026"`, anything else → `undefined`.
  - Messages namespace `RecommendationsPage`: `title` (« Recommandations » / « Recommendations »), `description`, `intro` (« Ce que je regarde, lis, écoute et joue. Un mois à la fois, avec ce que j'ai adoré et ce que je déconseille. » / « What I watch, read, listen to and play. One month at a time, with what I loved and what I would skip. »), `letterboxd`, `thisMonth`, `previousMonths`, `recap`, `topFilms`, `topFilmsMore` (« Les films {from} à {to} »), `catchUps`, `filmFavorites`, `yearFavorites`, `category.{film,series,book,game}` (singular) and `categoryPlural.{…}`, `verdict.{favorite,recommended,notRecommended}` (« Coup de cœur / Recommandé / Déconseillé », « Favorite / Recommended / Not recommended »), `rating` (« {rating} sur 5 » / « {rating} out of 5 »), `coverAlt` (« Couverture de {title} » / « Cover of {title} »), `playlist`, `listen` (« Écouter sur Apple Music » / « Listen on Apple Music »), `monthSummary` (ICU plural over favorite/recommended/notRecommended, zero parts omitted), `empty` (« Les premières recommandations arrivent bientôt. » / « The first picks are coming soon. »). `Navigation.recommendations`: « Recos » / « Picks ».

Page order (piste A): head (h1, intro, Letterboxd link from `profile.letterboxd` when set) → `months[0]` under the kicker `thisMonth` with `<h2 id="YYYY-MM">` → `previousMonths` as `<details>` with `<summary>` « Novembre 2026 — 3 coups de cœur · 2 recommandés » → each year `<section id="YYYY">`: top 10 posters (`<ol>`), rest in a `<details>` `<ol start="11">`, catch-ups `<ol>`, or `filmFavorites` when no recap; then `yearFavorites` by category (a category with no item is skipped). Favorites grid 4 columns ≥ 1100 px, 2 at ≤ 1100 px, 1 at ≤ 760 px; top-10 row scrolls horizontally at ≤ 760 px. A missing poster: `--color-text` 2:3 block with the title. Stars: `formatStars` with `aria-hidden` plus visually hidden `rating` text. Stamp styling taken from `components/not-found/film-ticket.module.css` `.stamp` (move it into `verdict-stamp.module.css` and reuse it in the ticket if the diff stays small). Every external link via `ExternalLink`.

- [ ] **Step 1: Write the failing unit tests** for `formatMonth` (`"2026-01"` fr → `"Janvier 2026"`, en → `"January 2026"`) and `hashTarget` (cases above, plus `""` and `"#photo"` → `undefined`).
- [ ] **Step 2: Write `features/recommendations.feature`** (FR and EN outlines on the real December 2026 content): h1; the month heading « Décembre 2026 » / « December 2026 »; a favorite of the month shows « Coup de cœur »; a link to a Letterboxd review opens in a new tab; the playlist link (if the month has one); the recap section `#2026` shows the top film rank 1 « Digger » and `#2025` exists; « Rattrapages » / « Catch-ups »; `/fr/recommandations#2026-12` scrolls to the month; viewport 390 and 1440 do not scroll horizontally; no accessibility violations.
- [ ] **Step 3: Run** `pnpm test lib/month-label.test.ts lib/hash-details.test.ts` — FAIL; `pnpm build:e2e && pnpm test:e2e features/recommendations.feature` — FAIL (route missing).
- [ ] **Step 4: Implement** routing, messages, components, page (`generateMetadata` via `pageMetadata`, no `revalidate`), share image (pick an existing avatar: `wave`), `open-hash-details.tsx` (on mount and on `hashchange`, open the `<details>` whose id is `hashTarget(location.hash)` or that contains that id, then scroll it into view respecting `prefers-reduced-motion`).
- [ ] **Step 5: Run** unit tests, `pnpm build:e2e && pnpm test:e2e`, `pnpm check:static` (the page must be prerendered), `pnpm lint`, `pnpm typecheck` — all PASS. Screenshot `/fr/recommandations` at 1440 and 390 and compare with piste A.
- [ ] **Step 6: Commit** `feat(recommendations): show the picks page / afficher la page des recommandations`.

### Task 7: Navigation and home poster

**Files:**

- Modify: `components/site-nav.tsx`, `components/site-header.module.css` (only if the bar overflows), `features/navigation.feature`
- Modify: `lib/schemas.ts` (`homeSectionSchema` gains `"recommendations"`), `lib/content.ts` (`sectionPathnames`, `ResolvedPoster.covers?: ResolvedPosterImage[]`, `getHome` resolves it with `getLatestCovers(4)` when the section is present), `content/home.json`, `components/home/poster-*.tsx` + CSS, `features/home.feature`, `lib/content.test.ts`
- Maybe modify: `next.config.ts` (`outputFileTracingIncludes` for `content/recommandations/**/*.json` on `/[locale]` if the traced files of the home lack it)

**Interfaces:**

- Consumes: `getLatestCovers` (Task 2), `Navigation.recommendations` (Task 6).

- [ ] **Step 1: Mockup first.** Show Julien, in the brainstorm companion (`.superpowers/brainstorm/`), two or three layouts of the poster mosaic (2×2 covers, fanned covers, a row of covers on the clay poster) at the carousel's real size; record his pick in the spec under « Ce qui est décidé ». Do not code before he picks.
- [ ] **Step 2: Write the failing tests:** `lib/content.test.ts` — a `recommendations` poster in a fixture `home.json` resolves `href: "/recommandations"` and `covers` (≤ 4, favorites first); with no month, `covers` is `[]` and the poster still renders its title. `features/navigation.feature` — `/fr/recommandations` marks « Recos » as current; the 761 px English bar scenario gets a French twin (`/fr/parcours`); the phone menu lists « Recos ». `features/home.feature` — the carousel has a link « Recommandations » / « Recommendations » to the section.
- [ ] **Step 3: Run** — FAIL.
- [ ] **Step 4: Implement**: sixth nav link after Podcast; poster in `content/home.json` after the podcast poster (kicker « Sur mon canapé » / « On my couch », title, description, cta « Voir les recos » / « See the picks » — wording checked with Julien in Step 1), mosaic per the picked mockup with `next/image` and empty `alt` (decorative; the poster title carries the meaning). If the bar overflows at 761 px in French or English, raise the burger breakpoint in `site-header.module.css` and the matching `@media` of every component that keys on 760 px only if needed, keeping the e2e 761 px scenarios green.
- [ ] **Step 5: Run** `pnpm test`, `pnpm build:e2e && pnpm test:e2e`, `pnpm check:static`; check `.next/server/app/[locale]/page.js.nft.json` lists `content/recommandations` files (else add `outputFileTracingIncludes` and rebuild).
- [ ] **Step 6: Commit** `feat(recommendations): add the section to the navigation and the home / ajouter la section à la navigation et à l'accueil`.

### Task 8: Legal notice and documentation

**Files:**

- Modify: `content/mentions-legales.fr.mdx`, `content/mentions-legales.en.mdx` (credits: « Les affiches et couvertures de la page Recommandations appartiennent à leurs ayants droit. » / « Posters and covers on the Recommendations page belong to their rights holders. »), `features/legal.feature` if it asserts the credits text
- Create: `docs/features/recommendations.md` (content format, verdict rule, scripts, skill, recap, home poster)
- Modify: `CLAUDE.md` (Structure: `content/recommandations/` and `public/recommandations/`; Commandes: `pnpm recos:add`, `pnpm recos:recap`), `julien-gaudet - Document de conception.md` (sections table row, roadmap item checked with branch and date — local file, not committed)

- [ ] **Step 1: Edit** the files above.
- [ ] **Step 2: Run** `pnpm format:check`, `pnpm test:e2e features/legal.feature` — PASS.
- [ ] **Step 3: Commit** `docs(recommendations): document the picks page and credit the covers / documenter la page des recommandations et créditer les couvertures`.
