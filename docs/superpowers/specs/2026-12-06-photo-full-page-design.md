# Photo en pleine page : design (petit changement)

6 décembre 2026 · s'ajoute à la PR #12 (`feat/photo-explorer`) · design de la page : [2026-12-03-photo-explorer-v2-design.md](2026-12-03-photo-explorer-v2-design.md)

## Intention

Julien veut pouvoir cliquer sur la photo affichée pour la voir en grand, en pleine page, puis revenir à la page Photo.

## Approches

| Approche                                                   | Pour                                        | Contre                               |
| ---------------------------------------------------------- | ------------------------------------------- | ------------------------------------ |
| **A. Pleine page dans le navigateur** (retenue par Julien) | Partout, iPhone compris ; contrôles du site | Les barres du navigateur restent     |
| B. Vrai plein écran (API Fullscreen)                       | Plus immersif                               | Pas pour une image sur iPhone Safari |
| C. A + bouton plein écran                                  | Le plus complet                             | Plus de code                         |

## Le design

- **Ouvrir** : un clic (ou un toucher sans glisser) sur la photo affichée, curseur loupe ; et, pour le clavier, un bouton « Voir en pleine page » / « View full page » (icône agrandir) dans la barre de contrôles. Seulement avec JavaScript.
- **Pleine page** : un `<dialog>` modal (focus piégé, Échap, page derrière inerte) qui couvre la fenêtre, fond `--color-text` (presque noir). La photo y est entière (`object-fit: contain`), servie à la taille de la fenêtre (`sizes="100vw"`, mêmes URL optimisées que la page). La page derrière ne défile pas tant qu'elle est ouverte.
- **Contrôles** : fermer (×, en haut à droite), ← →, ⏸/⏵, compteur `01 / 90`, en verre sombre (`glassDark`), en bas. Les touches ← → ↑ ↓ et le balayage gauche / droite changent de photo, comme sur la page.
- **Fermer** : ×, Échap, clic hors de la photo, balayage vers le bas sur téléphone. On revient à la page sur la photo qu'on regardait, focus rendu à ce qui a ouvert.
- **Diaporama** : continue en pleine page (toutes les 20 s, même compte à rebours) ; le survol de la photo ne le met pas en pause en pleine page (la photo occupe tout l'écran).
- **Adresse** : ouvrir ou fermer ne change pas l'URL ; les choix du visiteur en pleine page la mettent à jour comme sur la page.
- **Mouvement** : apparition en fondu (200 ms) ; rien avec `prefers-reduced-motion`.

_(Tout ce qui précède, hors l'approche A, est le choix du builder.)_

## Hors périmètre

Vrai plein écran (B/C), zoom dans la photo, téléchargement, bouton retour du navigateur qui fermerait la pleine page.

## Tests

BDD : un clic sur la photo ouvre la pleine page avec la même photo ; le bouton y mène au clavier ; → y change la photo ; Échap, × et un clic hors photo ferment et rendent le focus ; le diaporama y avance (horloge contrôlée) ; un balayage vers le bas ferme à 390 px ; `axe` avec la pleine page ouverte.
