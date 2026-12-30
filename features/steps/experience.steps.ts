import { expect, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";

const timeline = (page: Page) =>
  page.getByRole("navigation", { name: /^(Chronologie|Timeline)$/ });

Then("the current entry contains {string}", async ({ page }, text: string) => {
  const shown = page.locator("main article:visible");
  await expect(shown).toHaveCount(1);
  await expect(shown).toContainText(text);
});

Then("the counter reads {string}", async ({ page }, text: string) => {
  // With the photo's full page open, read its own counter.
  const dialog = page.locator("dialog[open]");
  const scope = (await dialog.count()) > 0 ? dialog : page;
  await expect(
    scope.getByText(text, { exact: true }).filter({ visible: true }),
  ).toBeVisible();
});

When("I pick {string} in the timeline", async ({ page }, text: string) => {
  await timeline(page).getByRole("link").filter({ hasText: text }).click();
});

When(
  "I pick {string} in the rail {string}",
  async ({ page }, text: string, rail: string) => {
    await page
      .getByRole("navigation", { name: rail, exact: true })
      .getByRole("link")
      .filter({ hasText: text })
      .click();
  },
);

Then("the URL hash is {string}", async ({ page }, hash: string) => {
  await expect.poll(() => new URL(page.url()).hash).toBe(hash);
});

Then("the button {string} is disabled", async ({ page }, name: string) => {
  await expect(page.getByRole("button", { name, exact: true })).toBeDisabled();
});

When(
  "the viewport becomes {int} pixels wide",
  async ({ page }, width: number) => {
    await page.setViewportSize({ width, height: 800 });
  },
);

Then("the selected timeline entry is in view", async ({ page }) => {
  const rail = timeline(page);
  const selected = rail.locator('a[aria-current="true"]');
  await expect(selected).toHaveCount(1);
  // Inside the rail's own scroll area, not only the page.
  await expect
    .poll(async () => {
      const [r, s] = await Promise.all([
        rail.boundingBox(),
        selected.boundingBox(),
      ]);
      return r && s ? s.y >= r.y && s.y + s.height <= r.y + r.height : false;
    })
    .toBe(true);
});

Then(
  "without JavaScript {string} lists {int} entries and no button {string}",
  async ({ browser }, path: string, count: number, button: string) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(path);
    await expect(page.locator("main article:visible")).toHaveCount(count);
    await expect(
      page.getByRole("button", { name: button, exact: true }),
    ).toHaveCount(0);
    await context.close();
  },
);

Then(
  "the current entry ends at least {int} pixels above the footer",
  async ({ page }, gap: number) => {
    // Wait for the single-panel layout (slow to hydrate on a cold CI).
    const shown = page.locator("main article:visible");
    await expect(shown).toHaveCount(1);
    const entry = await shown.boundingBox();
    const footer = await page.locator("footer").boundingBox();
    expect(entry).not.toBeNull();
    expect(footer).not.toBeNull();
    if (entry && footer) {
      expect(footer.y - (entry.y + entry.height)).toBeGreaterThanOrEqual(gap);
    }
  },
);

When(
  "I follow the skip link {string} with the keyboard",
  async ({ page }, name: string) => {
    await page.getByRole("link", { name, exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => new URL(page.url()).hash).toBe("#main");
    // Let the page react to the new anchor before the next check.
    await page.waitForTimeout(300);
  },
);
