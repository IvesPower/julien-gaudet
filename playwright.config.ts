import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const testDir = defineBddConfig({
  features: "features/**/*.feature",
  steps: "features/steps/**/*.ts",
});

// Run against a deployed site when PLAYWRIGHT_BASE_URL is set, otherwise
// against a local production server.
const externalBaseUrl = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir,
  // Against a deployed site, skip the scenarios tagged @fixture-feed (they
  // need the podcast fixture feed of `pnpm build:e2e`) and @mail-dry-run
  // (they send messages, which only the local dry run absorbs) and
  // @local-build (robots.txt is closed only outside production on a domain).
  grepInvert: externalBaseUrl
    ? /@fixture-feed|@mail-dry-run|@local-build/
    : undefined,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: externalBaseUrl ?? "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: "pnpm start",
        port: 3000,
        // The contact form sends nothing: messages go to the dry run.
        env: { ...process.env, CONTACT_DRY_RUN: "1" },
        // Always start a fresh server: a leftover one would serve an old build.
        reuseExistingServer: false,
      },
});
