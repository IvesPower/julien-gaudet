import { expect } from "@playwright/test";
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

When("I open the phone menu if there is one", async ({ page }) => {
  const burger = page.getByRole("button", { name: "Menu", exact: true });
  if (await burger.isVisible()) await burger.click();
});

Then(
  "the current section {string} has a filled background and a rust underline",
  async ({ page }, name: string) => {
    const current = page
      .getByRole("link", { name, exact: true })
      .and(page.locator('a[aria-current="page"]'))
      .filter({ visible: true });
    await expect(current).toHaveCSS("background-color", "rgb(244, 225, 220)");
    await expect(current).toHaveCSS("box-shadow", /rgb\(148, 56, 12\).*inset/);
  },
);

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
