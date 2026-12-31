# Scrolling Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On a computer or a tablet, scrolling the right-hand block of Parcours and Conférences goes through every entry, while the title and the menu stay still.

**Architecture:** The entries stay server-rendered and stacked; CSS alone turns their column into a scroll area from the first paint. A small DOM controller (`entry-scroller.ts`, sibling of `card-scroller.ts`) links that area to the URL anchor, which stays the single source of the selection. A pure function decides which entry is being read.

**Tech Stack:** Next.js 16 App Router, strict TypeScript, CSS Modules, Vitest, Playwright BDD + axe. No new dependency.

**Spec:** [2026-12-31-scrolling-panel-design.md](../specs/2026-12-31-scrolling-panel-design.md) (approved by Julien on 31 December 2026)

## Global Constraints

- Branch `feat/scrolling-panel`, from an up-to-date `origin/main` (`feat/live-lists` is already merged). Never push to `main`; deliver by pull request.
- Commits: `type(scope): English / français`, with the session's attribution line. Code, comments and test output in English.
- No color outside `app/tokens.css`. `composes` never inside a `@media`.
- Desktop and tablet = wider than 760 px. At 760 px and below, the cards to swipe do not change.
- Without JavaScript, the page stays the full list with the sticky menu.
- Free scroll: no `scroll-snap` in the block. No arrows, no counter.
- `prefers-reduced-motion: reduce`: every move is instant.
- Minimum height of the page: 560 px. Pages stay static (`pnpm check:static`).
- Before each `pnpm test:e2e`: `pnpm build:e2e`.

## Review Focus

Each line has its test in Task 2.

1. Clicking the menu entry already selected, after scrolling halfway through it: goes back to its top.
2. Clicking one of the last, short entries, which cannot reach the top of the block: it stays selected.
3. An anchor typed or followed while the page is open (`hashchange`): the browser's own jump must not select a neighbor.
4. Wheel during the glide of a click: the visitor takes over, and the menu follows what they read.
5. Photo piles shrink on hydration: a shared link to a talk session still lands on the top of that session.

## Files

| File                                              | Role                                                        |
| ------------------------------------------------- | ----------------------------------------------------------- |
| `lib/panel-nav.ts` (+ test)                       | adds `readingIndex`, pure                                   |
| `components/ui/entry-scroller.ts` (new)           | scroll area ↔ selected entry, on a desktop                  |
| `components/ui/entry-area.tsx` (new)              | the area; replaces `PhoneCards`, creates the right scroller |
| `components/ui/phone-cards.tsx`                   | keeps only `PhoneStripLink`                                 |
| `components/ui/explorer.tsx`                      | selection, without `ExplorerControls`                       |
| `components/ui/explorer-page.module.css`          | layout                                                      |
| `components/ui/panel-controls.tsx`, `.module.css` | deleted                                                     |

---

### Task 1: Remove the arrows and the counter

**Files:**

- Modify: `components/ui/explorer.tsx`, `components/ui/explorer-page.module.css`, `app/[locale]/parcours/page.tsx`, `app/[locale]/conferences/page.tsx`, `messages/fr.json`, `messages/en.json`
- Delete: `components/ui/panel-controls.tsx`, `components/ui/panel-controls.module.css`
- Test: `features/experience.feature`, `features/talks.feature`, `features/steps/experience.steps.ts`

**Interfaces:**

- Produces: `ExplorerLabels = { cards: string }`. `ExplorerControls` no longer exists. `formatCounter` stays (Photo uses it).

- [ ] **Step 1: Change the scenarios**
  - Replace the outline "No arrows nor counter on <device>" by one that also covers `a computer, Experience | 1440 by 900 | /fr/parcours | Élément suivant` and `a computer, Talks | 1440 by 900 | /fr/conferences | Session suivante`. On Conférences the step's "no counter" check must ignore the piles (`1 / 4`): its pattern `^\d\d \/ \d\d$` already does.
  - Delete "The last entry has no next one", "The last session has no next one" and "The pill of the timeline follows the arrows".
  - Delete every other `the counter reads`, `Élément …` and `Session précédente/suivante` line of the two features. Where an arrow was the action, pick the same entry in the menu instead. "An arrow opens the folded group it reaches" is deleted here; Task 2 replaces it by a scroll.
  - In "The keyboard focus stays visible on the panel", delete the "Session suivante" line.
