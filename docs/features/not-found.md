# Page 404

Une URL inconnue affiche un « ticket de cinéma » : « 404 » en très grand, une blague, et le dernier film que Julien a noté sur Letterboxd, recommandé ou non selon sa note. La façon dont une URL inconnue arrive sur cette page (réécriture dans `proxy.ts`, statut 404, URL à point) est décrite dans [le routage](i18n-routing.md#page-404).

## Mise en page

D'après la maquette « ticket de cinéma » (piste B, voir [le design](../superpowers/specs/2026-12-20-not-found-design.md)), dans [`app/[locale]/introuvable/page.tsx`](../../app/[locale]/introuvable/page.tsx) et [`components/not-found/`](../../components/not-found/) :

- **À gauche** : « Salle », le titre `<h1>` « 404 », la blague et le bouton « Retour à l'accueil ». L'onglet garde le titre « Page introuvable · Julien Gaudet ».
- **À droite, le ticket** : « Le dernier film que j'ai vu », l'affiche, le titre (lien vers la critique sur Letterboxd, nouvel onglet), l'année, la note en étoiles (lue « Note : 2 sur 5 » par les lecteurs d'écran), la souche « Rang 4 · Place 04 » et la date de visionnage.
- **Le tampon** : « Recommandé » si la note est strictement supérieure à 2,5, « Déconseillé » sinon.
- **Sur téléphone** (≤ 760 px) : tout s'empile, « 404 », blague, ticket, bouton.
- **Le ticket suit la souris** : il pivote selon la position du pointeur et revient à plat quand il sort. Le ticket rejoint toujours l'angle visé en douceur (`--duration-slow`, `--ease-out`) : la souris entre par un bord, là où l'inclinaison est la plus forte, et un suivi direct ferait un à-coup. La souris est suivie sur un cadre fixe et seul l'intérieur pivote : sinon un bord incliné s'éloigne de la souris, qui « sort » du ticket, et le ticket tremble. Rien sur écran tactile ni avec `prefers-reduced-motion`. C'est le seul JavaScript de la page ; sans lui, le ticket est complet.

La critique elle-même n'est jamais affichée, seul le lien y mène.

## D'où vient le film

`content/profile.json` donne le pseudo (`letterboxd`, facultatif : sans pseudo, pas de ticket). [`lib/letterboxd-feed.ts`](../../lib/letterboxd-feed.ts) lit le flux RSS public `https://letterboxd.com/<pseudo>/rss/` pendant le prérendu (l'API Letterboxd refuse les projets personnels) :

- le flux mélange films et listes : on garde la **première entrée qui a une note** (`letterboxd:memberRating`) ; les listes et les films non notés sont ignorés ;
- champs lus : `letterboxd:filmTitle`, `letterboxd:filmYear`, `letterboxd:watchedDate`, `letterboxd:memberRating`, `link` (la critique) et l'affiche, premier `<img>` de `description` ;
- l'affiche n'est gardée que si elle est servie en HTTPS par `a.ltrbxd.com` sous `/resized/` (la seule adresse autorisée dans `images.remotePatterns` de `next.config.ts` ; les deux règles doivent rester identiques) ; sinon le ticket s'affiche sans affiche.

**Le flux ne casse jamais le build** : réseau en panne, statut non 2xx, XML illisible ou entrée invalide, `getLastFilm` écrit une ligne `letterboxd: no film (…)` dans les logs et la page s'affiche sans ticket.

## Régénération quotidienne

La page exporte `revalidate = 86400` (ISR), comme le podcast : le film change au plus une fois par jour, sans déploiement.

## `LETTERBOXD_FEED_FILE` pour les tests

Les tests ne touchent jamais le réseau pour les données : si `LETTERBOXD_FEED_FILE` est défini, le flux est lu dans ce fichier. `pnpm build:e2e` et la CI la fixent sur [`features/fixtures/letterboxd-feed.xml`](../../features/fixtures/letterboxd-feed.xml) (une liste, qui sert aussi aux recommandations, un film sans note, puis « Avengers: Doomsday » noté 2, donc « Déconseillé »). L'affiche de la fixture n'existe pas : le serveur de test journalise un 403 pour elle, c'est attendu.

Scénarios : `features/not-found.feature` (ticket dans les deux langues, HTML brut, largeurs 375 et 1280 px, inclinaison et mouvement réduit, tagués `@fixture-feed`) et `lib/letterboxd-feed.test.ts`.
