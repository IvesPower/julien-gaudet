# Système de design

La charte graphique du document de conception, traduite en CSS. Les maquettes Claude Design ([canvas Site perso](https://claude.ai/artifact/R8bTr1kURQiuMejpL1wr5f)) font foi pour l'apparence ; le design du lot est dans [`2026-11-29-lot-ui-integration-design.md`](../superpowers/specs/2026-11-29-lot-ui-integration-design.md).

## Tokens

[`app/tokens.css`](../../app/tokens.css) contient toutes les valeurs : les 9 couleurs de la charte, les transparences du verre, les ombres des matières, les rayons, les durées et la courbe d'animation, et `--header-offset`, l'espace gardé en haut de chaque page pour l'en-tête flottant.

**C'est le seul fichier qui a le droit de contenir une couleur.** Le test [`lib/css-colors.test.ts`](../../lib/css-colors.test.ts) parcourt toutes les feuilles CSS de `app/` et `components/` et échoue sur une couleur écrite en dur (`#hex`, `rgb()`, `hsl()`, nom de couleur). `transparent` et `currentColor` restent permis.

Les polices (Inter 400/500, Inter Tight 500) sont auto-hébergées par `next/font` ([`app/fonts.ts`](../../app/fonts.ts)) ; les feuilles utilisent `--font-body-stack` et `--font-heading-stack`, qui ajoutent le repli `system-ui`.

[`app/base.css`](../../app/base.css) ne contient que les styles par défaut des éléments (corps de texte, titres, liens, focus visible, `prefers-reduced-motion`). Tout le reste passe par des CSS Modules.

## Matières

[`components/ui/materials.module.css`](../../components/ui/materials.module.css) : `glass`, `glassAccent`, `glassDark`, `clayLight`, `clayAccent` et `field`. Un composant les réutilise avec `composes` :

```css
.contact {
  composes: glassAccent from "./ui/materials.module.css";
  padding: 0 20px;
}
```

Trois pièges :

- `composes` est interdit dans un `@media` (Turbopack refuse le build) : composer au niveau racine, puis surcharger dans le `@media`.
- Une classe composée peut gagner sur la vôtre à spécificité égale (ordre des feuilles). Pour changer le fond d'une matière, ne pas composer et écrire la matière en entier, comme le menu mobile.
- N'écrire que `backdrop-filter`, jamais avec `-webkit-backdrop-filter` à côté : le compilateur CSS ajoute le préfixe lui-même, et ne garde que la version préfixée si les deux sont écrites, ce qui retire le flou dans Chrome. Le scénario « The navigation is frosted glass » le vérifie.

Sans prise en charge du flou (`backdrop-filter`), le verre devient opaque pour garder le contraste.

## Bloc à bandeau rouille

Parcours, Conférences et Projets présentent leur contenu dans le même bloc : un bandeau rouille au texte blanc, puis le détail sur fond blanc, aussi haut que son contenu.

- [`components/ui/panel.module.css`](../../components/ui/panel.module.css) : `panel`, `band`, `kicker`, `title`, `place`, `detail` et `points`, à reprendre avec `composes`.

Sur le bandeau, le texte blanc reste à pleine opacité et l'anneau de focus est blanc ; ailleurs il est rouille. Un verre posé sur le bandeau (`glassDark`) retire son flou (`backdrop-filter: none`), qui rendrait la rouille rouge vif.

## Barre de défilement

[`components/ui/scrollbar.module.css`](../../components/ui/scrollbar.module.css) : `scrollbar`, la barre de défilement des listes qui défilent seules (rail de la page Photo et sa bande sur téléphone, rails et blocs de Parcours et Conférences). Toujours visible pour savoir où l'on en est, fine (6 px), poignée `--color-accent` sur une piste `--color-line`. Chrome et Safari la dessinent avec `::-webkit-scrollbar`, ce qui la garde aussi à l'écran avec les barres flottantes de macOS ; les autres navigateurs (Firefox) reçoivent `scrollbar-width: thin` et `scrollbar-color`, et sur macOS elle n'y apparaît qu'au défilement. Une nouvelle liste défilante la réutilise avec `composes: scrollbar from "…/ui/scrollbar.module.css";`.

## Gabarit

- **En-tête** ([`components/site-header.tsx`](../../components/site-header.tsx)) : collant, de hauteur nulle, il flotte au-dessus de la page. Monogramme JG (lien vers l'accueil), sections, FR / EN, bouton Contact (`/#contact`). La section courante porte `aria-current="page"` ([`components/nav-link.tsx`](../../components/nav-link.tsx)) : dans la barre, texte blanc sur un fond rouille plein (`--color-accent`) ; dans le menu du téléphone, texte rouille sur un fond teinté (`--nav-current-bg`).
- **Contraste de l'en-tête** : la page défile derrière le verre, donc ses textes doivent rester lisibles (4,5:1) sur une bande rouille ou une affiche sombre. Son verre est plus opaque que les autres : `.header` remplace `--glass-bg` et `--glass-bg-hover` par `--glass-header-bg` et `--glass-header-bg-hover`. Ses textes sont en encre (`--color-text`), y compris JG et la langue ; `--color-text-muted` et `--color-accent` y manquent de contraste, sauf au survol, où le verre s'éclaircit. `axe` ne voit pas ce que le flou laisse passer : les scénarios « The header stays readable » mesurent les pixels ([`features/steps/contrast.ts`](../../features/steps/contrast.ts)).
- **Pastille de l'en-tête** ([`components/nav-pill.tsx`](../../components/nav-pill.tsx), calculs dans [`lib/slide-pill.ts`](../../lib/slide-pill.ts), mouvement et glisser dans [`components/ui/slide-pill.ts`](../../components/ui/slide-pill.ts)) : dans la barre, ce fond est une pastille qui glisse vers la section choisie. Le trajet est calculé d'avance et confié au navigateur (animation de `transform` seul) : il reste fluide même quand la page qui arrive est lourde. On peut l'attraper, la déplacer ou la lancer ; la page s'ouvre quand on la relâche. Hors des sections (accueil, mentions légales), elle disparaît. Avec `prefers-reduced-motion`, elle change de place sans glisser ; sans JavaScript, c'est le lien courant qui porte le fond.
- **Pastille des listes** ([`components/ui/rail-pill.tsx`](../../components/ui/rail-pill.tsx)) : la même, à la verticale, dans les listes de Parcours et Conférences sur ordinateur. On ne l'attrape que par l'entrée courante (ailleurs, un doigt fait défiler la liste) ; le panneau change quand on la relâche. Tenue près d'un bord, elle fait défiler la liste. Sur téléphone, dans leur bande de logos, elle devient un anneau autour du logo courant (`axis="x"`).
- **Boutons** : `grow` (5 %) et `growIcon` (9 %, petits boutons carrés) dans `materials.module.css`, à composer avec le verre. Le bouton grossit au survol avec un léger rebond et s'enfonce au clic ; rien au survol pour un doigt, un bouton désactivé ou `prefers-reduced-motion`. Pas sur les onglets de l'en-tête (pastille), les vignettes ni les grandes cartes.
- **Champs** : un seul contour, dessiné sur la bordure. 1 px rouille en erreur, 2 px et un halo léger (`--shadow-field-focus`) quand le champ est actif.
- **Menu mobile** (sous 760 px) : un bouton `popovertarget` et une `<nav popover>`, sans JavaScript ; Échap et un clic à l'extérieur le ferment. Si le navigateur ne connaît pas `popover`, le menu reste affiché sous l'en-tête.
- **Cadre** ([`app/[locale]/layout.module.css`](../../app/[locale]/layout.module.css)) : `<main>` garde `--header-offset` en haut et 16 px sur les côtés ; chaque page pose son propre conteneur. `scroll-padding-top` évite qu'une ancre ne finisse sous l'en-tête.
- **Largeur** : le contenu d'une page ne dépasse pas `--page-max` (1440 px), centré sur les grands écrans. Parcours, Conférences et Photo le posent sur leur `.page` (marge intérieure comprise) ; l'accueil, qui reste bord à bord, ramène le texte, l'avatar et le halo du premier écran dans cette bande au-dessus de 1024 px. Les autres pages ont un conteneur plus étroit.
- **Marge avant le pied de page** : Parcours et Conférences gardent 48 px sous leur contenu, pour que le bloc ne touche pas le pied de page.
- **Pied de page** ([`components/site-footer.tsx`](../../components/site-footer.tsx)) : mentions légales et « © année Julien Gaudet » (année du build).
- **Point de rupture** : `max-width: 760px`, celui des maquettes.

## Liens vers d'autres sites

Un lien vers un autre site s'ouvre dans un nouvel onglet, pour que le visiteur garde le site ouvert : utiliser [`ExternalLink`](../../components/ui/external-link.tsx) (`target="_blank"`, `rel="noopener noreferrer"` et la description « s’ouvre dans un nouvel onglet » pour les lecteurs d’écran, qui ne change pas le nom du lien). Dans le MDX, les liens `http(s)://` passent par lui automatiquement ([`mdx-components.tsx`](../../mdx-components.tsx)). Les ancres, les liens internes et `mailto:` restent dans l'onglet. Le scénario `features/external-links.feature` vérifie chaque page.
