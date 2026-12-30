import { expect, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";

/** Each session is an article with an anchor; a desktop shows one. */
const shownSession = (page: Page) => page.locator("main article[id]:visible");

const thumbnails = (page: Page) =>
  page.getByRole("button", { name: /^Photo \d+ (sur|of) \d+$/ });

Then("the current session is {string}", async ({ page }, slug: string) => {
  await expect(shownSession(page)).toHaveCount(1);
  await expect(shownSession(page)).toHaveAttribute("id", slug);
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

/** Contained, below the abstract: nothing covers or cuts it. */
async function expectWholePhoto(page: Page) {
  const session = shownSession(page);
  const image = session.locator("figure:visible img");
  await expect(image).toHaveCSS("object-fit", "contain");
  const photo = await image.boundingBox();
  const entry = await page.locator("main article:visible").boundingBox();
  const abstract = await session
    .getByText(/^(Le vibe|Que devient|Vibe coding)/)
    .boundingBox();
  if (!photo || !entry || !abstract) throw new Error("Not laid out");
  expect(photo.x).toBeGreaterThanOrEqual(entry.x);
  expect(photo.x + photo.width).toBeLessThanOrEqual(entry.x + entry.width);
  expect(photo.y).toBeGreaterThanOrEqual(abstract.y + abstract.height);
  expect(photo.y + photo.height).toBeLessThanOrEqual(entry.y + entry.height);
  return photo;
}

Then("the shown photo is whole, under the abstract", async ({ page }) => {
  await expectWholePhoto(page);
});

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

Then("the session shows no image", async ({ page }) => {
  await expect(shownSession(page).locator("img")).toHaveCount(0);
  await expect(thumbnails(page)).toHaveCount(0);
});

Then(
  "the photo arrows are glass buttons close to the photo",
  async ({ page }) => {
    const next = page.getByRole("button", { name: "Photo suivante" });
    await expect(next).toHaveCSS("backdrop-filter", /blur/);
    const arrow = await next.boundingBox();
    const area = await shownSession(page)
      .locator("figure:visible")
      .boundingBox();
    if (!arrow || !area) throw new Error("Not laid out");
    expect(area.width).toBeLessThanOrEqual(700);
    expect(arrow.x + arrow.width).toBeLessThanOrEqual(area.x + area.width + 3);
  },
);

Then("the thumbnails are centered under the photo", async ({ page }) => {
  const photo = await shownSession(page)
    .locator("figure:visible img")
    .boundingBox();
  const first = await thumbnails(page).first().boundingBox();
  const last = await thumbnails(page).last().boundingBox();
  if (!photo || !first || !last) throw new Error("Not laid out");
  const middle = (first.x + last.x + last.width) / 2;
  expect(Math.abs(middle - (photo.x + photo.width / 2))).toBeLessThan(1);
  expect(first.y).toBeGreaterThanOrEqual(photo.y + photo.height);
});

Then(
  /^the focus ring of the (link|button) "([^"]+)" is (white|rust)$/,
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

const railNamed = (page: Page, name: string) =>
  page.getByRole("navigation", { name, exact: true });

When(
  "I fold {string} in the rail {string}",
  async ({ page }, group: string, rail: string) => {
    await railNamed(page, rail)
      .locator("summary")
      .filter({ hasText: group })
      .click();
  },
);

Then(
  /^the rail "([^"]+)" (shows|hides) "([^"]+)"$/,
  async ({ page }, rail: string, state: string, text: string) => {
    await expect(
      railNamed(page, rail).locator("a").filter({ hasText: text }),
    ).toBeVisible({ visible: state === "shows" });
  },
);
