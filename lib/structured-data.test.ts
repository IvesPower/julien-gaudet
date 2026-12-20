import { describe, expect, it } from "vitest";
import type {
  ResolvedPodcast,
  ResolvedTalk,
  ResolvedTalkSession,
} from "./content";
import type { Profile } from "./schemas";
import {
  jsonLdScript,
  personJsonLd,
  podcastSeriesJsonLd,
  talkEventsJsonLd,
} from "./structured-data";

const site = new URL("https://example.com");
const self = {
  "@type": "Person",
  "@id": "https://example.com/#person",
  name: "Julien Gaudet",
};

const text = (value: string) => ({ text: value, lang: "en" as const });

const session = (
  fields: Partial<ResolvedTalkSession>,
): ResolvedTalkSession => ({
  slug: "session",
  event: text("Event"),
  format: "talk",
  date: "2026-06-12",
  place: text("Lille"),
  coSpeakers: [],
  links: [],
  photos: [],
  upcoming: false,
  monogram: "E",
  ...fields,
});

const talk = (sessions: ResolvedTalkSession[]): ResolvedTalk => ({
  slug: "bmad",
  title: text("BMAD"),
  abstract: text("An abstract."),
  sessions,
  upcoming: false,
  featured: 0,
});

describe("talkEventsJsonLd", () => {
  it("omits sessions known only to the month or year", () => {
    const events = talkEventsJsonLd(
      [
        talk([
          session({ slug: "a", date: "2025-11" }),
          session({ slug: "b", date: "2025" }),
        ]),
      ],
      "https://example.com/en/conferences",
      site,
    );
    expect(events).toEqual([]);
  });

  it("describes a dated session as an Event", () => {
    const [event] = talkEventsJsonLd(
      [
        talk([
          session({
            slug: "devlille-2026",
            coSpeakers: ["Johnathan Meunier"],
          }),
        ]),
      ],
      "https://example.com/en/conferences",
      site,
    );
    expect(event).toMatchObject({
      "@type": "Event",
      name: "BMAD",
      description: "An abstract.",
      startDate: "2026-06-12",
      location: { "@type": "Place", name: "Lille" },
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      eventStatus: "https://schema.org/EventScheduled",
    });
    expect(event?.url).toMatch(/#devlille-2026$/);
    expect(event?.performer).toEqual([
      self,
      { "@type": "Person", name: "Johnathan Meunier" },
    ]);
  });

  it("prefers the session title to the talk title", () => {
    const [event] = talkEventsJsonLd(
      [talk([session({ title: text("BMAD in Amsterdam") })])],
      "https://example.com/en/conferences",
      site,
    );
    expect(event?.name).toBe("BMAD in Amsterdam");
  });
});

describe("podcastSeriesJsonLd", () => {
  it("describes the series", () => {
    const podcast: ResolvedPodcast = {
      feed: "https://example.com/rss",
      hosts: ["Franck", "Julien"],
      tagline: text("Movies and pizza"),
      intro: text("Intro"),
      listen: [{ platform: "spotify", url: "https://example.com/spotify" }],
      follow: [],
      episodes: [],
    };
    expect(
      podcastSeriesJsonLd(podcast, "https://example.com/en/podcast", site),
    ).toMatchObject({
      "@type": "PodcastSeries",
      name: "Pizza Ananar",
      description: "Movies and pizza",
      url: "https://example.com/en/podcast",
      webFeed: "https://example.com/rss",
      inLanguage: "fr",
      sameAs: ["https://example.com/spotify"],
      author: [
        { "@type": "Person", name: "Franck" },
        {
          "@type": "Person",
          "@id": "https://example.com/#person",
          name: "Julien",
        },
      ],
    });
  });
});

describe("personJsonLd", () => {
  const profile: Profile = {
    linkedin: "https://www.linkedin.com/in/juliengaudet/",
    github: "IvesPower",
    email: "a@example.com",
    jobTitle: { fr: "Développeur front", en: "Front-end developer" },
    worksFor: "AXA France",
  };

  it("describes Julien as a Person with a stable id", () => {
    expect(personJsonLd(profile, "https://example.com/en", site, "en")).toEqual(
      {
        "@context": "https://schema.org",
        "@type": "Person",
        "@id": "https://example.com/#person",
        name: "Julien Gaudet",
        url: "https://example.com/en",
        jobTitle: "Front-end developer",
        worksFor: { "@type": "Organization", name: "AXA France" },
        sameAs: [
          "https://www.linkedin.com/in/juliengaudet/",
          "https://github.com/IvesPower",
        ],
      },
    );
  });

  it("adds Sessionize and Instagram to sameAs only when set", () => {
    const person = personJsonLd(
      {
        ...profile,
        sessionize: "https://sessionize.com/julien-gaudet/",
        instagram: "https://instagram.com/x",
      },
      "https://example.com/fr",
      site,
      "fr",
    );
    expect(person.sameAs).toEqual([
      "https://www.linkedin.com/in/juliengaudet/",
      "https://github.com/IvesPower",
      "https://sessionize.com/julien-gaudet/",
      "https://instagram.com/x",
    ]);
    expect(person.jobTitle).toBe("Développeur front");
  });

  it("never gives an address or a location", () => {
    const json = JSON.stringify(
      personJsonLd(profile, "https://example.com/fr", site, "fr"),
    );
    expect(json).not.toMatch(/address|homeLocation|Lille/);
  });
});

describe("jsonLdScript", () => {
  it("cannot close the script tag", () => {
    const json = jsonLdScript({ a: "</script>" });
    expect(json).not.toContain("</script>");
    expect(JSON.parse(json)).toEqual({ a: "</script>" });
  });
});
