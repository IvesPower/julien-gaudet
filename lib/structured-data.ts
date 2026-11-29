import type { ResolvedPodcast, ResolvedTalk } from "@/lib/content";

const SPEAKER = "Julien Gaudet";
const PODCAST_NAME = "Pizza Ananar";

const person = (name: string) => ({ "@type": "Person", name });

/** True for "YYYY-MM-DD" and "YYYY-MM-DDTHH:mm": a year or a month is not an event date. */
const isDayPrecise = (date: string) => date.length >= 10;

/** One schema.org `Event` per session dated to the day. */
export function talkEventsJsonLd(
  talks: ResolvedTalk[],
  pageUrl: string,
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
        performer: [SPEAKER, ...session.coSpeakers].map(person),
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        url: `${pageUrl}#${session.slug}`,
      })),
  );
}

export function podcastSeriesJsonLd(
  podcast: ResolvedPodcast,
  pageUrl: string,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "PodcastSeries",
    name: PODCAST_NAME,
    description: podcast.tagline.text,
    url: pageUrl,
    webFeed: podcast.feed,
    author: podcast.hosts.map(person),
    inLanguage: "fr",
    sameAs: podcast.listen.map((link) => link.url),
  };
}

/** Serializes JSON-LD for a script tag: `<` is escaped so `</script>` cannot close it. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}
