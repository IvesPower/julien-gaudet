import { readdir, readFile } from "node:fs/promises";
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
    // A pause: the stack is put down, not thrown.
    await page.waitForTimeout(150);
    await page.mouse.up();
  },
);

When(
  "I hold the posters {int} pixels to the left",
  async ({ page }, distance: number) => {
    const stage = page.locator("[data-carousel-stage]");
    await stage.scrollIntoViewIfNeeded();
    const box = await stage.boundingBox();
    if (!box) throw new Error("no carousel stage");
    const y = box.y + box.height / 2;
    const x = box.x + box.width / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - distance, y, { steps: 10 });
  },
);

Then("the posters leave no empty side", async ({ page }) => {
  // While held: as many posters on each side of the centre, give or take the
  // one going across.
  const sides = await page
    .locator("[data-carousel-stage]")
    .evaluate((stage) => {
      const { left, width } = stage.getBoundingClientRect();
      const middle = left + width / 2;
      const seen = [...stage.querySelectorAll("[data-slot]")]
        .filter((slot) => Number(getComputedStyle(slot).opacity) > 0.05)
        .map((slot) => slot.getBoundingClientRect())
        .map((box) => box.left + box.width / 2 - middle);
      return [
        seen.filter((x) => x < 0).length,
        seen.filter((x) => x > 0).length,
      ];
    });
  expect(Math.min(...sides)).toBeGreaterThanOrEqual(2);
});

Then("the dots are between two posters", async ({ page }) => {
  const widths = await page
    .locator("[data-carousel-dots] > *")
    .evaluateAll((dots) =>
      dots.map((dot) => dot.getBoundingClientRect().width),
    );
  expect(widths.filter((width) => width > 8.5 && width < 25.5)).toHaveLength(2);
});

Then(
  "the button {string} grows under the mouse",
  async ({ page }, name: string) => {
    const button = page.getByRole("button", { name, exact: true });
    await expect(button).toHaveCSS("scale", "none");
    await button.hover();
    await expect(button).toHaveCSS("scale", "1.09");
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

Then(
  "the links {string} and {string} of the contact panel are on one line",
  async ({ page }, first: string, second: string) => {
    const link = (name: string) =>
      page.locator("#contact").getByRole("link", { name });
    const [a, b] = [
      await link(first).boundingBox(),
      await link(second).boundingBox(),
    ];
    if (!a || !b) throw new Error("missing contact links");
    expect(b.y).toBe(a.y);
    expect(b.x).toBeGreaterThanOrEqual(a.x + a.width);
  },
);

Then(
  "the contact links are at most {int} pixels below the text",
  async ({ page }, gap: number) => {
    const panel = page.locator("#contact");
    const intro = await panel.locator("h2 + p").boundingBox();
    const label = await panel
      .locator("p:has(+ ul)")
      .filter({ visible: true })
      .boundingBox();
    if (!intro || !label) throw new Error("missing contact text or links");
    expect(label.y - (intro.y + intro.height)).toBeLessThanOrEqual(gap);
  },
);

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

Then(
  "the new picks are announced only the week they come out, with a link to {string}",
  async ({ page }, href: string) => {
    const folder = "content/recommandations";
    const files = (await readdir(folder)).filter((f) => f.endsWith(".json"));
    const latest = files.toSorted().at(-1) ?? "";
    const { publishedOn }: { publishedOn: string } = JSON.parse(
      await readFile(`${folder}/${latest}`, "utf8"),
    );
    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Europe/Paris",
    });
    const age = (Date.parse(today) - Date.parse(publishedOn)) / 86_400_000;
    const banner = page.getByRole("link", { name: /^(Nouveau|New) / });
    if (age >= 0 && age < 7) {
      await expect(banner).toBeVisible();
      await expect(banner).toHaveAttribute(
        "href",
        `${href}#${latest.replace(".json", "")}`,
      );
      // Between the header bar, which ends at 68px, and the first words.
      const box = await banner.boundingBox();
      const name = await page
        .getByRole("main")
        .getByText("Julien Gaudet", { exact: true })
        .first()
        .boundingBox();
      if (!box || !name) throw new Error("The first screen is not laid out.");
      expect(box.y).toBeGreaterThanOrEqual(68);
      expect(box.y + box.height).toBeLessThanOrEqual(name.y - 8);
    } else {
      await expect(banner).toHaveCount(0);
    }
  },
);

// Blurred and saturated, the rust behind the glass turns bright red.
Then(
  "the glass of the contact panel does not blur the rust",
  async ({ page }) => {
    const panel = page.locator("#contact div:has(> div > #contact-title)");
    const glass = panel.locator("span:has(> svg), ul a");
    await expect(glass).toHaveCount(4);
    const filters = await glass.evaluateAll((items) =>
      items.map((item) => getComputedStyle(item).backdropFilter),
    );
    expect(new Set(filters)).toEqual(new Set(["none"]));
  },
);
