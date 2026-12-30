/** A film title reduced to what tells it apart: no case, accent or punctuation. */
export function normalizeTitle(title: string): string {
  return title
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replaceAll("&", " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * The year Letterboxd adds to the link of a film that shares its title:
 * "nosferatu-2024" → 2024. A number of the title itself is not a year.
 */
export function yearInSlug(slug: string, title: string): number | undefined {
  const year = /-((?:18|19|20)\d{2})$/.exec(slug)?.[1];
  return year && !normalizeTitle(title).endsWith(year)
    ? Number(year)
    : undefined;
}
