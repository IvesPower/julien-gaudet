# Rust Panels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the black panels of Parcours, Conférences and Projets with one shared block (rust band, white detail) as tall as its content, and make Parcours pleasant to explore on a phone.

**Architecture:** One shared style sheet and one shared controls component give the three pages the same block. Entries stay server-rendered; the client explorers only pick what shows, with the URL anchor as the single source of truth. On a phone the same Parcours entries become a native scroll-snap strip, by CSS; tag families come from a new content file.

**Tech Stack:** Next.js 16 App Router, strict TypeScript, CSS Modules, Zod, next-intl, Vitest, Playwright BDD + axe.

**Spec:** [2026-12-29-rust-panels-design.md](../specs/2026-12-29-rust-panels-design.md) (approved by Julien on 30 December 2026). Mockup: variant C of `.superpowers/brainstorm/11977-1798560126/content/parcours-v2.html` (local file).

**One change since the spec:** Julien asked on 30 December for freelance work to be its own group. Parcours therefore has three foldable groups (Expériences 5, Missions freelance 2, Formation 4), and the phone's logo strip has a rule between each of them. Everything the spec says of its two groups applies to the three.

## Global Constraints

- Prerequisite: `main` contains `fix/texts-and-characters` (three groups, 11 entries). On 30 December it does not: PR 21 was merged into `fix/site-polish` after that branch had gone into `main`.
- Branch `feat/rust-panels`, never `main`. Commits `type(scope): English / français`; code, comments and output in English.
- No color outside `app/tokens.css`, and no new color. `composes` never inside a `@media`.
- Band: `--color-accent`, white text at full opacity (dimmed white falls under 4.5:1). Detail: `--color-white`, ink text. Relief `--shadow-clay-light`, corners `--radius` (12 px).
- Focus ring: white on the band, rust elsewhere.
- Glass on the band (`glassDark`) sets `backdrop-filter: none`: its saturation turns the rust bright red (seen in Task 1).
- Everything stays readable without JavaScript; pages stay static (`pnpm check:static`).
- `prefers-reduced-motion`: no animated scroll.
- Phone breakpoint: `max-width: 760px`.
- Interface texts in `messages/fr.json` and `messages/en.json`.
- Unit tests locally: `pnpm exec vitest run --exclude '.claude/**' --exclude '**/node_modules/**'` (another checkout lives in `.claude/worktrees`).
- Each task ends with `pnpm lint && pnpm format:check && pnpm typecheck`, the unit tests, and the e2e scenarios it names, all green.

## Review Focus

1. **Quick taps on the phone's arrow**: two taps in a row land on the third card; the end of the first glide does not pull the counter back. (Task 5)
2. **A short card after a tall one**: the page shrinks to the shown card, and a card that grows (rotation, larger text) is never cut. (Task 5)
3. **Rotating the phone or resizing the window**: the entry on screen stays the same in both layouts. (Task 5)
4. **A translated tag**: "Hosting" on the English page is in the same family, with the same mark, as "Hébergement". (Task 2)
5. **A portrait talk photo**: it shows whole, without making the panel taller than a landscape one does. (Task 6)

## File Structure

| File                                                                            | Responsibility                                    |
| ------------------------------------------------------------------------------- | ------------------------------------------------- |
| `components/ui/panel.module.css` (new)                                          | The shared block: panel, band, detail, key points |
| `components/ui/panel-controls.tsx` + `.module.css` (new)                        | Counter and arrows, on the band or on the page    |
| `content/tags.json` (new)                                                       | Family and mark of each tag                       |
| `components/experience/tag-families.tsx` + `.module.css` (new)                  | Tags of an entry, by family                       |
| `components/experience/tag-icon.tsx` (new)                                      | The closed list of tag icons                      |
| `components/experience/experience-strip.tsx` + `.module.css` (new)              | Phone: the strip of logos                         |
| `components/experience/*`, `components/talks/*`, `components/project-article.*` | Move to the shared block                          |

---

### Task 1: The shared block, on Projets

**Files:**

