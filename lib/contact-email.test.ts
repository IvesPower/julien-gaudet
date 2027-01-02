import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { type ContactEmailContent, contactEmailHtml } from "./contact-email";

const SITE = new URL("https://example.com");
const html = (overrides: Partial<ContactEmailContent> = {}) =>
  contactEmailHtml(
    {
      topic: "Une conférence",
      name: "Ada Lovelace",
      email: "ada@example.com",
      message: "Hello Julien",
      locale: "fr",
      ...overrides,
    },
    SITE,
  );

describe("contactEmailHtml", () => {
  it("shows the topic, the sender and the message, in French", () => {
    const body = html();
    expect(body).toContain('<html lang="fr">');
    expect(body).toContain("Une conférence");
    expect(body).toContain("Ada Lovelace t’a écrit");
    expect(body).toContain(">ada@example.com</a>");
    expect(body).toContain("Hello Julien");
    expect(body).toContain("Envoyé depuis le formulaire de contact de");
  });

  it("mentions the English site only when the message comes from it", () => {
    const mention = "Message envoyé depuis la version anglaise du site";
    expect(html({ locale: "en" })).toContain(mention);
    expect(html({ locale: "fr" })).not.toContain("version anglaise");
  });

  it("escapes everything the visitor typed", () => {
    const attack = `<img src=x onerror="a('b')"> & co`;
    const escaped =
      "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt; &amp; co";
    for (const field of ["name", "email", "message"] as const) {
      const body = html({ [field]: attack });
      expect(body).not.toContain("<img src=x");
      expect(body).toContain(escaped);
    }
  });

  it("keeps the address from adding fields to the mailto link", () => {
    expect(html({ email: "a?bcc=b&c@example.com" })).toContain(
      'href="mailto:a%3Fbcc%3Db%26c@example.com"',
    );
  });

  it("keeps the line breaks of the message", () => {
    expect(html({ message: "One\r\n\r\nTwo\nThree" })).toContain(
      "One<br><br>Two<br>Three",
    );
  });

  it("loads the avatar from the site, in a format every mailbox reads", () => {
    const src = html().match(/<img src="([^"]+)"/)?.[1] ?? "";
    const url = new URL(src);
    expect(url.origin).toBe(SITE.origin);
    expect(url.pathname).toMatch(/\.png$/);
    expect(
      existsSync(new URL(`../public${url.pathname}`, import.meta.url)),
    ).toBe(true);
  });

  it("has no reply button: the only links are the address and the site", () => {
    const links = [...html().matchAll(/href="([^"]+)"/g)].map(([, to]) => to);
    expect(links).toEqual(["mailto:ada@example.com", "https://example.com/"]);
  });
});
