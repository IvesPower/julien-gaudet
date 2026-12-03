import { expect } from "@playwright/test";
import { Given, Then, When } from "./fixtures";

Then(
  "the link {string} is marked as the current page",
  async ({ page }, name: string) => {
    await expect(
      page
        .getByRole("link", { name, exact: true })
        .filter({ visible: true })
        .first(),
    ).toHaveAttribute("aria-current", "page");
  },
);

Then("the link {string} is visible", async ({ page }, name: string) => {
  await expect(
    page.getByRole("link", { name, exact: true }).filter({ visible: true }),
  ).not.toHaveCount(0);
});

Then("the link {string} is not visible", async ({ page }, name: string) => {
  await expect(
    page.getByRole("link", { name, exact: true }).filter({ visible: true }),
  ).toHaveCount(0);
});

When("I focus the button {string}", async ({ page }, name: string) => {
  await page.getByRole("button", { name, exact: true }).focus();
});

Then(
  "the focused element is the button {string}",
  async ({ page }, name: string) => {
    await expect(page.getByRole("button", { name, exact: true })).toBeFocused();
  },
);

Then("the page does not scroll horizontally", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

Then(
  "the element {string} starts below the header",
  async ({ page }, selector: string) => {
    const bar = page.locator("header nav").first();
    // An element with display: contents (a session in the talks panel) has
    // no box: measure the first thing it renders.
    const element = page.locator(selector);
    const boxless = await element.evaluate(
      (node) => getComputedStyle(node).display === "contents",
    );
    const target = boxless ? element.locator("> :visible").first() : element;
    await expect(target).toBeInViewport();
    const barBox = await bar.boundingBox();
    const targetBox = await target.boundingBox();
    expect(barBox).not.toBeNull();
    expect(targetBox).not.toBeNull();
    if (barBox && targetBox) {
      expect(targetBox.y).toBeGreaterThanOrEqual(barBox.y + barBox.height);
    }
  },
);

Then("the footer has the link {string}", async ({ page }, name: string) => {
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name, exact: true }),
  ).toBeVisible();
});

Then(
  "the footer shows the copyright for the current year",
  async ({ page }) => {
    await expect(page.getByRole("contentinfo")).toContainText(
      `© ${new Date().getFullYear()} Julien Gaudet`,
    );
  },
);

Then("the main navigation blurs what is behind it", async ({ page }) => {
  const filter = await page
    .locator("header nav")
    .first()
    .evaluate((nav) => getComputedStyle(nav).backdropFilter);
  expect(filter).toContain("blur(");
});

Given(
  "the viewport is {int} by {int} pixels",
  async ({ page }, width: number, height: number) => {
    await page.setViewportSize({ width, height });
  },
);

When("I click the button {string}", async ({ page }, name: string) => {
  await page.getByRole("button", { name, exact: true }).click();
});

When(
  "I click the link {string} in the phone menu",
  async ({ page }, name: string) => {
    const before = page.url();
    await page
      .locator("nav[popover]")
      .getByRole("link", { name, exact: true })
      .click();
    await page.waitForURL((url) => url.href !== before);
  },
);

Then("the phone menu fits in the screen", async ({ page }) => {
  const overflow = await page
    .locator("nav[popover]")
    .evaluate(
      (menu) => menu.getBoundingClientRect().bottom - window.innerHeight,
    );
  expect(overflow).toBeLessThanOrEqual(0);
});