- Create: `components/ui/panel.module.css`
- Modify: `components/project-article.tsx`, `components/project-article.module.css`, `lib/schemas.ts`, `lib/content.ts` (`neutralFields`), `content/projets/podcleaner-editor.{fr,en}.mdx`, `app/tokens.css`, `docs/features/content.md`
- Test: `components/project-article.test.ts`, `lib/schemas.test.ts`, `lib/content.test.ts`, `features/projects.feature`, `features/steps/content.steps.ts`

**Interfaces:**

- Produces: `panel.module.css` with the classes `panel` (white, `--shadow-clay-light`, `overflow: hidden`), `band` (rust, white text, white focus ring for everything inside), `kicker`, `title`, `place`, `detail` (white) and `points` (a `ul` with 7 px rust square bullets). `kicker`, `title` and `place` inherit the band's white.
- `ProjectFrontmatter` and `ResolvedProject` lose `theme`.

- [x] **Step 1: Bring the branch up to date**

`feat/rust-panels` exists locally, without a commit of its own. Run: `git fetch && git switch feat/rust-panels && git merge --ff-only origin/main`, then `grep -c "Missions freelance" messages/fr.json`.
Expected: at least `1`. Otherwise stop: the prerequisite is not met.

- [x] **Step 2: Write the failing tests**

In `project-article.test.ts`, remove "marks the card with its theme", remove `theme` from the fixture, and replace the regex of "marks only the French fallback content…":

```ts
expect(html).toMatch(/<p lang="fr"[^>]*>Une accroche\.<\/p>/);
expect(html).toMatch(
  /<div lang="fr"[^>]*><ul><li>Un point\.<\/li><\/ul><\/div>/,
);
expect(html).not.toContain("data-theme");
```

In `schemas.test.ts`, replace the three theme tests with one:

```ts
it("no longer accepts a theme", () => {
  expect(rejected({ ...clips, theme: "accent" })).toBe(true);
});
```

In `content.test.ts`, "rejects a theme that differs between languages" becomes the same test on `license` (`MIT` / `Apache-2.0`).

In `projects.feature`, the focus outline ends in "is rust" (rename the step; expected color `rgb(148, 56, 12)`), and this scenario is added:

```gherkin
  Scenario: Both projects are the same block
    When I open "/fr/projets"
    Then the project "podcleaner-clips" has a rust band with "podcleaner-clips"
    And the project "podcleaner-editor" has a rust band with "podcleaner-editor"
```

The step finds the card's `header` element, checks its background is `rgb(148, 56, 12)`, its color `rgb(255, 255, 255)`, and that it contains the text.

- [x] **Step 3: Run them**

Run: the unit tests, then `pnpm build:e2e && pnpm test:e2e --grep "Projects page"`
Expected: FAIL (theme still accepted, no `header`, white rings).

- [x] **Step 4: Implement**

- `panel.module.css`: band padding 28px 28px 22px on Projets, detail 22px 28px 28px; 20 px everywhere on a phone. Pages may override paddings, never colors.
- `ProjectArticle`: `<header>` (band) holds the icon, the status chip (white, rust text), the name and the tagline; the detail holds the MDX body, the install command, the details and the GitHub link. `lang` goes on the tagline and on the body's wrapper separately.
- Install command: `--color-bg` background, `1px solid var(--color-line)`. GitHub link: `glass`, rust text, still at the bottom of the card when its neighbour is taller.
- Remove `theme` from the schema, `neutralFields`, both MDX files and `content.md`; remove the token `--code-bg-dark`.

- [x] **Step 5: Run and commit**

Run: the same commands. Expected: PASS, axe included.

```bash
git commit -m "feat(projects): give both projects the same rust band / donner le même bandeau rouille aux deux projets"
```

---

### Task 2: Tag families in the content

**Files:**

- Create: `content/tags.json`
- Modify: `lib/schemas.ts`, `lib/content.ts`, `docs/features/content.md`, `CLAUDE.md` (Structure)
- Test: `lib/schemas.test.ts`, `lib/content.test.ts`

**Interfaces:**

- Produces, in `lib/schemas.ts`: `TAG_FAMILIES = ["language", "framework", "method", "tool"] as const`, `TAG_ICONS = ["react", "database", "cycle", "check", "spark", "globe", "server", "chat", "chip"] as const`, types `TagFamily` and `TagIcon`, and `tagsSchema`: a record from the tag's French text to `{ family, icon }` or `{ family, short }` (strict: exactly one of the two; `short` is 1 to 3 characters).
- Produces, in `lib/content.ts`:

