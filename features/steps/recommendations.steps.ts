import { expect, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";

const region = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });

const rankedFilm = (page: Page, rank: number, recap: string) =>
  region(page, recap).locator(`[data-rank="${rank}"]`).first();

Then(
  "the pick {string} of {string} shows {string}",
  async ({ page }, pick: string, month: string, text: string) => {
    await expect(
      region(page, month)
        .getByRole("article", { name: pick, exact: true })
        .getByText(text, { exact: true }),
    ).toBeVisible();
  },
);

Then(
  "the film ranked {int} of {string} is {string}",
  async ({ page }, rank: number, recap: string, title: string) => {
    await expect(
      rankedFilm(page, rank, recap).getByRole("link", {
        name: title,
        exact: true,
      }),
    ).toBeVisible();
  },
);

Then(
  "the film ranked {int} of {string} is visible",
  async ({ page }, rank: number, recap: string) => {
    await expect(rankedFilm(page, rank, recap)).toBeVisible();
  },
);

When("I unfold {string} with the keyboard", async ({ page }, name: string) => {
  await page.locator("summary").filter({ hasText: name }).focus();
  await page.keyboard.press("Enter");
});

Then(
  "the element {string} lands right below the header",
  async ({ page }, selector: string) => {
    // An id made of digits is not a valid #id selector.
    const target = page.locator(`[id="${selector.slice(1)}"]`);
    // --header-offset is 120px: allow for rounding, not for a second offset.
    await expect
      .poll(async () => Math.round((await target.boundingBox())?.y ?? -1))
      .toBeGreaterThanOrEqual(68);
    expect((await target.boundingBox())?.y).toBeLessThanOrEqual(125);
  },
);
