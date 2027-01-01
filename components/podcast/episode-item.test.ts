import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import fr from "@/messages/fr.json";
import en from "@/messages/en.json";
import type { AppLocale } from "@/i18n/routing";
import type { Episode } from "@/lib/schemas";
import { EpisodeItem } from "./episode-item";

const episode: Episode = {
  title: "Astérix & Obélix : Mission Cléopâtre",
  publishedAt: "2026-11-11T05:00:00.000Z",
  durationSeconds: 8760,
  excerpt: "Le film d’Alain Chabat.",
  description: ["Le film d’Alain Chabat."],
  url: "https://example.com/episode",
};

const render = (item: Episode, locale: AppLocale) => {
  const intl: ComponentProps<typeof NextIntlClientProvider> = {
    locale,
    messages: locale === "fr" ? fr : en,
    timeZone: "UTC",
    children: createElement(EpisodeItem, { episode: item, locale }),
  };
  return renderToStaticMarkup(createElement(NextIntlClientProvider, intl));
};

describe("EpisodeItem", () => {
  it("renders both times and the listen link", () => {
    const html = render(episode, "fr");
    expect(html.match(/<time /g)).toHaveLength(2);
    expect(html).toContain('dateTime="2026-11-11T05:00:00.000Z"');
    expect(html).toContain('dateTime="PT2H26M"');
    expect(html).toContain(
      'aria-label="Écouter Astérix &amp; Obélix : Mission Cléopâtre"',
    );
  });

  it("shows the date alone without a duration", () => {
    const { durationSeconds: _omit, ...withoutDuration } = episode;
    const html = render(withoutDuration, "fr");
    expect(html.match(/<time /g)).toHaveLength(1);
    expect(html).not.toContain(" · ");
  });

  it("has no button when the excerpt is the whole text", () => {
    expect(render(episode, "fr")).not.toContain("<button");
  });

  it("folds the rest of a long text, with its links", () => {
    const html = render(
      {
        ...episode,
        excerpt: "Le film…",
        description: [
          "Le film d’Alain Chabat.",
          "Liens : https://example.com/a",
        ],
      },
      "fr",
    );
    expect(html).toContain(
      'aria-label="Lire la suite : Astérix &amp; Obélix : Mission Cléopâtre"',
    );
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/<div[^>]*hidden=""[^>]*><p[^>]*>Le film d’Alain/);
    expect(html).toContain('href="https://example.com/a"');
  });

  it("keeps the feed in French on the English page", () => {
    const html = render(episode, "en");
    expect(html).toMatch(/<h3[^>]*lang="fr"[^>]*>Astérix/);
    expect(html).toMatch(/<p[^>]*lang="fr"[^>]*>Le film/);
    expect(html).toMatch(/>Listen</);
    expect(html).not.toMatch(/lang="[a-z]+"[^>]*>(<svg[^]*?<\/svg>)?Listen/);
  });
});
