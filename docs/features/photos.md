# Photos

Les photos de la page `/photo` vivent dans `public/photos/` (fichiers servis) et `content/photos.json` (une entrée par photo). Les données calculées sont tenues à jour par `pnpm photos:meta`, les textes sont écrits à la main. Ajouter une photo ne touche pas au code.

Une seconde collection, les photos de conférences, suit exactement le même traitement : voir « Les collections ».

## Le chemin d'une photo

1. **Original** : un JPEG dans un dossier hors du dépôt (par exemple `~/Desktop/photos`). Les originaux ne sont jamais modifiés ni renommés.
2. **Script** : `pnpm photos:meta <dossier>` produit le fichier servi dans `public/photos/<id>.jpg` et crée ou met à jour l'entrée dans `content/photos.json`.
3. **Textes** : à la main, dans `content/photos.json` (voir plus bas).
4. **Schéma** : [`lib/schemas.ts`](../../lib/schemas.ts) (`photoSchema`, `photosSchema`) décrit une entrée. Le type `Photo` en est dérivé.
5. **Chargeur** : `getPhotos(locale)` dans [`lib/content.ts`](../../lib/content.ts) valide le JSON, vérifie que `file` vaut `<id>.jpg` et que le fichier existe dans `public/photos/`, puis résout les textes dans la langue de la page.
6. **Page statique** : `app/[locale]/photo/page.tsx` met toutes les photos dans la page avec [`components/photo/photo-figure.tsx`](../../components/photo/photo-figure.tsx) (`next/image`, largeur et hauteur réelles, jamais de recadrage, ancre `#<id>`) et, sous chaque photo, la légende, une ligne « lieu · date », les données de prise de vue et le crédit. Le lien Instagram n'apparaît que si `instagram` est renseigné dans `content/profile.json` (URL facultative).

## La page Photo

Sans JavaScript, toutes les photos sont empilées dans l'ordre de `photos.json` ; sur ordinateur, le rail de vignettes à gauche sert de sommaire (chaque vignette est un lien vers l'ancre de sa photo). Avec JavaScript, à toutes les largeurs, une seule photo est affichée, entière (`object-fit: contain`). Cette mise en page s'applique dès le premier affichage (`@media (scripting: enabled)`) : avant l'hydratation, le cadre est vide avec l'indicateur de chargement, et la place des boutons ↑ et ↓ du rail est déjà réservée.

Le code est dans [`components/photo/`](../../components/photo/) : `photo-selection.tsx` (ordre, photo affichée, clavier, balayage, chargement), `use-autoplay.ts` (défilement automatique), `photo-rail.tsx` (rail ou bande), `photo-controls.tsx` (barre de contrôles, barre de temps), `photo-loader.tsx`. La logique pure est dans [`lib/photo-order.ts`](../../lib/photo-order.ts), [`lib/photo-rail.ts`](../../lib/photo-rail.ts) et [`lib/countdown.ts`](../../lib/countdown.ts).

