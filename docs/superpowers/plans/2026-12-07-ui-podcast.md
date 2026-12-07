# UI podcast page (PR 7) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give `/fr/podcast` and `/en/podcast` the mockup's look: a hero with the clay avatar at the mic, the tagline as title and the listen buttons; a rosy band with the Pizza Ananar logo and the latest episodes; a grid of glass cards to follow the show; a glass card to the projects page.

**Architecture:** Server components only, no client JavaScript. `EpisodeItem` moves to `components/podcast/` with its own CSS module; the page gets a CSS module and three small server components (hero, follow grid, editing card) so `page.tsx` stays a list of sections. Content still comes from `content/podcast.json` and the RSS feed; only interface strings are added to `messages/`.

**Tech Stack:** Next.js 16.4 App Router, React 19.3, next-intl 4, CSS Modules, `next/image`, Vitest 5, Playwright BDD + axe.

**Spec:** `docs/superpowers/specs/2026-11-29-lot-ui-integration-design.md` (« Pages (PR 2 à 7), principes communs », « Notes par page › Pizza Ananar », « Tests »). Visual reference: `project/Podcast.dc.html` and `project/Podcast.en.dc.html` of the canvas `https://claude.ai/artifact/R8bTr1kURQiuMejpL1wr5f`.

## Global Constraints

