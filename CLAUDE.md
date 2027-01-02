# Site perso Julien Gaudet

Site carte de visite bilingue FR / EN en Next.js (App Router) + TypeScript strict, généré au build et déployé sur Vercel. Le brief complet est dans [julien-gaudet - Document de conception.md](julien-gaudet%20-%20Document%20de%20conception.md) (document local, volontairement absent du dépôt public) : le relire avant de démarrer un lot.

## Début de session

- Appeler l'outil `init` du MCP `next-devtools` en début de session, dès que le projet Next.js existe (Next.js 16+, Node 20.19+).
- Pour la doc d'une librairie (Next.js, Velite, Zod, next-intl, Resend, playwright-bdd…), passer par Context7 ou Next.js DevTools plutôt que par la mémoire.

## Méthode

- Superpowers : brainstorm, plan, TDD et revue, un lot de la roadmap à la fois.
- Pas de décision UX ou UI sans validation : les maquettes Claude Design et la charte graphique du document de conception font foi. En cas de doute, demander.
- Le plugin `frontend-design` est installé mais désactivé : ne l'activer qu'à la phase d'intégration UI (`claude plugin enable frontend-design@claude-plugins-official --scope project`).

## Conventions

- TypeScript strict, pas de `any`. Les types du contenu sont dérivés des schémas Zod (`lib/schemas.ts`).
- Code, commentaires et messages en anglais. Le contenu du site est en français et en anglais. Exception : l'e-mail du formulaire de contact est toujours en français, Julien est le seul à le lire.
- Styles en CSS Modules, uniquement avec les tokens CSS définis dans la charte (aucune autre couleur).
- Images via `next/image`, photos jamais recadrées ; texte alternatif FR/EN obligatoire.
- Pages statiques (`generateStaticParams`), JavaScript client limité au strict nécessaire.
- Accessibilité WCAG AA : clavier, focus visible, contrastes, `prefers-reduced-motion`.

## Structure

