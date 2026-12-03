import { expect } from "@playwright/test";
import { Then } from "./fixtures";

Then("every link to another site opens in a new tab", async ({ page }) => {
  const links = await page.locator("a[href]").evaluateAll((anchors) =>
    anchors
      .filter((a) => {
        const url = new URL(a.getAttribute("href") ?? "", location.href);
        return url.protocol.startsWith("http") && url.host !== location.host;
      })
      .map((a) => ({
        href: a.getAttribute("href"),
        target: a.getAttribute("target"),
        rel: a.getAttribute("rel") ?? "",
      })),
  );
  expect(links.length).toBeGreaterThan(0);
  expect(
    links.filter(
      (link) => link.target !== "_blank" || !link.rel.includes("noopener"),
    ),
  ).toEqual([]);
});
