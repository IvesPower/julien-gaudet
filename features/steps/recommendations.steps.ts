import { expect, type Locator, type Page } from "@playwright/test";
import { Given, Then, When } from "./fixtures";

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

// Whatever its rank: Julien reorders his lists, and a film can be folded away.
// Counting hidden links adds their new-tab hint to the name: no exact match.
Then(
  "{string} is a film of {string}",
  async ({ page }, title: string, list: string) => {
    const film = region(page, list)
      .locator("[data-rank]")
      .filter({
        has: page.getByRole("link", {
          name: title,
          includeHidden: true,
        }),
      });
    await expect(film.first()).toBeAttached();
  },
);

Then(
  "the film ranked {int} of {string} is visible",
  async ({ page }, rank: number, recap: string) => {
    await expect(rankedFilm(page, rank, recap)).toBeVisible();
  },
);

When("I unfold {string} with the keyboard", async ({ page }, name: string) => {
  const summary = page
    .locator("summary")
    .filter({ hasText: name, visible: true });
  // Every year is on the page until it hydrates.
  await expect(summary).toHaveCount(1);
  await summary.focus();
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

/** Boxes of the unfolded posters (whole frame) and of their rank numbers. */
const posterBoxes = async (page: Page, recap: string) => {
  const items = region(page, recap).locator("[data-rank]:not(details *)");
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

Then("the films have come in", async ({ page }) => {
  await expect.poll(async () => (await runningAnimations(page)).length).toBe(0);
});

/** Width gained by `target` once the mouse has been on it for a while. */
const growth = async (page: Page, target: Locator) => {
  // Left where the last step put it, the mouse could be over the target once
  // scrolled: it would already be growing when first measured.
  await page.mouse.move(0, 0);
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

const tab = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: /^(Mes listes|My lists)$/ })
    .getByRole("link", { name });

const readBox = (element: Element) => {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  return { left, right, top, bottom };
};

/** The boxes of the tabs, in order, and the one of the list they open. */
async function tabBoxes(page: Page, list: string) {
  // Once the page has hydrated, only the open part is left.
  const nav = page.getByRole("navigation", { name: /^(Mes listes|My lists)$/ });
  await expect(nav.locator('a[aria-current="true"]')).toBeVisible();
  const tabs = await nav
    .getByRole("link")
    .all()
    .then((links) => Promise.all(links.map((link) => link.evaluate(readBox))));
  expect(tabs).toHaveLength(3);
  return { tabs, content: await region(page, list).evaluate(readBox) };
}

Then(
  "the tabs stand one above the other, left of {string}",
  async ({ page }, list: string) => {
    const { tabs, content } = await tabBoxes(page, list);
    tabs.forEach((box, index) => {
      expect(box.right).toBeLessThan(content.left);
      const above = tabs[index - 1];
      if (above) expect(box.top).toBeGreaterThanOrEqual(above.bottom);
    });
    // The list starts next to the first fan, not below the last one.
    expect(content.top).toBeLessThan(tabs[1]?.top ?? 0);
  },
);

Given(
  "the viewport is {int} pixels wide and {int} pixels high",
  async ({ page }, width: number, height: number) => {
    await page.setViewportSize({ width, height });
  },
);

When("I scroll to the list {string}", async ({ page }, name: string) => {
  await page
    .getByRole("list", { name, exact: true })
    .evaluate((list) => list.scrollIntoView({ block: "end" }));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
});

Then("every tab is whole on the screen, below the header", async ({ page }) => {
  const { tabs } = await tabBoxes(page, "Mes profils");
  // The header itself takes no height: measure its bar.
  const header = await page
    .getByRole("banner")
    .locator("> *")
    .first()
    .evaluate(readBox);
  expect(header.bottom).toBeGreaterThan(60);
  const height = page.viewportSize()?.height ?? 0;
  for (const box of tabs) {
    expect(box.top).toBeGreaterThanOrEqual(header.bottom);
    expect(box.bottom).toBeLessThanOrEqual(height);
  }
});

When("I scroll to the end of the page", async ({ page }) => {
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
});

Then("the tabs are centred in the height of the window", async ({ page }) => {
  const { tabs } = await tabBoxes(page, "Mes profils");
  const above = tabs[0]?.top ?? Number.NaN;
  const below = (page.viewportSize()?.height ?? 0) - (tabs[2]?.bottom ?? 0);
  expect(Math.abs(above - below)).toBeLessThanOrEqual(2);
});

Then("the tabs stop above the footer", async ({ page }) => {
  const { tabs } = await tabBoxes(page, "Mes profils");
  const footer = await page.getByRole("contentinfo").evaluate(readBox);
  expect(tabs[2]?.bottom).toBeLessThanOrEqual(footer.top - 4);
});

Then(
  "the section {string} is right of the tabs",
  async ({ page }, name: string) => {
    const { tabs, content } = await tabBoxes(page, name);
    for (const box of tabs) expect(content.left).toBeGreaterThan(box.right);
  },
);

Then(
  "the tabs stand side by side, above {string}",
  async ({ page }, list: string) => {
    const { tabs, content } = await tabBoxes(page, list);
    tabs.forEach((box, index) => {
      expect(box.bottom).toBeLessThan(content.top);
      const before = tabs[index - 1];
      if (before) expect(box.left).toBeGreaterThanOrEqual(before.right);
    });
  },
);

When("I open the tab {string}", async ({ page }, name: string) => {
  await tab(page, name).click();
});

When(
  "I press {string} on the tab {string}",
  async ({ page }, key: string, name: string) => {
    await tab(page, name).press(key);
  },
);

When("the address changes to {string}", async ({ page }, hash: string) => {
  // Once the page has hydrated: only then a tab is marked as open.
  await expect(
    page.locator('nav a[aria-current="true"][href^="#"]'),
  ).toBeVisible();
  await page.evaluate((value) => {
    window.location.hash = value;
  }, hash);
});

Then("the tab {string} is open", async ({ page }, name: string) => {
  const open = page.locator('nav a[aria-current="true"][href^="#"]');
  await expect(open).toHaveCount(1);
  await expect(open).toContainText(name);
});

Then("the tab {string} has the focus", async ({ page }, name: string) => {
  await expect(tab(page, name)).toBeFocused();
});

Then("the fan of {string} opens at once", async ({ page }, name: string) => {
  const durations = await tab(page, name)
    .locator("[aria-hidden] > span")
    .evaluateAll((posters) =>
      posters.map((card) => getComputedStyle(card).transitionDuration),
    );
  expect(durations).toEqual(["0s", "0s", "0s"]);
});

Then("every film of {string} has a poster", async ({ page }, list: string) => {
  const films = region(page, list).locator("[data-rank]");
  await expect(films.first()).toBeVisible();
  await expect(
    films.filter({ has: page.locator("[data-poster]") }),
  ).toHaveCount(await films.count());
});

Then(
  "every poster of the list {string} has the same width",
  async ({ page }, list: string) => {
    const widths = await region(page, list)
      .locator("[data-rank]")
      .evaluateAll((films) =>
        films.map((item) => Math.round(item.getBoundingClientRect().width)),
      );
    expect(widths.length).toBeGreaterThan(10);
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
  },
);

Then(
  "without JavaScript {string} has the tab {string} to {string}",
  async ({ browser, baseURL }, path: string, name: string, href: string) => {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
    });
    const page = await context.newPage();
    await page.goto(path);
    await expect(tab(page, name)).toHaveAttribute("href", href);
    await context.close();
  },
);

