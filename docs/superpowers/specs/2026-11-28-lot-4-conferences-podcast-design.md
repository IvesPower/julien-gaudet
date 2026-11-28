# Lot 4 — Conférences et Pizza Ananar : design

28 novembre 2026 · brief complet : document de conception local, non versionné (`julien-gaudet - Document de conception.md` à la racine, sections « Conférences » et « Pizza Ananar ») · lot précédent : [lot 3](2026-11-24-lot-3-photographie-design.md)

## Intention

Remplacer les squelettes de **Conférences** (`/fr/conferences`, `/en/talks`) et de **Pizza Ananar** (`/fr/podcast`, `/en/podcast`) par leur vrai contenu. Une personne qui a croisé Julien en conférence ou qui a entendu le podcast doit y trouver ce qu'elle cherche : le replay, les liens, les photos, où écouter.

Deux règles guident ce lot :

- **Ajouter un talk ou une session = éditer un fichier de contenu**, sans toucher au code, comme aux lots précédents.
- **Un nouvel épisode n'exige aucun travail** : la liste vient du flux RSS du podcast, qui sort un épisode toutes les deux semaines.

Les maquettes Claude Design ([canvas Site perso](https://claude.ai/artifact/R8bTr1kURQiuMejpL1wr5f), artboards `Conferences`, `Conferences.en`, `Podcast`, `Podcast.en`) font foi. Quand elles contredisent le brief, ce sont elles qui l'emportent. Les écarts sont listés plus bas.

## Objectifs

- Schémas Zod `Talk`, `TalkSession`, `Podcast` et `Episode` dans `lib/schemas.ts`, avec des chargeurs dans `lib/content.ts`. Le build échoue si le contenu est invalide.
- Une seule page Conférences : un bloc par talk, et dans chaque bloc les **sessions**, c'est-à-dire chaque fois que le talk a été donné (événement, date, lieu, co-speakers, liens, photos). Chaque bloc et chaque session a une ancre partageable.
- Une page Pizza Ananar : présentation, plateformes d'écoute, les 6 derniers épisodes lus depuis le RSS, réseaux, lien vers `/projets`.
- Les photos des talks passent par le même script que la galerie (`pnpm photos:meta`), dans une collection séparée qui n'apparaît pas sur `/photo`.
- Les deux pages se régénèrent seules une fois par jour (ISR), pour le nouvel épisode et pour le passage « À venir » → « Passé ».
- Données structurées JSON-LD : `Event` pour chaque session, `PodcastSeries` pour le podcast.
- Le tout en FR et en EN, accessible, couvert par des tests unitaires et des scénarios BDD qui n'appellent pas le réseau.

## Non-objectifs

- **Aucun design**, comme aux lots 2 et 3 : pas de tokens, pas de CSS Modules, pas de sélecteur liste / détail, pas de flèches, pas de compteur `01 / 07`, pas de vignettes. La maquette sera intégrée au lot UI, sur toutes les pages en même temps.
- Pas de page par talk : la route `/conferences/[slug]` disparaît (voir Décisions).
- Pas d'année du film ni d'accroche courte par épisode (absentes du RSS, voir Décisions).
- Pas de lien slides : la maquette n'en montre aucun. Le schéma accepte un lien de type `slides` s'il en arrive un.
- Pas de bandeau « À venir » sur l'accueil (élément d'UI, au lot UI).
- Pas de traduction des descriptions d'épisodes : le podcast est en français.

## Anti-objectifs

- Un build qui dépend du réseau dans la CI ou dans les tests.
- Une liste d'épisodes à mettre à jour à la main.
- Un talk donné trois fois qui apparaît en trois blocs séparés.
- Une session « À venir » restée affichée une semaine après la date.
- Une photo de talk sans texte alternatif, sans crédit quand elle n'est pas de Julien, ou qui apparaît dans la galerie `/photo`.
- Un texte de contenu écrit en dur dans un composant ou une page.

## Contraintes

- Conventions du `CLAUDE.md` du projet et règles Git globales : TypeScript strict sans `any`, code en anglais, contenu FR et EN, branche `feat/talks-podcast`, PR bilingue.
- Versions des paquets et API Next.js (ISR, `revalidate`) vérifiées à la source (Context7, Next.js DevTools), jamais de mémoire.
- Pages prérendues au build : `pnpm check:static` doit continuer de passer. Une page ISR est prérendue, puis régénérée.
- Flux RSS : `https://anchor.fm/s/104d95800/podcast/rss` (hébergé par Spotify for Creators, 37 épisodes au 24 novembre 2026, trouvé par l'API publique d'Apple Podcasts).

## Décisions prises avec Julien

1. **Épisodes depuis le RSS** plutôt qu'un JSON tenu à la main : un épisode toutes les deux semaines, aucun commit à faire.
2. **RSS seul** : chaque épisode affiche titre (le film), date, durée, un extrait de la description et le lien d'écoute. L'année et l'accroche de la maquette sont abandonnées.
3. **Une seule page Conférences, avec ancres**. Le design de la maquette (tout sur une page) prime sur la page par talk du brief : un lien avec ancre suffit pour partager.
4. **Talk et sessions** : Julien donne souvent la même conférence à plusieurs endroits. Un talk reste **un seul bloc**, dans lequel on choisit la session (lieu, date).
5. **Une ancre par session** (`/fr/conferences#devlille-2026`), plutôt que `#talk?session` que proposait Julien : le `?` dans une ancre empêche le défilement sans JavaScript. L'ancre du talk (`#concevons-nous-toujours-des-applications-pour-les-humains`) ouvre sa session la plus récente.
6. **Ce lot affiche toutes les sessions de chaque bloc**, sans sélecteur. Le composant de sélection viendra au lot UI et lira l'ancre.
7. **ISR quotidien** (approche A ci-dessous) pour l'actualité des deux pages.
8. **Talks dans un seul `content/conferences.json`** (approche A).
9. **Photos des talks par le même script** (approche A).

## Approches envisagées

### Garder les épisodes et les talks à jour

| Approche                           | Principe                                                                                                   | Pour                                                                      | Contre                                                                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **A. ISR quotidien** (retenue)     | Pages prérendues, régénérées par Vercel au plus une fois par jour ; `/podcast` relit le RSS à ce moment-là | Aucune tâche planifiée, aucun secret ; couvre aussi « À venir » des talks | Un épisode peut apparaître jusqu'à 24 h après sa sortie                                                      |
| B. Build + GitHub Action planifiée | Une Action appelle un deploy hook Vercel chaque mercredi                                                   | Pages purement statiques                                                  | Un secret dans GitHub, une tâche à surveiller, horaires des épisodes variables (5 h à 7 h GMT selon le flux) |
| C. Copie commitée par une Action   | Un script écrit les épisodes dans un JSON, une Action ouvre une PR                                         | Contenu versionné, build hors ligne                                       | Une PR à merger toutes les deux semaines : contraire à la décision 1                                         |

### Format des talks

| Approche                                     | Pour                                                                                     | Contre                                                                                            |
| -------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **A. `content/conferences.json`** (retenue)  | Sessions (dates, liens, photos) écrites une seule fois ; même modèle que `parcours.json` | Écart au brief (MDX par talk et par langue)                                                       |
| B. `content/conferences/<slug>.<langue>.mdx` | Suit le brief                                                                            | Sessions recopiées dans deux fichiers, risque d'écart ; résumés trop courts pour justifier du MDX |

### Photos des talks

| Approche                                           | Pour                                                                                                | Contre                                                                    |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| **A. `photos:meta`, collection séparée** (retenue) | Même traitement que la galerie : 2 560 px, métadonnées retirées, placeholder, alt FR/EN obligatoire | Le script prend un paramètre de plus                                      |
| B. Décrites à la main dans le JSON des talks       | Rapide à écrire                                                                                     | Pas de nettoyage EXIF ni de placeholder ; dimensions à recopier à la main |

## Le lot, tel que décidé

Les marques _(choix du builder)_ signalent les décisions prises sans Julien : à relire.

### Écarts aux maquettes et au brief

| Sujet              | Brief                                     | Maquette (fait foi)                                                                                                             |
| ------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Talks              | Une fiche par talk, `/conferences/[slug]` | Une page : liste groupée « À venir » / « Passés », détail du talk choisi                                                        |
| Liens d'un talk    | Replay, slides, interviews                | Replay, interview, Open Feedback, page de la session, réservation ; pas de slides                                               |
| Lien général       | —                                         | « Profil Sessionize » en tête de page (`https://sessionize.com/julien-gaudet/`)                                                 |
| Écoute du podcast  | Spotify                                   | Spotify, Apple Podcasts, Deezer, YouTube                                                                                        |
| Réseaux du podcast | Instagram, Linktree                       | Instagram, Twitch, TikTok, Letterboxd de Franck, Letterboxd de Julien, Linktree                                                 |
| Épisodes           | Film, année, date, lien Spotify           | Date, durée, film, année, accroche, « Écouter » ; « Tous les épisodes → » ; l'année et l'accroche sont abandonnées (décision 2) |

### `content/conferences.json`

Un tableau de talks. **L'ordre d'affichage est calculé**, pas celui du fichier _(choix du builder)_ : d'abord les talks qui ont une session à venir, puis les autres, chaque groupe trié par la date de sa session la plus récente, de la plus récente à la plus ancienne. C'est l'ordre de la maquette.

**Talk**

| Champ      | Type                            | Remarque                                                                             |
| ---------- | ------------------------------- | ------------------------------------------------------------------------------------ |
| `slug`     | kebab-case                      | Ancre du bloc ; unique parmi les talks **et** les sessions                           |
| `title`    | texte localisé                  | Titre du talk ; repli FR comme ailleurs                                              |
| `abstract` | texte localisé                  | Résumé, quelques phrases                                                             |
| `sessions` | tableau de sessions, au moins 1 | Ordre du fichier libre : l'affichage trie par date décroissante _(choix du builder)_ |

**Session**

| Champ        | Type                                                  | Remarque                                                                                                                                                                                                              |
| ------------ | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `slug`       | kebab-case                                            | Ancre de la session (`devlille-2026`) ; unique dans tout le fichier                                                                                                                                                   |
| `event`      | texte (simple ou localisé)                            | « DevLille 2026 · keynote d'ouverture »                                                                                                                                                                               |
| `title`      | texte localisé, facultatif                            | Remplace le titre du talk pour cette session (« Don't BE MAD, BMAD! How agentic patterns save us from vibe-coding frenzy » à Amsterdam)                                                                               |
| `format`     | `talk`, `keynote`, `bof`, `meetup`, `round-table`     | Affiché (« Keynote », « BOF », « Meetup »…) ; libellé dans les messages                                                                                                                                               |
| `date`       | `YYYY`, `YYYY-MM`, `YYYY-MM-DD` ou `YYYY-MM-DDTHH:mm` | Heure locale du lieu, sans fuseau _(choix du builder)_ ; l'année ou le mois seuls servent aux sessions dont le jour exact est perdu                                                                                   |
| `note`       | texte localisé, facultatif                            | Une phrase de plus, par exemple la table ronde qui a suivi le talk à Séville                                                                                                                                          |
| `place`      | texte localisé                                        | « Lille Grand Palais », « Amsterdam »                                                                                                                                                                                 |
| `coSpeakers` | tableau de noms, vide = solo                          | La page écrit « Solo » ou « Avec A et B » (messages next-intl, pas de texte en dur)                                                                                                                                   |
| `language`   | `fr` ou `en`, facultatif                              | Langue dans laquelle le talk a été donné ; affichée si elle diffère de celle de la page _(choix du builder)_                                                                                                          |
| `links`      | tableau `{ kind, url, label? }`                       | `kind` : `replay`, `interview`, `slides`, `feedback`, `session-page`, `tickets`, `post` (le post LinkedIn de Julien), `other` ; le libellé vient des messages selon `kind`, `label` (localisé) seulement pour `other` |
| `photos`     | tableau d'`id` de la collection `conferences`         | Facultatif ; chaque `id` doit exister, sinon le build échoue                                                                                                                                                          |

**À venir / passé** _(choix du builder)_ : une session est à venir si son jour (en heure de Paris) est aujourd'hui ou plus tard ; le talk de ce soir reste « À venir » toute la journée. Une session datée d'une année ou d'un mois seul est passée une fois cette période écoulée. Ce calcul a lieu au rendu de la page, donc au build puis à chaque régénération ISR.

**Contenu de départ** : la maquette (artboard `Conferences`, FR et EN), complétée par Julien le 28 novembre 2026 et par ses posts LinkedIn (cités en liens `post`).

**1. « Concevons-nous toujours des applications pour les Humains ? » / « Are we still designing for humans? »**, toujours avec Johnathan Meunier :

| Session              | Format    | Date               | Lieu                                          | Détails                                                                                                                                                                    |
| -------------------- | --------- | ------------------ | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AXA Summit 2025      | `talk`    | `2025-11`          | Séville                                       | Première fois ; en anglais ; `note` : suivi d'une table ronde avec Kim-Tram Tran et Joel Viale (IBM) et Lucile Jeanneret (Microsoft) ; post LinkedIn `7392577351701913600` |
| Front-end & Beers    | `meetup`  | `2026-01-13T18:30` | Epitech Lille                                 | Soutenu par Ippon Technologies ; post LinkedIn `7413935895541723136`                                                                                                       |
| Epitech Summit Lille | `talk`    | `2026-02-04T16:30` | Epitech Lille, 101 rue de l'Hôpital Militaire | Page de la session ; post LinkedIn `7420034610526416896`                                                                                                                   |
| Devoxx France 2026   | `bof`     | `2026-04-23T20:00` | Palais des Congrès, Paris (salle Neuilly 251) | 55 min, piste « People & Culture » ; lien `session-page` : `https://m.devoxx.com/events/devoxxfr2026/talks/4001/concevons-nous-toujours-des-applications-pour-les-humains` |
| DevLille 2026        | `keynote` | `2026-06-12`       | Lille Grand Palais                            | Keynote d'ouverture ; replay, interview, Open Feedback ; 4 photos de Nicolas Detrez                                                                                        |

**2. « Don't be mad, BMAD »** :

| Session                                                          | Format | Date               | Lieu                  | Détails                                                                                                                              |
| ---------------------------------------------------------------- | ------ | ------------------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Data Science & Software Engineering Summit (AXA)                 | `talk` | `2026-11-04`       | Amsterdam             | Solo, en anglais ; titre propre « Don't BE MAD, BMAD! How agentic patterns save us from vibe-coding frenzy » ; 2 photos ; Sessionize |
| Ikivia, « L'IA rejoint l'équipe – Intégrer, tester, développer » | `talk` | `2026-11-26T19:00` | Quartier Libre, Lille | Avec Jean-François Jouannais et Djamel Labani ; réservation Eventbrite ; post LinkedIn `7532017685233164288`                         |

**3. « Popover & Anchor position API — The chosen one of modal window solution »** (titre lu sur la diapositive de titre, en anglais seulement), Popover API et Anchor Positioning en HTML et CSS natifs :

| Session                              | Format | Date      | Lieu      | Détails                                                                                                        |
| ------------------------------------ | ------ | --------- | --------- | -------------------------------------------------------------------------------------------------------------- |
| AXA Software Engineering Summit 2024 | `talk` | `2024-11` | Barcelone | Première conférence de Julien chez AXA, et la première en anglais ; solo ; post LinkedIn `7263512009143377920` |

**Photos** : Julien a fourni 18 photos le 28 novembre 2026, nommées d'après l'événement. Elles remplacent celles de la maquette. Répartition lue sur les images (à recouper avec les noms de fichiers) :

| Session        | Photos | Contenu                                                                                                | Crédit                                                   |
| -------------- | ------ | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| Séville 2025   | 2      | Julien au micro, Johnathan au pupitre ; Julien en portrait                                             | à fournir                                                |
| Barcelone 2024 | 3      | Diapositive de titre ; Julien devant la salle ; bande photomaton                                       | à fournir                                                |
| Epitech 2026   | 3      | Séance de questions ; deux images tirées d'une vidéo (portrait, micro)                                 | à fournir                                                |
| DevLille 2026  | 6      | Cinq photos de scène professionnelles ; une photo au téléphone depuis la salle (« A curent future ? ») | Nicolas Detrez pour les cinq ; à fournir pour la sixième |
| Amsterdam 2026 | 4      | La salle ; diapositive « Thanks » ; Julien en portrait ; photomaton avec deux collègues                | à fournir                                                |

Les liens LinkedIn s'écrivent `https://www.linkedin.com/feed/update/urn:li:activity:<id>/`. Les résumés FR/EN des talks 1 et 2 viennent de la maquette ; celui du talk 3 est à écrire (Claude propose, Julien corrige, comme pour les photos).

### Page Conférences

Pour ce lot, du HTML sémantique sans style, dans l'ordre de la maquette :

1. `<h1>` « Conférences » / « Talks », l'intro (« Sur scène, seul ou à deux. Replays, slides et photos. ») et le lien « Profil Sessionize ». Le lien vient d'un nouveau champ `sessionize` (URL facultative) dans `content/profile.json`.
2. Deux sections, « À venir » et « Passés ». Une section vide n'est pas affichée _(choix du builder)_.
3. Un `<article id="<slug du talk>">` par talk : titre, résumé, puis une liste de sessions. Chaque session est un élément `id="<slug de session>"` qui contient l'événement, la date (`<time datetime>`), le lieu, les co-speakers, les liens et les photos (avec `next/image`, sans recadrage, et le crédit du photographe s'il y en a un).

Un talk dont une session est à venir et une autre est passée apparaît dans « À venir » _(choix du builder)_. Il n'apparaît qu'une fois sur la page.

La route `app/[locale]/conferences/[slug]/` et l'entrée `/conferences/[slug]` de `i18n/routing.ts` sont supprimées. Elles n'ont jamais servi de contenu, donc aucune redirection n'est nécessaire. Le point reporté au lot 1 qui testait `/fr/talks/x` disparaît avec elles.

### Photos des talks

`pnpm photos:meta` accepte une collection : `pnpm photos:meta <dossier>` reste la galerie, et `pnpm photos:meta --collection conferences <dossier>` écrit dans `public/conferences/` et `content/conference-photos.json`. _(Choix du builder)_ La forme exacte de l'option est laissée au builder, tant que la commande d'aujourd'hui continue de fonctionner sans changement.

Le traitement, le schéma `Photo` et les règles de fusion sont **les mêmes** que pour la galerie : 2 560 px, qualité 90, aucune métadonnée, `alt` FR/EN obligatoire, `credit` facultatif. Pour une photo prise par un organisateur, le crédit doit être renseigné : ce n'est pas vérifiable automatiquement, c'est une règle de contenu documentée. Un champ facultatif `creditUrl` (URL) s'ajoute au schéma `Photo`, pour les deux collections : le crédit devient alors un lien vers le photographe (DevLille : « Nicolas Detrez », `https://www.instagram.com/nclsdtrz/`). Les `id` sont uniques dans chaque collection. `getPhotos` lit la galerie, et un chargeur dédié lit la collection des conférences.

### `content/podcast.json`

| Champ     | Type                               | Remarque                                                                                                         |
| --------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `feed`    | URL                                | Le flux RSS                                                                                                      |
| `hosts`   | tableau de noms                    | Franck, Julien                                                                                                   |
| `tagline` | texte localisé                     | « On parle ciné qui a mal vieilli, mais avec amour. »                                                            |
| `intro`   | texte localisé                     | Le paragraphe « Comme une pizza ananas à 3 h du matin… »                                                         |
| `listen`  | tableau `{ platform, url }`        | `spotify`, `apple-podcasts`, `deezer`, `youtube` ; le premier sert aussi pour « Tous les épisodes »              |
| `follow`  | tableau `{ network, handle, url }` | `instagram`, `twitch`, `tiktok`, `letterboxd`, `linktree` ; `handle` est affiché (« @pizza_ananar », « Franck ») |

Les URL viennent de la maquette. Le compte TikTok vient du Linktree du podcast : `@pizza.ananar`, `https://www.tiktok.com/@pizza.ananar`.

_(Choix du builder)_ Le podcast prend un JSON et non le `podcast.fr.mdx` du brief : il ne contient que des liens et deux courts textes, comme `profile.json`.

### Épisodes depuis le RSS

Un module `lib/podcast-feed.ts` lit le flux et renvoie les épisodes, validés par un schéma Zod `Episode` :

| Champ         | Source dans le RSS                                       | Remarque                                                                                                        |
| ------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `title`       | `item > title`                                           | Le nom du film                                                                                                  |
| `publishedAt` | `item > pubDate`                                         | Date affichée au format de la page (`11.11.2026` dans la maquette ; format exact au lot UI)                     |
| `duration`    | `itunes:duration` (`02:26:05`, ou un nombre de secondes) | Affichée « 2 h 26 » / « 2 h 26 min » selon la langue                                                            |
| `excerpt`     | `item > description`                                     | HTML retiré, entités décodées, espaces normalisés, coupé à environ 160 caractères à la fin d'un mot, avec « … » |
| `url`         | `item > link`                                            | Lien de l'épisode sur Spotify                                                                                   |

- La page affiche les **6 plus récents** (triés par `publishedAt`, pas par l'ordre du flux), puis « Tous les épisodes → », qui pointe vers le premier lien de `listen`.
- Sur `/en/podcast`, titres et extraits restent en français et portent `lang="fr"`.
- Le parseur XML est une dépendance à choisir et à épingler par le builder, version vérifiée sur npm.
- **Flux injoignable ou invalide** _(choix du builder)_ : le rendu lève une erreur. Au build, il échoue, et on le relance. Pendant une régénération ISR, Next.js garde la dernière version publiée : la page n'est jamais vide ni cassée.
- **Hors réseau pour les tests** : une variable d'environnement (par exemple `PODCAST_FEED_FILE`) remplace l'URL par un fichier de fixture du dépôt (`features/fixtures/podcast-feed.xml`, un extrait réduit du vrai flux). La CI et `pnpm test:e2e` l'utilisent. Les tests unitaires du parseur lisent la même fixture.

### Fraîcheur (ISR)

`/[locale]/podcast` et `/[locale]/conferences` se régénèrent au plus une fois par jour (`revalidate` de 86 400 s ; syntaxe exacte à vérifier dans la doc de Next.js 16). Les autres pages restent purement statiques. `pnpm check:static` doit toujours compter ces deux pages comme prérendues.

### Données structurées

- **`Event`**, un par session, dans un `<script type="application/ld+json">` sur la page Conférences : `name` (titre de la session ou du talk), `description` (résumé), `startDate`, `location` (`Place` avec `name`), `performer` (Julien et les co-speakers en `Person`), `eventAttendanceMode` hors ligne, `url` = URL de la page avec l'ancre de la session. Pour une date sans jour, le builder peut laisser la session sans `Event` _(choix du builder)_.
- **`PodcastSeries`** sur la page Pizza Ananar : `name`, `description` (tagline), `url`, `webFeed`, `author` (les deux animateurs), `inLanguage: "fr"`, `sameAs` (liens d'écoute).
- Les données JSON-LD sont construites par une fonction pure, testée en unitaire.

### Tests

- **Unitaires** : schémas (slug unique dans tout le fichier, photo inconnue, `kind` de lien), tri et « À venir / passé » (avec une date « aujourd'hui » injectée, y compris le jour même et une date en année seule), parsing RSS (durées dans les deux formats, extrait, entités HTML), construction du JSON-LD.
- **BDD** (`features/talks.feature`, `features/podcast.feature`), contre la fixture RSS :
  - un talk donné deux fois apparaît en un seul bloc avec ses deux sessions ;
  - `/fr/conferences#devlille-2026` mène à la session DevLille ; le lien « Voir le replay » pointe vers YouTube ;
  - `/en/talks` affiche les mêmes talks en anglais ;
  - la page podcast affiche 6 épisodes, chacun avec durée et lien d'écoute ;
  - `axe` sans violation sur les quatre pages.

### Documentation

`docs/features/talks.md` et `docs/features/podcast.md`, sur le modèle de `photos.md` : comment ajouter un talk ou une session, comment ajouter des photos de talk, d'où viennent les épisodes, et que faire si le flux change d'adresse. `docs/features/content.md` et `docs/features/photos.md` sont mis à jour pour la collection `conferences`. Le `CLAUDE.md` du projet aussi (structure de `content/`).

## Ce qui est laissé au builder

- Le parseur XML et sa version.
- La forme de l'option `--collection` du script.
- Le découpage en composants (`TalkArticle`, `TalkSession`, `EpisodeItem`…).
- Les clés exactes des messages next-intl.
- La syntaxe `revalidate` de Next.js 16 et son interaction avec `next-intl` (`setRequestLocale`).

## Originaux des photos de talks

Les 18 originaux sont directement sur le bureau de Julien (`~/Desktop/*.jpeg`), nommés d'après l'événement : `amsterdam*.jpeg` (4), `barcelone*.jpeg` et `barcelome3.jpeg` (3), `devlille*.jpeg` (6), `epitech*.jpeg` (3), `seville*.jpeg` (2). Le bureau contient d'autres fichiers et le dossier `photos/` de la galerie : _(choix du builder)_ le plan copie ces 18 fichiers dans un dossier temporaire, puis lance le script sur ce dossier. Les originaux restent intacts et ne sont pas déplacés. Les `id` sont ensuite renommés proprement (`devlille-2026-1`…), comme au lot 3.

## Questions ouvertes

Elles ne bloquent pas le code. Ce sont des contenus que seul Julien peut fournir.

- Le jour exact de Séville (novembre 2025) et de Barcelone (novembre 2024), s'il est connu ; sinon le mois suffit.
- Les crédits des photos qui ne sont pas de Nicolas Detrez. Pour une photo prise par Julien ou par un proche, `credit` reste vide.
