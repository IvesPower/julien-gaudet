# Parcours

La page `/fr/parcours` (`/en/experience`) montre trois groupes tirés de `content/parcours.json` : les expériences, les missions freelance (`contract: "freelance"`) et la formation, chacun de la plus récente à la plus ancienne (ordre et validation : voir [content.md](content.md)).

## Trois états

Tout le parcours est dans le HTML prérendu ; le JavaScript ne fait qu'ajouter la vue de la maquette.

| État                                           | Ce qu'on voit                                                                                                                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Desktop sans JavaScript (ou avant hydratation) | À gauche, le rail sert de sommaire (liens d'ancre, collant au défilement) ; à droite, toutes les entrées en cartes sombres, sous les titres « Expériences », « Missions freelance » et « Formation ».         |
| Desktop avec JavaScript (> 760 px)             | La maquette : le rail choisit l'entrée affichée dans un seul panneau, avec un compteur `01 / 11` et des flèches (bornées, sans boucle). L'ancre de l'URL suit l'entrée choisie ; le rail défile jusqu'à elle. |
| Téléphone (≤ 760 px), avec ou sans JavaScript  | Pas de rail : toutes les entrées en cartes, l'une sous l'autre.                                                                                                                                               |

Code : `app/[locale]/parcours/page.tsx` et [`components/experience/`](../../components/experience/). `ExperienceExplorer` (client) détient l'état ; `ExperienceItem`, `ExperienceRailLink` et `ExperienceControls` l'utilisent autour des entrées rendues côté serveur. L'entrée choisie est l'ancre de l'URL : la logique pure est dans [`lib/experience-nav.ts`](../../lib/experience-nav.ts).

## Ancres

Chaque entrée a l'ancre `<organisation>-<année de début>`, calculée depuis le nom français de l'organisation, sans accents : `#axa-france-2024`, `#lesaffre-phileo-2023`, `#universite-de-lille-2012`. Elle est la même en français et en anglais. Une URL avec une ancre connue ouvre cette entrée ; une ancre inconnue ouvre la première.

Deux entrées avec la même organisation et la même année de début font échouer le build (`parcours.json: N.org: duplicate anchor …`). Renommer une organisation change son ancre.

## Logo ou monogramme

- `logo` (facultatif) : un nom de fichier en minuscules (`axa-france.webp`) servi depuis `public/experience/`. Un fichier absent fait échouer le build (`parcours.json: N.logo: missing file …`). Prendre une image carrée d'au moins 76 px pour qu'elle reste nette dans la tuile de 38 px ; elle n'est jamais recadrée.
- Sans logo, la tuile montre les initiales des deux premiers mots de l'organisation (`Néo Carbone` → `NC`). `monogram` (1 à 3 caractères) les remplace : `AC` pour Lycée Albert Châtelet.

Logo et monogramme sont décoratifs : le nom de l'organisation est toujours écrit à côté.

Les libellés d'interface (« Chronologie », flèches) sont dans `messages/*.json`, clé `ExperiencePage`.
