/** What the talks panel needs to resolve an anchor. */
export type TalkAnchors = {
  slug: string;
  /** Session anchors, newest first. */
  sessions: readonly string[];
  /** Index of the session opened with the talk. */
  featured: number;
};

/**
 * The session opened with a talk: the soonest upcoming one, else the most
 * recent. Sessions are newest first, so the soonest upcoming is the last
 * upcoming one.
 */
export function featuredSession(
  sessions: ReadonlyArray<{ upcoming: boolean }>,
): number {
  return Math.max(
    0,
    sessions.findLastIndex((session) => session.upcoming),
  );
}

/**
 * The talk and session named by a URL anchor: a talk opens on its featured
 * session; an empty, unknown or malformed anchor opens the first talk.
 */
export function selectionFromHash(
  hash: string,
  talks: readonly TalkAnchors[],
): { talk: number; session: number } {
  const first = { talk: 0, session: talks[0]?.featured ?? 0 };
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  let slug: string;
  try {
    slug = decodeURIComponent(raw);
  } catch {
    return first;
  }
  for (const [talk, anchors] of talks.entries()) {
    if (anchors.slug === slug) return { talk, session: anchors.featured };
    const session = anchors.sessions.indexOf(slug);
    if (session !== -1) return { talk, session };
  }
  return first;
}

/** Every anchor of the panel: each talk, then its sessions. */
export function allSlugs(talks: readonly TalkAnchors[]): string[] {
  return talks.flatMap((talk) => [talk.slug, ...talk.sessions]);
}
