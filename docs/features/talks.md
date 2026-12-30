# Conférences

La page `/conferences` (`/en/talks` en anglais) liste chaque talk et chacune de ses sessions. Tout vient de `content/conferences.json`. Ajouter un talk ou une session ne touche pas au code. Les dates sont écrites en toutes lettres (« 12 juin 2026 18:30 »), avec la précision du fichier.

## Le chemin du contenu

1. **Fichier** : `content/conferences.json`, un tableau de talks.
2. **Schéma** : [`lib/schemas.ts`](../../lib/schemas.ts) (`talkSchema`, `talkSessionSchema`, `talksSchema`). Les types en sont dérivés.
3. **Chargeur** : `getTalks(locale)` dans [`lib/content.ts`](../../lib/content.ts) valide le fichier, résout les textes dans la langue de la page, rattache les photos et calcule « à venir / passé ». Le tri et le calcul de date sont dans [`lib/talks.ts`](../../lib/talks.ts).
4. **Page statique** : `app/[locale]/conferences/page.tsx` affiche le menu et la bande de logos ([`components/talks/talks-menu.tsx`](../../components/talks/talks-menu.tsx)), puis un groupe par talk et un bloc par session ([`components/talks/talk-session.tsx`](../../components/talks/talk-session.tsx)).

## Talk et session

Un **talk** est un sujet (titre, résumé). Une **session** est une fois où il a été donné (ou le sera) : un événement, une date, un lieu. Un même talk peut avoir plusieurs sessions.

Talk :

- `slug` : kebab-case, ancre de l'`<article>` (`/fr/conferences#<slug>`).
- `title`, `abstract` : textes localisés `{ "fr", "en" }` (repli sur le français avec `lang="fr"`, voir [`content.md`](content.md)).
- `sessions` : au moins une.

Session :

- `slug` : kebab-case, ancre de la session (`/fr/conferences#<slug>`). Les slugs de talks et de sessions partagent un seul espace de noms dans le fichier : un doublon fait échouer le build.
- `event` : nom de l'événement, texte simple ou localisé.
- `title` (facultatif) : titre propre à la session, s'il diffère de celui du talk.
- `format` : `talk`, `keynote`, `bof`, `meetup` ou `round-table`.
- `date` : `YYYY`, `YYYY-MM`, `YYYY-MM-DD` ou `YYYY-MM-DDTHH:mm` (heure de Paris). La précision écrite est la précision affichée.
- `place` : texte localisé.
- `coSpeakers` : tableau de noms (vide si Julien est seul).
- `language` (facultatif) : `fr` ou `en`, langue de la session. Elle n'est affichée que si elle diffère de la langue de la page.
- `note` (facultatif) : texte localisé.
- `links` : tableau, éventuellement vide. `kind` vaut `replay`, `interview`, `slides`, `feedback`, `session-page`, `tickets` ou `post` (le libellé vient de `messages/*.json`), ou `other` avec un `label` localisé. Un lien `tickets` n'est plus affiché une fois la session passée : inutile de l'enlever du fichier.
- `photos` (facultatif) : ids de photos de la collection des conférences (voir plus bas).
- `logo` (facultatif) : nom d'un fichier de `public/experience/` (le dossier des logos d'organisations), affiché dans la tuile de la session. Un fichier absent fait échouer le build.
- `monogram` (facultatif) : 1 à 3 caractères, affichés dans la tuile sans logo. Sans lui, les initiales des deux premiers mots de l'événement (texte français).

## Ajouter un talk

Ajouter un objet dans `content/conferences.json`, à n'importe quelle place : l'ordre affiché est calculé.

```json
{
  "slug": "mon-talk",
  "title": { "fr": "Mon talk", "en": "My talk" },
  "abstract": { "fr": "Le résumé.", "en": "The abstract." },
  "sessions": [
    {
      "slug": "mon-evenement-2027",
      "event": "Mon événement 2027",
      "format": "talk",
      "date": "2027-03-18T14:00",
      "place": { "fr": "Lille", "en": "Lille, France" },
      "coSpeakers": [],
      "links": [{ "kind": "tickets", "url": "https://example.com/billets" }]
    }
  ]
}
```

## Ajouter une session

Ajouter un objet dans le tableau `sessions` du talk concerné. Il n'y a pas d'ordre à respecter : les sessions sont affichées de la plus récente à la plus ancienne (une date incomplète compte comme son premier jour).

## Ajouter des photos de talk

Les photos de talk forment une collection à part de la galerie : `content/conference-photos.json` et `public/conferences/`. Le traitement est celui de la galerie (voir [`photos.md`](photos.md)).

1. Copier les originaux dans un dossier hors du dépôt (les originaux ne sont ni déplacés ni modifiés).
2. Lancer `pnpm photos:meta --collection conferences <dossier>`.
3. Dans `content/conference-photos.json`, renommer les `id` en `<slug de la session>-<n>` (`amsterdam-2026-1`, `amsterdam-2026-2`…), puis relancer la commande : le fichier servi est renommé.
4. Écrire à la main `alt.fr` et `alt.en` (obligatoires), et `credit` (et `creditUrl`, facultatif) quand le photographe n'est pas Julien. Le crédit d'une photo prise par un organisateur ou un tiers est une règle de contenu : le script ne peut pas la vérifier.
5. Ajouter les `id` au champ `photos` de la session, dans `content/conferences.json`.

