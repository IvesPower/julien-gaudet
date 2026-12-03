# Photo page v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `/fr/photo` and `/en/photo` live: a new shuffled order and a new arrival photo on every visit, auto-advance every 20 s with play/pause, a Random button, a freely scrolling rail, preloading with a loading indicator, and the same single-photo layout on phones with the thumbnails and controls at the bottom.

**Architecture:** The explorer of PR #11 (`components/photo/photo-explorer.tsx`) keeps the server-rendered list and anchors. Selection moves from "derived from the URL hash" to React state: the hash is read on arrival and written only on the visitor's own choices. The order is shuffled after hydration (first client render = file order, to match the prerendered HTML). Pure logic lives in `lib/photo-order.ts`, `lib/photo-rail.ts` and `lib/countdown.ts`; the client code is split into focused modules under `components/photo/`.

**Tech Stack:** Next.js 16.4 App Router, React 19.3, next-intl 4, CSS Modules, `next/image`, Vitest 5, Playwright BDD (with `page.clock`) + axe.

**Spec:** `docs/superpowers/specs/2026-12-03-photo-explorer-v2-design.md` (French; decisions 1–8 and every « choix du builder » are binding).

## Global Constraints

- Branch `feat/photo-explorer` (cut from `feat/ui-photo`; rebase on `main` once PR #11 is merged). Commits `type(scope): English / français` + `Co-Authored-By`; PR bilingual per the global `CLAUDE.md`.
- TypeScript strict, no `any`; code and comments in English; copy in `messages/` (FR and EN).
- CSS Modules with tokens from `app/tokens.css` only (`lib/css-colors.test.ts` green); materials via `composes:`; motion tokens only; `prefers-reduced-motion: reduce` removes transitions, smooth scrolling, spinner rotation and progress animation, **not** auto-advance.
- Without JavaScript: the stacked list in `photos.json` order, unchanged. `pnpm check:static` stays green; the prerendered HTML is identical for every visitor.
- Auto-advance: **20 000 ms**, on at arrival, **paused at arrival when the URL names a known photo**. Arrows, keys and auto-advance **loop**.
- `localStorage` key `photo:last-arrival`; any storage error is swallowed (shuffle without exclusion).
- The URL hash changes only on visitor choices (thumbnail, arrow, key, swipe, Random, `hashchange`), never on auto-advance.
- New messages `PhotoPage`: `autoplay` « Lecture automatique » / « Autoplay »; `random` « Photo au hasard » / « Random photo »; `loading` « Chargement… » / « Loading… ». `thumb` keeps « Photo {n} : {title} » / « Photo {n}: {title} », `n` = position in the shuffled order.
- New buttons ≥ 44 × 44 px with a visible focus; no `aria-live` on photo changes.
- `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm build:e2e`, `pnpm check:static`, `pnpm test:e2e` pass. E2E steps that read the single-photo layout first wait for `[data-enhanced]` (CI hydrates slowly).

## Review Focus

1. **Storage unavailable** (Safari private mode, `localStorage` throwing on read or write): the page still shuffles and shows a photo → Task 1 unit tests with a throwing storage.
2. **A one-photo gallery**: shuffle with an excluded id, Random and wrap must not loop forever or throw → Task 1 unit tests with one id.
3. **Auto-advance while the visitor scrolls the rail**: the rail must not jump back to the selected thumbnail within 3 s of a visitor scroll → Task 4 e2e.
4. **Non-photo anchors** (`#main` from the skip link, `#nope`): random arrival with auto-advance on, and following the skip link keeps the photo → Task 2 e2e (skip link), Task 4 e2e (`#nope`).
5. **Tab hidden then shown after a long time**: one advance at most, never a burst → Task 1 unit test (countdown paused while hidden) and Task 4 e2e.

---

### Task 1: Pure logic — order, wrap, random, swipe, countdown, storage

**Files:**

- Create: `lib/photo-order.ts`, `lib/photo-order.test.ts`, `lib/countdown.ts`, `lib/countdown.test.ts`
- Modify: `lib/photo-rail.ts`, `lib/photo-rail.test.ts` (remove `wheelStep`, `isRailWheel`, `WHEEL_*`: the wheel no longer steps; add `swipeStep`)

**Interfaces (Produces):**

- `lib/photo-order.ts`:
  - `type Random = () => number` (defaults to `Math.random`)
  - `shuffledOrder(ids: readonly string[], options: { first?: string; avoid?: string }, random?: Random): string[]` — Fisher-Yates; `first` (if in `ids`) moves to index 0; otherwise index 0 is never `avoid` when `ids.length > 1`.
  - `wrapIndex(index: number, length: number): number` — `wrapIndex(-1, 5) === 4`, `wrapIndex(5, 5) === 0`.
  - `randomOther(length: number, current: number, random?: Random): number` — uniform over the other indices; returns `current` when `length <= 1`.
  - `readLastArrival(storage: Pick<Storage, "getItem"> | undefined): string | undefined` and `writeLastArrival(storage: Pick<Storage, "setItem"> | undefined, id: string): void` — key `photo:last-arrival`, never throw.
- `lib/photo-rail.ts`: `swipeStep(dx: number, dy: number, threshold = 50): -1 | 0 | 1` — `1` (next) when `dx <= -threshold` and `|dx| > |dy|`, `-1` when `dx >= threshold` and `|dx| > |dy|`, else `0`. Keeps `nearestIndex`, `arrowStep`, `isPhotoKeyTarget`.
- `lib/countdown.ts`: `createCountdown(durationMs: number, onDone: () => void): Countdown` with `type Countdown = { restart(): void; pause(): void; resume(): void; stop(): void; remaining(): number }` — built on `setTimeout`; `pause` keeps the remaining time, `resume` continues from it, `restart` starts a full `durationMs` (also when paused: it stays paused with the full time), `stop` clears.

- [ ] **Step 1: Write the failing tests**
  - `shuffledOrder`: every id exactly once (sorted copy equals sorted input) over 50 runs; `first: "c"` → `[0] === "c"`; `avoid: "a"` with a `random` that would put `"a"` first (e.g. `() => 0.999`) → `[0] !== "a"`; `shuffledOrder(["a"], { avoid: "a" })` → `["a"]`; deterministic with a seeded `random`.
  - `wrapIndex(-1, 5) === 4`, `wrapIndex(5, 5) === 0`, `wrapIndex(2, 5) === 2`.
  - `randomOther(5, 2, r)` never `2` over 100 runs with `Math.random`; `randomOther(1, 0) === 0`.
  - `readLastArrival` returns the stored id; returns `undefined` when `getItem` throws or storage is `undefined`; `writeLastArrival` does not throw when `setItem` throws.
  - `swipeStep(-80, 10) === 1`, `swipeStep(80, 10) === -1`, `swipeStep(-30, 0) === 0`, `swipeStep(-80, 120) === 0`.
  - Countdown (`vi.useFakeTimers()`): fires once after 20 000 ms; `pause()` at 5 000, advance 60 000 → not fired; `resume()`, advance 14 999 → not fired, +1 → fired once; `restart()` at 19 000 → fires 20 000 later; `stop()` → never fires.
- [ ] **Step 2: Run `pnpm test lib/photo-order.test.ts lib/countdown.test.ts lib/photo-rail.test.ts`** — FAIL (modules / exports missing).
- [ ] **Step 3: Implement** the three modules (one JSDoc line per export).
- [ ] **Step 4: Run the same command** — PASS; `pnpm typecheck` shows the now-missing `wheelStep` / `isRailWheel` imports in `photo-explorer.tsx`: delete the wheel listener there (Task 4 adds the passive one).
- [ ] **Step 5: Commit** `feat(photo): add the shuffle, loop, swipe and countdown logic / ajouter la logique de mélange, boucle, balayage et compte à rebours`.

---

### Task 2: Shuffled order, arrival, visitor choices, Random

**Files:**

- Modify: `components/photo/photo-explorer.tsx` (split: `photo-selection.tsx` for the context and state, `photo-rail.tsx` for the rail, `photo-controls.tsx` for the bar), `components/photo/photo-explorer.module.css`, `app/[locale]/photo/page.tsx`, `messages/*.json`
- Modify: `features/photo.feature`, `features/steps/photo.steps.ts`

**Interfaces:**

- Consumes: Task 1 (`shuffledOrder`, `wrapIndex`, `randomOther`, `readLastArrival`, `writeLastArrival`).
- Produces (context from `photo-selection.tsx`, `usePhotoSelection()`):
  - `ids: readonly string[]` (file order), `order: readonly string[]` (shuffled; equals `ids` before the mount effect), `currentId: string`, `position: number` (index in `order`), `enhanced: boolean`, `arrivedFromLink: boolean`
  - `choose(id: string): void` — visitor choice: select, `replaceAnchor(id)`, and bump `choiceCount: number` (Task 4 restarts the countdown on it)
  - `advance(step: -1 | 1, source: "visitor" | "auto"): void` — wraps; `"visitor"` behaves like `choose`, `"auto"` selects without touching the URL
  - `chooseRandom(): void`
- `PhotoRail` props become `thumbnails: { id: string; title: string; image: ReactNode }[]`; it renders the links in `order`, labels from `useTranslations("PhotoPage")("thumb", { n: position + 1, title })`.

Behaviour:

- Mount effect (once): `hash` = decoded `location.hash` without `#`; if it is a known id → `order = shuffledOrder(ids, { first: hash })`, `arrivedFromLink = true`; else `order = shuffledOrder(ids, { avoid: readLastArrival(localStorage) })`. `currentId = order[0]`; `writeLastArrival(localStorage, currentId)` only when not arrived from a link. Wrap `localStorage` access in `try` (it can throw on access).
- `hashchange` listener: a known id → select it as a visitor choice (no `replaceAnchor`). `#main` and unknown hashes change nothing.
- `enhanced` stays `useDesktop()` in this task (Task 5 removes the gate).
- Arrows (←/→ and ↑/↓) and keys wrap; no `aria-disabled`. Counter `formatCounter(position, order.length)`.
- Random button (`photo-controls.tsx`), before ⏵ (added in Task 4): `aria-label={t("random")}`, inline die SVG `aria-hidden`, `glass`, 44 × 44.

Scenarios — replace the PR #11 ones that assume file order; steps read positions from the rail's DOM order (`rail.getByRole("link").nth(n - 1)`):

```gherkin
Scenario: Two visits in a row land on different photos
  When I open "/fr/photo"
  And I note the shown photo
  And I reload the page
  Then the shown photo is not the noted one

Scenario: The rail follows the shuffled order
  When I open "/fr/photo"
  Then the counter reads "01 / 90"
  And the shown photo is the one at position 1 in the rail
  When I press "ArrowLeft"
  Then the counter reads "90 / 90"
  And the shown photo is the one at position 90 in the rail
  When I click the button "Photo suivante"
  Then the counter reads "01 / 90"

Scenario: A shared link opens its photo
  When I open the photo page at the second photo's anchor
  Then the second photo is shown
  And the counter reads "01 / 90"

Scenario: Picking a thumbnail updates the address
  When I open "/fr/photo"
  And I pick the thumbnail at position 3
  Then the shown photo is the one at position 3 in the rail
  And the URL hash names the shown photo

Scenario: The skip link keeps the photo
  When I open "/fr/photo"
  And I note the shown photo
  And I follow the skip link "Aller au contenu" with the keyboard
  Then the shown photo is the noted one

Scenario: Random picks another photo
  When I open "/fr/photo"
  And I note the shown photo
  And I click the button "Photo au hasard"
  Then the shown photo is not the noted one
```

Keep: Browse the photos, never cropped on a phone (runs with JS disabled from Task 5 on), photos fit a phone screen (same), without JavaScript, contained in its frame, focus follows, smooth rail scroll, the page at 390/1440. Delete: « The last entry… disabled » checks, « The wheel… changes the photo », « Drag the rail » (Task 4 rewrites both).

- [ ] **Step 1: Write the scenarios and steps.**
- [ ] **Step 2: Run `pnpm build:e2e && pnpm test:e2e features/photo.feature`** — the new scenarios FAIL.
- [ ] **Step 3: Implement** the split, the state, the arrival, the Random button and the messages.
- [ ] **Step 4: Run `pnpm build:e2e && pnpm test:e2e features/photo.feature`, `pnpm test`, `pnpm lint`, `pnpm typecheck`** — PASS.
- [ ] **Step 5: Commit** `feat(photo): shuffle the photos on every visit and add a random button / mélanger les photos à chaque visite et ajouter un bouton hasard`.

---

### Task 3: Loading — no priority, indicator, preload, frame before hydration

**Files:**

- Create: `components/photo/photo-loader.tsx` (client), `components/photo/photo-loader.module.css`
- Modify: `components/photo/photo-figure.tsx` (drop `priority`), `app/[locale]/photo/page.tsx`, `app/[locale]/photo/page.module.css`, `components/photo/photo-selection.tsx`
- Modify: `features/photo.feature`, `features/steps/photo.steps.ts`

**Interfaces:**

- Produces: `loaded: boolean` in the selection context (the shown figure's `img` is `complete && naturalWidth > 0`, else listen to its `load` / `error`; recomputed when `currentId` changes). Task 4 starts the countdown on it.
- `PhotoLoader()` — rendered by the page in the panel's stage cell (grid area `1 / 1 / 2 / 3`, above the figure): `<div role="status">` with a CSS spinner (`--color-accent` ring on `--color-line`, 28 px) and a visually hidden `t("loading")`; visible while `!loaded`; `@media (scripting: none) { display: none }`; spinner static under reduced motion.

Behaviour:

- `PhotoFigure` loses `priority`; no photo is preloaded by the HTML.
- Preload: when `loaded` turns true, take the next id in `order` (`wrapIndex(position + 1)`), read its figure `img`'s `srcset` and `sizes`, and create `new Image()` with the same `sizes` then `srcset` (that order), so the browser fetches the same candidate the real `<img>` will ask for.
- Before hydration with scripting (`@media (scripting: enabled)` on `.page:not([data-enhanced])`): every `.item` hidden, `.listFooter` hidden, the panel shows its grid with the loader in the stage cell (stage height: the enhanced desktop min-height; on phones the Task 5 stage height). Without scripting: unchanged list.

```gherkin
Scenario: Before the script runs, the page already shows the single-photo frame
  When I open "/fr/photo" with its scripts blocked
  Then no photo is visible
  And the loading indicator is visible

Scenario: The loading indicator goes away once the photo is there
  When I open "/fr/photo"
  Then the loading indicator disappears
  And the shown photo is loaded

Scenario: The next photo is fetched in advance
  When I open "/fr/photo"
  And the loading indicator disappears
  Then the next photo in the rail has been requested
```

« scripts blocked » = `page.route("**/_next/static/chunks/**", (r) => r.abort())` before `goto` (scripting stays enabled, hydration never happens). « requested » = a request whose URL contains `url=%2Fphotos%2F<next id>.jpg` and `w=` was seen (`page.on("request")` collected from before `goto`). Update « Only the shown photo loads in full size » back to `at most 2` (the list is hidden before hydration now).

- [ ] **Step 1: Write the scenarios and steps.**
- [ ] **Step 2: Run `pnpm build:e2e && pnpm test:e2e features/photo.feature`** — the new scenarios FAIL.
- [ ] **Step 3: Implement** the loader, `loaded`, the preload and the pre-hydration CSS.
- [ ] **Step 4: Run the photo scenarios, `pnpm check:static`, `pnpm lint`, `pnpm typecheck`** — PASS.
- [ ] **Step 5: Commit** `feat(photo): show a loader and fetch the next photo in advance / afficher un indicateur de chargement et précharger la photo suivante`.

---

### Task 4: Auto-advance and the free rail

**Files:**

- Create: `components/photo/use-autoplay.ts`
- Modify: `components/photo/photo-selection.tsx`, `components/photo/photo-controls.tsx`, `components/photo/photo-rail.tsx`, `components/photo/photo-explorer.module.css`
- Modify: `features/photo.feature`, `features/steps/photo.steps.ts`

**Interfaces:**

- Consumes: `createCountdown` (Task 1); `loaded`, `choiceCount`, `advance`, `arrivedFromLink` (Tasks 2–3).
- Produces: `useAutoplay(): { playing: boolean; toggle(): void; cycle: number; paused: boolean }` used by the controls; `notifyRailScroll(): void` in the selection context (restarts the countdown, stamps `lastRailScroll = performance.now()`).

Behaviour:

- `playing` starts `!arrivedFromLink`, decided once in the mount effect. While `playing && loaded && !hovered && !document.hidden` the countdown (20 000 ms) runs; when it fires → `advance(1, "auto")`. `restart()` on every `currentId` change, `choiceCount` change and `notifyRailScroll()`. `pause()`/`resume()` on hover (pointer `mouseenter`/`mouseleave` with `pointerType === "mouse"` on the photos `<ol>`) and `visibilitychange`.
- Play/pause button first in the bar: `aria-label={t("autoplay")}`, `aria-pressed={playing}`, icon ⏸ when playing, ⏵ when not (inline SVG, `aria-hidden`), `glass`, 44 × 44.
- Progress bar: a 2 px line under the stage (panel row 1 bottom), `--color-accent` on `--color-line`, `transform: scaleX()` driven by a CSS animation of `20s linear`, restarted by changing its React `key` to `cycle` (incremented on each `restart()`), `animation-play-state: paused` while `paused || !playing || !loaded`, hidden when `!playing`; reduced motion → no animation (static full line).
- Free rail: no wheel handler (native scroll). Passive listeners on the nav: `wheel`, `touchmove` and the existing mouse drag → `notifyRailScroll()`. The drag no longer selects on release (still swallows the click after a real drag).
- Recentre: the selected thumbnail recentres on `currentId` change only if `performance.now() - lastRailScroll >= 3000`.

```gherkin
Scenario: The photo changes on its own every 20 seconds
  Given the clock is under test control
  When I open "/fr/photo"
  And the loading indicator disappears
  And 20 seconds pass
  Then the counter reads "02 / 90"
  And the URL has no photo anchor

Scenario: Pause and play
  Given the clock is under test control
  When I open "/fr/photo"
  And the loading indicator disappears
  And I click the button "Lecture automatique"
  Then the button "Lecture automatique" is not pressed
  When 60 seconds pass
  Then the counter reads "01 / 90"

Scenario: Reading a photo holds the slideshow
  Given the clock is under test control
  When I open "/fr/photo"
  And the loading indicator disappears
  And I hover the shown photo
  And 60 seconds pass
  Then the counter reads "01 / 90"

Scenario: A shared link starts paused
  When I open the photo page at the second photo's anchor
  Then the button "Lecture automatique" is not pressed

Scenario: A hidden tab holds the slideshow
  Given the clock is under test control
  When I open "/fr/photo"
  And the loading indicator disappears
  And the tab is hidden for 120 seconds then shown again
  Then the counter reads "01 / 90"

Scenario: The wheel scrolls the rail without changing the photo
  When I open "/fr/photo"
  And I turn the wheel down once over the rail
  Then the rail has scrolled
  And the counter reads "01 / 90"

Scenario: An unknown anchor starts the slideshow
  When I open "/fr/photo#nope"
  Then the button "Lecture automatique" is pressed
```

« clock under test control » = `page.clock.install()` before `goto`; « N seconds pass » = `page.clock.runFor(N * 1000)`; « tab hidden… » = override `document.hidden` / `visibilityState` with `Object.defineProperty`, dispatch `visibilitychange`, `runFor(120000)`, restore and dispatch again. « (not) pressed » = `aria-pressed` `"true"` / `"false"`. « has not jumped back » = the rail's `scrollTop` is the one measured right after the wheel step.

```gherkin
Scenario: The rail stays where the visitor scrolled it
  Given the clock is under test control
  When I open "/fr/photo"
  And the loading indicator disappears
  And I turn the wheel down once over the rail
  And 2 seconds pass
  Then the rail has not jumped back
  And the counter reads "01 / 90"
```

(The wheel restarted the countdown, so no advance happens within those 2 s; the 3 s rule itself is exercised when a visitor choice lands within 3 s of a rail scroll: add `When I press "ArrowRight"` then `Then the rail has not jumped back` and `the counter reads "02 / 90"`.)

- [ ] **Step 1: Write the scenarios and steps.**
- [ ] **Step 2: Run `pnpm build:e2e && pnpm test:e2e features/photo.feature`** — the new scenarios FAIL.
- [ ] **Step 3: Implement** `useAutoplay`, the button, the progress bar, the free rail and the recentre rule.
- [ ] **Step 4: Run the photo scenarios, `pnpm test`, `pnpm lint`, `pnpm typecheck`** — PASS.
- [ ] **Step 5: Commit** `feat(photo): advance every 20 seconds with play and pause, free the rail / avancer toutes les 20 secondes avec lecture et pause, libérer le rail`.

---

### Task 5: Phone layout and swipe

**Files:**

- Modify: `components/photo/photo-selection.tsx` (`enhanced` = hydrated at every width: `useSyncExternalStore(noop, () => true, () => false)`), `components/photo/photo-rail.tsx` (centre on both axes), `components/photo/photo-explorer.module.css`, `components/photo/photo-figure.module.css`, `app/[locale]/photo/page.tsx`, `app/[locale]/photo/page.module.css`
- Modify: `features/photo.feature`, `features/steps/photo.steps.ts`

**Interfaces:**

- Consumes: `swipeStep` (Task 1), `advance` (Task 2).
- `centreInRail(item, rail, smooth)` scrolls `top` and `left` so the item is centred on both axes (the vertical rail ignores `left`, the strip ignores `top`).

Layout (`max-width: 760px`, `[data-enhanced]` or pre-hydration with scripting): the `PhotoControls` element moves out of the `<section>` panel and becomes a direct child of the page grid (desktop placement unchanged: page grid `160px minmax(0,1fr) auto` × `minmax(0,1fr) auto`, the panel a subgrid over columns 2–3, the caption in row 2 column 2, the controls row 2 column 3). Phone: page grid one column, rows: title, intro, stage, caption, rail, controls, footer; `.side` and the panel use `display: contents` / subgrid so each piece lands in its row. Stage `height: min(60vh, 520px)`, photo contained. Strip: the rail nav becomes `flex-direction: row`, `overflow-x: auto`, gap 8 px, thumbnails `height: 72px; width: auto` (exact ratio kept), spacers `50cqw`; ↑ ↓ hidden. Controls: one row (⏸, Random, counter, ←, →), Instagram and © wrap onto a second row under them.

Swipe: on the stage, `touch-action: pan-y pinch-zoom`; `pointerdown`/`pointerup` with `pointerType === "touch"` → `swipeStep(dx, dy)` → `advance(step, "visitor")`.

```gherkin
Scenario: On a phone, the photo, the strip and the controls
  Given the viewport is 390 pixels wide
  When I open "/fr/photo"
  Then one photo is shown
  And the rail is a horizontal strip under the caption
  And the controls are under the strip
  And the page does not scroll horizontally

Scenario: Tapping a thumbnail of the strip
  Given the viewport is 390 pixels wide
  When I open "/fr/photo"
  And I pick the thumbnail at position 3
  Then the shown photo is the one at position 3 in the rail

Scenario: Swiping the photo
  Given a touch phone 390 pixels wide
  When I open "/fr/photo"
  And I swipe the photo to the left
  Then the counter reads "02 / 90"
```

« touch phone » = a new context with `hasTouch: true, isMobile: true, viewport 390 × 844`; the swipe dispatches `pointerdown`/`pointermove`/`pointerup` with `pointerType: "touch"` via `locator.dispatchEvent` (dx −120). The existing « Photos are never cropped on a phone » and « Photos fit a phone screen » now run without JavaScript (the list only exists there).

- [ ] **Step 1: Write the scenarios and steps; switch the two phone-list scenarios to JavaScript disabled.**
- [ ] **Step 2: Run `pnpm build:e2e && pnpm test:e2e features/photo.feature`** — the new scenarios FAIL.
- [ ] **Step 3: Implement** the gate removal, the phone grid, the strip, the controls placement and the swipe.
- [ ] **Step 4: Run the photo scenarios, `pnpm lint`, `pnpm typecheck`, `pnpm check:static`** — PASS.
- [ ] **Step 5: Commit** `feat(photo): keep one photo with the strip and controls at the bottom on phones / garder une photo avec la bande et les contrôles en bas sur téléphone`.

---

### Task 6: Docs, full check, screenshots

**Files:**

- Modify: `docs/features/photos.md` (« La page Photo »: shuffle and arrival memory, auto-advance and its pauses, Random, free rail, loading, phone layout, swipe; remove « une photo par geste »)

- [ ] **Step 1: Update the docs.**
- [ ] **Step 2: Run `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e`** — all PASS.
- [ ] **Step 3: Screenshots** with `pnpm start`: `/fr/photo` and `/en/photo` at 1440 × 900 and 390 × 844, after the loader disappears; check against the spec sketch (strip and controls at the bottom on phones) and the PR #11 desktop look.
- [ ] **Step 4: Commit** `docs(photo): describe the shuffled, self-advancing photo page / décrire la page Photo mélangée et défilant seule`.
