/** Index of the entry named by a URL anchor; the first one when unknown. */
export function indexFromHash(hash: string, slugs: readonly string[]): number {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  let slug: string;
  try {
    slug = decodeURIComponent(raw);
  } catch {
    return 0;
  }
  return Math.max(0, slugs.indexOf(slug));
}

/** Keeps `index` between the first and the last entry. */
export function clampIndex(index: number, length: number): number {
  return Math.min(Math.max(index, 0), length - 1);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "01 / 12": position of the entry, counted from 1. */
export function formatCounter(index: number, length: number): string {
  return `${pad(index + 1)} / ${pad(length)}`;
}

/**
 * The anchor that names the selected entry: `hash` when it names an entry,
 * else `previous`. Another anchor of the page (the skip link's `#main`)
 * does not change the selection.
 */
export function keepEntryHash(
  hash: string,
  previous: string,
  slugs: readonly string[],
): string {
  const slug = hash.startsWith("#") ? hash.slice(1) : hash;
  let decoded: string;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    return previous;
  }
  return slugs.includes(decoded) ? hash : previous;
}