- **Ordre** : mélangé à chaque visite, dans le navigateur. La photo d'arrivée n'est jamais celle de la visite précédente (retenue dans `localStorage`, clé `photo:last-arrival` ; sans stockage possible, on mélange sans exclure). Le rail, le compteur `01 / 90`, les flèches et le clavier suivent cet ordre et bouclent aux extrémités.
- **Lien partagé** : une ancre connue (`/photo#<id>`) ouvre sa photo en tête de l'ordre, défilement automatique en pause. Une ancre inconnue (ou `#main`, le lien d'évitement) ne change rien.
- **Adresse** : l'URL suit les choix du visiteur (`#<id>`, sans nouvelle entrée d'historique) : vignette, flèche, touche, balayage, Hasard. Le défilement automatique ne la change pas : un rechargement arrive sur une nouvelle photo.
- **Défilement automatique** : activé à l'arrivée, une photo toutes les 10 s, avec un bouton lecture / pause et une fine barre de temps sous la photo. Si le visiteur demande moins d'animations (`prefers-reduced-motion: reduce`), la barre de temps est masquée, sur la page comme en pleine page (sans animation, elle paraîtrait toujours pleine) ; le diaporama continue. Le compte à rebours repart à chaque choix du visiteur, à chaque défilement du rail et à l'ouverture ou à la fermeture de la pleine page (une barre qui apparaît en cours de route partirait de zéro, pas le minuteur) ; il se met en pause tant que la photo charge, que la souris est sur la photo ou sa légende, ou que l'onglet est caché.
- **Hasard** : un bouton saute à une autre photo tirée au hasard.
- **Rail** (ordinateur) : la molette, le doigt et le glisser à la souris le font défiler librement ; un clic choisit. La vignette choisie se recentre quand la photo change (près d'un bout, le rail s'arrête sur sa première ou sa dernière vignette, sans espace vide, sur ordinateur comme sur la bande du téléphone), sauf dans les 3 s qui suivent un défilement du rail par le visiteur. Seule la vignette choisie est dans l'ordre de tabulation, et le focus la suit.
- **Pleine page** : un clic (ou un toucher) sur la photo affichée, ou le bouton « Voir en pleine page », l'ouvre dans un `<dialog>` modal qui couvre la fenêtre, fond presque noir, photo entière à la largeur de la fenêtre ([`components/photo/photo-full-page.tsx`](../../components/photo/photo-full-page.tsx)). En bas : lecture / pause, ← → et le compteur ; × en haut à droite. Les touches et le balayage gauche / droite changent de photo ; Échap, ×, un clic hors de la photo ou un balayage vers le bas ferment, et l'on retrouve la page sur la photo regardée. Le diaporama continue, avec sa barre de temps au bord inférieur de la fenêtre (blanche, 4 px, sans capter les clics ; absente quand le diaporama est coupé) ; ouvrir ou fermer ne change pas l'URL ; la page derrière ne défile pas.
- **Tablette et petite fenêtre** (761 à 1200 px) : les contrôles passent sous la légende, qui garde ainsi toute la largeur. Sous 1000 px, ils tiennent sur deux lignes : les boutons, puis Instagram et ©.
- **Téléphone** (760 px et moins) : la photo, sa légende, une bande horizontale de vignettes, puis les contrôles (Instagram et © en dessous). Balayer la photo vers la gauche ou la droite passe à la suivante ou à la précédente.
- **Chargement** : un petit script en ligne, juste après la liste des photos ([`lib/early-photo.ts`](../../lib/early-photo.ts)), tire la photo d'arrivée et lance son chargement sans attendre les scripts de la page, qui reprennent ensuite ce choix (`window.earlyPhoto`) et mélangent le reste. S'il échoue, ou si le visiteur arrive d'une autre page du site, la page tire la photo elle-même. Un indicateur fait partie de chaque photo : centré sur elle, il apparaît après 200 ms si elle n'est pas encore arrivée (avant l'hydratation, le cadre vide montre le même indicateur) ; dès qu'elle l'est, la suivante dans l'ordre est préchargée à la même taille.

Les vignettes gardent le ratio de leur photo (`aspect-ratio` exact : 130 px de large sur ordinateur, 72 px de haut sur téléphone).

## Le script `pnpm photos:meta <dossier>`

`<dossier>` est le dossier des originaux (`~` est accepté). Seuls les `.jpg` et `.jpeg` sont traités, les autres fichiers sont signalés et ignorés. Les fichiers cachés (dont le nom commence par un point) et les sous-dossiers sont ignorés sans rien signaler.

Pour chaque original :

- **Nouvelle photo** : l'`id` est dérivé du nom du fichier (minuscules, sans accents, tirets) et l'entrée est ajoutée à la fin du tableau, avec `alt` vide.
- **Photo connue** (même `source`) : le fichier servi n'est régénéré que si l'original a changé (empreinte SHA-256) ou si le fichier servi manque.

### Fichier servi

JPEG, bord long de 2 560 px au plus (jamais d'agrandissement), qualité 90 (mozjpeg), sRGB, orientation EXIF appliquée, **sans aucune métadonnée** (ni EXIF, ni GPS, ni XMP, ni IPTC). Le GPS des originaux n'est jamais lu par le script et n'est jamais écrit dans `photos.json`.

### Ce que le script écrit

À la création, le script écrit `file` (`<id>.jpg`) et `source` ; `file` ne change ensuite que lors d'un renommage d'`id` (voir « Renommer un `id` ») et `source` n'est jamais réécrit. À chaque passage, pour les entrées dont l'original est présent, il rafraîchit `sourceHash`, `width`, `height`, `blurDataURL` (placeholder flou de 16 px en WebP), `takenAt` (`YYYY-MM-DD`) et `exif` (`camera`, `lens`, `focalLength`, `aperture`, `exposureTime`, `iso`). Si l'original n'a plus de date ou de données de prise de vue, le champ disparaît.

### Ce que le script ne touche jamais

`alt`, `caption`, `place`, `credit`, un `id` déjà écrit, l'ordre du tableau (l'ordre du fichier est l'ordre d'affichage), les originaux et les fichiers de `public/photos/` qu'il ne connaît pas (il ne supprime rien).

### Le rapport

Le script affiche une ligne par catégorie non vide, ou `Everything is up to date.` :

- `Added`, `Updated` (fichier servi régénéré), `Renamed` ;
- `Original missing` : une entrée dont l'original n'est plus dans le dossier (elle est conservée telle quelle) ;
- `Ignored files` : fichiers non JPEG du dossier ;
- `Unknown cameras` : boîtier absent de la table de noms, affiché tel que l'EXIF le donne ;
- `Served files matching no entry` : fichiers orphelins de `public/photos/`, jamais supprimés ;
- `Missing alt text (fill in photos.json)` : entrées dont `alt.fr` ou `alt.en` est vide.

## Les collections

`pnpm photos:meta [--collection gallery|conferences] <dossier>`. Sans option, la collection est `gallery` et le résultat est celui décrit plus haut. Les collections sont déclarées dans [`lib/photos/collections.ts`](../../lib/photos/collections.ts) :

| Collection    | Données                          | Fichiers servis       |
| ------------- | -------------------------------- | --------------------- |
| `gallery`     | `content/photos.json`            | `public/photos/`      |
| `conferences` | `content/conference-photos.json` | `public/conferences/` |

Traitement, schéma `Photo`, règles de fusion et rapport sont identiques. Les `id` sont uniques dans chaque collection. La galerie est lue par `getPhotos`, la collection des conférences par `getConferencePhotos`, et ses photos sont rattachées aux sessions de `content/conferences.json` par leur `id` (voir [`talks.md`](talks.md)).

## Écrire les textes

Dans `content/photos.json`, à la main :

- `alt` : `{ "fr": "…", "en": "…" }`, **obligatoire** dans les deux langues. Le script laisse `""`, le build refuse.
- `caption`, `place` : textes localisés facultatifs, comme dans [`content.md`](content.md) (`{ "fr", "en" }`, repli sur le français avec `lang="fr"` si `en` manque).
- `credit` : nom du photographe, facultatif. Il doit être renseigné pour une photo prise par quelqu'un d'autre (un organisateur, un confrère) : le script ne peut pas le vérifier, c'est une règle de contenu.
- `creditUrl` : URL facultative du photographe. Le crédit devient alors un lien. Valide dans les deux collections.

## Renommer un `id`

Changer l'`id` à la main dans `content/photos.json`, puis relancer `pnpm photos:meta <dossier>`. Le script renomme le fichier servi en `<nouvel id>.jpg`, met `file` à jour et l'indique dans `Renamed`. Il refuse si un autre fichier ou une autre entrée porte déjà ce nom. Si un renommage échoue en cours de route, relancer suffit : le script reprend un fichier déjà renommé.

Le nouvel `id` change l'ancre `#<id>` et l'URL de l'image : les anciens liens vers `/photo#<ancien-id>` ne pointent plus nulle part.

## Retirer une photo

Supprimer à la main son entrée dans `content/photos.json` **et** son fichier dans `public/photos/`. Le script ne supprime jamais rien : s'il reste un fichier sans entrée, il le signale dans `Served files matching no entry`. Si l'original est encore dans le dossier source, le script recréera l'entrée au prochain passage : le retirer du dossier aussi.

## Ce qui fait échouer le build

`getPhotos` (et `getProfile` pour le lien Instagram) lève une `ContentError` qui nomme le fichier et le champ :

- `alt.fr` ou `alt.en` vide ou absent ;
- un champ inconnu, une `creditUrl` qui n'est pas une URL, une date qui n'est pas `YYYY-MM-DD`, un `id` qui n'est pas en kebab-case ;
- deux entrées avec le même `id` ou la même `source` ;
- un `file` différent de `<id>.jpg` (message : lancer `pnpm photos:meta`) ;
- un fichier absent de `public/photos/` ou, pour la collection des conférences, de `public/conferences/` (`missing file public/<dossier>/<fichier>`) ;
- `instagram` qui n'est pas une URL.

Le script lui-même échoue, sans modifier `photos.json` (des fichiers servis ont pu être renommés avant), si deux photos obtiendraient le même `id`.

## Poids du dépôt

`public/photos/` pèse environ 80 Mo pour 90 photos (JPEG qualité 90 mozjpeg, 2 560 px). Les originaux restent hors du dépôt. Si la galerie grossit beaucoup, les fichiers pourront migrer vers un stockage objet (Cloudflare R2) sans changer le code d'affichage.

## Réglages `next/image` et quota Vercel

Dans [`next.config.ts`](../../next.config.ts) : `qualities: [90]` (aucune autre qualité n'est acceptée, d'où `quality={90}` sur chaque image), formats `image/avif` puis `image/webp`, `deviceSizes: [640, 828, 1080, 1200, 1600, 2048, 2560]` (828 et 1200 évitent aux téléphones de charger une image bien plus grande que leur écran). Les `sizes` de `PhotoFigure` annoncent la largeur d'affichage de la photo : 1 220 px à partir de 1 472 px d'écran (la page s'arrête à 1 440 px), la largeur de la fenêtre moins 252 px entre 761 et 1 471 px, toute la largeur sur téléphone.

Quota : le plan Hobby inclut 5 000 transformations d'images par mois. Chaque combinaison photo × largeur × format compte une fois. Au pire, 90 photos × 7 largeurs × 2 formats font 1 260 transformations, et en pratique beaucoup moins, car chaque écran n'en demande qu'une partie.

### Cache et remplacement d'une photo

Ce que disent les documentations :

- Next.js : l'expiration d'une image optimisée est le maximum entre `minimumCacheTTL` et le `Cache-Control` de l'image source. Il n'y a pas d'invalidation intégrée, sauf en changeant le `src`.
- Vercel : le cache est indexé par l'image source, et s'invalide par image source avec `vercel cache invalidate --srcimg /photos/<fichier>` ([doc](https://vercel.com/docs/caching/cdn-cache/debug-cache-issues), [CLI](https://vercel.com/docs/cli/cache)).
- Les images optimisées survivent-elles aux déploiements ? **Non confirmé** : la documentation ne le dit pas explicitement.

Règle pratique : quand le contenu d'une photo change sous le même `id`, soit changer son `id` (nouveau `src`, donc nouvelle entrée de cache), soit invalider cette image source avec la commande ci-dessus.
