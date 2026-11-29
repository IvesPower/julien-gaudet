# UI foundation (PR 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every page the charter's tokens, fonts, materials, floating glass navigation (with a JavaScript-free burger menu), footer, and a designed legal notice page.

**Architecture:** One global `app/tokens.css` holds every color and design value; components use CSS Modules that only reference tokens, enforced by a Vitest scan. Shared materials (glass, clay) live in one CSS Module consumed through `composes:`. The header stays a server component except the existing locale switcher; the mobile menu uses the HTML `popover` attribute.

**Tech Stack:** Next.js 16.4 App Router, React 19.3, next-intl 4, CSS Modules, `next/font/google`, MDX (`@next/mdx`), Zod 4, Vitest 5, Playwright BDD + axe.

**Spec:** `docs/superpowers/specs/2026-11-29-lot-ui-integration-design.md` (sections « Socle (PR 1) », « Écarts aux maquettes », « Tests »). Visual reference: artboards `Mentions.dc.html` and `Mentions.en.dc.html` of the canvas (header, footer and legal page), readable with the Artifact tool (`action: "read"`, `path: "project/Mentions.dc.html"`).

## Global Constraints

- Branch `feat/ui-foundation` (already created, spec committed). Commits: `type(scope): English / français` + `Co-Authored-By` line.
- TypeScript strict, no `any`; code, comments and program output in English; site copy in FR and EN.
- Colors: only the 9 charter colors, as tokens in `app/tokens.css`; shadows and glass use transparencies of white `#FFFFFF`, ink `#141414`, brown-grey `#5E4A44` and rust `#94380C` only, also declared as tokens there.
- Charter tokens copied verbatim (`--color-bg: #FBF2F1` … `--glass-accent-bg: rgba(148, 56, 12, 0.9)`, see spec « Tokens CSS » block in the local design document).
- Radius 12 px everywhere, control height 52 px, breakpoint 760 px (`max-width: 760px` = mobile).
- Fonts: Inter 400/500 (body), Inter Tight 500 (headings, tracking `-0.035em`; monogram `-0.06em`).
- Motion: `--duration-fast: 150ms`, `--duration-base: 200ms`, `--duration-slow: 520ms`, `--ease-out: cubic-bezier(.25, .8, .25, 1)`; everything off under `prefers-reduced-motion: reduce`.
- Every page stays prerendered (`pnpm check:static`); `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm test:e2e` (after `pnpm build:e2e`) all pass.
- Verify `next/font/google` names (`Inter`, `Inter_Tight`), React 19 `popover` / `popoverTarget` props and `@supports` for `backdrop-filter` with Context7 or Next.js DevTools before using them.
- Enable the plugin before Task 1: `claude plugin enable frontend-design@claude-plugins-official --scope project` (commit the resulting `.claude/settings.json` change with Task 1).

## Review Focus

1. **Anchor under the floating header**: `/fr/conferences#devlille-2026` must land with the session heading below the header, not under it → `scroll-padding-top` on `html` (Task 3 test).
2. **Browser without `backdrop-filter`**: glass would turn into near-transparent white over content → `@supports not (backdrop-filter: …)` gives an opaque `--color-bg` background (Task 2, checked in Task 6 visual pass with the rule disabled).
3. **Browser without `popover`**: the burger would do nothing → the mobile menu stays in the flow, visible, below the header (Task 3, CSS `:not(:popover-open)` only applied inside `@supports selector(:popover-open)`).
4. **Width just above the breakpoint (761 px) in English**: the full nav must not overflow horizontally → Task 3 test at 761 px checks `document.documentElement.scrollWidth <= innerWidth`.
5. **Keyboard on the mobile menu**: open with Enter on the button, close with Escape, focus returns to the button → Task 3 test.

---

### Task 1: Tokens, fonts, base styles and the color guard

**Files:**

- Create: `app/tokens.css`, `app/base.css`, `app/fonts.ts`, `lib/css-colors.ts`, `lib/css-colors.test.ts`
- Modify: `app/[locale]/layout.tsx` (import the two CSS files, put the font variables on `<html>`), `components/photo-figure.module.css` (untouched unless the scan flags it — it has no color today)
- Modify: `.claude/settings.json` (plugin enablement)

**Interfaces:**

