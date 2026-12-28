import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { readImage, writeCover } from "./cover";

const png = (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: { r: 0, g: 0, b: 0 } },
  })
    .png()
    .toBuffer();

describe("writeCover", () => {
  it("shrinks the long side to 600 px in WebP", async () => {
    const out = path.join(
      await mkdtemp(path.join(tmpdir(), "cover-")),
      "a/b.webp",
    );
    expect(await writeCover(await png(1200, 1800), out)).toEqual({
      width: 400,
      height: 600,
    });
    const meta = await sharp(out).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(["webp", 400, 600]);
  });

  it("never enlarges a small image", async () => {
    const out = path.join(
      await mkdtemp(path.join(tmpdir(), "cover-")),
      "c.webp",
    );
    expect(await writeCover(await png(300, 450), out)).toEqual({
      width: 300,
      height: 450,
    });
  });
});

describe("readImage", () => {
  it("reads a local file", async () => {
    const file = path.join(await mkdtemp(path.join(tmpdir(), "cover-")), "x");
    await writeFile(file, "image");
    expect((await readImage(file)).toString()).toBe("image");
  });
});
