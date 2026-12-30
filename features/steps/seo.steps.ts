import { expect } from "@playwright/test";
import { Then, When } from "./fixtures";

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

When("I fetch {string}", async ({ request, fetchedBody }, path: string) => {
  const response = await request.get(path);
  expect(response.ok()).toBe(true);
  fetchedBody.current = await response.text();
});

Then("the response contains {string}", ({ fetchedBody }, text: string) => {
  expect(fetchedBody.current).toContain(text);
});

Then(
  "the meta property {string} is {string}",
  async ({ page }, property: string, value: string) => {
    await expect(page.locator(`meta[property="${property}"]`)).toHaveAttribute(
      "content",
      value,
    );
  },
);

Then(
  "the meta property {string} ends with {string}",
  async ({ page }, property: string, suffix: string) => {
    const content = await page
      .locator(`meta[property="${property}"]`)
      .getAttribute("content");
    expect(content?.endsWith(suffix)).toBe(true);
  },
);

Then(
  "the meta name {string} is {string}",
  async ({ page }, name: string, value: string) => {
    await expect(page.locator(`meta[name="${name}"]`)).toHaveAttribute(
      "content",
      value,
    );
  },
);

Then(
  "the {string} image answers as {string}",
  async ({ page, request }, property: string, type: string) => {
    const url = await page
      .locator(`meta[property="${property}"]`)
      .getAttribute("content");
    expect(url).toBeTruthy();
    // The image URL is absolute on metadataBase; fetch its path from the test server.
    const { pathname, search } = new URL(url ?? "");
    const response = await request.get(`${pathname}${search}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe(type);
  },
);

Then(
  "the {string} icon answers as an image",
  async ({ page, request }, rel: string) => {
    const href = await page
      .locator(`link[rel="${rel}"]`)
      .first()
      .getAttribute("href");
    expect(href).toBeTruthy();
    const response = await request.get(href ?? "");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^image\//);
  },
);
