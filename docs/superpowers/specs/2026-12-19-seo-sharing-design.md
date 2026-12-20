# Référencement et partage : design

19 décembre 2026 · deuxième chantier du lot 5 (« Contact et finitions ») · brief : document de conception local, sections « SEO et partage » et « Performance et sobriété » · maquettes des images de partage : `.superpowers/brainstorm/` (option B retenue) · chantier précédent : [formulaire de contact](2026-12-13-contact-form-design.md)

## Intention

Quand quelqu'un tape « Julien Gaudet » sur Google, il doit trouver ce site, et reconnaître le bon Julien Gaudet : des homonymes sortent aujourd'hui. Le site a déjà des titres, des descriptions, des URL canoniques et des liens hreflang par page. Il lui manque ce qui aide Google à le découvrir et à le relier à Julien : un sitemap, un `robots.txt`, une description sur l'accueil, des données structurées `Person`. Il manque aussi ce qui rend un lien partagé reconnaissable (images Open Graph) et une mesure d'audience pour voir le résultat.

Le reste du lot 5 a son propre design plus tard :

- **les finitions** : 404 (titre traduit, texte en dur, rendu sans JavaScript), `dynamicParams = false`, redirections 307 ou 308, test `/fr/talks`, audit axe et Lighthouse, relecture de l'anglais ;
- **le domaine** et la redirection `contact@`.

## Objectifs

- `sitemap.xml` : les 7 pages dans les deux langues, chacune avec ses versions FR, EN et `x-default`.
- `robots.txt` : tout autoriser et pointer vers le sitemap en production sur le vrai domaine, tout interdire ailleurs, y compris sur `julien-gaudet.vercel.app`.
- Une description sur l'accueil, qui distingue Julien de ses homonymes.
- Des données structurées `Person` complètes sur l'accueil, que les pages Conférences et Podcast référencent.
- Une image de partage par page et par langue, au design de l'option B, avec les balises Open Graph et Twitter qui vont avec.
- Vercel Web Analytics, et la section « Cookies » des mentions légales mise à jour.
- Une documentation `docs/features/seo.md`, avec ce que Julien doit faire hors du code.

## Non-objectifs

