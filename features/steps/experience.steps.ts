import { expect, type Locator, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";
import { expectRustBand } from "./rust-band";

const timeline = (page: Page) =>
  page.getByRole("navigation", { name: /^(Chronologie|Timeline)$/ });

/** The selected entry, once hydrated on a desktop. */
const shownEntry = (page: Page) => page.locator("main [data-current] article");

Then("the current entry contains {string}", async ({ page }, text: string) => {
  await expect(shownEntry(page)).toHaveCount(1);
  await expect(shownEntry(page)).toContainText(text);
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

/** Where a held pill scrolls the list: `SCROLL_EDGE` of the pill. */
const SCROLL_EDGE = 48;

/** How far the center of a link is from the nearest edge that scrolls. */
const clearOfEdges = (link: Locator) =>
  link.evaluate((element) => {
    const list = element.closest("nav");
    if (!list) return Infinity;
    const box = element.getBoundingClientRect();
    const area = list.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    return Math.min(
      list.scrollHeight > list.clientHeight
        ? Math.min(y - area.top, area.bottom - y)
        : Infinity,
      list.scrollWidth > list.clientWidth
        ? Math.min(x - area.left, area.right - x)
        : Infinity,
    );
  });

When(
  "I drag the rail's pill over {string} without releasing it",
  async ({ page }, text: string) => {
    await expect(railPill(page)).toHaveCSS("opacity", "1");
    const from = await boxOf(railPill(page));
    const to = await boxOf(railLink(page, text));
    // Nearer, the list scrolls under the held pill: the entry chosen would
    // depend on how long the machine holds it.
    expect(await clearOfEdges(railLink(page, text))).toBeGreaterThanOrEqual(
      SCROLL_EDGE,
    );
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

/** The scroll area: the cards of a phone, the block of a desktop. */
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
    const place = () => area.scrollLeft + area.scrollTop;
    let last = place();
    area.addEventListener("scroll", () => {
      if (place() === last) return;
      last = place();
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

/** `--header-offset` in app/tokens.css. */
const HEADER_OFFSET = 120;

const entryNamed = (page: Page, slug: string) =>
  page.locator(`main article[id="${slug}"]`);

/** The part of the block below the space kept for the header. */
async function clearBox(page: Page) {
  const area = await boxOf(cards(page));
  const top = Math.max(area.y, HEADER_OFFSET);
  return { ...area, y: top, height: area.y + area.height - top };
}

/** Distance from the top of the clear part to the top of an entry. */
async function belowTop(page: Page, slug: string) {
  const [area, entry] = [
    await clearBox(page),
    await boxOf(entryNamed(page, slug)),
  ];
  return entry.y - area.y;
}

/** Turns the wheel over the entries, once the page is hydrated. */
async function wheel(page: Page, distance: number) {
  await expect(shownEntry(page)).toHaveCount(1);
  const area = await boxOf(cards(page));
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2);
  await page.mouse.wheel(0, distance);
}

When("I scroll the entries to {string}", async ({ page }, slug: string) => {
  await expect(shownEntry(page)).toHaveCount(1);
  await wheel(page, Math.round((await belowTop(page, slug)) - 24));
  await expect
    .poll(async () => Math.abs((await belowTop(page, slug)) - 24))
    .toBeLessThan(8);
});

When(
  "I scroll the entries by {int} pixels",
  async ({ page }, distance: number) => {
    await wheel(page, distance);
  },
);

When("I scroll the entries to the end", async ({ page }) => {
  await wheel(page, 100_000);
  await expect
    .poll(() =>
      cards(page).evaluate(
        (area) => area.scrollHeight - area.clientHeight - area.scrollTop,
      ),
    )
    .toBeLessThan(2);
});

When("I press {string} in the entries", async ({ page }, key: string) => {
  await expect(shownEntry(page)).toHaveCount(1);
  await cards(page).focus();
  await page.keyboard.press(key);
});

Then(
  "the entry {string} is at the top of the block",
  async ({ page }, slug: string) => {
    await expect
      .poll(async () => Math.abs((await belowTop(page, slug)) - 24))
      .toBeLessThan(8);
  },
);

Then(
  "the entry {string} is above the top of the block",
  async ({ page }, slug: string) => {
    await expect.poll(() => belowTop(page, slug)).toBeLessThan(-100);
  },
);

Then("the page has not moved", async ({ page }) => {
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.locator("main h1")).toBeInViewport({ ratio: 1 });
});

When(
  "I pick {string} in the timeline and turn the wheel up at once",
  async ({ page }, text: string) => {
    await expect(shownEntry(page)).toHaveCount(1);
    const area = await boxOf(cards(page));
    // The click without the mouse, which waits over the entries.
    await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2);
    await timeline(page)
      .getByRole("link")
      .filter({ hasText: text })
      .evaluate((link) => {
        if (link instanceof HTMLElement) link.click();
      });
    await page.mouse.wheel(0, -50);
  },
);

Then("the current entry is the one being read", async ({ page }) => {
  // Once everything is still.
  await page.waitForTimeout(1000);
  const area = await clearBox(page);
  const entry = await boxOf(shownEntry(page));
  const line = area.y + area.height * 0.3;
  expect(entry.y).toBeLessThanOrEqual(line);
  expect(entry.y + entry.height + 24).toBeGreaterThanOrEqual(line);
});

Then(
  "the last entry ends at least {int} pixels above the footer",
  async ({ page }, gap: number) => {
    const entry = await boxOf(page.locator("main article").last());
    const footer = await boxOf(page.locator("footer"));
    expect(footer.y - (entry.y + entry.height)).toBeGreaterThanOrEqual(gap);
  },
);

Then(
  "the block leaves room for the shadow of its entries",
  async ({ page }) => {
    await expect(shownEntry(page)).toHaveCount(1);
    const area = await boxOf(cards(page));
    const entry = await boxOf(shownEntry(page));
    const screen = await page.evaluate(
      () => document.documentElement.clientWidth,
    );
    // --shadow-clay-light: 14px + 32px of blur on the right, up to the edge
    // of the window; a white glow on the left, up to the rail.
    const right = Math.min(screen, entry.x + entry.width + 46);
    expect(area.x + area.width).toBeGreaterThanOrEqual(right);
    expect(entry.x - area.x).toBeGreaterThanOrEqual(28);
  },
);

When(
  "I pick {string} in the timeline and press the block at once",
  async ({ page }, text: string) => {
    await expect(shownEntry(page)).toHaveCount(1);
    // Right after a scroll event: no other one follows the press.
    const pressed = cards(page).evaluate(
      (area) =>
        new Promise<void>((resolve) => {
          const press = () => {
            if (area.scrollTop < 900) return;
            area.removeEventListener("scroll", press);
            area.dispatchEvent(new PointerEvent("pointerdown"));
            resolve();
          };
          area.addEventListener("scroll", press);
        }),
    );
    await timeline(page).getByRole("link").filter({ hasText: text }).click();
    await pressed;
  },
);

When(
  "the tablet turns to {int} by {int} pixels, without scroll anchoring",
  async ({ page }, width: number, height: number) => {
    // Safari does not keep the place by itself.
    await cards(page).evaluate((area) => {
      area.style.overflowAnchor = "none";
    });
    await page.waitForTimeout(500);
    await page.setViewportSize({ width, height });
  },
);

When(
  "I open {string} and scroll to {string} before the JavaScript",
  async ({ page }, path: string, slug: string) => {
    const { promise: released, resolve: release } =
      Promise.withResolvers<void>();
    await page.route("**/*.js*", async (route) => {
      await released;
      await route.continue();
    });
    await page.goto(path, { waitUntil: "commit" });
    const entry = entryNamed(page, slug);
    await entry.waitFor();
    // Before its styles, the page is not painted and the block does not scroll
    // on its own: nobody could scroll it yet.
    await page.waitForFunction(
      () =>
        document.readyState !== "loading" &&
        [
          ...document.querySelectorAll<HTMLLinkElement>(
            'link[rel="stylesheet"]',
          ),
        ].every((link) => link.sheet !== null),
    );
    await entry.evaluate((node) => node.scrollIntoView({ block: "start" }));
    await expect(page.locator("[data-enhanced]")).toHaveCount(0);
    release();
    await expect(shownEntry(page)).toHaveCount(1);
  },
);

When(
  "I press {string} on {string} in the rail {string}",
  async ({ page }, key: string, text: string, rail: string) => {
    await expect(shownEntry(page)).toHaveCount(1);
    await page
      .getByRole("navigation", { name: rail, exact: true })
      .getByRole("link")
      .filter({ hasText: text })
      .press(key);
  },
);

Then(
  "the focus is on a link of the entry {string}",
  async ({ page }, slug: string) => {
    await expect(entryNamed(page, slug).locator("a:focus")).toHaveCount(1);
  },
);

Then(
  "the entry {string} goes on behind the header, up to the top of the window",
  async ({ page }, slug: string) => {
    await expect.poll(() => belowTop(page, slug)).toBeLessThan(-HEADER_OFFSET);
    // The entry is there at each height, under the header's bar or beside it.
    const isPainted = await entryNamed(page, slug).evaluate((entry) => {
      const box = entry.getBoundingClientRect();
      const x = box.right - 24;
      return [2, 60, 110].every((y) =>
        document.elementsFromPoint(x, y).some((node) => entry.contains(node)),
      );
    });
    expect(isPainted).toBe(true);
    const header = page.getByRole("banner").getByRole("link").first();
    await header.click({ trial: true });
  },
);
