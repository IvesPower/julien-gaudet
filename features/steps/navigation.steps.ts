import { expect, type Locator, type Page } from "@playwright/test";
import { headerContrasts } from "./contrast";
import { Given, Then, When } from "./fixtures";

Then(
  "the link {string} is marked as the current page",
  async ({ page }, name: string) => {
    await expect(
      page
        .getByRole("link", { name, exact: true })
        .filter({ visible: true })
        .first(),
    ).toHaveAttribute("aria-current", "page");
  },
);

const RUST = "rgb(148, 56, 12)";
const WHITE = "rgb(255, 255, 255)";
const TINT = "rgba(148, 56, 12, 0.12)";

const barLink = (page: Page, name: string) =>
  page.locator("[data-nav-track]").getByRole("link", { name, exact: true });

const pill = (page: Page) => page.locator("[data-nav-pill]");

/** Middle of an element of the bar, in window coordinates. */
async function middle(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error("The element is not laid out");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

Then(
  "the current section {string} has a rust tint and no underline",
  async ({ page }, name: string) => {
    const current = page
      .getByRole("link", { name, exact: true })
      .and(page.locator('a[aria-current="page"]'))
      .filter({ visible: true });
    await expect(current).toHaveCSS("background-color", TINT);
    await expect(current).toHaveCSS("box-shadow", "none");
  },
);

Then(
  "without JavaScript {string} fills the current section {string}",
  async ({ browser }, path: string, name: string) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(path);
    await expect(barLink(page, name)).toHaveCSS("background-color", RUST);
    await expect(barLink(page, name)).toHaveCSS("color", WHITE);
    await expect(pill(page)).toBeHidden();
    await context.close();
  },
);

Then("the pill is under {string}", async ({ page }, name: string) => {
  await expect(pill(page)).toHaveCSS("opacity", "1");
  // The pill is alone: the link has no background of its own.
  await expect(barLink(page, name)).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await expect(barLink(page, name)).toHaveCSS("color", WHITE);
  await expect
    .poll(async () => {
      const [a, b] = await Promise.all([
        pill(page).boundingBox(),
        barLink(page, name).boundingBox(),
      ]);
      if (!a || !b) return Infinity;
      return Math.max(
        Math.abs(a.x - b.x),
        Math.abs(a.x + a.width - b.x - b.width),
        Math.abs(a.y - b.y),
      );
    })
    .toBeLessThan(1);
});

