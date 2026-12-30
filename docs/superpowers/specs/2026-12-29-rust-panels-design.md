# Bandeau rouille pour Parcours, Conférences et Projets : design

29 décembre 2026 · retours de Julien après la mise en ligne des Recommandations (points 4, 5, 6, 7, 9 et 11 de sa liste) · maquette : variante **C « Bandeau rouille »**, choisie par Julien (`.superpowers/brainstorm/11977-1798560126/content/parcours-v2.html`, fichier local) · **statut : validé par Julien le 30 décembre 2026**

Les points marqués _(proposé)_ sont des choix de Claude que la maquette ne montrait pas.

## Intention

Les grands blocs noirs jurent avec le fond rosé et la rouille du site. Sur un écran 32 pouces, celui de Parcours est surtout du vide. Sur téléphone, Parcours n'est qu'une pile de cartes à faire défiler. Cette PR donne aux trois pages le même bloc, plus doux et à la taille de son contenu, et rend Parcours agréable à explorer.

## Objectifs

### Le bloc commun

- Un **bandeau rouille** (`--color-accent`) en haut, texte blanc ; le détail dessous sur fond blanc, texte encre. Relief `--shadow-clay-light`, coins de 12 px.
- Boutons du bandeau en verre (`glassDark`), anneau de focus blanc sur la rouille, rouille sur le blanc.
- Aucune nouvelle couleur.

### Parcours

- **Bandeau** : logo, compteur et flèches, type de poste et dates, intitulé, organisation et lieu. **Détail** : points clés à gauche, tags à droite ; l'un sous l'autre quand la place manque.
- **Hauteur** : le bloc s'arrête à la fin de son contenu. Il est aligné en haut de la colonne, pour que les flèches ne bougent pas d'une entrée à l'autre. La page garde au moins la hauteur de l'écran, pour que le footer ne saute pas.
- **Tags par famille** : Langages, Frameworks, Méthodes, Outils et domaines, chacune sous son libellé. Chaque tag a une icône ou 1 à 3 caractères ; la forme du repère change selon la famille (plein, contour, rond, rosé). Une famille vide n'apparaît pas. Pas de logos de marque : leurs couleurs sortiraient de la charte.
- **Menu de gauche** : « Expériences », « Missions freelance » et « Formation » se replient au clic, avec le nombre d'entrées. Les trois sont ouverts à l'arrivée. Choisir une entrée d'un groupe replié (flèches, lien partagé) ouvre ce groupe. Le menu fonctionne sans JavaScript.
- **Téléphone** : une carte à la fois, à balayer, dont la voisine dépasse. Au-dessus, une bande de logos sert de sommaire, avec un filet entre les trois groupes. Dessous, flèches et compteur. L'ancre de l'URL suit la carte, comme sur ordinateur. La carte prend la hauteur de son contenu et c'est la page qui défile, sans défilement dans la carte _(proposé ; dans la maquette, la carte défilait)_.
- **Sans JavaScript** : toutes les entrées restent empilées, avec le nouveau bloc.

### Conférences

- _(proposé)_ Le voile noir et le texte posé sur la photo disparaissent. De haut en bas : bandeau rouille (compteur, flèches, événement, titre du talk, choix de la session), photo, puis détail blanc (date, lieu, résumé, liens). La maquette simplifiée montrait la photo en premier ; la mettre sous le bandeau donne le même repère que sur Parcours.
- _(proposé)_ La photo est montrée **entière** sur fond rosé soutenu, alors que le panneau actuel la rogne. Vignettes et crédit sont juste dessous.
- Une session sans photo garde l'avatar au pupitre, sur le même fond rosé.
- Les ancres, le choix du talk et de la session, et la liste sur téléphone ne changent pas de fonctionnement.

### Projets

- **Bandeau** : icône, statut, nom, phrase de présentation. **Détail** : points clés, commande d'installation sur fond rosé, plateformes, technos, licence, lien GitHub.
- _(proposé)_ Les deux projets ont le même bloc. Le champ `theme` (`ink` ou `accent`) ne sert plus : il est retiré du schéma, des fichiers MDX et des tests.

## Non-objectifs

- Les autres fonds sombres : affiches de l'accueil, photo en plein écran. Julien ne les a pas cités, et le noir y met les photos en valeur.
- Conférences sur téléphone avec des cartes à balayer.
- Repli du menu de Conférences.
- Filtrer le parcours par tag.

