import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/messages/en.json";
import type { ResolvedProject } from "@/lib/content";
import { ProjectArticle } from "./project-article";

const frenchFallback: ResolvedProject = {
  slug: "tool",
  name: "tool",
  tagline: { text: "Une accroche.", lang: "fr" },
  status: "usable",
  platforms: ["macos"],
  stack: ["Python"],
  repo: "https://github.com/IvesPower/tool",
  license: "MIT",
  order: 1,
  theme: "ink",
  contentLocale: "fr",
};

const labels = {
  status: "Usable",
  install: "Install",
  installLater: "Install steps will come with the first release.",
  platforms: "Platforms",
  platformNames: ["macOS"],
  stack: "Stack",
  license: "License",
  github: "View on GitHub",
};

const render = (project: ResolvedProject) => {
  // The GitHub link (ExternalLink) reads its screen reader hint from
  // next-intl.
  const intl: ComponentProps<typeof NextIntlClientProvider> = {
    locale: "en",
    messages,
    children: createElement(ProjectArticle, {
      project,
      locale: "en",
      labels,
      Body: () =>
        createElement("ul", null, createElement("li", null, "Un point.")),
    }),
  };
  return renderToStaticMarkup(createElement(NextIntlClientProvider, intl));
};

describe("ProjectArticle", () => {
  it("marks only the French fallback content, not the English labels", () => {
    const html = render(frenchFallback);
    expect(html).not.toMatch(/<article[^>]*\slang=/);
    expect(html).toMatch(
      /<div lang="fr"[^>]*><p[^>]*>Une accroche\.<\/p><ul><li>Un point\.<\/li><\/ul><\/div>/,
    );
  });

  it("adds no lang attribute when the content matches the page", () => {
    const html = render({
      ...frenchFallback,
      tagline: { text: "A tagline.", lang: "en" },
      contentLocale: "en",
    });
    expect(html).not.toContain("lang=");
  });

  it("prints the install command without the prompt", () => {
    const html = render({ ...frenchFallback, install: "uv tool install x" });
    expect(html).toMatch(/<code[^>]*>uv tool install x<\/code>/);
    expect(html).not.toContain("$");
  });

  it("says the install comes later without a command", () => {
    const html = render(frenchFallback);
    expect(html).not.toContain("<code");
    expect(html).toContain(labels.installLater);
  });

  it("marks the card with its theme", () => {
    expect(render(frenchFallback)).toMatch(/<article[^>]*data-theme="ink"/);
    expect(render({ ...frenchFallback, theme: "accent" })).toMatch(
      /<article[^>]*data-theme="accent"/,
    );
  });
});