Given("I watch the rust behind the current section", async ({ page }) => {
  await page.addInitScript(() => {
    let lowest = 1;
    const watch = () => {
      const link = document.querySelector(
        '[data-nav-track] a[aria-current="page"]',
      );
      const node = document.querySelector("[data-nav-pill]");
      if (link && node) {
        const channels =
          getComputedStyle(link).backgroundColor.match(/[\d.]+/g) ?? [];
        const own = Number(channels[3] ?? 1);
        const over = Number(getComputedStyle(node).opacity);
        lowest = Math.min(lowest, 1 - (1 - own) * (1 - over));
        document.documentElement.dataset.lowestRust = String(lowest);
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
});

Then("the rust never faded", async ({ page }) => {
  const lowest = await page.locator("html").getAttribute("data-lowest-rust");
  expect(Number(lowest)).toBeGreaterThan(0.95);
});

Then("the bar has no pill", async ({ page }) => {
  await expect(page.locator("[data-nav-track][data-pill-ready]")).toHaveCount(
    1,
  );
  await expect(pill(page)).toHaveCSS("opacity", "0");
});

When(
  "I choose the section {string} in the bar",
  async ({ page }, name: string) => {
    await barLink(page, name).click();
  },
);

When("I go back", async ({ page }) => {
  await page.goBack();
});

When("I watch the pill", async ({ page }) => {
  await expect(page.locator("[data-nav-track][data-pill-ready]")).toHaveCount(
    1,
  );
  await pill(page).evaluate((node) => {
    const seen = new Set<number>();
    const watch = () => {
      seen.add(Math.round(node.getBoundingClientRect().left));
      node.dataset.seen = String(seen.size);
      requestAnimationFrame(watch);
    };
    watch();
  });
});

Then(
  "choosing {string} slides the pill without the page's help",
  async ({ page }, name: string) => {
    // Once it has faded in, which is an animation too.
    await expect(pill(page)).toHaveCSS("opacity", "1");
    // The browser runs an animation of `transform` alone apart from the page:
    // the page being replaced does not stop it.
    const animated = await barLink(page, name).evaluate((link: HTMLElement) => {
      link.click();
      const node = document.querySelector("[data-nav-pill]");
      return node?.getAnimations().map((animation) => {
        const { effect } = animation;
        const frames =
          effect instanceof KeyframeEffect ? effect.getKeyframes() : [];
        const common = new Set([
          "offset",
          "computedOffset",
          "easing",
          "composite",
        ]);
        return [...new Set(frames.flatMap((frame) => Object.keys(frame)))]
          .filter((key) => !common.has(key))
          .join();
      });
    });
    expect(animated).toEqual(["transform"]);
    await page.waitForURL("**/fr/photo");
  },
);

Then("the pill slid there", async ({ page }) => {
  const seen = Number(await pill(page).getAttribute("data-seen"));
  expect(seen).toBeGreaterThan(5);
});

Then("the pill did not slide", async ({ page }) => {
  await expect(pill(page)).toHaveAttribute("data-seen", "2");
});

When(
  "I drag the pill over {string} without releasing it",
  async ({ page }, name: string) => {
    await expect(pill(page)).toHaveCSS("opacity", "1");
    const from = await middle(pill(page));
    const to = await middle(barLink(page, name));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 10 });
  },
);

When(
  "I drag the pill {int} pixels past {string}",
  async ({ page }, distance: number, name: string) => {
    await expect(pill(page)).toHaveCSS("opacity", "1");
    const from = await middle(pill(page));
    const to = await middle(barLink(page, name));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x + distance, to.y, { steps: 10 });
  },
);

When("I release the pill", async ({ page }) => {
  // A pause: the pill is put down, not thrown.
  await page.waitForTimeout(150);
  await page.mouse.up();
});

Then("the link {string} is visible", async ({ page }, name: string) => {
  await expect(
    page.getByRole("link", { name, exact: true }).filter({ visible: true }),
  ).not.toHaveCount(0);
});

Then("the link {string} is not visible", async ({ page }, name: string) => {
  await expect(
    page.getByRole("link", { name, exact: true }).filter({ visible: true }),
  ).toHaveCount(0);
});

When("I focus the button {string}", async ({ page }, name: string) => {
  await page.getByRole("button", { name, exact: true }).focus();
});

Then(
  "the focused element is the button {string}",
  async ({ page }, name: string) => {
    await expect(page.getByRole("button", { name, exact: true })).toBeFocused();
  },
);

Then("the page does not scroll horizontally", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

Then(
  "the element {string} starts below the header",
  async ({ page }, selector: string) => {
    const bar = page.locator("header nav").first();
    // An element with display: contents (a session in the talks panel) has
    // no box: measure the first thing it renders.
    const element = page.locator(selector);
    const boxless = await element.evaluate(
      (node) => getComputedStyle(node).display === "contents",
    );
    const target = boxless ? element.locator("> :visible").first() : element;
    await expect(target).toBeInViewport();
    const barBox = await bar.boundingBox();
    const targetBox = await target.boundingBox();
    expect(barBox).not.toBeNull();
    expect(targetBox).not.toBeNull();
    if (barBox && targetBox) {
      expect(targetBox.y).toBeGreaterThanOrEqual(barBox.y + barBox.height);
    }
  },
);

Then("the footer has the link {string}", async ({ page }, name: string) => {
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name, exact: true }),
  ).toBeVisible();
});

Then(
  "the footer shows the copyright for the current year",
  async ({ page }) => {
    await expect(page.getByRole("contentinfo")).toContainText(
      `© ${new Date().getFullYear()} Julien Gaudet`,
    );
  },
);

When(
  /^(the page|a rust band|black) is behind the header$/,
  async ({ page }, background: string) => {
    await expect(pill(page)).toHaveAttribute("data-shown", "");
    if (background === "the page") return;
    // As wide as the screen, so that every text is over it at once.
    await page.evaluate(
      (color) => {
        const band = document.createElement("div");
        band.style.cssText = `position: fixed; inset: 0; z-index: 20; background: ${color}`;
        document.body.append(band);
      },
      background === "black" ? "black" : "var(--color-accent)",
    );
  },
);

When(
  "I hover the section {string} in the bar",
  async ({ page }, name: string) => {
    await barLink(page, name).hover();
  },
);

Then(
  "every text of the header has a contrast of at least {float}",
  async ({ page }, minimum: number) => {
    const texts = await headerContrasts(page);
    expect(texts.length).toBeGreaterThan(3);
    expect(texts.filter(({ contrast }) => contrast < minimum)).toEqual([]);
  },
);

Then("the main navigation blurs what is behind it", async ({ page }) => {
  const filter = await page
    .locator("header nav")
    .first()
    .evaluate((nav) => getComputedStyle(nav).backdropFilter);
  expect(filter).toContain("blur(");
});

