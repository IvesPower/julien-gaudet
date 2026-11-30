import { describe, expect, it } from "vitest";
import {
  compareSessionDates,
  getNextSession,
  isUpcoming,
  orderTalks,
  sessionLastDay,
  todayInParis,
} from "./talks";

describe("todayInParis", () => {
  it("returns the Paris date late in the evening in winter", () => {
    expect(todayInParis(new Date("2026-11-26T22:30:00Z"))).toBe("2026-11-26");
    expect(todayInParis(new Date("2026-11-26T23:30:00Z"))).toBe("2026-11-27");
  });

  it("accounts for daylight saving time", () => {
    expect(todayInParis(new Date("2026-06-30T22:30:00Z"))).toBe("2026-07-01");
  });
});

describe("sessionLastDay", () => {
  it("completes a year, a month and a day with time", () => {
    expect(sessionLastDay("2024")).toBe("2024-12-31");
    expect(sessionLastDay("2025-11")).toBe("2025-11-30");
    expect(sessionLastDay("2026-11-26T19:00")).toBe("2026-11-26");
    expect(sessionLastDay("2026-11-26")).toBe("2026-11-26");
  });

  it("knows leap Februaries", () => {
    expect(sessionLastDay("2024-02")).toBe("2024-02-29");
    expect(sessionLastDay("2025-02")).toBe("2025-02-28");
  });

  it("does not crash on an impossible day", () => {
    expect(sessionLastDay("2026-02-31")).toBe("2026-02-31");
  });
});

describe("isUpcoming", () => {
  it("stays upcoming through the whole day of a session", () => {
    expect(isUpcoming("2026-11-26T19:00", "2026-11-26")).toBe(true);
    expect(isUpcoming("2026-11-26T19:00", "2026-11-27")).toBe(false);
  });

  it("stays upcoming through the end of an incomplete date", () => {
    expect(isUpcoming("2025-11", "2025-11-30")).toBe(true);
    expect(isUpcoming("2025-11", "2025-12-01")).toBe(false);
    expect(isUpcoming("2026", "2026-12-31")).toBe(true);
  });
});

describe("compareSessionDates", () => {
  it("sorts the most recent first, treating incomplete dates as their first day", () => {
    const dates = ["2025-11", "2026-06-12", "2024", "2026-01-13T18:30"];
    expect(dates.toSorted(compareSessionDates)).toEqual([
      "2026-06-12",
      "2026-01-13T18:30",
      "2025-11",
      "2024",
    ]);
  });
});

describe("orderTalks", () => {
  const concevons = {
    id: "concevons",
    sessions: [
      { date: "2025-11" },
      { date: "2026-01-13T18:30" },
      { date: "2026-02-04T16:30" },
      { date: "2026-04-23T20:00" },
      { date: "2026-06-12" },
    ],
  };
  const bmad = {
    id: "bmad",
    sessions: [{ date: "2026-11-04" }, { date: "2026-11-26T19:00" }],
  };
  const popover = { id: "popover", sessions: [{ date: "2024-11" }] };
  const talks = [popover, concevons, bmad];

  it("puts upcoming talks first, then past talks by latest session", () => {
    const ordered = orderTalks(talks, "2026-11-20");
    expect(ordered.map(({ talk, upcoming }) => [talk.id, upcoming])).toEqual([
      ["bmad", true],
      ["concevons", false],
      ["popover", false],
    ]);
  });

  it("keeps a talk first once its last session has passed", () => {
    const ordered = orderTalks(talks, "2026-11-28");
    expect(ordered.map(({ talk, upcoming }) => [talk.id, upcoming])).toEqual([
      ["bmad", false],
      ["concevons", false],
      ["popover", false],
    ]);
  });

  it("sorts the sessions of each talk, most recent first", () => {
    const [, second] = orderTalks(talks, "2026-11-20");
    expect(second?.talk.sessions.map((session) => session.date)).toEqual([
      "2026-06-12",
      "2026-04-23T20:00",
      "2026-02-04T16:30",
      "2026-01-13T18:30",
      "2025-11",
    ]);
  });
});

/** A talk whose sessions are given as [date, upcoming] pairs. */
const talk = (slug: string, sessions: Array<[string, boolean]>) => ({
  slug,
  sessions: sessions.map(([date, upcoming]) => ({ date, upcoming })),
});

describe("getNextSession", () => {
  it("returns the earliest upcoming session across talks", () => {
    const later = talk("later", [["2027-05-10", true]]);
    const sooner = talk("sooner", [
      ["2027-06-01", true],
      ["2027-03-02", true],
      ["2026-01-10", false],
    ]);
    const next = getNextSession([later, sooner]);
    expect(next?.talk.slug).toBe("sooner");
    expect(next?.session.date).toBe("2027-03-02");
  });

  it("returns undefined when nothing is upcoming", () => {
    expect(getNextSession([talk("past", [["2026-11-26", false]])])).toBe(
      undefined,
    );
  });
});
