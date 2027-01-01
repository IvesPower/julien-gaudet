import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatDuration,
  getEpisodes,
  makeExcerpt,
  parseFeed,
  readFeed,
  toParagraphs,
} from "./podcast-feed";

const fixturePath = resolve(__dirname, "../features/fixtures/podcast-feed.xml");
const fixture = readFileSync(fixturePath, "utf8");

function feedWithItem(itemBody: string): string {
  return `<?xml version="1.0"?><rss xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" version="2.0"><channel><title>T</title><item><title>Ep</title><link>https://example.test/ep</link><pubDate>Wed, 11 Nov 2026 06:00:00 GMT</pubDate><description>Hello</description>${itemBody}</item></channel></rss>`;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseFeed", () => {
  const episodes = parseFeed(fixture);

  it("reads every item, most recent first", () => {
    expect(episodes).toHaveLength(8);
    expect(episodes[0]).toMatchObject({
      title: "Astérix & Obélix : Mission Cléopâtre",
      durationSeconds: 8765,
    });
    expect(episodes[0]?.publishedAt.startsWith("2026-11-11")).toBe(true);
    expect(episodes[0]?.url.startsWith("https://podcasters.spotify.com/")).toBe(
      true,
    );
    const times = episodes.map((e) => Date.parse(e.publishedAt));
    for (let i = 1; i < times.length; i++) {
      expect(times[i]).toBeLessThan(times[i - 1] ?? Infinity);
    }
  });

  it("accepts a duration given in plain seconds", () => {
    const episode = episodes.find((e) => e.title === "Mission Impossible 2");
    expect(episode?.durationSeconds).toBe(7527);
  });

  it("leaves the duration undefined when the item has none", () => {
    expect(parseFeed(feedWithItem(""))[0]?.durationSeconds).toBeUndefined();
  });

  it("reads MM:SS durations", () => {
    const xml = feedWithItem("<itunes:duration>12:30</itunes:duration>");
    expect(parseFeed(xml)[0]?.durationSeconds).toBe(750);
  });

  it("ignores an unreadable duration", () => {
    const xml = feedWithItem("<itunes:duration>soon</itunes:duration>");
    expect(parseFeed(xml)[0]?.durationSeconds).toBeUndefined();
  });

  it("handles a feed with a single item", () => {
    expect(parseFeed(feedWithItem(""))).toHaveLength(1);
  });

  it("throws when the feed has no episodes", () => {
    const xml =
      '<?xml version="1.0"?><rss version="2.0"><channel><title>T</title></channel></rss>';
    expect(() => parseFeed(xml)).toThrow("Podcast feed has no episodes");
  });

  it("names the item when it cannot be parsed", () => {
    const xml = feedWithItem("").replace(
      "Wed, 11 Nov 2026 06:00:00 GMT",
      "not a date",
    );
    expect(() => parseFeed(xml)).toThrow(/^Podcast feed item 1 \("Ep"\): /);
  });
});

describe("makeExcerpt", () => {
  it("cuts a long text at a word boundary and adds an ellipsis", () => {
    const text = "mot ".repeat(100).trim();
    const excerpt = makeExcerpt([text]);
    expect(excerpt.length).toBeLessThanOrEqual(161);
    expect(excerpt.endsWith("…")).toBe(true);
    const words = excerpt.slice(0, -1).split(" ");
    expect(words.every((w) => w === "mot")).toBe(true);
  });

  it("returns a short text unchanged", () => {
    expect(makeExcerpt(["Short.", "Too."])).toBe("Short. Too.");
  });
});

describe("toParagraphs", () => {
  it("strips tags, decodes entities and normalizes spaces", () => {
    expect(toParagraphs("<p>On parle de l&#39;an 2000&nbsp;!</p>")).toEqual([
      "On parle de l'an 2000 !",
    ]);
  });

  it("splits paragraphs and lines, without the empty ones", () => {
    expect(
      toParagraphs("<p><b>Un</b>, deux<br>trois</p><p><br></p>\n<p>Quatre</p>"),
    ).toEqual(["Un, deux", "trois", "Quatre"]);
  });
});

describe("formatDuration", () => {
  it("formats hours and minutes per locale", () => {
    expect(formatDuration(8765, "fr")).toBe("2 h 26");
    expect(formatDuration(8765, "en")).toBe("2 h 26 min");
  });

  it("formats durations under an hour in minutes", () => {
    expect(formatDuration(3000, "fr")).toBe("50 min");
    expect(formatDuration(3000, "en")).toBe("50 min");
  });
});

describe("readFeed", () => {
  it("reads the local file when PODCAST_FEED_FILE is set", async () => {
    const xml = await readFeed("https://example.test/rss", {
      PODCAST_FEED_FILE: fixturePath,
    });
    expect(xml).toBe(fixture);
  });

  it("throws when the feed answers with an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 503 })),
    );
    await expect(readFeed("https://example.test/rss", {})).rejects.toThrow(
      "Podcast feed https://example.test/rss answered 503",
    );
  });
});

describe("readFeed network failures", () => {
  it("names the feed when the request fails", async () => {
    const cause = new TypeError("fetch failed");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw cause;
      }),
    );
    await expect(
      readFeed("https://example.test/rss", {}),
    ).rejects.toMatchObject({
      message: "Podcast feed https://example.test/rss unreachable",
      cause,
    });
  });

  it("passes a timeout signal to fetch", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response("<rss/>"));
    vi.stubGlobal("fetch", fetchMock);
    await readFeed("https://example.test/rss", {});
    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("getEpisodes", () => {
  it("names the feed when it has no episodes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            '<?xml version="1.0"?><rss version="2.0"><channel><title>T</title></channel></rss>',
          ),
      ),
    );
    await expect(
      getEpisodes("https://example.test/rss", 6, {}),
    ).rejects.toThrow("Podcast feed https://example.test/rss has no episodes");
  });

  it("returns the first `count` episodes", async () => {
    const episodes = await getEpisodes("https://example.test/rss", 6, {
      PODCAST_FEED_FILE: fixturePath,
    });
    expect(episodes).toHaveLength(6);
    expect(episodes[0]?.title).toBe("Astérix & Obélix : Mission Cléopâtre");
  });
});