- **Le domaine et Google Search Console** : la vérification du domaine se fait par DNS, après l'achat. Le code est prêt avant ; `VERCEL_PROJECT_PRODUCTION_URL` passe de lui-même au domaine personnalisé quand il est branché (documentation Vercel, « System environment variables », consultée le 19 décembre 2026).
- **Les liens retour** (champ « site web » de LinkedIn, GitHub, Sessionize, fiches d'orateur) : à faire par Julien, listés dans la documentation.
- **Une image par talk ou par photo** : une image par page suffit, il n'y a pas de page par talk.
- **Une image Twitter distincte** : X et les autres lisent l'image Open Graph.
- **Les points du chantier « finitions »** listés plus haut.

## Anti-objectifs

- Une ville affichée, où que ce soit (décision de Julien : pas de ville).
- Une page qui n'est plus prérendue (`pnpm check:static`), ou une image de partage calculée à chaque visite.
- Une preview Vercel indexée par Google.
- Une couleur hors de la charte dans les images de partage.
- Un traceur avec cookie, ou du JavaScript client ajouté au-delà du script d'Analytics.

## Contraintes

- Next.js 16.4 (App Router), next-intl 4, TypeScript strict, pages statiques.
- Les URL absolues partent de `getSiteUrl()` ([lib/site-url.ts](../../../lib/site-url.ts)), déjà utilisée comme `metadataBase`.
- Les chemins localisés passent par `getPathname` de next-intl, comme [lib/alternates.ts](../../../lib/alternates.ts) : `/en/talks` sert `app/[locale]/conferences`.
- Le contenu vient de `content/` et `messages/`, validé par `lib/schemas.ts`. Rien en dur dans les pages.
- `app/tokens.css` est la seule source des couleurs ([docs/features/design-system.md](../../features/design-system.md)).

## Approches

Pour le sitemap, `robots.txt` et `Person`, une seule façon sensée : les conventions de fichiers de Next (`app/sitemap.ts`, `app/robots.ts`) et un JSON-LD sur l'accueil, comme ceux qui existent déjà pour les conférences et le podcast.

Pour les images de partage, trois approches étaient sur la table :

1. **Un `opengraph-image.tsx` par page, généré au build** (retenue par Julien). Un composant commun dessine l'image, Next ajoute les balises `og:image`, et un titre changé dans `messages/` se répercute seul. Coût : 7 petits fichiers et des polices `.ttf` à embarquer.
2. **Une route unique qui dessine l'image selon la page.** Un seul fichier, mais les balises sont à écrire à la main pour chaque page, hors des conventions de Next.
3. **Des PNG produits par un script dans `public/`.** Simples à servir, mais à régénérer à chaque changement de titre, ce qu'on oublie.

## Le design

### Description de l'accueil

`HomePage.description` dans `messages/`, que `pageMetadata` lit déjà :

- FR : « Julien Gaudet, développeur front chez AXA France. Conférences, photographie et le podcast Pizza Ananar. »
- EN : « Julien Gaudet, front-end developer at AXA France. Talks, photography and the Pizza Ananar podcast. »

_(Texte proposé, à valider par Julien.)_ Les autres pages ont déjà une description qui contient son nom : inchangées.

### Données structurées `Person`

- Un nœud `Person` complet sur l'accueil : `@id` stable (`<site>/#person`), `name`, `url` (l'accueil dans la langue de la page), `jobTitle`, `worksFor` (`Organization` AXA France), `sameAs` (LinkedIn, GitHub, Sessionize, Instagram : seulement les liens renseignés).
- Le métier et l'employeur viennent de `content/profile.json`, avec deux champs ajoutés au schéma : `jobTitle` (FR/EN) et `worksFor` (nom de l'organisation). L'URL GitHub est construite depuis l'identifiant déjà présent.
- Sur Conférences et Podcast, Julien n'est plus un `Person` anonyme (`{ name }`) : `performer` et `author` le référencent par son `@id` (avec son nom). Les co-orateurs et Franck restent des `Person` avec leur seul nom. Côté podcast, `content/podcast.json` ne donne que des prénoms (`"hosts": ["Franck", "Julien"]`) : Julien est reconnu par une constante à côté de `SPEAKER` dans `lib/structured-data.ts`, testée, sans changer le modèle de contenu _(choix du builder, dans la lignée de `SPEAKER`)_.
- Pas d'`image` dans `Person` : l'avatar est une illustration, pas une photo _(choix du builder)_.
- La fonction vit dans `lib/structured-data.ts`, testée comme les deux autres.

### Sitemap et robots

- `app/sitemap.ts` : une entrée par page et par langue, URL absolue, avec `alternates.languages` (`fr`, `en`, `x-default` vers `/`), calculés avec `getPathname` comme les alternates des pages. Les mentions légales en font partie. Pas de `lastModified` : la date du build ne dit rien de la date du contenu _(choix du builder)_.
- `app/robots.ts` : `allow: /` et `sitemap: <site>/sitemap.xml` seulement quand `VERCEL_ENV` vaut `production` **et** que `VERCEL_PROJECT_PRODUCTION_URL` n'est pas un hôte `*.vercel.app` ; sinon `disallow: /`. Les previews et les builds locaux ne sont jamais indexés, et la production reste fermée à Google tant que le domaine n'est pas branché (décision de Julien, 19 décembre 2026 : attendre le domaine plutôt que faire déménager une indexation de `vercel.app`). Le premier build après le branchement du domaine ouvre le site sans changer de code. La logique est une fonction pure de l'environnement, testée en unitaire.
- Le `matcher` de `proxy.ts` ignore déjà les fichiers avec extension : `/sitemap.xml` et `/robots.txt` ne passent pas par next-intl.

### Images de partage (option B)