- Produces: CSS custom properties from the charter plus `--shadow-*` tokens (named by material, e.g. `--shadow-glass`, `--shadow-glass-accent`, `--shadow-clay-light`, `--shadow-clay-dark`, `--shadow-clay-accent`, `--shadow-field`), `--font-body` and `--font-heading` (set by `next/font` `variable` option), `--header-offset: 120px` (space reserved for the floating header).
- Produces: `findColorLiterals(css: string): string[]` in `lib/css-colors.ts` — returns each color literal found outside comments: `#rgb`/`#rrggbb`/`#rrggbbaa`, `rgb(`/`rgba(`/`hsl(`/`hsla(` calls, and CSS named colors in declaration values; `transparent`, `currentColor` and `inherit` are allowed and never returned.

- [ ] **Step 1: Write the failing tests** in `lib/css-colors.test.ts`

```ts
describe("findColorLiterals", () => {
  it("finds hex, rgb and hsl colors", () => {
    expect(
      findColorLiterals("a{color:#94380C;background:rgba(0,0,0,.2)}"),
    ).toEqual(["#94380C", "rgba(0,0,0,.2)"]);
    expect(findColorLiterals("a{color:hsl(10 50% 50%)}")).toEqual([
      "hsl(10 50% 50%)",
    ]);
  });
  it("finds named colors but allows transparent and currentColor", () => {
    expect(
      findColorLiterals(
        "a{color:white;border-color:currentColor;background:transparent}",
      ),
    ).toEqual(["white"]);
  });
  it("ignores tokens and comments", () => {
    expect(
      findColorLiterals("/* #fff */ a{color:var(--color-accent)}"),
    ).toEqual([]);
  });
});

describe("style sheets", () => {
  it("use no color outside app/tokens.css", async () => {
    // glob every *.css under app/ and components/ except app/tokens.css
    expect(offenders).toEqual([]); // offenders: `${file}: ${literal}` strings
  });
});
```

- [ ] **Step 2: Run** `pnpm test lib/css-colors.test.ts` — expected: FAIL (`findColorLiterals` not defined).
- [ ] **Step 3: Implement `findColorLiterals`**: strip `/* … */` comments, then regexes; named colors from a short list (`white`, `black`, `red`, `blue`, `green`, `gray`, `grey`, `pink`, `orange`, `purple`, `yellow`) matched as whole words in declaration values only (after `:`), so `.white` selectors or `--glass-…` names never match. Scan uses `fs.promises.glob` (Node 26).
- [ ] **Step 4: Run** `pnpm test lib/css-colors.test.ts` — expected: PASS.
- [ ] **Step 5: Create `app/tokens.css`** with the charter `:root` block verbatim plus the `--shadow-*` tokens, whose values come from the mockup classes `.glass`, `.glass-accent`, `.clay-light`, `.clay-dark`, `.clay-accent`, `.field` (the later, `!important` versions in the mockup are the final ones), with `rgba(0,0,0,x)` rewritten as `rgba(20,20,20,x)` (ink).
- [ ] **Step 6: Create `app/fonts.ts`** exporting `body` (`Inter`, weights 400/500, `variable: "--font-body"`) and `heading` (`Inter_Tight`, weight 500, `variable: "--font-heading"`), `subsets: ["latin"]`, `display: "swap"`.
- [ ] **Step 7: Create `app/base.css`**: `html { scroll-padding-top: var(--header-offset); background: var(--color-bg) }`; `body` margin 0, `font: 400 17px/1.6 var(--font-body)`, color `--color-text`, antialiased; `h1, h2, h3` in `--font-heading` 500 with `--tracking-heading`, line-height 1.05; links `--color-accent`, hover `--color-accent-hover`; `:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 3px }`; the `prefers-reduced-motion` rule from the mockup. Import both CSS files and apply `${body.variable} ${heading.variable}` on `<html>` in `app/[locale]/layout.tsx`. Global CSS files are allowed by the CSS-Modules rule only for tokens and element defaults (state it in a one-line comment at the top of `base.css`).
- [ ] **Step 8: Run** `pnpm test && pnpm lint && pnpm typecheck && pnpm build` — expected: all pass, build lists every page as prerendered.
- [ ] **Step 9: Commit** `feat(ui): add the charter tokens, fonts and color guard / ajouter les tokens de la charte, les polices et le garde-fou des couleurs`

### Task 2: Materials

**Files:**

- Create: `components/ui/materials.module.css`

