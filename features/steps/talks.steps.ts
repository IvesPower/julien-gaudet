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

/** Contained, below the band and above the date: nothing covers or cuts it. */
async function expectWholePhoto(page: Page) {
  const session = shownSession(page);
  const image = session.locator("figure:visible img");
  await expect(image).toHaveCSS("object-fit", "contain");
  const photo = await image.boundingBox();
  const entry = await page.locator("main article:visible").boundingBox();
  const chips = await page
    .getByRole("list", { name: "Sessions de ce talk", exact: true })
    .boundingBox();
  const date = await session.locator("time").first().boundingBox();
  if (!photo || !entry || !chips || !date) throw new Error("Not laid out");
  expect(photo.x).toBeGreaterThanOrEqual(entry.x);
  expect(photo.x + photo.width).toBeLessThanOrEqual(entry.x + entry.width);
  expect(photo.y).toBeGreaterThanOrEqual(chips.y + chips.height);
  expect(photo.y + photo.height).toBeLessThanOrEqual(date.y);
  return photo;
}

Then(
  "the shown photo is whole, between the band and the detail",
  async ({ page }) => {
    await expectWholePhoto(page);
  },
);

Then(
  "every photo of the session is whole and at most {int} pixels tall",
  async ({ page }, height: number) => {
    await expect(thumbnails(page)).not.toHaveCount(0);
    for (const thumbnail of await thumbnails(page).all()) {
      // oxlint-disable-next-line no-await-in-loop -- one photo shows at a time.
      await thumbnail.click();
      // oxlint-disable-next-line no-await-in-loop -- see above.
      await expect(thumbnail).toHaveAttribute("aria-current", "true");
      // oxlint-disable-next-line no-await-in-loop -- see above.
      const photo = await expectWholePhoto(page);
      expect(photo.height).toBeLessThanOrEqual(height);
    }
  },
);

Then(
  "the current entry ends above the bottom of the screen",
  async ({ page }) => {
    const entry = page.locator("main article:visible");
    await expect(entry).toHaveCount(1);
    const box = await entry.boundingBox();
    const bottom = page.viewportSize()?.height ?? 0;
    expect(box ? box.y + box.height : Infinity).toBeLessThan(bottom);
  },
);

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
    // Wait for the single-panel layout (slow to hydrate on a cold CI).
    await expect(shownSession(page)).toHaveCount(1);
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

Then(
  /^the focus ring of the (link|button|session chip) "([^"]+)" is (white|rust)$/,
  async ({ page }, target: string, name: string, color: string) => {
    // A link of the shown talk (not the light rail), or a panel button.
    const control =
      target === "button"
        ? page.getByRole("button", { name, exact: true })
        : page
            .locator("main article:visible")
            .getByRole("link", { name })
            .first();
    await control.focus();
    await expect(control).toHaveCSS(
      "outline-color",
      color === "white" ? "rgb(255, 255, 255)" : "rgb(148, 56, 12)",
    );
  },
);
