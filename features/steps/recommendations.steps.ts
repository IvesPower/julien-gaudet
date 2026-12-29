import { expect, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";

const region = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });

const rankedFilm = (page: Page, rank: number, recap: string) =>
  region(page, recap).locator(`[data-rank="${rank}"]`).first();

Then(
  "the pick {string} of {string} shows {string}",
  async ({ page }, pick: string, month: string, text: string) => {
    await expect(
      region(page, month)
        .getByRole("article", { name: pick, exact: true })
        .getByText(text, { exact: true }),
    ).toBeVisible();
  },
);

Then(
  "the film ranked {int} of {string} is {string}",
  async ({ page }, rank: number, recap: string, title: string) => {
    await expect(
      rankedFilm(page, rank, recap).getByRole("link", {
        name: title,
        exact: true,
      }),
    ).toBeVisible();
  },
);

Then(
  "the film ranked {int} of {string} is visible",
  async ({ page }, rank: number, recap: string) => {
    await expect(rankedFilm(page, rank, recap)).toBeVisible();
  },
);

When("I unfold {string} with the keyboard", async ({ page }, name: string) => {
  await page.locator("summary").filter({ hasText: name }).focus();
  await page.keyboard.press("Enter");
});

Then(
  "the heading {string} lands right below the header",
  async ({ page }, name: string) => {
    const heading = page.getByRole("heading", { name, exact: true });
    // --header-offset is 120px; the wheel is taller than its heading.
    const top = async () =>
      Math.round((await heading.boundingBox())?.y ?? Number.NaN);
    await expect.poll(top).toBeGreaterThanOrEqual(68);
    await expect.poll(top).toBeLessThanOrEqual(170);
  },
);

Then(
  "the section {string} has the playlist {string}",
  async ({ page }, month: string, name: string) => {
    await expect(
      region(page, month).getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  },
);

Then(
  "the pick {string} of {string} has the tag {string}",
  async ({ page }, pick: string, month: string, tag: string) => {
    const label = region(page, month)
      .getByRole("article", { name: pick, exact: true })
      .getByText(tag, { exact: true });
    await expect(label).toBeVisible();
    await expect(label.locator("svg")).toBeVisible();
  },
);

Then(
  "the list {string} has a link {string} to {string}",
  async ({ page }, list: string, name: string, href: string) => {
    await expect(
      page
        .getByRole("list", { name: list, exact: true })
        .getByRole("link", { name }),
    ).toHaveAttribute("href", href);
  },
);

Then("the recap {string} is not shown", async ({ page }, name: string) => {
  await expect(region(page, name)).toHaveCount(0);
});

const wheel = (page: Page, name: string) =>
  page.getByRole("spinbutton", { name, exact: true });

When("I turn the wheel {string} down", async ({ page }, name: string) => {
  await wheel(page, name).hover();
  await page.mouse.wheel(0, 100);
});

When(
  "I press {string} on the wheel {string}",
  async ({ page }, key: string, name: string) => {
    await wheel(page, name).press(key);
  },
);

Then(
  "the wheel {string} reads {string}",
  async ({ page }, name: string, value: string) => {
    await expect(wheel(page, name)).toHaveAttribute("aria-valuetext", value);
  },
);

Then("there is no wheel {string}", async ({ page }, name: string) => {
  await expect(wheel(page, name)).toHaveCount(0);
});

Then(
  "without JavaScript {string} shows the recaps {string} and {string}",
  async ({ browser, baseURL }, path: string, first: string, second: string) => {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
    });
    const page = await context.newPage();
    await page.goto(path);
    await expect(rankedFilm(page, 1, first)).toBeVisible();
    await expect(rankedFilm(page, 1, second)).toBeVisible();
    await expect(page.getByRole("spinbutton")).toHaveCount(0);
    await context.close();
  },
);

Then(
  "every rank number of {string} sits on the corner of its poster",
  async ({ page }, recap: string) => {
    const posters = region(page, recap).locator("[data-rank]:has(img)");
    await expect(posters).toHaveCount(10);
    const offsets = await posters.evaluateAll((items) =>
      Promise.all(
        items.map(async (item) => {
          const image = item.querySelector("img");
          const badge = [...item.querySelectorAll("span")].find((span) =>
            /^\d+$/.test(span.textContent),
          );
          if (!image || !badge) throw new Error("Poster without its number");
          // Lazy images only get their real size once loaded.
          image.loading = "eager";
          await image.decode();
          const photo = image.getBoundingClientRect();
          const corner = badge.getBoundingClientRect();
          return {
            top: corner.top - photo.top,
            left: corner.left - photo.left,
            // The poster fills its column.
            spare: item.getBoundingClientRect().width - photo.width,
          };
        }),
      ),
    );
    for (const { top, left, spare } of offsets) {
      expect(top).toBeCloseTo(-10, 0);
      expect(left).toBeCloseTo(-8, 0);
      expect(spare).toBeCloseTo(0, 0);
    }
  },
);
