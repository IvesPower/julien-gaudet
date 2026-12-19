# Contact Form Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the mailto button of the home contact block with the mockup's contact form, sent by a Server Action through Resend, working with and without JavaScript.

**Architecture:** Pure logic (validation, anti-spam, email building) lives in `lib/contact.ts` and is unit-tested with an injected sender. `lib/contact-sender.ts` builds the real Resend sender or a test-only dry-run sender from environment variables. A thin Server Action (`app/[locale]/actions.ts`) wires both. A client component (`components/home/contact-form.tsx`) renders the form: before hydration it posts natively through `useActionState`; once hydrated, `onSubmit` validates locally and calls the action itself so it can catch a rejected call (firewall 429, network).

**Tech Stack:** Next.js 16.4 App Router, React 19.3 (`useActionState`, `useTransition`), Zod 4, next-intl 4, `resend` SDK, Vitest, Playwright BDD + axe.

**Spec:** [docs/superpowers/specs/2026-12-13-contact-form-design.md](../specs/2026-12-13-contact-form-design.md) (French). Read it before starting.

## Global Constraints

- TypeScript strict, no `any`. Code, comments, logs and the email template in English; site copy in French and English (`messages/*.json`, MDX).
- CSS Modules using only the tokens of `app/tokens.css` (`lib/css-colors.test.ts` fails on any other colour). Errors use `--color-accent` (spec decision 6), never a new colour.
- The home page stays prerendered: no `searchParams`, `headers()` or `cookies()` read while rendering it (`pnpm check:static`).
- Topics, in this order: `talk` (« Une conférence » / “A talk”), `project` (« Un projet » / “A project”), `question` (« Une question » / “A question”). Default: `question`. No photo shoot.
- Limits: name 1–100 chars, valid email (≤ 254), message 10–5,000 chars, all trimmed. Minimum delay: 3,000 ms.
- Environment: `RESEND_API_KEY`, `CONTACT_FROM`, `CONTACT_TO`; test only: `CONTACT_DRY_RUN=1`, ignored when `VERCEL_ENV=production`. No address or key in the repo.
- Never log the visitor's name, email or message.
- Commits: `type(scope): English / français`, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A name containing line breaks or many spaces: the email subject stays on one line (`buildEmail` test, Task 1).
2. A message made only of spaces: “required” error, nothing sent (`handleContact` test, Task 1).
3. A server-side send failure with JavaScript on: the visitor sees the error and keeps every typed character (BDD with the dry-run failure trigger, Task 3).
4. An unknown, empty or wrong-language topic parameter (`/fr?sujet=photo`, `/fr?sujet=`, `/en?sujet=projet`): ignored, `question` stays selected (`topicFromSearch` tests, Task 1).
5. A double click on “Envoyer”: one request only. The button is `disabled` while pending (BDD checks the disabled state with a slowed dry run, Task 3).

---

### Task 1: Contact logic

**Files:**

- Create: `lib/contact.ts`, `lib/contact.test.ts`

**Interfaces:**

- Produces:
  ```ts
  export const TOPICS = ["talk", "project", "question"] as const;
  export type Topic = (typeof TOPICS)[number];
  export const DEFAULT_TOPIC: Topic = "question";
  export const MIN_ELAPSED_MS = 3000;
  export type ContactField = "topic" | "name" | "email" | "message";
  export type ContactErrorCode =
    "required" | "invalid" | "tooShort" | "tooLong";
  export type ContactErrors = Partial<Record<ContactField, ContactErrorCode>>;
  export type ContactValues = Record<ContactField, string>;
  export type ContactState =
    | { status: "idle" }
    | { status: "sent" }
    | { status: "invalid"; values: ContactValues; errors: ContactErrors }
    | { status: "tooFast" | "unavailable"; values: ContactValues };
  export type OutgoingEmail = {
    replyTo: string;
    subject: string;
    text: string;
  };
  export type SendEmail = (email: OutgoingEmail) => Promise<void>; // rejects on failure
  export function valuesFromForm(form: FormData): ContactValues;
  export function validateContact(values: ContactValues): ContactErrors; // {} when valid
  export function topicFromSearch(
    search: string,
    locale: AppLocale,
  ): Topic | null;
  export function buildEmail(message: {
    topic: Topic;
    name: string;
    email: string;
    message: string;
    locale: AppLocale;
  }): OutgoingEmail;
  export async function handleContact(
    form: FormData,
    send: SendEmail,
  ): Promise<ContactState>;
  ```