- [ ] **Step 2: Run and see the new rows fail**

  Run: `pnpm build:e2e && pnpm test:e2e --grep "No arrows"`
  Expected: the two `a computer` rows FAIL, the others pass.

- [ ] **Step 3: Remove the code**: `ExplorerControls`, `.bandControls` (rule, media query and both wrappers in the pages), the two `panel-controls` files, `previous` and `next` of `ExperiencePage` and of the talks page's namespace in both message files. Keep Photo's.
- [ ] **Step 4: Verify**

  Run: `pnpm lint && pnpm typecheck && pnpm test && pnpm build:e2e && pnpm test:e2e --grep "Experience page|Talks page"`
  Expected: all pass.

- [ ] **Step 5: Commit** `feat(explorer): remove the arrows and the counter / retirer les flèches et le compteur`

---

### Task 2: Scroll the entries in the block

**Files:**

- Create: `components/ui/entry-scroller.ts`, `components/ui/entry-area.tsx`
- Modify: `lib/panel-nav.ts`, `components/ui/explorer.tsx`, `components/ui/phone-cards.tsx`, `components/ui/phone-cards.module.css`, `components/ui/explorer-page.module.css`
- Test: `lib/panel-nav.test.ts`, both features, `features/steps/experience.steps.ts`, `features/steps/talks.steps.ts`
- Docs: `docs/features/experience.md`, `talks.md`, `design-system.md`

**Interfaces:**

- Consumes: `createCardScroller` (unchanged), `Layout` from `use-anchor-panel.ts`, `replaceAnchor`.
- Produces:

```ts
// lib/panel-nav.ts
/** The entry being read. `tops`: top of each entry in the scrolled content. */
export function readingIndex(
  tops: readonly number[],
  scroll: { top: number; view: number; height: number },
): number;

// components/ui/entry-scroller.ts
export type EntryScroller = {
  /** The selection changed: go there, unless the scroll itself chose it. */
  show(index: number): void;
  /** The visitor asked for this entry: go to its top, even if selected. */
  bring(index: number): void;
  destroy(): void;
};
export function createEntryScroller(
  area: HTMLElement,
  onPick: (index: number) => void,
): EntryScroller;
```

- [ ] **Step 1: Write the failing unit tests** in `lib/panel-nav.test.ts`

```ts
describe("readingIndex", () => {
  // Three tall entries, then two short ones that share the last screen.
  const tops = [0, 800, 1600, 2400, 2800];
  const at = (top: number) =>
    readingIndex(tops, { top, view: 800, height: 3200 });

  it("picks the first entry at the top", () => expect(at(0)).toBe(0));
  it("keeps an entry whose end is still being read", () =>
    expect(at(500)).toBe(0));
  it("picks the next one once it passes 30% of the view", () => {
    expect(at(559)).toBe(0);
    expect(at(560)).toBe(1);
  });
  it("picks each short entry in turn on the last screen", () => {
    expect(at(2100)).toBe(3);
    expect(at(2400)).toBe(4);
  });
  it("picks the first entry when nothing scrolls", () =>
    expect(readingIndex([0, 300], { top: 0, view: 800, height: 600 })).toBe(0));
});
```

- [ ] **Step 2: Run** `pnpm test lib/panel-nav.test.ts`. Expected: FAIL, `readingIndex` is not exported.
- [ ] **Step 3: Implement `readingIndex`.** The reading line sits at 30% of the view, and goes down to its bottom over the last screen:

