import { expect, type Locator, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";
import { expectRustBand } from "./rust-band";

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

const railPill = (page: Page) => page.locator("[data-rail-pill]");
const railLink = (page: Page, text: string) =>
  page.locator("[data-rail-track] a").filter({ hasText: text }).first();

async function boxOf(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error("The element is not laid out");
  return box;
}

Then("the rail's pill is under {string}", async ({ page }, text: string) => {
  await expect(railPill(page)).toHaveCSS("opacity", "1");
  await expect
    .poll(async () => {
      const [a, b] = await Promise.all([
        boxOf(railPill(page)),
        boxOf(railLink(page, text)),
      ]);
      return Math.max(
        Math.abs(a.y - b.y),
        Math.abs(a.height - b.height),
        Math.abs(a.width - b.width),
      );
    })
    .toBeLessThan(1);
});

When(
  "I drag the rail's pill over {string} without releasing it",
  async ({ page }, text: string) => {
    await expect(railPill(page)).toHaveCSS("opacity", "1");
    const from = await boxOf(railPill(page));
    const to = await boxOf(railLink(page, text));
    const x = from.x + from.width / 2;
    await page.mouse.move(x, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, to.y + to.height / 2, { steps: 10 });
  },
);

When(
  "I hold the rail's pill at the bottom of the timeline",
  async ({ page }) => {
    await expect(railPill(page)).toHaveCSS("opacity", "1");
    const from = await boxOf(railPill(page));
    const rail = await boxOf(timeline(page));
    const x = from.x + from.width / 2;
    await page.mouse.move(x, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, rail.y + rail.height - 4, { steps: 10 });
  },
);

Then("the timeline scrolls to its end", async ({ page }) => {
  const left = () =>
    timeline(page).evaluate(
      (rail) => rail.scrollHeight - rail.clientHeight - rail.scrollTop,
    );
  expect(
    await timeline(page).evaluate((r) => r.scrollHeight - r.clientHeight),
  ).toBeGreaterThan(20);
  await expect.poll(left).toBeLessThan(2);
  await page.mouse.up();
});

const shownEntry = (page: Page) => page.locator("main article:visible");

Then(
  "the current entry lists {string} under {string}",
  async ({ page }, tags: string, family: string) => {
    await expect(shownEntry(page)).toHaveCount(1);
    const items = shownEntry(page)
      .getByRole("list", { name: family, exact: true })
      .getByRole("listitem");
    // As read aloud: the mark next to a tag is decorative.
    const labels = await items.evaluateAll((list) =>
      list.map((item) =>
        [...item.children]
          .filter((child) => !child.matches('[aria-hidden="true"]'))
          .map((child) => child.textContent)
          .join(""),
      ),
    );
    expect(labels.join(", ")).toBe(tags);
  },
);

Then(
  "the current entry is at most {int} pixels tall",
  async ({ page }, height: number) => {
    await expect(shownEntry(page)).toHaveCount(1);
    expect((await boxOf(shownEntry(page))).height).toBeLessThanOrEqual(height);
  },
);

Then(
  "the current entry has a rust band with {string}",
  async ({ page }, text: string) => {
    await expect(shownEntry(page)).toHaveCount(1);
    await expectRustBand(shownEntry(page), text);
  },
);

let notedButton = { x: 0, y: 0 };

async function placeOfButton(page: Page, name: string) {
  // Its center: a button grows under the mouse.
  const box = await boxOf(page.getByRole("button", { name, exact: true }));
  return {
    x: Math.round(box.x + box.width / 2),
    y: Math.round(box.y + box.height / 2),
  };
}

When("I note where the button {string} is", async ({ page }, name: string) => {
  notedButton = await placeOfButton(page, name);
});

Then("the button {string} has not moved", async ({ page }, name: string) => {
  expect(await placeOfButton(page, name)).toEqual(notedButton);
});

const timelineGroup = (page: Page, name: string) =>
  timeline(page)
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: name }) });

Then(
  "the timeline group {string} is open and counts {int} entries",
  async ({ page }, name: string, count: number) => {
    const group = timelineGroup(page, name);
    await expect(group.locator("a:visible")).toHaveCount(count);
    await expect(group.locator("summary")).toContainText(String(count));
  },
);

When("I click the timeline group {string}", async ({ page }, name: string) => {
  await expect(page.locator("[data-enhanced]")).toHaveCount(1);
  await timelineGroup(page, name).locator("summary").click();
});

Then(
  "the timeline group {string} is folded",
  async ({ page }, name: string) => {
    await expect(timelineGroup(page, name)).toHaveCount(1);
    await expect(timelineGroup(page, name).locator("a:visible")).toHaveCount(0);
  },
);

Then("the rail's pill is hidden", async ({ page }) => {
  await expect(railPill(page)).toHaveCSS("opacity", "0");
});

When("the URL hash becomes {string}", async ({ page }, hash: string) => {
  await page.evaluate((value) => {
    window.location.hash = value;
  }, hash);
});

Then(
  "without JavaScript the timeline group {string} of {string} folds",
  async ({ browser }, name: string, path: string) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(path);
    const group = timelineGroup(page, name);
    await expect(group.locator("a").first()).toBeVisible();
    await group.locator("summary").click();
    await expect(group.locator("a").first()).toBeHidden();
    await context.close();
  },
);