- Form field names (used by Task 3): `topic`, `name`, `email`, `message`, `locale`, honeypot `website`, delay `elapsed` (milliseconds as a decimal string, empty without JavaScript).

- [ ] **Step 1: Write the failing tests in `lib/contact.test.ts`**

  - `validateContact`: valid values → `{}`; `name: "   "` → `{ name: "required" }`; 101-char name → `tooLong`; `email: "julien@"` → `{ email: "invalid" }`; `email: ""` → `required`; `message: "  court  "` (5 chars trimmed) → `tooShort`; 5,001 chars → `tooLong`; `message: "          "` → `required`; `topic: "photo"` → `{ topic: "invalid" }`.
  - `topicFromSearch`: `("?sujet=conference", "fr")` → `"talk"`; `("?sujet=projet", "fr")` → `"project"`; `("?topic=talk", "en")` → `"talk"`; `("?sujet=photo", "fr")`, `("?sujet=", "fr")`, `("?sujet=projet", "en")`, `("", "fr")` → `null`.
  - `buildEmail({ topic: "talk", name: "Ada\n  Lovelace", email: "ada@example.com", message: "Hello <b>Julien</b>", locale: "fr" })` → `replyTo: "ada@example.com"`, `subject: "[Site] A talk — Ada Lovelace"`, `text` equal to:
    ```
    Topic: A talk
    Name: Ada Lovelace
    Email: ada@example.com
    Page language: fr

    Hello <b>Julien</b>
    ```
  - `handleContact` with a `vi.fn()` sender and a `FormData` helper:
    - honeypot `website: "x"` → `{ status: "sent" }`, sender not called;
    - `elapsed: "1200"` → `status: "tooFast"` with the values, sender not called;
    - `elapsed: "abc"` → `tooFast`;
    - `elapsed: ""` (no JavaScript) and valid → sender called once, `{ status: "sent" }`;
    - invalid email → `status: "invalid"`, `errors.email === "invalid"`, values echoed;
    - sender rejects → `status: "unavailable"` with values, and `console.error` called with a string that does not contain the visitor's name, email or message (spy on it);
    - `locale` other than `fr`/`en` → treated as `fr`.

- [ ] **Step 2: Run them and see them fail**

  Run: `pnpm test lib/contact.test.ts`
  Expected: FAIL, module `./contact` not found.

- [ ] **Step 3: Implement `lib/contact.ts`**

  One Zod schema built from the limits in Global Constraints, using `.trim()`. `validateContact` maps the first issue per field to a code: empty after trim → `required`, below min → `tooShort`, above max → `tooLong`, email format or unknown topic → `invalid`. URL parameters: `fr` reads `sujet` with `conference | projet | question`, `en` reads `topic` with `talk | project | question`. English topic labels for the email: `A talk`, `A project`, `A question`. In `buildEmail`, collapse every whitespace run in the name to one space. `handleContact` order: honeypot, delay (only when `elapsed` is non-empty; non-numeric or `< MIN_ELAPSED_MS` → `tooFast`), validation, send (catch → log `contact: email not sent (<error.message>)` → `unavailable`).