```ts
export type TagMark = { icon: TagIcon } | { short: string };
export type ResolvedTagFamily = {
  family: TagFamily;
  tags: { label: ResolvedText; mark: TagMark }[];
};
```

`ResolvedExperience` gains `tagFamilies: ResolvedTagFamily[]`: families in `TAG_FAMILIES` order, empty ones left out, tags in the entry's order. `tags` stays until Task 3.

- [ ] **Step 1: Write the failing tests**

- `tagsSchema` accepts `{ React: { family: "framework", icon: "react" } }` and `{ SQL: { family: "language", short: "SQL" } }`; it rejects both `icon` and `short`, neither, `short: "ABCD"`, `icon: "docker"` and `family: "cloud"`.
- "groups tags by family, in order": an entry tagged `["Scrum", "React", "TypeScript"]` gives the families `["language", "framework", "method"]`.
- "keeps the family of a translated tag": `{ fr: "Hébergement", en: "Hosting" }` read in English gives the family `tool`, the label `Hosting` and the mark `{ icon: "server" }`.
- "rejects a tag without a family": the error matches `/parcours\.json: 0\.tags: unknown tag "Rust".*tags\.json/`.
- "loads the real content": every entry's `tagFamilies` holds as many tags as its entry in `parcours.json`.

The `timeline()` helper also writes a `tags.json` into its temporary folder.

- [ ] **Step 2: Run them**

Run: the unit tests. Expected: FAIL (`tagsSchema` and `tagFamilies` do not exist).

- [ ] **Step 3: Implement, with this content**

| Family      | Tags                                                                                                                        |
| ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| `language`  | TypeScript `TS`, CSS `#`, C# `C#`, C# .NET `C#`, Java `Jv`, Kotlin `Kt`, Python `Py`, SQL icon `database`                   |
| `framework` | React icon `react`, ASP.NET MVC `.N`, .NET Core `.N`, WPF `W`                                                               |
| `method`    | Scrum icon `cycle`, DevOps icon `cycle`, TDD icon `check`, BDD icon `check`                                                 |
| `tool`      | GenAI icon `spark`, Xano `X`, WeWeb `We`, DNS icon `globe`, Hébergement icon `server`, Support icon `chat`, IoT icon `chip` |

`content.md` explains how to add a tag; `CLAUDE.md` lists `content/tags.json` under `content/`.

- [ ] **Step 4: Run and commit**

Run: the unit tests. Expected: PASS.

```bash
git commit -m "feat(content): describe the family of each tag / décrire la famille de chaque tag"
```

---

### Task 3: The Parcours panel

**Files:**

- Create: `components/ui/panel-controls.tsx`, `components/ui/panel-controls.module.css`, `components/experience/tag-families.tsx`, `components/experience/tag-families.module.css`, `components/experience/tag-icon.tsx`
- Modify: `components/experience/experience-entry.tsx` and `.module.css`, `experience-explorer.tsx` and `.module.css`, `app/[locale]/parcours/page.module.css`, `lib/content.ts` (drop `tags`), `messages/*.json`
- Test: `features/experience.feature`, `features/steps/experience.steps.ts`

**Interfaces:**

- Consumes: `panel.module.css` (Task 1), `tagFamilies` (Task 2).
- Produces:

```tsx
export function PanelControls(props: {
  index: number;
  length: number;
  previousLabel: string;
  nextLabel: string;
  onStep: (step: -1 | 1) => void;
  /** White glass on the rust band, or rust on the page. */
  tone: "band" | "page";
}): React.JSX.Element;
```

It keeps today's behaviour: `formatCounter`, 44 px arrows, `aria-disabled` at both ends so the focused arrow keeps the focus.

- `TagFamilies({ families, locale })` and `TagIcon({ name }: { name: TagIcon })`.
- Messages `ExperiencePage.tagFamilies`: Langages / Languages, Frameworks / Frameworks, Méthodes / Methods, Outils et domaines / Tools and fields. The key `tags` is removed.