## Ce qu'il faut éviter

- Un bandeau qui prend tout l'écran sur téléphone : le premier point clé doit être visible sans défiler sur un écran de 390 × 844.
- Des tags qui ne se distinguent que par la forme : le libellé de la famille est toujours écrit.
- Un texte blanc atténué sur la rouille : il passerait sous 4,5:1.

## Avant cette PR

La PR des correctifs rapides passe en premier, car celle-ci s'appuie dessus : favicon JG et icône iPhone, contenu limité à 1 440 px, marge avant le footer, page active du menu (fond rosé soutenu et trait rouille), espace mort de la page Photo, diaporama à 10 s avec barre de temps en plein écran. Les filtres et le loader de Photo viennent dans une troisième PR, avec leur propre design.

## Approches

**Couleur du bloc**

| Piste                                       | Pour                                                  | Contre                                    |
| ------------------------------------------- | ----------------------------------------------------- | ----------------------------------------- |
| A. Rosé                                     | La plus proche du site, recommandée par Claude        | Moins marquée                             |
| B. Blanc                                    | La plus sobre                                         | Peu de caractère                          |
| **C. Bandeau rouille (choisie par Julien)** | La plus identifiable, déjà la couleur du bloc contact | Attire l'œil autant que le bouton Contact |

**Famille des tags**

| Piste                                                   | Pour                                                                 | Contre                                                            |
| ------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **Un fichier `content/tags.json` (retenue)**            | Chaque tag est décrit une fois ; en ajouter un ne touche pas au code | Un fichier de plus à remplir                                      |
| La famille écrite dans chaque entrée de `parcours.json` | Tout au même endroit                                                 | « React » décrit quatre fois, avec un risque d'écart              |
| Une table dans le code                                  | Rapide                                                               | Contraire à la règle du projet : le contenu ne touche pas au code |

**Téléphone**

| Piste                                                                 | Pour                                | Contre                          |
| --------------------------------------------------------------------- | ----------------------------------- | ------------------------------- |
| **Défilement horizontal natif avec arrêt sur chaque carte (retenue)** | Geste fluide, carte voisine visible | Hauteur du conteneur à ajuster  |
| Une seule carte affichée, comme sur Photo                             | Reprend du code existant            | Rien ne montre que ça se balaie |

## Contraintes techniques

- `content/tags.json` : pour chaque tag (texte français), une `family` (`language`, `framework`, `method`, `tool`) et soit une `icon` d'une liste fermée, soit un `short` de 1 à 3 caractères. Schéma Zod dans `lib/schemas.ts`. Un tag de `parcours.json` absent de ce fichier fait échouer le build avec un message qui le nomme.
- Libellés des familles et de la bande de logos dans `messages/fr.json` et `messages/en.json`.
- Les entrées restent rendues côté serveur ; seul l'explorateur est client. Les pages restent statiques (`pnpm check:static`).
- Clavier : bande de logos, flèches et groupes utilisables sans souris. `prefers-reduced-motion` : pas de glissement animé.
- Les tokens et matières qui ne servent plus (`clayDark`, voile de Conférences, fond des tags sombres) sont supprimés.

## Vérifications

- **Unitaires** : schéma des tags, tag inconnu refusé, regroupement par famille, retrait de `theme`.
- **Gherkin, à ajouter** : replier un groupe ; une flèche ou une ancre ouvre le groupe replié ; tags sous leur famille ; sur téléphone, choisir un logo, passer à la carte suivante, ouvrir une ancre ; bloc plus court que l'écran en 2560 × 1440.
- **Gherkin, à adapter** : les scénarios de Conférences qui décrivent la photo plein cadre, le verre sombre et le panneau sombre ; la phrase d'introduction de `experience.feature`.
- `axe` sans violation aux largeurs déjà testées, et rendu vérifié à l'œil à 390, 1440 et 2560 px, dans Chromium et Safari.
- **Documentation** : `experience.md`, `talks.md`, `content.md`, `design-system.md`, `CLAUDE.md` (nouveau `content/tags.json`) et la charte du document de conception local, qui impose aujourd'hui le « panneau de détail sombre ».

## Laissé au développeur

Dessin exact des icônes, tailles fines, durée des transitions (dans les tokens existants), découpage des composants.