- [ ] **Step 4: Run the tests and see them pass**

  Run: `pnpm test lib/contact.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**

  ```bash
  git add lib/contact.ts lib/contact.test.ts
  git commit -m "feat(contact): validate and build contact messages / valider et construire les messages de contact"
  ```

### Task 2: Sender and Server Action

**Files:**

- Create: `lib/contact-sender.ts`, `lib/contact-sender.test.ts`, `app/[locale]/actions.ts`
- Modify: `package.json`, `pnpm-lock.yaml` (dependency `resend`, pinned exact like the other runtime dependencies)

**Interfaces:**

- Consumes: `SendEmail`, `OutgoingEmail`, `ContactState`, `handleContact` (Task 1).
- Produces:

  ```ts
  // lib/contact-sender.ts
  export function createSender(
    env?: Readonly<Record<string, string | undefined>>,
  ): SendEmail; // default process.env
  export const DRY_RUN_FAIL = "[dry-run-fail]";
  export const DRY_RUN_SLOW = "[dry-run-slow]";
  // app/[locale]/actions.ts ("use server")
  export async function sendContact(
    previous: ContactState,
    form: FormData,
  ): Promise<ContactState>;
  ```

- [ ] **Step 1: Write the failing tests in `lib/contact-sender.test.ts`**

  Mock `resend` with `vi.mock`.
  - Configured env → `emails.send` called with `{ from: CONTACT_FROM, to: CONTACT_TO, replyTo, subject, text }` and the `Resend` constructor with `RESEND_API_KEY`.
  - Resend returns `{ data: null, error: { name: "rate_limit_exceeded", message: "…" } }` → the sender rejects with a message containing `rate_limit_exceeded`.
  - A missing variable → the sender rejects with `Contact form is not configured: missing CONTACT_TO` (names every missing variable). Resend is not called.
  - `CONTACT_DRY_RUN=1` without any Resend variable → resolves, Resend not called. Text containing `DRY_RUN_FAIL` → rejects. Text containing `DRY_RUN_SLOW` → resolves after about 2 s (use fake timers).
  - `CONTACT_DRY_RUN=1` with `VERCEL_ENV=production` and no Resend variables → rejects with the “not configured” error.

- [ ] **Step 2: Run them and see them fail**

  Run: `pnpm test lib/contact-sender.test.ts`
  Expected: FAIL, module not found.

- [ ] **Step 3: Install `resend` and implement `createSender`**

  Run: `pnpm add resend --save-exact`. The dry-run sender logs `contact: dry run, email not sent` and nothing else.

- [ ] **Step 4: Run the tests and see them pass**

  Run: `pnpm test lib/contact-sender.test.ts`
  Expected: PASS.

- [ ] **Step 5: Write `app/[locale]/actions.ts`**

  `"use server"`, `sendContact` returns `handleContact(form, createSender())` and ignores `previous`.

- [ ] **Step 6: Check types and lint**

  Run: `pnpm typecheck && pnpm lint`
  Expected: no error, no warning.

- [ ] **Step 7: Commit**

  ```bash
  git add lib/contact-sender.ts lib/contact-sender.test.ts "app/[locale]/actions.ts" package.json pnpm-lock.yaml
  git commit -m "feat(contact): send contact messages through Resend / envoyer les messages de contact par Resend"
  ```

### Task 3: The form on the home page

**Files:**

- Create: `components/home/contact-form.tsx`, `components/home/contact-form.module.css`, `features/contact.feature`, `features/steps/contact.steps.ts`
- Modify: `components/home/contact-block.tsx` (the `.side` column renders `<ContactForm locale={locale} />` instead of the mailto link; it now takes `locale`), `components/home/contact-block.module.css` (drop `.email`), `app/[locale]/page.tsx` (pass `locale`), `messages/fr.json`, `messages/en.json`, `features/home.feature` (“Ways to reach Julien” no longer expects the mailto link), `playwright.config.ts`

**Interfaces:**

- Consumes: Task 1 types, `topicFromSearch`, `validateContact`, `valuesFromForm`, `TOPICS`, `DEFAULT_TOPIC`; `sendContact` (Task 2); `DRY_RUN_FAIL`, `DRY_RUN_SLOW` (Task 2) in the BDD scenarios.
- Produces: `export function ContactForm({ locale }: { locale: AppLocale }): JSX.Element` (`"use client"`).

**Behaviour to build (`contact-form.tsx`):**

- `const [serverState, formAction] = useActionState(sendContact, { status: "idle" }, `/${locale}#contact`)` (third argument: permalink, so a no-JavaScript post comes back on the contact block). `<form action={formAction} noValidate onSubmit={…}>`.
- Local `clientState` (`useState<ContactState | null>`), `useTransition` for `pending`. Shown state: `clientState ?? serverState`.
- `onSubmit` (hydrated only): `preventDefault()`, read `FormData`, set `elapsed` to `Math.round(performance.now() - readyAt)`. Run `validateContact`: if there are errors, show them without calling the server. Otherwise `startTransition` → `await sendContact(state, form)`. If the call rejects, show `{ status: "unavailable", values }`.
- `readyAt` and the topic from the URL are set in one `useEffect` on mount (`topicFromSearch(location.search, locale)`).
- Topic radios are controlled (`checked`/`onChange`), so their server-rendered `checked` works without JavaScript. Text inputs are uncontrolled with `defaultValue` from `state.values`. The form element has a `key` that changes on “Écrire un autre message”, which empties it.
- Each field: visible `<label>`, `required`, `aria-invalid` when in error, `aria-describedby` → `<p id="contact-<field>-error">` in `--color-accent`, preceded by an `aria-hidden` “!” icon. After a JavaScript submit with errors, focus the first field in error. The topic radios sit in a `fieldset` with a `legend`.
- General error (`tooFast`, `unavailable`): `<p role="alert">` above the button.
- Button: `disabled={pending}`, label switches to the sending text, accent glass dimmed (`opacity` only).
- Sent: the mockup's tick, title and body in a `role="status"` block with `tabIndex={-1}`, focused when it appears; then “Écrire un autre message” as `<a href={`/${locale}#contact`}>`, which reloads and works without JavaScript. If oxlint flags the plain `<a>`, disable that rule on the line with a comment saying the full reload is intended.
- Honeypot: the mockup's wrapper (`aria-hidden="true"`, off-screen), `<input name="website" tabIndex={-1} autoComplete="off">`. Hidden inputs: `locale`, `elapsed` (empty in the HTML).
- Look: read the mockup's `.field`, `.choice` and `.stack-sm` rules and the form markup in the canvas artboard `project/Main.dc.html` (claude-artifacts `read_file`, slug `c36ac5d0-8534-4fb3-b914-eac1ba627802`). Translate them into the existing tokens: field at rest `--color-bg`, focused `--color-white`, chips as `glass` with checked chip `glassAccent`. Radios are visually hidden, but keyboard focus stays visible on the chip. Name and email sit side by side above 560 px of form width, stacked below.

**Messages** (`HomePage` key; remove `contactEmail`; FR / EN):

| Key                                                         | FR                                                                                                                     | EN                                                                                                                      |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `contactNote`                                               | Ton message m’arrive par e-mail, rien n’est stocké sur le site.                                                        | Your message reaches me by email; nothing is stored on the site.                                                        |
| `contactTopicLegend`                                        | De quoi veux-tu parler ?                                                                                               | What do you want to talk about?                                                                                         |
| `contactTopics.talk` / `.project` / `.question`             | Une conférence / Un projet / Une question                                                                              | A talk / A project / A question                                                                                         |
| `contactName` / `contactEmailLabel` / `contactMessage`      | Nom / E-mail / Message                                                                                                 | Name / Email / Message                                                                                                  |
| `contactHoneypot`                                           | Ne pas remplir ce champ                                                                                                | Leave this field empty                                                                                                  |
| `contactSubmit` / `contactSending`                          | Envoyer / Envoi…                                                                                                       | Send / Sending…                                                                                                         |
| `contactSentTitle`                                          | Merci, message envoyé !                                                                                                | Thanks, message sent!                                                                                                   |
| `contactSentBody`                                           | Je te réponds au plus vite.                                                                                            | I’ll get back to you soon.                                                                                              |
| `contactAnother`                                            | Écrire un autre message                                                                                                | Write another message                                                                                                   |
| `contactErrors.name.required` / `.tooLong`                  | Indique ton nom. / Ton nom doit faire au plus 100 caractères.                                                          | Please enter your name. / Your name can be at most 100 characters.                                                      |
| `contactErrors.email.required` / `.invalid`                 | Indique ton e-mail. / Cet e-mail n’a pas l’air valide.                                                                 | Please enter your email. / This email doesn’t look valid.                                                               |
| `contactErrors.message.required` / `.tooShort` / `.tooLong` | Écris ton message. / Ton message doit faire au moins 10 caractères. / Ton message doit faire au plus 5 000 caractères. | Please write your message. / Your message needs at least 10 characters. / Your message can be at most 5,000 characters. |
| `contactErrors.topic.invalid`                               | Choisis un sujet.                                                                                                      | Please choose a topic.                                                                                                  |
| `contactTooFast`                                            | Ton message est parti un peu vite. Vérifie-le, puis renvoie-le.                                                        | Your message went out a little fast. Check it, then send it again.                                                      |
| `contactUnavailable`                                        | Le message n’est pas parti. Réessaie dans quelques minutes, ou écris-moi sur LinkedIn.                                 | Your message wasn’t sent. Try again in a few minutes, or reach me on LinkedIn.                                          |

The “Envoyer →” arrow is an `aria-hidden` span next to the text, as in the current block.

**Playwright:** `webServer.env: { ...process.env, CONTACT_DRY_RUN: "1" }`. Scenarios that submit to the server are tagged `@mail-dry-run` and skipped against a deployed site: `grepInvert` becomes `/@fixture-feed|@mail-dry-run/` when `PLAYWRIGHT_BASE_URL` is set.

- [ ] **Step 1: Write `features/contact.feature` and its steps**

  New steps in `features/steps/contact.steps.ts`, scoped to the `#contact` section:
  - `Given the clock is controlled` → `page.clock.install()`, before opening the page;
  - `When I take my time` → `page.clock.fastForward(5000)`;
  - `When I choose the topic {string}`;
  - `When I fill in {string} with {string}`;
  - `When I click the button {string}`;
  - `Then the topic {string} is selected`;
  - `Then I see {string}`;
  - `Then the field {string} shows the error {string}` → `toHaveAccessibleDescription` contains the text;
  - `Then the field {string} is focused`;
  - `Then the field {string} contains {string}`;
  - `Then the field {string} is empty`;
  - `Then the button {string} is disabled`;
  - `Then without JavaScript, sending from {string} shows {string}` → new context with `javaScriptEnabled: false`, fill every field, submit, expect the text visible and the URL hash `#contact`.

  Scenarios:
  - `@mail-dry-run` send a message in FR (`/fr`) and in EN (`/en`): clock controlled, fill the fields, take my time, click “Envoyer” / “Send” → “Merci, message envoyé !” / “Thanks, message sent!”, then axe.
  - Empty name → “Indique ton nom.”, name field focused, axe.
  - `@mail-dry-run` too fast: clock controlled, fill, click without taking time → “Ton message est parti un peu vite…”, message field still contains the text.
  - `@mail-dry-run` server failure: message containing `[dry-run-fail]` → “Le message n’est pas parti…”, every field keeps its text (Review Focus 3).
  - `@mail-dry-run` while sending: message containing `[dry-run-slow]` → button “Envoi…” is disabled (Review Focus 5).
  - `@mail-dry-run` without JavaScript: `/fr` shows “Merci, message envoyé !”.
  - `/fr?sujet=conference#contact` → “Une conférence” selected; `/fr` → “Une question” selected.
  - Keyboard: focus “Une question”, press `ArrowLeft` → “Un projet” selected.
  - `@mail-dry-run` “Écrire un autre message” → the name field is empty.
  - At 390 pixels: the empty form has no accessibility violations.

