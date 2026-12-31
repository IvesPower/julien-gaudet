# Accueil

La page `/` (`/fr`, `/en`) a trois écrans : le premier écran (avatar au bureau, accroche, présentation, raccourcis), le carrousel d'affiches « Par où commencer ? » et le bloc contact. Les textes et les affiches viennent de `content/home.json` ; changer une affiche ne touche pas au code.

## Le chemin du contenu

1. **Fichier** : `content/home.json`.
2. **Schéma** : [`lib/schemas.ts`](../../lib/schemas.ts) (`homeSchema`, `posterSchema`, `posterImageSchema`).
3. **Chargeur** : `getHome(locale)` dans [`lib/content.ts`](../../lib/content.ts) valide le fichier, résout les textes, relie chaque affiche à sa page et retrouve ses images dans les collections de photos.
4. **Page** : `app/[locale]/page.tsx` affiche [`components/home/`](../../components/home/) : `HomeHero` (et `UpcomingBanner`), `PosterCarousel` (et `PosterStack`, seul composant client), `ContactBlock`.

Les libellés d'interface (flèches, « Découvrir », « À venir », bloc contact, texte alternatif de l'avatar) sont dans `messages/*.json`, clé `HomePage`.

## `content/home.json`

- `hero.heading` : l'accroche, texte localisé. Un `\n` force le retour à la ligne (« Créatif, obstiné,\ncurieux. »).
- `hero.intro` : la phrase de présentation.
- `posters` : les affiches, dans l'ordre d'affichage, au plus une par section.

Une affiche :

- `section` : `experience`, `talks`, `projects`, `photo`, `podcast` ou `recommendations`. Elle fixe le lien (`/parcours`, `/conferences`, `/projets`, `/photo`, `/podcast`, `/recommandations`) et l'icône.
- `kicker`, `title`, `description`, `cta` : textes localisés.
- `image` (facultatif), au choix :
  - une photo existante : `{ "collection": "photos", "id": "market-vendor-bulbs" }` ou `{ "collection": "conferences", "id": "devlille-2026-1" }`. Un id inconnu fait échouer le build (`home.json: posters.N.image: unknown photo`) ;
  - un fichier propre à l'accueil ou au podcast : `{ "file": "home/experience.jpg", "width": 2000, "height": 1500 }`, servi depuis `public/home/` ou `public/podcast/`.
- `fit` : `cover` (l'image remplit l'affiche et peut être recadrée : c'est une illustration de section, décision du 30 novembre 2026) ou `contain` (logo entier, fondu sur le fond clair).

L'affiche `projects` n'a pas d'image : elle affiche les noms des projets lus dans `content/projets/`. L'affiche `recommendations` non plus : elle montre en éventail quatre couvertures du dernier mois (voir [`recommendations.md`](recommendations.md)).

Les images d'affiche sont décoratives (`alt=""`) : le lien est nommé par le titre (« Photo : ouvrir la page »).

## Bandeaux « À venir » et « Nouveau »

Sous la navigation, sur le premier écran, téléphone compris (les bandeaux y descendent le texte et rapetissent l'avatar) : la prochaine session de `content/conferences.json` (la plus proche parmi celles à venir), avec un lien vers son ancre sur `/conferences`. Sans session à venir, pas de bandeau. La page est régénérée chaque jour (`revalidate = 86400`), comme `/conferences`, pour que le bandeau suive le calendrier. Il défile avec le premier écran ; là où le navigateur sait lier une animation au défilement, il s'efface aussi sur les premiers 40 % de la hauteur d'écran.

Sous lui, ou à sa place sans session à venir, le bandeau « Nouveau » annonce les recos d'un mois pendant sept jours à partir de `publishedOn` (`content/recommandations/<AAAA-MM>.json`), avec un lien vers ce mois. Il a le même dessin et suit les mêmes règles ([`banner.tsx`](../../components/home/banner.tsx)). Comme la page est régénérée une fois par jour, il peut apparaître ou disparaître avec jusqu'à un jour de retard.

## Carrousel

Décision du 30 novembre 2026 (Julien) : le carrousel suit la maquette, infini et en profondeur.

- **Sans JavaScript** : une liste `<ol>` de liens dans une rangée horizontale à `scroll-snap`. Glisser au doigt, au trackpad, Maj + molette et Tab fonctionnent ; toutes les affiches montrent leur panneau.
- **Avec JavaScript** : `PosterStack` (composant client) remplace la liste par la pile de la maquette. L'affiche du centre est en taille pleine avec son panneau (description, appel à l'action) ; ses voisines rétrécissent (échelles 1 ; 0,8 ; 0,66), se touchent, passent derrière et s'assombrissent, avec leur titre. Au plus deux voisines de chaque côté sont visibles ; les autres sont `inert`. La pile boucle dans les deux sens : chaque affiche est rendue deux fois sur un anneau de 2 × N emplacements, pour que celle qui change de côté passe cachée. Flèches, points (décoratifs) et glisser à la souris ou au doigt ; un glisser ne suit pas le lien de l'affiche.
- **Mouvement** : la pile suit le pointeur en continu, sans laisser de vide. Sa position est un nombre d'affiches, fractionnaire en chemin ; [`lib/poster-stack.ts`](../../lib/poster-stack.ts) en déduit la place, la taille et l'ombre de chaque affiche, ainsi que la part de chaque point (`--share`), dont le trait rouille coule d'un point à l'autre. Relâchée, la pile rejoint l'affiche la plus proche ; lancée, elle peut en passer plusieurs. On peut la rattraper en route.
- Les affiches n'ont pas d'ombre portée, seulement le relief « pâte à modeler » intérieur (`--shadow-poster`).
- Avec `prefers-reduced-motion`, les flèches et le relâchement changent d'affiche sans mouvement.
- Sur un écran étroit, la hauteur des affiches est plafonnée pour que leurs voisines restent visibles.

## Bloc contact

Panneau rouille (titre, présentation, avatar qui salue, liens réseaux). L'avatar n'apparaît que si le panneau lui laisse une colonne à côté du texte (requête de conteneur, 560 px de contenu) ; sinon il recouvrirait le titre. À côté du panneau, le formulaire de contact (`ContactForm`, composant client qui fonctionne aussi sans JavaScript) : voir [`contact.md`](contact.md). L'icône et les liens réseaux, en verre sombre sur la rouille, retirent leur flou (`backdrop-filter: none`), qui la rendrait rouge vif. Liens réseaux : LinkedIn, puis Sessionize et Instagram seulement s'ils sont renseignés dans `profile.json`. Le bouton Contact de la navigation mène à cette section (`/#contact`).

## Images de l'interface

- `public/avatars/desk.webp` (premier écran, préchargé) et `public/avatars/wave.webp` (bloc contact, décoratif), WebP transparents exportés du canvas des maquettes.
- `public/podcast/pizza-ananar.webp` : logo du podcast, aussi pour la page Podcast.
- `public/home/experience.jpg` : visuel de l'affiche Parcours.
