# Lot UI — Intégration des maquettes : design

29 novembre 2026 · brief complet : document de conception local, non versionné (`julien-gaudet - Document de conception.md` à la racine, sections « Charte graphique » et « Maquettes ») · lot précédent : [lot 4](2026-11-28-lot-4-conferences-podcast-design.md)

## Intention

Le site est en ligne, mais ses pages n'ont aucun design. Ce lot leur donne l'apparence des maquettes Claude Design ([canvas Site perso](https://claude.ai/artifact/R8bTr1kURQiuMejpL1wr5f), 7 pages en FR et en EN) et de la charte graphique : fond rosé, accent rouille unique, Inter et Inter Tight, verre dépoli pour la navigation et les boutons, relief « pâte à modeler » pour les cartes et les panneaux, avatars de Julien en pâte à modeler.

Le contenu, les routes et les schémas des lots 1 à 4 ne changent pas, sauf les ajouts listés plus bas. Les maquettes font foi pour l'apparence ; quand elles demandent un comportement qui contredit une règle du projet (JavaScript minimal, ancres du lot 4, contenu hors du code), la règle l'emporte et la maquette est adaptée (voir Écarts).

## Objectifs

- Tokens de la charte dans un seul fichier CSS global, polices auto-hébergées via `next/font`, et trois matières réutilisables : verre clair, verre rouille, pâte à modeler (claire, sombre, rouille).
- Gabarit commun : navigation flottante en verre (monogramme JG, sections, sélecteur FR / EN, bouton Contact), menu burger sous 760 px, pied de page (mentions légales, copyright).
- Les 7 pages de la maquette intégrées en FR et en EN : Accueil, Parcours, Conférences, Projets, Photo, Pizza Ananar, Mentions légales.
- **Tout le contenu est dans le HTML prérendu et lisible sans JavaScript.** Le JavaScript ajoute seulement le confort des maquettes (panneau de détail, flèches, rail photo).
- WCAG AA conservé ou amélioré : clavier, focus visible, contrastes de la charte, `prefers-reduced-motion`, scénarios `axe` verts.
- Les scénarios BDD existants restent verts ; les nouveaux comportements (menu burger, panneau, rail photo, carrousel) ont les leurs.

## Non-objectifs

- **Envoi du formulaire de contact** : lot 5. Le bloc contact de l'accueil montre la carte, l'avatar et les liens réseaux ; le formulaire arrive au lot 5, déjà dessiné par la maquette.
- **Mode sombre** : « reste à décider » dans la charte, hors de ce lot.
- **Animations de l'avatar** (clignement, respiration, vapeur, yeux qui suivent le curseur) : les avatars sont des images fixes, sans calques séparés. Abandonné.
- **Globe 3D des photos** (idée du 24 novembre) : lot photo ultérieur.
- Les points mineurs du lot 1 (404 traduite, `dynamicParams`, tests de redirection `/fr/talks`) : seulement si une PR de page les touche déjà.

## Anti-objectifs

- Une couleur hors de la charte dans une feuille de style, ou une couleur écrite en dur hors du fichier de tokens.
- Une page dont une partie du contenu n'apparaît qu'avec JavaScript (sauf le comportement ajouté par-dessus).
- Une ancre du lot 4 (`/fr/conferences#devlille-2026`) qui ne mène plus au bon endroit.
- Une photo recadrée (le rail et la vue photo gardent le ratio d'origine).
- Un texte affiché écrit en dur dans un composant au lieu de `content/` ou `messages/`.
- Une page qui perd son prérendu (`pnpm check:static`).

## Contraintes

- `CLAUDE.md` du projet et règles Git globales : TypeScript strict sans `any`, code en anglais, contenu FR et EN, CSS Modules uniquement avec les tokens, images via `next/image`, une branche et une PR bilingue par livraison.
- Versions et API (`next/font`, attribut `popover`, `scroll-snap`, animations liées au défilement) vérifiées à la source (Context7, Next.js DevTools, MDN), jamais de mémoire.
- Plugin `frontend-design` à activer au début de ce lot (`claude plugin enable frontend-design@claude-plugins-official --scope project`), comme prévu par le `CLAUDE.md`.
- Maquettes en desktop 1 440 px ; le comportement mobile est celui de leurs règles `@media (max-width: 760px)` (menu burger, colonnes empilées, rail horizontal).

## Décisions prises avec Julien

1. **Intégration UI avant le lot 5** (29 novembre 2026).
2. **Option B pour les panneaux interactifs** : tout le contenu est écrit dans la page, sous forme de liste avec ancres ; sur desktop, un petit script transforme la liste en panneau de détail. Les ancres du lot 4 et le rendu sans JavaScript continuent de fonctionner. S'applique à Parcours, Conférences, Photo et au carrousel de l'accueil.
3. **Découpage : un socle, puis une PR par page** (approche 1 ci-dessous).
4. **Avatars fournis par Julien** (`~/Desktop/site julien gaudet`, 29 novembre 2026), placés ainsi :

| Fichier source   | Contenu                     | Emplacement                                                    |
| ---------------- | --------------------------- | -------------------------------------------------------------- |
| `character.png`  | Au bureau, sur son Mac      | Premier écran de l'accueil                                     |
| `debout.png`     | Debout, salue de la main    | Carte contact de l'accueil                                     |
| `conference.png` | Au pupitre                  | Conférences, talk sans photo                                   |
| `podcast.png`    | Au micro, casque            | En-tête de Pizza Ananar                                        |
| `Sans titre.png` | Photographe, appareil photo | Affiche « Photo » du carrousel _(choix proposé, non contesté)_ |

5. **E-mail des mentions légales** : `julien.gaudet.iv@gmail.com` jusqu'à l'existence de `contact@` (29 novembre 2026).
6. **Pas de « CV en PDF »** sur Parcours : bouton retiré (29 novembre 2026).

## Approches envisagées

| Approche                                     | Pour                                                                     | Contre                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| **1. Socle, puis une PR par page** (retenue) | PR relisibles, design validé page par page, site amélioré à chaque merge | Quelques jours où certaines pages ont le nouveau design et d'autres pas      |
| 2. Une seule PR                              | Bascule d'un coup                                                        | Plusieurs milliers de lignes, difficile à relire et à tester                 |
| 3. Bibliothèque de composants d'abord        | Composants isolés et documentés                                          | Trop lourd pour 7 pages qui partagent surtout la navigation et deux matières |

## Le lot, tel que décidé

Les marques _(choix du builder)_ signalent les décisions prises sans Julien : à relire.

### Découpage en PR

| #   | Branche              | Contenu                                                                                                   |
| --- | -------------------- | --------------------------------------------------------------------------------------------------------- |
| 1   | `feat/ui-foundation` | Tokens, polices, matières, gabarit (navigation, burger, pied de page, lien d'évitement), Mentions légales |
| 2   | `feat/ui-home`       | Accueil : premier écran, carrousel d'affiches, bloc contact sans formulaire, bandeau « À venir »          |
| 3   | `feat/ui-experience` | Parcours : liste + panneau de détail                                                                      |
| 4   | `feat/ui-talks`      | Conférences : liste + panneau, vignettes et crédit des photos                                             |
| 5   | `feat/ui-projects`   | Projets : deux cartes sombres, encart vers le podcast                                                     |
| 6   | `feat/ui-photo`      | Photo : vue une photo + rail de vignettes ; règle l'« affichage de la galerie » du lot 3                  |
| 7   | `feat/ui-podcast`    | Pizza Ananar : en-tête avec avatar, plateformes, épisodes, réseaux                                        |

L'ordre 2 à 7 est indicatif _(choix du builder)_ : chaque PR de page ne dépend que du socle. Chaque PR de page a son propre plan (`superpowers:writing-plans`), écrit au moment de l'attaquer, en relisant l'artboard FR et EN correspondant.

### Socle (PR 1)

**Tokens** : `app/tokens.css` (importé une fois dans le layout) reprend le bloc `:root` de la charte tel quel, plus les ombres des matières, exprimées en transparences du blanc, de l'encre, du brun gris et de la rouille comme dans les maquettes _(choix du builder : la charte dit « transparences du blanc, de l'encre et de la rouille » ; les maquettes utilisent aussi le brun gris `#5E4A44` et le noir pour les ombres, gardés tels quels car ils sont dans la palette ou équivalents à l'encre)_. Aucune autre feuille ne contient de couleur littérale ; un test (Vitest) parcourt les `*.module.css` et échoue sur tout `#hex`, `rgb(`, `hsl(` ou nom de couleur hors `tokens.css` _(choix du builder)_.

**Polices** : Inter (400, 500) et Inter Tight (500) via `next/font/google`, exposées en variables CSS `--font-body` et `--font-heading`.

**Matières** : un module partagé (`components/ui/materials.module.css`) avec `.glass`, `.glassAccent`, `.glassDark`, `.clayLight`, `.clayDark`, `.clayAccent`, repris des maquettes, que les composants utilisent par `composes:`. Le flou (`backdrop-filter`) a un repli opaque (`@supports not`) pour garder le contraste.

**Navigation** : `SiteNav` et `LocaleSwitcher` restylés selon la maquette. Libellés : Parcours, Conférences, Projets, Photo, Podcast ; « Accueil » devient le monogramme JG (lien avec `aria-label`) ; « Mentions légales » passe au pied de page et au menu mobile. Le bouton Contact pointe vers `/#contact` (ancre de l'accueil). Page courante marquée par `aria-current="page"`.

**Menu burger** (sous 760 px) : un `<button popovertarget>` et un `<nav popover>`, **sans JavaScript** ; fermeture par Échap et clic extérieur fournie par le navigateur. Repli si `popover` n'est pas pris en charge : le menu reste visible sous l'en-tête _(choix du builder)_.

**Pied de page** : « Mentions légales » et « © 2026 Julien Gaudet » (année calculée au build).

**Mentions légales** : texte de la maquette, dans `content/` (un MDX par langue, comme les projets) _(choix du builder)_. La section « Données personnelles » parle du formulaire : elle est ajoutée au lot 5, avec lui. Champs à compléter de la maquette : `[ADRESSE E-MAIL]` devient `julien.gaudet.iv@gmail.com` (décision 5), rangée dans `content/profile.json` (champ `email`) pour être remplacée par `contact@` au lot 5 sans toucher aux mentions ; `[CRÉDITS]` devient « indiqués sous chaque photo » _(choix du builder : les crédits sont déjà par photo depuis le lot 4)_ ; `[DURÉE]` appartient à la section « Données personnelles », donc au lot 5.

**Mouvement** : durées et courbe de la charte (`--duration-*`, `--ease-out`) ; règle globale `prefers-reduced-motion: reduce` qui coupe transitions et animations, comme dans les maquettes.

### Pages (PR 2 à 7), principes communs

- **Liste avec ancres d'abord**, rendue côté serveur. Le script client (un petit composant `"use client"` par page) lit la liste déjà présente, ajoute l'état « élément choisi », les flèches, le compteur `01 / 07`, et synchronise l'ancre de l'URL (`history.replaceState`). Sans JavaScript ou sous 760 px : la liste complète, comme dans la règle mobile des maquettes.
- **Ancre à l'ouverture** : si l'URL porte une ancre connue (talk, session, expérience, photo), le panneau s'ouvre sur cet élément.
- **Images** : `next/image` ; vignettes et photos au ratio d'origine (`object-fit: contain` pour la photo affichée ; les vignettes du rail gardent leur ratio, sans recadrage).
- **Avatars** : convertis de PNG en WebP transparent dans `public/avatars/`, texte alternatif FR/EN dans `messages/` _(choix du builder ; les avatars sont des éléments d'interface, pas du contenu)_. Les autres visuels de la maquette (logos du parcours, logo Pizza Ananar, visuel des affiches sans photo) sont exportés depuis le canvas dans `public/`.

### Notes par page

- **Accueil** : premier écran (avatar au bureau, « Créatif, obstiné, curieux. », présentation, raccourcis Parcours / Conférences / Podcast, flèche vers la suite) ; carrousel d'affiches en `scroll-snap` horizontal, glissable sans JavaScript ; l'effet « affiche centrale agrandie » en animation liée au défilement CSS là où elle est prise en charge, sinon affiches toutes à la même taille ; flèches et points en JavaScript. Textes des affiches et de l'accroche dans `content/` (`home.<langue>.mdx` ou JSON, au choix du plan). Bandeau « À venir » sous la navigation : le prochain talk de `conferences.json`, masqué après le premier écran ; l'accueil passe en ISR quotidien comme Conférences _(choix du builder)_.
- **Parcours** : besoin d'un champ `logo` facultatif dans le schéma du parcours (sinon monogramme de l'organisation, comme la maquette). Le bouton « CV en PDF » de la maquette est retiré (décision 6) ; seul le lien LinkedIn reste.
- **Conférences** : un élément de liste par talk ; le panneau montre la session choisie (photo principale, vignettes, crédit, liens). Les ancres de session du lot 4 choisissent talk et session. Talk sans photo : avatar au pupitre.
- **Projets** : pas d'interaction ; le bloc d'installation (`uv tool install …`) en `<code>` sélectionnable.
- **Photo** : toutes les photos de `photos.json` dans la page, une ancre par photo ; le script ajoute la vue « une photo + rail vertical » (molette, glisser, flèches ↑ ↓ ← →). Sous 760 px, le rail disparaît et les photos s'empilent. Lien Instagram seulement si `profile.instagram` est renseigné (règle existante).
- **Pizza Ananar** : en-tête avec l'avatar au micro ; plateformes et réseaux déjà dans `podcast.json` ; épisodes du flux RSS inchangés.

## Écarts aux maquettes

| Sujet                        | Maquette                                       | Intégration                                                         |
| ---------------------------- | ---------------------------------------------- | ------------------------------------------------------------------- |
| Parcours, Conférences, Photo | Un seul élément visible, changé par JavaScript | Liste complète dans le HTML, panneau ajouté par-dessus (décision 2) |
| Carrousel de l'accueil       | Carrousel en boucle, entièrement piloté en JS  | Défilement CSS natif, sans boucle ; JS pour flèches et points       |
| Menu burger                  | État géré en JavaScript                        | Attribut `popover`, sans JavaScript                                 |
| Formulaire de contact        | Dessiné dans le bloc contact                   | Au lot 5 ; d'ici là, un bouton « Écrire un e-mail » (mailto)        |
| Glisser du carrousel         | À la souris et au doigt                        | Au doigt et au trackpad (défilement natif), pas à la souris         |
| Avatar de l'accueil          | Yeux qui suivent le curseur                    | Image fixe                                                          |
| Bouton « CV en PDF »         | Sur Parcours                                   | Retiré (décision 6)                                                 |
| Lien « Accueil »             | Absent de la navigation                        | Le monogramme JG en tient lieu (identique à la maquette)            |

## Tests

- **Unitaires** : le test des couleurs hors tokens ; la logique pure des scripts (élément choisi depuis une ancre, précédent / suivant, bornes).
- **BDD** (`features/`) : menu burger au clavier sous 760 px ; un panneau qui change au clic et met à jour l'ancre ; une ancre de session qui ouvre la bonne session ; le contenu complet présent avec JavaScript désactivé (un scénario par page interactive) ; `axe` sur chaque page en desktop et en mobile.
- `pnpm check:static`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check` sur chaque PR.
- Vérification visuelle de chaque page contre son artboard FR et EN, en 1 440 px et en 390 px, avec captures dans la PR.

## Questions ouvertes

Aucune.

## Laissé au builder

- Découpage interne des composants, noms des modules CSS, emplacement exact des scripts client.
- Format des textes de l'accueil (MDX ou JSON), tant qu'ils restent dans `content/` et validés par Zod.
- Seuils exacts du carrousel et du rail (pas de molette, distance de glissement).
