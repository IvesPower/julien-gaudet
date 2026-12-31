/**
 * Index of the entry named by a URL anchor, or by an alias of it (a talk opens
 * one of its sessions); the first one when unknown.
 */
export function indexFromHash(
  hash: string,
  slugs: readonly string[],
  aliases: Readonly<Record<string, string>> = {},
): number {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  let slug: string;
  try {
    slug = decodeURIComponent(raw);
  } catch {
    return 0;
  }
  const entry = Object.hasOwn(aliases, slug) ? aliases[slug] : slug;
  return Math.max(0, slugs.indexOf(entry ?? slug));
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

/** Where the eyes are, in the scroll area: 30% of the way down. */
const READING_LINE = 0.3;

/**
 * The entry being read. `tops`: top of each entry in the scrolled content.
 * Over the last screen the reading line goes down to the bottom, so that
 * short entries that never reach the top are picked in turn.
 */
export function readingIndex(
  tops: readonly number[],
  { top, view, height }: { top: number; view: number; height: number },
): number {
  if (top <= 0) return 0;
  const left = height - view - top;
  const line = top + Math.min(view, Math.max(view * READING_LINE, view - left));
  return Math.max(
    0,
    tops.findLastIndex((entry) => entry <= line),
  );
}
