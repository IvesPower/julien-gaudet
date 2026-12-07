# Page Photo, deuxième version : design

3 décembre 2026 · suit la PR #11 (`feat/ui-photo`, page Photo d'après la maquette) · lot UI : [2026-11-29-lot-ui-integration-design.md](2026-11-29-lot-ui-integration-design.md)

## Intention

Julien a utilisé la page Photo livrée par la PR #11 et veut qu'elle vive davantage : on y arrive sur une photo différente à chaque visite, elle défile seule comme une exposition, on fouille la liste de vignettes librement, et le téléphone garde le même principe (une photo, une liste qu'on fait défiler, des contrôles) au lieu d'une longue colonne de 90 photos.

Cette PR est la première d'une série décidée le 3 décembre 2026, dans cet ordre : **Photo** (ce document), puis **Catégories** (tags et filtres), puis **Images** (compression et indicateurs de chargement sur tout le site), puis **Mobile** (Parcours et Conférences avec contrôles en bas). Chacune aura son design.

## Objectifs

1. **Ordre mélangé à chaque visite** : la première photo, le rail, les flèches et le compteur suivent un ordre tiré au hasard dans le navigateur.
2. **Jamais la même photo d'arrivée** deux visites de suite.
3. **Défilement automatique activé à l'arrivée**, une photo toutes les **20 secondes**, avec un bouton lecture / pause.
4. **Bouton Hasard** : saute à une photo au hasard.
5. **Rail libre** : la molette et le doigt font défiler les vignettes sans changer de photo ; un clic ou un toucher choisit.
6. **Préchargement** de la photo suivante dans l'ordre, et un **indicateur de chargement** sur la photo affichée tant qu'elle n'est pas arrivée.
7. **Téléphone** : même principe que sur ordinateur, contrôles en bas (photo, légende, bande de vignettes horizontale, contrôles).

## Non-objectifs

- Tags et filtres, compression des photos, indicateurs de chargement hors de la page Photo, Parcours et Conférences sur mobile : PR suivantes.
- Plein écran, zoom sur une photo, téléchargement de l'original.
- Mémoriser l'ordre mélangé d'une visite à l'autre (seule la dernière photo d'arrivée est retenue).

## Anti-objectifs

- Une photo recadrée, ou un contenu absent sans JavaScript : sans JavaScript, la liste empilée dans l'ordre de `photos.json` reste, comme aujourd'hui.
- Un lien partagé (`/photo#<id>`) qui n'ouvre pas la photo qu'il nomme.
- Un défilement automatique impossible à arrêter (WCAG 2.2.2), ou qui change la photo pendant qu'on lit sa légende ou qu'on choisit dans le rail.
- Une donnée envoyée ailleurs que dans le navigateur du visiteur, ou un cookie.
- Une page qui perd son prérendu (`pnpm check:static`).

## Contraintes

- Règles du projet (`CLAUDE.md`) et du lot UI : TypeScript strict, CSS Modules avec les tokens seulement, textes dans `messages/`, `next/image`, JavaScript client limité au nécessaire, WCAG AA, `prefers-reduced-motion`.
- La page est générée au build : le mélange ne peut avoir lieu qu'après l'hydratation. Le HTML prérendu ne change pas d'un visiteur à l'autre.
- Le schéma de `photos.json` ne change pas dans cette PR.

## Approches envisagées

| Approche                                              | Pour                                                                                 | Contre                                                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| **1. Étendre l'explorateur actuel** (retenue)         | Garde ancres, URL, liste sans JavaScript, tests existants ; peu de JavaScript ajouté | Le composant grossit (à découper)                                                              |
| 2. Bibliothèque de carrousel (Embla, Swiper…)         | Gestes tactiles tout faits                                                           | Plus de JavaScript, refait ce qui marche (ancres, sans-JS), style à reprendre                  |
| 3. Mélange au build (ordre aléatoire par déploiement) | Aucun délai à l'arrivée                                                              | Même ordre pour tous jusqu'au prochain déploiement : ne répond pas à « toujours différemment » |

## Décisions prises avec Julien (3 décembre 2026)

