# Page Recommandations : design

21 décembre 2026 · nouveau lot, hors roadmap initiale (idée de Julien du 20 décembre 2026, notée au lot 5) · brief : document de conception local, roadmap « Recommandations culturelles » · maquettes : piste A « Vitrine » validée dans la conversation du 21 décembre 2026 (`.superpowers/brainstorm/96614-1797880222/content/recos-layout.html`) · chantier précédent : [page 404](2026-12-20-not-found-design.md)

## Intention

La culture fait partie de l'identité de Julien au même titre que son parcours : ce qu'il regarde, lit, écoute et joue complète son « CV ». La page Recommandations le montre, mois après mois, et doit pouvoir être envoyée telle quelle à un ami ou à un collègue : elle se comprend sans explication.

Julien accepte que la page ressemble à un blog (le document de conception exclut un blog) : c'est un choix assumé, dans le format qu'il a trouvé. Le risque d'une page qui grandit chaque mois est l'abandon ; tout le design vise donc à rendre la mise à jour mensuelle courte : un script fait le travail pénible, un skill Claude du projet pilote le tout à partir des infos que Julien donne en vrac.

## Objectifs

- **Une section à part entière**, au même niveau que Parcours, Conférences, Projets, Photo et Podcast : lien « Recos » / « Picks » dans la navigation, après Podcast (barre et menu burger), affiche dans le carrousel de l'accueil, route traduite `/fr/recommandations` et `/en/recommendations`, image de partage, sitemap, scénarios BDD et `axe`.
- **Structure de la page (piste A « Vitrine »)**, de haut en bas :
  1. Titre « Recommandations » / « Recommendations » et une phrase d'introduction, lien Letterboxd du profil.
  2. **Le mois en haut** : le dernier mois publié (pas forcément le mois du calendrier). Les coups de cœur en grandes cartes « pâte à modeler » (`clayLight`), une rangée de 4 sur ordinateur. Puis les autres œuvres en petites fiches avec un tampon « Recommandé » / « Déconseillé », et la playlist Apple Music du mois sur une carte rouille (`clayAccent`).
  3. **Les mois précédents**, du plus récent au plus ancien, repliés (une ligne par mois avec un résumé « 3 coups de cœur · 2 recommandés · 1 déconseillé ») ; déplié, un mois a la même mise en page que le mois en haut.
  4. **Le récap par année**, de la plus récente à la plus ancienne : top films de l'année classé (les 10 premiers en affiches numérotées, la suite en liste numérotée repliée), rattrapages de l'année (liste), chaque film avec sa note en étoiles quand `ratings.csv` la donne, puis les coups de cœur de l'année en livres, séries et jeux (repris des mois de l'année).
- **Une fiche par œuvre** : couverture, catégorie, titre, année, créateur (réalisateur, auteur, studio), plateforme pour les séries et les jeux, note sur 5 en étoiles (demi-étoiles comprises), lien externe, et une phrase de Julien, facultative (« pourquoi »).
- **Quatre catégories** : film, série, livre, jeu vidéo. Plus une playlist Apple Music par mois, facultative.
- **Le verdict** :
  - **Recommandé** si la note est strictement supérieure à 2,5, **Déconseillé** sinon : calculé, même règle que la 404 (`isRecommended`) ;
  - **Coup de cœur** : choisi par Julien, indépendant de la note. Un coup de cœur est forcément recommandé (note > 2,5), le schéma le vérifie.
  - Un mois peut ne contenir que des déconseillés ; la page doit rester belle dans ce cas (pas de rangée de coups de cœur vide).
