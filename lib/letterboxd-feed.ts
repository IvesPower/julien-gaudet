import { readFile } from "node:fs/promises";
import { XMLParser } from "fast-xml-parser";
import { z } from "zod";
import { lastFilmSchema, type LastFilm } from "./schemas.ts";

// Must match images.remotePatterns in next.config.ts, or the image optimizer
// refuses the poster.
const POSTER_HOST = "a.ltrbxd.com";
const POSTER_PATH = "/resized/";

const parser = new XMLParser({
  ignoreAttributes: false,
  processEntities: true,
  parseTagValue: false,
  trimValues: true,
});

const itemSchema = z.record(z.string(), z.unknown());
const feedSchema = z.object({
  rss: z.object({
    channel: z.object({
      item: z.union([z.array(itemSchema), itemSchema]).optional(),
    }),
  }),
});

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** First poster of the description, kept only where next/image may load it. */
function posterOf(descriptionHtml: string): string | undefined {
  const src = /<img[^>]*\ssrc="([^"]+)"/.exec(descriptionHtml)?.[1];
  if (!src) return undefined;
  try {
    const url = new URL(src);
    return url.protocol === "https:" &&
      url.hostname === POSTER_HOST &&
      url.pathname.startsWith(POSTER_PATH)
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

type FeedItem = z.infer<typeof itemSchema>;

/** The entries of a feed that carry a rating: lists and unrated diary entries have none. */
function ratedItems(xml: string): FeedItem[] {
  const { item: rawItems } = feedSchema.parse(parser.parse(xml)).rss.channel;
  const items =
    rawItems === undefined
      ? []
      : Array.isArray(rawItems)
        ? rawItems
        : [rawItems];
  return items.filter((i) => asText(i["letterboxd:memberRating"]) !== "");
}

function filmOf(item: FeedItem): LastFilm {
  return lastFilmSchema.parse({
    title: asText(item["letterboxd:filmTitle"]),
    year: Number(asText(item["letterboxd:filmYear"])),
    watchedDate: asText(item["letterboxd:watchedDate"]),
    rating: Number(asText(item["letterboxd:memberRating"])),
    reviewUrl: asText(item.link),
    posterUrl: posterOf(asText(item.description)),
  });
}

/**
 * The first rated entry of a Letterboxd feed. Throws on invalid XML or when
 * that entry is invalid; later entries are not read.
 */
export function parseLastFilm(xml: string): LastFilm | undefined {
  const [item] = ratedItems(xml);
  return item && filmOf(item);
}

/** Every rated entry of a Letterboxd feed, in feed order. Throws on any invalid one. */
export function parseRatedFilms(xml: string): LastFilm[] {
  return ratedItems(xml).map(filmOf);
}

/** Above 2.5 out of 5, the film is recommended. */
export function isRecommended(rating: number): boolean {
  return rating > 2.5;
}

/** Letterboxd-style stars, e.g. 2.5 → "★★½". */
export function formatStars(rating: number): string {
  const full = Math.floor(rating);
  return "★".repeat(full) + (rating - full >= 0.5 ? "½" : "");
}

export async function readFeed(
  username: string,
  env: Record<string, string | undefined> = process.env,
): Promise<string> {
  if (env.LETTERBOXD_FEED_FILE) {
    return readFile(env.LETTERBOXD_FEED_FILE, "utf8");
  }
  const feedUrl = `https://letterboxd.com/${username.toLowerCase()}/rss/`;
  let res: Response;
  try {
    res = await fetch(feedUrl, { signal: AbortSignal.timeout(15_000) });
  } catch (cause) {
    throw new Error(`Letterboxd feed ${feedUrl} unreachable`, { cause });
  }
  if (!res.ok) {
    throw new Error(`Letterboxd feed ${feedUrl} answered ${res.status}`);
  }
  return res.text();
}

/**
 * The last film rated by `username`, or undefined. Never throws: the 404 page
 * must render (and the build succeed) even when the feed is down.
 */
export async function getLastFilm(
  username: string | undefined,
  env: Record<string, string | undefined> = process.env,
): Promise<LastFilm | undefined> {
  if (!username) return undefined;
  try {
    return parseLastFilm(await readFeed(username, env));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`letterboxd: no film (${reason})`);
    return undefined;
  }
}