**Interfaces:**

- Produces: classes `glass`, `glassAccent`, `glassDark`, `clayLight`, `clayDark`, `clayAccent`, `field` for `composes: <name> from "@/components/ui/materials.module.css"` (verify the alias resolves in `composes`; otherwise use the relative path). Each class sets background, border, `backdrop-filter`, `box-shadow` from tokens, `border-radius: var(--radius)` and its hover background with `--duration-base` transition.

- [ ] **Step 1: Write the classes** from the mockup's final rules, colors only through tokens. `glassAccent` text is `--color-white`.
- [ ] **Step 2: Add the fallback**: inside `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))`, `glass` and `glassDark` get an opaque background (`--color-bg` for `glass`, `--color-text` for `glassDark`) and `glassAccent` gets `--color-accent`.
- [ ] **Step 3: Run** `pnpm test lib/css-colors.test.ts` — expected: PASS (no literal colors).
- [ ] **Step 4: Commit** with Task 3 (the classes have no consumer until then).

### Task 3: Floating header, locale switcher and burger menu

**Files:**

- Create: `components/site-header.tsx`, `components/site-header.module.css`, `features/navigation.feature`, `features/steps/navigation.steps.ts`
- Modify: `components/site-nav.tsx` (items, classes), `components/locale-switcher.tsx` (FR / EN group), `app/[locale]/layout.tsx` (render `<SiteHeader />` instead of the inline header), `messages/fr.json`, `messages/en.json`, `features/locale-switcher.feature` (labels)

**Interfaces:**

- Consumes: materials classes (Task 2), `--header-offset` (Task 1).
- Produces: `SiteHeader()` async server component; `SiteNav({ variant }: { variant: "bar" | "menu" })` rendering the five section links (`/parcours`, `/conferences`, `/projets`, `/photo`, `/podcast`), plus `/mentions-legales` only for `"menu"`, with `aria-current="page"` on the current section (client part: a tiny `"use client"` `NavLink` using `usePathname` from `@/i18n/navigation`, since server components do not know the pathname).
- Messages: `Navigation.monogram` (FR « Julien Gaudet, accueil », EN « Julien Gaudet, home »), `Navigation.contact` (« Contact » / « Contact »), `Navigation.menu` (« Menu » / « Menu »), `Navigation.menuLabel` (« Menu principal » / « Main menu »); `LocaleSwitcher.group` (« Langue » / « Language »); remove `Navigation.home` and `LocaleSwitcher.label`.

Behavior, from the mockup header:

- Bar: monogram tile `JG` (52 × 52, `glass`, rust, links to `/` with `aria-label` = `Navigation.monogram`), the `glass` nav (sections, a thin divider, the FR / EN group), the `glassAccent` Contact link to `{ pathname: "/", hash: "contact" }` (the anchor exists from PR 2; until then it opens the home page).
- Locale group: `role="group"` labelled `LocaleSwitcher.group`, two links `FR` and `EN` with `lang`/`hrefLang`; the current language link has `aria-current="true"` and points to the current page; the other keeps today's equivalent-page logic.
- The header wrapper is `position: sticky; top: 0; height: 0; z-index: 30`, content centred with 16 px top padding; pages keep their own top spacing through `--header-offset` (Task 4).
- Under 760 px: sections and divider hidden; a 52 × 52 `glass` button `popoverTarget="mobile-menu"` with `aria-label` = `Navigation.menu` (burger icon, inline stroke SVG, `aria-hidden`), and `<nav id="mobile-menu" popover="auto" aria-label={Navigation.menuLabel}>` with `SiteNav variant="menu"` styled as in the mockup (Inter Tight 24 px items, legal link 15 px muted, background `rgba(251, 242, 241, 0.92)` → token). Inside `@supports selector(:popover-open)` only, the menu is hidden until open; without support it is a plain block under the bar.
- Above 760 px the button and the popover are `display: none`.

- [ ] **Step 1: Write the failing scenarios** in `features/navigation.feature`

