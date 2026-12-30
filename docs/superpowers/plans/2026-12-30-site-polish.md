# Site Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the quick fixes Julien listed before the audit: JG icons, a 1440 px container, a gap above the footer, a visible current menu item, a photo rail without dead space, and a 10 s slideshow with its time line in full page.

**Architecture:** CSS Modules changes driven by one new token (`--page-max`), two static icon files in `app/`, and a small change to the slideshow's restart key so the full page's time line and the countdown always agree. No new dependency, no new client component.

**Tech Stack:** Next.js 16.5.3 App Router, CSS Modules, Vitest, Playwright BDD.

**Spec:** [docs/superpowers/specs/2026-12-29-rust-panels-design.md](../specs/2026-12-29-rust-panels-design.md) (French), section « Avant cette PR ». The rust panels themselves get their own plan once this PR is merged.

## Global Constraints

- Branch `fix/site-polish`, one pull request, never a push to `main`.
- Colors only in `app/tokens.css` (`lib/css-colors.test.ts`); no new color.
- Code, comments and test names in English. No `any`.
- Pages stay static (`pnpm check:static`). Phone breakpoint: `max-width: 760px`.
- WCAG AA: `axe` stays clean; photos are never cropped.
- Commits: `type(scope): English / français`, ending with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
- Scenarios run against a build: run `pnpm build:e2e` before every `pnpm test:e2e`. One feature: `pnpm test:e2e --grep "<scenario name>"`.

## Review Focus

1. Opening or closing the full page mid-countdown: the photo gets its full 10 s again, so the line never lies (Task 5).
2. The first and last photos can no longer be centred: they must sit whole at the ends of the rail (Task 4).
3. A window just wider than the container (1500 px): no horizontal scroll, content still centred (Task 2).
4. A tall entry on a short screen (800 × 600): the footer gap holds there too (Task 2).
5. The current section must be visible in the phone menu as well, not only in the bar (Task 3).

---

### Task 1: JG icons

**Files:**

- Replace: `app/favicon.ico` (16, 32 and 48 px)
- Create: `app/apple-icon.png` (180 × 180, opaque)
- Create: `lib/app-icons.test.ts`
- Modify: `features/seo.feature`, `features/steps/seo.steps.ts`, `docs/features/seo.md`

- [ ] **Step 1: Create the branch**

Run: `git switch -c fix/site-polish` (from `feat/rust-panels`, which has no commit of its own; the untracked spec and plan follow).

- [ ] **Step 2: Write the failing tests**

`lib/app-icons.test.ts`: read both files with `node:fs` and `sharp`.

```ts
it("the favicon holds 16, 32 and 48 px images", () => {
  // ICO directory: count at byte 4, then 16-byte entries starting at 6.
  expect(sizes).toEqual([16, 32, 48]);
});
it("the iPhone icon is 180 px and opaque", async () => {
  const { width, height } = await sharp("app/apple-icon.png").metadata();
  expect([width, height]).toEqual([180, 180]);
  expect((await sharp("app/apple-icon.png").stats()).isOpaque).toBe(true);
});
```

`features/seo.feature`, with the step fetching the link's `href` and checking status 200 and a content type starting with `image/`:

```gherkin
  Scenario Outline: The site has its own icons
    When I open "/fr"
    Then the "<rel>" icon answers as an image

    Examples:
      | rel              |
      | icon             |
      | apple-touch-icon |
```

- [ ] **Step 3: Run them**

Run: `pnpm test lib/app-icons.test.ts`
Expected: FAIL, `app/apple-icon.png` is missing.

- [ ] **Step 4: Draw the icons**

White « JG » (`--color-white`) in Inter Tight Medium (`assets/fonts/InterTight-Medium.ttf`), `letter-spacing: -0.06em`, centred on a rust square (`--color-accent`). Letters about 62 % of the square's width; at 16 px, as large as they fit. Favicon: corners rounded at 22 %, transparent outside. iPhone icon: full square, iOS rounds it. Render each size with a throwaway Playwright script kept outside the repository, and pack the three PNGs into the ICO.

- [ ] **Step 5: Look at them**

Open the 16, 32 and 180 px renders at real size: « JG » must be readable at 16 px.

- [ ] **Step 6: Run the tests, document, commit**

Run: `pnpm test lib/app-icons.test.ts && pnpm build:e2e && pnpm test:e2e --grep "own icons"`
Expected: PASS. Add an « Icônes » section to `docs/features/seo.md` (files, sizes, font, colors).

```bash
git add app/favicon.ico app/apple-icon.png lib/app-icons.test.ts features docs
git commit -m "feat(seo): add the JG favicon and iPhone icon / ajouter le favicon JG et l'icône iPhone"
```

---

### Task 2: Container and footer gap

**Files:**

