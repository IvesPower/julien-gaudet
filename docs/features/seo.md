# Référencement et partage

Le but : qu'une recherche « Julien Gaudet » trouve le site et le distingue des homonymes, et qu'un lien partagé soit reconnaissable. Design : [2026-12-19-seo-sharing-design.md](../superpowers/specs/2026-12-19-seo-sharing-design.md).

## Métadonnées des pages

`pageMetadata` ([`lib/page-metadata.ts`](../../lib/page-metadata.ts)) donne à chaque page, depuis ses `messages/*.json` :

- titre, description, URL canonique et liens hreflang (voir [i18n-routing.md](i18n-routing.md)) ;
- balises Open Graph : `og:title`, `og:description`, `og:url` (canonique), `og:site_name`, `og:locale` (`fr_FR` ou `en_US`) et `og:locale:alternate` ;
- `twitter:card` à `summary_large_image`.

La description de l'accueil (`HomePage.description`) nomme Julien, son métier et son employeur. Jamais de ville.

## Données structurées

[`lib/structured-data.ts`](../../lib/structured-data.ts) :

- **Accueil** : un nœud `Person` avec un `@id` stable (`<site>/#person`), l'URL de l'accueil, `jobTitle` et `worksFor` (lus dans `content/profile.json`), et `sameAs` : LinkedIn, GitHub, puis Sessionize et Instagram s'ils sont renseignés. Pas d'image (l'avatar est une illustration), pas de lieu.
- **Conférences** : dans chaque `Event`, Julien est `performer` par son `@id` ; les co-orateurs restent des `Person` avec leur seul nom.
- **Podcast** : dans `PodcastSeries`, l'animateur nommé « Julien » dans `content/podcast.json` est l'`@id` de Julien ; Franck reste un `Person` avec son seul nom.

## Sitemap et robots

[`lib/seo.ts`](../../lib/seo.ts), servis par `app/sitemap.ts` et `app/robots.ts`, générés au build :

- `/sitemap.xml` liste chaque page de `routing.pathnames` dans les deux langues, chacune avec ses versions `fr`, `en` et `x-default`. Une nouvelle page y entre seule dès qu'elle est déclarée dans `i18n/routing.ts`. Pas de `lastModified` : la date du build ne dit rien du contenu.
- `/robots.txt` n'ouvre le site que si `VERCEL_ENV` vaut `production` **et** que `VERCEL_PROJECT_PRODUCTION_URL` n'est pas un hôte `*.vercel.app`. Partout ailleurs (previews, builds locaux, production sur `julien-gaudet.vercel.app`), il interdit tout et ne donne pas de sitemap.

Décision du 19 décembre 2026 : attendre le domaine plutôt que de laisser Google indexer `vercel.app` puis déménager. Vercel bascule `VERCEL_PROJECT_PRODUCTION_URL` sur le domaine personnalisé dès qu'il est branché ; le premier déploiement suivant ouvre le site sans toucher au code.

## Images de partage

Une image 1200 × 630 par page et par langue, prérendue au build (option B de la maquette) : monogramme JG, titre de la page (aucun sur l'accueil), « Julien Gaudet », métier et sous-titre de la page (`shareTagline` dans `messages/`) à gauche ; les mentions légales montrent l'adresse du site à la place du sous-titre ; un avatar sur un panneau rosé à droite.

- Composant commun : [`lib/og-image.tsx`](../../lib/og-image.tsx). Chaque page a un `opengraph-image.tsx` qui choisit son espace de messages et son avatar : `wave` (accueil), `study` (Parcours), `hoodie` (Projets), `camera` (Photo), `stage` (Conférences), `mic` (Podcast), `cinema` (Recommandations), `desk` (Mentions légales).
- **Couleurs** : `ImageResponse` ne lit pas les variables CSS. [`lib/og-tokens.ts`](../../lib/og-tokens.ts) reprend les valeurs de `app/tokens.css`, et son test échoue si elles divergent.
- **Polices** : Inter 400 et Inter Tight 500 en TTF statiques (Google Fonts, licence OFL) dans `assets/fonts/`. Le moteur de `next/og` ne lit ni les polices variables ni le WOFF2.
- **Avatars** : PNG dans `assets/og/`, parce que `next/og` n'affiche pas le WebP. `study`, `hoodie`, `camera` et `cinema` ne servent qu'ici : recadrés au plus près du personnage, 880 px de large ou 1120 px de haut au plus. Les autres sont des copies de 600 px des avatars des pages. Après un changement d'avatar dans `public/avatars/`, regénérer la copie : `sips -s format png public/avatars/<nom>.webp --out assets/og/<nom>.png && sips -Z 600 assets/og/<nom>.png`.
- **Prérendu** : sous `[locale]`, une image n'est prérendue que si son fichier exporte `generateStaticParams` (`ogStaticParams`). Sans cela, elle serait calculée à chaque visite.
- **Texte alternatif** : « Julien Gaudet », le même dans les deux langues. Au build, `generateImageMetadata` ne reçoit pas la langue, ce qui empêche un texte traduit.
- **Chemins traduits** : l'URL de l'image suit le dossier interne (`/en/conferences/opengraph-image…` pour `/en/talks`) et répond bien. `proxy.ts` n'a pas eu besoin de changer.
- L'adresse affichée vient de `getSiteUrl()` : `julien-gaudet.vercel.app` tant que le domaine n'est pas branché, `localhost:3000` en local.

**Ajouter une page** : déclarer son chemin dans `i18n/routing.ts` (le sitemap suit), lui donner un `title` et un `shareTagline` dans `messages/`, et copier un `opengraph-image.tsx` voisin en changeant l'espace de messages et l'avatar.

## Icônes

Le visage de Julien en pâte à modeler sur un fond rosé (`--color-surface`), lisible sur un onglet clair ou sombre. Next.js ajoute les balises `<link>` à partir du nom des fichiers.

- [`app/favicon.ico`](../../app/favicon.ico) : trois images PNG de 16, 32 et 48 px, coins arrondis à 22 %, cadrées sur la tête.
- [`app/apple-icon.png`](../../app/apple-icon.png) : icône iPhone de 180 px, carré plein et opaque (iOS arrondit lui-même les coins), tête et épaules.

Chaque taille est réduite depuis l'image d'origine (1254 px), par un script jetable qui n'est pas dans le dépôt.

## Mesure d'audience

Vercel Web Analytics : `<Analytics />` (`@vercel/analytics/next`) dans `app/[locale]/layout.tsx`. Il n'utilise ni cookie ni donnée personnelle, et les mentions légales le disent (section « Cookies »). En local et en e2e, le script `/_vercel/insights/script.js` n'existe pas : c'est normal.

## À faire par Julien, une fois le domaine branché

- [ ] Activer Web Analytics dans le tableau de bord Vercel (projet → Analytics).
- [ ] Vérifier que `https://<domaine>/robots.txt` autorise le site et pointe vers le sitemap.
- [ ] Dans Vercel (projet → Domains), rediriger `julien-gaudet.vercel.app` vers le domaine (308) : `robots.txt` est le même sur tous les hôtes, et sans cette redirection `vercel.app` serait aussi ouvert à Google.
- [ ] Ajouter le domaine dans Google Search Console (vérification par enregistrement DNS chez Cloudflare), puis y soumettre `/sitemap.xml`.
- [ ] Passer l'accueil dans le test des résultats enrichis de Google (données `Person`).
- [ ] Mettre l'adresse du site dans le champ « site web » de LinkedIn, GitHub et Sessionize, et dans les fiches d'orateur (DevLille…).
- [ ] Partager un lien sur LinkedIn (ou passer par son Post Inspector) pour vérifier l'image.

## Tests

- Unitaires : [`lib/seo.test.ts`](../../lib/seo.test.ts) (sitemap, robots selon l'environnement), [`lib/structured-data.test.ts`](../../lib/structured-data.test.ts) (`Person`, références `@id`), [`lib/og-tokens.test.ts`](../../lib/og-tokens.test.ts), [`lib/app-icons.test.ts`](../../lib/app-icons.test.ts) (tailles des icônes).
- Gherkin : [`features/seo.feature`](../../features/seo.feature) (description et `Person` de l'accueil, sitemap, robots fermé en local — tagué `@local-build`, ignoré contre un site déployé —, balises Open Graph, une image PNG par page, y compris `/en/talks`, les deux icônes) et [`features/legal.feature`](../../features/legal.feature) (mention de Vercel Web Analytics).
