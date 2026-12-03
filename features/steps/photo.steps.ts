import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";

type PhotoEntry = { id: string };

function photoIds(): string[] {
  const entries: PhotoEntry[] = JSON.parse(
    readFileSync(join(process.cwd(), "content", "photos.json"), "utf8"),
  );
  return entries.map((entry) => entry.id);
}

function photoId(number: number): string {
  const id = photoIds()[number - 1];
  if (id === undefined) throw new Error(`No photo number ${number}`);
  return id;
}

const rail = (page: Page) =>
  page.getByRole("navigation", { name: /^(Vignettes|Thumbnails)$/ });

const shownFigure = (page: Page) => page.locator("main figure:visible");

/** Waits for the desktop layout (hydrated explorer): slow on a cold CI. */
async function desktopLayout(page: Page) {
  await expect(page.locator("[data-enhanced]")).toHaveCount(1);
}

async function expectShown(page: Page, id: string) {
  await expect(shownFigure(page)).toHaveCount(1);
  await expect(shownFigure(page)).toHaveAttribute("id", id);
}

Then(
  "without JavaScript {string} shows every photo and no button {string}",
  async ({ browser }, path: string, button: string) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    // Not "load": the first full-size photo may be slow to optimise on CI.
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expect(page.locator("main figure:visible")).toHaveCount(
      photoIds().length,
    );
    await expect(
      page.getByRole("button", { name: button, exact: true }),
    ).toHaveCount(0);
    await context.close();
  },
);

Then("the shown photo is number {int}", async ({ page }, number: number) => {
  await expectShown(page, photoId(number));
});

Then("the shown photo is the last one", async ({ page }) => {
  await expectShown(page, photoId(photoIds().length));
});

Then(
  "the shown photo's caption contains {string}",
  async ({ page }, text: string) => {
    await expect(shownFigure(page).locator("figcaption")).toContainText(text);
  },
);

Then("every button {string} is disabled", async ({ page }, name: string) => {
  const buttons = page.getByRole("button", { name, exact: true });
  await expect(buttons.first()).toBeVisible();
  for (const button of await buttons.all()) {
    // oxlint-disable-next-line no-await-in-loop -- a few buttons, in order.
    await expect(button).toBeDisabled();
  }
});

When("I pick thumbnail number {int}", async ({ page }, number: number) => {
  await rail(page)
    .locator(`a[href="#${photoId(number)}"]`)
    .click();
});

Then(
  "the URL hash names photo number {int}",
  async ({ page }, number: number) => {
    await expect
      .poll(() => new URL(page.url()).hash)
      .toBe(`#${photoId(number)}`);
  },
);

When("I open the photo page at the last photo's anchor", async ({ page }) => {
  await page.goto(`/fr/photo#${photoId(photoIds().length)}`);
});

Then("the selected thumbnail is centred in the rail", async ({ page }) => {
  const nav = rail(page);
  const selected = nav.locator('a[aria-current="true"]');
  await expect(selected).toHaveCount(1);
  await expect
    .poll(async () => {
      const [r, s] = await Promise.all([
        nav.boundingBox(),
        selected.boundingBox(),
      ]);
      if (!r || !s) return Infinity;
      return Math.abs(s.y + s.height / 2 - (r.y + r.height / 2));
    })
    .toBeLessThanOrEqual(2);
});

Then("the shown photo is contained in its frame", async ({ page }) => {
  await desktopLayout(page);
  const image = shownFigure(page).locator("img");
  await expect(image).toHaveCSS("object-fit", "contain");
});

Then(
  "at most {int} full-size photos are loaded",
  async ({ page }, count: number) => {
    await desktopLayout(page);
    // Let the shown photo load; the hidden ones must not follow.
    await expect(shownFigure(page).locator("img")).toHaveJSProperty(
      "complete",
      true,
    );
    await page.waitForTimeout(500);
    const loaded = await page
      .locator("main figure img")
      .evaluateAll(
        (images) =>
          images.filter(
            (image) =>
              image instanceof HTMLImageElement &&
              image.complete &&
              image.naturalWidth > 0,
          ).length,
      );
    expect(loaded).toBeLessThanOrEqual(count);
  },
);

async function railCentre(page: Page) {
  const box = await rail(page).boundingBox();
  if (!box) throw new Error("The rail is not visible");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

When("I turn the wheel down once over the rail", async ({ page }) => {
  // Wait for the desktop layout before using its rail.
  await expect(page.locator("[data-enhanced]")).toHaveCount(1);
  const centre = await railCentre(page);
  await page.mouse.move(centre.x, centre.y);
  await page.mouse.wheel(0, 120);
});

Then("the page has not scrolled", async ({ page }) => {
  // Give a wrongly passive wheel time to scroll the page.
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

When(
  "I drag the rail up by {int} pixels",
  async ({ page }, distance: number) => {
    await expect(page.locator("[data-enhanced]")).toHaveCount(1);
    const centre = await railCentre(page);
    await page.mouse.move(centre.x, centre.y);
    await page.mouse.down();
    await page.mouse.move(centre.x, centre.y - distance, { steps: 10 });
    await page.mouse.up();
  },
);

Then(
  "the shown photo is not number {int}",
  async ({ page }, number: number) => {
    await expect(shownFigure(page)).toHaveCount(1);
    await expect(shownFigure(page)).not.toHaveAttribute("id", photoId(number));
  },
);

When("I watch the rail scroll", async ({ page }) => {
  // Record every frame's scroll position from before the pick, so a fast
  // animation (or a slow CI) cannot finish unseen.
  await rail(page).evaluate((nav) => {
    const seen: number[] = [];
    (window as Window & { railPositions?: number[] }).railPositions = seen;
    const start = performance.now();
    const sample = () => {
      seen.push(nav.scrollTop);
      if (performance.now() - start < 3000) requestAnimationFrame(sample);
    };
    sample();
  });
});

Then("the rail scrolls through several positions", async ({ page }) => {
  // A smooth scroll passes through intermediate positions; a jump does not.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Set(
            (window as Window & { railPositions?: number[] }).railPositions,
          ).size,
      ),
    )
    .toBeGreaterThan(2);
});

When("I focus the selected thumbnail", async ({ page }) => {
  await expect(page.locator("[data-enhanced]")).toHaveCount(1);
  await rail(page).locator('a[aria-current="true"]').focus();
});

Then("the focused element is the selected thumbnail", async ({ page }) => {
  await expect(rail(page).locator('a[aria-current="true"]')).toBeFocused();
});
