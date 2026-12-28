import { z } from "zod";
import { parseRatedFilms } from "../letterboxd-feed.ts";
import type { RecoItem } from "../schemas.ts";

/**
 * Turns what Letterboxd and Open Library return into the draft of a pick.
 * No network here: the script fetches and passes the text in.
 */

/** A pick before its cover is written and Julien adds a favorite or a note. */
export type ItemDraft = Omit<RecoItem, "cover" | "favorite" | "note"> & {
  coverUrl?: string;
};
/** The feed has no director: `creator` comes from the --creator flag. */
export type FilmDraft = Omit<ItemDraft, "creator">;

/** "Dune : Deuxième partie" → "dune-deuxieme-partie". */
export function slugify(title: string): string {
  return title
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** A rated film of the feed, found by its review link or its title (any case). */
export function findFilm(
  feedXml: string,
  query: string,
): FilmDraft | undefined {
  const wanted = query.trim().toLowerCase();
  const film = parseRatedFilms(feedXml).find(
    (f) => f.reviewUrl === query.trim() || f.title.toLowerCase() === wanted,
  );
  if (!film) return undefined;
  return {
    id: slugify(film.title),
    category: "film",
    // Letterboxd titles are in English: keep them on the English page.
    title: { fr: film.title, en: film.title },
    year: film.year,
    rating: film.rating,
    url: film.reviewUrl,
    coverUrl: film.posterUrl,
  };
}

/** The title of a film the feed does not have; a link is not a title. */
export function titleFromQuery(query: string): RecoItem["title"] | undefined {
  return /^https?:\/\//i.test(query.trim()) ? undefined : { fr: query };
}

const bookSchema = z.object({
  title: z.string().min(1),
  authors: z.array(z.object({ name: z.string().min(1) })).min(1),
  publish_date: z.string().regex(/\d{4}/),
  cover: z.object({ large: z.url() }).optional(),
});

/**
 * A book from the answer of `openlibrary.org/api/books?bibkeys=ISBN:<isbn>&format=json&jscmd=data`.
 * The rating is left to Julien.
 */
export function bookFromOpenLibrary(
  json: unknown,
  isbn: string,
): Omit<ItemDraft, "rating"> {
  const entry: unknown =
    typeof json === "object" && json !== null
      ? Object.entries(json).find(([key]) => key === `ISBN:${isbn}`)?.[1]
      : undefined;
  if (entry === undefined) {
    throw new Error(`Open Library has no book for ISBN ${isbn}`);
  }
  const book = bookSchema.parse(entry);
  const years = book.publish_date.match(/\d{4}/g) ?? [];
  return {
    id: slugify(book.title),
    category: "book",
    title: { fr: book.title },
    year: Number(years.at(-1)),
    creator: book.authors[0]?.name ?? "",
    url: `https://openlibrary.org/isbn/${isbn}`,
    coverUrl:
      book.cover?.large ??
      `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`,
  };
}
