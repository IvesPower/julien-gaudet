# UI experience page (PR 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give `/fr/parcours` and `/en/experience` the mockup's look: a left column (title, intro, LinkedIn, timeline rail) and a dark clay detail panel showing one entry, with arrows and a `01 / 12` counter, while the full timeline stays in the prerendered HTML.

**Architecture:** The page renders on the server, as today, every entry as an `<article id="<slug>">` in its group section, plus a rail of anchor links (`#<slug>`). Without JavaScript or under 760 px, that is a readable page: the rail is a table of contents (desktop) or hidden (phone), the entries are stacked dark cards. A small client layer (one React context, three client components wrapping server children) turns it, on desktop after hydration, into the mockup's rail + single panel, and keeps the URL anchor in sync. Organisation logos are new optional content fields; entries without a logo show a monogram.

**Tech Stack:** Next.js 16.4 App Router, React 19.3, next-intl 4, CSS Modules, `next/image`, Zod 4, Vitest 5, Playwright BDD + axe.

**Spec:** `docs/superpowers/specs/2026-11-29-lot-ui-integration-design.md` (sections « Pages (PR 2 à 7), principes communs », « Notes par page › Parcours », « Écarts aux maquettes », « Tests »). Visual reference: artboards `project/Parcours.dc.html` and `project/Parcours.en.dc.html` of the canvas `https://claude.ai/artifact/R8bTr1kURQiuMejpL1wr5f` (Artifact tool, `action: "read"`, `path`). Logos are assets of the same artifact, one read per call with the asset id as `path` (all 48 × 48 WebP): `da33d877b4bd6434ff74c1f3f1edd19f` AXA France, `89e7dcbab1cae3240c94422dcb3e76ad` Lesaffre (both Lesaffre entries), `9e5ec5356dccb0c492d5a9a1bfbde5a1` OVH, `16eefa628d240bdc35777fb61dfa3de5` CESI, `6d394c3d028fa3988403da1482607d5a` Université de Lille.

## Global Constraints

