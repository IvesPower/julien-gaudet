# Lot 4 — Conférences et Pizza Ananar : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** remplacer les squelettes `/conferences` et `/podcast` par leur contenu : un bloc par talk avec toutes ses sessions (ancre par talk et par session), et une page podcast dont les 6 derniers épisodes viennent du flux RSS. Les deux pages sont régénérées une fois par jour, sans design.

**Architecture :** les schémas Zod (`lib/schemas.ts`) décrivent `content/conferences.json`, `content/podcast.json` et `content/conference-photos.json`. La logique pure vit dans des modules testés par Vitest : `lib/talks.ts` (dates, à venir / passé, tri), `lib/podcast-feed.ts` (lecture du RSS) et `lib/structured-data.ts` (JSON-LD). Les chargeurs `getTalks` et `getPodcast` de `lib/content.ts` assemblent le tout. Les pages restent des Server Components prérendus, avec `export const revalidate = 86400`. Le pipeline photo du lot 3 (`lib/photos/sync.ts`) gagne une notion de collection.

**Tech stack :** l'existant (Next.js 16.4.6, next-intl 4.15, Zod 4.6.7, Vitest 5, playwright-bdd 9, sharp, exifr), plus `fast-xml-parser` en `dependencies` (le RSS est lu au rendu). Version 5.12.1, vérifiée sur npm le 28 novembre 2026 : la revérifier avec `npm view fast-xml-parser version` avant `pnpm add`, et l'épingler sans `^`.

**Spec :** [docs/superpowers/specs/2026-11-28-lot-4-conferences-podcast-design.md](../specs/2026-11-28-lot-4-conferences-podcast-design.md). Elle fait foi pour le contenu de départ (tableaux des sessions, URL, crédits) : ce plan ne le recopie pas. Brief local, non versionné : `julien-gaudet - Document de conception.md`.

## Global Constraints