- **Ancres** : chaque mois (`#2026-12`) et chaque année (`#2026`) ; un lien vers un mois replié ouvre ce mois.
- **Le lot sort avec du vrai contenu** : novembre 2026 (mois terminé, choix de Julien du 28 décembre 2026), rempli avec Julien grâce au skill (son premier usage), et les récaps 2025 et 2026 tirés de son export. Les scénarios BDD tournent sur ce contenu, comme pour les autres pages. Sans aucun mois publié, la page affiche une phrase d'attente _(choix de Claude ; cas qui ne doit pas arriver en production)_.
- **Mise à jour aidée** :
  - un script `pnpm recos:add` qui prépare une fiche et sa couverture (détail plus bas) ;
  - un script `pnpm recos:recap` qui lit les listes de l'export Letterboxd ;
  - un skill de projet `.claude/skills/recommandations/SKILL.md` : Julien donne les infos du mois en vrac, Claude lance les scripts, complète le fichier, demande ce qui manque, vérifie (`pnpm test`, build, rendu), et prépare la PR.

## Non-objectifs

- Les critiques longues : une phrase au plus par œuvre.
- Un lecteur Apple Music intégré : un simple lien avec la pochette (pas de JavaScript ni de cookies tiers ; les mentions légales ne parlent que du cookie de langue).
- Récupérer les données au build depuis des services externes (Letterboxd, Open Library, TMDB, IGDB) : tout est dans le dépôt.
- Les clés TMDB (séries) et IGDB (jeux) : pas maintenant. Pour une série ou un jeu, Julien (ou Claude) fournit l'adresse d'une image. À reconsidérer si c'est pénible.
- Une page par mois ou par œuvre : tout est sur une page, avec des ancres.
- Les données structurées (`ItemList`, `Review`) : pas dans ce lot.
- Le globe 3D, le reste de l'audit axe/Lighthouse : autres lots.

## Contraintes