Given(
  "the viewport is {int} by {int} pixels",
  async ({ page }, width: number, height: number) => {
    await page.setViewportSize({ width, height });
  },
);

When("I click the button {string}", async ({ page }, name: string) => {
  await page.getByRole("button", { name, exact: true }).click();
});

When(
  "I click the link {string} in the phone menu",
  async ({ page }, name: string) => {
    const before = page.url();
    await page
      .locator("nav[popover]")
      .getByRole("link", { name, exact: true })
      .click();
    await page.waitForURL((url) => url.href !== before);
  },
);

Then("the phone menu fits in the screen", async ({ page }) => {
  const overflow = await page
    .locator("nav[popover]")
    .evaluate(
      (menu) => menu.getBoundingClientRect().bottom - window.innerHeight,
    );
  expect(overflow).toBeLessThanOrEqual(0);
});

Then(
  "the navigation {string} has the site's scrollbar",
  async ({ page }, name: string) => {
    const nav = page.getByRole("navigation", { name, exact: true });
    await expect(nav).toBeVisible();
    // Playwright's Chrome hides scrollbars, so nothing can be measured:
    // check that one of the rail's classes carries the site's scrollbar
    // rules (accent thumb, line track).
    const styled = await nav.evaluate((element) => {
      const rules: CSSStyleRule[] = [];
      const collect = (list: CSSRuleList) => {
        for (const rule of list) {
          if (rule instanceof CSSStyleRule) rules.push(rule);
          else if (rule instanceof CSSGroupingRule) collect(rule.cssRules);
        }
      };
      for (const sheet of document.styleSheets) collect(sheet.cssRules);
      const owns = (suffix: string, value: string) =>
        rules.some((rule) => {
          const [selector] = rule.selectorText.split(suffix);
          return (
            rule.selectorText.endsWith(suffix) &&
            selector !== undefined &&
            element.matches(selector) &&
            rule.style.background.includes(value)
          );
        });
      return (
        owns("::-webkit-scrollbar-thumb", "--color-accent") &&
        owns("::-webkit-scrollbar-track", "--color-line")
      );
    });
    expect(styled).toBe(true);
  },
);

Then("the header fits on one line inside the screen", async ({ page }) => {
  const width = page.viewportSize()?.width ?? 0;
  const bar = page.locator("header nav").first().locator("..");
  const boxes = await bar.evaluate((node) =>
    Array.from(node.children)
      .map((child) => child.getBoundingClientRect())
      .filter((box) => box.width > 0)
      .map(({ left, right, height }) => ({ left, right, height })),
  );
  expect(boxes.length).toBeGreaterThan(2);
  for (const { left, right, height } of boxes) {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(width);
    expect(height).toBeLessThanOrEqual(56);
  }
});

Then(
  "the page content is centred and at most {int} pixels wide",
  async ({ page }, max: number) => {
    // The first screen: on the home page the hero's heading and avatar,
    // elsewhere the explorer, once hydrated (slow on a cold CI).
    const home = (await page.locator("#hero-title").count()) > 0;
    const content = home
      ? page.locator('#hero-title, section[aria-labelledby="hero-title"] > img')
      : page.locator("main [data-enhanced]");
    await expect(content).toHaveCount(home ? 2 : 1);
    const boxes = await content.evaluateAll((nodes) =>
      nodes.map((node) => {
        const { left, right } = node.getBoundingClientRect();
        return { left, right };
      }),
    );
    const screen = await page.evaluate(
      () => document.documentElement.clientWidth,
    );
    const left = Math.min(...boxes.map((box) => box.left));
    const right = Math.max(...boxes.map((box) => box.right));
    expect(right - left).toBeLessThanOrEqual(max);
    if (home) {
      // Heading and avatar are not symmetrical: both stay in the band.
      const side = Math.max(0, (screen - max) / 2);
      expect(left).toBeGreaterThanOrEqual(side);
      expect(right).toBeLessThanOrEqual(screen - side);
    } else {
      expect(Math.abs(left - (screen - right))).toBeLessThanOrEqual(1);
    }
  },
);

const skipLink = (page: Page) => page.locator('a[href="#main"]');

Then("the skip link is visible", async ({ page }) => {
  await expect(skipLink(page)).toHaveCSS("opacity", "1");
  await expect(skipLink(page)).toBeInViewport({ ratio: 1 });
});

Then("the skip link is transparent", async ({ page }) => {
  await expect(skipLink(page)).toHaveCSS("opacity", "0");
});
