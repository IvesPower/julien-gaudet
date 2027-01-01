# Podcast

La page `/podcast` présente Pizza Ananar. La présentation vient de `content/podcast.json`, les derniers épisodes du flux RSS, et le top des saisons de `content/podcast-saisons/`.

## Mise en page

D'après la maquette « Podcast » :

- **Premier écran** : l'avatar de Julien au micro (`public/avatars/mic.webp`, texte alternatif dans `messages/*.json`), le sur-titre « Un podcast cinéma avec Franck et Julien », l'accroche (`tagline`) comme titre de la page, la présentation (`intro`) et les boutons d'écoute. La première plateforme de `listen` est mise en avant (bouton rouille) et sert aussi au lien « Tous les épisodes ».
- **Derniers épisodes** : bande rosée avec le logo (`public/podcast/pizza-ananar.webp`), une ligne par épisode (date courte, durée, titre, extrait, « Lire la suite » pour déplier la description entière, bouton « Écouter »). Titres et textes restent marqués en français sur la page anglaise.
- **Le top de la saison** : une saison à la fois, choisie avec la même roulette que la page Recommandations (voir [`recommendations.md`](recommendations.md)). Le top 3 en podium, puis une affiche pour chaque autre film, les derniers repliés, avec les notes de Julien. Une phrase précise que c'est son classement, pas celui de Franck. Chaque saison a son ancre (`#saison-2`).
- **Nous suivre** : sur une carte rouille, une case par réseau de `follow` ; en dessous, une carte vers la page Projets.

La roulette des saisons et « Lire la suite » utilisent du JavaScript ; sans lui, toutes les saisons et les descriptions entières sont sur la page.

## `content/podcast.json`

Validé par `podcastSchema` dans [`lib/schemas.ts`](../../lib/schemas.ts) :

- `feed` : URL du flux RSS (aujourd'hui `https://anchor.fm/s/104d95800/podcast/rss`).
- `hosts` : noms des animateurs.
- `tagline`, `intro` : textes localisés `{ "fr", "en" }`.
- `listen` : plateformes d'écoute (`spotify`, `apple-podcasts`, `deezer`, `youtube`), avec `url`. Au moins une. Le premier lien sert aussi de lien « tous les épisodes ».
- `follow` : réseaux (`instagram`, `twitch`, `tiktok`, `letterboxd`, `linktree`), avec `handle` et `url`.

Les libellés des plateformes et des réseaux viennent de `messages/*.json`.

## Le top d'une saison

Un fichier par saison, `content/podcast-saisons/<n>.json`, validé par `podcastSeasonSchema` et lu par [`lib/podcast-seasons.ts`](../../lib/podcast-seasons.ts). Les 10 premiers films suivent chaque jour la liste Letterboxd `pizza-ananar-saison-<n>` ; la suite, les titres français et les affiches viennent de `pnpm lists:sync`, la même commande que pour les recommandations (voir [les listes à jour](recommendations.md#les-listes-à-jour)). Une nouvelle saison apparaît seule, sans changement de code.

Une affiche choisie à la main (`--poster pizza-ananar-saison-3:1=<URL ou fichier>`) est enregistrée dans `public/podcast/saison-<n>/`.

## D'où viennent les épisodes

Les épisodes ne sont pas dans le dépôt. `getPodcast(locale)` ([`lib/content.ts`](../../lib/content.ts)) appelle `getEpisodes(feed)` ([`lib/podcast-feed.ts`](../../lib/podcast-feed.ts)), qui lit le flux, l'analyse (`fast-xml-parser`) et garde les **6** épisodes les plus récents, du plus récent au plus ancien. Pour chacun : titre, date de publication, durée (facultative), lien, et un extrait en texte brut d'environ **160** caractères, coupé à une limite de mot, et la description entière, paragraphe par paragraphe (ses adresses web deviennent des liens).

Le flux est lu pendant le prérendu, pas par le navigateur : la page reste statique.

## `PODCAST_FEED_FILE` pour les tests

Les tests ne touchent jamais le réseau. Si `PODCAST_FEED_FILE` est défini, `getEpisodes` lit ce fichier local au lieu de l'URL du flux :

```bash
pnpm build:e2e
```

`pnpm build:e2e` est `pnpm build` avec `PODCAST_FEED_FILE=features/fixtures/podcast-feed.xml`. La variable est lue au build, pas au démarrage, car le contenu est figé au build : lancer `pnpm build:e2e` avant `pnpm test:e2e`. La CI fait de même ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)). Contre un site déployé (`PLAYWRIGHT_BASE_URL`), les scénarios tagués `@fixture-feed` (qui dépendent de la fixture) sont ignorés. Sur Vercel, la variable n'est pas définie : le vrai flux est lu.

## Si le flux change d'adresse

Modifier `feed` dans `content/podcast.json` et commiter. L'adresse est aussi reprise dans les données structurées (`webFeed`). Un flux illisible (réponse HTTP non 2xx, XML invalide) lève une erreur : au build, le build échoue ; pendant une régénération, Vercel garde la dernière version servie.

## Régénération quotidienne

La page exporte `revalidate = 86400` (ISR) : elle est régénérée au plus une fois par jour et reprend les nouveaux épisodes et les changements des listes sans déploiement.

## Données structurées

[`lib/structured-data.ts`](../../lib/structured-data.ts) produit un `PodcastSeries` schema.org (JSON-LD) : nom, description, `webFeed`, animateurs, langue et liens d'écoute (`sameAs`).
