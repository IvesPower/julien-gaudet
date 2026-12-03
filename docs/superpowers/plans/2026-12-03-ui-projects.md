# UI projects page (PR 5) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give `/fr/projets` and `/en/projects` the mockup's look: a title row (title, intro, GitHub profile button), one clay card per project (ink or rust), and a glass link card « Pourquoi ces outils ? » to the podcast page.

**Architecture:** Server components only, no client JavaScript. `ProjectArticle` keeps its anchor and its MDX body and gains a CSS module; a new frontmatter field `theme` picks the card colour. The page gets a CSS module for the title row, the card grid and the podcast card.

**Tech Stack:** Next.js 16.4 App Router, React 19.3, next-intl 4, `@next/mdx`, CSS Modules, `next/image`, Zod 4, Vitest 5, Playwright BDD + axe.

**Spec:** `docs/superpowers/specs/2026-11-29-lot-ui-integration-design.md` (« Pages (PR 2 à 7), principes communs », « Notes par page › Projets », « Tests »). Visual reference: `project/Projets.dc.html` and `project/Projets.en.dc.html` of the canvas `https://claude.ai/artifact/R8bTr1kURQiuMejpL1wr5f` (Artifact tool, `action: "read"`, `paths`). The podcast logo of the mockup (asset `d020b7e9e3fe7b356bb01e7f1772c2ce`) is already `public/podcast/pizza-ananar.webp` (900 × 883, no alpha).

## Global Constraints

