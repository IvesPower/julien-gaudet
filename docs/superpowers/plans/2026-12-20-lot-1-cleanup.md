# Lot 1 Cleanup and Complete 404 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve an unknown URL as a complete, localized 404 page without JavaScript, and close the minor lot 1 items (`dynamicParams`, hard-coded 404 text, `/fr/talks` tests, 307 decision, Next 16.5.3).

**Architecture:** `proxy.ts` runs the next-intl middleware, then rewrites any request whose internal path is unknown to a prerendered page `app/[locale]/introuvable` with `{ status: 404 }` (`NextResponse.rewrite`, supported by Next for proxies). A pure, unit-tested function in `lib/known-path.ts` decides what "known" means, from `routing.pathnames` plus the metadata image routes.

**Tech Stack:** Next.js 16.5.3 App Router (`proxy.ts`, `NextResponse.rewrite(url, { status })`), next-intl 4, Vitest, Playwright BDD.

**Spec:** [docs/superpowers/specs/2026-12-20-not-found-design.md](../specs/2026-12-20-not-found-design.md) (French), section « PR 1 ». Read it before starting. PR 2 (creative 404) gets its own plan.

## Global Constraints

- TypeScript strict, no `any`. Code, comments, logs in English; site copy in French and English, from `messages/*.json` only.
- Every page under `app/[locale]/` stays prerendered (`pnpm check:static`), `introuvable` included.
- The internal path `/introuvable` never enters `routing.pathnames`, the sitemap or the navigation; it is `noindex` and always answers 404, even when requested directly.
- next-intl redirects (`location` header) pass through the proxy unchanged; they stay 307.
- Next.js and `@next/mdx` pinned to exactly `16.5.3` (latest stable on npm, checked 20 December 2026).
- Commits: `type(scope): English / français`, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Branch: `fix/lot-1-cleanup`.

## Review Focus

1. English page with a translated path and its share image (`/en/talks`, `/en/talks/opengraph-image…`, `/en/legal-notice`): still 200, never rewritten to the 404 (BDD share-image outline extended to all 14 pages, Task 3).
2. A request next-intl does not rewrite because public and internal paths match (`/fr/nope`, `/fr/photo`): the proxy must read the request URL itself (unit test "unrewritten unknown path", Task 2).
3. A nested unknown path under a known page (`/fr/projets/anything`, `/en/talks/anything`): 404 in the URL's language, not 200 (existing `pages.feature` outline + raw HTML outline, Task 3).
4. A dotted URL outside the proxy matcher (`/wp-login.php`): static 404 with the French text from `messages/fr.json`, no on-demand render (raw HTML scenario, Task 3).
5. Requesting `/fr/introuvable` directly: 404 and `noindex`, not a 200 duplicate page (unit test Task 2, BDD Task 3).

---

### Task 1: Upgrade Next.js to 16.5.3

**Files:**

- Modify: `package.json`, `pnpm-lock.yaml`

- [ ] **Step 1: Upgrade**

Run: `pnpm add next@16.5.3 @next/mdx@16.5.3`
Expected: both at `16.5.3` in `package.json`.

- [ ] **Step 2: Verify nothing regressed**

Run: `pnpm lint && pnpm typecheck && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e`
Expected: all green (same counts as on `main`).

- [ ] **Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "build(deps): upgrade Next.js to 16.5.3 / passer Next.js en 16.5.3"
```

---

### Task 2: Prerendered 404 page and proxy rewrite

**Files:**

- Create: `lib/known-path.ts`, `lib/known-path.test.ts`, `proxy.test.ts`, `app/[locale]/introuvable/page.tsx`
- Modify: `proxy.ts`

**Interfaces:**

- Produces: `NOT_FOUND_PATHNAME = "/introuvable"` and `isKnownPath(internalPath: string): boolean` in `lib/known-path.ts`; default export `proxy(request: NextRequest): NextResponse` in `proxy.ts` (same `config.matcher` as today).

- [ ] **Step 1: Write the failing unit tests for `isKnownPath`**

```ts
// lib/known-path.test.ts
it.each(["/", "/parcours", "/conferences", "/mentions-legales"])(
  "knows the page %s",
  (path) => expect(isKnownPath(path)).toBe(true),
);
it.each([
  "/opengraph-image",
  "/conferences/opengraph-image",
  "/conferences/opengraph-image-1x2y3z",
])("knows the share image %s", (path) => expect(isKnownPath(path)).toBe(true));
it.each([
  "/nope",
  "/projets/anything",
  "/conferences/x/opengraph-image",
  "/introuvable",
])("does not know %s", (path) => expect(isKnownPath(path)).toBe(false));
```

`/introuvable` is not "known" on purpose: a direct request must also be rewritten with status 404.

- [ ] **Step 2: Run them to see them fail**

Run: `pnpm test lib/known-path.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `lib/known-path.ts`**

