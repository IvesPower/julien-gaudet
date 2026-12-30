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

const railPill = (page: Page) =>
  page.locator("[data-rail-track]:visible > [data-rail-pill]");
const railLink = (page: Page, text: string) =>
  page.locator("[data-rail-track]:visible a").filter({ hasText: text }).first();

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
        Math.abs(a.x - b.x),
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
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
      steps: 10,
    });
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
    // A talk's band is made of several cells: its title is one of them.
    const header = shownEntry(page).locator("> header");
    const isSingle = (await header.count()) > 0;
    await expectRustBand(
      isSingle ? header : shownEntry(page).locator("h3"),
      text,
    );
  },
);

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

/** The scroll area of the cards, on a phone. */
const cards = (page: Page) =>
  page.getByRole("group", {
    name: /^(Cartes du parcours|Timeline cards|Cartes des sessions|Session cards)$/,
  });

/** Index of the card whose center is the closest to the window's center. */
const cardOnScreen = (page: Page) =>
  page.locator("main article").evaluateAll((articles) => {
    const distances = articles.map((article) => {
      const box = article.getBoundingClientRect();
      return Math.abs(box.left + box.width / 2 - window.innerWidth / 2);
    });
    return distances.indexOf(Math.min(...distances));
  });

Then("the card on screen contains {string}", async ({ page }, text: string) => {
  await expect(cards(page)).toBeVisible();
  await expect
    .poll(async () =>
      page
        .locator("main article")
        .nth(await cardOnScreen(page))
        .textContent(),
    )
    .toContain(text);
});

Then("the next card sticks out on the right", async ({ page }) => {
  const first = await boxOf(page.locator("main article").nth(0));
  const next = await boxOf(page.locator("main article").nth(1));
  const width = page.viewportSize()?.width ?? 0;
  expect(next.x).toBeGreaterThan(first.x + first.width);
  expect(next.x).toBeLessThan(width - 16);
});

Then(
  "the first key point of the card is visible without scrolling",
  async ({ page }) => {
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(
      page.locator("main article").first().getByRole("listitem").first(),
    ).toBeInViewport({ ratio: 1 });
  },
);

When("I swipe to the next card", async ({ page }) => {
  await cards(page).evaluate((area) => {
    const card = area.querySelector("article");
    area.scrollBy({ left: card?.offsetWidth ?? 0, behavior: "smooth" });
  });
});

Then(
  "the logo {string} is the current one and in view",
  async ({ page }, name: string) => {
    const strip = page.getByRole("navigation", {
      name: "Sommaire du parcours",
      exact: true,
    });
    const logo = strip.getByRole("link", { name, exact: true });
    await expect(logo).toHaveAttribute("aria-current", "true");
    await expect(strip.locator("[aria-current]")).toHaveCount(1);
    // In the strip's own scroll area: the page may have scrolled past it.
    await expect(async () => {
      const [area, box] = [await boxOf(strip), await boxOf(logo)];
      expect(box.x).toBeGreaterThanOrEqual(area.x);
      expect(box.x + box.width).toBeLessThanOrEqual(area.x + area.width);
    }).toPass({ timeout: 5000 });
  },
);

Then(
  "after 1 second the URL hash is still {string}",
  async ({ page }, hash: string) => {
    await page.waitForTimeout(1000);
    expect(new URL(page.url()).hash).toBe(hash);
  },
);

Then(
  "the page shows no counter and no button {string}",
  async ({ page }, name: string) => {
    // Once hydrated: the pill is there, so the arrows would be too.
    await expect(railPill(page)).toHaveCSS("opacity", "1");
    await expect(page.getByRole("button", { name, exact: true })).toHaveCount(
      0,
    );
    await expect(
      page.getByText(/^\d\d \/ \d\d$/).filter({ visible: true }),
    ).toHaveCount(0);
  },
);

Then(
  "the current entry is centered in the height of the page",
  async ({ page }) => {
    const shown = page.locator("main article:visible");
    await expect(shown).toHaveCount(1);
    const entry = await boxOf(shown);
    // The column of the title and the menu, which takes the whole height.
    const side = await boxOf(page.locator("main h1").locator(".."));
    expect(entry.height).toBeLessThan(side.height);
    const above = entry.y - side.y;
    const below = side.y + side.height - entry.y - entry.height;
    expect(Math.abs(above - below)).toBeLessThan(2);
  },
);

