import { existsSync } from "node:fs";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getPodcastSeasons } from "./podcast-seasons";

const film = (rank: number) => ({
  rank,
  title: `Film ${rank}`,
  year: 1996,
  url: `https://boxd.it/${rank}`,
  rating: 4.5,
});

async function setup(files: Record<string, unknown>): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "seasons-"));
  await mkdir(path.join(dir, "podcast-saisons"));
  await Promise.all(
    Object.entries(files).map(([name, data]) =>
      writeFile(path.join(dir, "podcast-saisons", name), JSON.stringify(data)),
    ),
  );
  return dir;
}

describe("getPodcastSeasons", () => {
  it("lists the seasons by number, latest first", async () => {
    const dir = await setup({
      "2.json": { films: [film(1)] },
      "10.json": { films: [film(1)] },
      "1.json": { films: [film(1), film(2)] },
    });
    const seasons = await getPodcastSeasons("fr", undefined, dir);
    expect(seasons.map((s) => s.season)).toEqual([10, 2, 1]);
    expect(seasons[2]?.films[1]).toMatchObject({
      title: "Film 2",
      rating: 4.5,
    });
  });

  it("is empty without a season file", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "seasons-"));
    expect(await getPodcastSeasons("fr", undefined, dir)).toEqual([]);
  });

  it("names the file when its name or content is wrong", async () => {
    await expect(
      getPodcastSeasons(
        "fr",
        undefined,
        await setup({ "saison-3.json": { films: [film(1)] } }),
      ),
    ).rejects.toThrow("podcast-saisons/saison-3.json");
    await expect(
      getPodcastSeasons(
        "fr",
        undefined,
        await setup({ "3.json": { films: [] } }),
      ),
    ).rejects.toThrow("podcast-saisons/3.json");
  });

  it("adds a season that only the live lists have", async () => {
    const dir = await setup({ "1.json": { films: [film(1)] } });
    const seasons = await getPodcastSeasons(
      "fr",
      {
        slugs: ["pizza-ananar-saison-2", "mon-top-2026"],
        merge: (slug, stored) =>
          Promise.resolve(
            slug === "pizza-ananar-saison-2"
              ? [{ rank: 1, title: "New", url: "https://letterboxd.com/n/" }]
              : stored,
          ),
      },
      dir,
    );
    expect(seasons.map((s) => [s.season, s.films[0]?.title])).toEqual([
      [2, "New"],
      [1, "Film 1"],
    ]);
  });

  // The page is regenerated in a function without public/: checked here.
  it("cites only posters that exist", async () => {
    const missing = (await getPodcastSeasons("fr"))
      .flatMap((s) => s.films)
      .flatMap((f) => (f.cover?.src.startsWith("/") ? [f.cover.src] : []))
      .filter((src) => !existsSync(path.join(process.cwd(), "public", src)));
    expect(missing).toEqual([]);
  });
});
