import { AxeBuilder } from "@axe-core/playwright";
import { type Browser, expect, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";

/** Every contact step looks inside the contact block only. */
function contact(page: Page) {
  return page.locator("#contact");
}

function field(page: Page, name: string) {
  return contact(page).getByRole("textbox", { name, exact: true });
}

function topic(page: Page, name: string) {
  return contact(page).getByRole("radio", { name, exact: true });
}

/** Matches any text that contains `text`. */
function containing(text: string) {
  return new RegExp(text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`));
}

When("I take my time", async ({ page }) => {
  await page.clock.fastForward(5000);
});

When("I choose the topic {string}", async ({ page }, name: string) => {
  // The radio is visually hidden: click its chip, as a visitor would.
  await contact(page)
    .locator("label")
    .filter({ has: page.getByRole("radio", { name, exact: true }) })
    .click();
});

When("I focus the topic {string}", async ({ page }, name: string) => {
  await topic(page, name).focus();
});

When(
  "I fill in {string} with {string}",
  async ({ page }, name: string, value: string) => {
    await field(page, name).fill(value);
  },
);

When(
  "I click the link {string} in the contact block",
  async ({ page }, name: string) => {
    await contact(page).getByRole("link", { name, exact: true }).click();
  },
);

Then("the topic {string} is selected", async ({ page }, name: string) => {
  await expect(topic(page, name)).toBeChecked();
});

Then("I see {string}", async ({ page }, text: string) => {
  await expect(contact(page).getByText(text)).toBeVisible();
});

// Scoped to the block: once scrolled to the form, the translucent header sits
// over the rust panel, which is not what these scenarios check.
Then("the contact block has no accessibility violations", async ({ page }) => {
  const results = await new AxeBuilder({ page })
    .include("#contact")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

Then(
  "the field {string} shows the error {string}",
  async ({ page }, name: string, error: string) => {
    await expect(field(page, name)).toHaveAttribute("aria-invalid", "true");
    await expect(field(page, name)).toHaveAccessibleDescription(
      containing(error),
    );
  },
);

Then("the field {string} shows no error", async ({ page }, name: string) => {
  await expect(field(page, name)).not.toHaveAttribute("aria-invalid");
});

When("I leave the field {string}", async ({ page }, name: string) => {
  await field(page, name).press("Tab");
});

Then("the field {string} has a single ring", async ({ page }, name: string) => {
  await expect(field(page, name)).toHaveCSS(
    "outline-color",
    "rgba(0, 0, 0, 0)",
  );
});

Then("the field {string} is focused", async ({ page }, name: string) => {
  await expect(field(page, name)).toBeFocused();
});

Then("the button {string} is focused", async ({ page }, name: string) => {
  await expect(
    contact(page).getByRole("button", { name, exact: true }),
  ).toBeFocused();
});

Then("the confirmation is focused", async ({ page }) => {
  await expect(contact(page).getByRole("status")).toBeFocused();
});

When(
  "I bring the contact form to the {word} state",
  async ({ page }, state: string) => {
    const send = contact(page).getByRole("button", {
      name: "Envoyer",
      exact: true,
    });
    if (state === "error") {
      await send.click();
      await expect(field(page, "Nom")).toHaveAttribute("aria-invalid", "true");
      return;
    }
    if (state !== "sent") throw new Error(`Unknown contact state: ${state}`);
    await field(page, "Nom").fill("Ada Lovelace");
    await field(page, "E-mail").fill("ada@example.com");
    await field(page, "Message").fill("Bonjour Julien, on en parle ?");
    await page.clock.fastForward(5000);
    await send.click();
    await expect(contact(page).getByRole("status")).toBeVisible();
  },
);

Then(
  "the field {string} contains {string}",
  async ({ page }, name: string, value: string) => {
    await expect(field(page, name)).toHaveValue(value);
  },
);

Then("the field {string} is empty", async ({ page }, name: string) => {
  await expect(field(page, name)).toHaveValue("");
});

/** Without JavaScript, opens `path` and sends a valid message. */
async function sendWithoutJavaScript(browser: Browser, path: string) {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(path);
  const fr = path.startsWith("/fr");
  await field(page, fr ? "Nom" : "Name").fill("Ada Lovelace");
  await field(page, fr ? "E-mail" : "Email").fill("ada@example.com");
  await field(page, "Message").fill("Hello Julien, shall we talk?");
  await contact(page)
    .getByRole("button", { name: fr ? "Envoyer" : "Send", exact: true })
    .click();
  return { context, page };
}

Then(
  "without JavaScript, sending from {string} shows {string}",
  async ({ browser }, path: string, text: string) => {
    const { context, page } = await sendWithoutJavaScript(browser, path);
    await expect(contact(page).getByText(text)).toBeVisible();
    expect(new URL(page.url()).hash).toBe("#contact");
    await context.close();
  },
);

Then(
  "without JavaScript, {string} after sending from {string} empties the field {string}",
  async ({ browser }, link: string, path: string, name: string) => {
    const { context, page } = await sendWithoutJavaScript(browser, path);
    await contact(page).getByRole("link", { name: link, exact: true }).click();
    await expect(field(page, name)).toHaveValue("");
    await context.close();
  },
);

Then(
  "without JavaScript, sending from {string} with no name shows the error {string} and keeps the email and message",
  async ({ browser }, path: string, error: string) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await page.goto(path);
      await field(page, "E-mail").fill("ada@example.com");
      await field(page, "Message").fill("Bonjour Julien, on en parle ?");
      await contact(page)
        .getByRole("button", { name: "Envoyer", exact: true })
        .click();
      await expect(field(page, "Nom")).toHaveAttribute("aria-invalid", "true");
      await expect(field(page, "Nom")).toHaveAccessibleDescription(
        containing(error),
      );
      await expect(field(page, "E-mail")).toHaveValue("ada@example.com");
      await expect(field(page, "Message")).toHaveValue(
        "Bonjour Julien, on en parle ?",
      );
    } finally {
      await context.close();
    }
  },
);

When("I focus the field {string}", async ({ page }, name: string) => {
  await field(page, name).focus();
});

/** True when a script fetched by the page, preloads included, holds Zod. */
function holdsFormChecks(page: Page) {
  return page.evaluate(async () => {
    const urls = performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter((name) => new URL(name).pathname.endsWith(".js"));
    const sources = await Promise.all(
      urls.map(async (url) => (await fetch(url)).text()),
    );
    return sources.some((source) => source.includes("ZodError"));
  });
}

Then("no script of the page holds the form checks", async ({ page }) => {
  // The links of the page prefetch the scripts of the other pages.
  await page.waitForLoadState("networkidle");
  expect(await holdsFormChecks(page)).toBe(false);
});

Then("a script of the page holds the form checks", async ({ page }) => {
  await expect.poll(() => holdsFormChecks(page)).toBe(true);
});

Then(
  "the text and the background of the topic {string} change together",
  async ({ page }, name: string) => {
    const chip = contact(page)
      .locator("label")
      .filter({ has: page.getByRole("radio", { name, exact: true }) });
    const other = contact(page)
      .locator("label")
      .filter({ hasText: "Une question" });
    // Until the page is hydrated, the chip does not change.
    await expect(async () => {
      await other.click();
      await chip.click();
      const running = await chip.evaluate((label) =>
        label
          .getAnimations()
          .map((animation) =>
            animation instanceof CSSTransition
              ? animation.transitionProperty
              : "",
          ),
      );
      expect(running).toEqual(
        expect.arrayContaining(["background-color", "color"]),
      );
    }).toPass({ timeout: 5000 });
  },
);
