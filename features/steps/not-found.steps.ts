import { expect, type Page } from "@playwright/test";
import { Given, Then, When } from "./fixtures";

// The tilt is applied to the ticket's wrapper (TicketTilt's inner element),
// its parent.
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

// The frame that tracks the pointer and never moves: aim the mouse with its
// box, since a tilted ticket's projected box shrinks.
function frameOf(page: Page, name: string) {
  return page.getByRole("article", { name }).locator("xpath=../..");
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

When(
  "I move the mouse to the very corner of the ticket {string}",
  async ({ page }, name: string) => {
    const box = await frameOf(page, name).boundingBox();
    expect(box, "the ticket is laid out").not.toBeNull();
    if (!box) return;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    // Small moves inside the outer band, where a tilted edge recedes.
    for (let i = 0; i < 6; i++) {
      // oxlint-disable-next-line no-await-in-loop -- mouse moves are sequential.
      await page.mouse.move(box.x + 3 + (i % 2), box.y + 3, { steps: 2 });
    }
  },
);

When(
  "the mouse enters the ticket {string} by its top-left corner",
  async ({ page }, name: string) => {
    const box = await frameOf(page, name).boundingBox();
    expect(box, "the ticket is laid out").not.toBeNull();
    if (!box) return;
    await page.mouse.move(box.x - 20, box.y - 20);
    await page.mouse.move(box.x + 6, box.y + 6);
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

Then("the ticket {string} stays tilted", async ({ page }, name: string) => {
  const box = await frameOf(page, name).boundingBox();
  expect(box, "the ticket is laid out").not.toBeNull();
  if (!box) return;
  // A hand never holds still: jiggle by a pixel at the corner. If the pointer
  // "left" the ticket, TicketTilt reset the tilt to 0deg (the transform then
  // eases back, so the tilt value is what shows a wobble, not the transform).
  const tilts: string[] = [];
  for (let i = 0; i < 10; i++) {
    // oxlint-disable-next-line no-await-in-loop -- samples are taken in turn.
    await page.mouse.move(box.x + 3 + (i % 2), box.y + 3);
    // oxlint-disable-next-line no-await-in-loop -- see above.
    await page.waitForTimeout(50);
    tilts.push(
      // oxlint-disable-next-line no-await-in-loop -- see above.
      await tiltWrapper(page, name).evaluate((element) =>
        element.style.getPropertyValue("--tilt-x"),
      ),
    );
  }
  expect(tilts).not.toContain("0deg");
  expect(tilts).not.toContain("");
});

Then("the ticket {string} is still turning", async ({ page }, name: string) => {
  // Just after the mouse comes in, the ticket has not reached its tilt yet:
  // it eases towards it instead of jumping.
  await page.waitForTimeout(60);
  const early = await transformOf(page, name);
  await page.waitForTimeout(800);
  const settled = await transformOf(page, name);
  expect(isFlat(settled), "the ticket ends up tilted").toBe(false);
  expect(early).not.toBe(settled);
});
