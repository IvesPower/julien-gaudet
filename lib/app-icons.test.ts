import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

describe("app icons", () => {
  it("the favicon holds 16, 32 and 48 px images", async () => {
    const ico = await readFile("app/favicon.ico");
    // ICO directory: count at byte 4, then 16-byte entries starting at 6.
    const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, index) =>
      ico.readUInt8(6 + index * 16),
    );
    expect(sizes).toEqual([16, 32, 48]);
  });

  it("the iPhone icon is 180 px and opaque", async () => {
    const { width, height } = await sharp("app/apple-icon.png").metadata();
    expect([width, height]).toEqual([180, 180]);
    expect((await sharp("app/apple-icon.png").stats()).isOpaque).toBe(true);
  });
});