- [ ] **Step 1: Write the failing scenarios**

```gherkin
  Scenario Outline: The tags of an entry are sorted by family
    When I open "<path>"
    Then the current entry lists "<tags>" under "<family>"

    Examples:
      | path                            | family             | tags            |
      | /fr/parcours                    | Langages           | TypeScript, CSS |
      | /fr/parcours                    | Outils et domaines | GenAI           |
      | /en/experience#ovh-2015         | Tools and fields   | DNS, Hosting, Support |

  Scenario: The panel is as tall as its content on a large screen
    Given the viewport is 2560 by 1440 pixels
    When I open "/fr/parcours#lesaffre-phileo-2023"
    Then the current entry is at most 600 pixels tall
    And the current entry has a rust band with "Lesaffre · Phileo"

  Scenario: The arrows stay in place from one entry to the next
    When I open "/fr/parcours"
    And I note where the button "Élément suivant" is
    And I click the button "Élément suivant"
    Then the button "Élément suivant" has not moved
```

The family's list is found by its accessible name (`aria-labelledby` on the family label). The rust band step is Task 1's check, on the shown article.

- [ ] **Step 2: Run them**

Run: `pnpm build:e2e && pnpm test:e2e --grep "Experience page"`
Expected: the new scenarios FAIL.

- [ ] **Step 3: Implement**

- Entry: `<header>` band with the logo, kicker, role (`max-width: 20ch`, `clamp(32px, 3.4vw, 52px)`), then organisation and place; detail with the key points (`flex: 1.6 1 360px`, 62ch at most) and the families (`flex: 1 1 240px`), which wrap when room is short. Paddings 32px 36px 28px and 28px 36px 36px.
- Marks, 26 px, decorative (`aria-hidden`): `language` filled rust, `framework` rust outline, `method` round with a muted outline, `tool` on `--color-surface`. The family label is always written.
- Icons: the nine 24 × 24 stroke drawings of the mockup's `I` table.
- Height: entries no longer stretch (`height: 100%` goes), and the panel is aligned to the top of its column. The page keeps its `min-height`, so the footer does not jump and the rail keeps its own scroll.
- Without JavaScript every entry is stacked with the new block.

- [ ] **Step 4: Run and commit**

Run: the same commands. Expected: PASS, including the footer gap, skip link and axe scenarios.

```bash
git commit -m "feat(experience): show each entry in a rust band panel with tags by family / afficher chaque entrée dans un bloc à bandeau rouille avec les tags par famille"
```

---

### Task 4: Foldable groups in the Parcours menu

**Files:**

- Modify: `components/experience/experience-rail.tsx` and `.module.css`, `experience-explorer.tsx` (`ExperienceRailLink`), `docs/superpowers/specs/2026-12-29-rust-panels-design.md`
- Test: `features/experience.feature`, `features/steps/experience.steps.ts`

**Interfaces:**

- Consumes: `keepInView(item, container)` from `components/ui/use-anchor-panel.ts`.
- Produces: each group is a `<details open>` whose `<summary>` holds a chevron, the label and the number of entries.

- [ ] **Step 1: Write the failing scenarios**

```gherkin
  Scenario: Fold a group of the timeline
    When I open "/fr/parcours"
    Then the timeline group "Expériences" is open and counts 5 entries
    And the timeline group "Missions freelance" is open and counts 2 entries
    And the timeline group "Formation" is open and counts 4 entries
    When I click the timeline group "Expériences"
    Then the timeline group "Expériences" is folded
    And the current entry contains "AXA France"

  Scenario: An arrow opens the folded group it reaches
    When I open "/fr/parcours#ovh-2015"
    And I click the timeline group "Missions freelance"
    And I click the button "Élément suivant"
    Then the current entry contains "Lesaffre · Phileo"
    And the timeline group "Missions freelance" is open and counts 2 entries
    And the selected timeline entry is in view

  Scenario: A shared link opens the folded group it names
    When I open "/fr/parcours"
    And I click the timeline group "Formation"
    And the URL hash becomes "#cesi-2016"
    Then the timeline group "Formation" is open and counts 4 entries
    And the selected timeline entry is in view

  Scenario: The groups fold without JavaScript
    Then without JavaScript the timeline group "Formation" of "/fr/parcours" folds
```

