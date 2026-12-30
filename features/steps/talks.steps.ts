import { expect, type Locator, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";

/** Each session is an article with an anchor; a desktop shows one. */
const shownSession = (page: Page) => page.locator("main article[id]:visible");

/** The print on top of a session's pile. */
const topPrint = (session: Locator) =>
  session.locator('[data-depth="0"] figure');

const sessionNamed = (page: Page, slug: string) =>
  page.locator(`main article[id="${slug}"]`);

Then("the current session is {string}", async ({ page }, slug: string) => {
  await expect(shownSession(page)).toHaveCount(1);
  await expect(shownSession(page)).toHaveAttribute("id", slug);
});

/** Contained, below the abstract: nothing covers or cuts it. */
async function expectWholePhoto(page: Page) {
  const session = shownSession(page);
  const image = topPrint(session).locator("img");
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
  "the pile shows photo {int} of {int}",
  async ({ page }, shown: number, total: number) => {
    const session = shownSession(page);
    await expect(
      session.getByText(`${shown} / ${total}`, { exact: true }),
    ).toBeVisible();
    await expect(session.locator("figure")).toHaveCount(total);
    await expect(topPrint(session)).toHaveAttribute(
      "id",
      new RegExp(`-${shown}$`),
    );
  },
);

When("I click the pile of photos", async ({ page }) => {
  await shownSession(page).locator("[data-pile-shortcut]").click();
});

When(
  "I tap the pile of the session {string}",
  async ({ page }, slug: string) => {
    await sessionNamed(page, slug).locator("[data-pile-shortcut]").click();
  },
);

Then(
  "every photo of the session is whole and at most {int} pixels tall",
  async ({ page }, height: number) => {
    const session = shownSession(page);
    await expect(topPrint(session)).toHaveCount(1);
    const total = await session.locator("figure").count();
    for (let shown = 1; shown <= total; shown += 1) {
      // oxlint-disable-next-line no-await-in-loop -- one photo is on top at a time.
      await expect(topPrint(session)).toHaveAttribute(
        "id",
        new RegExp(`-${shown}$`),
      );
      // oxlint-disable-next-line no-await-in-loop -- see above.
      const photo = await expectWholePhoto(page);
      expect(photo.height).toBeLessThanOrEqual(height);
      // oxlint-disable-next-line no-await-in-loop -- see above.
      await page.getByRole("button", { name: "Photo suivante" }).click();
    }
  },
);

/** The tilted prints that stick out, against the block's edges. */
async function expectPileInside(session: Locator) {
  await expect(topPrint(session)).toHaveCount(1);
  const block = await session.boundingBox();
  if (!block) throw new Error("Not laid out");
  const prints = session.locator('[data-depth]:not([data-depth="4"]) figure');
  const boxes = await prints.evaluateAll((figures) =>
    figures.map((figure) => {
      const { left, right } = figure.getBoundingClientRect();
      return { left, right };
    }),
  );
  expect(boxes.length).toBeGreaterThan(1);
  for (const { left, right } of boxes) {
    expect(left).toBeGreaterThanOrEqual(block.x);
    expect(right).toBeLessThanOrEqual(block.x + block.width);
  }
}

Then("the pile stays inside the block", async ({ page }) => {
  await expectPileInside(shownSession(page));
});

Then(
  "the pile of the session {string} stays inside its card",
  async ({ page }, slug: string) => {
    await expectPileInside(sessionNamed(page, slug));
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

Then("the session shows no photo", async ({ page }) => {
  // The logo of the event, in the band, is hidden from screen readers.
  await expect(
    shownSession(page).locator("img:not([aria-hidden='true'] img)"),
  ).toHaveCount(0);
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

Then(
  "the print on top is at least {int} pixels wide",
  async ({ page }, width: number) => {
    const print = await topPrint(shownSession(page)).boundingBox();
    expect(print?.width ?? 0).toBeGreaterThanOrEqual(width);
  },
);