Une session qui cite un `id` inconnu fait échouer le build (`unknown photo "<id>"`).

## Ancres

Chaque talk a l'ancre `#<slug du talk>` (sur l'`<article>`) et chaque session l'ancre `#<slug de la session>` (sur son `<li>`). Une ancre de talk ouvre le talk sur sa **session mise en avant** : la prochaine session à venir, sinon la plus récente. Une ancre de session ouvre son talk sur cette session. Une ancre inconnue ouvre le premier talk. Les sections « à venir » et « passé » ont `#talks-upcoming` et `#talks-past`. Il n'y a pas de page par talk : tout est sur `/conferences`.

## Affichage

La page a trois états, comme le Parcours (voir [`experience.md`](experience.md)) :

- **Sans JavaScript, ou avant l'hydratation** : toutes les sessions sont affichées, sous le titre de leur talk ; sur ordinateur, le menu de gauche est une table des matières collante. Chaque session est un bloc : bandeau rouille (type et date, titre du talk, événement et lieu), détail sur fond blanc (intervenants, résumé, liens), puis photos entières.
- **Avec JavaScript, sur ordinateur** (`[data-enhanced]`) : le même menu que Parcours, avec une section repliable par talk et ses sessions dedans. Il choisit la session affichée, seule, dans un bloc aussi haut que son contenu, centré dans la hauteur de la page ; le compteur et les flèches, masqués sur tablette, parcourent toutes les sessions.
- **Avec JavaScript, sur téléphone (≤ 760 px)** : comme sur Parcours, une bande de logos à attraper, avec le titre de chaque talk au-dessus de ses sessions, puis une carte par session, à balayer (voir [« Cartes du téléphone »](experience.md#cartes-du-téléphone)). Un titre plus long que ses logos passe sur deux lignes, jamais coupé.

Les photos d'une session forment une **pile de tirages** : un cadre blanc prend la forme de chaque photo, montrée **entière** (270 px de haut au plus, 200 px sous 1 100 px de large), donc une photo en portrait n'allonge pas le bloc. Avec JavaScript (`[data-single]`), trois tirages au plus dépassent sous celui du dessus ; un clic sur la pile ou les flèches passe au suivant, en boucle. Sans JavaScript, les tirages sont l'un sous l'autre. Une session sans photo n'a que son texte.

La photo entière remplace la photo recadrée du 3 décembre 2026 (voir le [design du 29 décembre](../superpowers/specs/2026-12-29-rust-panels-design.md)). Le bloc est partagé avec Parcours et Projets : [`panel.module.css`](../../components/ui/panel.module.css) et [`panel-controls.tsx`](../../components/ui/panel-controls.tsx).

L'ancre d'un talk ouvre sa session mise en avant ([`lib/talks-nav.ts`](../../lib/talks-nav.ts)) ; celle d'une session, cette session. Le menu et la sélection sont partagés avec Parcours : [`explorer.tsx`](../../components/ui/explorer.tsx), [`explorer-rail.tsx`](../../components/ui/explorer-rail.tsx) et `explorer-page.module.css`. Les photos sont dans [`session-photos.tsx`](../../components/talks/session-photos.tsx). Le lien principal d'une session (bouton rouille) est son replay ou sa billetterie ; les autres liens sont en verre clair.

## À venir et passé

« Aujourd'hui » se calcule en heure de Paris (`Europe/Paris`). Une session est à venir tant que son jour, ou la fin de son mois ou de son année quand le jour manque, n'est pas passé. Un talk est « à venir » s'il a au moins une session à venir. Les talks à venir passent devant, puis les passés, chaque groupe trié par sa session la plus récente. Une session à venir porte la mention « À venir » dans le menu et sur son bandeau.

## Régénération quotidienne

La page exporte `revalidate = 86400` (ISR) : elle est régénérée au plus une fois par jour, ce qui fait passer un talk de « à venir » à « passé » sans nouveau déploiement. Si une régénération échoue, Vercel garde la dernière version servie. La valeur est un littéral car Next.js l'analyse statiquement.

## Données structurées

[`lib/structured-data.ts`](../../lib/structured-data.ts) produit un `Event` schema.org (JSON-LD) par session datée au jour près (`YYYY-MM-DD` ou avec l'heure). Une session datée à l'année ou au mois seulement n'en produit pas : une date approximative n'est pas une date d'événement. `url` pointe vers l'ancre de la session. Le script est inséré dans la page avec `<` échappé (`jsonLdScript`).

## Ce qui fait échouer le build

Une `ContentError` nomme le fichier et le champ : champ obligatoire manquant, valeur hors liste (`format`), date mal formée, champ inconnu, URL invalide, slug en double, photo inconnue.