Then(
  "the footer is at most {int} pixels below the card on screen",
  async ({ page }, gap: number) => {
    await expect(async () => {
      const card = await boxOf(
        page.locator("main article").nth(await cardOnScreen(page)),
      );
      const footer = await boxOf(page.locator("footer"));
      const below = footer.y - (card.y + card.height);
      expect(below).toBeGreaterThanOrEqual(0);
      expect(below).toBeLessThanOrEqual(gap);
    }).toPass({ timeout: 5000 });
  },
);

const stripOf = (page: Page, name: string) =>
  page.getByRole("navigation", { name, exact: true });

Then(
  "the strip {string} names {string} above its logos",
  async ({ page }, name: string, labels: string) => {
    const strip = stripOf(page, name);
    await expect(strip.locator("p")).toHaveText(
      labels.split(/, (?=[A-Z])(?!BMAD)/),
    );
    const label = await boxOf(strip.locator("p").first());
    const logo = await boxOf(strip.getByRole("link").first());
    expect(label.y + label.height).toBeLessThanOrEqual(logo.y);
    expect(Math.abs(label.x - logo.x)).toBeLessThan(1);
  },
);

Then(
  "the names of the strip {string} are whole, on two lines at most",
  async ({ page }, name: string) => {
    const names = await stripOf(page, name)
      .locator("p")
      .evaluateAll((labels) =>
        labels.map((label) => ({
          cut:
            label.scrollWidth > label.clientWidth ||
            label.scrollHeight > label.clientHeight,
          lines: Math.round(
            label.clientHeight / parseFloat(getComputedStyle(label).lineHeight),
          ),
        })),
      );
    expect(names.length).toBeGreaterThan(0);
    for (const { cut, lines } of names) {
      expect(cut).toBe(false);
      expect(lines).toBeLessThanOrEqual(2);
    }
  },
);

When(
  "I hold the rail's pill at the right edge of the strip {string}",
  async ({ page }, name: string) => {
    await expect(railPill(page)).toHaveCSS("opacity", "1");
    const from = await boxOf(railPill(page));
    const strip = await boxOf(stripOf(page, name));
    const y = from.y + from.height / 2;
    await page.mouse.move(from.x + from.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(strip.x + strip.width - 4, y, { steps: 10 });
  },
);

Then(
  "the strip {string} scrolls to its end",
  async ({ page }, name: string) => {
    await expect
      .poll(() =>
        stripOf(page, name).evaluate(
          (area) => area.scrollWidth - area.clientWidth - area.scrollLeft,
        ),
      )
      .toBeLessThan(2);
  },
);

Then("the card on screen is not cut", async ({ page }) => {
  await expect(async () => {
    const card = await boxOf(
      page.locator("main article").nth(await cardOnScreen(page)),
    );
    const area = await boxOf(cards(page));
    expect(area.y).toBeLessThanOrEqual(card.y);
    expect(area.y + area.height).toBeGreaterThanOrEqual(card.y + card.height);
  }).toPass({ timeout: 5000 });
});

When("I watch the cards scroll", async ({ page }) => {
  await cards(page).evaluate((area) => {
    area.dataset["moves"] = "0";
    let last = area.scrollLeft;
    area.addEventListener("scroll", () => {
      if (area.scrollLeft === last) return;
      last = area.scrollLeft;
      area.dataset["moves"] = String(Number(area.dataset["moves"]) + 1);
    });
  });
});

Then("the cards moved without gliding", async ({ page }) => {
  await page.waitForTimeout(500);
  await expect(cards(page)).toHaveAttribute("data-moves", "1");
});

Then(
  "the slide to {string}, a taller entry, starts from {string}",
  async ({ page }, target: string, origin: string) => {
    await expect(railPill(page)).toHaveCSS("opacity", "1");
    const from = await boxOf(railLink(page, origin));
    const to = await boxOf(railLink(page, target));
    expect(to.height).toBeGreaterThan(from.height + 5);
    // Read in the same task as the click, on the first frame of the slide.
    const first = await railLink(page, target).evaluate((link) => {
      if (!(link instanceof HTMLElement)) throw new Error("Not a link");
      const pill = link
        .closest("[data-rail-track]")
        ?.querySelector("[data-rail-pill]");
      link.click();
      const slide = pill
        ?.getAnimations()
        .find((animation) => !(animation instanceof CSSTransition));
      if (!pill || !slide) throw new Error("The pill does not slide");
      slide.pause();
      slide.currentTime = 0;
      const { top, height } = pill.getBoundingClientRect();
      slide.play();
      return { top, height };
    });
    expect(Math.abs(first.top - from.y)).toBeLessThan(1);
    expect(Math.abs(first.height - from.height)).toBeLessThan(1);
  },
);
