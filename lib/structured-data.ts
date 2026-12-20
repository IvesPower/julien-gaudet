import type { AppLocale } from "@/i18n/routing";
import {
  resolveText,
  type ResolvedPodcast,
  type ResolvedTalk,
} from "@/lib/content";
import type { Profile } from "@/lib/schemas";

const SPEAKER = "Julien Gaudet";
/** How the podcast content names Julien among its hosts. */
const SELF_FIRST_NAME = "Julien";
const PODCAST_NAME = "Pizza Ananar";

const person = (name: string) => ({ "@type": "Person", name });

/** Stable identifier of Julien's `Person` node, shared by every page. */
export function personId(siteUrl: URL): string {
  return `${siteUrl.origin}/#person`;
}

/** A reference to Julien's `Person` node, under the given name. */
const self = (name: string, siteUrl: URL) => ({
  "@type": "Person",
  "@id": personId(siteUrl),
  name,
});

/** Julien as a schema.org `Person`, for the home page. Never a location. */
export function personJsonLd(
  profile: Profile,
  homeUrl: string,
  siteUrl: URL,
  locale: AppLocale,
): Record<string, unknown> {
  const sameAs = [
    profile.linkedin,
    `https://github.com/${profile.github}`,
    profile.sessionize,
    profile.instagram,
  ].filter((url): url is string => url !== undefined);
  return {
    "@context": "https://schema.org",
    ...self(SPEAKER, siteUrl),
    url: homeUrl,
    jobTitle: resolveText(profile.jobTitle, locale).text,
    worksFor: { "@type": "Organization", name: profile.worksFor },
    sameAs,
  };
}

/** True for "YYYY-MM-DD" and "YYYY-MM-DDTHH:mm": a year or a month is not an event date. */
const isDayPrecise = (date: string) => date.length >= 10;

/** One schema.org `Event` per session dated to the day. */
export function talkEventsJsonLd(
  talks: ResolvedTalk[],
  pageUrl: string,
  siteUrl: URL,
): Record<string, unknown>[] {
  return talks.flatMap((talk) =>
    talk.sessions
      .filter((session) => isDayPrecise(session.date))
      .map((session) => ({
        "@context": "https://schema.org",
        "@type": "Event",
        name: (session.title ?? talk.title).text,
        description: talk.abstract.text,
        startDate: session.date,
        location: { "@type": "Place", name: session.place.text },
        performer: [self(SPEAKER, siteUrl), ...session.coSpeakers.map(person)],
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        url: `${pageUrl}#${session.slug}`,
      })),
  );
}

export function podcastSeriesJsonLd(
  podcast: ResolvedPodcast,
  pageUrl: string,
  siteUrl: URL,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "PodcastSeries",
    name: PODCAST_NAME,
    description: podcast.tagline.text,
    url: pageUrl,
    webFeed: podcast.feed,
    author: podcast.hosts.map((host) =>
      host === SELF_FIRST_NAME ? self(host, siteUrl) : person(host),
    ),
    inLanguage: "fr",
    sameAs: podcast.listen.map((link) => link.url),
  };
}

/** Serializes JSON-LD for a script tag: `<` is escaped so `</script>` cannot close it. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}
