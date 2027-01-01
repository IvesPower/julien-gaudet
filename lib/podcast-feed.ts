import { readFile } from "node:fs/promises";
import { XMLParser } from "fast-xml-parser";
import { z } from "zod";
import type { AppLocale } from "@/i18n/routing";
import { episodeSchema, type Episode } from "@/lib/schemas";

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (match, body: string) => {
      if (body.startsWith("#")) {
        const isHex = body[1] === "x" || body[1] === "X";
        const code = Number.parseInt(
          body.slice(isHex ? 2 : 1),
          isHex ? 16 : 10,
        );
        return Number.isNaN(code) ? match : String.fromCodePoint(code);
      }
      return NAMED_ENTITIES[body.toLowerCase()] ?? match;
    },
  );
}

/** The paragraphs of an HTML description, in plain text. */
export function toParagraphs(html: string): string[] {
  return html
    .split(/<\/p>|<br\s*\/?>/i)
    .map((part) =>
      decodeEntities(part.replace(/<[^>]*>/g, ""))
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((text) => text !== "");
}

/** Start of a description, cut at a word boundary. */
export function makeExcerpt(paragraphs: string[], max = 160): string {
  const text = paragraphs.join(" ");
  if (text.length <= max) return text;
  let cut = text.slice(0, max);
  if (!/\s/.test(text.charAt(max))) {
    const lastSpace = cut.lastIndexOf(" ");
    if (lastSpace > 0) cut = cut.slice(0, lastSpace);
  }
  return `${cut.trimEnd()}…`;
}

/** Whole minutes, e.g. "2 h 26" (fr) or "2 h 26 min" (en). */
export function formatDuration(seconds: number, locale: AppLocale): string {
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  const padded = String(minutes).padStart(2, "0");
  return locale === "fr" ? `${hours} h ${padded}` : `${hours} h ${padded} min`;
}

function parseDuration(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined;
  const parts = value.trim().split(":");
  if (parts.length > 3 || !parts.every((p) => /^\d+$/.test(p)))
    return undefined;
  const seconds = parts.reduce((total, p) => total * 60 + Number(p), 0);
  return seconds > 0 ? seconds : undefined;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  processEntities: true,
  parseTagValue: false,
  trimValues: true,
});

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

const itemSchema = z.record(z.string(), z.unknown());
const feedSchema = z.object({
  rss: z.object({
    channel: z.object({
      item: z.union([z.array(itemSchema), itemSchema]).optional(),
    }),
  }),
});

export function parseFeed(xml: string): Episode[] {
  const { item: rawItems } = feedSchema.parse(parser.parse(xml)).rss.channel;
  // A feed with a single episode yields an object instead of an array.
  const items =
    rawItems === undefined
      ? []
      : Array.isArray(rawItems)
        ? rawItems
        : [rawItems];
  if (items.length === 0) throw new Error("Podcast feed has no episodes");
  return items
    .map((item, index) => {
      const description = toParagraphs(asText(item.description));
      try {
        return episodeSchema.parse({
          title: asText(item.title),
          publishedAt: new Date(asText(item.pubDate)).toISOString(),
          durationSeconds: parseDuration(item["itunes:duration"]),
          excerpt: makeExcerpt(description),
          description,
          url: asText(item.link),
        });
      } catch (error) {
        const title = asText(item.title);
        const label = title ? ` ("${title}")` : "";
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`Podcast feed item ${index + 1}${label}: ${reason}`, {
          cause: error,
        });
      }
    })
    .toSorted((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export async function readFeed(
  feedUrl: string,
  env: Record<string, string | undefined> = process.env,
): Promise<string> {
  if (env.PODCAST_FEED_FILE) {
    return readFile(env.PODCAST_FEED_FILE, "utf8");
  }
  let res: Response;
  try {
    res = await fetch(feedUrl, { signal: AbortSignal.timeout(15_000) });
  } catch (cause) {
    throw new Error(`Podcast feed ${feedUrl} unreachable`, { cause });
  }
  if (!res.ok) {
    throw new Error(`Podcast feed ${feedUrl} answered ${res.status}`);
  }
  return res.text();
}

export async function getEpisodes(
  feedUrl: string,
  count = 6,
  env: Record<string, string | undefined> = process.env,
): Promise<Episode[]> {
  try {
    return parseFeed(await readFeed(feedUrl, env)).slice(0, count);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Podcast feed has no episodes"
    ) {
      throw new Error(`Podcast feed ${feedUrl} has no episodes`, {
        cause: error,
      });
    }
    throw error;
  }
}
