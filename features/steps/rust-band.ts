import { expect, type Locator } from "@playwright/test";

/** The shared block: a rust band, white text, with `text` in it. */
export async function expectRustBand(entry: Locator, text: string) {
  const band = entry.locator("> header");
  await expect(band).toContainText(text);
  await expect(band).toHaveCSS("background-color", "rgb(148, 56, 12)");
  await expect(band).toHaveCSS("color", "rgb(255, 255, 255)");
}
