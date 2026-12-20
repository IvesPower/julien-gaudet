# Page 404 : design

20 décembre 2026 · lot 5 (« Contact et finitions ») et points mineurs du lot 1 · brief : document de conception local, roadmap des lots 1 et 5 · maquettes : piste B « ticket de cinéma » validée dans la conversation du 20 décembre 2026 · chantier précédent : [référencement et partage](2026-12-19-seo-sharing-design.md)

## Intention

Une URL inconnue doit afficher une vraie page, dans la langue de l'URL, même sans JavaScript : aujourd'hui le serveur envoie un shell vide (`<html id="__next_error__">`) et le titre n'apparaît qu'après l'hydratation (voir `docs/features/i18n-routing.md`, « Limite connue »). C'est une dette du lot 1, à solder avant l'audit axe et Lighthouse.

Une fois la page complète, Julien veut en faire un clin d'œil : « 404 » en grand, et pour la blague le dernier film qu'il a vu sur Letterboxd, recommandé ou non selon sa note.

Deux PR :

1. **`fix/lot-1-cleanup`** : la 404 complète sans JavaScript et les points mineurs du lot 1. La 404 garde son texte actuel.
2. **`feat/creative-404`** : le ticket de cinéma et le film Letterboxd, sur la page créée par la PR 1.

## Objectifs

### PR 1 : `fix/lot-1-cleanup`

- **404 complète sans JavaScript**, dans les deux langues, avec le statut 404, le bon `lang`, le `<h1>` et un `<title>` traduit.
- `dynamicParams = false` sur `app/[locale]` : une URL à point (`/wp-login.php`, hors du matcher du proxy) n'est plus rendue à la demande.
- `app/not-found.tsx` (requêtes hors langue) sans texte en dur dans le JSX et avec un `<title>`.
- Tests de `/fr/talks` → `/fr/conferences` et `/fr/talks/x` → `/fr/conferences/x` dans `locale-detection.feature`.
- Redirections 307 de next-intl : conservées, justification écrite dans `docs/features/i18n-routing.md`.
- Next.js 16.4.6 → 16.5.3 (et `@next/mdx` au même numéro).

### PR 2 : `feat/creative-404`

- Mise en page « ticket de cinéma » (piste B) :
  - à gauche : « Salle » / « Screen », « 404 » en très grand (Inter Tight, `--tracking-mark`), la blague « Cette page n'existe pas. Ce film, si. » / « This page doesn't exist. This film does. », bouton « Retour à l'accueil » / « Back to home » ;
  - à droite : un ticket en `--color-surface`, bord pointillé `--color-line-hover`, avec « Le dernier film que j'ai vu » / « The last film I watched », l'affiche, le titre (lien vers la critique Letterboxd, nouvel onglet via `ExternalLink`), l'année, la note en étoiles, une souche « Rang 4 · Place 04 » / « Row 4 · Seat 04 » et la date de visionnage ;
  - un tampon rouille incliné : « Recommandé » / « Recommended » si la note est strictement supérieure à 2.5, « Déconseillé » / « Not recommended » sinon ;
  - sur téléphone (≤ 760 px) : tout s'empile, « 404 », blague, ticket, bouton.
- **Le ticket suit la souris**, comme un ticket qu'on prend en main : il pivote selon la position du pointeur et revient à plat quand il sort.
- Sans film (flux en panne, vide ou illisible au moment de la génération) : la page s'affiche sans le ticket, et le build ne casse pas.
- Données structurées : aucune. Page en `noindex`.

## Non-objectifs

- La page « Recommandations culturelles » (listes, livres, séries, jeux, playlist) : lot à part, noté dans la roadmap.
- L'API Letterboxd : elle refuse les projets personnels ; on lit le flux RSS public.
- Afficher le texte de la critique : seul le lien y mène.
- L'inclinaison au gyroscope sur téléphone.
- Les redirections 308.

## Contraintes

