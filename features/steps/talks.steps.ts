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

Then("the shown photo fills the dark panel", async ({ page }) => {
  const image = shownSession(page).locator("figure:visible img");
  // As in the mockup: the photo covers the whole dark frame, edge to edge.
  await expect(image).toHaveCSS("object-fit", "cover");
  // Framed a little above the middle: the bottom is under the text.
  await expect(image).toHaveCSS("object-position", "50% 40%");
  const gaps = await image.evaluate((img: HTMLElement) => {
    const frame = img.closest("li[id]")?.querySelector(":scope > *");
    if (!frame) return null;
    const box = img.getBoundingClientRect();
    const outer = frame.getBoundingClientRect();
    return [
      box.left - outer.left,
      box.top - outer.top,
      outer.right - box.right,
      outer.bottom - box.bottom,
    ].map((gap) => Math.abs(Math.round(gap)));
  });
  expect(gaps).toEqual([0, 0, 0, 0]);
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

Then("the text over the photo sits on a darkened glass", async ({ page }) => {
  // The stage blurs and darkens the photo behind its top and bottom bands.
  const stage = shownSession(page).locator("> :visible").first();
  const layer = await stage.evaluate((node) => {
    const style = getComputedStyle(node, "::before");
    return { filter: style.backdropFilter, mask: style.maskImage };
  });
  expect(layer.filter).toContain("blur");
  expect(layer.filter).toContain("brightness");
  expect(layer.mask).toContain("linear-gradient");
});
