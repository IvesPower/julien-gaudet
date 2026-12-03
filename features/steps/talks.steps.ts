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
  // With object-fit: contain the whole photo is drawn inside the image
  // box; that box must itself be whole: inside every box around it, up to
  // the talk panel (an ancestor smaller than the image would cut it).
  const fits = await image.evaluate((img: HTMLElement) => {
    const box = img.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return false;
    const panel = img.closest("article");
    for (
      let node = img.parentElement;
      node && node !== panel?.parentElement;
      node = node.parentElement
    ) {
      // A display: contents element (the session <li>) has no box.
      if (getComputedStyle(node).display === "contents") continue;
      const outer = node.getBoundingClientRect();
      const inside =
        box.left >= outer.left - 0.5 &&
        box.top >= outer.top - 0.5 &&
        box.right <= outer.right + 0.5 &&
        box.bottom <= outer.bottom + 0.5;
      if (!inside) return false;
    }
    return true;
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

Then(
  "the focus ring of the {word} {string} is white",
  async ({ page }, role: "link" | "button", name: string) => {
    // A link of the shown talk (not the light rail), or a panel button.
    const control =
      role === "link"
        ? page
            .locator("main article:visible")
            .getByRole("link", { name })
            .first()
        : page.getByRole("button", { name, exact: true });
    await control.focus();
    await expect(control).toHaveCSS("outline-color", "rgb(255, 255, 255)");
  },
);