- Pages statiques, JavaScript client limité au strict nécessaire, CSS Modules et tokens de `app/tokens.css` uniquement, `next/image`, WCAG AA, `prefers-reduced-motion` (CLAUDE.md).
- Le flux Letterboxd ne garde qu'une dizaine d'entrées et mélange films et listes ; ses champs sont propres à Letterboxd (vérifiés sur le flux réel le 20 décembre 2026) : `letterboxd:filmTitle`, `letterboxd:filmYear`, `letterboxd:watchedDate`, `letterboxd:memberRating` (ex. `2.0`), `link` (critique), affiche dans le `<img>` de `description` (`a.ltrbxd.com`). Les listes ont un `guid` `letterboxd-list-…` et pas de note.
- Julien note toujours ses films ; une entrée sans note est quand même ignorée, par sécurité.

## Approches

### Rendre la 404 complète sans JavaScript (PR 1)

Essais du 20 décembre 2026, HTML brut de `/fr/nope` après `pnpm build && pnpm start` :

| Piste                                                                         | Résultat                                                                                                               |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Next 16.5.3 seul                                                              | Échec : toujours `__next_error__`                                                                                      |
| `[...rest]` statique (`dynamicParams = false`, `generateStaticParams` vide)   | Échec : même shell                                                                                                     |
| **Réécriture dans `proxy.ts` vers une page prérendue par langue, statut 404** | **Retenue** : statut 404, `lang`, `<h1>` et `<title>` corrects, `/en/talks`, redirections et `opengraph-image` intacts |
| 404 racine statique bilingue                                                  | Écartée : une seule page pour deux langues                                                                             |

### Animation du ticket (PR 2)

| Piste                                                       | Choix                  |
| ----------------------------------------------------------- | ---------------------- |
| Inclinaison fixe en CSS au survol                           | Écartée par Julien     |
| **Inclinaison qui suit la souris (petit composant client)** | **Retenue** par Julien |

### Source du film (PR 2)

| Piste                                                             | Choix                                               |
| ----------------------------------------------------------------- | --------------------------------------------------- |
| API Letterboxd                                                    | Impossible (projets personnels refusés)             |
| **Flux RSS public, lu à la génération, régénération quotidienne** | **Retenue**, même schéma que le podcast             |
| Lecture côté navigateur                                           | Écartée : JavaScript, CORS, et rien sans JavaScript |

## Design

### PR 1

