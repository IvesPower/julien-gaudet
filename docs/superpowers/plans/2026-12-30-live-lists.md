# Live lists and fan tabs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the first 10 films of every Letterboxd list current each day, show a poster for every film with localized titles, and split Recommendations into three fan tabs.

**Architecture:** The profile feed gives the head of each list; the repository keeps the rest from the last export, with TMDB ids, titles and poster paths. `lib/live-lists.ts` merges both on the server, inside pages regenerated daily. The tabs are links driven by the URL anchor, like the wheels.

**Tech Stack:** Next.js 16 (ISR), next-intl, Zod, fast-xml-parser, TMDB API v3, Vitest, Playwright BDD.

**Spec:** [2026-12-30-live-lists-design.md](../specs/2026-12-30-live-lists-design.md)

## Global Constraints

- Only the tabs are new design: cards, playlist, wheels, podium, small posters, stars and profiles keep theirs.
- Colors only from `app/tokens.css`; CSS Modules; no `any`; code and output in English.
- `export const revalidate = 86400` on Recommendations, as on Podcast.
- Never guess a film: an ambiguous title keeps its Letterboxd title and the dark block.
- A failing feed or TMDB never fails a build or a page; `TMDB_API_KEY` never reaches a log or the client.
- Tests read `LETTERBOXD_FEED_FILE` and `TMDB_FIXTURE_FILE`, never the network, for data.
- TMDB notice, verbatim: "This product uses the TMDB API but is not endorsed or certified by TMDB."

## Review Focus

- Two films with the same title in one list: the year of the link decides, neither disappears (Task 1).
- A title with an apostrophe, `&` or an accent, escaped in the feed: still the stored film (Task 1).
- A list of 11 films: "See film 11", not "11 to 11" (Task 3).
- `#rattrapages-2027` when that year has no catch-ups: the page opens on the first tab (Task 4).
- A new list that exists only in the feed: shown with its films (Task 1).

---

### Task 1: Read and merge the lists

**Files:** Modify `lib/letterboxd-feed.ts`, `lib/schemas.ts`; create `lib/tmdb.ts`, `lib/live-lists.ts` and their tests; modify both fixtures and `next.config.ts`.

**Interfaces (produces):**

- `recapFilmSchema.tmdb?: { id: number; title: { fr: string; en: string }; poster?: { fr: string; en: string } }`
- `parseFeedLists(xml): { slug: string; films: { title: string; url: string }[] }[]`
- `parseFeedRatings(xml): { slug: string; title: string; year: number; rating: number; tmdbId?: number }[]`
- `createTmdb(env): Tmdb | undefined`, `Tmdb.film(id): Promise<TmdbFilm>`, `Tmdb.candidates(title, year?): Promise<Candidate[]>` (exact titles; same year first, else one year apart)
- `getLiveLists(username, env): Promise<LiveLists | undefined>`, `LiveLists = { slugs: string[]; merge(slug, stored): Promise<ListFilm[]> }`

- [ ] Failing tests: feed order leads and the rest follows, renumbered; new rating wins over the stored one, below rank 10 too; TMDB id from the ratings; one exact candidate accepted, two refused; same title twice; escaped titles; feed down → `undefined`; TMDB down → Letterboxd title.
- [ ] Implement, run `pnpm exec vitest run lib`, commit.

### Task 2: One export command

**Files:** Create `scripts/lists-sync.mts`; delete `scripts/recos-recap.mts`, `scripts/podcast-season.mts`; modify `package.json`, `lib/recommendations/export-options.ts`, `content/**/recap/*.json`, `content/podcast-saisons/*.json`.

**Interfaces:** `pnpm lists:sync <export-folder> [--tmdb "<title> (<year>)=<id>" …] [--poster <list>:<rank>=<image> …]`. `listTarget(slug): { kind: "top" | "catch-ups" | "season"; key: string } | undefined`.

- [ ] Failing tests for `listTarget` and both flags; implement; run on the export of 21 December.
- [ ] Every ambiguous film is printed with its candidates; choose with evidence, re-run, check ranks and ratings did not change, commit.

### Task 3: A poster for every film

**Files:** Create `lib/ranked-film.ts`; modify `lib/recommendations.ts`, `lib/podcast-seasons.ts`, `components/recommendations/ranked-films.tsx`, `year-recap.tsx`, both pages, messages, `next.config.ts`.

**Interfaces:** `resolveFilm(film: ListFilm, locale): ResolvedRecapFilm`; `getRecommendations(locale, contentDir?, live?)`; `getPodcastSeasons(locale, contentDir?, live?)`; `<RankedFilms films podium />` (podium, posters to 10, then a fold of posters).

- [ ] Failing unit tests and scenarios (titles by language, folded posters, 11 films); implement; cover files checked by a unit test instead of the page; commit.

### Task 4: The fan tabs

**Files:** Create `lib/reco-tabs.ts`, `components/recommendations/fan-tabs.tsx` and `.module.css`; modify `period-explorer.tsx`, the page, messages, steps.

**Interfaces:** `tabFromHash(hash, tabs): number`; `tabTarget(tab, current): string` keeps the year between Tops and Catch-ups.

- [ ] Failing scenarios: click, keyboard, anchors `#2026-11`, `#2025`, `#rattrapages-2025`, year kept, no JavaScript, reduced motion, 375 and 1440 px, axe; implement; commit.

### Task 5: Notice, docs and full check

**Files:** `content/mentions-legales.*.mdx`, `docs/features/{recommendations,podcast,content}.md`, `CLAUDE.md`, the `recommandations` skill, `.github/workflows/ci.yml`.

- [ ] Notice and logo in both languages, docs, then lint, format, types, unit, build, `check:static`, scenarios, and a look at both pages.
