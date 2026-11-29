# Podcast

La page `/podcast` présente Pizza Ananar. La présentation vient de `content/podcast.json`, les derniers épisodes viennent du flux RSS. Le format de date des épisodes sera finalisé au lot d'intégration UI.

## `content/podcast.json`

Validé par `podcastSchema` dans [`lib/schemas.ts`](../../lib/schemas.ts) :

- `feed` : URL du flux RSS (aujourd'hui `https://anchor.fm/s/104d95800/podcast/rss`).
- `hosts` : noms des animateurs.
- `tagline`, `intro` : textes localisés `{ "fr", "en" }`.
- `listen` : plateformes d'écoute (`spotify`, `apple-podcasts`, `deezer`, `youtube`), avec `url`. Au moins une. Le premier lien sert aussi de lien « tous les épisodes ».
- `follow` : réseaux (`instagram`, `twitch`, `tiktok`, `letterboxd`, `linktree`), avec `handle` et `url`.

Les libellés des plateformes et des réseaux viennent de `messages/*.json`.

## D'où viennent les épisodes

Les épisodes ne sont pas dans le dépôt. `getPodcast(locale)` ([`lib/content.ts`](../../lib/content.ts)) appelle `getEpisodes(feed)` ([`lib/podcast-feed.ts`](../../lib/podcast-feed.ts)), qui lit le flux, l'analyse (`fast-xml-parser`) et garde les **6** épisodes les plus récents, du plus récent au plus ancien. Pour chacun : titre, date de publication, durée (facultative), lien, et un extrait en texte brut d'environ **160** caractères, coupé à une limite de mot.

Le flux est lu pendant le prérendu, pas par le navigateur : la page reste statique.

## `PODCAST_FEED_FILE` pour les tests

Les tests ne touchent jamais le réseau. Si `PODCAST_FEED_FILE` est défini, `getEpisodes` lit ce fichier local au lieu de l'URL du flux :

```bash
PODCAST_FEED_FILE=features/fixtures/podcast-feed.xml pnpm build
```

La CI le définit pour tous ses pas ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)). Pour `pnpm test:e2e`, il doit être défini au moment de `pnpm build`, car le contenu est figé au build. Sur Vercel, la variable n'est pas définie : le vrai flux est lu.

## Si le flux change d'adresse

Modifier `feed` dans `content/podcast.json` et commiter. L'adresse est aussi reprise dans les données structurées (`webFeed`). Un flux illisible (réponse HTTP non 2xx, XML invalide) lève une erreur : au build, le build échoue ; pendant une régénération, Vercel garde la dernière version servie.

## Régénération quotidienne

La page exporte `revalidate = 86400` (ISR) : elle est régénérée au plus une fois par jour et reprend les nouveaux épisodes sans déploiement.

## Données structurées

[`lib/structured-data.ts`](../../lib/structured-data.ts) produit un `PodcastSeries` schema.org (JSON-LD) : nom, description, `webFeed`, animateurs, langue et liens d'écoute (`sameAs`).