- Modify: `app/tokens.css`, `app/[locale]/{parcours,conferences,photo}/page.module.css`, `components/home/home-hero.module.css`
- Modify: `features/pages.feature`, `features/experience.feature`, `features/talks.feature`, `features/steps/navigation.steps.ts`, `features/steps/experience.steps.ts`
- Docs: `docs/features/design-system.md` (« Gabarit »)

**Interfaces:**

- Produces: token `--page-max: 1440px`; step `the current entry ends at least {int} pixels above the footer`.

- [ ] **Step 1: Write the failing scenarios**

```gherkin
  Scenario Outline: On a very wide screen, <path> stays in a centred container
    Given the viewport is <width> by 1440 pixels
    When I open "<path>"
    Then the page content is centred and at most 1440 pixels wide
    And the page does not scroll horizontally

    Examples:
      | path            | width |
      | /fr             | 2560  |
      | /fr/parcours    | 2560  |
      | /fr/conferences | 2560  |
      | /fr/photo       | 2560  |
      | /fr/parcours    | 1500  |
```

The step measures the union of the boxes of the first screen: on the home page the hero's `h1` and avatar image, elsewhere the `[data-enhanced]` element (wait for it). Union width at most 1440. On the three explorer pages the left and right gaps differ by at most 1 px; on the home page, whose two pieces are not symmetrical, both lie inside the centred 1440 px band.

In `experience.feature` and `talks.feature`, on `/fr/parcours` and `/fr/conferences` at 1440 by 900 pixels: `Then the current entry ends at least 40 pixels above the footer`. In the existing scenario « A tall entry stays above the footer on a short screen », replace its last step with the new one and delete the old step if nothing uses it.

- [ ] **Step 2: Run them**

Run: `pnpm build:e2e && pnpm test:e2e --grep "very wide screen|above the footer"`
Expected: FAIL at 2560 px and on the footer gap.

- [ ] **Step 3: Implement**

- `--page-max: 1440px`, commented as the widest a page's content gets.
- The three `.page` rules: `box-sizing: border-box; max-width: var(--page-max); margin-inline: auto`.
- Parcours and Conférences: bottom padding 48 px in the three states (list, enhanced, phone); remove the enhanced `padding-bottom: 0`. The enhanced `min-height` does not change, so the panel gives up the 48 px, not the screen.
- Home hero, above 1024 px only: with `--side: max(0px, calc((100% - var(--page-max)) / 2))`, `.text` gets `left: calc(var(--side) + 32px)`, `.avatar` `right: max(3vw, var(--side))`, `.glow` `right: max(8vw, var(--side))`. Declare `--side` on each of the three rules: the percentage resolves against the hero. The ≤ 1024 px rules stay as they are.
- Poster stack, contact card, Projets, Recommandations, Podcast, 404 and legal notice are already centred under 1440 px: no change.

- [ ] **Step 4: Run the scenarios again, then the features touched**

Run: `pnpm build:e2e && pnpm test:e2e --grep "very wide screen|above the footer|Home page|Experience page|Talks page"`
Expected: PASS.

- [ ] **Step 5: Document and commit**

```bash
git add app components features docs
git commit -m "fix(layout): center wide pages and keep a gap above the footer / centrer les pages larges et garder une marge avant le footer"
```

---

### Task 3: Current menu item

**Files:**

- Modify: `components/site-header.module.css`, `app/tokens.css`, `features/navigation.feature`, `features/steps/navigation.steps.ts`

- [ ] **Step 1: Write the failing scenario**

```gherkin
  Scenario Outline: The current section stands out at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/projets"
    And I open the phone menu if there is one
    Then the current section "Projets" has a filled background and a rust underline

    Examples:
      | width |
      | 390   |
      | 1440  |
```

The step takes the visible `a[aria-current="page"]` named « Projets » and checks `background-color` is `rgb(244, 225, 220)` and `box-shadow` contains `rgb(148, 56, 12)` and `inset`.

- [ ] **Step 2: Run it**

Run: `pnpm build:e2e && pnpm test:e2e --grep "stands out"`
Expected: FAIL on the background.

- [ ] **Step 3: Implement**

`.barLink`, `.menuLink` and `.menuLegal` with `aria-current="page"`: rust text, `background: var(--color-surface)`, `box-shadow: inset 0 -3px 0 var(--color-accent)`. The style also wins on hover. Delete `--nav-link-bg-current`, which nothing uses any more.

- [ ] **Step 4: Run the navigation feature and commit**

Run: `pnpm build:e2e && pnpm test:e2e --grep "Site navigation"`
Expected: PASS, `axe` included.

```bash
git add components/site-header.module.css app/tokens.css features
git commit -m "fix(header): make the current section stand out / rendre la section courante bien visible"
```

---

### Task 4: Photo rail without dead space

**Files:**

- Modify: `components/photo/photo-explorer.module.css`, `components/photo/photo-rail.tsx` (comments only), `features/photo.feature`, `features/steps/photo.steps.ts`, `docs/features/photos.md` (« Rail »)

- [ ] **Step 1: Write the failing scenarios**

