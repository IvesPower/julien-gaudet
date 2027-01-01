import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { expectRustBand } from "./rust-band";
import { Given, Then, When } from "./fixtures";

Then(
  "the section {string} lists {int} entries",
  async ({ page }, name: string, count: number) => {
    await expect(
      page.getByRole("region", { name, exact: true }).getByRole("article"),
    ).toHaveCount(count);
  },
);

Then(
  "the first entry of {string} contains {string}",
  async ({ page }, name: string, text: string) => {
    await expect(
      page
        .getByRole("region", { name, exact: true })
        .getByRole("article")
        .first(),
    ).toContainText(text);
  },
);

Then(
  "the page has a link {string} to {string}",
  async ({ page }, name: string, href: string) => {
    await expect(
      page.getByRole("link", { name, exact: true }).first(),
    ).toHaveAttribute("href", href);
  },
);

Then("the page does not contain {string}", async ({ page }, text: string) => {
  await expect(page.locator("body")).not.toContainText(text);
});

Then(
  "the project {string} shows {string}",
  async ({ page }, slug: string, text: string) => {
    await expect(page.locator(`article[id="${slug}"]`)).toContainText(text);
  },
);

Then(
  /^the focus ring of the (GitHub link|install command) of "([^"]+)" is rust$/,
  async ({ page }, target: string, slug: string) => {
    const card = page.locator(`article[id="${slug}"]`);
    const element =
      target === "GitHub link"
        ? card.getByRole("link", { name: "Voir sur GitHub" })
        : card.locator("code[tabindex]");
    // Keyboard focus, so :focus-visible applies as for a visitor.
    await element.evaluate((el: HTMLElement) => el.focus());
    await page.keyboard.press("Shift");
    const ring = await element.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        visible: el.matches(":focus-visible"),
        color: style.outlineColor,
        width: style.outlineWidth,
      };
    });
    expect(ring).toEqual({
      visible: true,
      color: "rgb(148, 56, 12)",
      width: "2px",
    });
  },
);

Then(
  "the project {string} has a rust band with {string}",
  async ({ page }, slug: string, text: string) => {
    await expectRustBand(page.locator(`article[id="${slug}"] > header`), text);
  },
);

Then(
  "the install command of {string} is {string}",
  async ({ page }, slug: string, command: string) => {
    // Exact text: a prompt written in the DOM would be copied with it.
    await expect(
      page
        .locator(`article[id="${slug}"]`)
        .getByRole("region", { name: /^(Installation|Install)$/ })
        .locator("code"),
    ).toHaveText(command);
  },
);

Then(
  "the project {string} links {string} to {string}",
  async ({ page }, slug: string, name: string, href: string) => {
    await expect(
      page
        .locator(`article[id="${slug}"]`)
        .getByRole("link", { name, exact: true }),
    ).toHaveAttribute("href", href);
  },
);

type PhotoEntry = { id: string; width: number; height: number };

function readPhotoEntries(): PhotoEntry[] {
  return JSON.parse(
    readFileSync(join(process.cwd(), "content", "photos.json"), "utf8"),
  );
}

Then("the page contains {string}", async ({ page }, text: string) => {
  await expect(page.locator("body")).toContainText(text);
});

Then("the page shows as many photos as the content file", async ({ page }) => {
  await expect(page.locator("main figure")).toHaveCount(
    readPhotoEntries().length,
  );
});

Then("every photo has a non-empty alternative text", async ({ page }) => {
  const alts = await page
    .locator("main figure img")
    .evaluateAll((images) =>
      images.map((image) => image.getAttribute("alt")?.trim() ?? ""),
    );
  expect(alts.length).toBeGreaterThan(0);
  expect(alts.filter((alt) => alt === "")).toEqual([]);
});

async function expectFirstPhotoKeepsRatio(
  page: Page,
  matches: (photo: PhotoEntry) => boolean,
) {
  const photo = readPhotoEntries().find(matches);
  expect(photo).toBeDefined();
  if (!photo) return;
  const image = page.locator(`figure[id="${photo.id}"] img`);
  await image.scrollIntoViewIfNeeded();
  const box = await image.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  expect(
    Math.abs(box.width / box.height - photo.width / photo.height),
  ).toBeLessThan(0.01);
}

Given("the viewport is {int} pixels wide", async ({ page }, width: number) => {
  await page.setViewportSize({ width, height: 800 });
});

Then(
  "the first photo fits the viewport width and keeps its ratio",
  async ({ page }) => {
    const photo = readPhotoEntries()[0];
    expect(photo).toBeDefined();
    if (!photo) return;
    const viewport = page.viewportSize();
    expect(viewport).not.toBeNull();
    if (!viewport) return;
    const image = page.locator(`figure[id="${photo.id}"] img`);
    await image.scrollIntoViewIfNeeded();
    const box = await image.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    expect(box.width).toBeLessThanOrEqual(viewport.width);
    expect(
      Math.abs(box.width / box.height - photo.width / photo.height),
    ).toBeLessThan(0.01);
  },
);

