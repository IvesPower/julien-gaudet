import { expect, type Locator } from "@playwright/test";

/** The band of the shared block: rust, white text, with `text` in it. */
export async function expectRustBand(band: Locator, text: string) {
  await expect(band).toContainText(text);
  await expect(band).toHaveCSS("background-color", "rgb(148, 56, 12)");
  await expect(band).toHaveCSS("color", "rgb(255, 255, 255)");
}