- [ ] **Step 2: Run them**

Run: `pnpm build:e2e && pnpm test:e2e --grep "Experience page"`
Expected: the new scenarios FAIL.

- [ ] **Step 3: Implement**

- Native `<details>`: it folds without JavaScript and needs no state. In the existing effect of `ExperienceRailLink`, a newly selected link opens its closest `<details>` before `keepInView`.
- Summary: at least 44 px high, native marker hidden, rust chevron turned 90° when open (`--duration-base`), count in `--color-text-muted` on the right.
- The vertical line behind the tiles belongs to each group's list, so a folded group leaves no stray line.
- The rail has a sliding pill since `feat/smooth-animations` (`components/ui/rail-pill.tsx`, `components/ui/slide-pill.ts`): it lives inside the track that wraps the groups, and must be hidden while the current entry sits in a folded group (a folded link measures 0 px), skip the links of folded groups when dragged, and be measured again when a group folds (its `ResizeObserver` on the track already does this last part). Add a scenario: folding the current group hides the pill, unfolding it puts it back under the current entry.
- In the spec, « Menu de gauche » and « Téléphone » name the three groups.

- [ ] **Step 4: Run and commit**

Run: the same commands. Expected: PASS.

```bash
git commit -m "feat(experience): fold the groups of the timeline / replier les groupes de la chronologie"
```

---

### Task 5: Swipeable Parcours cards on a phone

**Files:**

- Create: `components/experience/experience-strip.tsx`, `components/experience/experience-strip.module.css`
- Modify: `components/ui/use-anchor-panel.ts`, `components/experience/experience-explorer.tsx` and `.module.css`, `app/[locale]/parcours/page.tsx` and `page.module.css`, `messages/*.json`, `docs/features/experience.md`
- Test: `features/experience.feature`, `features/steps/experience.steps.ts`

**Interfaces:**

- Consumes: `PanelControls` with `tone="page"` (Task 3), `nearestIndex(centers, target)` from `lib/photo-rail.ts`, `replaceAnchor(slug)`.
- Produces, in `use-anchor-panel.ts`: `useLayout(): "static" | "phone" | "desktop"` (`"static"` on the server and before hydration). `useDesktop()` becomes `useLayout() === "desktop"`, unchanged for Conférences.
- `ExperienceStrip({ groups, locale })`: a `<nav>` of logo links, one anchor per entry, with a rule between groups.
- Messages: `ExperiencePage.strip` "Sommaire du parcours" / "Timeline overview"; `ExperiencePage.cards` "Cartes du parcours" / "Timeline cards".

- [ ] **Step 1: Write the failing scenarios**

All at 390 × 844 unless the scenario says otherwise.

```gherkin
  Scenario: One card at a time on a phone
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    Then the card on screen contains "AXA France"
    And the next card sticks out on the right
    And the first key point of the card is visible without scrolling
    And the counter reads "01 / 11"
    And the page does not scroll horizontally
    And the page has no accessibility violations

  Scenario: Swipe, tap a logo, use the arrows
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    And I swipe to the next card
    Then the card on screen contains "BOLD"
    And the URL hash is "#bold-2022"
    And the counter reads "02 / 11"
    When I pick "Efficom" in the rail "Sommaire du parcours"
    Then the card on screen contains "Efficom"
    And the counter reads "08 / 11"
    When I click the button "Élément suivant"
    Then the card on screen contains "CESI"
    And the logo "CESI" is the current one and in view

  Scenario: Two quick taps move two cards
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    And I double-click the button "Élément suivant"
    Then the card on screen contains "Alithya"
    And after 1 second the counter still reads "03 / 11"

  Scenario: An anchor opens its card on a phone
    Given the viewport is 390 by 844 pixels
    When I open "/en/experience#ovh-2015"
    Then the card on screen contains "OVH"
    And the counter reads "05 / 11"

  Scenario: The page is as tall as the shown card
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours#lycee-albert-chatelet-2009"
    Then the arrows are at most 40 pixels below the card on screen
    When I pick "AXA France" in the rail "Sommaire du parcours"
    Then the arrows are at most 40 pixels below the card on screen
    When the viewport becomes 320 pixels wide
    Then the card on screen is not cut

  Scenario: The entry stays the same when the layout changes
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    And I pick "OVH" in the rail "Sommaire du parcours"
    And the viewport becomes 1440 pixels wide
    Then the current entry contains "OVH"
    When the viewport becomes 390 pixels wide
    Then the card on screen contains "OVH"

  Scenario: With reduced motion the cards do not glide
    Given I prefer reduced motion
    And the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    And I click the button "Élément suivant"
    Then the cards moved without gliding
```