- 1200 × 630, PNG. Fond `--color-bg`, à gauche le monogramme JG (`--color-accent`), le titre de la page (`--color-text-muted`), « Julien Gaudet » en grand (Inter Tight 500, `--tracking-heading`), le métier et l'adresse du site (`--color-accent`). À droite, un panneau `--color-surface` avec un avatar.
- Avatar par page : `wave` pour l'accueil et Photo, `desk` pour Parcours, Projets et Mentions légales, `stage` pour Conférences, `mic` pour Podcast _(proposé, à confirmer par Julien)_.
- Texte de l'image : titre de la page depuis ses `messages/`, métier depuis `profile.json`, hôte depuis `getSiteUrl()`. Sur l'accueil, pas de titre de page au-dessus du nom.
- Un `app/[locale]/…/opengraph-image.tsx` par page, qui appelle un composant commun (`components/og/` ou `lib/og.tsx`). Texte alternatif localisé : « Julien Gaudet · <titre de la page> ».
- Les images sont prérendues au build pour chaque langue. Le build doit le montrer (●/○ dans la sortie de `next build`) ; `pnpm check:static` est étendu si c'est simple, sinon un scénario vérifie qu'elles répondent.
- **Couleurs** : `ImageResponse` ne lit pas les variables CSS. Un module `lib/og-tokens.ts` reprend les valeurs nécessaires, et un test unitaire vérifie qu'elles sont identiques à celles de `app/tokens.css`.
- **Polices** : Inter 400 et Inter Tight 500 en `.ttf` (licence OFL) dans `assets/fonts/`, lues avec `readFile` au niveau du module.
- **Avatars** : lus depuis `public/avatars/` en data URL. Si le moteur de `next/og` ne lit pas le WebP, des copies PNG vont dans `assets/og/` _(à vérifier par le builder)_.
- **Risque à vérifier en premier** : l'URL de l'image suit le chemin interne (`/en/conferences/opengraph-image…`), alors que la page anglaise est `/en/talks`. Il faut vérifier que next-intl ne redirige pas ou ne casse pas cette URL ; sinon, exclure `opengraph-image` du `matcher` de `proxy.ts`.

### Balises Open Graph et Twitter

`pageMetadata` ajoute à chaque page : `openGraph` (`title`, `description`, `url` canonique, `siteName`, `locale` `fr_FR` ou `en_US`, `alternateLocale`, `type: website`) et `twitter.card: summary_large_image`. L'image vient de la convention de fichiers, que Next fusionne.

### Vercel Web Analytics

- Le paquet `@vercel/analytics`, et le composant `<Analytics />` (import `@vercel/analytics/next`) dans `app/[locale]/layout.tsx`. Version à vérifier sur la source officielle avant l'installation.
- Julien active Web Analytics dans le tableau de bord Vercel (documenté).
- Mentions légales, section « Cookies », FR et EN : ajouter que l'audience est mesurée par Vercel Web Analytics, sans cookie et sans donnée personnelle, en statistiques agrégées _(texte à valider par Julien)_.

### Documentation

`docs/features/seo.md` : ce que fait chaque fichier, comment ajouter une page au sitemap et lui donner une image, et une liste à cocher pour Julien, une fois le domaine branché : vérifier le domaine dans Search Console, y soumettre le sitemap, activer Analytics, mettre l'adresse du site dans LinkedIn, GitHub, Sessionize et les fiches d'orateur. `CLAUDE.md` gagne une ligne vers cette doc. Le document de conception local coche les cases du lot 5.

## Vérifications

- **Unitaires** : entrées du sitemap (toutes les pages, toutes les langues, alternates corrects) ; `robots` selon l'environnement ; `Person` (champs facultatifs absents quand non renseignés, pas de ville) ; référence `@id` dans `Event` et `PodcastSeries` ; `og-tokens` identiques à `tokens.css`.
- **Gherkin** (`features/seo.feature`) : `/sitemap.xml` liste chaque page dans les deux langues ; l'accueil porte un JSON-LD `Person` avec `sameAs` ; chaque page a `og:title`, `og:description`, `og:image`, et l'image répond en `image/png`, y compris pour `/en/talks`.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build:e2e`, `pnpm test:e2e`, `pnpm check:static`.
- À la main : une image de chaque page regardée ; une fois en ligne, le test des résultats enrichis de Google sur l'accueil.

## Laissé au builder

Le nom et l'emplacement du composant d'image, l'organisation des steps Gherkin, l'extension ou non de `check:static` aux images, la mise en page fine de l'image dans le cadre de la maquette B.
