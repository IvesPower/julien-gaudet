import { expect, type Page } from "@playwright/test";
import { Given, Then, When } from "./fixtures";

// The tilt is applied to the ticket's wrapper (TicketTilt), its parent.
function tiltWrapper(page: Page, name: string) {
  return page.getByRole("article", { name }).locator("xpath=..");
}

function isFlat(transform: string): boolean {
  return (
    transform === "none" ||
    transform === "matrix(1, 0, 0, 1, 0, 0)" ||
    transform === "matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)"
  );
}

async function transformOf(page: Page, name: string): Promise<string> {
  return tiltWrapper(page, name).evaluate(
    (element) => getComputedStyle(element).transform,
  );
}

Given("I prefer reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

When(
  "I move the mouse to the top-left corner of the ticket {string}",
  async ({ page }, name: string) => {
    const box = await page.getByRole("article", { name }).boundingBox();
    expect(box, "the ticket is laid out").not.toBeNull();
    if (!box) return;
    // Two moves, so the page sees a pointermove inside the ticket.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(box.x + 10, box.y + 10, { steps: 5 });
  },
);

When("I move the mouse away from the ticket", async ({ page }) => {
  await page.mouse.move(5, 5, { steps: 5 });
});

Then("the ticket {string} is tilted", async ({ page }, name: string) => {
  await expect
    .poll(async () => isFlat(await transformOf(page, name)))
    .toBe(false);
});

Then("the ticket {string} is flat", async ({ page }, name: string) => {
  // Let a return animation finish before judging.
  await page.waitForTimeout(800);
  await expect
    .poll(async () => isFlat(await transformOf(page, name)))
    .toBe(true);
});
