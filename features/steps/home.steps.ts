import { expect } from "@playwright/test";
import { Then } from "./fixtures";

Then(
  "the section {string} has a link {string} to {string}",
  async ({ page }, section: string, name: string, href: string) => {
    await expect(
      page
        .getByRole("region", { name: section, exact: true })
        .getByRole("link", { name, exact: true }),
    ).toHaveAttribute("href", href);
  },
);

Then("the image {string} is visible", async ({ page }, name: string) => {
  await expect(page.getByRole("img", { name, exact: true })).toBeVisible();
});

Then("the heading {string} is in view", async ({ page }, name: string) => {
  await expect(
    page.getByRole("heading", { name, exact: true }),
  ).toBeInViewport();
});
