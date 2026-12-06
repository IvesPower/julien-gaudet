# Photo full page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clicking the shown photo (or a « Voir en pleine page » button) opens it in a full-window `<dialog>` on a near-black background, with its own controls, and closing returns to the page on the same photo.

**Architecture:** One client component, `components/photo/photo-full-page.tsx`, rendered once inside `PhotoExplorer`; it reads the selection context (current photo, `advance`, `autoplay`) and copies the shown figure's `srcset` / `alt` into its own `<img>` with `sizes="100vw"`. The open state lives in the selection context so the photo click, the button and the dialog share it. Swipe-to-close is a pure helper next to `swipeStep`.

**Tech Stack:** Next.js 16.4, React 19.3, next-intl 4, native `<dialog>` (`showModal`), CSS Modules, Vitest 5, Playwright BDD (+ `page.clock`) + axe.

**Spec:** `docs/superpowers/specs/2026-12-06-photo-full-page-design.md` (and, for the page it extends, `docs/superpowers/specs/2026-12-03-photo-explorer-v2-design.md`).

## Global Constraints

- Branch `feat/photo-explorer` (PR #12). Commits `type(scope): English / français` + `Co-Authored-By`.
- TypeScript strict, no `any`; copy in `messages/` FR and EN; CSS Modules with tokens only (`lib/css-colors.test.ts` green); background `var(--color-text)`; controls `composes: glassDark`; motion tokens; `prefers-reduced-motion` → no fade.
- Only with JavaScript; the no-JavaScript list is unchanged; `pnpm check:static` green.
- Opening / closing never touches the URL; visitor choices inside update it as on the page (`advance(…, "visitor")`).
- The slideshow keeps running in full page; hovering the full-page photo does not hold it.
- New messages `PhotoPage`: `fullPage` « Voir en pleine page » / « View full page »; `closeFullPage` « Fermer la pleine page » / « Close full page »; `fullPageLabel` « Photo en pleine page » / « Full-page photo ».
- Buttons ≥ 44 × 44 px, icons centred (`inline-flex`), visible focus (white ring on the dark background, as on Conférences).
- `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm build:e2e`, `pnpm check:static`, `pnpm test:e2e` pass.

## Review Focus

1. **Page scroll under the dialog** (phone): the page must not scroll behind the open full page, and must be scrollable again after closing → Task 2 e2e (`document.documentElement` overflow restored).
2. **A tap that was a swipe**: a horizontal swipe on the page's photo changes it and must not also open the full page → Task 2 e2e.
3. **Arrow keys inside the dialog**: ← → change the photo once (not twice: the page's global handler and any dialog handler) → Task 2 e2e (counter moves by exactly 1).
4. **Closing while a smooth rail scroll or a countdown runs**: no error, the page shows the photo that was last shown in full page → Task 2 e2e (→ in full page, close, the page's counter and photo match).
5. **axe with the dialog open** (contrast of the dark controls, dialog name) → Task 2 e2e.

---

### Task 1: Swipe-to-close logic

**Files:** Modify `lib/photo-rail.ts`, `lib/photo-rail.test.ts`

**Interfaces — Produces:** `dismissSwipe(dx: number, dy: number, threshold = 80): boolean` — true when `dy >= threshold` and `dy > Math.abs(dx)` (a mostly downward swipe).

- [ ] **Step 1: Failing tests** — `dismissSwipe(10, 120) === true`; `dismissSwipe(0, 40) === false`; `dismissSwipe(150, 100) === false`; `dismissSwipe(0, -120) === false`.
- [ ] **Step 2: Run `pnpm test lib/photo-rail.test.ts`** — FAIL (not a function).
- [ ] **Step 3: Implement** in `lib/photo-rail.ts`.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(photo): add the swipe-to-close logic / ajouter la logique du balayage pour fermer`.

---

### Task 2: The full-page dialog

**Files:**

- Create: `components/photo/photo-full-page.tsx`, `components/photo/photo-full-page.module.css`
- Modify: `components/photo/photo-selection.tsx` (open state, photo click), `components/photo/photo-controls.tsx` (button), `components/photo/photo-figure.module.css` (`cursor: zoom-in` on the enhanced stage image), `app/[locale]/photo/page.tsx`, `messages/*.json`
- Modify: `features/photo.feature`, `features/steps/photo.steps.ts`

**Interfaces:**

- Consumes: `dismissSwipe`, `swipeStep` (`lib/photo-rail.ts`); `usePhotoSelection()` (`currentId`, `order`, `position`, `advance`, `autoplay`).
- Produces in the selection context: `fullPage: { open: boolean; show: () => void; close: () => void }`.

Behaviour:

- Open: the page's click handler (delegated on the explorer root, `enhanced` only) opens when the click target is the shown figure's `img`, without modifier, and no swipe happened in that gesture; the controls' button « Voir en pleine page » (expand icon, inline SVG) opens too. `show()` sets `open`; the dialog calls `showModal()` in an effect when `open` turns true, `close()` on false; its `close` event (Escape, ×) sets `open` false.
- Content: `<dialog aria-label={t("fullPageLabel")}>` → a stage with one `<img>` whose `srcset`, `alt` and `src` are copied (imperatively, in an effect on `[open, currentId]`) from the shown figure's `img`, with `sizes="100vw"`, `object-fit: contain`, max the window; then a bar (bottom, centred): ⏸/⏵ (reuse the autoplay toggle), ←, counter, →; × top right. Bar and × `glassDark`, white text.
- Close: ×, Escape (native), a click whose target is the dialog itself or its stage (not the `img`, not a control), a downward swipe (`dismissSwipe`) on the dialog; horizontal swipe → `advance(step, "visitor")`.
- While open: `document.documentElement.style.overflow = "hidden"`, restored on close/unmount. Native dialog returns the focus on close.
- Hover: the existing hover-hold only matches `figure`; the dialog has no `figure`, so nothing to change — assert it in a test.
- Fade-in 200 ms (`--duration-base`) on open; none under reduced motion.

```gherkin
Scenario: Clicking the photo opens it full page
  When I open "/fr/photo"
  And I note the shown photo
  And I click the shown photo
  Then the full page shows the noted photo
  And the page behind does not scroll
  And the page has no accessibility violations

Scenario: The keyboard opens the full page and gets its focus back
  When I open "/fr/photo"
  And I focus the button "Voir en pleine page"
  And I press "Enter"
  Then the full page is open
  When I press "Escape"
  Then the full page is closed
  And the focused element is the button "Voir en pleine page"
  And the page behind scrolls again

Scenario: Changing photo in full page
  When I open "/fr/photo"
  And I click the shown photo
  And I press "ArrowRight"
  Then the counter reads "02 / 90"
  When I click the button "Fermer la pleine page"
  Then the full page is closed
  And the shown photo is the one at position 2 in the rail

Scenario: Clicking outside the photo closes the full page
  When I open "/fr/photo"
  And I click the shown photo
  And I click beside the full-page photo
  Then the full page is closed

Scenario: The slideshow goes on in full page
  Given the clock is under test control
  When I open "/fr/photo"
  And the loading indicator disappears
  And I click the shown photo
  And I hover the full-page photo
  And 20 seconds pass
  Then the counter reads "02 / 90"

Scenario: On a phone, swipes in full page
  Given the viewport is 390 pixels wide
  When I open "/fr/photo"
  And I swipe the photo to the left
  Then the full page is closed
  And the counter reads "02 / 90"
  When I tap the shown photo
  And I swipe the full-page photo down
  Then the full page is closed
```

Step meanings: « full page is open/closed » = `dialog[open]` count 1 / 0; « shows the noted photo » = the dialog `img`'s `srcset` contains `%2Fphotos%2F<noted id>.jpg`; « page behind does not scroll / scrolls again » = `getComputedStyle(document.documentElement).overflow` is `hidden` / not `hidden`; « click beside » = `page.mouse.click` at (5, 5) relative to the dialog box; « tap » = a `pointerdown`/`pointerup` + `click` at the image centre; « swipe … down » = touch pointer events dy +140; the counter in full page = the dialog's own counter (use `the counter reads` scoped to the visible one: `getByText(text, { exact: true })` filtered `:visible`).

- [ ] **Step 1: Write the scenarios and steps.**
- [ ] **Step 2: Run `pnpm build:e2e && pnpm test:e2e features/photo.feature`** — the new scenarios FAIL.
- [ ] **Step 3: Implement** the dialog, the context state, the click and button, messages, CSS.
- [ ] **Step 4: Run the photo scenarios, `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm check:static`** — PASS.
- [ ] **Step 5: Commit** `feat(photo): open the shown photo full page / ouvrir la photo affichée en pleine page`.

---

### Task 3: Docs, full check, look

**Files:** Modify `docs/features/photos.md` (« La page Photo »: a « Pleine page » bullet).

- [ ] **Step 1: Docs.**
- [ ] **Step 2: Run** `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e` — all PASS.
- [ ] **Step 3: Look** at the open full page at 1440 × 900 and 390 × 844 (screenshot) and in the app's browser.
- [ ] **Step 4: Commit** `docs(photo): describe the full-page view / décrire la vue pleine page`, then push to PR #12.