- [ ] **Step 2: Run them and see them fail**

  Run: `pnpm build:e2e && pnpm test:e2e features/contact.feature`
  Expected: FAIL, no form in `#contact`.

- [ ] **Step 3: Build the form, wire it in the block, add the messages, update `home.feature` and `playwright.config.ts`**

- [ ] **Step 4: Run the checks**

  Run: `pnpm lint && pnpm typecheck && pnpm test && pnpm build:e2e && pnpm check:static && pnpm test:e2e`
  Expected: all pass. `check:static` still lists `/fr` and `/en` as prerendered.

- [ ] **Step 5: Compare with the mockup**

  Screenshots of `/fr` and `/en` `#contact` at 1,440 and 390 px against the Accueil artboards. Also capture the states the mockup does not draw (field in error, general error, sending), for Julien to validate in the PR. Save them under `test-results/` (not committed).

- [ ] **Step 6: Commit**

  ```bash
  git add components/home "app/[locale]/page.tsx" messages features playwright.config.ts
  git commit -m "feat(contact): add the contact form to the home page / ajouter le formulaire de contact à l'accueil"
  ```

### Task 4: Personal data in the legal notice

**Files:**

- Modify: `content/mentions-legales.fr.mdx`, `content/mentions-legales.en.mdx`, `features/legal.feature`