Known = a key of `routing.pathnames`, or such a key followed by one last segment starting with `opengraph-image` (`/` + `opengraph-image…` for the home).

- [ ] **Step 4: Run them to see them pass**

Run: `pnpm test lib/known-path.test.ts`
Expected: PASS.

- [ ] **Step 5: Write the failing proxy tests**

```ts
// proxy.test.ts — build requests with new NextRequest("http://localhost" + path)
it("rewrites an unknown path next-intl leaves alone to the 404 page", () => {
  const res = proxy(req("/fr/nope"));
  expect(res.status).toBe(404);
  expect(res.headers.get("x-middleware-rewrite")).toMatch(/\/fr\/introuvable$/);
});
it("rewrites an unknown nested path in English", () => {
  const res = proxy(req("/en/talks/anything"));
  expect(res.status).toBe(404);
  expect(res.headers.get("x-middleware-rewrite")).toMatch(/\/en\/introuvable$/);
});
it("answers 404 for a direct request to the 404 page", () => {
  expect(proxy(req("/fr/introuvable")).status).toBe(404);
});
it("keeps next-intl's rewrite of a translated page", () => {
  const res = proxy(req("/en/talks"));
  expect(res.status).toBe(200);
  expect(res.headers.get("x-middleware-rewrite")).toMatch(/\/en\/conferences$/);
});
it("keeps next-intl's redirects", () => {
  const res = proxy(req("/en/conferences"));
  expect(res.status).toBe(307);
  expect(res.headers.get("location")).toMatch(/\/en\/talks$/);
});
it("lets a known page through", () =>
  expect(proxy(req("/fr/photo")).status).toBe(200));
```

If next-intl's middleware cannot run under Vitest, drop this file, say so in the PR notes and rely on the BDD scenarios of Task 3.

- [ ] **Step 6: Run them to see them fail**

Run: `pnpm test proxy.test.ts`
Expected: FAIL on the three 404 cases.

- [ ] **Step 7: Implement `proxy.ts`**

Call the next-intl middleware; return its response if it has a `location` header. Otherwise take the internal path from `x-middleware-rewrite` (or `request.url` when absent), split off the locale, and if `!isKnownPath(rest)` return `NextResponse.rewrite(new URL(`/${locale}${NOT_FOUND_PATHNAME}`, request.url), { status: 404 })`. Keep the `NEXT_LOCALE` cookie next-intl may have set (copy its `set-cookie` header onto the rewrite). Keep the matcher and its comment.

- [ ] **Step 8: Create `app/[locale]/introuvable/page.tsx`**

`resolveLocale(params)` first; `generateMetadata` returns `{ title: t("title"), robots: { index: false } }` from namespace `NotFoundPage`; the page renders the existing `app/[locale]/not-found.tsx` component (import its default export), so the two never drift.

- [ ] **Step 9: Run the unit tests**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add lib/known-path.ts lib/known-path.test.ts proxy.ts proxy.test.ts "app/[locale]/introuvable/page.tsx"
git commit -m "fix(not-found): serve a prerendered 404 page through the proxy / servir une 404 prérendue via le proxy"
```

---

### Task 3: Prove the 404 without JavaScript, `dynamicParams` and the global 404

**Files:**

- Modify: `features/not-found.feature`, `features/locale-detection.feature`, `features/seo.feature` (share image outline), `features/steps/seo.steps.ts` (or a new `features/steps/raw-html.steps.ts`), `app/[locale]/layout.tsx`, `app/not-found.tsx`

**Interfaces:**

- Consumes: `proxy` and `/{locale}/introuvable` from Task 2.

- [ ] **Step 1: Write the failing scenarios**

In `features/not-found.feature`:

```gherkin
Scenario Outline: The 404 page is complete without JavaScript
  When I fetch the raw HTML of "<path>"
  Then the raw response status is 404
  And the raw HTML has the language "<lang>"
  And the raw HTML has the main heading "<heading>"
  And the raw HTML has the title "<heading> · Julien Gaudet"

  Examples:
    | path                 | heading          | lang |
    | /fr/nope             | Page introuvable | fr   |
    | /en/nope             | Page not found   | en   |
    | /fr/projets/anything | Page introuvable | fr   |
    | /en/talks/anything   | Page not found   | en   |