1. Découpage en quatre PR, dans l'ordre ci-dessus ; la PR #11 est mergée telle quelle.
2. Défilement automatique **activé à l'arrivée**.
3. Intervalle de **20 secondes**.
4. Ordre **mélangé différemment à chaque visite**, et **jamais la même photo d'arrivée**.
5. Sur téléphone, garder les contrôles et une liste qu'on fait défiler, **en bas** plutôt que la colonne empilée.
6. **Arrivée par un lien partagé** (`/photo#<id>`) : la photo nommée s'affiche et le défilement automatique **démarre en pause** ; le visiteur le lance avec ⏵.
7. Les flèches ← → (et ↑ ↓ du rail, et le clavier) **bouclent** : après la dernière photo de l'ordre vient la première, et inversement. Plus de bouton désactivé aux extrémités.
8. **Balayer la photo** vers la gauche ou la droite sur téléphone passe à la suivante ou à la précédente, dans cette PR.

## Le design

### Ordre et arrivée

- À l'hydratation, l'explorateur tire une permutation des 90 identifiants (Fisher-Yates, `Math.random`).
- **Photo d'arrivée** : s'il y a une ancre connue dans l'URL, c'est elle (en tête de l'ordre, le reste mélangé) et le défilement automatique démarre en pause (décision 6). Sinon, la première de la permutation, en excluant celle retenue de la visite précédente, et le défilement automatique démarre.
- **Mémoire** : l'identifiant de la photo d'arrivée est écrit dans `localStorage` (clé `photo:last-arrival`). Si `localStorage` est indisponible (navigation privée stricte, erreur), on mélange sans exclure, sans erreur.
- Le rail affiche l'ordre mélangé **dans le DOM** (React réordonne les liens à clé) : l'ordre lu par un lecteur d'écran et l'ordre de tabulation suivent l'ordre affiché. Le nom de chaque vignette porte sa position dans l'ordre mélangé (« Photo 37 : Soleil rasant »). Les flèches, le clavier et le compteur `01 / 90` suivent cet ordre _(choix du builder, revue du 3 décembre)_.
- L'URL suit les **choix du visiteur** (`#<id>`, `replaceState`) : vignette, flèche, touche, balayage, Hasard. Le défilement automatique ne la change pas. Ainsi un rechargement sans choix arrive sur une nouvelle photo, et une photo choisie reste partageable _(choix du builder)_.
- **Avant l'hydratation**, avec JavaScript (`@media (scripting: enabled)`), la page montre déjà le cadre « une photo » : scène vide avec l'indicateur de chargement, sans la liste empilée qui se replierait ensuite. Sans JavaScript, la liste empilée reste _(choix du builder : évite un grand saut de mise en page)_.

### Défilement automatique

- Activé à l'arrivée ; une photo toutes les 20 s, dans l'ordre mélangé ; après la dernière, il revient à la première de l'ordre (boucle).
- **Bouton lecture / pause** dans la barre de contrôles, `aria-pressed`, nom « Lecture automatique » / « Autoplay ». C'est le seul état qui reste en pause tant que le visiteur ne le relance pas.
- **Relance du compte à rebours** (sans arrêter) : chaque choix du visiteur (vignette, flèche, touche, Hasard) et chaque défilement du rail ou de la bande.
- **Pause temporaire** (le compte reprend ensuite) : pointeur sur la photo ou sa légende, onglet caché (`visibilitychange`). Le focus clavier ne met pas en pause, pour que le bouton ⏵ qui garde le focus n'empêche pas l'avance _(choix du builder)_.
- **Indicateur du temps restant** : une fine barre de progression sous la photo, figée quand c'est en pause, statique avec `prefers-reduced-motion: reduce` _(proposition, voir « Laissé au builder »)_.
- `prefers-reduced-motion: reduce` ne coupe pas le défilement automatique (changer d'image n'est pas une animation), mais supprime les transitions et le défilement fluide.
- Une photo pas encore chargée retient l'avance : le compte à rebours ne démarre qu'une fois la photo affichée chargée.

### Hasard

- Bouton « Photo au hasard » / « Random photo » (icône dé) dans la barre de contrôles ; il saute à une photo tirée au hasard, différente de l'actuelle, sans changer l'ordre mélangé (le compteur montre sa position dans cet ordre).

### Rail (ordinateur)

- La molette fait défiler le rail librement (défilement natif, plus de pas d'une photo) ; un clic choisit.
- Le glisser à la souris fait défiler le rail sans choisir ; un clic simple choisit toujours.
- La vignette choisie est recentrée quand la photo change (choix, flèche, clavier, avance automatique), sauf si le visiteur a fait défiler le rail dans les 3 dernières secondes, pour ne pas lui retirer ce qu'il regarde.

### Chargement

- **Préchargement** : dès que la photo affichée est chargée, l'image suivante dans l'ordre est préchargée à la même taille (même `srcset` / `sizes` que `next/image`, pour que le navigateur réutilise la même URL).
- La première photo affichée n'étant connue qu'après l'hydratation, plus aucune photo n'est marquée `priority` / `preload` dans le HTML : on évite de télécharger une photo qui ne sera pas montrée.
- **Indicateur** : tant que l'image affichée n'est pas chargée (`complete` faux), le flou existant reste visible et un petit indicateur circulaire apparaît au centre de la scène, avec un texte « Chargement… » / « Loading… » pour les lecteurs d'écran (`role="status"`). Avec `prefers-reduced-motion`, l'indicateur ne tourne pas.

### Téléphone (760 px et moins, avec JavaScript)

```
┌──────────────────────┐
│ Derrière l'objectif. │
│ ┌──────────────────┐ │
│ │      photo       │ │  ← hauteur max ~60 vh, contain
│ └──────────────────┘ │
│ Soleil rasant        │
│ Kirkjufell · 31 juil.│
│ DJI Mini 2 · …       │
│ ▢ ▣ ▢ ▢ ▢ ▢ ▢ ▢  →   │  ← bande horizontale, défilement natif
│ ⏸  🎲   01/90   ← →  │
└──────────────────────┘
```

- Le mode « une photo » s'applique aussi sous 760 px (le seuil `useDesktop` disparaît pour cette page) ; sans JavaScript, la liste empilée reste.
- Bande de vignettes horizontale sous la légende (vignettes à hauteur fixe ~72 px, largeur selon le ratio, sans recadrage) ; le doigt la fait défiler, un toucher choisit.
- Balayer la photo vers la gauche ou la droite passe à la suivante ou à la précédente (décision 8) ; un geste surtout vertical laisse défiler la page, le pincement garde le zoom.
- Instagram et © passent sous les contrôles.
- L'introduction reste sous le titre.

### Accessibilité

- Les nouveaux boutons (lecture / pause, Hasard) ont un nom, un focus visible et une taille d'au moins 44 × 44 px.
- Le changement automatique de photo n'est pas annoncé aux lecteurs d'écran (pas de région `aria-live` sur la photo) ; un choix du visiteur non plus, comme aujourd'hui.
- Le focus itinérant du rail reste (seule la vignette choisie est dans l'ordre de tabulation) ; il s'applique aussi à la bande mobile.

## Tests

- **Unitaires** : la permutation (toutes les photos une seule fois, l'ancre en tête, la photo exclue jamais en tête sauf s'il n'y en a qu'une) ; la boucle des flèches et de l'avance ; le tirage Hasard (jamais la photo actuelle) ; le sens d'un balayage (horizontal ou non, seuil).
- **BDD** : deux visites de suite n'arrivent pas sur la même photo (y compris un rechargement) ; une ancre ouvre sa photo avec l'avance en pause ; après la dernière photo, → mène à la première ; un balayage à 390 px change la photo ; l'avance automatique change la photo (horloge Playwright avancée de 20 s) ; pause / lecture ; pointeur sur la photo retient l'avance ; Hasard change la photo ; la molette fait défiler le rail sans changer la photo ; l'indicateur de chargement apparaît puis disparaît ; à 390 px, la bande, les contrôles et un toucher sur une vignette ; sans JavaScript, la liste complète ; `axe` à 390 et 1 440 px.
- Les scénarios de la PR #11 qui supposent l'ordre du fichier (« la photo numéro 1 », compteur) sont adaptés à l'ordre mélangé.

## Laissé au builder

- Découpage de `photo-explorer.tsx` en plusieurs modules (ordre, avance, rail, bande).
- Barre de progression du compte à rebours : apparence exacte, dans les tokens ; la retirer si elle gêne la lecture de la maquette.
- Seuils exacts (distance de balayage, hauteur de la bande, délai de 3 s après défilement du rail).
- Icônes lecture / pause / dé (SVG en ligne, `aria-hidden`).
