# Recommandations

La page `/recommandations` (`/fr/recommandations`, `/en/recommendations`) montre ce que Julien regarde, lit, écoute et joue : le dernier mois publié, les mois précédents repliés, puis un récap par année. Tout vient de `content/recommandations/` ; ajouter un mois ne touche pas au code.

Le plus simple est de donner les œuvres à Claude : le skill du projet [`recommandations`](../../.claude/skills/recommandations/SKILL.md) lance les commandes ci-dessous et demande ce qui manque.

## Le chemin du contenu

1. **Fichiers** : `content/recommandations/<AAAA-MM>.json` (un mois) et `content/recommandations/recap/<AAAA>.json` (un récap). Couvertures dans `public/recommandations/`.
2. **Schémas** : [`lib/schemas.ts`](../../lib/schemas.ts) (`recoMonthSchema`, `recoItemSchema`, `recapSchema`).
3. **Chargeur** : [`lib/recommendations.ts`](../../lib/recommendations.ts), `getRecommendations(locale)` pour la page et `getLatestCovers(limit)` pour l'accueil. Une couverture absente de `public/` fait échouer le build.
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

**Le verdict est calculé** : coup de cœur si `favorite`, recommandé au-dessus de 2,5, déconseillé à 2,5 ou moins. Un mois sans coup de cœur est valable.

Mise en page (« Vitrine ») : les coups de cœur en grand (à plat s'il y en a un ou deux, côte à côte à partir de trois), puis les autres œuvres et la playlist. Une année n'apparaît que si elle a un top, des rattrapages ou un coup de cœur. Chaque mois et chaque année a son ancre (`#2026-11`, `#2026`) ; l'ancre d'un mois replié l'ouvre.

## Commandes

```bash
pnpm recos:add 2026-11 film "Club Kid" --creator "Jordan Firstman" --favorite
```

- **Film** : note, année, affiche et lien viennent du flux Letterboxd, qui ne garde qu'une dizaine de films. Pour un film plus ancien, donner `--title`, `--cover`, `--year`, `--rating` et `--url`.
- **Livre** : `book <isbn>` interroge Open Library. Pour une édition qu'il ne connaît pas (fréquent en français), donner `--title`, `--year`, `--creator`, `--url` et `--cover` : il n'est alors pas interrogé.
- **Série, jeu** : tout à la main. **Playlist** : `playlist <url> --cover <pochette>`.
- `--cover` accepte une URL ou un fichier local, utile pour une image à détourer. Le script l'enregistre en WebP de 600 px au plus.
- Relancer la commande pour la même œuvre la corrige : coup de cœur, phrase, titre anglais et plateforme sont gardés s'ils ne sont pas redonnés (`--no-favorite` retire le coup de cœur).

## Récap annuel

```bash
pnpm recos:recap 2026 ~/Desktop/letterboxd-export
```

Le dossier est l'export de données Letterboxd décompressé. Le script lit les listes `mon-top-<année>` (classée) et `mes-rattrapages-<année>`, et `ratings.csv`. Les 10 premiers films ont une affiche : celle d'un mois où le film est cité, celle du récap précédent, ou `--poster <rang>=<image>`. Sans affiche, un bloc sombre porte le titre. Les coups de cœur livres, séries et jeux de l'année viennent des mois.

## Accueil

L'affiche « Recommandations » du carrousel montre en éventail les quatre premières couvertures du dernier mois, coups de cœur devant. Elle change avec le contenu, sans toucher à `home.json`.
