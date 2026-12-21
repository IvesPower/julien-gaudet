import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/** Long side of a served cover: enough for a 2x card, small in the repository. */
const LONG_SIDE = 600;

/** Writes `image` as a WebP at most 600 px on its long side, never enlarged. */
export async function writeCover(
  image: Buffer,
  outFile: string,
): Promise<{ width: number; height: number }> {
  await mkdir(path.dirname(outFile), { recursive: true });
  const { width, height } = await sharp(image)
    .rotate()
    .resize(LONG_SIDE, LONG_SIDE, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(outFile);
  return { width, height };
}
