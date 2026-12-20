import type { Response } from "@playwright/test";
import { createBdd, test as base } from "playwright-bdd";

type Fixtures = {
  /** Response of the last page opened with "I open {string}". */
  lastResponse: { current: Response | null };
  /** Body of the last file fetched with "I fetch {string}". */
  fetchedBody: { current: string };
  /** Status and body of the last "I fetch the raw HTML of {string}". */
  rawResponse: { current: { status: number; body: string } | null };
};

export const test = base.extend<Fixtures>({
  // oxlint-disable-next-line no-empty-pattern -- Playwright requires a destructured first argument.
  lastResponse: async ({}, use) => {
    await use({ current: null });
  },
  // oxlint-disable-next-line no-empty-pattern -- Playwright requires a destructured first argument.
  fetchedBody: async ({}, use) => {
    await use({ current: "" });
  },
  // oxlint-disable-next-line no-empty-pattern -- Playwright requires a destructured first argument.
  rawResponse: async ({}, use) => {
    await use({ current: null });
  },
});

export const { Given, When, Then } = createBdd(test);
