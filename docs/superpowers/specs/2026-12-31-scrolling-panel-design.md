# Défilement des entrées dans le bloc de droite (Parcours, Conférences) : design

31 décembre 2026 · demande de Julien · **statut : validé par Julien le 31 décembre 2026**

Les points marqués _(proposé)_ sont des choix de Claude, à corriger si besoin.

## Intention

Sur ordinateur et tablette, Parcours et Conférences n'affichent qu'une entrée à la fois : il faut cliquer pour voir la suivante. Julien veut que le défilement fasse apparaître les entrées suivantes, et que seul le bloc de droite défile.

## Objectifs (plus de 760 px, avec JavaScript)

- **À gauche** : titre, liens et menu restent fixes. Le menu garde son propre défilement quand il est trop long.
- **À droite** : toutes les entrées sont empilées, dans l'ordre du menu, dans une zone qui défile seule et occupe la hauteur disponible sous l'en-tête. Le défilement est libre, sans arrêt forcé.
- **Le menu suit** : la pastille et l'ancre de l'URL passent à l'entrée en cours de lecture. Si son groupe est replié, il s'ouvre, comme aujourd'hui.
- **Clic dans le menu, ou pastille relâchée** : la zone glisse jusqu'au haut de l'entrée. Les entrées traversées ne sont pas choisies. Avec `prefers-reduced-motion`, le passage est immédiat.
- **Lien partagé** (`#bold-2022`, ancre de talk) : la page s'ouvre directement sur l'entrée, sans glissement.
- **Flèches et compteur** : retirés des deux pages.

### Détails

- _(proposé)_ **Première et dernière entrées** : tout en haut, la première est choisie ; tout en bas, la dernière. Les dernières entrées sont courtes et tiennent ensemble à l'écran : le repère de lecture descend donc avec le défilement, pour que chacune soit choisie à son tour. Une entrée choisie par un clic le reste jusqu'au prochain défilement manuel.
- _(proposé)_ **Barre de défilement** : celle du site, visible, pour montrer que le bloc défile.
- _(proposé)_ **Fin du bloc** : arrivé en bas, continuer à défiler fait défiler la page si elle dépasse l'écran (fenêtre basse, texte agrandi). La hauteur minimale de 560 px est gardée.
- _(proposé)_ **Titres de groupe** : toujours masqués à l'écran dans la zone et lus par les lecteurs d'écran ; le menu les affiche déjà.
- _(proposé)_ **Clavier** : la zone reçoit le focus et porte un nom ; flèches, Page suivante, Début et Fin la font défiler.

## Non-objectifs

- Téléphone (≤ 760 px) : les cartes à balayer ne changent pas.
- Sans JavaScript : la page reste la liste complète avec le menu collant.
- Projets, Photo et Recommandations.
- Le contenu et le dessin des blocs, dont les piles de photos.

## Ce qu'il faut éviter

- Une page qui saute quand le JavaScript démarre : la zone doit être en place dès le premier affichage (`@media (scripting: enabled)`).
- Une ombre de bloc coupée par le bord de la zone.
- Une pastille qui tremble entre deux entrées pendant un glissement.

## Approches

| Piste                                                     | Pour                                | Contre                                                                 |
| --------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------- |
| **A. Défilement libre dans le bloc (choisie par Julien)** | La page et le footer ne bougent pas | Au-dessus du menu, la molette fait défiler le menu                     |
| B. Toute la page défile, menu collant                     | La molette marche partout           | Les entrées passent sous l'en-tête, le footer n'arrive qu'à la fin     |
| C. Comme A, avec un arrêt sur chaque entrée               | Effet « diapo »                     | Gênant : 6 conférences sur 8 dépassent la hauteur d'un écran de 900 px |

## Mise en œuvre

- Le changement est dans le composant partagé : `components/ui/explorer.tsx` et `explorer-page.module.css`. `ExplorerItem` ne masque plus les entrées ; l'ancre de l'URL reste la seule source de la sélection.
- Le choix de l'entrée selon la position est une fonction pure de `lib/panel-nav.ts`, testée seule. Le lien avec le défilement suit le modèle de `card-scroller.ts` (glissement, reprise en main par l'utilisateur).
- À supprimer : `ExplorerControls`, `panel-controls.tsx` et son CSS, et leurs libellés dans `messages/*.json` s'ils ne servent plus ailleurs. `formatCounter` reste, Photo s'en sert.

## Vérifications

- **Unitaires** : entrée choisie en haut, au milieu, en bas, et avec plusieurs entrées courtes à la fin.
- **Gherkin, à ajouter** (sur les deux pages) : défiler dans le bloc change la pastille et l'ancre sans déplacer la page ; un clic amène l'entrée en haut du bloc ; un clic sur une des dernières entrées la garde choisie ; une ancre ouvre son entrée ; le bas du bloc choisit la dernière ; mouvement réduit.
- **Gherkin, à adapter ou retirer** : scénarios du compteur, des flèches, du bloc centré et du bloc « aussi haut que son contenu ».
- `axe` sans violation, et rendu vérifié à l'œil à 768, 1024, 1440 et 2560 px, dans Chromium et Safari.
- **Documentation** : `experience.md`, `talks.md`, `design-system.md`.

## Laissé au développeur

Position exacte du repère de lecture, espacement entre les blocs (dans les valeurs existantes), découpage du code.