- [ ] **Step 1: Extend `features/legal.feature`**

  Add to the outline: `And the page contains "<data>"` and `And the page contains "Resend"`, with `data` = `Données personnelles` / `Personal data`.

- [ ] **Step 2: Run it and see it fail**

  Run: `pnpm build:e2e && pnpm test:e2e features/legal.feature`
  Expected: FAIL on “Données personnelles”.

- [ ] **Step 3: Write the section**

  Add a `## Données personnelles` / `## Personal data` section before “Cookies”, from the mockup's `project/Mentions.dc.html` (same canvas) and the spec's “Mentions légales” section. Cover:
  - what is collected (name, email, topic, message) and why (only to answer);
  - nothing sold or passed on for other purposes;
  - Resend (Resend, Inc., United States) as the sending provider, which keeps the data 30 days;
  - storage in Julien's mailbox, at most 3 years after the last exchange, then deletion;
  - GDPR rights through `props.email`, and the CNIL (cnil.fr).

  Tutoiement in French, like the rest of the site.

- [ ] **Step 4: Run it and see it pass**

  Run: `pnpm build:e2e && pnpm test:e2e features/legal.feature`
  Expected: PASS.

- [ ] **Step 5: Commit**

  ```bash
  git add content/mentions-legales.fr.mdx content/mentions-legales.en.mdx features/legal.feature
  git commit -m "docs(legal): describe the contact form's personal data / décrire les données personnelles du formulaire"
  ```

