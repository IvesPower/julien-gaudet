import { expect, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";

/** Sessions are the `<li>` with an anchor; only the shown one is visible. */
const shownSession = (page: Page) => page.locator("main li[id]:visible");

const thumbnails = (page: Page) =>
  page.getByRole("button", { name: /^Photo \d+ (sur|of) \d+$/ });

Then("the current session is {string}", async ({ page }, slug: string) => {
  await expect(shownSession(page)).toHaveCount(1);
  await expect(shownSession(page)).toHaveAttribute("id", slug);
});

When("I pick the session {string}", async ({ page }, text: string) => {
  await page
    .getByRole("list", { name: /^Sessions (de ce talk|of this talk)$/ })
    .getByRole("link")
    .filter({ hasText: text })
    .click();
});

Then(
  "the session shows {int} photo and {int} thumbnails",
  async ({ page }, photos: number, thumbs: number) => {
    await expect(shownSession(page).locator("figure:visible")).toHaveCount(
      photos,
    );
    await expect(thumbnails(page)).toHaveCount(thumbs);
  },
);

Then("the shown photo is not cropped", async ({ page }) => {
  const image = shownSession(page).locator("figure:visible img");
  await expect(image).toHaveCSS("object-fit", "contain");
  // The whole photo fits in its box: the box is at least as wide and as
  // tall as the photo drawn at its own ratio.
  const fits = await image.evaluate((img: HTMLImageElement) => {
    const ratio = img.naturalWidth / img.naturalHeight;
    const box = img.getBoundingClientRect();
    const drawnWidth = Math.min(box.width, box.height * ratio);
    return (
      drawnWidth <= box.width + 0.5 && drawnWidth / ratio <= box.height + 0.5
    );
  });
  expect(fits).toBe(true);
});

Then(
  "the button {string} is the current one",
  async ({ page }, name: string) => {
    await expect(
      page.getByRole("button", { name, exact: true }),
    ).toHaveAttribute("aria-current", "true");
  },
);

Then(
  "the session shows the image {string} and no thumbnail",
  async ({ page }, alt: string) => {
    await expect(
      shownSession(page).getByRole("img", { name: alt, exact: true }),
    ).toBeVisible();
    await expect(thumbnails(page)).toHaveCount(0);
  },
);

Then(
  "the talk {string} shows {int} sessions",
  async ({ page }, slug: string, count: number) => {
    await expect(
      page.locator(`article[id="${slug}"] li[id]:visible`),
    ).toHaveCount(count);
  },
);

Then("the list {string} is not visible", async ({ page }, name: string) => {
  await expect(page.getByRole("list", { name, exact: true })).toHaveCount(0);
});

Then("no button {string} is visible", async ({ page }, name: string) => {
  await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
});