Steps: "the card on screen" is the `main article` whose center is closest to the window's center, polled until it holds the text. "I swipe" scrolls the cards' container by one card width. "Without gliding" records the scroll positions from `scroll` events: exactly one change. "Not cut": the container is at least as tall as the card.

- [ ] **Step 2: Run them**

Run: `pnpm build:e2e && pnpm test:e2e --grep "Experience page"`
Expected: the new scenarios FAIL (cards are stacked, no strip, no arrows).

- [ ] **Step 3: Implement**

- **Layout by CSS**, under `@media (scripting: enabled) and (max-width: 760px)` as on Photo, so nothing jumps at hydration. `.panel` becomes the horizontal scroller (`scroll-snap-type: x mandatory`, `overscroll-behavior-x: contain`, no scrollbar, edge to edge); sections and lists are `display: contents`; group titles are visually hidden; each card is `calc(100% - 36px)` wide at most, `scroll-snap-align: center`, 12 px gap, `1px solid var(--color-line)` and no relief. Without JavaScript the entries stay stacked.
- **One source of truth, the anchor.** An arrow or a logo calls `select(index)`, which changes the anchor at once; an effect then scrolls the scroller to that card. When a scroll has been still for 100 ms, the card nearest to the center becomes the selection if it is not already. Waiting for stillness is what keeps the cards crossed by a glide from being selected.
- **Height**: a `ResizeObserver` on the shown card sets the scroller's height, with `overflow-y: hidden`. The first paint, without it, is as tall as the tallest card.
- **Scroll behaviour**: smooth, except the first positioning and `prefers-reduced-motion: reduce`, both instant. Only the scroller moves, never the page.
- **Keyboard**: the scroller has `tabIndex={0}`, `role="group"` and the `cards` label, in the phone layout only. Strip links are 52 px, with the organisation as their name and `aria-current` on the shown one; the strip keeps it in view.
- **Controls** under the cards, centered, rendered once hydrated on a phone; their 44 px are reserved by CSS before that.
- Band on a phone: padding 20 px, logo 48 px, role 27 px, place 15 px.
- `experience.md`: rewrite the three states, the groups and the families. The introduction of `experience.feature` says that a phone shows one card at a time.

- [ ] **Step 4: Run and commit**

Run: the same commands. Expected: PASS, with the older phone scenarios (5, 2 and 4 entries per section).

```bash
git commit -m "feat(experience): swipe one card at a time on a phone / balayer une carte à la fois sur téléphone"
```

---

### Task 6: The Conférences panel

**Files:**

- Modify: `components/talks/talk-article.tsx` and `.module.css`, `talk-session.tsx`, `talk-photo.tsx` and `.module.css`, `session-photos.module.css`, `talks-explorer.tsx` (`TalkControls`), `app/[locale]/conferences/page.module.css`, `docs/features/talks.md`
- Delete: `components/talks/talks-explorer.module.css`
- Test: `features/talks.feature`, `features/steps/talks.steps.ts`

**Interfaces:**

- Consumes: `panel.module.css`, `PanelControls` with `tone="band"`.

- [ ] **Step 1: Adapt and add scenarios**

In "Browse the photos of a session", the two lines about the dark panel and the darkened glass become:

```gherkin
    And the shown photo is whole, between the band and the detail
    And the current entry has a rust band with "Concevons-nous toujours"
```

"The keyboard focus stays visible on the dark panel" becomes:

```gherkin
  Scenario: The keyboard focus stays visible on the panel
    When I open "/fr/conferences#amsterdam-2026"
    Then the focus ring of the button "Talk suivant" is white
    And the focus ring of the session chip "Epitech Summit Lille" is white
    And the focus ring of the link "(Ikivia)" is rust
    And the focus ring of the button "Photo 2 sur 4" is rust
```

