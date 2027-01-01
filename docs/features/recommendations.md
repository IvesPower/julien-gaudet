# Recommandations

La page `/recommandations` (`/fr/recommandations`, `/en/recommendations`) montre ce que Julien regarde, lit, écoute et joue, en trois onglets : ses recos du mois, le top d'une année et ses rattrapages, puis ses profils. Le mois et l'année se choisissent en faisant défiler la fin du titre, comme une roulette. Les mois viennent de `content/recommandations/` ; les tops et les rattrapages suivent ses listes Letterboxd, chaque jour.

Le plus simple est de donner les œuvres à Claude : le skill du projet [`recommandations`](../../.claude/skills/recommandations/SKILL.md) lance les commandes ci-dessous et demande ce qui manque.

## Le chemin du contenu

1. **Fichiers** : `content/recommandations/<AAAA-MM>.json` (un mois) et `content/recommandations/recap/<AAAA>.json` (un récap). Couvertures dans `public/recommandations/`.
2. **Schémas** : [`lib/schemas.ts`](../../lib/schemas.ts) (`recoMonthSchema`, `recoItemSchema`, `recapSchema`).
3. **Chargeur** : [`lib/recommendations.ts`](../../lib/recommendations.ts), `getRecommendations(locale, live)` pour la page et `getLatestCovers(limit)` pour l'accueil. Les tests unitaires échouent si une couverture manque dans `public/` : la page, régénérée chaque jour dans une fonction sans ces fichiers, ne peut pas le vérifier.
4. **Page** : `app/[locale]/recommandations/page.tsx` et [`components/recommendations/`](../../components/recommendations/).

## Un mois

Une œuvre (`items`) :

- `id` : kebab-case, unique dans le mois, tiré du titre français.
- `category` : `film`, `series`, `book` ou `game`.
- `title` : texte localisé ; `creator` : réalisation, auteur ou studio ; `platform` (facultatif) ; `year` : l'année de l'édition lue pour un livre.
- `rating` : de 0,5 à 5, par demi-étoile.
- `favorite` (facultatif) : coup de cœur, choisi par Julien, seulement au-dessus de 2,5.
- `note` (facultatif) : la phrase de Julien, citée telle quelle. Sans version anglaise, elle reste en français sur la page anglaise, marquée `lang="fr"`.
- `url` et `cover` (`file`, `width`, `height`).

`playlist` (facultatif) : lien Apple Music et pochette.

`publishedOn` (facultatif, `AAAA-MM-JJ`) : jour de sortie du mois. L'accueil l'annonce pendant sept jours à partir de ce jour (voir [`home.md`](home.md)). `pnpm recos:add` écrit la date du jour en créant le fichier ; la corriger à la main si le mois sort plus tard. La date ne cache pas le mois : il est sur la page dès sa mise en ligne.

**Le verdict est calculé** : coup de cœur si `favorite`, recommandé au-dessus de 2,5, déconseillé à 2,5 ou moins. Un mois sans coup de cœur est valable.