```ts
if (top <= 0) return 0;
const left = height - view - top; // still to scroll
const line = top + Math.min(view, Math.max(view * 0.3, view - left));
// last entry whose top is at or above `line`, 0 if none
```

- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Adapt the steps to several visible entries**
  - "The current entry" becomes `main [data-current] article` (one element), in `experience.steps.ts` and `talks.steps.ts` (`shownSession`, `expectWholePhoto`, the focus ring of a link, the entry's box). Counting 1 also waits for hydration.
  - Buttons of a pile exist once per session: add the step `I click the button {string} of the current entry` and use it for "Photo suivante/précédente" in `talks.feature`. Scope the `Photo suivante` click in "every photo of the session is whole…" and the button of the focus ring step the same way.
  - Remove "A block shorter than the page is centered" with its step, "The panel stops at its content on a large screen" with its step. Keep "The panel is as tall as its content on a large screen": it still holds.
  - The two "keeps a gap above the footer" scenarios and "A tall entry stays above the footer" become one outline (both pages, `1440 by 900` and `800 by 600`): after scrolling the block to its end, the last entry ends at least 40 pixels above the footer.
- [ ] **Step 6: Write the failing scenarios.** New steps: `I scroll the entries until {string} is at the top` (real `mouse.wheel` over the area), `I scroll the entries to the end`, `the entry {string} is at the top of the block` (its top within 32 px of the area's), `the page has not moved` (`window.scrollY` is 0 and the `h1` is in the viewport).

```gherkin
  Scenario: Scroll through the entries
    Given the viewport is 1440 by 900 pixels
    When I open "/fr/parcours"
    And I scroll the entries until "BOLD" is at the top
    Then the current entry contains "BOLD"
    And the URL hash is "#bold-2022"
    And the rail's pill is under "BOLD"
    And the page has not moved
    When I scroll the entries to the end
    Then the URL hash is "#lycee-albert-chatelet-2009"

  Scenario: Pick an entry, then come back to its top
    When I open "/fr/parcours"
    And I pick "Alithya" in the timeline
    Then the entry "Alithya" is at the top of the block
    When I scroll the entries by 300 pixels
    And I pick "Alithya" in the timeline
    Then the entry "Alithya" is at the top of the block

  Scenario: A short entry of the last screen stays selected
    Given the viewport is 1440 by 900 pixels
    When I open "/fr/parcours"
    And I pick "CESI" in the timeline
    Then after 1 second the URL hash is still "#cesi-2016"
    When the URL hash becomes "#axa-france-2024"
    And the URL hash becomes "#cesi-2016"
    Then after 1 second the URL hash is still "#cesi-2016"

  Scenario: The wheel takes over a glide
    When I open "/fr/parcours"
    And I pick "OVH" in the timeline and turn the wheel up at once
    Then the pill is under the entry being read

  Scenario: Scrolling opens the folded group it reaches
    When I open "/fr/parcours#ovh-2015"
    And I click the timeline group "Missions freelance"
    And I scroll the entries until "Lesaffre · Phileo" is at the top
    Then the timeline group "Missions freelance" is open and counts 2 entries

  Scenario: With reduced motion the entries do not glide
    Given I prefer reduced motion
    When I open "/fr/parcours"
    And I pick "OVH" in the timeline
    Then the entries moved without gliding
```

In `talks.feature`: the same first scenario with "DevLille 2026" (`#devlille-2026`), and an outline "A shared link lands on its session" for `#devlille-2026`, `#axa-summit-seville-2025` and the talk anchor `#concevons-nous-toujours-des-applications-pour-les-humains` (→ `devlille-2026`): the session is at the top of the block and the page has not moved.

If "CESI" is not on the last screen at 900 px, use the entry before the last one: the scenario is about an entry that cannot reach the top.

- [ ] **Step 7: Run** `pnpm build:e2e && pnpm test:e2e --grep "Experience page|Talks page"`. Expected: the new scenarios FAIL.
- [ ] **Step 8: Layout**, in `explorer-page.module.css`. The rules of `.page[data-enhanced]` move to `@media (scripting: enabled) and (min-width: 761px)`, so nothing jumps on hydration; `data-enhanced` stays on the root (tests wait for it).
  - `.page`: `height: max(calc(100dvh - var(--header-offset) - 28px), 560px)` instead of `min-height`, one row `minmax(0, 1fr)`.
  - `.side`: static, stretched, `min-height: 0`; its `nav` still scrolls on its own. `contain: size` is no longer needed.
  - `.panel`: the scroll area. `overflow: hidden auto`, `position: relative`, default `overscroll-behavior` (the page takes over at the end). It covers the page's padding (negative margins, same padding inside: 24 px top, 16 px right, 48 px bottom, 20 px left) so that no block shadow is cut on the sides; `scroll-padding-top: 24px`. It composes `scrollbar` from `scrollbar.module.css` outside the media query; on a phone `.cards` hides it, `::-webkit-scrollbar` included.
  - Groups stacked, 24 px between blocks across groups as well. `.groupTitle` stays visually hidden and must not add height. Remove `pointer-events` and `grid-area` rules.
- [ ] **Step 9: `createEntryScroller`**, on the model of `card-scroller.ts`. Rules:
  - `tops` are read on each scroll event, relative to the area's content; at most one pick per animation frame.
  - The first `show` is instant. Later ones glide (`scrollTo` smooth), instant with reduced motion. Target: the entry's top minus 24 px, clamped to the scroll range.
  - While gliding, nothing is picked. The glide ends after 100 ms without scroll; `pointerdown`, `touchstart`, `wheel` or `keydown` on the area ends it at once and picking resumes.
  - After a `show` or `bring`, the choice is _held_: a scroll event at the same `scrollTop` (±1 px) picks nothing. A real move releases it.
  - A pick sets the shown index before calling `onPick`, so the `show` that follows does nothing.
  - `ResizeObserver` on the area and the entries: if the choice is held, jump back to it; otherwise leave the scroll alone.
- [ ] **Step 10: `EntryArea`** in `entry-area.tsx`: `PhoneCards` moved, with `layout: Layout` instead of `phone`, plus `scroller: RefObject<EntryScroller | undefined>`. It creates the card scroller on `"phone"`, the entry scroller on `"desktop"`, nothing on `"static"`, in layout effects as today. `role="group"`, `tabIndex={0}` and `aria-label` apply to both; the focus ring stays inside the area.
- [ ] **Step 11: `explorer.tsx`**
  - `ExplorerItem`: no `hidden`; `data-current=""` on the selected entry when `enhanced`.
  - `select(index)`: `replaceAnchor(slug)`, then `scroller.current?.bring(index)`. A pick from scrolling calls `replaceAnchor` only.
- [ ] **Step 12: Verify**

  Run: `pnpm format && pnpm lint && pnpm typecheck && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e`
  Expected: everything passes, phone scenarios unchanged.

- [ ] **Step 13: Docs.** `experience.md`: the "Ordinateur" row, a section on scrolling (reading line, held choice). `talks.md`: the "Avec JavaScript, sur ordinateur" item and the `panel-controls.tsx` mention. `design-system.md`: remove `panel-controls.tsx`, add the block to the scrollbar's uses.
- [ ] **Step 14: Commit** `feat(explorer): scroll through the entries in the right-hand block / faire défiler les entrées dans le bloc de droite`

---

### Task 3: Check by eye and deliver

- [ ] **Step 1: Look at both pages** at 768×1024, 1024×768, 1440×900 and 2560×1440, in Chromium and in WebKit (Playwright): shadows not cut on the sides, no jump on load with and without an anchor, pill steady during a long glide, clean edge where the entries pass under the header, piles of photos usable. Fix what is wrong, with a test when it can be tested. A visual change the spec does not cover goes to Julien first.
- [ ] **Step 2: Commit the fixes**, then ask Julien before pushing the branch and opening the pull request (English then French, `## TL;DR` first).
