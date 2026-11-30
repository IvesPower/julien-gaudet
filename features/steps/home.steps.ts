import { expect } from "@playwright/test";
import { Then, When } from "./fixtures";

Then(
  "the section {string} has a link {string} to {string}",
  async ({ page }, section: string, name: string, href: string) => {
    await expect(
      page
        .getByRole("region", { name: section, exact: true })
        .getByRole("link", { name, exact: true }),
    ).toHaveAttribute("href", href);
  },
);

Then("the image {string} is visible", async ({ page }, name: string) => {
  await expect(page.getByRole("img", { name, exact: true })).toBeVisible();
});

Then("the heading {string} is in view", async ({ page }, name: string) => {
  await expect(
    page.getByRole("heading", { name, exact: true }),
  ).toBeInViewport();
});

When(
  "I click the button {string} {int} more times",
  async ({ page }, name: string, times: number) => {
    const button = page.getByRole("button", { name, exact: true });
    for (let i = 0; i < times; i++) {
      // Each click scrolls one poster; wait for the scroll to settle.
      // oxlint-disable-next-line no-await-in-loop -- clicks must be sequential.
      await button.click();
      // oxlint-disable-next-line no-await-in-loop -- see above.
      await page.waitForTimeout(400);
    }
  },
);

Then("the button {string} is enabled", async ({ page }, name: string) => {
  await expect(page.getByRole("button", { name, exact: true })).toBeEnabled();
});

Then("the current poster is {string}", async ({ page }, name: string) => {
  await expect(
    page.locator("[data-current]").getByRole("link", { name, exact: true }),
  ).toBeVisible();
});

When(
  "I drag the posters {int} pixels to the left",
  async ({ page }, distance: number) => {
    const stage = page.locator("[data-carousel-stage]");
    await stage.scrollIntoViewIfNeeded();
    const box = await stage.boundingBox();
    if (!box) throw new Error("no carousel stage");
    const y = box.y + box.height / 2;
    const x = box.x + box.width / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - distance / 2, y, { steps: 5 });
    await page.mouse.move(x - distance, y, { steps: 5 });
    await page.mouse.up();
  },
);

Then("the current poster casts no drop shadow", async ({ page }) => {
  const shadow = await page
    .locator("[data-current] a")
    .evaluate((el) => getComputedStyle(el).boxShadow);
  // Every layer of the shadow must be inset (the clay relief only).
  const layers = shadow === "none" ? [] : shadow.split(/,(?![^(]*\))/);
  expect(layers.filter((layer) => !layer.includes("inset"))).toEqual([]);
});

Then("the contact illustration is {word}", async ({ page }, state: string) => {
  const image = page.locator("#contact img");
  await (state === "visible"
    ? expect(image).toBeVisible()
    : expect(image).toBeHidden());
});

Then(
  "the home avatar ends at least {int} pixels above the posters",
  async ({ page }, gap: number) => {
    const avatar = await page
      .locator('section[aria-labelledby="hero-title"] img')
      .boundingBox();
    const posters = await page.locator("#start").boundingBox();
    if (!avatar || !posters) throw new Error("missing avatar or posters");
    expect(posters.y - (avatar.y + avatar.height)).toBeGreaterThanOrEqual(gap);
  },
);

Then(
  "without JavaScript {string} lists {int} posters and no button {string}",
  async ({ browser }, path: string, count: number, button: string) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(path);
    await expect(page.locator("#poster-track").getByRole("link")).toHaveCount(
      count,
    );
    await expect(
      page.getByRole("button", { name: button, exact: true }),
    ).toHaveCount(0);
    await context.close();
  },
);

Then(
  "the section {string} has no link {string}",
  async ({ page }, section: string, name: string) => {
    await expect(
      page
        .getByRole("region", { name: section, exact: true })
        .getByRole("link", { name, exact: true }),
    ).toHaveCount(0);
  },
);

When(
  "I press {string} {int} times",
  async ({ page }, key: string, times: number) => {
    for (let i = 0; i < times; i++) {
      // oxlint-disable-next-line no-await-in-loop -- key presses are sequential.
      await page.keyboard.press(key);
      // Let each scroll settle before the next press.
      // oxlint-disable-next-line no-await-in-loop -- see above.
      await page.waitForTimeout(400);
    }
  },
);