- Celles du projet (CLAUDE.md) : page statique (`generateStaticParams`), JavaScript client au strict nécessaire, CSS Modules et tokens de `app/tokens.css` uniquement, `next/image`, WCAG AA, `prefers-reduced-motion`, contenu dans `content/` validé par Zod, aucun contenu en dur dans la page. **Ajouter un mois ne touche pas au code.**
- Langues : tout le texte d'interface dans `messages/`. Le titre d'une œuvre et la phrase de Julien existent en français, la version anglaise est facultative et retombe sur le français (règle du site).
- Flux Letterboxd (vérifié le 20 décembre 2026, voir le design de la 404) : une dizaine d'entrées seulement, champs `letterboxd:filmTitle`, `letterboxd:filmYear`, `letterboxd:memberRating`, `letterboxd:watchedDate`, `link`, affiche dans la `description` (`a.ltrbxd.com`). Le flux d'une liste est bloqué (403).
- Export Letterboxd (vérifié sur l'export de Julien du 21 décembre 2026, non documenté par Letterboxd) : un dossier `lists/` avec un CSV par liste (`mon-top-2025`, `mon-top-2026`, `mes-rattrapages-2025`, `mes-rattrapages-2026`…). Chaque fichier commence par une ligne `Letterboxd list export v7`, un bloc décrivant la liste (`Date,Name,Tags,URL,Description`), une ligne vide, puis les films : `Position,Name,Year,URL,Description`, où `URL` est un lien court `https://boxd.it/…` propre au film. `ratings.csv` (`Date,Name,Year,Letterboxd URI,Rating`) donne la note de chaque film avec le même lien court. Volumes : environ 60 films par top annuel, 15 à 20 rattrapages.
- Open Library : couverture d'un livre par ISBN, sans clé (`covers.openlibrary.org/b/isbn/<isbn>-L.jpg`), métadonnées par l'API Books.
- Les couvertures sont des œuvres protégées, affichées comme illustration de la recommandation, en petite taille, avec un lien vers la source.

## Approches

Comment un mois est rempli, surtout les couvertures :

| Approche                                       | Principe                                                                                                                 | Pour                                                                                     | Contre                                                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 1. Tout à la main                              | Un JSON par mois, couvertures déposées à la main                                                                         | Rien à coder côté outils                                                                 | Chercher, renommer, redimensionner 6 à 8 images par mois : la corvée qui fait abandonner                          |
| **2. À la main, aidé par un script (retenue)** | `pnpm recos:add` remplit la fiche et télécharge la couverture dans le dépôt ; Julien ajoute la phrase et le coup de cœur | Garde « le contenu vit dans le dépôt, publier = un commit » ; aucune dépendance au build | Séries et jeux semi-manuels (adresse d'image à fournir)                                                           |
| 3. Le build va tout chercher                   | Le JSON ne contient que des identifiants                                                                                 | Moins de fichiers                                                                        | Chaque déploiement dépend de 4 services et de clés ; une note changée sur Letterboxd change la page sans décision |

Julien a choisi la 2, complétée par un skill Claude du projet pour piloter la mise à jour.

## Ce qui est décidé

### Contenu

**Un fichier par mois** : `content/recommandations/<AAAA-MM>.json` (le nom donne le mois ; un nom invalide fait échouer la lecture, comme les projets mal nommés). Forme indicative :

```json
{
  "playlist": {
    "url": "https://music.apple.com/…",
    "cover": {
      "file": "recommandations/2026-12/playlist.webp",
      "width": 600,
      "height": 600
    }
  },
  "items": [
    {
      "id": "perfect-days",
      "category": "film",
      "title": { "fr": "Perfect Days" },
      "year": 2023,
      "creator": "Wim Wenders",
      "rating": 4.5,
      "favorite": true,
      "note": {
        "fr": "Le film qui m'a donné envie de ranger ma vie.",
        "en": "…"
      },
      "url": "https://letterboxd.com/ivespower/film/perfect-days/",
      "cover": {
        "file": "recommandations/2026-12/perfect-days.webp",
        "width": 600,
        "height": 900
      }
    }
  ]
}
```

- `category` : `film`, `series`, `book`, `game`.
- `rating` : de 0,5 à 5 par pas de 0,5 (obligatoire : Julien note tout).
- `favorite` : facultatif, `false` par défaut ; refusé si `rating` ≤ 2,5.
- `platform` : facultatif (séries, jeux), ex. « Apple TV+ », « PC, Switch ».
- `note` : facultative ; `en` facultatif.
- `title` : `fr` obligatoire, `en` facultatif (« Klara et le Soleil » / « Klara and the Sun »).
- `cover` : fichier sous `public/recommandations/<AAAA-MM>/`, dimensions écrites par le script.
- `playlist` : facultative.
- Ordre d'affichage : coups de cœur d'abord, puis l'ordre du fichier.

**Un fichier de récap par année**, facultatif : `content/recommandations/recap/<AAAA>.json`, écrit par `pnpm recos:recap` : `topFilms` (classés) et `catchUps`, chaque film avec titre, année, lien et couverture si on en a une. Les coups de cœur de l'année en livres, séries et jeux ne sont pas stockés : ils sont calculés depuis les mois de l'année. Une année apparaît dans le récap dès qu'elle a un mois publié ou un fichier de récap.

### Scripts

- **`pnpm recos:add <mois> <catégorie> <source>`** (interface exacte au choix du plan) :
  - film : lit le flux Letterboxd du profil (`profile.json`) et retrouve le film (par titre ou lien) : titre, année, note, lien vers la critique, affiche ; si le film n'est plus dans la dizaine d'entrées du flux, accepte un lien d'affiche fourni à la main ;
  - livre : ISBN → Open Library (titre, auteur, année, couverture) ;
  - série, jeu : adresse d'image fournie ; titre, année, créateur, plateforme et note passés en arguments ou complétés ensuite dans le JSON ;
  - dans tous les cas : télécharge la couverture, la convertit en WebP (`sharp`, déjà utilisé par `photos:meta`) à une taille raisonnable, écrit le fichier sous `public/recommandations/<mois>/<id>.webp` et ajoute ou met à jour la fiche dans le JSON du mois.
- **`pnpm recos:recap <année> <dossier de l'export>`** : lit `lists/mon-top-<année>.csv`, `lists/mes-rattrapages-<année>.csv` et `ratings.csv` (format ci-dessus), écrit `recap/<année>.json` (rang, titre, année, lien `boxd.it`, note). Une liste absente est simplement omise.
- Les deux scripts sont testés par Vitest sur des fixtures (flux, réponse Open Library, CSV), sans réseau.

### Skill du projet

`.claude/skills/recommandations/SKILL.md` décrit la mise à jour mensuelle : à partir des infos données par Julien (en vrac, dans la conversation), lancer `recos:add` pour chaque œuvre, compléter les phrases et coups de cœur, demander ce qui manque (note, phrase anglaise, image d'une série), vérifier le rendu de la page, lancer les tests, puis brancher, commiter et ouvrir la PR selon les règles du projet. Même chose une fois par an pour le récap.

### Page

- `app/[locale]/recommandations/page.tsx`, prérendue, sans `revalidate` (tout vient du dépôt).
- Mois précédents repliés avec `<details>` (fonctionne sans JavaScript). Un petit script client ouvre le `<details>` visé par l'ancre de l'URL.
- Le tampon reprend le style de celui de la 404 (un composant partagé si c'est simple).
- Sur téléphone (≤ 760 px) : coups de cœur en une colonne (ou deux), fiches empilées, rang du top films en défilement horizontal.
- `next/image` pour toutes les couvertures, texte alternatif FR/EN construit à partir du titre (« Couverture de … » / « Cover of … »).

### Section du site

- `i18n/routing.ts` : `"/recommandations": { fr: "/recommandations", en: "/recommendations" }`.
- Navigation : sixième lien « Recos » / « Picks », après Podcast. La barre doit tenir à toutes les largeurs au-dessus du point de bascule ; sinon le menu burger arrive plus tôt (valeur à vérifier dans le plan).
- Accueil : `homeSectionSchema` gagne la section, `content/home.json` une affiche. **Son visuel est une mosaïque des couvertures du dernier mois publié** (elle change chaque mois sans toucher à `home.json`), résolue au build comme l'affiche des projets. Mise en page choisie par Julien sur maquette : **l'éventail**, quatre couvertures entières qui se chevauchent sur la pâte à modeler terracotta, coup de cœur devant.
- `opengraph-image.tsx` de la page, entrée du sitemap, `isKnownPath` si besoin.
- Mentions légales : une ligne sur les couvertures et affiches (« © leurs ayants droit »).
- Doc : `docs/features/recommendations.md`, entrée dans le CLAUDE.md du projet (structure et commandes), roadmap du document de conception.

### Récap sans liste Letterboxd ni affiche _(choix de Claude)_

- Tant qu'une année n'a pas de fichier de récap (l'année en cours), sa partie films montre les coups de cœur films de ses mois, sous le titre « Coups de cœur films » ; dès que `recap/<année>.json` existe, le top classé et les rattrapages les remplacent.
- Seuls les 10 premiers du top ont une affiche. `recos:recap` reprend celle d'un film déjà présent dans un mois (même titre et même année : les liens diffèrent entre le flux et l'export) ; sinon, le skill demande une adresse d'image et la passe au script, comme pour une série. Pas de lecture des pages de Letterboxd.
- Un film sans affiche s'affiche comme dans la maquette : un bloc `--color-text` au format 2:3 avec le titre, et son rang.

## Laissé au builder

- Les noms des composants, la découpe des fichiers, l'interface exacte des scripts.
- La taille des couvertures (bord long autour de 600 px), la qualité WebP.
- Les valeurs fines de mise en page dans l'esprit de la maquette A, et le comportement exact sur téléphone.
- L'organisation des scénarios Gherkin.
