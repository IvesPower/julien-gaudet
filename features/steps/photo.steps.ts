import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { Given, Then, When } from "./fixtures";

type PhotoEntry = { id: string };

function photoIds(): string[] {
  const entries: PhotoEntry[] = JSON.parse(
    readFileSync(join(process.cwd(), "content", "photos.json"), "utf8"),
  );
  return entries.map((entry) => entry.id);
}

function secondPhotoId(): string {
  const id = photoIds()[1];
  if (!id) throw new Error("photos.json lacks a second photo");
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

Then(
  "the shown photo's caption contains {string}",
  async ({ page }, text: string) => {
    await expect(shownFigure(page).locator("figcaption")).toContainText(text);
  },
);

Then(
  "the shown photo's caption is at least {int} pixels wide",
  async ({ page }, width: number) => {
    await desktopLayout(page);
    const box = await shownFigure(page).locator("figcaption").boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(width);
  },
);

Then("the caption and the controls do not overlap", async ({ page }) => {
  const caption = await shownFigure(page).locator("figcaption").boundingBox();
  const controls = await page
    .getByRole("button", { name: "Lecture automatique" })
    .locator("..")
    .boundingBox();
  if (!caption || !controls) throw new Error("no caption or no controls");
  expect(
    caption.x + caption.width <= controls.x ||
      caption.y + caption.height <= controls.y,
  ).toBe(true);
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

/** Room left at an end of the rail: the 0.84 scale, the border, a scrollbar. */
const END_GAP_MAX = 24;

/**
 * The gap (px) between one end of the rail and the thumbnail at that end, on
 * the axis the rail scrolls: horizontal for the phone's strip.
 */
async function endGap(page: Page, end: "start" | "end") {
  const nav = rail(page);
  const links = nav.getByRole("link");
  const [r, l] = await Promise.all([
    nav.boundingBox(),
    (end === "start" ? links.first() : links.last()).boundingBox(),
  ]);
  if (!r || !l) return Infinity;
  const horizontal = r.width > r.height;
  const [railFrom, railSize, linkFrom, linkSize] = horizontal
    ? [r.x, r.width, l.x, l.width]
    : [r.y, r.height, l.y, l.height];
  return Math.round(
    end === "start"
      ? linkFrom - railFrom
      : railFrom + railSize - (linkFrom + linkSize),
  );
}

/** Polls: the rail scrolls smoothly to the thumbnail. */
async function expectNoSpaceAt(page: Page, end: "start" | "end") {
  await desktopLayout(page);
  await expect
    .poll(async () => {
      const gap = await endGap(page, end);
      return gap >= 0 && gap <= END_GAP_MAX ? "no empty space" : gap;
    })
    .toBe("no empty space");
}

Then(
  "the first thumbnail starts at the start of the rail",
  async ({ page }) => {
    await expectNoSpaceAt(page, "start");
  },
);

Then("the last thumbnail ends at the end of the rail", async ({ page }) => {
  await expectNoSpaceAt(page, "end");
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
    // Let the shown photo load (slow to optimise on a cold CI); the hidden
    // ones must not follow.
    await expect(shownFigure(page).locator("img")).toHaveJSProperty(
      "complete",
      true,
      { timeout: 20_000 },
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

let railTopAfterWheel = 0;

const railTop = (page: Page) => rail(page).evaluate((nav) => nav.scrollTop);

When("I turn the wheel down once over the rail", async ({ page }) => {
  await desktopLayout(page);
  const before = await railTop(page);
  const centre = await railCentre(page);
  await page.mouse.move(centre.x, centre.y);
  await page.mouse.wheel(0, 240);
  await expect.poll(() => railTop(page)).not.toBe(before);
  // Let the native scroll settle before measuring where it stopped.
  await expect
    .poll(async () => {
      const a = await railTop(page);
      await page.waitForTimeout(150);
      return (await railTop(page)) === a;
    })
    .toBe(true);
  railTopAfterWheel = await railTop(page);
});

Then("the rail has scrolled", async ({ page }) => {
  expect(railTopAfterWheel).toBeGreaterThan(0);
  expect(await railTop(page)).toBe(railTopAfterWheel);
});

Then("the rail has not jumped back", async ({ page }) => {
  await page.waitForTimeout(300);
  expect(await railTop(page)).toBe(railTopAfterWheel);
});

Given("the clock is under test control", async ({ page }) => {
  await page.clock.install();
});

// An installed clock still flows with real time: a slow runner then adds
// its own delays to "N seconds pass". Paused, the page's time moves only
// when a step says so.
When("the clock stops", async ({ page }) => {
  // pauseAt() cannot go back in time: stop a moment ahead of the page.
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 1000);
});

When("{int} seconds pass", async ({ page }, seconds: number) => {
  await page.clock.runFor(seconds * 1000);
});

Then("the URL has no photo anchor", async ({ page }) => {
  expect(new URL(page.url()).hash).toBe("");
});

Then("the button {string} is pressed", async ({ page }, name: string) => {
  await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

Then("the button {string} is not pressed", async ({ page }, name: string) => {
  await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

When("I hover the shown photo", async ({ page }) => {
  await desktopLayout(page);
  // Not locator.hover(): it waits for animation frames, which the test
  // clock holds.
  const box = await shownFigure(page).locator("img").boundingBox();
  if (!box) throw new Error("The shown photo is not visible");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
});

When(
  "the tab is hidden for {int} seconds then shown again",
  async ({ page }, seconds: number) => {
    const setHidden = (hidden: boolean) =>
      page.evaluate((value) => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          get: () => value,
        });
        Object.defineProperty(document, "visibilityState", {
          configurable: true,
          get: () => (value ? "hidden" : "visible"),
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
    await setHidden(true);
    await page.clock.runFor(seconds * 1000);
    await setHidden(false);
  },
);

When("I watch the rail scroll", async ({ page }) => {
  // Record the rail's scroll requests from before the pick. Headless Chrome
  // may render a smooth scroll in one step after a real click, so the test
  // checks what the page asks for, not the frames it gets.
  await rail(page).evaluate((nav) => {
    const calls: string[] = [];
    (window as Window & { railScrolls?: string[] }).railScrolls = calls;
    const scrollTo = nav.scrollTo.bind(nav);
    Reflect.set(nav, "scrollTo", (options: ScrollToOptions) => {
      calls.push(options.behavior ?? "auto");
      scrollTo(options);
    });
  });
});

Then("the rail scrolls smoothly, uninterrupted", async ({ page }) => {
  // One smooth scroll, and no instant one cutting it short afterwards.
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as Window & { railScrolls?: string[] }).railScrolls,
      ),
    )
    .toContain("smooth");
  await page.waitForTimeout(600);
  const calls = await page.evaluate(
    () => (window as Window & { railScrolls?: string[] }).railScrolls ?? [],
  );
  expect(calls.slice(calls.indexOf("smooth") + 1)).not.toContain("instant");
});

When("I focus the selected thumbnail", async ({ page }) => {
  await expect(page.locator("[data-enhanced]")).toHaveCount(1);
  await rail(page).locator('a[aria-current="true"]').focus();
});

Then("the focused element is the selected thumbnail", async ({ page }) => {
  await expect(rail(page).locator('a[aria-current="true"]')).toBeFocused();
});

/** The id of the thumbnail at `position` (from 1) in the rail's order. */
async function idAtPosition(page: Page, position: number): Promise<string> {
  await desktopLayout(page);
  const href = await rail(page)
    .getByRole("link")
    .nth(position - 1)
    .getAttribute("href");
  if (!href) throw new Error(`No thumbnail at position ${position}`);
  return decodeURIComponent(href.slice(1));
}

async function shownId(page: Page): Promise<string> {
  await desktopLayout(page);
  await expect(shownFigure(page)).toHaveCount(1);
  const id = await shownFigure(page).getAttribute("id");
  if (!id) throw new Error("The shown photo has no id");
  return id;
}

let notedId = "";

When("I note the shown photo", async ({ page }) => {
  notedId = await shownId(page);
});

When("I reload the page", async ({ page }) => {
  await page.reload();
});

Then("the shown photo is the noted one", async ({ page }) => {
  await expectShown(page, notedId);
});

Then("the shown photo is not the noted one", async ({ page }) => {
  await desktopLayout(page);
  await expect(shownFigure(page)).toHaveCount(1);
  await expect(shownFigure(page)).not.toHaveAttribute("id", notedId);
});

Then(
  "the shown photo is the one at position {int} in the rail",
  async ({ page }, position: number) => {
    await expectShown(page, await idAtPosition(page, position));
  },
);

When(
  "I pick the thumbnail at position {int}",
  async ({ page }, position: number) => {
    await desktopLayout(page);
    await rail(page)
      .getByRole("link")
      .nth(position - 1)
      .click();
  },
);

Then("the URL hash names the shown photo", async ({ page }) => {
  const id = await shownId(page);
  await expect.poll(() => new URL(page.url()).hash).toBe(`#${id}`);
});

/** The loading indicators on screen (the frame's, or the shown photo's). */
const visibleLoader = (page: Page) => page.locator("main output:visible");

/** Scripting stays enabled, but the page never hydrates. */
async function openWithoutScripts(page: Page, path: string) {
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await page.goto(path, { waitUntil: "domcontentloaded" });
}

When(
  "I open {string} with its scripts blocked",
  async ({ page }, path: string) => {
    await openWithoutScripts(page, path);
  },
);

When(
  "I open the second photo's anchor with the page's scripts blocked",
  async ({ page }) => {
    await openWithoutScripts(page, `/fr/photo#${secondPhotoId()}`);
  },
);

/** The ids of the photos requested in full size, not as thumbnails, in order. */
function requestedPhotos(page: Page) {
  return page.evaluate(() => {
    const ids = performance.getEntriesByType("resource").flatMap(({ name }) => {
      const { searchParams } = new URL(name);
      const file = /^\/photos\/(.+)\.jpg$/.exec(searchParams.get("url") ?? "");
      return file?.[1] && Number(searchParams.get("w")) >= 640 ? [file[1]] : [];
    });
    return [...new Set(ids)];
  });
}

Then("a single full-size photo has been requested", async ({ page }) => {
  await expect
    .poll(async () => (await requestedPhotos(page)).length, { timeout: 15_000 })
    .toBe(1);
});

Then(
  "the first full-size photo requested is the second one",
  async ({ page }) => {
    expect((await requestedPhotos(page))[0]).toBe(secondPhotoId());
  },
);

Then(
  "the first full-size photo requested is the shown one",
  async ({ page }) => {
    const shown = await shownFigure(page).getAttribute("id");
    expect((await requestedPhotos(page))[0]).toBe(shown);
  },
);

Then(
  "the rail of {string} has the same place before and after the scripts run",
  async ({ page }, path: string) => {
    await openWithoutScripts(page, path);
    await page.evaluate(() => document.fonts.ready);
    const before = await rail(page).boundingBox();
    await page.unrouteAll();
    await page.reload();
    await desktopLayout(page);
    await page.evaluate(() => document.fonts.ready);
    expect(await rail(page).boundingBox()).toEqual(before);
  },
);

Then("no photo is visible", async ({ page }) => {
  await expect(page.locator("main figure:visible")).toHaveCount(0);
});

Then("the loading indicator is visible", async ({ page }) => {
  await expect(visibleLoader(page)).toHaveCount(1);
});

When("the loading indicator disappears", async ({ page }) => {
  await desktopLayout(page);
  // The shown photo carries its own indicator; once loaded, none is left.
  await expect(shownFigure(page).locator("output")).toHaveCount(1);
  await expect(visibleLoader(page)).toHaveCount(0, { timeout: 15_000 });
});

Then("the shown photo is loaded", async ({ page }) => {
  await expect
    .poll(() =>
      shownFigure(page)
        .locator("img")
        .evaluate(
          (image) =>
            image instanceof HTMLImageElement &&
            image.complete &&
            image.naturalWidth > 0,
        ),
    )
    .toBe(true);
});

Then("the next photo in the rail has been requested", async ({ page }) => {
  const next = await idAtPosition(page, 2);
  // A full-size request (at least 640 px wide), not the rail's thumbnail.
  const fragment = `url=%2Fphotos%2F${encodeURIComponent(next)}.jpg&w=`;
  await expect
    .poll(() =>
      page.evaluate(
        (wanted) =>
          performance.getEntriesByType("resource").some((entry) => {
            const at = entry.name.indexOf(wanted);
            return (
              at >= 0 &&
              Number.parseInt(entry.name.slice(at + wanted.length), 10) >= 640
            );
          }),
        fragment,
      ),
    )
    .toBe(true);
});

type PhotoSize = { id: string; width: number; height: number };

Then(
  "without JavaScript at {int} pixels {string} stacks photos that fit and keep their ratio",
  async ({ browser }, width: number, path: string) => {
    const sizes: PhotoSize[] = JSON.parse(
      readFileSync(join(process.cwd(), "content", "photos.json"), "utf8"),
    );
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width, height: 844 },
    });
    const page = await context.newPage();
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const portrait = sizes.find((p) => p.height > p.width);
    const landscape = sizes.find((p) => p.width > p.height);
    for (const photo of [sizes[0], portrait, landscape]) {
      if (!photo) throw new Error("photos.json lacks a portrait or landscape");
      const image = page.locator(`figure[id="${photo.id}"] img`);
      // oxlint-disable-next-line no-await-in-loop -- three photos, in order.
      await image.scrollIntoViewIfNeeded();
      // oxlint-disable-next-line no-await-in-loop -- see above.
      const box = await image.boundingBox();
      if (!box) throw new Error(`${photo.id} is not visible`);
      expect(box.width).toBeLessThanOrEqual(width);
      expect(
        Math.abs(box.width / box.height - photo.width / photo.height),
      ).toBeLessThan(0.01);
    }
    await context.close();
  },
);

Then("one photo is shown", async ({ page }) => {
  await desktopLayout(page);
  await expect(shownFigure(page)).toHaveCount(1);
});

Then("the rail is a horizontal strip under the caption", async ({ page }) => {
  await desktopLayout(page);
  const nav = rail(page);
  await expect(nav).toBeVisible();
  const [strip, caption] = await Promise.all([
    nav.boundingBox(),
    shownFigure(page).locator("figcaption").boundingBox(),
  ]);
  if (!strip || !caption) throw new Error("The strip or caption is missing");
  expect(strip.width).toBeGreaterThan(strip.height);
  expect(strip.y).toBeGreaterThanOrEqual(caption.y + caption.height - 1);
  const scrolls = await nav.evaluate((n) => n.scrollWidth > n.clientWidth);
  expect(scrolls).toBe(true);
});

Then("the controls are under the strip", async ({ page }) => {
  const [strip, random] = await Promise.all([
    rail(page).boundingBox(),
    page
      .getByRole("button", { name: /^(Photo au hasard|Random photo)$/ })
      .boundingBox(),
  ]);
  if (!strip || !random) throw new Error("The strip or controls are missing");
  expect(random.y).toBeGreaterThanOrEqual(strip.y + strip.height - 1);
});

When("I swipe the photo to the left", async ({ page }) => {
  await desktopLayout(page);
  const image = shownFigure(page).locator("img");
  const box = await image.boundingBox();
  if (!box) throw new Error("The shown photo is not visible");
  const y = box.y + box.height / 2;
  const start = box.x + box.width * 0.8;
  const touch = { pointerType: "touch", pointerId: 7, isPrimary: true };
  await image.dispatchEvent("pointerdown", {
    ...touch,
    clientX: start,
    clientY: y,
  });
  await image.dispatchEvent("pointermove", {
    ...touch,
    clientX: start - 60,
    clientY: y,
  });
  await image.dispatchEvent("pointerup", {
    ...touch,
    clientX: start - 120,
    clientY: y,
  });
});

Given("full-size photos fail to load", async ({ page }) => {
  // Gallery requests at a photo width (≥ 640 px); thumbnails still load.
  await page.route(/\/_next\/image\?url=%2Fphotos%2F.*&w=(\d+)/, (route) => {
    const width = Number(new URL(route.request().url()).searchParams.get("w"));
    return width >= 640 ? route.abort() : route.continue();
  });
});

When(
  "{int} wheel events reach the rail at once",
  async ({ page }, times: number) => {
    await desktopLayout(page);
    // Dispatched in one go, so the count does not depend on the machine's
    // speed (a slow CI spaces real wheel turns out).
    await rail(page).evaluate((nav, count) => {
      const line = document.querySelector(
        "main [aria-hidden='true'] > div",
      )?.parentElement;
      const counter = { added: 0 };
      (window as Window & { lineRestarts?: { added: number } }).lineRestarts =
        counter;
      if (line) {
        new MutationObserver((records) => {
          for (const record of records) {
            counter.added += record.addedNodes.length;
          }
        }).observe(line, { childList: true });
      }
      for (let i = 0; i < count; i += 1) {
        nav.dispatchEvent(new WheelEvent("wheel", { deltaY: 30 }));
      }
    }, times);
    await page.waitForTimeout(500);
  },
);

Then(
  "the time line restarted at most {int} times",
  async ({ page }, most: number) => {
    const added = await page.evaluate(
      () =>
        (window as Window & { lineRestarts?: { added: number } }).lineRestarts
          ?.added ?? -1,
    );
    expect(added).toBeGreaterThanOrEqual(0);
    expect(added).toBeLessThanOrEqual(most);
  },
);

Then(
  "the focused element is the thumbnail at position {int}",
  async ({ page }, position: number) => {
    await expect(
      rail(page)
        .getByRole("link")
        .nth(position - 1),
    ).toBeFocused();
  },
);

Given("full-size photos never finish loading", async ({ page }) => {
  // Gallery requests at a photo width (≥ 640 px) are held; thumbnails load.
  await page.route(/\/_next\/image\?url=%2Fphotos%2F.*&w=(\d+)/, (route) => {
    const width = Number(new URL(route.request().url()).searchParams.get("w"));
    return width >= 640 ? undefined : route.continue();
  });
});

When(
  "I open {string} without waiting for its photo",
  async ({ page }, path: string) => {
    // The first photo is fetched from the HTML: the page's "load" waits for it.
    await page.goto(path, { waitUntil: "domcontentloaded" });
  },
);

/** The loading indicator of the shown photo. */
const photoLoader = (page: Page) => shownFigure(page).locator("output");

Then(
  "the loading indicator is inside the shown photo, centred on it",
  async ({ page }) => {
    await desktopLayout(page);
    await expect(photoLoader(page)).toBeVisible();
    const [spinner, stage] = await Promise.all([
      photoLoader(page).locator("span").first().boundingBox(),
      shownFigure(page).locator("img").boundingBox(),
    ]);
    if (!spinner || !stage) throw new Error("No spinner or photo box");
    expect(
      Math.abs(spinner.x + spinner.width / 2 - (stage.x + stage.width / 2)),
    ).toBeLessThanOrEqual(2);
    expect(
      Math.abs(spinner.y + spinner.height / 2 - (stage.y + stage.height / 2)),
    ).toBeLessThanOrEqual(2);
  },
);

Then(
  "the loading indicator shows only after a short delay",
  async ({ page }) => {
    const delay = await photoLoader(page).evaluate(
      (element) => getComputedStyle(element).animationDelay,
    );
    expect(Number.parseFloat(delay)).toBeGreaterThanOrEqual(0.15);
  },
);

Then(
  "the icon of the button {string} is centred",
  async ({ page }, name: string) => {
    await desktopLayout(page);
    const button = page.getByRole("button", { name, exact: true });
    const [outer, icon] = await Promise.all([
      button.boundingBox(),
      button.locator("svg").boundingBox(),
    ]);
    if (!outer || !icon) throw new Error(`No box for ${name}`);
    expect(
      Math.abs(icon.x + icon.width / 2 - (outer.x + outer.width / 2)),
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(icon.y + icon.height / 2 - (outer.y + outer.height / 2)),
    ).toBeLessThanOrEqual(1);
  },
);

const fullPage = (page: Page) => page.locator("dialog[open]");

/** Waits for the full-page image (a large photo is slow to optimise on CI). */
async function fullPagePhotoArrived(page: Page) {
  await expect
    .poll(
      () =>
        fullPage(page)
          .locator("img")
          .evaluate(
            (image) =>
              image instanceof HTMLImageElement &&
              image.complete &&
              image.naturalWidth > 0,
          ),
      { timeout: 20_000 },
    )
    .toBe(true);
}

When("I click the shown photo", async ({ page }) => {
  await desktopLayout(page);
  await shownFigure(page).locator("img").click();
});

Then("the full page is open", async ({ page }) => {
  await expect(fullPage(page)).toHaveCount(1);
});

Then("the full page is closed", async ({ page }) => {
  await expect(fullPage(page)).toHaveCount(0);
});

Then("the full page shows the noted photo", async ({ page }) => {
  await expect(fullPage(page)).toHaveCount(1);
  await expect(fullPage(page).locator("img")).toHaveAttribute(
    "srcset",
    new RegExp(`%2Fphotos%2F${encodeURIComponent(notedId)}\\.jpg`),
  );
});

const rootOverflow = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).overflow);

Then("the page behind does not scroll", async ({ page }) => {
  await expect.poll(() => rootOverflow(page)).toBe("hidden");
});

Then("the page behind scrolls again", async ({ page }) => {
  await expect.poll(() => rootOverflow(page)).not.toBe("hidden");
});

When("I click beside the full-page photo", async ({ page }) => {
  const box = await fullPage(page).boundingBox();
  if (!box) throw new Error("The full page is not open");
  await page.mouse.click(box.x + 5, box.y + 5);
});

When("I hover the full-page photo", async ({ page }) => {
  // Not locator.hover(): it waits for animation frames (test clock).
  const box = await fullPage(page).locator("img").boundingBox();
  if (!box) throw new Error("The full-page photo is not visible");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
});

When("I tap the shown photo", async ({ page }) => {
  await desktopLayout(page);
  const image = shownFigure(page).locator("img");
  const box = await image.boundingBox();
  if (!box) throw new Error("The shown photo is not visible");
  const at = {
    clientX: box.x + box.width / 2,
    clientY: box.y + box.height / 2,
  };
  const touch = { pointerType: "touch", pointerId: 9, isPrimary: true, ...at };
  await image.dispatchEvent("pointerdown", touch);
  await image.dispatchEvent("pointerup", touch);
  await image.dispatchEvent("click", at);
});

When("I swipe the full-page photo down", async ({ page }) => {
  const image = fullPage(page).locator("img");
  const box = await image.boundingBox();
  if (!box) throw new Error("The full-page photo is not visible");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 3;
  const touch = { pointerType: "touch", pointerId: 11, isPrimary: true };
  await image.dispatchEvent("pointerdown", {
    ...touch,
    clientX: x,
    clientY: y,
  });
  await image.dispatchEvent("pointermove", {
    ...touch,
    clientX: x,
    clientY: y + 70,
  });
  await image.dispatchEvent("pointerup", {
    ...touch,
    clientX: x,
    clientY: y + 140,
  });
});

Then("the full-page photo fits above its controls", async ({ page }) => {
  const image = fullPage(page).locator("img");
  await fullPagePhotoArrived(page);
  const [photo, bar, viewport] = await Promise.all([
    image.boundingBox(),
    fullPage(page)
      .getByRole("button", { name: /^(Photo suivante|Next photo)$/ })
      .boundingBox(),
    Promise.resolve(page.viewportSize()),
  ]);
  if (!photo || !bar || !viewport) throw new Error("No box");
  expect(photo.x).toBeGreaterThanOrEqual(0);
  expect(photo.x + photo.width).toBeLessThanOrEqual(viewport.width);
  expect(photo.y).toBeGreaterThanOrEqual(0);
  expect(photo.y + photo.height).toBeLessThanOrEqual(bar.y);
});

Then("the full-page counter holds on one line", async ({ page }) => {
  const counter = fullPage(page).getByText(/^\d{2} \/ \d{2}$/);
  const height = await counter.evaluate((element) => {
    const style = getComputedStyle(element);
    return (
      element.getBoundingClientRect().height /
      Number.parseFloat(style.lineHeight)
    );
  });
  expect(height).toBeLessThan(1.5);
});

When("I double-click the shown photo", async ({ page }) => {
  await desktopLayout(page);
  await shownFigure(page).locator("img").dblclick();
});

Then(
  "the full page leaves only pinch-zoom to the browser",
  async ({ page }) => {
    // A real finger's vertical pan would otherwise be taken by the browser
    // (pointercancel), and the swipe down would never close.
    await expect(fullPage(page)).toHaveCSS("touch-action", "pinch-zoom");
  },
);

Then("the full-page photo stays below the close button", async ({ page }) => {
  const image = fullPage(page).locator("img");
  await fullPagePhotoArrived(page);
  const [photo, close] = await Promise.all([
    image.boundingBox(),
    fullPage(page)
      .getByRole("button", {
        name: /^(Fermer la pleine page|Close full page)$/,
      })
      .boundingBox(),
  ]);
  if (!photo || !close) throw new Error("No box");
  expect(photo.y).toBeGreaterThanOrEqual(close.y + close.height);
});

When("the page still believes the mouse is on its photo", async ({ page }) => {
  // Safari sends no new pointer event when the dialog opens under a still
  // cursor: the page keeps the hover it saw on its photo before the click.
  await shownFigure(page)
    .locator("img")
    .dispatchEvent("pointerover", { pointerType: "mouse", bubbles: true });
});

When("I open the full page with its button", async ({ page }) => {
  await desktopLayout(page);
  await page
    .getByRole("button", { name: /^(Voir en pleine page|View full page)$/ })
    .click();
  await expect(fullPage(page)).toHaveCount(1);
});

/** The full page's photo for the shown photo (one image per photo). */
const fullPagePhoto = (page: Page) => fullPage(page).locator("img");

When("the full-page photo has arrived", async ({ page }) => {
  await fullPagePhotoArrived(page);
  await expect(fullPage(page).locator("output:visible")).toHaveCount(0);
});

When("full-size photos now never finish loading", async ({ page }) => {
  await page.route(/\/_next\/image\?url=%2Fphotos%2F.*&w=(\d+)/, (route) => {
    const width = Number(new URL(route.request().url()).searchParams.get("w"));
    return width >= 640 ? undefined : route.continue();
  });
});

Then("the full page shows its loader and no photo yet", async ({ page }) => {
  await expect(fullPage(page).locator("output:visible")).toHaveCount(1, {
    timeout: 2_000,
  });
  // The photo being loaded is invisible: no previous photo stays on show.
  await expect(fullPagePhoto(page)).toHaveCSS("opacity", "0");
});

Then(
  "the full page is loading the photo at position {int} in the rail",
  async ({ page }, position: number) => {
    const id = await idAtPosition(page, position);
    await expect(fullPagePhoto(page)).toHaveAttribute(
      "srcset",
      new RegExp(`%2Fphotos%2F${encodeURIComponent(id)}\\.jpg`),
    );
  },
);

Then(
  "the photo at position {int} in the rail has been requested at full-page size",
  async ({ page }, position: number) => {
    const id = await idAtPosition(page, position);
    const viewport = page.viewportSize();
    if (!viewport) throw new Error("No viewport");
    const fragment = `url=%2Fphotos%2F${encodeURIComponent(id)}.jpg&w=`;
    // At least as wide as the window: the full page's size, not the page's.
    // Listed once received: a cold CI may take long to resize the photo.
    await expect
      .poll(
        () =>
          page.evaluate(
            ({ wanted, width }) =>
              performance.getEntriesByType("resource").some((entry) => {
                const at = entry.name.indexOf(wanted);
                return (
                  at >= 0 &&
                  Number.parseInt(entry.name.slice(at + wanted.length), 10) >=
                    width
                );
              }),
            { wanted: fragment, width: viewport.width },
          ),
        { timeout: 20_000 },
      )
      .toBe(true);
  },
);

/** The full page's time line: the only decorative box holding another. */
const fullPageLine = (page: Page) =>
  fullPage(page).locator('[aria-hidden="true"]:has(> div)');

Then(
  "the full page shows its time line at the bottom of the screen",
  async ({ page }) => {
    await expect(fullPageLine(page)).toBeVisible();
    const box = await fullPageLine(page).boundingBox();
    const viewport = page.viewportSize();
    if (!box || !viewport) throw new Error("No box");
    expect(box.x).toBe(0);
    expect(box.width).toBe(viewport.width);
    expect(box.height).toBeGreaterThanOrEqual(4);
    expect(Math.abs(box.y + box.height - viewport.height)).toBeLessThanOrEqual(
      1,
    );
  },
);

When(
  "I click the button {string} in the full page",
  async ({ page }, name: string) => {
    await fullPage(page).getByRole("button", { name, exact: true }).click();
  },
);

Then("the full page has no time line", async ({ page }) => {
  await expect(fullPage(page)).toHaveCount(1);
  await expect(fullPageLine(page)).toHaveCount(0);
});

When("the mouse leaves the photo", async ({ page }) => {
  // To the window's corner: a mouse left on the photo would hold the
  // slideshow.
  await page.mouse.move(2, 2);
});

Then(
  "the button {string} is pressed in the full page",
  async ({ page }, name: string) => {
    await expect(
      fullPage(page).getByRole("button", { name, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  },
);

Then("no time line is visible", async ({ page }) => {
  // The page's line and the full page's, both inside <main>.
  await expect(
    page
      .locator('main [aria-hidden="true"]:has(> div)')
      .filter({ visible: true }),
  ).toHaveCount(0);
});

Then(
  "the photos have a preview without a blur filter",
  async ({ request, page }) => {
    // The served page: a photo drops its preview once it has arrived.
    const html = await (await request.get(page.url())).text();
    expect(html).toContain("url(&quot;data:image/webp;base64,");
    // An SVG blur per photo froze the first display of the page.
    expect(html).not.toContain("feGaussianBlur");
  },
);