```gherkin
Feature: Site navigation
  The floating navigation reaches every section, in both languages and on a phone.

  Scenario: The current section is marked
    When I open "/fr/projets"
    Then the link "Projets" is marked as the current page

  Scenario: The monogram leads home
    When I open "/en/talks"
    And I click the link "Julien Gaudet, home"
    Then the URL path is "/en"

  Scenario: The menu opens and closes with the keyboard on a phone
    Given the viewport is 390 pixels wide
    When I open "/fr/parcours"
    Then the link "Conférences" is not visible
    When I focus the button "Menu"
    And I press "Enter"
    Then the link "Conférences" is visible
    And the link "Mentions légales" is visible
    And the page has no accessibility violations
    When I press "Escape"
    Then the link "Conférences" is not visible
    And the focused element is the button "Menu"

  Scenario: The English bar fits just above the phone breakpoint
    Given the viewport is 761 pixels wide
    When I open "/en/experience"
    Then the page does not scroll horizontally

  Scenario: An anchor lands below the floating header
    When I open "/fr/conferences#devlille-2026"
    Then the element "#devlille-2026" starts below the header
```

New steps in `features/steps/navigation.steps.ts`: `the link {string} is marked as the current page` (`aria-current="page"`), `the link {string} is (not) visible` (first link with that exact name in the visible tree: use `getByRole('link', { name, exact: true })` filtered with `.filter({ visible: true })`), `I focus the button {string}`, `the focused element is the button {string}`, `the page does not scroll horizontally` (`scrollWidth <= innerWidth`), `the element {string} starts below the header` (element `getBoundingClientRect().top >= header nav bottom`, header nav = the `navigation` landmark named `Navigation principale`/`Main navigation`).
Update `features/locale-switcher.feature`: labels `English` → `EN`, `Français` → `FR`.

- [ ] **Step 2: Run** `pnpm build:e2e && pnpm test:e2e features/navigation.feature features/locale-switcher.feature` — expected: FAIL on the new steps/labels.
- [ ] **Step 3: Implement** Tasks 2 and 3 as described; update messages FR/EN (the `messages.test.ts` key-parity test must stay green).
- [ ] **Step 4: Run** `pnpm test && pnpm build:e2e && pnpm test:e2e` — expected: PASS, including `pages.feature` axe checks on every page.
- [ ] **Step 5: Commit** `feat(ui): add the floating glass navigation and the phone menu / ajouter la navigation flottante en verre et le menu mobile`

### Task 4: Page frame, skip link and footer

**Files:**

- Create: `components/site-footer.tsx`, `components/site-footer.module.css`, `app/[locale]/layout.module.css`, `features/footer.feature`
- Modify: `app/[locale]/layout.tsx`, `messages/fr.json`, `messages/en.json`, `features/steps/navigation.steps.ts`

**Interfaces:**

- Produces: `SiteFooter()` async server component; `Footer.copyright` message `"© {year} Julien Gaudet"` (same in both languages), `Footer.legal` reuses `Navigation.legal`.
- Layout classes: `.skipLink` (visually hidden until focused, then a `glass` tile at top left above the header), `.main` (`padding-top: var(--header-offset)`, no max-width: pages set their own container).

- [ ] **Step 1: Write the failing scenario** in `features/footer.feature`

```gherkin
Feature: Footer
  Scenario Outline: The footer links to the legal notice
    When I open "<path>"
    Then the footer has the link "<legal>"
    And the footer shows the copyright for the current year

    Examples:
      | path         | legal            |
      | /fr/projets  | Mentions légales |
      | /en/projects | Legal notice     |
```

Steps: `the footer has the link {string}` (within `contentinfo`), `the footer shows the copyright for the current year` (`© ${new Date().getFullYear()} Julien Gaudet`). The existing scenario « The skip link is the first thing the keyboard reaches » must stay green.

- [ ] **Step 2: Run** `pnpm build:e2e && pnpm test:e2e features/footer.feature` — expected: FAIL.
- [ ] **Step 3: Implement** the footer (mockup: top border `--color-line`, 1200 px container, 14 px muted text, legal link left, copyright right, wrapping on phones; year from `new Date().getFullYear()` at render, i.e. at build) and the layout classes.
- [ ] **Step 4: Run** `pnpm test:e2e` — expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): add the page frame, skip link and footer / ajouter le cadre de page, le lien d'évitement et le pied de page`

### Task 5: Legal notice page

**Files:**