- Branch `feat/ui-podcast` (from `main` after PR #12). Commits `type(scope): English / français` + `Co-Authored-By` line; PR title and body bilingual per the global `CLAUDE.md`.
- TypeScript strict, no `any`; code, comments and program output in English; site copy FR and EN, in `content/` or `messages/`.
- CSS Modules with tokens from `app/tokens.css` only; `lib/css-colors.test.ts` stays green. No new token is needed: hero `--color-bg`, band `--color-surface`, rules `--color-line`.
- Materials via `composes:` from `components/ui/materials.module.css`: `glassAccent` (first listen button), `glass` (other listen buttons, episode « Écouter », follow cards, editing card).
- Breakpoint `max-width: 760px`; motion tokens only; `prefers-reduced-motion` already handled by the materials.
- No `"use client"` added; `revalidate = 86400` kept; `/fr/podcast` and `/en/podcast` stay prerendered (`pnpm check:static`).
- External links through `ExternalLink` (new tab + hidden hint), internal links through `Link` from `@/i18n/navigation`.
- `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm check:static`, `pnpm test:e2e` (after `pnpm build:e2e`) all pass.

## Decisions for this PR

Taken with Julien on 7 December 2026:

1. **H1 = the tagline** (`podcast.tagline`, « On parle ciné qui a mal vieilli, mais avec amour. »), as in the mockup. `PodcastPage.heading` (« Un podcast cinéma avec Franck et Julien ») becomes the rust eyebrow `<p>` above it. Page `<title>` and description unchanged.
2. **Episode dates stay a short date in letters** (`dateStyle: "medium"`: « 11 nov. 2026 », « Nov 11, 2026 »), not the mockup's « 11.11.2026 », ambiguous in English. The date column is 112 px instead of 96.

Builder decisions _(to list in the PR Notes)_:

3. **No year after the episode title**: the mockup's « (2002) » is not in the feed (titles only), so it is dropped rather than parsed or authored.
4. **Avatar**: `~/Desktop/site julien gaudet/podcast.png` → `public/avatars/mic.webp` with sharp (alpha kept, `quality: 82`, longest side 1400 px, like `desk.webp`); no script committed. Alt in `messages` (`PodcastPage.avatarMicAlt`): FR « Julien en pâte à modeler, au micro de Pizza Ananar », EN « Clay Julien at the Pizza Ananar mic ». It is the page's LCP image (`preload`).
5. **Logo** `public/podcast/pizza-ananar.webp` (900 × 883, no alpha) above « Derniers épisodes », `mix-blend-mode: multiply` so its white disappears on the band; it carries the show's name, so its alt is `PodcastPage.logoAlt`: FR « Pizza Ananar, un podcast cinéma », EN « Pizza Ananar, a film podcast ».
6. **Listen buttons**: no visible heading, as in the mockup; the `<ul>` keeps the name `t("listenOn")` through `aria-label`. The first platform (`listen[0]`) is the accent button with the play icon, the others are glass.
7. **Follow cards**: each card is one `ExternalLink` (network name as title, handle below, `↗` `aria-hidden`). Two Letterboxd cards are told apart by their handle, which is part of the link's name.
8. **Editing card**: the whole card is one internal link to `/projets`; its name is the title and the sentence. `editingText` stops being a rich message (no `<link>` tag): FR « podcleaner-clips et podcleaner-editor sont nés pour ce podcast. », EN keeps its current words without the tag.
9. **Full-bleed band**: the episodes section cancels the layout's 16 px gutter (`margin-inline: -16px`) so its `--color-surface` background reaches the screen edges; its content stays within 1040 px. The hero is `min-height: calc(100svh - var(--header-offset))`.
10. One shared `PlayIcon` (`components/ui/play-icon.tsx`, the mockup's stroke triangle, `aria-hidden`) for the Spotify button and every « Écouter ».

## Review Focus

1. **No horizontal scroll at 390 px**: long episode titles, the 4 listen buttons and the follow grid wrap → Task 2 e2e « the page does not scroll horizontally » at 390 and 1440 px.
2. **Accessible names of repeated links**: six « Écouter » buttons and two Letterboxd cards must each have a distinct name → existing `aria-label` « Écouter {title} » kept (Task 1), Letterboxd names include the handle (Task 2 e2e: link « Letterboxd Franck » and « Letterboxd Julien »).
3. **Feed without duration**: an episode with no `durationSeconds` shows its date alone, without an empty line or stray separator → Task 1 unit test.
4. **Contrast on the rosy band**: muted text and the glass button on `--color-surface` pass axe → Task 2 e2e (`no accessibility violations` at both widths).
5. **English page, French feed**: episode titles and excerpts keep `lang="fr"` on the English page, never the labels → Task 1 unit test.

---

### Task 1: Episode row

**Files:**

- Create: `components/podcast/episode-item.tsx` (moved from `components/episode-item.tsx`, deleted), `components/podcast/episode-item.module.css`, `components/ui/play-icon.tsx`
- Test: `components/podcast/episode-item.test.ts`

**Interfaces:**

- Produces: `EpisodeItem({ episode, locale }: { episode: Episode; locale: AppLocale })`: a **synchronous** component (`useTranslations("PodcastPage")` instead of `await getTranslations`, so `renderToStaticMarkup` can render it under `NextIntlClientProvider`, like `ExternalLink`) rendering one `<article>` (to be put in an `<li>` by the page); `PlayIcon({ size }: { size: number })`.

Markup (grid `112px minmax(0, 1fr) auto`, gap 20 px, padding 20 px 0, bottom rule `--color-line`; one column under 760 px): a meta column (date `<time>` in `--color-accent` Inter Tight 15 px, then duration `<time>` 13 px muted, tabular numbers), a body (`<h3 lang="fr">` Inter Tight 500 21 px line-height 1.2, excerpt `<p lang="fr">` 15 px muted `max-width: 70ch`), and the glass « Écouter » `ExternalLink` (44 px high, accent text 14 px, `PlayIcon` 12) with `aria-label` `t("listen", { title })`.

- [ ] **Step 1: Write the failing tests**

Render with `renderToStaticMarkup` inside `NextIntlClientProvider` (`locale` and `messages/<locale>.json`), as `components/project-article.test.ts` does. Cases:
- `episode-item renders both times and the listen link`: an episode with `durationSeconds: 8760` in `fr` → two `<time>`, `datetime` values `2026-11-11T…` and `PT2H26M`, link `aria-label="Écouter <title>"`.
- `episode-item without duration shows the date alone`: no `durationSeconds` → exactly one `<time>`, no ` · ` in the output.
- `episode-item keeps the feed in French on the English page`: `en` → `<h3 lang="fr">` and excerpt `lang="fr"`; the link text « Listen » has no `lang`.

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test components/podcast/episode-item.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement** the move, the CSS module and `PlayIcon`; update the import in `app/[locale]/podcast/page.tsx`.

- [ ] **Step 4: Run them to verify they pass**

Run: `pnpm test components/podcast/episode-item.test.ts && pnpm typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

`feat(podcast): style the episode row from the mockup / mettre en forme la ligne d'épisode d'après la maquette`

### Task 2: Podcast page

**Files:**

- Create: `public/avatars/mic.webp`, `app/[locale]/podcast/page.module.css`, `components/podcast/podcast-hero.tsx` + `.module.css`, `components/podcast/follow-grid.tsx` + `.module.css`, `components/podcast/editing-card.tsx` + `.module.css`
- Modify: `app/[locale]/podcast/page.tsx`, `messages/fr.json`, `messages/en.json` (`PodcastPage`: add `avatarMicAlt`, `logoAlt`; plain `editingText`), `features/podcast.feature`, `features/steps/content.steps.ts` (only if a new step is needed), `docs/features/podcast.md`
- Test: `features/podcast.feature`

**Interfaces:**

- Consumes: `EpisodeItem`, `PlayIcon` (Task 1); `getPodcast(locale)` → `{ tagline, intro, listen, episodes, follow, … }` (unchanged).
- Produces: `PodcastHero({ podcast, locale })`, `FollowGrid({ follow })`, `EditingCard()`: server components.

Sections, in order, matching the mockup (values from `Podcast.dc.html`):
- **Hero** (`--color-bg`): avatar (`flex: 1.2 1 460px`, `max-width: 680px`, `sizes="(max-width: 760px) 94vw, 50vw"`) beside a column (gap 18 px): eyebrow `heading` (14 px 500 accent), `<h1>` tagline (Inter Tight 500, `clamp(36px, 5vw, 68px)`, line-height 1.05, `--tracking-heading`), intro (`max-width: 52ch`, muted), listen `<ul aria-label>` of 48 px buttons (gap 8 px, wrap). Stacks under 760 px. Tagline and intro keep `lang={langAttr(…)}`.
- **Episodes band** (`aria-labelledby`, `--color-surface`, padding 96 px 20 px, full-bleed per decision 9): logo (`width: min(320px, 70vw)`, centred, 32 px below), head row (h2 `clamp(32px, 4vw, 48px)` + « Tous les épisodes → » `ExternalLink` to `listen[0].url`, 15 px 500, no underline), `<ol>` with top rule, one `<li>` per `EpisodeItem`.
- **Follow** (`aria-labelledby`, padding 96 px 0): h2, grid `repeat(auto-fill, minmax(260px, 1fr))` gap 12 px of glass cards (min-height 76 px, padding 0 20 px, name Inter Tight 19 px, handle 14 px muted, `↗` accent), then the editing card (margin-top 32 px, padding 20 px 24 px, title Inter Tight 20 px, sentence 15 px muted, `→` accent 20 px).
- JSON-LD script unchanged.

- [ ] **Step 1: Write the failing scenarios** in `features/podcast.feature`

- Outline headings become the taglines: `On parle ciné qui a mal vieilli, mais avec amour.` / `Films that aged badly, discussed with love.`
- Add to the outline: `And the page has a link "Letterboxd Franck" to "https://boxd.it/giSu1"` and `And the page has a link "<editing>" to "<projects>"` with examples `Les coulisses du montage podcleaner-clips et podcleaner-editor sont nés pour ce podcast.` → `/fr/projets` and the English equivalent → `/en/projects` (adjust to the exact accessible name the step computes).
- New outline `The podcast page fits a phone and a desktop` at widths 390 and 1440 on `/fr/podcast`: `Then the page does not scroll horizontally` and `And the page has no accessibility violations` (reuse the viewport step of `home.feature`).

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm build:e2e && pnpm test:e2e features/podcast.feature`
Expected: FAIL on the main heading and the editing link.

- [ ] **Step 3: Export the avatar** (decision 4) and **implement** the components, the page and the messages. Update `docs/features/podcast.md`: drop « Le format de date … sera finalisé au lot d'intégration UI », add a short « Mise en page » paragraph (hero with tagline as title, first platform highlighted and reused for « Tous les épisodes », logo, follow cards).

- [ ] **Step 4: Run everything**

Run: `pnpm lint && pnpm typecheck && pnpm format:check && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e`
Expected: all pass.

- [ ] **Step 5: Visual check** of `/fr/podcast` and `/en/podcast` at 1440 and 390 px against the two artboards; screenshots for the PR.

- [ ] **Step 6: Commit**

`feat(podcast): build the podcast page from the mockup / construire la page Pizza Ananar d'après la maquette`
