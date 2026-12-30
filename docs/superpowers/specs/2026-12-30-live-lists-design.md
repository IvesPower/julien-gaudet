# Listes à jour, affiches partout et onglets en éventail : design

30 décembre 2026 · retours de Julien sur Recommandations et Podcast · **statut : validé par Julien le 30 décembre 2026**

Les points marqués _(proposé)_ sont des choix de Claude.

## Intention

Julien modifie ses listes Letterboxd presque chaque jour. Le site doit suivre sans travail en double, montrer une affiche pour chaque film, donner les titres en français sur les pages françaises, et permettre de passer facilement des recos du mois aux tops et aux rattrapages.

## Objectifs

### Les onglets de Recommandations

- Trois onglets, « Mes recos du mois », « Mes tops », « Mes rattrapages », un seul contenu à la fois. Sur PC, les éventails sont empilés à gauche, centrés dans la hauteur de la fenêtre et toujours visibles pendant le défilement, et le contenu est à droite, « Mes profils » compris ; sur mobile, ils restent côte à côte en haut de la page.
- Chaque onglet est un **éventail de trois affiches** de sa liste, avec son nom dessous. L'onglet choisi s'ouvre, reprend ses couleurs et son nom passe en rouille ; les autres sont resserrés et plus pâles. L'éventail change avec le contenu.
- **La maquette ne valide que ces onglets.** Tout le reste garde le design actuel : cartes du mois, playlist, roulette, podium, petites affiches, étoiles et profils en bas de page.
- La roulette des mois est dans le premier onglet, celle des années dans les deux autres. L'année choisie est gardée entre Tops et Rattrapages _(proposé)_.
- Les coups de cœur de l'année en livres, séries et jeux restent sous le top _(proposé)_.
- Les ancres existantes marchent toujours : `#2026-11` ouvre le mois, `#2026` le top. `#rattrapages-2026` est ajoutée _(proposé)_.
- Clavier, focus visible et `prefers-reduced-motion` (pas de mouvement). Sans JavaScript, les éventails sont des liens et les trois parties restent sur la page.

### Une affiche pour chaque film

- **Tops et saisons du podcast** : podium, affiches 4 à 10, puis « voir la suite », qui se déplie en petites affiches au lieu d'une liste de texte.
- **Rattrapages** : les 10 premiers en petites affiches, puis la même suite dépliable, sans podium _(proposé)_.
- Un film sans affiche garde le bloc sombre avec son titre. Les affiches déjà choisies à la main restent prioritaires.

### Les titres

- Titre français sur les pages françaises, anglais sur les pages anglaises. Les titres écrits à la main dans les mois ne changent pas.

### La mise à jour

- **Chaque jour, sans rien faire** : les 10 premiers films de chaque liste viennent du flux Letterboxd du profil.
- **La suite** vient du dernier export, lu par une seule commande pour toutes les listes : `pnpm lists:sync <dossier-export>`. Elle remplace `recos:recap` et `podcast:season` _(proposé)_.
- Une nouvelle liste `mon-top-<année>`, `mes-rattrapages-<année>` ou `pizza-ananar-saison-<n>` apparaît seule sur le site avec ses 10 premiers films, avant même un export _(proposé)_.

## Non-objectifs

- Les recos du mois : elles restent ajoutées avec le skill, avec la phrase de Julien.
- Lire les pages Letterboxd, ou tenir les listes en double sur TMDB.
- Une mise à jour à la minute : le délai est d'environ un jour, comme la 404.

## À éviter

- Une mauvaise affiche. Dans le doute, le bloc sombre avec le titre.
- Un build ou une page qui casse parce que Letterboxd ou TMDB ne répond pas.

## Ce qui a été vérifié (30 décembre 2026)

- Le flux `https://letterboxd.com/<pseudo>/rss/` contient les 6 listes, chacune avec ses 10 premiers films dans l'ordre (titre et lien), et les 10 derniers films notés, avec leur note et leur identifiant TMDB. Le nombre maximal de listes du flux n'est pas documenté. Le flux propre à une liste répond 403.
- Sur les 188 films du dépôt, TMDB en retrouve 186 avec une affiche. « Wake Up Dead Man » n'est trouvé que par un titre plus long, « Obsession » n'a pas d'affiche pour le résultat retenu, et « Stranger Things 5: The Finale » est introuvable. 23 titres ont plusieurs films du même nom à un an près.

## Approches

1. **Flux pour le top 10, export pour la suite (choisie par Julien)** : l'essentiel de la page est à jour chaque jour, sans rien saisir. La suite et certaines notes attendent un export.
2. **Listes tenues sur TMDB** : tout serait à jour, mais chaque changement serait à saisir deux fois.
3. **Export seul** : simple, mais demande un geste à chaque changement.

Pour les onglets, Julien a choisi les éventails plutôt que les billets de cinéma ou le bac à disques.

## Fonctionnement

### Fusion d'une liste

1. Lire la liste enregistrée dans le dépôt et la liste du flux.
2. Mettre les films du flux en tête, dans leur ordre, puis les films enregistrés qui n'y sont pas, dans le leur. Renuméroter.
3. Note : celle du flux si elle y est, sinon celle du dépôt, sinon pas d'étoiles.

Limites acceptées : un film retiré d'une liste reste dans la suite jusqu'au prochain export, et un film ajouté au-delà du 10e rang n'apparaît qu'à ce moment-là.

### Retrouver un film sur TMDB

- La commande enregistre pour chaque film l'identifiant TMDB, les titres français et anglais et le chemin des affiches. Quand plusieurs films correspondent, elle les liste et demande de choisir avec une option ; elle ne devine pas.
- Un film nouveau dans le flux prend l'identifiant des derniers films notés s'il y figure. Sinon, une recherche par titre, et par année si le lien la contient, n'est gardée que si **un seul** film correspond exactement. Sinon : titre Letterboxd et bloc sombre.
- Le site n'appelle TMDB que pour les films nouveaux. Les affiches sont servies depuis `image.tmdb.org` par `next/image`, sans ajouter 160 fichiers au dépôt _(proposé)_.

### Pannes

Si le flux ne répond pas, le site montre les listes enregistrées et écrit une ligne dans les logs. Si TMDB ou la clé manque, seuls les films nouveaux perdent leur titre français et leur affiche.

### Clé et mention

- `TMDB_API_KEY`, lue côté serveur seulement : dans `.env.local` (ignoré par git) et dans Vercel, pour la production et les aperçus. Elle n'est jamais écrite dans les logs.
- TMDB exige son logo et la phrase « This product uses the TMDB API but is not endorsed or certified by TMDB. » : dans les mentions légales, en français et en anglais _(proposé)_.

## Vérifications

- Tests unitaires : lecture des listes du flux, fusion, choix du film sur TMDB, pannes, nouvelle liste.
- Scénarios : onglets à la souris, au clavier, par ancre, sans JavaScript et avec mouvement réduit ; affiches de la suite ; titres dans les deux langues ; largeurs 375 et 1440 px ; `axe`.
- Les tests ne touchent jamais le réseau : flux et réponses TMDB viennent de fixtures.

## Laissé au moment du plan

Noms des modules, forme exacte des champs JSON, options de la commande et réglage fin des mouvements.