- Branch `feat/ui-projects` (from `main` after PR #9). Commits `type(scope): English / français` + `Co-Authored-By` line; PR title and body bilingual per the global `CLAUDE.md`.
- TypeScript strict, no `any`; code, comments and program output in English; site copy FR and EN, in `content/` or `messages/`.
- CSS Modules with tokens from `app/tokens.css` only; the one new transparency (code background on a dark card, mockup `rgba(0,0,0,0.35)`) becomes `--code-bg-dark: rgba(20, 20, 20, 0.35)` there. `lib/css-colors.test.ts` stays green.
- Materials via `composes:` from `components/ui/materials.module.css`: `glass` (GitHub profile button, podcast card), `glassDark` (icon tile, install block, GitHub button of a card), `clayDark` (ink card), `clayAccent` (rust card).
- Breakpoint `max-width: 760px` (cards padding 20 px; the two cards already wrap through `flex: 1 1 440px`); motion tokens only.
- No `"use client"` added; `/fr/projets` and `/en/projects` stay prerendered (`pnpm check:static`).
- Anchors `#podcleaner-clips` and `#podcleaner-editor` unchanged.
- `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm check:static`, `pnpm test:e2e` (after `pnpm build:e2e`) all pass.

## Decisions for this PR

Taken with Julien on 3 December 2026:

1. **No violet**: the mockup paints podcleaner-editor `#4E4380`, outside the charter. That card is **rust** instead: background `--color-accent`, material `clayAccent`; the other stays ink (`--color-text`, `clayDark`).
2. The colour is content, not code: frontmatter field `theme: ink | accent`, optional, default `ink`, same in every language file (neutral field). `podcleaner-editor` gets `theme: accent`.

Builder decisions _(to list in the PR Notes)_:

3. **Status badge**: white, its text in the card's colour (`--color-text` or `--color-accent`), as in the mockup.
4. **Install command**: the `$ ` prompt is a CSS `::before`, so selecting or copying the `<code>` gives only the command. Without `install`, the `installLater` sentence in the same block.
5. **Podcast card**: the whole card is one internal link to `/podcast`; its name is the title and the sentence (« Pourquoi ces outils ? Ils existent pour Pizza Ananar, le podcast cinéma que je co-anime. »); the logo is decorative (`alt=""`), the arrow `aria-hidden`. `why.text` stops being a rich message (no `<link>` tag).
6. **GitHub profile button**: `https://github.com/<profile.github>`, visible text `profile.github`, opens in a new tab (`ExternalLink`). One shared `GithubIcon` (`components/ui/github-icon.tsx`) for this button and the card buttons.
7. The `<dl>` keeps Plateformes, Stack, Licence; « Installation » leaves it for its own block, as in the mockup.

## Review Focus

1. **French fallback on the English page**: a project without `.en.mdx` keeps `lang="fr"` on its tagline and body only, never on the labels → existing `project-article.test.ts` cases kept, adapted to the new markup (Task 2).
2. **Copying the install command**: the copied text has no `$` → Task 2 unit test (no `$` inside `<code>`) and Task 3 e2e.
3. **`theme` differs between `fr` and `en` files**: build fails with the file name, like `status` → Task 1 test.
4. **Long stack line and long project name at 390 px**: no horizontal scroll (`overflow-wrap: anywhere` on the title, `overflow-x: auto` on the code) → Task 3 e2e at 390 and 1440 px.
5. **Rust card contrast**: white text and the glass-dark blocks on `--color-accent` pass axe → Task 3 e2e (`no accessibility violations` at both widths).

---

### Task 1: Project theme in the content

**Files:**

- Modify: `lib/schemas.ts:66-76` (`projectFrontmatterSchema`)
- Modify: `lib/content.ts:230-239` (`neutralFields`)
- Modify: `content/projets/podcleaner-editor.fr.mdx`, `content/projets/podcleaner-editor.en.mdx`
- Modify: `docs/features/content.md` (« Ajouter un projet »)
- Test: `lib/schemas.test.ts`, `lib/content.test.ts`

**Interfaces:**

- Produces: `ProjectFrontmatter["theme"]` and `ResolvedProject["theme"]`: `"ink" | "accent"`, always set after parsing (default `"ink"`).

- [ ] **Step 1: Write the failing tests**

In `lib/schemas.test.ts`: `projectFrontmatterSchema.parse(<valid frontmatter without theme>).theme` is `"ink"`; with `theme: "accent"` it is `"accent"`; `theme: "violet"` throws.
In `lib/content.test.ts`, next to the existing `status` mismatch case (line ~224): `a.fr.mdx` with `theme: accent` and `a.en.mdx` without it rejects with a `ContentError` naming `projets/a.en.mdx` and `theme`.

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test lib/schemas.test.ts lib/content.test.ts`
Expected: FAIL (`theme` is not allowed by the strict object / not compared).

- [ ] **Step 3: Implement**

`theme: z.enum(["ink", "accent"]).default("ink")` in the schema; `"theme"` appended to `neutralFields`. Add `theme: accent` after `status:` in both `podcleaner-editor` files. In `docs/features/content.md`, add to the field list: « `theme` : couleur de la carte, `ink` (noir, par défaut) ou `accent` (rouille). »

- [ ] **Step 4: Run them to verify they pass**

Run: `pnpm test lib/schemas.test.ts lib/content.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/schemas.ts lib/schemas.test.ts lib/content.ts lib/content.test.ts content/projets docs/features/content.md
git commit -m "feat(content): give each project a card colour / donner une couleur de carte à chaque projet"
```

### Task 2: Project card from the mockup

**Files:**

- Create: `components/ui/github-icon.tsx`, `components/project-article.module.css`
- Modify: `components/project-article.tsx`, `components/project-article.test.ts`, `app/tokens.css` (`--code-bg-dark`)

**Interfaces:**

- Consumes: `ResolvedProject["theme"]` (Task 1).
- Produces: `GithubIcon(props: { size?: number }): JSX.Element` (18 px default, `aria-hidden`, the mockup's path `M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5…`). `ProjectArticle` props and `ProjectLabels` unchanged.

Markup of one card, in order (mockup values: padding 28 px, gap 20 px, radius `--radius`, white text):

1. top row: 52 × 52 `glassDark` icon tile with the code icon (`M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5.5l-3 13`, `aria-hidden`), and the status badge (30 px high, radius 8 px, 13 px / 500, white background);
2. `<h2>` (heading font, `clamp(28px, 3vw, 38px)`, `overflow-wrap: anywhere`), then the `lang` wrapper with the tagline `<p>` (17 px, opacity 0.92, `max-width: 52ch`) and the MDX body (its `<ul>`: 15 px, 18 px left padding, 6 px gap);
3. install block (`glassDark`, padding 16 × 18 px): label « Installation » (12 px, uppercase, `letter-spacing: 0.06em`, opacity 0.8), then `<code>` (`--code-bg-dark`, monospace 13 px, `white-space: nowrap`, `overflow-x: auto`, `::before { content: "$ " }`) or the `installLater` `<p>` (14 px, opacity 0.85);
4. `<dl>` grid `max-content minmax(0, 1fr)`, 14 px, `<dt>` opacity 0.75;
5. GitHub button: `ExternalLink`, `glassDark`, 48 px high, `GithubIcon` + label + `<span aria-hidden="true">↗</span>`, `margin-top: auto`.

The `<article>` gets `data-theme={project.theme}`; the CSS module maps `ink` to `clayDark` + `--color-text` and `accent` to `clayAccent` + `--color-accent` (background and badge text).

- [ ] **Step 1: Update and extend the unit tests**

Keep the two `lang` cases, adapting their expected markup (the `lang` wrapper still holds exactly the tagline and the body). Add:

- `it("prints the install command without the prompt")`: with `install: "uv tool install x"`, the HTML contains `<code class="…">uv tool install x</code>` (regex `/<code[^>]*>uv tool install x<\/code>/`) and no `$`.
- `it("says the install comes later without a command")`: no `<code>`, contains `labels.installLater`.
- `it("marks the card with its theme")`: `theme: "accent"` gives `/<article[^>]*data-theme="accent"/`; the default fixture (`theme: "ink"`) gives `data-theme="ink"`.

- [ ] **Step 2: Run them to verify the new ones fail**

Run: `pnpm test components/project-article.test.ts`
Expected: FAIL on the three new cases.

- [ ] **Step 3: Implement the markup, the module and the icon; add `--code-bg-dark` to `app/tokens.css`** (under a comment « Projects: install command on a dark card »)

- [ ] **Step 4: Run the unit tests and the colour check**

Run: `pnpm test components/project-article.test.ts lib/css-colors.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/ui/github-icon.tsx components/project-article.tsx components/project-article.module.css components/project-article.test.ts app/tokens.css
git commit -m "feat(projects): style the project cards as in the mockup / habiller les cartes projet comme la maquette"
```

### Task 3: Projects page layout and podcast card

**Files:**

- Create: `app/[locale]/projets/page.module.css`
- Modify: `app/[locale]/projets/page.tsx`, `messages/fr.json`, `messages/en.json` (`ProjectsPage.why.text`), `features/projects.feature`
- Optionally modify: `features/steps/content.steps.ts` (only if a step below does not exist yet; reuse existing ones first)

**Interfaces:**

- Consumes: `GithubIcon` (Task 2), `getProfile()` from `lib/content.ts`.

Layout (mockup): `<main>` content max 1240 px, padding top `var(--header-offset)`. Title row: flex, `space-between`, `align-items: flex-end`, wrap, 20 px gap, 32 px below; `<h1>` heading font `clamp(40px, 5vw, 64px)`, line-height 1.05; intro `--color-text-muted`, `max-width: 56ch`, 10 px above; GitHub button `glass`, 44 px, accent text, 15 px / 500. Cards: flex wrap, 20 px gap, `align-items: stretch`, each `flex: 1 1 440px; min-width: 0`. Podcast card: `glass`, 20 px above, padding 18 × 22 px, flex `space-between`; left: `next/image` of `/podcast/pizza-ananar.webp` (56 × 56, `object-fit: contain`, `mix-blend-mode: multiply`, `alt=""`), title (heading font 20 px, `display: block`) and sentence (15 px, muted); right: `→` in accent, 20 px, `aria-hidden`. Ink text, no underline.

New `why.text` (plain): FR « Ils existent pour Pizza Ananar, le podcast cinéma que je co-anime. », EN: the current English sentence without the `<link>` tags.

- [ ] **Step 1: Update the scenarios**

In `features/projects.feature`, Read the projects outline: replace `And the page has a link "Pizza Ananar" to "<podcast>"` with `And the page has a link to "<podcast>"`; add `And the page has a link "IvesPower" to "https://github.com/IvesPower"` and `And the project "podcleaner-clips" shows "uv tool install git+https://github.com/IvesPower/podcleaner-clips"`. Add:

```gherkin
  Scenario Outline: The projects page at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/projets"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width |
      | 390   |
      | 1440  |

  Scenario: Copy the install command
    When I open "/fr/projets"
    Then the install command of "podcleaner-clips" is "uv tool install git+https://github.com/IvesPower/podcleaner-clips"
```

The last step is new, in `features/steps/content.steps.ts`: `article[id=<slug>] code` has exactly that text (`toHaveText` with the string, which fails if a `$` is in the DOM text).

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm build:e2e && pnpm test:e2e features/projects.feature`
Expected: FAIL on the IvesPower link and the podcast link (the current page links only the words « Pizza Ananar »).

- [ ] **Step 3: Implement the page and the messages**

- [ ] **Step 4: Run every check**

Run: `pnpm lint && pnpm typecheck && pnpm format:check && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e`
Expected: all pass.

- [ ] **Step 5: Compare with the mockup**

With `pnpm start`, screenshot `/fr/projets` and `/en/projects` at 1440 × 900 and 390 × 844 and compare with the artboards (`Projets.dc.html`, `Projets.en.dc.html`): same order, sizes and spacing; the second card rust. Keep the four screenshots for the PR body.

- [ ] **Step 6: Commit**

```bash
git add "app/[locale]/projets" messages features
git commit -m "feat(projects): lay out the projects page and the podcast card from the mockup / mettre en page Projets et l'encart podcast d'après la maquette"
```