- Branch `feat/ui-experience` (created from `main` after PR #7). Commits: `type(scope): English / français` + `Co-Authored-By` line. PR title and body bilingual per the global `CLAUDE.md`.
- TypeScript strict, no `any`; code, comments and program output in English; site copy in FR and EN.
- Styles: CSS Modules using only tokens from `app/tokens.css`; a new transparency (tag chip `rgba(255,255,255,0.16)`, selected rail item `rgba(255,255,255,0.6)` + border `rgba(255,255,255,0.9)`) is added there as a token. `lib/css-colors.test.ts` stays green.
- Materials through `composes:` from `components/ui/materials.module.css` (`glass` for LinkedIn, `clayDark` for the panel, `glassDark` for the highlights box and the arrows).
- Breakpoint from the mockup: `max-width: 760px`.
- Motion: `--duration-*`, `--ease-out`; the global `prefers-reduced-motion` rule already covers it.
- Content rule: adding a job, a degree or a logo touches only `content/parcours.json` and `public/experience/`; no copy in components.
- `/fr/parcours` and `/en/experience` stay prerendered (`pnpm check:static`); `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm test:e2e` (after `pnpm build:e2e`) all pass.
- Check with Context7 / Next.js DevTools before use: `next/image` `fill` + `sizes` in 16.4; `useSyncExternalStore` with a server snapshot (React 19.3).
- Decisions marked _(builder)_ below were not taken by Julien: they are listed in the PR's Notes.

## Decisions for this PR

1. **Anchors** _(builder)_: each entry gets `slug = kebab(org FR text) + "-" + start year`, accents stripped (`axa-france-2024`, `lesaffre-phileo-2023`, `lesaffre-2016`, `universite-de-lille-2012`, `lycee-albert-chatelet-2009`). Same anchor in FR and EN, like the lot 4 talk anchors. Two entries with the same slug fail the build with a `ContentError`. No `id` field to write by hand.
2. **Logos**: optional `logo` field in `parcours.json`, a file name under `public/experience/` (`axa-france.webp`, `lesaffre.webp`, `ovh.webp`, `cesi.webp`, `universite-de-lille.webp`, copied from the mockup assets). A missing file fails the build (`ContentError`). Logos are decorative (`alt=""`): the organisation name is written next to them.
3. **Monograms**: optional `monogram` field (1 to 3 characters); without it, the initials of the first two words of the org (`Néo Carbone` → `NC`, `BOLD` → `B`). `parcours.json` sets the two the rule would get wrong against the mockup: Trafic3w `T3`, Lycée Albert Châtelet `AC`.
4. **The panel is the article** _(builder)_: each server-rendered `<article>` is styled as the dark clay panel (logo tile, kicker · period, role as `<h3>`, org · place, glass box with highlights and tags). Without JS they stack as cards; with JS on desktop only the selected one is shown (`hidden` on the others' `<li>`), so screen readers read exactly what is on screen.
5. **Rail** _(builder)_: a `<nav aria-label="Chronologie|Timeline">` of `<a href="#slug">` links (logo or monogram tile, period, role, org), with the group labels « Expériences » / « Formation ». Without JS on desktop it is a sticky table of contents; with JS a click selects the entry (`preventDefault`, `history.replaceState`) and the link gets `aria-current="true"`. Under 760 px the rail is hidden and the full list shows: the spec's rule « sous 760 px : la liste complète » wins over the mockup's horizontal rail.
6. **Arrows and counter** come from the client component (absent before hydration and without JS), top right of the panel: `01 / 12` counts across both groups in rail order; `Élément précédent` / `Élément suivant` (`Previous item` / `Next item`) are `disabled` at the ends (the mockup clamps, it does not loop).
7. **Opening on an anchor**: a known slug in `location.hash` at load (or on `hashchange`) selects that entry; an unknown or empty hash selects the first one.
8. **« CV en PDF »** is not built (spec decision 6).
9. **Group headings** stay as `<h2>` in their `<section>` (regions « Expériences » / « Formation »); in the enhanced layout they are visually hidden.

## Review Focus

1. **Desktop with JS, the existing scenario breaks**: `the section "Expériences" lists 8 entries` counts only visible articles, and the enhanced view shows one → Task 4 moves that scenario to a 375 px viewport and adds a JS-off scenario.
2. **Unknown anchor** (`/fr/parcours#nope`, or an old link after an org rename): the page opens on the first entry, no blank panel → Task 2 unit test `indexFromHash`, Task 4 e2e.
3. **Resize across 760 px with JS on** (rotating a tablet): the layout switches between full list and panel without a reload, and no entry stays hidden in the list mode → Task 3 uses `matchMedia` through `useSyncExternalStore`; Task 4 e2e resizes from 1440 to 375 and counts 12 articles.
4. **A logo file name in `parcours.json` that is not in `public/experience/`**: the build fails naming the file and the path, not a broken image → Task 1 unit test.
5. **Long English role** (« Scrum Master & developer analyst, React TypeScript & .NET Core ») at 375 px: no horizontal page scroll → Task 4 e2e `the page does not scroll horizontally`.

---

### Task 1: Slugs, logos and monograms in the content

**Files:**

- Modify: `lib/schemas.ts` (`experienceSchema`), `lib/content.ts` (`ResolvedExperience`, `resolveExperience`, `getExperiences`), `lib/content.test.ts`, `lib/schemas.test.ts`, `content/parcours.json`
- Create: `public/experience/axa-france.webp`, `lesaffre.webp`, `ovh.webp`, `cesi.webp`, `universite-de-lille.webp` (mockup assets, copied as is)

**Interfaces:**

- Produces (schemas.ts): `experienceSchema` gains `logo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*\.(webp|png|svg)$/).optional()` and `monogram: z.string().min(1).max(3).optional()`.
- Produces (content.ts): `ResolvedExperience` gains `slug: string`, `logo?: string` (public URL, `/experience/<file>`) and `monogram: string` (always set). `getExperiences(locale, contentDir?, publicDir?)` keeps its return shape. Exported helpers `experienceSlug(org: Experience["org"], start: PeriodDate): string` and `monogramOf(orgText: string): string`.

- [ ] **Step 1: Write the failing tests**

`lib/content.test.ts`, `describe("getExperiences")` (with `writeContent` and a temp `publicDir`):

- `it("gives each entry an anchor from its organisation and start year")`: entries `{ org: "AXA France", start: "2024-01" }` and `{ org: { fr: "Université de Lille", en: "University of Lille" }, start: "2012" }` → slugs `"axa-france-2024"`, `"universite-de-lille-2012"` in both locales.
- `it("rejects two entries with the same anchor")`: two entries `org: "Lesaffre"`, `start: "2016-01"` and `"2016-09"` → rejects with `ContentError` whose message contains `parcours.json` and `lesaffre-2016`.
- `it("resolves a logo to its public URL")`: `logo: "ovh.webp"` with the file present in `publicDir/experience/` → `logo === "/experience/ovh.webp"`.
- `it("fails when a logo file is missing")`: `logo: "nope.webp"` → `ContentError` naming `parcours.json` and `logo`.
- `it("uses the monogram of the file, else the initials")`: `monogram: "T3"` → `"T3"`; `org: "Néo Carbone"` → `"NC"`; `org: "BOLD"` → `"B"`; `org: "Lycée Albert Châtelet"` without monogram → `"LA"`.

`lib/schemas.test.ts`: `logo: "AXA.png"` and `monogram: "ABCD"` are rejected.

- [ ] **Step 2: Run them and see them fail**

Run: `pnpm test lib/content.test.ts lib/schemas.test.ts`
Expected: FAIL (`slug`, `logo`, `monogram` undefined; schema accepts the bad values).

- [ ] **Step 3: Implement**

Slug: FR text of `org` (or the plain string), `normalize("NFD")`, strip combining marks, lowercase, each run of non-alphanumerics → one `-`, leading and trailing `-` trimmed (`Lesaffre · Phileo` → `lesaffre-phileo`), then `-` + the first four characters of `start`. Initials: first letter of each of the first two whitespace-separated words that start with a letter or digit, uppercased. Duplicate check after sorting, on all entries (both kinds). Logo existence checked with `fs.access` on `join(publicDir, "experience", logo)`, `publicDir` defaulting like `getHome`'s.

- [ ] **Step 4: Fill the content**

Copy the five mockup assets to `public/experience/` under the names of Decision 2. In `parcours.json`: `logo` on AXA France, both Lesaffre entries (`lesaffre.webp`), OVH, CESI, Université de Lille; `monogram: "T3"` on Trafic3w and `"AC"` on Lycée Albert Châtelet.

- [ ] **Step 5: Run the tests and the build**

Run: `pnpm test && pnpm build`
Expected: PASS; the build does not report a `ContentError`.

- [ ] **Step 6: Commit**

`feat(experience): give each entry an anchor, a logo or a monogram / donner à chaque entrée une ancre, un logo ou un monogramme`

---

### Task 2: Pure navigation logic

**Files:**

- Create: `lib/experience-nav.ts`, `lib/experience-nav.test.ts`

**Interfaces:**

- Produces: `indexFromHash(hash: string, slugs: readonly string[]): number` (accepts `"#slug"` or `"slug"`, URI-decoded; `0` when empty or unknown); `clampIndex(index: number, length: number): number`; `formatCounter(index: number, length: number): string` (zero-padded to two digits, `"01 / 12"`, `"12 / 12"`).

- [ ] **Step 1: Write the failing tests**

- `indexFromHash("#bold-2022", ["axa-france-2024", "bold-2022"]) === 1`; `indexFromHash("", slugs) === 0`; `indexFromHash("#nope", slugs) === 0`; `indexFromHash("bold-2022", slugs) === 1`.
- `clampIndex(-1, 12) === 0`; `clampIndex(12, 12) === 11`; `clampIndex(4, 12) === 4`.
- `formatCounter(0, 12) === "01 / 12"`; `formatCounter(11, 12) === "12 / 12"`.

- [ ] **Step 2: Run them and see them fail**

Run: `pnpm test lib/experience-nav.test.ts` → FAIL (module not found).

- [ ] **Step 3: Implement the three functions** in `lib/experience-nav.ts`.

- [ ] **Step 4: Run them** → PASS.

- [ ] **Step 5: Commit**

`feat(experience): add the timeline navigation logic / ajouter la logique de navigation de la chronologie`

---

### Task 3: The page, the rail and the panel

**Files:**

- Move and restyle: `components/experience-entry.tsx` → `components/experience/experience-entry.tsx` + `experience-entry.module.css`
- Create: `components/experience/experience-rail.tsx` (server), `components/experience/experience-explorer.tsx` (`"use client"`), `components/experience/experience-explorer.module.css`, `components/experience/org-mark.tsx` (server: logo or monogram tile, `size: "rail" | "panel"`)
- Modify: `app/[locale]/parcours/page.tsx`, create `app/[locale]/parcours/page.module.css`, `app/tokens.css`, `messages/fr.json`, `messages/en.json`

**Interfaces:**

- Consumes: `ResolvedExperience.slug | logo | monogram` (Task 1); `indexFromHash`, `clampIndex`, `formatCounter` (Task 2).
- Produces (experience-explorer.tsx), all client components:
  - `ExperienceExplorer({ slugs: string[]; children: ReactNode })`: context provider and root `<div>`; sets `data-enhanced` when the viewport is wider than 760 px (`useSyncExternalStore` on `matchMedia("(min-width: 761px)")`, server snapshot `false`); reads `location.hash` after hydration and on `hashchange`.
  - `ExperienceItem({ slug: string; children: ReactNode })`: an `<li>` with `hidden` when enhanced and not selected.
  - `ExperienceRailLink({ slug: string; children: ReactNode; className?: string })`: an `<a href={"#" + slug}>`; when enhanced, click selects (`preventDefault`, `history.replaceState(null, "", "#" + slug)`), `aria-current="true"` on the selected one.
  - `ExperienceControls()`: counter + previous/next buttons; renders nothing until enhanced; buttons `disabled` at the ends; selecting updates the anchor the same way.
- Produces (messages, `ExperiencePage`): `rail` « Chronologie » / « Timeline », `previous` « Élément précédent » / « Previous item », `next` « Élément suivant » / « Next item ».

- [ ] **Step 1: Read the artboards** `Parcours.dc.html` and `Parcours.en.dc.html` (lines 95–150 hold the page; the `<style>` block holds the 760 px rules) and note sizes: left column 360 px, gap 28 px, main padding 24/32/28 px; rail item padding 10/12 px with a 36 px tile (border `--color-line`, 2 px `--color-accent` when selected); panel padding 28/32 px, 60 px logo tile, role `clamp(30px, 4vw, 56px)`; tags 30 px high, radius 8 px.

- [ ] **Step 2: Build the server parts**

`page.tsx`: `ExperienceExplorer` around a two-column layout: left `<h1>`, intro, LinkedIn as a `glass` link with the external-link icon (from the mockup), `ExperienceRail`; right the two `<section aria-labelledby>` with `<h2>` and an `<ol>` of `ExperienceItem` › `ExperienceEntry`, and `ExperienceControls` positioned at the panel's top right. `ExperienceEntry` keeps its current text and `lang` attributes, adds `id={entry.slug}` on the `<article>` and the `OrgMark`.

- [ ] **Step 3: Style the three states**

- No JS, desktop: rail `position: sticky`, entries stacked as dark cards, `<h2>` visible.
- Enhanced (`[data-enhanced]`): the layout fills the viewport under the site header (min height 680 px as the mockup), the rail scrolls inside, the selected article fills the right column, `<h2>` visually hidden.
- ≤ 760 px (any JS state): rail hidden, cards stacked full width, panel padding 20 px.

- [ ] **Step 4: Check it by hand**

Run: `pnpm dev`, open `/fr/parcours` and `/en/experience` at 1440 and 390 px, compare to the artboards, click the rail and the arrows, load `/fr/parcours#efficom-2017`; then disable JavaScript and reload.

- [ ] **Step 5: Commit**

`feat(experience): build the timeline rail and the detail panel / construire le rail de la chronologie et le panneau de détail`

---

### Task 4: Scenarios, documentation

**Files:**

- Modify: `features/experience.feature`, `features/steps/content.steps.ts` (or a new `features/steps/experience.steps.ts`)
- Create: `docs/features/experience.md`
- Modify: `CLAUDE.md` (the `content/parcours.json` line: logos in `public/experience/`, anchors)

- [ ] **Step 1: Write the scenarios**

```gherkin
Scenario Outline: Read the experience timeline on a phone
  Given the viewport is 375 pixels wide
  When I open "<path>"
  # then the existing steps: heading, 8 / 4 entries, AXA France first, current role, LinkedIn link
  And the page does not scroll horizontally
  And the page has no accessibility violations

Scenario: The timeline without JavaScript
  Then without JavaScript "/fr/parcours" lists 12 entries and no button "Élément suivant"

Scenario: Pick an entry in the timeline
  When I open "/fr/parcours"
  Then the current entry contains "AXA France"
  And the counter reads "01 / 12"
  And the button "Élément précédent" is disabled
  When I pick "BOLD" in the timeline
  Then the current entry contains "BOLD"
  And the URL hash is "#bold-2022"
  And the counter reads "03 / 12"

Scenario: An anchor opens its entry
  When I open "/en/experience#efficom-2017"
  Then the current entry contains "Efficom"
  And the counter reads "09 / 12"

Scenario: An unknown anchor opens the first entry
  When I open "/fr/parcours#nope"
  Then the current entry contains "AXA France"

Scenario: The last entry has no next one
  When I open "/fr/parcours#lycee-albert-chatelet-2009"
  Then the counter reads "12 / 12"
  And the button "Élément suivant" is disabled

Scenario: From desktop to phone without reloading
  When I open "/fr/parcours"
  And the viewport becomes 375 pixels wide
  Then the section "Expériences" lists 8 entries

Scenario Outline: The experience page at <width> pixels
  Given the viewport is <width> pixels wide
  When I open "/en/experience"
  Then the page does not scroll horizontally
  And the page has no accessibility violations
  Examples: | width | 375 | 1440 |
```

New steps: `the current entry contains {string}` (the only visible `main article`), `the counter reads {string}`, `I pick {string} in the timeline` (the link containing that text inside the navigation named « Chronologie » or « Timeline »), `the URL hash is {string}`, `the button {string} is disabled`, `the viewport becomes {int} pixels wide`, `without JavaScript {string} lists {int} entries and no button {string}` (same pattern as the home posters step).

- [ ] **Step 2: Run them**

Run: `pnpm build:e2e && pnpm test:e2e features/experience.feature`
Expected: PASS (fix the page, not the scenario, on a failure).

- [ ] **Step 3: Document**

`docs/features/experience.md`: the three states (no JS, enhanced, phone), how an anchor is built, how to add a logo (file in `public/experience/`, `logo` field, square image of at least 76 px for a sharp 38 px tile) or force a monogram.

- [ ] **Step 4: Full check**

Run: `pnpm lint && pnpm typecheck && pnpm format:check && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e`
Expected: all green.

- [ ] **Step 5: Commit, then screenshots for the PR**

`test(experience): cover the rail, the panel and the anchors / couvrir le rail, le panneau et les ancres` (plus `docs(experience): …` if kept separate). Screenshots FR and EN at 1440 and 390 px, with JS and without, for the PR body.

---

## PR Notes to carry

- _(builder)_ decisions 1, 4, 5 (rail hidden on phones), 9.
- The mockup logos are 48 px: the 38 px panel tile is slightly soft on a 2× screen. Ask Julien for larger logos (≥ 76 px) if he has them; nothing else changes.