Added:

```gherkin
  Scenario: A portrait photo does not stretch the panel
    When I open "/fr/conferences#amsterdam-2026"
    Then every photo of the session is whole and at most 480 pixels tall

  Scenario: The panel stops at its content on a large screen
    Given the viewport is 2560 by 1440 pixels
    When I open "/fr/conferences"
    Then the current entry ends above the bottom of the screen
```

"Whole": `object-fit: contain`, and the image box lies inside the entry, below the band and above the date. "Every photo" clicks each thumbnail in turn. Photo 1 of this session is the portrait one (1920 × 2560), the other three are landscape.

- [ ] **Step 2: Run them**

Run: `pnpm build:e2e && pnpm test:e2e --grep "Talks page"`
Expected: the changed and new scenarios FAIL.

- [ ] **Step 3: Implement**

- In `TalkSession`, the caption moves before the media: band first, then photo, then white card, in the list as in the panel.
- Enhanced grid of a talk, rows sized by their content (no `height: 100%`):

```css
grid-template-areas:
  "top top"
  "event event"
  "title title"
  "chips chips"
  "photo photo"
  "thumbs thumbs"
  "meta links"
  "abstract links";
```

`::before` paints the band under the first four rows, `::after` the white detail under the last two; photo and thumbnails sit on `--color-surface`. Cells repeat the color of their surface, so axe can read the contrast. At 1100 px and below, `links` goes on its own row above `meta`.

- Photo box: `clamp(240px, 45dvh, 480px)` high, `contain`, centered. `sizes`: `(min-width: 1472px) 1020px, (min-width: 761px) calc(100vw - 420px), 100vw`. The lectern avatar gets the same box.
- Thumbnails: `2px solid var(--color-line)`, rust when current. Credit in `--color-text-muted`.
- List (no JavaScript, phone): each session is one block, band then whole photo then detail.
- `talks.md`: the « Affichage » section describes the new panel; the decision of 3 December (cropped photo) is replaced by the spec of 29 December.

- [ ] **Step 4: Run and commit**

Run: the same commands. Expected: PASS.

```bash
git commit -m "feat(talks): show the whole photo under a rust band / montrer la photo entière sous un bandeau rouille"
```

---

### Task 7: Clean up, full check, pull request

**Files:**

- Modify: `components/ui/materials.module.css`, `app/tokens.css`, `docs/features/design-system.md`, `julien-gaudet - Document de conception.md` (local, not committed)

- [ ] **Step 1: Remove what no longer serves**

Material `clayDark`; tokens `--shadow-clay-dark`, `--stage-scrim`, `--stage-glass-filter`, `--stage-glass-mask`, `--tag-dark-bg`, `--thumb-border`. Keep `clayAccent`: the contact block, Podcast and Recommandations use it.

Run: `grep -rnE "clayDark|shadow-clay-dark|stage-(scrim|glass)|tag-dark-bg|thumb-border|code-bg-dark" app components`
Expected: no output.

- [ ] **Step 2: Update the charter**

`design-system.md`: materials list, a section on the shared block (`panel.module.css`, `PanelControls`), "panneau sombre" in the footer margin line. Local design document: the line "panneau de détail sombre à droite" becomes the rust band panel.

- [ ] **Step 3: Run what CI runs**

Run: `pnpm lint && pnpm format:check && pnpm typecheck`, the unit tests, then `pnpm build:e2e && pnpm check:static && pnpm test:e2e`
Expected: all green.

- [ ] **Step 4: Look at it**

Parcours, Conférences and Projets, in French and English, at 390, 768, 1440 and 2560 px in Chromium; next to variant C of the mockup. Safari cannot be driven from here (read-only access, no Xcode): list what Julien must look at on an iPhone, first the swipe and the height of the cards.

- [ ] **Step 5: Commit and open the pull request**

```bash
git commit -m "refactor(ui): remove the dark panel material / retirer la matière du panneau sombre"
```

Commit this plan (`docs: …`), push `feat/rust-panels`, open the PR against `main`, in English then French per the global rules. Julien merges it.