- **`app/[locale]/introuvable/page.tsx`** : page statique (`generateStaticParams` hérité), `resolveLocale`, `generateMetadata` avec le titre traduit (`NotFoundPage.title`) et `robots: { index: false }`. Contenu : celui de l'actuel `app/[locale]/not-found.tsx`. Le nom `introuvable` est le chemin interne ; il n'entre pas dans `pathnames` ni dans le sitemap.
- **`proxy.ts`** : appelle le middleware next-intl ; s'il répond par une redirection (`location`), la renvoie telle quelle. Sinon il lit le chemin interne (en-tête `x-middleware-rewrite`, ou l'URL de la requête quand next-intl n'a rien réécrit), retire la langue, et si ce chemin n'est pas connu, réécrit vers `/{langue}/introuvable` avec `{ status: 404 }`. Un appel direct à `/fr/introuvable` répond aussi 404.
- **Chemins connus** : une fonction pure dans `lib/` (testée), construite à partir des clés de `routing.pathnames`, plus les routes de fichiers de métadonnées sans extension (`/opengraph-image` sous chaque page). Un scénario e2e vérifie que chaque page et chaque image de partage répondent 200, pour attraper un oubli quand on ajoute une route.
- **`app/[locale]/not-found.tsx` et `[...rest]`** : gardés comme filet (une langue inconnue, `/de/x`, passe encore par `resolveLocale` → `notFound()`). Le texte reste celui de `NotFoundPage`.
- **`app/not-found.tsx`** : textes tirés de `messages/fr.json` (cette page n'a pas de langue de requête ; elle reste en français, langue par défaut) et `metadata.title`.
- **Cache** : la page prérendue est servie avec le `Cache-Control` de Next (`s-maxage` long) ; un déploiement vide le cache de Vercel, donc une URL qui devient une page n'est pas bloquée.
- **Vercel** : la réécriture avec statut 404 est vérifiée sur la preview de la PR (`PLAYWRIGHT_BASE_URL=<preview> pnpm test:e2e` et `curl` du HTML brut). Si Vercel ne garde pas le statut, on revient vers Julien avant de merger.
- **Tests** : le scénario « The 404 page is complete without JavaScript » de `docs/features/i18n-routing.md` est réactivé dans `features/not-found.feature`, plus `/fr/introuvable` en 404 et `noindex`. Les scénarios existants de la 404 restent verts.

### PR 2

- **`content/profile.json`** : champ facultatif `letterboxd` (pseudo, ici `IvesPower`), validé par `lib/schemas.ts`. Sans pseudo, pas de ticket.
- **`lib/letterboxd-feed.ts`** (calqué sur `lib/podcast-feed.ts`) :
  - `readFeed` lit `https://letterboxd.com/<pseudo>/rss/`, ou un fichier local si `LETTERBOXD_FEED_FILE` est défini (fixture `features/fixtures/letterboxd-feed.xml`, ajoutée à `pnpm build:e2e` et à la CI) ;
  - `parseLastFilm(xml)` renvoie la première entrée qui a une note (les listes n'en ont pas), validée par un schéma Zod : titre, année, date de visionnage, note (0.5 à 5, pas de 0.5), URL de la critique, URL de l'affiche ;
  - `isRecommended(rating)` : `rating > 2.5` ;
  - `getLastFilm()` attrape toute erreur (réseau, statut, XML, schéma), l'écrit dans les logs du build et renvoie `undefined` : la 404 ne doit jamais casser le build.
- **`app/[locale]/introuvable/page.tsx`** : `export const revalidate = 86400`, comme le podcast.
- **Affiche** : `next/image` avec `images.remotePatterns` pour `a.ltrbxd.com` (qualité 90, la seule permise), `sizes` adapté à la largeur du ticket, texte alternatif « Affiche de {titre} » / « Poster of {title} ».
- **Note** : étoiles pleines et demi-étoile en texte (`★★½`), avec un libellé accessible « Note : 2 sur 5 » / « Rating: 2 out of 5 ». Date au format de la langue (`lib/format-*` existants si l'un convient).
- **Composant `TicketTilt`** (seul Client Component de la page) :
  - enveloppe le ticket rendu côté serveur (`children`), qui reste complet sans JavaScript ;
  - sur `pointermove` d'un pointeur souris (`pointerType === "mouse"`), calcule la position relative et écrit `--tilt-x` / `--tilt-y` (degrés, bornés à environ 15°) dans une seule mise à jour par image (`requestAnimationFrame`) ; le CSS applique `perspective` et `rotateX/rotateY`, le tampon ressort (`translateZ`) ;
  - sur `pointerleave`, retour à plat avec `--duration-slow` et `--ease-out` ;
  - avec `prefers-reduced-motion: reduce`, ou sur un écran tactile, aucune inclinaison ;
  - n'anime que `transform` (composité).
- **Textes** : namespace `NotFoundPage` complété dans `messages/fr.json` et `messages/en.json`.
- **Tests** :
  - unitaires : parsing de la fixture (entrées de liste ignorées, entrée sans note ignorée, champs extraits), `isRecommended` (2.5 → non, 3 → oui), flux illisible → `undefined` ;
  - e2e (`@fixture-feed`) : la 404 montre le titre, l'année, le tampon attendu, le lien vers la critique, l'affiche avec son texte alternatif, dans les deux langues ; sans pseudo ou avec un flux cassé, la page reste correcte ; `axe` sans violation ; avec `reducedMotion: "reduce"`, le ticket ne pivote pas au survol.
- **Documentation** : `docs/features/not-found.md` (fonctionnement, flux Letterboxd, fixture, chemins connus du proxy), lien depuis `CLAUDE.md` (Structure) et mise à jour de `docs/features/i18n-routing.md`.

## Laissé au builder

- Le découpage exact de `proxy.ts` et le nom de la fonction des chemins connus.
- Les valeurs fines de l'animation (angle maximal, profondeur du tampon), dans l'esprit de la maquette.
- Le format exact de la date sur la souche.
