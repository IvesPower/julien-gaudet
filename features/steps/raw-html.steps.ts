import { expect } from "@playwright/test";
import { Then, When } from "./fixtures";

// These steps read the HTML the server sends, without a browser: what a
// visitor without JavaScript (or a crawler) gets.

function rawBody(rawResponse: {
  current: { status: number; body: string } | null;
}): string {
  expect(rawResponse.current, "fetch the raw HTML first").not.toBeNull();
  return rawResponse.current?.body ?? "";
}

When(
  "I fetch the raw HTML of {string}",
  async ({ request, rawResponse }, path: string) => {
    const response = await request.get(path, { maxRedirects: 0 });
    rawResponse.current = {
      status: response.status(),
      body: await response.text(),
    };
  },
);

Then("the raw response status is {int}", ({ rawResponse }, status: number) => {
  expect(rawResponse.current?.status).toBe(status);
});

Then(
  "the raw HTML has the language {string}",
  ({ rawResponse }, lang: string) => {
    expect(rawBody(rawResponse)).toMatch(
      new RegExp(`<html[^>]*\\slang="${lang}"`),
    );
  },
);

Then(
  "the raw HTML has the main heading {string}",
  ({ rawResponse }, heading: string) => {
    const match = /<h1[^>]*>([^<]*)<\/h1>/.exec(rawBody(rawResponse));
    expect(match?.[1]).toBe(heading);
  },
);

Then(
  "the raw HTML has the title {string}",
  ({ rawResponse }, title: string) => {
    const match = /<title>([^<]*)<\/title>/.exec(rawBody(rawResponse));
    expect(match?.[1]).toBe(title);
  },
);

Then(
  "the raw HTML has the robots meta {string}",
  ({ rawResponse }, value: string) => {
    const match = /<meta name="robots" content="([^"]*)"/.exec(
      rawBody(rawResponse),
    );
    expect(match?.[1]).toContain(value);
  },
);

Then("the raw HTML contains {string}", ({ rawResponse }, text: string) => {
  expect(rawBody(rawResponse)).toContain(text);
});