Then(
  "the {int} favorites of {string} fill one line",
  async ({ page }, count: number, month: string) => {
    const cards = region(page, month)
      .getByRole("article")
      .filter({ has: page.getByText("Coup de cœur", { exact: true }) });
    await expect(cards).toHaveCount(count);
    const { tops, left, right, row } = await cards.evaluateAll((elements) => {
      const boxes = elements.map((card) => card.getBoundingClientRect());
      const parent = elements[0]?.parentElement?.getBoundingClientRect();
      return {
        tops: boxes.map((box) => Math.round(box.top)),
        left: Math.min(...boxes.map((box) => box.left)),
        right: Math.max(...boxes.map((box) => box.right)),
        row: { left: parent?.left ?? 0, right: parent?.right ?? 0 },
      };
    });
    expect(new Set(tops).size).toBe(1);
    expect(left).toBeCloseTo(row.left, 0);
    expect(right).toBeCloseTo(row.right, 0);
  },
);

Then(
  "only the first cover of the latest month loads at once",
  async ({ page }) => {
    // The page opens on the latest month, whichever it is.
    const month = page
      .getByRole("region")
      .filter({ has: page.getByRole("article") })
      .first();
    // The image with a text: the blurred copy behind it has none.
    const covers = month.locator("article img:not([alt=''])");
    await expect(covers.first()).toHaveAttribute("loading", "eager");
    await expect(covers.first()).toHaveAttribute("fetchpriority", "high");
    const others = await covers.evaluateAll((images) =>
      images.slice(1).map((image) => image.getAttribute("loading")),
    );
    expect(others.length).toBeGreaterThan(0);
    expect(new Set(others)).toEqual(new Set(["lazy"]));
  },
);

When("I scroll the page by {int} pixels", async ({ page }, top: number) => {
  await page.evaluate((y) => window.scrollTo(0, y), top);
});

Then(
  "the page is still scrolled by {int} pixels",
  async ({ page }, top: number) => {
    expect(await page.evaluate(() => window.scrollY)).toBe(top);
  },
);