### Task 5: Documentation

**Files:**

- Create: `docs/features/contact.md`
- Modify: `docs/features/home.md` (“Bloc contact” section), `CLAUDE.md` (“Commandes”: `CONTACT_DRY_RUN` next to `PODCAST_FEED_FILE`; “Structure”: `app/[locale]/actions.ts`, `lib/contact.ts`)
- Local only, not committed: `julien-gaudet - Document de conception.md` roadmap (tick “Formulaire, Server Action, Resend, anti-spam” for lot 5, add a line noting that the UI integration lot is done)

- [ ] **Step 1: Write `docs/features/contact.md`**, in French like the other feature docs. Cover:
  - the path of a message (form, `sendContact`, `handleContact`, Resend);
  - the variables (`RESEND_API_KEY`, `CONTACT_FROM`, `CONTACT_TO`, `CONTACT_DRY_RUN` and its two triggers);
  - the exact Vercel firewall rule: name `contact-form`; if `POST` and path equals `/fr` or `/en` and header `next-action` exists; then rate limit, fixed window 10 min, 5 requests, key IP, action deny (429);
  - switching to `contact@` (change `CONTACT_FROM` and `CONTACT_TO` once the domain is verified in Resend);
  - what to do if spam gets through (Turnstile, see the spec).

- [ ] **Step 2: Update `home.md` and `CLAUDE.md`, and the local roadmap**

- [ ] **Step 3: Check the formatting**

  Run: `pnpm format:check`
  Expected: pass.

- [ ] **Step 4: Commit**

  ```bash
  git add docs/features/contact.md docs/features/home.md CLAUDE.md
  git commit -m "docs(contact): document the contact form and its firewall rule / documenter le formulaire et sa règle de pare-feu"
  ```

## Notes

- **Deviation from the spec:** a firewall refusal (429) cannot be told apart from another rejected call in the browser, because Next.js reports both as the same error. Both show `contactUnavailable` (“…Réessaie dans quelques minutes…”) instead of a dedicated “Trop de messages” text.
- **Before merging (Julien):** create the Resend account and key; add the three variables to Vercel (Production and Preview); create the firewall rule from `docs/features/contact.md`; send a real message from the preview.