- `app/[locale]/…` : pages uniquement, elles lisent `content/` sans contenu en dur.
- `proxy.ts` + `lib/known-path.ts` : langue et URL traduites (next-intl), puis réécriture de tout chemin inconnu vers la 404 prérendue `app/[locale]/introuvable` (statut 404) ; une route sans extension qui n'est pas une page doit être ajoutée à `isKnownPath` (voir `docs/features/i18n-routing.md`).
- `app/[locale]/introuvable` + `lib/letterboxd-feed.ts` : la 404 « ticket de cinéma » avec le dernier film noté sur Letterboxd, lu au build et régénéré chaque jour (voir `docs/features/not-found.md`).
- `content/` : MDX (un fichier par langue : `slug.fr.mdx`, `slug.en.mdx`) et JSON, validés par `lib/schemas.ts` et lus par `lib/content.ts` (voir `docs/features/content.md`). Ajouter un talk, un projet ou une photo ne doit pas toucher au code.
  - `content/parcours.json` : expériences et formation ; logos dans `public/experience/`, une ancre par entrée (voir `docs/features/experience.md`).
  - `content/tags.json` : famille et repère (icône ou 1 à 3 caractères) de chaque tag de `parcours.json` (voir `docs/features/content.md`).
  - `content/projets/<slug>.<langue>.mdx` : un projet par slug, tous affichés sur `/projets` (pas de page par projet pour l'instant).
  - `content/conferences.json` : talks et leurs sessions, tous affichés sur `/conferences` avec une ancre par talk et par session (voir `docs/features/talks.md`).
  - `content/podcast.json` : présentation de Pizza Ananar ; les épisodes viennent du flux RSS, jamais du dépôt (voir `docs/features/podcast.md`).
  - `content/podcast-saisons/<n>.json` : films d'une saison, du meilleur au pire, écrits par `pnpm lists:sync` et tenus à jour par le flux Letterboxd ; affiches choisies à la main dans `public/podcast/saison-<n>/` (voir `docs/features/podcast.md`).
  - `content/recommandations/` : un fichier par mois (`AAAA-MM.json`) et un récap par année (`recap/AAAA.json`), couvertures dans `public/recommandations/` ; écrits par `pnpm recos:add` et `pnpm lists:sync`, ou par le skill `recommandations` (voir `docs/features/recommendations.md`).
  - `content/conference-photos.json` : photos de talks, servies depuis `public/conferences/`.
  - `content/home.json` : accroche et affiches de l'accueil (voir `docs/features/home.md`).
  - `content/mentions-legales.<langue>.mdx` : texte des mentions légales.
  - `content/profile.json` : métier (`jobTitle`) et employeur (`worksFor`) pour les données `Person` et les images de partage, liens LinkedIn et GitHub, `email` (contact des mentions légales), `sessionize` (lien sur `/conferences` et l'accueil), `instagram` (lien sur `/photo` et l'accueil), `letterboxd` (pseudo, film de la 404 et profil sur `/recommandations`), `babelio` et `appleMusic` (profils sur `/recommandations`), facultatifs : un lien n'apparaît que s'il est renseigné.
- `messages/fr.json`, `messages/en.json` : textes d'interface (`next-intl`).
- `app/[locale]/actions.ts` : Server Action `sendContact` du formulaire de contact.
- `lib/contact.ts` : anti-spam et construction de l'e-mail du formulaire ; `lib/contact-email.ts` : sa version HTML (avatar dans `public/email/`) ; `lib/contact-validation.ts` : vérification des champs (Zod, chargée à la demande dans le navigateur) ; `lib/contact-fields.ts` : types et valeurs du formulaire, sans Zod ; `lib/contact-sender.ts` : envoi par Resend (voir `docs/features/contact.md`).
- `app/tokens.css` : seules couleurs et valeurs de design autorisées ; matières (verre, pâte à modeler) dans `components/ui/materials.module.css` (voir `docs/features/design-system.md`).
- `public/photos/` + `content/photos.json` : tenu à jour par `pnpm photos:meta`, textes écrits à la main (voir `docs/features/photos.md`).
- `lib/live-lists.ts` + `lib/tmdb.ts` : listes Letterboxd du flux, fusionnées chaque jour avec celles du dépôt, titres français et affiches (voir `docs/features/recommendations.md`).
- `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts`, `lib/og-image.tsx` + un `opengraph-image.tsx` par page : sitemap, robots (fermé tant que la production est sur `vercel.app`) et images de partage ; polices et avatars PNG dans `assets/` (voir `docs/features/seo.md`).
- `<Analytics />` dans `app/[locale]/layout.tsx` : pages vues avec Vercel Web Analytics ; les événements de clic ne sont pas inclus dans le plan Hobby (voir `docs/features/analytics.md`).
- `features/` : scénarios Gherkin et steps Playwright BDD.
- `docs/features/` : documentation des features.

## Commandes

Node 26 LTS (`.nvmrc`) et pnpm.

- `pnpm dev` : serveur de développement.
- `pnpm build` puis `pnpm start` : build de production et serveur local.
- `pnpm build:e2e` : `pnpm build` avec `PODCAST_FEED_FILE`, `LETTERBOXD_FEED_FILE` et `TMDB_FIXTURE_FILE` sur les fixtures, à lancer avant `pnpm test:e2e`.
- `pnpm lint` : Oxlint avec les types, les avertissements font échouer.
- `pnpm format` / `pnpm format:check` : Prettier, écriture ou vérification.
- `pnpm typecheck` : génère les types des routes (`next typegen`) puis `tsc --noEmit`.
- `pnpm test` : tests unitaires Vitest (`**/*.test.ts`).
- `pnpm test:e2e` : scénarios Gherkin (`features/`) avec Playwright BDD et `axe`, contre `pnpm start` (lancer `pnpm build:e2e` avant). `PLAYWRIGHT_BASE_URL=<url>` les lance contre un site déployé, sans les scénarios `@fixture-feed`.
- `pnpm check:static` : après `pnpm build`, échoue si une page de `app/[locale]/` n'est plus prérendue.
- `pnpm photos:meta [--collection conferences] <dossier>` : synchronise un dossier d'originaux avec `public/photos/` et `content/photos.json` (galerie, par défaut) ou, avec `--collection conferences`, avec `public/conferences/` et `content/conference-photos.json`.
- `pnpm recos:add <AAAA-MM> <film|book|series|game|playlist> …` : ajoute ou remplace une œuvre d'un mois et télécharge sa couverture.
- `pnpm lists:sync <dossier-export-letterboxd> [--tmdb "<titre> (<année>)=<id>"] [--poster <liste>:<rang>=<image>]` : réécrit tous les tops, rattrapages et saisons depuis un export, avec titres et affiches TMDB (`TMDB_API_KEY` dans `.env.local`).
- `PODCAST_FEED_FILE=<chemin>` : variable d'environnement lue au build (pas au démarrage) ; le flux du podcast vient alors d'un fichier local au lieu du réseau. `pnpm build:e2e` la fixe sur `features/fixtures/podcast-feed.xml`, comme la CI.
- `LETTERBOXD_FEED_FILE=<chemin>` : comme `PODCAST_FEED_FILE`, pour le flux Letterboxd de la 404 et des listes ; `pnpm build:e2e` la fixe sur `features/fixtures/letterboxd-feed.xml`, comme la CI.
- `TMDB_FIXTURE_FILE=<chemin>` : réponses TMDB lues dans un fichier au lieu du réseau ; `pnpm build:e2e` la fixe sur `features/fixtures/tmdb.json`, comme la CI. Sans elle, le site lit `TMDB_API_KEY` (côté serveur seulement).
- `CONTACT_DRY_RUN=1` : variable d'environnement de test, lue à l'exécution ; le formulaire de contact n'envoie plus d'e-mail (ignorée quand `VERCEL_ENV=production`). `playwright.config.ts` la fixe pour le serveur de test ; les scénarios `@mail-dry-run` sont ignorés contre un site déployé, comme `@local-build` (robots fermé). Le formulaire réel lit `RESEND_API_KEY`, `CONTACT_FROM` et `CONTACT_TO` (voir `docs/features/contact.md`).

## MCP du projet

Déclarés dans `.mcp.json` : `next-devtools`, `vercel` (connexion OAuth au premier usage), `context7`, `playwright`. Cloudflare est optionnel et pas encore ajouté.
