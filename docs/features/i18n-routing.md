# Routage bilingue FR / EN

Le site existe en français (langue par défaut) et en anglais, avec des URLs traduites. Le routage repose sur [next-intl](https://next-intl.dev) v4.

## Table des chemins

Les dossiers de `app/[locale]/` portent le **chemin interne**, en français. La table `pathnames` de [`i18n/routing.ts`](../../i18n/routing.ts) donne l'URL publique de chaque langue.

| Interne             | FR                     | EN                 |
| ------------------- | ---------------------- | ------------------ |
| `/`                 | `/fr`                  | `/en`              |
| `/parcours`         | `/fr/parcours`         | `/en/experience`   |
| `/projets`          | `/fr/projets`          | `/en/projects`     |
| `/photo`            | `/fr/photo`            | `/en/photo`        |
| `/conferences`      | `/fr/conferences`      | `/en/talks`        |
| `/podcast`          | `/fr/podcast`          | `/en/podcast`      |
| `/mentions-legales` | `/fr/mentions-legales` | `/en/legal-notice` |

## Parcours d'une requête

Exemple : `GET /en/talks`.

1. **`proxy.ts`** reçoit la requête (le matcher ignore `/_next`, `/api` et les fichiers avec une extension) et la passe au middleware next-intl. Si le chemin interne obtenu n'existe pas, il le réécrit vers la page 404 (voir plus bas).
2. Le middleware lit la langue dans l'URL (`en`) et **réécrit** `/en/talks` vers le chemin interne `/en/conferences`. Le visiteur voit toujours `/en/talks`.
3. Next.js sert `app/[locale]/conferences/page.tsx` avec `locale = "en"`. La page est déjà générée au build : rien n'est calculé à la requête.
4. La page appelle `resolveLocale(params)` ([`lib/locale.ts`](../../lib/locale.ts)) : langue inconnue → 404, sinon `setRequestLocale`, indispensable au rendu statique.
5. `getTranslations` lit les textes de [`messages/en.json`](../../messages/en.json), chargés par [`i18n/request.ts`](../../i18n/request.ts).

Cas particuliers gérés par le middleware :

- `/en/conferences` (chemin d'une autre langue) est redirigé vers `/en/talks`.
- `/fr/conferences/` (slash final) est redirigé vers `/fr/conferences`.
- `/fr/talks` (chemin anglais sous la langue française) est redirigé vers `/fr/conferences`. Un sous-chemin (`/fr/talks/x`) n'est pas traduit : next-intl ne connaît que les chemins exacts, et c'est une 404.
- Une URL inconnue (`/fr/nope`, `/en/talks/x`) affiche la 404 dans la langue de l'URL, avec le statut 404 (voir « Page 404 »).

### Redirections : 307

Les redirections de next-intl sont temporaires (307), et on les garde ainsi. Celle de la racine `/` dépend du cookie et de la langue du navigateur : elle doit rester temporaire, sinon un navigateur ou un moteur la mémoriserait pour tout le monde. Passer les autres (`/en/conferences` → `/en/talks`, personne ne tape ces URL) en 308 ne rapporterait presque rien. Décision du 20 décembre 2026.

## Choix de la langue

- **Seule la racine `/` est redirigée.** L'ordre de choix : le cookie `NEXT_LOCALE`, puis l'en-tête `Accept-Language` (avec ses pondérations : `de, en;q=0.8` donne `/en`), sinon `fr`.
- Une URL qui porte déjà une langue (`/fr/conferences`) n'est jamais redirigée vers l'autre.
- Le cookie `NEXT_LOCALE` dure un an. next-intl ne le pose que lorsque la langue visitée diffère de celle du navigateur (sélecteur ou lien direct). C'est un cookie de préférence, exempté de consentement.
- Le sélecteur ([`components/locale-switcher.tsx`](../../components/locale-switcher.tsx)) est le seul Client Component : il lit la page courante et pointe vers la même page dans l'autre langue (une ancre comme `#devlille-2026` reste dans l'URL de la page, par exemple `/fr/conferences#devlille-2026`, mais n'est pas reportée par le sélecteur).

## Référencement

Chaque page déclare son URL canonique et ses alternatives `hreflang` (`fr`, `en`, `x-default` = `/`) via [`lib/alternates.ts`](../../lib/alternates.ts). `metadataBase` ([`lib/site-url.ts`](../../lib/site-url.ts)) les rend absolues.

## Ajouter une page

1. Ajouter l'entrée dans `pathnames` (`i18n/routing.ts`).
2. Créer `app/[locale]/<chemin-interne>/page.tsx` : `resolveLocale(params)` en premier, `generateMetadata` avec `pageMetadata(...)`.
3. Ajouter le namespace de la page dans `messages/fr.json` **et** `messages/en.json` (`messages.test.ts` échoue si une langue a une clé en moins).
4. Ajouter le lien dans `components/site-nav.tsx` si la page fait partie de la navigation.
5. Ajouter les deux URLs dans `features/pages.feature`.
6. Vérifier : `pnpm build && pnpm check:static && pnpm test:e2e`.

## Page 404

Une URL inconnue doit arriver complète, sans JavaScript : statut 404, `lang`, `<h1>` et `<title>` dans la langue de l'URL. Next 16.4 et 16.5 ne le font pas quand `notFound()` est levé au rendu d'une route dynamique : le serveur envoie un shell vide (`<html id="__next_error__">`) et le titre n'apparaît qu'après l'hydratation (essais du 20 décembre 2026, voir [le design](../superpowers/specs/2026-12-20-not-found-design.md)).

D'où une réécriture dans [`proxy.ts`](../../proxy.ts) :

1. Le middleware next-intl traite la requête. Une redirection repart telle quelle.
2. Le proxy lit le chemin interne : l'en-tête `x-middleware-rewrite` de next-intl, ou l'URL de la requête quand next-intl n'a rien réécrit (chemin identique dans les deux langues, comme `/fr/nope`).
3. Si [`isKnownPath`](../../lib/known-path.ts) ne le connaît pas, il réécrit vers `/{langue}/introuvable` avec `{ status: 404 }` (forme prévue par Next pour un proxy). Le cookie `NEXT_LOCALE` éventuel est conservé.

[`app/[locale]/introuvable`](../../app/[locale]/introuvable/page.tsx) est une page prérendue par langue, en `noindex`, hors de `pathnames` et du sitemap. Elle répond 404 même appelée directement, puisque `/introuvable` n'est pas un chemin connu.

**Chemins connus** : les clés de `routing.pathnames`, et l'image de partage de chacune (dernier segment `opengraph-image`, avec ou sans suffixe `-…`, servie sous le chemin interne, par exemple `/en/conferences/opengraph-image…`). **Une nouvelle route sans extension qui n'est pas une page** (un autre fichier de métadonnées, une route handler) doit être ajoutée à `isKnownPath`, sinon elle part en 404. Le scénario « Every page has a share image » de `features/seo.feature` vérifie les 14 images.

**URL à point** (`/wp-login.php`) : le matcher du proxy les ignore. `dynamicParams = false` sur `app/[locale]/layout.tsx` les envoie vers la 404 racine statique ([`app/not-found.tsx`](../../app/not-found.tsx)), en français faute de langue dans l'URL, avec ses textes tirés de `messages/fr.json`.

`app/[locale]/not-found.tsx` et `app/[locale]/[...rest]` restent comme filet (titre et texte simples). La page `introuvable` a sa propre mise en page, le ticket de cinéma : voir [la page 404](not-found.md).

Scénarios : `features/not-found.feature` (HTML brut sans navigateur, `noindex`, URL à point) et `proxy.test.ts`.
