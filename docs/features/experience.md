# Parcours

La page `/fr/parcours` (`/en/experience`) montre trois groupes tirés de `content/parcours.json` : les expériences, les missions freelance (`contract: "freelance"`) et la formation, chacun de la plus récente à la plus ancienne (ordre et validation : voir [content.md](content.md)).

## Trois états

Tout le parcours est dans le HTML prérendu ; le JavaScript ne fait qu'ajouter la navigation. Chaque entrée est le même bloc partout : un bandeau rouille (logo, type de poste et dates, intitulé, organisation et lieu), puis le détail sur fond blanc (points clés, tags par famille). Ce bloc, partagé avec Projets et Conférences, est dans [`panel.module.css`](../../components/ui/panel.module.css).

| État                              | Ce qu'on voit                                                                                                                                                                                                   |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sans JavaScript                   | Toutes les entrées empilées sous les titres « Expériences », « Missions freelance » et « Formation ». Sur ordinateur, le menu de gauche sert de sommaire (liens d'ancre, collant au défilement).                |
| Ordinateur et tablette (> 760 px) | Le titre et le menu restent fixes à gauche ; à droite, toutes les entrées défilent dans leur propre bloc. Le menu suit l’entrée lue, et un clic amène une entrée en haut du bloc (voir « Défilement du bloc »). |
| Téléphone (≤ 760 px)              | Une bande de logos sert de sommaire, avec le nom de chaque groupe au-dessus et un filet entre les groupes. Dessous, une carte à la fois, à balayer, dont la voisine dépasse.                                    |

Dans les deux vues avec JavaScript, l'entrée affichée est celle de l'ancre de l'URL : menu, logos, défilement et balayage ne font que changer cette ancre. Passer d'une vue à l'autre (rotation, fenêtre redimensionnée) garde donc la même entrée.

Code : `app/[locale]/parcours/page.tsx` et [`components/experience/`](../../components/experience/). `ExplorerRoot` (client, [`explorer.tsx`](../../components/ui/explorer.tsx), partagé avec Conférences) lit l'ancre ; les autres composants du fichier s'en servent autour des entrées rendues côté serveur. La logique pure est dans [`lib/panel-nav.ts`](../../lib/panel-nav.ts).

### Groupes repliables

Dans le menu, chaque groupe est un `<details>` natif, ouvert à l'arrivée, avec son nombre d'entrées : il se replie donc aussi sans JavaScript. Atteindre une entrée d'un groupe replié (défilement, lien partagé) ouvre ce groupe.

### Défilement du bloc

Sur ordinateur et tablette, la page occupe l'écran (560 px au moins) et ne bouge pas : seul le bloc de droite défile, librement, avec la barre de défilement du site. Ce bloc monte jusqu'en haut de la fenêtre : les entrées passent derrière l'en-tête flottant, comme sur les pages qui défilent en entier ; `scroll-padding-top` garde le haut d'une entrée choisie sous l'en-tête. La mise en page est en CSS dès le premier affichage. [`entry-scroller.ts`](../../components/ui/entry-scroller.ts) fait le lien avec l'ancre :

- l'entrée lue est celle qui se trouve à 30 % de la hauteur du bloc, sans compter la partie sous l'en-tête ; sur le dernier écran, ce repère descend jusqu'en bas, pour que les entrées courtes de la fin soient choisies une à une (`readingIndex` dans [`lib/panel-nav.ts`](../../lib/panel-nav.ts)) ;
- un clic dans le menu fait glisser jusqu'au haut de l'entrée ; les entrées traversées ne sont pas choisies, et la molette, le doigt ou le clavier interrompent le glissement ;
- une entrée ouverte par un clic ou une ancre reste choisie jusqu'au prochain défilement, même si elle ne peut pas atteindre le haut du bloc ;
- choisir une entrée au clavier (Entrée) y amène aussi le focus : Tab continue dans l'entrée ;
- tourner une tablette garde la place dans l'entrée lue ; un défilement commencé avant le JavaScript n'est pas annulé ;
- avec `prefers-reduced-motion`, le bloc change d'entrée sans glisser.

Le bloc reçoit le focus : flèches, Page suivante, Début et Fin le font défiler. [`entry-area.tsx`](../../components/ui/entry-area.tsx) choisit entre ce défilement et les cartes du téléphone.

### Cartes du téléphone

La bande de cartes est un défilement horizontal natif qui s'arrête sur chaque carte (`scroll-snap`), mise en page par le CSS dès le premier affichage. [`card-scroller.ts`](../../components/ui/card-scroller.ts) fait le lien avec l'ancre :

- un logo fait glisser la bande jusqu'à la carte en 320 ms, quelle que soit la distance ; les cartes traversées ne sont pas choisies ;
- après un balayage, la carte la plus proche du centre est choisie une fois le défilement arrêté (100 ms) ;
- pendant le mouvement, la bande prend tout de suite la hauteur de la plus grande carte visible, pour qu'aucune ne soit coupée ; une fois arrêtée, elle redescend en douceur à la hauteur de la carte choisie ;
- avec `prefers-reduced-motion`, la carte change sans glisser.

La bande de logos a le geste de l'en-tête : un anneau entoure le logo courant, on peut l'attraper, le glisser ou le lancer vers un autre logo ; la carte change quand on le relâche. Tenu près d'un bord, il fait défiler la bande. Ailleurs, le doigt la fait défiler.

Ces éléments sont partagés avec Conférences : [`phone-strip.tsx`](../../components/ui/phone-strip.tsx) (bande), [`phone-cards.tsx`](../../components/ui/phone-cards.tsx) (liens), [`entry-area.tsx`](../../components/ui/entry-area.tsx) (cartes) et `phone-cards.module.css`.

### Tags par famille

Langages, frameworks, méthodes, outils et domaines : chaque famille est écrite, et la forme du repère change avec elle (plein, contour, rond, rosé). La famille et le repère de chaque tag viennent de `content/tags.json` (voir [content.md](content.md)).

## Ancres

Chaque entrée a l'ancre `<organisation>-<année de début>`, calculée depuis le nom français de l'organisation, sans accents : `#axa-france-2024`, `#lesaffre-phileo-2023`, `#universite-de-lille-2012`. Elle est la même en français et en anglais. Une URL avec une ancre connue ouvre cette entrée ; une ancre inconnue ouvre la première.

Deux entrées avec la même organisation et la même année de début font échouer le build (`parcours.json: N.org: duplicate anchor …`). Renommer une organisation change son ancre.

## Logo ou monogramme

- `logo` (facultatif) : un nom de fichier en minuscules (`axa-france.webp`) servi depuis `public/experience/`. Un fichier absent fait échouer le build (`parcours.json: N.logo: missing file …`). Prendre une image carrée d'au moins 76 px pour qu'elle reste nette dans les tuiles ; elle n'est jamais recadrée. Pour une mission chez un client, c'est le logo du client : Decathlon pour BOLD, Revenu Québec pour Alithya.
- Sans logo, la tuile montre les initiales des deux premiers mots de l'organisation (`Néo Carbone` donnerait `NC`). `monogram` (1 à 3 caractères) les remplace.

Logo et monogramme sont décoratifs : le nom de l'organisation est toujours écrit à côté.

Les libellés d'interface (« Chronologie », nom du bloc) sont dans `messages/*.json`, clé `ExperiencePage`.
