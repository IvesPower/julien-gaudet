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

Then("the button {string} is disabled", async ({ page }, name: string) => {
  await expect(page.getByRole("button", { name, exact: true })).toBeDisabled();
});

Then("the button {string} is enabled", async ({ page }, name: string) => {
  await expect(page.getByRole("button", { name, exact: true })).toBeEnabled();
});

Then("the posters have scrolled", async ({ page }) => {
  await expect
    .poll(() => page.locator("#poster-track").evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
});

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