Mise en page (« Vitrine ») : les coups de cœur en grand (à plat s'il y en a un ou deux, trois sur une seule ligne qui prend toute la largeur, par rangées de quatre au-delà ; une seule colonne sur téléphone), puis les autres œuvres, et la playlist en vinyle sur toute la largeur. Un tag (icône et couleur) distingue films, livres, séries et jeux. Une année n'apparaît que si elle a un top, des rattrapages ou un coup de cœur.

## Les onglets

[`fan-tabs.tsx`](../../components/recommendations/fan-tabs.tsx) affiche une partie à la fois. Chaque onglet est un éventail des trois premières affiches de sa partie, pour le mois ou l'année choisis ; l'onglet ouvert se déploie et reprend ses couleurs. Au-dessus de 1000 px de large, les éventails sont empilés à gauche et la partie ouverte est à leur droite, fermée par « Mes profils ». Ils restent à l'écran, centrés dans la hauteur de la fenêtre, pendant le défilement (sauf si la fenêtre fait moins de 590 px de haut) et rapetissent pour tenir tous les trois ; changer de partie ramène en haut de la nouvelle. En dessous de 1000 px, ils restent côte à côte au-dessus d'elle. L'ancre de l'URL dit quoi ouvrir ([`lib/reco-tabs.ts`](../../lib/reco-tabs.ts)) :

- `#2026-11` : les recos d'un mois ;
- `#2026` : le top d'une année ;
- `#rattrapages-2026` : ses rattrapages. Une ancre inconnue ouvre le premier onglet.

Tops et rattrapages gardent la même année quand on passe de l'un à l'autre. Sans JavaScript, les éventails sont des liens et les trois parties restent sur la page. Avec `prefers-reduced-motion`, ils s'ouvrent sans mouvement. Le titre principal de la page (« Recommandations ») n'est lu que par les lecteurs d'écran : à l'œil, chaque onglet a le sien.

## La roulette

[`period-explorer.tsx`](../../components/recommendations/period-explorer.tsx) affiche un seul mois (« Mes recos Novembre 2026 ») et une seule année (« Mon top 2026 ») à la fois. On tourne à la molette (un cran, une ligne ; au bout, la page défile de nouveau), au doigt, avec les flèches à l'écran ou au clavier (↑ plus récent, ↓ plus ancien, Début, Fin), et l'URL suit. Sans JavaScript, tous les mois et toutes les années restent sur la page. **Avec un seul mois ou une seule année, il n'y a pas de roulette**, seulement le titre.

L'ancienne liste s'efface, puis la nouvelle arrive élément par élément (attribut `data-enter`). Au clavier, le changement est immédiat. Avec `prefers-reduced-motion`, il ne reste qu'un fondu. La page Podcast utilise le même composant pour ses saisons.

## Les affiches

[`poster-frame.tsx`](../../components/recommendations/poster-frame.tsx) met chaque affiche entière dans un cadre 2:3, centrée, avec la même image floutée et presque transparente derrière, comme une ombre colorée. La première affiche du mois affiché à l'arrivée se charge tout de suite, en priorité ; les autres, à l'approche de l'écran. [`ranked-films.tsx`](../../components/recommendations/ranked-films.tsx) affiche un classement, une affiche par film : le top 3 en podium (le premier au centre, sauf pour les rattrapages, sans podium), la suite jusqu'au 10e en petites affiches (trois par ligne sur téléphone), puis les autres, repliés sous « Les films 11 à … ». Les cartes et les affiches grandissent un peu sous la souris, sauf avec `prefers-reduced-motion`.

## Les profils

En bas de page, sur une carte rouille, une phrase (`profilesText` dans `messages/*.json`, à adapter si un profil change) puis les liens. Ils viennent de `content/profile.json` : `letterboxd` (pseudo), `babelio` et `appleMusic` (adresse complète du profil). Un lien n'apparaît que s'il est renseigné.

## Commandes

```bash
pnpm recos:add 2026-11 film "Club Kid" --creator "Jordan Firstman" --favorite
```

- **Film** : note, année, affiche et lien viennent du flux Letterboxd, qui ne garde qu'une dizaine de films. Pour un film plus ancien, donner `--title`, `--cover`, `--year`, `--rating` et `--url`.
- **Livre** : `book <isbn>` interroge Open Library. Pour une édition qu'il ne connaît pas (fréquent en français), donner `--title`, `--year`, `--creator`, `--url` et `--cover` : il n'est alors pas interrogé.
- **Série, jeu** : tout à la main. **Playlist** : `playlist <url> --cover <pochette>`.
- `--cover` accepte une URL ou un fichier local, utile pour une image à détourer. Le script l'enregistre en WebP de 600 px au plus.
- Relancer la commande pour la même œuvre la corrige : coup de cœur, phrase, titre anglais et plateforme sont gardés s'ils ne sont pas redonnés (`--no-favorite` retire le coup de cœur).

## Les listes à jour

Les tops (`mon-top-<année>`), les rattrapages (`mes-rattrapages-<année>`) et les saisons du podcast (`pizza-ananar-saison-<n>`) viennent de deux sources, fusionnées par [`lib/live-lists.ts`](../../lib/live-lists.ts) :

1. **Le flux RSS du profil Letterboxd**, lu au build puis une fois par jour (`revalidate = 86400`) : les 10 premiers films de chaque liste et les dernières notes. Rien à faire. Une nouvelle liste nommée ainsi apparaît seule.
2. **Les fichiers du dépôt** (`content/recommandations/recap/`, `content/podcast-saisons/`), pour la suite : les films du flux passent devant, puis viennent les films enregistrés qui n'y sont pas.

Trois limites, jusqu'au prochain export : un film retiré d'une liste reste dans la suite, un film ajouté après le 10e rang n'apparaît pas, et un film que seul le flux connaît disparaît s'il sort des 10 premiers. L'export remet tout d'aplomb :

```bash
pnpm lists:sync ~/Desktop/letterboxd-export
```

Le dossier est l'export de données Letterboxd décompressé (Settings → Data). La commande réécrit toutes les listes avec les notes de `ratings.csv`, et cherche les films nouveaux sur [TMDB](https://developer.themoviedb.org) : titre français et affiches, dans les deux langues. Il faut `TMDB_API_KEY` dans `.env.local`.

- Si plusieurs films portent le même titre, ou aucun, elle ne devine pas : elle les liste. Relancer avec `--tmdb "Hope (2026)=1058424"`. Vérifier aussi les titres courants : le seul film trouvé peut être un homonyme.
- `--poster mon-top-2026:4=<URL ou fichier>` choisit une affiche à la main ; elle est gardée ensuite et passe avant celle de TMDB.

**Un film nouveau dans le flux** est cherché sur TMDB par le site lui-même : par l'identifiant de sa note s'il vient d'être noté, sinon par son titre, seulement si un seul film correspond. Sinon, il garde son titre Letterboxd et un bloc sombre à la place de l'affiche.

**Les pannes ne cassent rien** : sans flux, le site montre les listes du dépôt et écrit `lists: feed not read (…)` dans les logs ; sans TMDB ou sans clé, seuls les films nouveaux perdent titre français et affiche. La clé n'est lue que côté serveur et n'apparaît jamais dans les logs. Elle doit être dans Vercel pour la production et les aperçus.

Les affiches TMDB sont servies par `next/image` depuis `image.tmdb.org` (autorisé dans `next.config.ts`). TMDB demande son logo et une mention, qui sont dans les mentions légales.

Les tests lisent `LETTERBOXD_FEED_FILE` et `TMDB_FIXTURE_FILE` (`features/fixtures/`) au lieu du réseau.

## Accueil

L'affiche « Recommandations » du carrousel montre en éventail les quatre premières couvertures du dernier mois, coups de cœur devant. Elle change avec le contenu, sans toucher à `home.json`.
