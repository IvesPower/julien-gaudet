import { expect } from "@playwright/test";
import { Then } from "./fixtures";

Then("the meta description is {string}", async ({ page }, text: string) => {
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    text,
  );
});

Then(
  "the page has a {string} JSON-LD with sameAs {string}",
  async ({ page }, type: string, url: string) => {
    const scripts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const nodes = scripts.flatMap((script): unknown[] => {
      const data: unknown = JSON.parse(script);
      return Array.isArray(data) ? data : [data];
    });
    const node = nodes.find(
      (candidate): candidate is { sameAs?: unknown } =>
        typeof candidate === "object" &&
        candidate !== null &&
        "@type" in candidate &&
        candidate["@type"] === type,
    );
    expect(node?.sameAs).toContain(url);
  },
);
