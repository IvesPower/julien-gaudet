import type { SessionDate } from "./schemas";

const parisDayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
});

/** Today's date in Paris as "YYYY-MM-DD". */
export function todayInParis(now: Date = new Date()): string {
  return parisDayFormat.format(now);
}

/** The last day covered by a session date, as "YYYY-MM-DD". */
export function sessionLastDay(date: SessionDate): string {
  const [year = "", month, day] = date.slice(0, 10).split("-");
  if (month === undefined) return `${year}-12-31`;
  if (day === undefined) {
    const lastDay = new Date(Date.UTC(Number(year), Number(month), 0));
    return `${year}-${month}-${String(lastDay.getUTCDate()).padStart(2, "0")}`;
  }
  return `${year}-${month}-${day}`;
}

/** A session is upcoming until its last day (Paris time) has passed. */
export function isUpcoming(date: SessionDate, today: string): boolean {
  return sessionLastDay(date) >= today;
}

function firstMoment(date: SessionDate): string {
  const [year = "", month = "01", day = "01", time = ""] = date.split(/[-T]/);
  return `${year}-${month}-${day}T${time}`;
}

/** Sorts the most recent first; incomplete dates count as their first day. */
export function compareSessionDates(a: SessionDate, b: SessionDate): number {
  const left = firstMoment(a);
  const right = firstMoment(b);
  if (left === right) return 0;
  return left < right ? 1 : -1;
}

/** Upcoming talks first, then past ones, each group by latest session. */
export function orderTalks<
  T extends { sessions: Array<{ date: SessionDate }> },
>(talks: T[], today: string): Array<{ talk: T; upcoming: boolean }> {
  const entries = talks.map((talk) => {
    const sessions = talk.sessions.toSorted((a, b) =>
      compareSessionDates(a.date, b.date),
    );
    return {
      talk: { ...talk, sessions },
      upcoming: sessions.some((session) => isUpcoming(session.date, today)),
    };
  });
  return entries.toSorted((a, b) => {
    if (a.upcoming !== b.upcoming) return a.upcoming ? -1 : 1;
    const latestA = a.talk.sessions[0]?.date ?? "";
    const latestB = b.talk.sessions[0]?.date ?? "";
    return compareSessionDates(latestA, latestB);
  });
}

/** The earliest upcoming session across all talks, with its talk. */
export function getNextSession<
  S extends { date: SessionDate; upcoming: boolean },
  T extends { sessions: S[] },
>(talks: T[]): { talk: T; session: S } | undefined {
  let next: { talk: T; session: S } | undefined;
  for (const talk of talks) {
    for (const session of talk.sessions) {
      if (!session.upcoming) continue;
      // compareSessionDates sorts newest first: > 0 means `session` is sooner.
      if (!next || compareSessionDates(next.session.date, session.date) < 0) {
        next = { talk, session };
      }
    }
  }
  return next;
}
