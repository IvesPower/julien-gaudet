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