Scenario: The 404 page itself is not indexed
  When I fetch the raw HTML of "/fr/introuvable"
  Then the raw response status is 404
  And the raw HTML has the robots meta "noindex"

Scenario: A dotted URL gets the static 404
  When I fetch the raw HTML of "/wp-login.php"
  Then the raw response status is 404
  And the raw HTML has the main heading "Page introuvable"
  And the raw HTML has the title "Page introuvable"
```

The steps use `request.get(path, { maxRedirects: 0 })`, keep status and body, and match `<html … lang="…">`, `<h1…>…</h1>`, `<title>…</title>` and `<meta name="robots" content="…noindex…">` in the text (the title check is an exact match of the `<title>` content).

In `features/locale-detection.feature`:

```gherkin
Scenario Outline: A French URL in English is redirected to the French one
  When I open "<path>"
  Then the URL path is "<target>"

  Examples:
    | path        | target             |
    | /fr/talks   | /fr/conferences    |
    | /fr/talks/x | /fr/conferences/x  |
```

In `features/seo.feature`, extend « Every page has a share image » to all 14 pages (7 per language, including `/fr/photo`, `/en/photo`, `/fr/mentions-legales`).

- [ ] **Step 2: Run them to see which fail**

Run: `pnpm build:e2e && pnpm test:e2e features/not-found.feature features/locale-detection.feature features/seo.feature`
Expected: the dotted URL scenario fails (rendered on demand, no title); the others pass thanks to Task 2. If a `/fr/talks` row fails, check what next-intl really does and fix the expectation with Julien rather than the code.

- [ ] **Step 3: Add `export const dynamicParams = false;` to `app/[locale]/layout.tsx`**

With a one-line comment: only the locales from `generateStaticParams` exist; anything else is the static root 404.

- [ ] **Step 4: Rewrite `app/not-found.tsx`**

Import `messages/fr.json`; `export const metadata = { title: messages.NotFoundPage.title }`; render `title` and `placeholder` from it, `lang="fr"`. Comment: requests without a locale have no language to read, so French, the default, is used.

- [ ] **Step 5: Run the whole suite**

Run: `pnpm lint && pnpm typecheck && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e`
Expected: all green; `check:static` still lists every page.

- [ ] **Step 6: Commit**

```bash
git add features "app/[locale]/layout.tsx" app/not-found.tsx
git commit -m "test(not-found): check the 404 without JavaScript and close lot 1 items / vérifier la 404 sans JavaScript et solder le lot 1"
```

---

### Task 4: Documentation

**Files:**

- Modify: `docs/features/i18n-routing.md`, `CLAUDE.md` (Structure: one line for `proxy.ts` and `lib/known-path.ts`), local `julien-gaudet - Document de conception.md` (tick the lot 1 items and the « 404 complète sans JavaScript » line; not committed)

- [ ] **Step 1: Update `docs/features/i18n-routing.md`**

Replace « Limite connue : la 404 dépend de JavaScript » with a « Page 404 » section: the proxy rewrite and why (the shell of Next 16.4 and 16.5), `isKnownPath` and what to do when adding a non-page route without an extension, `dynamicParams = false` and the static root 404 for dotted URLs. Add a short « Redirections » paragraph: 307 kept, because the root redirect depends on the browser language and must stay temporary, and the gain of 308 on the others is negligible. Add `/fr/talks` → `/fr/conferences` to the special cases list.

- [ ] **Step 2: Check formatting**

Run: `pnpm format:check`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add docs/features/i18n-routing.md CLAUDE.md
git commit -m "docs(i18n): document the 404 rewrite and the 307 redirects / documenter la réécriture 404 et les redirections 307"
```

---

### Task 5: Pull request and Vercel check

- [ ] **Step 1: Push and open the PR** (title `fix: serve a complete 404 and close lot 1 leftovers / servir une 404 complète et solder le lot 1`, bilingual body per CLAUDE.md).
- [ ] **Step 2: On the Vercel preview**, run `curl -s -o /dev/null -w "%{http_code}" <preview>/fr/nope` (expect `404`) and `curl -s <preview>/en/nope | grep -o '<h1[^>]*>[^<]*</h1>'` (expect `Page not found`), then `PLAYWRIGHT_BASE_URL=<preview> pnpm test:e2e`.
- [ ] **Step 3:** If Vercel does not keep the 404 status or serves the shell, stop and report to Julien before merging (spec).
