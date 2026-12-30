---
name: recommandations
description: Publish Julien's monthly picks (films, series, books, video games, Apple Music playlist) or a new Letterboxd export (yearly tops, catch-ups, podcast seasons) on the Recommendations page (/fr/recommandations). Use when Julien gives the works of a month, even loosely ("this month: Perfect Days 4.5 coup de cœur, Klara…"), asks to add or fix a pick, or sends a new Letterboxd export.
---

# Recommendations

The page reads `content/recommandations/<YYYY-MM>.json` (one file per month) and `content/recommandations/recap/<YYYY>.json` (the ranked lists of a year), validated by `lib/schemas.ts`. Covers live in `public/recommandations/`. Never write a cover by hand: the scripts download, resize and name it. Read `docs/features/recommendations.md` for the format.

## A month

Julien gives the works in any order and shape. For each one, gather:

- **Category**: film, series, book or game.
- **Rating** out of 5, by half stars. Required. Recommended above 2.5, not recommended at 2.5 or less: the page computes it.
- **Favorite** (« coup de cœur »): only Julien decides, and only for a rating above 2.5.
- **His sentence** (French), optional; the English one is optional too. Never write or polish a sentence for him: quote him. You may offer an English translation of his sentence and use it only if he accepts it.

Then run one command per work, from the repository root:

| Work | Command |
| --- | --- |
| Film (rated on Letterboxd lately) | `pnpm recos:add <YYYY-MM> film "<title or review link>" --creator "<director>"` |
| Film no longer in the feed (~10 last entries) | add `--title "<title>" --cover <poster-url> --year <n> --rating <n> --url <letterboxd-url>` |
| Book | `pnpm recos:add <YYYY-MM> book <isbn> --rating <n> [--title "<French title>"]` |
| Book unknown to Open Library (most French editions) | add `--title "<French title>" --year <n> --creator "<author>" --url <page> --cover <image-url>` |
| Series | `pnpm recos:add <YYYY-MM> series --title "<title>" --year <n> --creator "<creator>" --platform "<Apple TV+…>" --rating <n> --url <url> --cover <image-url>` |
| Game | same as a series with `game`, `--creator "<studio>"`, `--platform "<PC, Switch…>"` |
| Playlist | `pnpm recos:add <YYYY-MM> playlist <apple-music-url> --cover <artwork-url>` |

Always pass `--note-en` with `--note`: translate his sentence and show him the translation, or the English page falls back to French.

Common flags: `--favorite`, `--note "<fr>"`, `--note-en "<en>"`, `--title-en "<en>"`, `--id <kebab-case>`. Running a command again for the same work corrects it: the favorite, the sentence, the English title and the platform are kept unless given again (`--no-favorite` clears the favorite). `--cover` also takes the path of a local file, for an image whose margins had to be trimmed.

- The film rating, year, poster and review link come from Julien's Letterboxd feed; the director does not: ask or look it up and say where it comes from.
- A book: find the ISBN of the edition he read (ask, or look it up and confirm with him). Open Library gives the original title: pass `--title` with the French title when he read it in French.
- Whenever a cover URL is not given by the feed or Open Library: take official artwork (distributor, publisher), open the image to check it is the right work, show it to Julien and wait for his OK before running the command.
- Babelio refuses automated reading (403): ask him for the rating of a book.
- For a film out of the feed, the rating and his review are in `reviews.csv` of his Letterboxd export, when he has a recent one.
- Ask only for what is missing, in one message.

The first command of a month writes `publishedOn` with today's date: the home page announces the month for a week from that day. If the pull request will be merged later, set it to that day in the month file.

Once the month is written, show Julien the list (title, rating, verdict, favorite, sentence) and wait for his OK.

## The ranked lists (tops, catch-ups, podcast seasons)

The first 10 films of each list follow Letterboxd every day by themselves. For the rest, Julien exports his data from Letterboxd (Settings → Data → Export your data) and gives the unzipped folder. Run:

```bash
pnpm lists:sync <export-folder>
```

It rewrites every `mon-top-<YYYY>`, `mes-rattrapages-<YYYY>` and `pizza-ananar-saison-<n>` list, and finds new films on TMDB (French title, posters). It lists the films it cannot settle: compare director, cast and vote count on TMDB, then re-run with `--tmdb "<title> (<year>)=<id>"`. A single match can still be an obscure namesake: check short or common titles. A film TMDB does not have needs `--poster <list>:<rank>=<image>`: propose the poster to Julien first.

## Check and publish

1. `pnpm test` and `pnpm build`, both green.
2. Open `/fr/recommandations` (`pnpm start` after the build, or the dev server) and look at the month at desktop and phone widths.
3. Branch `feat/recos-<YYYY-MM>` (or `feat/lists-<YYYY-MM-DD>`), commit `feat(content): add the <Month YYYY> picks / ajouter les recommandations de <mois AAAA>`, then a pull request following the global rules (English then French description). Never push to `main`.