```gherkin
  Scenario Outline: The rail has no empty space at its ends at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/photo"
    Then the first thumbnail starts at the start of the rail
    When I press "ArrowLeft"
    Then the last thumbnail ends at the end of the rail

    Examples:
      | width |
      | 390   |
      | 1440  |

  Scenario: Away from the ends, the selected thumbnail is centred
    When I open "/fr/photo"
    And I pick the thumbnail at position 10
    Then the selected thumbnail is centred in the rail
```

Both « ends » steps poll (the scroll is smooth) and compare the link's edge with the rail's on the scrolling axis: gap from 0 to 24 px, which allows for the 0.84 scale and the scrollbar. The « centred » step already exists.

- [ ] **Step 2: Run them**

Run: `pnpm build:e2e && pnpm test:e2e --grep "no empty space|Away from the ends"`
Expected: « no empty space » FAILS at both widths (half a rail of space); « Away from the ends » already passes and guards the centring.

- [ ] **Step 3: Implement**

Delete the four `::before` / `::after` rules (desktop and phone). `centreInRail` needs no change: `scrollTo` stops at the ends by itself. Nothing uses container units any more: drop `container-type: size` on desktop (the page already sets `contain: size`), and on the phone replace it with `contain: size`.

- [ ] **Step 4: Run the whole photo feature and commit**

Run: `pnpm build:e2e && pnpm test:e2e --grep "Photo page"`
Expected: PASS.

```bash
git add components/photo features docs
git commit -m "fix(photo): remove the empty space at the ends of the rail / retirer l'espace vide aux bouts du rail"
```

---

### Task 5: 10 s slideshow, time line in full page

**Files:**

- Modify: `components/photo/use-autoplay.ts`, `components/photo/photo-selection.tsx`, `components/photo/photo-full-page.tsx`, `components/photo/photo-full-page.module.css`, `components/photo/photo-explorer.module.css`
- Modify: `features/photo.feature`, `features/steps/photo.steps.ts`, `docs/features/photos.md` (« Défilement automatique », « Pleine page »)

**Interfaces:**

- Consumes: `PhotoProgress({ className?: string })` from `photo-controls.tsx`, which already renders nothing while the slideshow is off.

- [ ] **Step 1: Adapt and add scenarios**

In the existing scenarios, `20 seconds` becomes `10 seconds` in the four « … pass » steps and in the two titles. « Play after a pause » becomes 8 seconds, pause, play, then 6 seconds. Add:

```gherkin
  Scenario: The full page shows the time left
    When I open "/fr/photo"
    And I open the full page with its button
    And the full-page photo has arrived
    Then the full page shows its time line at the bottom of the screen
    When I click the button "Lecture automatique" in the full page
    Then the full page has no time line

  Scenario: Opening the full page gives the photo its full time again
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    And 8 seconds pass
    And I click the shown photo
    And the full-page photo has arrived
    And 6 seconds pass
    Then the counter reads "01 / 90"
```

Time line locator: `dialog[open] [aria-hidden="true"]:has(> div)`; it is as wide as the window, at least 4 px high, and its bottom edge is the window's.

- [ ] **Step 2: Run them**

Run: `pnpm build:e2e && pnpm test:e2e --grep "10 seconds|time left|full time again"`
Expected: FAIL (still 20 s, no line in full page).

- [ ] **Step 3: Implement**

- `AUTOPLAY_MS = 10_000`.
- `restartKey` also includes whether the full page is open: opening or closing it restarts the countdown and, through `cycle`, both lines. Say why in a comment: a line that appears mid-countdown would start from zero while the timer does not.
- `<PhotoProgress className={styles.progress} />` as the dialog's last child, pinned to the bottom edge, full width, 4 px high. White fill on `--glass-dark-bg-hover`, since rust is too dark on the near-black page.
- The line's height, track and fill become custom properties with today's values as fallbacks (`--progress-height`, `--progress-track`, `--progress-fill`): the dialog sets them, so no rule depends on the order of the style sheets.
- The line takes no pointer events, so a click there still closes the full page.

- [ ] **Step 4: Run the whole photo feature and commit**

Run: `pnpm build:e2e && pnpm test:e2e --grep "Photo page"`
Expected: PASS.

```bash
git add components/photo features docs
git commit -m "feat(photo): change photo every 10 s and show the time left in full page / changer de photo toutes les 10 s et montrer le temps restant en pleine page"
```

---

### Task 6: Full check and pull request

- [ ] **Step 1: Run what CI runs**

Run: `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e`
Expected: all green.

- [ ] **Step 2: Look at it**

Home, Parcours, Conférences and Photo (page and full page) at 390, 1440 and 2560 px in Chromium; the header, the rail and the full page in Safari as well. Compare with Julien's screenshots.

- [ ] **Step 3: Open the pull request**

Commit the spec and this plan (`docs: …`), push `fix/site-polish`, open the PR in English then French per the global rules. Julien merges it.