- Create: `content/mentions-legales.fr.mdx`, `content/mentions-legales.en.mdx`, `app/[locale]/mentions-legales/page.module.css`, `features/legal.feature`
- Modify: `lib/schemas.ts` (`profileSchema` gains `email: z.email()`), `content/profile.json` (`"email": "julien.gaudet.iv@gmail.com"`), `lib/schemas.test.ts` (`profileSchema` block: email required and valid; existing valid fixtures gain an `email`), `app/[locale]/mentions-legales/page.tsx`, `components/skeleton-page.tsx` (exclude `"LegalPage"`), `messages/fr.json`, `messages/en.json` (`LegalPage.updated`: « Dernière mise à jour : novembre 2026 » / « Last updated: November 2026 »; remove `LegalPage.placeholder`), `docs/features/content.md` (new `email` field and the legal MDX files)

**Interfaces:**

- Consumes: `getProfile()` → `Profile` with `email: string`.
- The MDX body receives `email` as a prop: `<Body email={profile.email} />`, used as `{props.email}` inside a `mailto:` link (MDX `<a href={"mailto:" + props.email}>{props.email}</a>`). Import: `(await import(`@/content/mentions-legales.${locale}.mdx`)).default`, as `components/project-card.tsx` does.

Copy: the four sections of artboard `Mentions.dc.html` (FR) and `Mentions.en.dc.html` (EN) as `##` headings and paragraphs — Éditeur du site, Hébergement, Propriété intellectuelle, Cookies — with these replacements (spec, « Mentions légales »): `[ADRESSE E-MAIL]` → the profile email; `[CRÉDITS]` → « indiqués sous chaque photo » / "credited under each photo"; the « Données personnelles » section is **left out** (lot 5); Cookies: keep the first sentence only, drop `[À ADAPTER …]`. « Contact : via le formulaire du site ou à … » becomes « Contact : … » with the email only (no form yet).

Style (mockup): container 820 px centred, `h1` `clamp(36px, 5vw, 56px)`, updated line 14 px muted, each `h2` 24 px with `border-top: 1px solid var(--color-line)` and 28 px padding above, paragraphs `max-width: 70ch`.

- [ ] **Step 1: Write the failing test** for the schema: `profileSchema` rejects a profile without `email` and one with `email: "not-an-email"`.
- [ ] **Step 2: Write the failing scenario** in `features/legal.feature`

```gherkin
Feature: Legal notice
  Scenario Outline: The legal notice names the publisher, the contact and the host
    When I open "<path>"
    Then the main heading is "<heading>"
    And the page contains "Vercel Inc."
    And the page has a link to "mailto:julien.gaudet.iv@gmail.com"
    And the page has no accessibility violations

    Examples:
      | path                 | heading          |
      | /fr/mentions-legales | Mentions légales |
      | /en/legal-notice     | Legal notice     |
```

New step `the page has a link to {string}` (an `a[href="…"]` exists) in `features/steps/content.steps.ts`.

- [ ] **Step 3: Run** `pnpm test && pnpm build:e2e && pnpm test:e2e features/legal.feature` — expected: FAIL.
- [ ] **Step 4: Implement** the schema field, content, MDX files and page.
- [ ] **Step 5: Run** `pnpm test && pnpm build:e2e && pnpm test:e2e && pnpm check:static` — expected: PASS.
- [ ] **Step 6: Commit** `feat(legal): write the legal notice in the new design / rédiger les mentions légales dans le nouveau design`

### Task 6: Documentation, full check and visual pass

**Files:**

- Create: `docs/features/design-system.md` (tokens, materials and how to use them with `composes`, the color guard, the header offset, the 760 px breakpoint, the popover menu and its fallback)
- Modify: `CLAUDE.md` (one line under « Structure » pointing to `app/tokens.css` and `docs/features/design-system.md`), `README.md` if it lists features

- [ ] **Step 1: Write the docs.**
- [ ] **Step 2: Run the full suite**: `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e` — expected: all pass.
- [ ] **Step 3: Visual pass** with `pnpm start`: `/fr/mentions-legales` and `/en/legal-notice` at 1440 px and 390 px (menu closed and open), compared with the `Mentions` artboards; screenshots saved for the PR. Also check one page with `backdrop-filter` disabled in DevTools (Review Focus 2) and with reduced motion emulated.
- [ ] **Step 4: Commit** `docs(ui): document the design system / documenter le système de design`
- [ ] **Step 5: Tick** « Extraction des tokens et intégration en CSS Modules » in the local design document (not versioned) only after PR 7; for now add a « Lot UI » block to its roadmap listing PR 1 to 7.