- TypeScript strict, aucun `any`. Le code, les commentaires, les noms de tests, les scénarios Gherkin et les messages d'erreur sont en anglais. Les textes du site sont en FR et en EN, dans `content/` ou `messages/*.json`, jamais en dur.
- Aucun style : pas de CSS, pas de tokens, pas de `className` nouveau. Aucun Client Component nouveau, aucun sélecteur de session.
- ISR : `export const revalidate = 86400` (un littéral, Next.js l'analyse statiquement) sur `app/[locale]/conferences/page.tsx` et `app/[locale]/podcast/page.tsx` uniquement. Doc lue : `node_modules/next/dist/docs/01-app/02-guides/incremental-static-regeneration.md`. Une erreur pendant une régénération garde la dernière version servie.
- « Aujourd'hui » se calcule en heure de Paris (`Europe/Paris`). Une session est à venir tant que son jour, ou la fin de son mois ou de son année quand le jour manque, n'est pas passé.
- Les tests ne touchent jamais le réseau. `PODCAST_FEED_FILE=<chemin>` remplace l'URL du flux par un fichier local, en CI et pour `pnpm test:e2e`.
- Le flux réel est `https://anchor.fm/s/104d95800/podcast/rss`. La page affiche les **6** épisodes les plus récents et un extrait d'environ **160** caractères.
- Le schéma `Photo` et le traitement des fichiers ne changent pas pour la galerie : `pnpm photos:meta <dossier>` sans option produit exactement le même résultat qu'avant.
- Les originaux des photos de talks (`~/Desktop/*.jpeg`, 18 fichiers) ne sont ni déplacés ni modifiés : on les copie dans un dossier temporaire du scratchpad.
- Toutes les pages sous `app/[locale]/` restent prérendues : `pnpm build && pnpm check:static` passe.
- Commits Conventional Commits `type(portée): English / français`, terminés par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, sur la branche `feat/talks-podcast`, où la spec est déjà commitée.
- Avant chaque commit : `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test`.

## Review Focus

- **Talk du jour** : une session datée `2026-11-26T19:00` reste « à venir » jusqu'à 23 h 59 le 26 à Paris, et devient « passée » à 0 h 30 le 27 à Paris, alors qu'il est encore le 26 en UTC. Testé en Task 3.
- **Session sans jour** (`2025-11`, `2024`) : elle se trie au bon endroit parmi les dates complètes, et elle est passée une fois la période écoulée. Testé en Task 3.
- **Flux RSS bizarre** : durée en secondes (`"8765"`) ou en `MM:SS`, description avec du HTML, des entités (`&#39;`, `&amp;`) et des espaces insécables, ou un épisode sans `itunes:duration`. Le parseur ne plante pas : la durée devient alors facultative et n'est pas affichée. Testé en Task 4.
- **Flux injoignable ou réponse non 200** : `getEpisodes` lève une erreur qui nomme l'URL et le statut, et ne renvoie jamais une liste vide en silence. Testé en Task 4.
- **Ancre en double** : un slug de session égal à un slug de talk, ou à celui d'une autre session, fait échouer le build en nommant le slug. Testé en Task 1.

---

### Task 1: Schémas Zod des talks, du podcast et des crédits photo

**Files:**

- Modify: `lib/schemas.ts`
- Test: `lib/schemas.test.ts`

**Interfaces:**

- Produces (exportés de `lib/schemas.ts`) :
  - `sessionDateSchema` / `SessionDate` : chaîne `^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01])(T([01]\d|2[0-3]):[0-5]\d)?)?)?$`.
  - `talkFormatSchema` : `z.enum(["talk", "keynote", "bof", "meetup", "round-table"])`.
  - `talkLinkSchema` / `TalkLink` : union discriminée sur `kind` : `{ kind: "replay"|"interview"|"slides"|"feedback"|"session-page"|"tickets"|"post"; url: z.url() }` ou `{ kind: "other"; url: z.url(); label: LocalizedText }`.
  - `talkSessionSchema` / `TalkSession` : objet strict `{ slug: kebab-case; event: Text; title?: LocalizedText; format: TalkFormat; date: SessionDate; place: LocalizedText; coSpeakers: string[] (non vides); language?: "fr"|"en"; note?: LocalizedText; links: TalkLink[]; photos?: string[] (ids kebab-case) }`.
  - `talkSchema` / `Talk` : objet strict `{ slug; title: LocalizedText; abstract: LocalizedText; sessions: TalkSession[] (min 1) }`.
  - `talksSchema` : `z.array(talkSchema)` avec un `superRefine` : chaque slug (de talk et de session confondus) est unique dans le fichier. Message : `duplicate slug "<slug>"`.
  - `podcastSchema` / `Podcast` : objet strict `{ feed: z.url(); hosts: string[] (min 1); tagline: LocalizedText; intro: LocalizedText; listen: { platform: "spotify"|"apple-podcasts"|"deezer"|"youtube"; url }[] (min 1); follow: { network: "instagram"|"twitch"|"tiktok"|"letterboxd"|"linktree"; handle: string; url }[] }`.
  - `episodeSchema` / `Episode` : `{ title: string non vide; publishedAt: string ISO (z.iso.datetime()); durationSeconds?: int > 0; excerpt: string; url: z.url() }`.
  - `photoSchema` gagne `creditUrl: z.url().optional()`. `profileSchema` gagne `sessionize: z.url().optional()`.

- [ ] **Step 1: Écrire les tests qui échouent** dans `lib/schemas.test.ts` :
  - `describe("talksSchema")` :
    - un talk avec deux sessions passe ;
    - `date` accepte `"2024"`, `"2025-11"`, `"2026-06-12"` et `"2026-11-26T19:00"`, et refuse `"2026-13"`, `"2026-11-26 19:00"` et `"26/11/2026"` ;
    - un lien `{ kind: "other", url }` sans `label` échoue, un lien `{ kind: "post", url: "not a url" }` échoue ;
    - `sessions: []` échoue ;
    - une session dont le slug vaut celui d'un talk échoue avec un message contenant `duplicate slug "devlille-2026"`. Deux sessions de talks différents avec le même slug échouent aussi ;
    - un champ inconnu (`slides: "…"` au niveau de la session) échoue.
  - `describe("podcastSchema")` : la forme de la spec passe ; `listen: []` échoue ; `network: "x"` échoue.
  - `describe("photoSchema")` : `creditUrl: "https://www.instagram.com/nclsdtrz/"` passe, `creditUrl: "nclsdtrz"` échoue.
  - `profileSchema` accepte `sessionize: "https://sessionize.com/julien-gaudet/"`.

- [ ] **Step 2: Lancer les tests pour vérifier qu'ils échouent**

Run: `pnpm test lib/schemas.test.ts`
Expected: FAIL (`talksSchema` is not exported…)

- [ ] **Step 3: Implémenter les schémas de l'Interface dans `lib/schemas.ts`**, en réutilisant `nonEmpty`, `localizedTextSchema`, `textSchema` et la regex `slug` déjà présents. Les types sont dérivés par `z.infer` et nulle part ailleurs.

- [ ] **Step 4: Lancer les tests pour vérifier qu'ils passent**

Run: `pnpm test lib/schemas.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/schemas.ts lib/schemas.test.ts
git commit -m "feat(content): add talk, podcast and episode schemas / ajouter les schémas des talks, du podcast et des épisodes"
```

---

### Task 2: Collections de photos (galerie, conférences) et crédit en lien

**Files:**

- Modify: `lib/photos/sync.ts`, `scripts/photos-meta.mts`, `lib/content.ts`, `components/photo-figure.tsx`, `features/photo.feature` (si un scénario couvre le crédit)
- Test: `lib/photos/sync.test.ts`, `lib/content.test.ts`

**Interfaces:**

- Consumes : `photoSchema` avec `creditUrl` (Task 1).
- Produces :
  - `lib/photos/collections.ts` (nouveau, imports relatifs `.ts`) : `type PhotoCollection = "gallery" | "conferences"` et `photoCollections: Record<PhotoCollection, { json: string; publicSubdir: string }>`, avec `gallery → { json: "photos.json", publicSubdir: "photos" }` et `conferences → { json: "conference-photos.json", publicSubdir: "conferences" }`.
  - `SyncOptions` gagne `jsonFileName: string`. `syncPhotos` lit et écrit `join(contentDir, jsonFileName)` au lieu de `"photos.json"` en dur. Rien d'autre ne change.
  - CLI : `pnpm photos:meta [--collection gallery|conferences] <dossier>`. La valeur par défaut est `gallery`, et une collection inconnue affiche l'usage et sort en code 1.
  - `lib/content.ts` : `getPhotos(locale, contentDir?, publicDir?)` garde sa signature et lit la galerie. `getConferencePhotos(locale, contentDir?, publicDir?): Promise<Map<string, ResolvedPhoto>>` lit la collection `conferences`, indexée par `id`. Les deux s'appuient sur une fonction interne `loadPhotoCollection(collection, locale, contentDir, publicDir): Promise<ResolvedPhoto[]>`. `src` vaut `/<publicSubdir>/<file>`, et les messages d'erreur nomment le bon fichier JSON et le bon dossier.
  - `ResolvedPhoto` gagne `creditUrl?: string`.
  - `PhotoFigure` : si `creditUrl` est présent, le nom du crédit est un lien `<a href={creditUrl}>`, et le texte reste `t("credit", { name })` (`credit` passe en `t.rich` avec un tag `link`).

- [ ] **Step 1: Écrire les tests qui échouent**
  - `lib/photos/sync.test.ts` : `syncPhotos({ …, jsonFileName: "conference-photos.json" })` dans un dossier temporaire écrit `conference-photos.json`, ne crée pas `photos.json`, et écrit ses JPEG dans le `publicDir` donné. Les tests existants passent `jsonFileName: "photos.json"`.
  - `lib/content.test.ts` :
    - `getConferencePhotos("en", dir, pub)` renvoie une `Map` dont l'entrée `devlille-2026-1` a `src: "/conferences/devlille-2026-1.jpg"` ;
    - un fichier manquant lève une `ContentError` qui contient `public/conferences/` ;
    - `creditUrl` est résolu tel quel.

- [ ] **Step 2: Lancer les tests pour vérifier qu'ils échouent**

Run: `pnpm test lib/photos/sync.test.ts lib/content.test.ts`
Expected: FAIL

- [ ] **Step 3: Implémenter l'Interface.** Messages de `PhotoPage.credit` dans `messages/fr.json` et `messages/en.json` : `"Photo : <link>{name}</link>"` / `"Photo: <link>{name}</link>"`. Quand `creditUrl` manque, le tag `link` rend le nom seul.

- [ ] **Step 4: Lancer les tests pour vérifier qu'ils passent, puis vérifier que la galerie est intacte**

Run: `pnpm test && pnpm photos:meta ~/Desktop/photos && git status --short content public`
Expected: tests PASS. La dernière ligne du script affiche `Everything is up to date.` et `git status` n'affiche rien sous `content/` ni `public/`.

- [ ] **Step 5: Commit**

```bash
git add lib/photos scripts/photos-meta.mts lib/content.ts lib/content.test.ts components/photo-figure.tsx messages
git commit -m "feat(photos): add a conference photo collection and linked credits / ajouter une collection de photos de conférences et des crédits en lien"
```

---

### Task 3: Dates, à venir / passé et tri des talks

**Files:**

- Create: `lib/talks.ts`
- Test: `lib/talks.test.ts`

**Interfaces:**

- Consumes : `SessionDate`, `Talk`, `TalkSession` (Task 1).
- Produces (`lib/talks.ts`, fonctions pures) :
  - `todayInParis(now: Date = new Date()): string` : renvoie `"YYYY-MM-DD"`, via `Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" })`.
  - `sessionLastDay(date: SessionDate): string` : `"2024"` donne `"2024-12-31"`, `"2025-11"` donne `"2025-11-30"` (dernier jour réel du mois, février bissextile compris), `"2026-11-26T19:00"` donne `"2026-11-26"`.
  - `isUpcoming(date: SessionDate, today: string): boolean` : `sessionLastDay(date) >= today`.
  - `compareSessionDates(a: SessionDate, b: SessionDate): number` : ordre décroissant (la plus récente d'abord). Les dates incomplètes sont complétées par leur premier jour avant la comparaison (`"2025-11"` est traité comme `"2025-11-01"`).
  - `orderTalks<T extends { sessions: Array<{ date: SessionDate }> }>(talks: T[], today: string): Array<{ talk: T; upcoming: boolean }>` : chaque talk voit ses sessions triées du plus récent au plus ancien. Un talk est `upcoming` s'il a au moins une session à venir. Les talks à venir passent en premier, puis les passés ; dans chaque groupe, l'ordre suit la date de la session la plus récente, de la plus récente à la plus ancienne.

- [ ] **Step 1: Écrire les tests qui échouent** dans `lib/talks.test.ts` :
  - `todayInParis(new Date("2026-11-26T22:30:00Z"))` vaut `"2026-11-26"` (23 h 30 à Paris). `todayInParis(new Date("2026-11-26T23:30:00Z"))` vaut `"2026-11-27"`. `todayInParis(new Date("2026-06-30T22:30:00Z"))` vaut `"2026-07-01"` (heure d'été).
  - `sessionLastDay("2024-02")` vaut `"2024-02-29"`, `sessionLastDay("2025-02")` vaut `"2025-02-28"`.
  - `isUpcoming("2026-11-26T19:00", "2026-11-26")` est vrai, `isUpcoming("2026-11-26T19:00", "2026-11-27")` est faux, `isUpcoming("2025-11", "2025-11-30")` est vrai, `isUpcoming("2025-11", "2025-12-01")` est faux, `isUpcoming("2026", "2026-12-31")` est vrai.
  - `["2025-11", "2026-06-12", "2024", "2026-01-13T18:30"].sort(compareSessionDates)` donne `["2026-06-12", "2026-01-13T18:30", "2025-11", "2024"]`.
  - `orderTalks` avec aujourd'hui = `"2026-11-20"` et les dates des trois talks de la spec : BMAD (avec Ikivia le 26/11) passe en premier et est `upcoming`. Puis « Concevons-nous… » (dernière session `2026-06-12`), puis Popover (`2024-11`). Avec aujourd'hui = `"2026-11-28"`, BMAD n'est plus `upcoming` mais reste en tête (dernière session `2026-11-26`).

- [ ] **Step 2: Lancer les tests pour vérifier qu'ils échouent**

Run: `pnpm test lib/talks.test.ts`
Expected: FAIL (module not found)

- [ ] **Step 3: Implémenter les fonctions de l'Interface** dans `lib/talks.ts`. Pas de dépendance : de la comparaison de chaînes et `Intl`.

- [ ] **Step 4: Lancer les tests pour vérifier qu'ils passent**

Run: `pnpm test lib/talks.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/talks.ts lib/talks.test.ts
git commit -m "feat(talks): order talks and tell upcoming from past sessions / trier les talks et distinguer sessions à venir et passées"
```

---

### Task 4: Lecture du flux RSS

**Files:**

- Create: `lib/podcast-feed.ts`, `features/fixtures/podcast-feed.xml`
- Modify: `package.json`, `pnpm-lock.yaml` (`fast-xml-parser`)
- Test: `lib/podcast-feed.test.ts`

**Interfaces:**

- Consumes : `episodeSchema` / `Episode` (Task 1).
- Produces (`lib/podcast-feed.ts`) :
  - `parseFeed(xml: string): Episode[]` : un `Episode` par `<item>`, validé par `episodeSchema`, trié par `publishedAt` décroissant. `publishedAt` vient de `pubDate`, converti en ISO. `durationSeconds` vient de `itunes:duration` (`HH:MM:SS`, `MM:SS` ou un nombre de secondes ; absent ou illisible donne `undefined`). `excerpt` vaut `makeExcerpt(description)`. `url` vient de `link`.
  - `makeExcerpt(html: string, max = 160): string` : retire les balises, décode les entités, normalise les espaces (y compris les insécables), puis coupe à `max` caractères au plus, à la fin d'un mot, en ajoutant `…`. Un texte plus court est rendu tel quel, sans `…`.
  - `formatDuration(seconds: number, locale: AppLocale): string` : `8765` donne `"2 h 26"` en FR et `"2 h 26 min"` en EN ; `3000` donne `"50 min"` dans les deux langues. Les secondes sont arrondies à la minute inférieure.
  - `readFeed(feedUrl: string, env: NodeJS.ProcessEnv = process.env): Promise<string>` : si `env.PODCAST_FEED_FILE` est défini, lit ce fichier. Sinon, fait un `fetch(feedUrl)` et lève `Error("Podcast feed <url> answered <status>")` si `!res.ok`.
  - `getEpisodes(feedUrl: string, count = 6, env = process.env): Promise<Episode[]>` : les `count` premiers de `parseFeed(await readFeed(…))`.
- Fixture `features/fixtures/podcast-feed.xml` : un extrait réduit du vrai flux (canal + 8 `<item>` réels : les titres, dates, durées, liens et 2 à 3 phrases de description des 8 épisodes les plus récents), avec un item volontairement dans le désordre et un item dont la durée est en secondes. Pour la récupérer une seule fois : `curl -s https://anchor.fm/s/104d95800/podcast/rss`.

- [ ] **Step 1: Ajouter la dépendance**

Run: `npm view fast-xml-parser version` puis `pnpm add fast-xml-parser@<cette version> --save-exact`
Expected: `package.json` liste `"fast-xml-parser": "<version>"` dans `dependencies`.

- [ ] **Step 2: Écrire les tests qui échouent** dans `lib/podcast-feed.test.ts` :
  - `parseFeed(fixture)` renvoie 8 épisodes, le premier est « Astérix & Obélix : Mission Cléopâtre » publié le `2026-11-11`, avec `durationSeconds` égal à `8765` et une `url` qui commence par `https://podcasters.spotify.com/`. Les dates sont strictement décroissantes.
  - `makeExcerpt("<p>On parle de l&#39;an 2000&nbsp;!</p>")` vaut `"On parle de l'an 2000 !"`. Un texte de 400 caractères donne un extrait de 161 caractères au plus, qui finit par `…` et ne coupe pas un mot.
  - `formatDuration` : les trois cas de l'Interface.
  - Un `<item>` sans `itunes:duration` donne `durationSeconds: undefined`. `itunes:duration` égal à `"12:30"` donne `750`.
  - `readFeed("https://example.test/rss", { PODCAST_FEED_FILE: fixturePath })` renvoie le contenu de la fixture. Avec `vi.stubGlobal("fetch", …)` qui répond 503, `readFeed("https://example.test/rss", {})` est rejeté avec le message `Podcast feed https://example.test/rss answered 503`.

- [ ] **Step 3: Lancer les tests pour vérifier qu'ils échouent**

Run: `pnpm test lib/podcast-feed.test.ts`
Expected: FAIL (module not found)

- [ ] **Step 4: Implémenter l'Interface** avec `XMLParser` de `fast-xml-parser` (`ignoreAttributes: false`, `processEntities: true`). Les `<item>` d'un flux à un seul épisode arrivent comme un objet et pas comme un tableau : les normaliser.

- [ ] **Step 5: Lancer les tests pour vérifier qu'ils passent**

Run: `pnpm test lib/podcast-feed.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml lib/podcast-feed.ts lib/podcast-feed.test.ts features/fixtures/podcast-feed.xml
git commit -m "feat(podcast): read the latest episodes from the RSS feed / lire les derniers épisodes depuis le flux RSS"
```

---

### Task 5: Chargeurs `getTalks` et `getPodcast`, données structurées

**Files:**

- Modify: `lib/content.ts`
- Create: `lib/structured-data.ts`
- Test: `lib/content.test.ts`, `lib/structured-data.test.ts`

**Interfaces:**

- Consumes : `talksSchema`, `podcastSchema` (Task 1), `getConferencePhotos` (Task 2), `orderTalks` et `todayInParis` (Task 3), `getEpisodes` (Task 4).
- Produces :
  - `lib/content.ts` :
    - `ResolvedTalkLink = { kind: TalkLink["kind"]; url: string; label?: ResolvedText }`.
    - `ResolvedTalkSession = { slug; event: ResolvedText; title?: ResolvedText; format; date: SessionDate; place: ResolvedText; coSpeakers: string[]; language?: AppLocale; note?: ResolvedText; links: ResolvedTalkLink[]; photos: ResolvedPhoto[]; upcoming: boolean }`.
    - `ResolvedTalk = { slug; title: ResolvedText; abstract: ResolvedText; sessions: ResolvedTalkSession[]; upcoming: boolean }`.
    - `getTalks(locale, today = todayInParis(), contentDir?, publicDir?): Promise<ResolvedTalk[]>` lit `conferences.json` et l'ordonne avec `orderTalks`. Un id de photo inconnu lève `ContentError("conferences.json", "<i>.sessions.<j>.photos", 'unknown photo "<id>"')`.
    - `ResolvedPodcast = { feed: string; hosts: string[]; tagline: ResolvedText; intro: ResolvedText; listen: Podcast["listen"]; follow: Podcast["follow"]; episodes: Episode[] }`.
    - `getPodcast(locale, contentDir?, env = process.env): Promise<ResolvedPodcast>` lit `podcast.json`, puis `getEpisodes(feed, 6, env)`.
  - `lib/structured-data.ts` (fonctions pures, retour `Record<string, unknown>`) :
    - `talkEventsJsonLd(talks: ResolvedTalk[], pageUrl: string): Record<string, unknown>[]` : un `Event` par session datée au jour près. Les sessions `YYYY` et `YYYY-MM` sont omises. Champs : `name` (titre de la session, sinon du talk), `description` (résumé), `startDate` (`date` telle quelle), `location` `{ "@type": "Place", name: place }`, `performer` (Julien Gaudet puis les co-speakers, en `Person`), `eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode"`, `eventStatus: "https://schema.org/EventScheduled"`, `url: pageUrl + "#" + slug`.
    - `podcastSeriesJsonLd(podcast: ResolvedPodcast, pageUrl: string): Record<string, unknown>` : `PodcastSeries` avec `name: "Pizza Ananar"`, `description` (tagline), `url`, `webFeed`, `author` (les `hosts` en `Person`), `inLanguage: "fr"`, `sameAs` (URL de `listen`).
    - `jsonLdScript(data: unknown): string` : `JSON.stringify(data)` avec `<` remplacé par `<`.

- [ ] **Step 1: Écrire les tests qui échouent**
  - `lib/content.test.ts`, avec un dossier `content/` temporaire (même modèle que les tests existants) :
    - `getTalks("en", "2026-11-20", …)` met BMAD en premier avec `upcoming: true`. La session `amsterdam-2026` porte son propre `title`. Un talk sans traduction `en` renvoie `lang: "fr"` ;
    - un id de photo inconnu lève une `ContentError` contenant `unknown photo "x"` ;
    - `getPodcast("en", dir, { PODCAST_FEED_FILE: fixturePath })` renvoie 6 épisodes.
  - `lib/structured-data.test.ts` :
    - une session `2025-11` ne produit aucun `Event` ;
    - DevLille produit un `Event` dont `startDate` vaut `"2026-06-12"`, `url` se termine par `#devlille-2026`, et `performer` contient « Johnathan Meunier » ;
    - `jsonLdScript({ a: "</script>" })` ne contient pas `</script>`.

- [ ] **Step 2: Lancer les tests pour vérifier qu'ils échouent**

Run: `pnpm test lib/content.test.ts lib/structured-data.test.ts`
Expected: FAIL

- [ ] **Step 3: Implémenter l'Interface.**

- [ ] **Step 4: Lancer les tests pour vérifier qu'ils passent**

Run: `pnpm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/content.ts lib/content.test.ts lib/structured-data.ts lib/structured-data.test.ts
git commit -m "feat(content): load talks and the podcast with their structured data / charger les talks et le podcast avec leurs données structurées"
```

---

### Task 6: Contenu de départ

**Files:**

- Create: `content/conferences.json`, `content/podcast.json`, `content/conference-photos.json`, `public/conferences/*.jpg`
- Modify: `content/profile.json`

**Interfaces:**

- Consumes : les schémas (Task 1) et `pnpm photos:meta --collection conferences` (Task 2).
- Produces : le contenu que lisent les Tasks 7 et 8. Slugs fixés ici et utilisés par les scénarios BDD : talks `concevons-nous-toujours-des-applications-pour-les-humains`, `dont-be-mad-bmad`, `popover-anchor-position-api`. Sessions `axa-summit-seville-2025`, `front-end-and-beers-2026`, `epitech-summit-lille-2026`, `devoxx-france-2026`, `devlille-2026`, `amsterdam-2026`, `ikivia-2026`, `axa-summit-barcelona-2024`.

- [ ] **Step 1: Préparer et traiter les photos**

```bash
mkdir -p "$SCRATCH/talk-photos" && cp ~/Desktop/{amsterdam,barcelone,barcelome,devlille,epitech,seville}*.jpeg "$SCRATCH/talk-photos/"
pnpm photos:meta --collection conferences "$SCRATCH/talk-photos"
```

(`$SCRATCH` : le dossier scratchpad de la session.) Expected : `Added (18)` et `Missing alt text (fill in photos.json)` sur les 18.

- [ ] **Step 2: Renommer les `id`** dans `content/conference-photos.json` en `<slug de session>-<n>` (`devlille-2026-1`…`devlille-2026-6`, `amsterdam-2026-1`…), puis relancer la même commande. Expected : `Renamed (18)`.

- [ ] **Step 3: Écrire les textes des photos.** `alt` FR/EN pour les 18, rédigé par Claude d'après l'image (relire chaque fichier servi). `credit: "Nicolas Detrez"` et `creditUrl: "https://www.instagram.com/nclsdtrz/"` sur les cinq photos professionnelles de DevLille, pas sur la photo prise au téléphone (« A curent future ? »). Les autres crédits restent vides, en attendant la réponse de Julien (question ouverte de la spec).

- [ ] **Step 4: Écrire `content/conferences.json`**, à partir des tableaux « Contenu de départ » de la spec et des données de la maquette (artboards `Conferences` et `Conferences.en` : résumés FR/EN, libellés d'événements, URL de liens). Le résumé du talk 3 (Popover & Anchor position API) est à rédiger en FR et en EN, en deux phrases, à partir de la diapositive de titre et des thèmes du post LinkedIn. Chaque session cite ses photos par id.

- [ ] **Step 5: Écrire `content/podcast.json`** (URL de la maquette et du Linktree, TikTok `@pizza.ananar`, tagline et intro FR de la maquette, EN de `Podcast.en`). Ajouter `"sessionize": "https://sessionize.com/julien-gaudet/"` à `content/profile.json`.

- [ ] **Step 6: Vérifier que le contenu se charge**

Ajouter à `lib/content.test.ts` un test `"loads the real content"` qui appelle `getTalks("fr", "2026-11-28")` et `getConferencePhotos("en")` sur le vrai `content/`, et attend 3 talks, 8 sessions et 18 photos.

Run: `pnpm test`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add content public/conferences lib/content.test.ts
git commit -m "feat(content): add the talks, the podcast and the talk photos / ajouter les talks, le podcast et les photos de talks"
```

---

### Task 7: Page Conférences

**Files:**

- Modify: `app/[locale]/conferences/page.tsx`, `i18n/routing.ts`, `i18n/routing.test.ts`, `docs/features/i18n-routing.md`, `messages/fr.json`, `messages/en.json`
- Delete: `app/[locale]/conferences/[slug]/`
- Create: `components/talk-article.tsx`, `components/talk-session.tsx`, `features/talks.feature`
- Modify: `features/steps/content.steps.ts` (nouveaux steps)

**Interfaces:**

- Consumes : `getTalks`, `getProfile` (Task 5, Task 1), `talkEventsJsonLd`, `jsonLdScript` (Task 5), `getSiteUrl` (`lib/site-url.ts`), `getPathname` (`i18n/navigation`).
- Produces :
  - `TalkArticle({ talk, locale })` : `<article id={talk.slug}>`, avec `<h3>` titre (`lang` via `langAttr`), le résumé, puis une `<ul>` de `TalkSession`.
  - `TalkSession({ session, locale })` : `<li id={session.slug}>`, avec le titre propre éventuel, l'événement, le format, la date (`<time dateTime>`, formatée en `Intl` long, et l'heure si elle est donnée), le lieu, `Solo` ou `Avec A et B` (`Intl.ListFormat`), la langue si elle diffère de la page, la note, les liens (libellé tiré de `TalksPage.links.<kind>`, ou `label` pour `other`) et les photos (`PhotoFigure` avec `priority={false}`).
  - Messages `TalksPage` (FR / EN) : `title`, `heading`, `description`, `intro` (« Sur scène, seul ou à deux. Replays, slides et photos. »), `sessionize` (« Profil Sessionize »), `upcoming` (« À venir » / « Upcoming »), `past` (« Passés » / « Past »), `solo`, `with` (`"Avec {names}"`), `givenIn` (`"En {language}"`), `formats.<format>`, `links.<kind>` (`replay` donne « Voir le replay » / « Watch the replay », `interview` donne « Interview », `feedback` donne « Open Feedback », `session-page` donne « Page de la session », `tickets` donne « Réserver ma place », `post` donne « Post LinkedIn », `slides` donne « Slides »). `placeholder` est supprimé.

- [ ] **Step 1: Retirer la route de fiche.** Supprimer `app/[locale]/conferences/[slug]/`, l'entrée `/conferences/[slug]` de `i18n/routing.ts`, le test `"localizes talk detail pages with their slug"` et la ligne du tableau de `docs/features/i18n-routing.md`. Remplacer l'exemple « slug compris » de cette doc par l'ancre.

Run: `pnpm typecheck && pnpm test`
Expected: PASS

- [ ] **Step 2: Écrire le scénario qui échoue** dans `features/talks.feature` :

```gherkin
Feature: Talks page
  Every talk is one block listing each time it was given, with an anchor
  per talk and per session.

  Scenario Outline: Browse the talks
    When I open "<path>"
    Then the main heading is "<heading>"
    And the page has a link "<sessionize>" to "https://sessionize.com/julien-gaudet/"
    And the page has no accessibility violations

    Examples:
      | path             | heading     | sessionize        |
      | /fr/conferences  | Conférences | Profil Sessionize |
      | /en/talks        | Talks       | Sessionize profile |

  Scenario: A talk given several times is a single block
    When I open "/fr/conferences"
    Then the talk "concevons-nous-toujours-des-applications-pour-les-humains" lists 5 sessions
    And the page has exactly one block for that talk

  Scenario: Share a direct link to a session
    When I open "/fr/conferences#devlille-2026"
    Then the session "devlille-2026" is in view
    And the session "devlille-2026" has a link "Voir le replay" to "https://www.youtube.com/watch?v=eiWp1WDnSto&t=11s"

  Scenario: Talk photos stay out of the gallery
    When I open "/fr/photo"
    Then no image comes from "/conferences/"
```

Les steps nouveaux vont dans `features/steps/content.steps.ts`. « is in view » utilise `expect(locator).toBeInViewport()`.

Run: `pnpm build && pnpm test:e2e features/talks.feature`
Expected: FAIL (le squelette ne contient rien).

- [ ] **Step 3: Écrire la page** : `export const revalidate = 86400` ; `resolveLocale`, `getTalks(locale)`, `getProfile()` ; `<h1>`, intro, lien Sessionize s'il est défini ; une `<section aria-labelledby>` « À venir » puis une « Passés », omises quand elles sont vides ; un `TalkArticle` par talk ; `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(talkEventsJsonLd(talks, pageUrl)) }} />`, avec `pageUrl` = `getSiteUrl()` + `getPathname({ locale, href: "/conferences" })`. Si Oxlint signale `dangerouslySetInnerHTML`, ajouter `// oxlint-disable-next-line <rule> -- JSON-LD is escaped by jsonLdScript.`

- [ ] **Step 4: Vérifier**

Run: `pnpm build && pnpm check:static && pnpm test:e2e`
Expected: tout PASS. `check:static` compte toujours `/fr/conferences` et `/en/talks`.

- [ ] **Step 5: Commit**

```bash
git add -A app/[locale]/conferences components features i18n docs/features/i18n-routing.md messages
git commit -m "feat(talks): list every talk and its sessions on the talks page / lister chaque talk et ses sessions sur la page conférences"
```

---

### Task 8: Page Pizza Ananar et CI hors réseau

**Files:**

- Modify: `app/[locale]/podcast/page.tsx`, `messages/fr.json`, `messages/en.json`, `.github/workflows/ci.yml`, `package.json` (script `test:e2e`)
- Create: `components/episode-item.tsx`, `features/podcast.feature`

**Interfaces:**

- Consumes : `getPodcast` (Task 5), `formatDuration` (Task 4), `podcastSeriesJsonLd`, `jsonLdScript` (Task 5).
- Produces :
  - `EpisodeItem({ episode, locale })` : `<article lang="fr">` avec le titre en `<h3>`, la date (`<time dateTime>`), la durée si elle est connue, l'extrait et un lien « Écouter » / « Listen », dont le nom accessible contient le titre (« Écouter Astérix & Obélix : Mission Cléopâtre »).
  - Messages `PodcastPage` : `title`, `description`, `heading` (« Un podcast cinéma avec Franck et Julien »), `listenOn` (titre de la section des plateformes), `platforms.<platform>`, `latest` (« Derniers épisodes »), `allEpisodes` (« Tous les épisodes »), `listen` (`"Écouter {title}"`), `follow` (« Nous suivre (et nous contredire) »), `networks.<network>`, `editing` (« Les coulisses du montage »), `editingText` avec un tag `link` vers `/projets`. `placeholder` est supprimé.

- [ ] **Step 1: Rendre la CI et les e2e indépendants du réseau.** Dans `.github/workflows/ci.yml`, ajouter `env: PODCAST_FEED_FILE: features/fixtures/podcast-feed.xml` au job qui lance `pnpm build` et `pnpm test:e2e`. Dans le README des tests (`docs/features/podcast.md`, Task 9), noter qu'en local, `PODCAST_FEED_FILE=features/fixtures/podcast-feed.xml pnpm build` précède `pnpm test:e2e`.

- [ ] **Step 2: Écrire le scénario qui échoue** dans `features/podcast.feature` :

```gherkin
Feature: Pizza Ananar page
  The podcast page lists where to listen, the latest episodes from the RSS
  feed and where to follow the show.

  Scenario Outline: Browse the podcast page
    When I open "<path>"
    Then the main heading is "<heading>"
    And the section "<latest>" lists 6 entries
    And every episode has a duration and a listen link
    And the page has a link "Spotify" to "https://open.spotify.com/show/1LdUBs4VVKeK0KZixWwKGE"
    And the page has a link "TikTok" to "https://www.tiktok.com/@pizza.ananar"
    And the page has no accessibility violations

    Examples:
      | path        | heading                                   | latest          |
      | /fr/podcast | Un podcast cinéma avec Franck et Julien   | Derniers épisodes |
      | /en/podcast | A movie podcast with Franck and Julien    | Latest episodes |

  Scenario: The newest episode comes first
    When I open "/fr/podcast"
    Then the first entry of "Derniers épisodes" contains "Astérix & Obélix : Mission Cléopâtre"
```

Le heading EN est à aligner sur la maquette `Podcast.en` si sa formulation diffère.

Run: `PODCAST_FEED_FILE=features/fixtures/podcast-feed.xml pnpm build && pnpm test:e2e features/podcast.feature`
Expected: FAIL

- [ ] **Step 3: Écrire la page**, dans l'ordre de la maquette : `<h1>`, tagline, intro, liens d'écoute, section « Derniers épisodes » avec 6 `EpisodeItem` et « Tous les épisodes » (premier lien de `listen`), section des réseaux (lien = `networks.<network>`, puis `handle`), « Les coulisses du montage ». `export const revalidate = 86400`. JSON-LD `podcastSeriesJsonLd`, avec la même règle Oxlint qu'en Task 7.

- [ ] **Step 4: Vérifier**

Run: `PODCAST_FEED_FILE=features/fixtures/podcast-feed.xml pnpm build && pnpm check:static && pnpm test:e2e`
Expected: tout PASS.

Run une fois, avec le vrai flux : `pnpm build`
Expected: le build passe, et `.next/server/app/fr/podcast.html` contient le titre de l'épisode le plus récent du flux réel.

- [ ] **Step 5: Commit**

```bash
git add app/[locale]/podcast components/episode-item.tsx features messages .github/workflows/ci.yml
git commit -m "feat(podcast): show the latest episodes and links on the podcast page / afficher les derniers épisodes et les liens sur la page podcast"
```

---

### Task 9: Documentation et vérification finale

**Files:**

- Create: `docs/features/talks.md`, `docs/features/podcast.md`
- Modify: `docs/features/content.md`, `docs/features/photos.md`, `CLAUDE.md`

- [ ] **Step 1: Écrire la doc**, sur le modèle de `docs/features/photos.md` et en français :
  - `talks.md` : modèle talk / session, champs, ajouter un talk, ajouter une session, ajouter des photos de talk (copie dans un dossier, puis `pnpm photos:meta --collection conferences`, puis renommer les id en `<session>-<n>`, puis alt et crédits), ancres, à venir / passé, régénération quotidienne, JSON-LD.
  - `podcast.md` : `podcast.json`, d'où viennent les épisodes, `PODCAST_FEED_FILE` pour les tests, que faire si le flux change d'adresse, régénération quotidienne.
  - `content.md` : liste des fichiers de `content/`. `photos.md` : l'option `--collection` et `creditUrl`.
  - `CLAUDE.md` : section Structure (`content/conferences.json`, `content/podcast.json`, `content/conference-photos.json`, `public/conferences/`) et Commandes (`pnpm photos:meta [--collection conferences] <dossier>`, `PODCAST_FEED_FILE`).

- [ ] **Step 2: Vérification complète**

Run: `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && PODCAST_FEED_FILE=features/fixtures/podcast-feed.xml pnpm build && pnpm check:static && pnpm test:e2e`
Expected: tout PASS.

- [ ] **Step 3: Commit**

```bash
git add docs CLAUDE.md
git commit -m "docs(talks): document talks, the podcast feed and conference photos / documenter les talks, le flux du podcast et les photos de conférences"
```

- [ ] **Step 4: Mettre à jour la roadmap du document de conception local** (hors dépôt) : cocher les trois points du lot 4, et noter les écarts (page unique avec ancres, RSS, sessions).
