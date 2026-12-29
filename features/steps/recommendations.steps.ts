import { expect, type Locator, type Page } from "@playwright/test";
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

/** Boxes of the posters (whole frame) and of their rank numbers. */
const posterBoxes = async (page: Page, recap: string) => {
  const items = region(page, recap).locator("[data-rank]:has([data-poster])");
  await expect(items).toHaveCount(10);
  return items.evaluateAll((elements) =>
    elements.map((item) => {
      const frame = item.querySelector("[data-poster]");
      const badge = [...item.querySelectorAll("span")].find((span) =>
        /^\d+$/.test(span.textContent),
      );
      if (!frame || !badge) throw new Error("Poster without its number");
      const f = frame.getBoundingClientRect();
      const b = badge.getBoundingClientRect();
      return {
        frame: {
          left: f.left,
          right: f.right,
          top: f.top,
          bottom: f.bottom,
          width: f.width,
          height: f.height,
        },
        badge: { left: b.left, right: b.right, top: b.top, bottom: b.bottom },
      };
    }),
  );
};

Then(
  "every rank number of {string} sits on the corner of its poster",
  async ({ page }, recap: string) => {
    for (const { frame, badge } of await posterBoxes(page, recap)) {
      expect(badge.left).toBeLessThan(frame.left);
      expect(badge.right).toBeGreaterThan(frame.left);
      expect(badge.top).toBeLessThan(frame.top);
      expect(badge.bottom).toBeGreaterThan(frame.top);
    }
  },
);

Then(
  "the top 3 of {string} is a podium on one line",
  async ({ page }, recap: string) => {
    const [first, second, third] = (await posterBoxes(page, recap)).map(
      ({ frame }) => frame,
    );
    if (!first || !second || !third) throw new Error("No top 3");
    expect(second.right).toBeLessThan(first.left);
    expect(first.right).toBeLessThan(third.left);
    expect(first.bottom).toBeCloseTo(second.bottom, 0);
    expect(first.bottom).toBeCloseTo(third.bottom, 0);
    expect(first.height).toBeGreaterThan(second.height);
    expect(second.height).toBeCloseTo(third.height, 0);
  },
);

Then(
  "the posters 4 to 10 of {string} have the same size",
  async ({ page }, recap: string) => {
    const frames = (await posterBoxes(page, recap)).slice(3);
    const width = frames[0]?.frame.width ?? 0;
    for (const { frame } of frames) {
      expect(frame.width).toBeCloseTo(width, 0);
      expect(frame.height).toBeCloseTo(width * 1.5, 0);
    }
  },
);

Then("the list {string} closes the page", async ({ page }, name: string) => {
  const list = page.getByRole("list", { name, exact: true });
  await expect(list).toBeVisible();
  const after = await list.evaluate(
    (element) =>
      [...document.querySelectorAll("main article, main ol, main h2")].filter(
        (other) =>
          other.compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_PRECEDING,
      ).length,
  );
  expect(after).toBe(0);
});

Then(
  "turning the wheel {string} down scrolls the page",
  async ({ page }, name: string) => {
    await wheel(page, name).hover();
    const before = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 200);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(before);
  },
);

/** Start delays and moved properties of the running script animations. */
const runningAnimations = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => !(a instanceof CSSTransition))
      .map((a) => a.effect)
      .filter((effect) => effect instanceof KeyframeEffect)
      .map((effect) => ({
        delay: effect.getTiming().delay ?? 0,
        moves: effect.getKeyframes().some((k) => "transform" in k),
      })),
  );

Then("the films move in one after another", async ({ page }) => {
  await expect
    .poll(
      async () => {
        const running = await runningAnimations(page);
        return running.filter((a) => a.moves && a.delay > 0).length;
      },
      { intervals: [40] },
    )
    .toBeGreaterThan(3);
});

Then("the films fade in without moving", async ({ page }) => {
  await expect
    .poll(async () => (await runningAnimations(page)).length, {
      intervals: [40],
    })
    .toBeGreaterThan(3);
  expect((await runningAnimations(page)).some((a) => a.moves)).toBe(false);
});

/** Width gained by `target` once the mouse has been on it for a while. */
const growth = async (page: Page, target: Locator) => {
  await target.scrollIntoViewIfNeeded();
  const before = (await target.boundingBox())?.width ?? 0;
  await target.hover();
  await page.waitForTimeout(400);
  return ((await target.boundingBox())?.width ?? 0) - before;
};

const pickCard = (page: Page, pick: string, month: string) =>
  region(page, month).getByRole("article", { name: pick, exact: true });

const poster = (page: Page, rank: number, recap: string) =>
  rankedFilm(page, rank, recap).locator("[data-poster]");

Then(
  "the pick {string} of {string} grows under the mouse",
  async ({ page }, pick: string, month: string) => {
    expect(await growth(page, pickCard(page, pick, month))).toBeGreaterThan(3);
  },
);

Then(
  "the pick {string} of {string} does not grow under the mouse",
  async ({ page }, pick: string, month: string) => {
    expect(await growth(page, pickCard(page, pick, month))).toBeCloseTo(0, 1);
  },
);

Then(
  "the poster ranked {int} of {string} grows under the mouse",
  async ({ page }, rank: number, recap: string) => {
    expect(await growth(page, poster(page, rank, recap))).toBeGreaterThan(3);
  },
);

Then(
  "the poster ranked {int} of {string} does not grow under the mouse",
  async ({ page }, rank: number, recap: string) => {
    expect(await growth(page, poster(page, rank, recap))).toBeCloseTo(0, 1);
  },
);

Then(
  "every film of {string} has a rating",
  async ({ page }, season: string) => {
    const films = region(page, season).locator("[data-rank]");
    const rated = films.filter({ hasText: /sur 5|out of 5/ });
    await expect(rated).toHaveCount(await films.count());
  },
);

Then(
  "the section {string} says {string}",
  async ({ page }, name: string, words: string) => {
    await expect(region(page, name)).toContainText(words);
  },
);

Then(
  "every poster of {string} is inside the screen",
  async ({ page }, recap: string) => {
    const width = page.viewportSize()?.width ?? 0;
    for (const { frame } of await posterBoxes(page, recap)) {
      expect(frame.left).toBeGreaterThanOrEqual(0);
      expect(frame.right).toBeLessThanOrEqual(width);
    }
  },
);