Then("the first portrait photo keeps its ratio", async ({ page }) => {
  await expectFirstPhotoKeepsRatio(page, (p) => p.height > p.width);
});

Then("the first landscape photo keeps its ratio", async ({ page }) => {
  await expectFirstPhotoKeepsRatio(page, (p) => p.width > p.height);
});

Then("the photo {string} is shown", async ({ page }, id: string) => {
  await expect(page.locator(`figure[id="${id}"]`)).toBeVisible();
});

When("I open the photo page at the second photo's anchor", async ({ page }) => {
  const second = readPhotoEntries()[1];
  expect(second).toBeDefined();
  if (!second) return;
  await page.goto(`/fr/photo#${second.id}`);
});

Then("the second photo is shown", async ({ page }) => {
  const second = readPhotoEntries()[1];
  expect(second).toBeDefined();
  if (!second) return;
  await expect(page.locator(`figure[id="${second.id}"]`)).toBeVisible();
});

let lastTalkSlug = "";

Then(
  "the talk {string} lists {int} sessions",
  async ({ page }, slug: string, count: number) => {
    lastTalkSlug = slug;
    await expect(page.locator(`section[id="${slug}"] article[id]`)).toHaveCount(
      count,
    );
  },
);

Then("the page has exactly one group for that talk", async ({ page }) => {
  expect(lastTalkSlug).not.toBe("");
  await expect(page.locator(`section[id="${lastTalkSlug}"]`)).toHaveCount(1);
});

Then("the session {string} is in view", async ({ page }, slug: string) => {
  await expect(page.locator(`article[id="${slug}"]`)).toBeInViewport();
});

Then(
  "the session {string} has a link {string} to {string}",
  async ({ page }, slug: string, name: string, href: string) => {
    await expect(
      page
        .locator(`article[id="${slug}"]`)
        .getByRole("link", { name, exact: true }),
    ).toHaveAttribute("href", href);
  },
);

/** Image URLs as served, with `next/image`'s `url` parameter decoded. */
function decodeImageSources(sources: string[]): string[] {
  return sources.map((source) => {
    const url = new URL(source, "http://localhost");
    return url.searchParams.get("url") ?? url.pathname;
  });
}

Then("no image comes from {string}", async ({ page }, prefix: string) => {
  const sources = await page
    .locator("img")
    .evaluateAll((images) =>
      images.flatMap((image) => [
        image.getAttribute("src") ?? "",
        ...(image.getAttribute("srcset") ?? "")
          .split(",")
          .map((candidate) => candidate.trim().split(/\s+/)[0] ?? ""),
      ]),
    );
  const decoded = decodeImageSources(sources.filter((source) => source !== ""));
  expect(decoded.length).toBeGreaterThan(0);
  expect(decoded.filter((source) => source.includes(prefix))).toEqual([]);
});

Then(
  "the session {string} shows {string}",
  async ({ page }, slug: string, text: string) => {
    await expect(page.locator(`article[id="${slug}"]`)).toContainText(text);
  },
);

Then("every episode has a duration and a listen link", async ({ page }) => {
  const episodes = await page.locator("main article").evaluateAll((articles) =>
    articles.map((article) => ({
      times: article.querySelectorAll("time").length,
      listenLinks: [...article.querySelectorAll("a")].filter((link) =>
        /^(Écouter|Listen to) /.test(link.getAttribute("aria-label") ?? ""),
      ).length,
    })),
  );
  expect(episodes.length).toBeGreaterThan(0);
  for (const episode of episodes) {
    expect(episode).toEqual({ times: 2, listenLinks: 1 });
  }
});

Then("the page has a link to {string}", async ({ page }, href: string) => {
  await expect(page.locator(`a[href="${href}"]`).first()).toBeVisible();
});

const episode = (page: Page, title: string) =>
  page
    .locator("main article")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });

Then(
  "the episode {string} shows {string}",
  async ({ page }, title: string, text: string) => {
    await expect(episode(page, title).getByText(text)).toBeVisible();
  },
);

Then(
  "the episode {string} does not show {string}",
  async ({ page }, title: string, text: string) => {
    await expect(episode(page, title)).toBeVisible();
    await expect(episode(page, title).getByText(text)).toBeHidden();
  },
);

Then(
  "without JavaScript the episode {string} of {string} shows {string}",
  async ({ browser, baseURL }, title: string, path: string, text: string) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      ...(baseURL ? { baseURL } : {}),
    });
    const page = await context.newPage();
    await page.goto(path);
    await expect(episode(page, title).getByText(text)).toBeVisible();
    await expect(episode(page, title).locator("button")).toBeHidden();
    await context.close();
  },
);
