import { describe, expect, it } from "vitest";
import {
  experienceSchema,
  photoSchema,
  photosSchema,
  podcastSchema,
  profileSchema,
  projectFrontmatterSchema,
  recoCoverSchema,
  recoMonthFileSchema,
  recoMonthSchema,
  tagsSchema,
  talksSchema,
} from "./schemas";

const valid = {
  kind: "work",
  contract: "permanent",
  start: "2024-01",
  role: { fr: "Développeur", en: "Developer" },
  org: "AXA France",
  highlights: [{ fr: "Un point." }],
  tags: ["React", { fr: "Hébergement", en: "Hosting" }],
};

const clips = {
  name: "podcleaner-clips",
  tagline: "Découpe les extraits de films.",
  status: "usable",
  platforms: ["macos", "windows"],
  stack: ["Python 3.11/3.12", "uv", "ffmpeg", "Whisper"],
  repo: "https://github.com/IvesPower/podcleaner-clips",
  license: "MIT",
  install: "uv tool install git+https://github.com/IvesPower/podcleaner-clips",
  order: 1,
};

const rejects =
  (schema: { safeParse: (v: unknown) => { success: boolean } }) =>
  (value: unknown) =>
    !schema.safeParse(value).success;

describe("tagsSchema", () => {
  const rejected = rejects(tagsSchema);

  it("accepts an icon or a short mark", () => {
    expect(rejected({ React: { family: "framework", icon: "react" } })).toBe(
      false,
    );
    expect(rejected({ SQL: { family: "language", short: "SQL" } })).toBe(false);
  });

  it.each([
    ["both marks", { family: "tool", icon: "globe", short: "D" }],
    ["no mark", { family: "tool" }],
    ["a mark of 4 characters", { family: "tool", short: "ABCD" }],
    ["an unknown icon", { family: "tool", icon: "docker" }],
    ["an unknown family", { family: "cloud", icon: "globe" }],
  ])("rejects %s", (_case, tag) => {
    expect(rejected({ Tag: tag })).toBe(true);
  });
});

describe("experienceSchema", () => {
  const rejected = rejects(experienceSchema);

  it("accepts a logo file name and a monogram", () => {
    expect(
      rejected({ ...valid, logo: "axa-france.webp", monogram: "T3" }),
    ).toBe(false);
  });

  it("rejects a logo that is not a lowercase file name", () => {
    expect(rejected({ ...valid, logo: "AXA.png" })).toBe(true);
  });

  it("rejects a monogram longer than 3 characters", () => {
    expect(rejected({ ...valid, monogram: "ABCD" })).toBe(true);
  });

  it("accepts a valid experience", () => {
    expect(() => experienceSchema.parse(valid)).not.toThrow();
  });

  it("accepts a year-only education entry", () => {
    const { contract: _contract, ...rest } = valid;
    expect(
      experienceSchema.safeParse({
        ...rest,
        kind: "education",
        start: "2017",
        end: "2019",
      }).success,
    ).toBe(true);
  });

  it("rejects a missing role", () => {
    const { role: _role, ...rest } = valid;
    expect(rejected(rest)).toBe(true);
  });

  it('rejects an unknown kind ("job")', () => {
    expect(rejected({ ...valid, kind: "job" })).toBe(true);
  });

  it('rejects month 13 ("2024-13")', () => {
    expect(rejected({ ...valid, start: "2024-13" })).toBe(true);
  });

  it("rejects an end before the start", () => {
    expect(rejected({ ...valid, start: "2024-01", end: "2023-12" })).toBe(true);
  });

  it("rejects empty highlights", () => {
    expect(rejected({ ...valid, highlights: [] })).toBe(true);
  });

  it("rejects an unknown key", () => {
    expect(rejected({ ...valid, company: "AXA" })).toBe(true);
  });

  it("accepts an end in the start month", () => {
    expect(
      experienceSchema.safeParse({ ...valid, start: "2015-07", end: "2015-07" })
        .success,
    ).toBe(true);
  });

  it("accepts a year end in the start year", () => {
    expect(
      experienceSchema.safeParse({ ...valid, start: "2017-09", end: "2017" })
        .success,
    ).toBe(true);
  });
});

describe("projectFrontmatterSchema", () => {
  const rejected = rejects(projectFrontmatterSchema);

  it("accepts the podcleaner-clips frontmatter", () => {
    expect(() => projectFrontmatterSchema.parse(clips)).not.toThrow();
  });

  it('rejects status "done"', () => {
    expect(rejected({ ...clips, status: "done" })).toBe(true);
  });

  it("no longer accepts a theme", () => {
    expect(rejected({ ...clips, theme: "accent" })).toBe(true);
  });

  it("rejects a non-GitHub repo", () => {
    expect(rejected({ ...clips, repo: "https://gitlab.com/x" })).toBe(true);
  });

  it("rejects empty platforms", () => {
    expect(rejected({ ...clips, platforms: [] })).toBe(true);
  });

  it("accepts a missing install", () => {
    const { install: _install, ...rest } = clips;
    expect(projectFrontmatterSchema.safeParse(rest).success).toBe(true);
  });
});

describe("profileSchema", () => {
  const base = {
    jobTitle: { fr: "Développeur front" },
    worksFor: "AXA France",
    linkedin: "https://www.linkedin.com/in/juliengaudet/",
    github: "IvesPower",
    email: "julien@example.com",
  };

  it("accepts a Letterboxd username", () => {
    expect(
      profileSchema.safeParse({ ...base, letterboxd: "IvesPower" }).success,
    ).toBe(true);
  });

  it("rejects a Letterboxd username with a space", () => {
    expect(rejects(profileSchema)({ ...base, letterboxd: "ives power" })).toBe(
      true,
    );
  });

  it.each([
    ["babelio", "https://www.babelio.com/monprofil.php?id_user=1"],
    ["appleMusic", "https://music.apple.com/profile/someone"],
  ])("accepts a %s profile on its own site only", (key, url) => {
    expect(profileSchema.safeParse({ ...base, [key]: url }).success).toBe(true);
    expect(rejects(profileSchema)({ ...base, [key]: "https://a.com/x" })).toBe(
      true,
    );
  });

  it("accepts the profile", () => {
    expect(
      profileSchema.safeParse({
        jobTitle: { fr: "Développeur front" },
        worksFor: "AXA France",
        linkedin: "https://www.linkedin.com/in/juliengaudet/",
        github: "IvesPower",
        email: "julien@example.com",
      }).success,
    ).toBe(true);
  });

  it("accepts a profile without instagram", () => {
    expect(
      profileSchema.safeParse({
        jobTitle: { fr: "Développeur front" },
        worksFor: "AXA France",
        linkedin: "https://www.linkedin.com/in/juliengaudet/",
        github: "IvesPower",
        email: "julien@example.com",
      }).success,
    ).toBe(true);
  });

  it("rejects an instagram that is not a URL", () => {
    expect(
      rejects(profileSchema)({
        jobTitle: { fr: "Développeur front" },
        worksFor: "AXA France",
        linkedin: "https://www.linkedin.com/in/juliengaudet/",
        github: "IvesPower",
        email: "julien@example.com",
        instagram: "julien",
      }),
    ).toBe(true);
  });

  it("rejects a linkedin that is not a URL", () => {
    expect(
      rejects(profileSchema)({
        jobTitle: { fr: "Développeur front" },
        worksFor: "AXA France",
        linkedin: "juliengaudet",
        github: "IvesPower",
        email: "julien@example.com",
      }),
    ).toBe(true);
  });

  it("rejects a profile without job title", () => {
    expect(
      rejects(profileSchema)({
        worksFor: "AXA France",
        linkedin: "https://www.linkedin.com/in/juliengaudet/",
        github: "IvesPower",
        email: "julien@example.com",
      }),
    ).toBe(true);
  });

  it("rejects a profile without email", () => {
    expect(
      rejects(profileSchema)({
        jobTitle: { fr: "Développeur front" },
        worksFor: "AXA France",
        linkedin: "https://www.linkedin.com/in/juliengaudet/",
        github: "IvesPower",
      }),
    ).toBe(true);
  });

  it("rejects an email that is not an address", () => {
    expect(
      rejects(profileSchema)({
        jobTitle: { fr: "Développeur front" },
        worksFor: "AXA France",
        linkedin: "https://www.linkedin.com/in/juliengaudet/",
        github: "IvesPower",
        email: "not-an-email",
      }),
    ).toBe(true);
  });
});

const ok = (value: unknown) => photosSchema.safeParse(value).success;

describe("photosSchema", () => {
  const minimal = {
    id: "black-and-white",
    file: "black-and-white.jpg",
    source: "IMG_0001.jpg",
    sourceHash: "a".repeat(64),
    width: 2560,
    height: 1707,
    blurDataURL: "data:image/jpeg;base64,AAAA",
    alt: { fr: "Un lac au matin.", en: "A lake in the morning." },
  };
  const full = {
    ...minimal,
    takenAt: "2024-05-12",
    exif: {
      camera: "Fujifilm X-T5",
      lens: "XF 35mm",
      focalLength: 35,
      aperture: 2,
      exposureTime: 0.004,
      iso: 400,
    },
    caption: { fr: "Brume.", en: "Mist." },
    place: { fr: "Annecy" },
    credit: "Julien Gaudet",
  };
  it("accepts a complete photo", () => {
    expect(ok([full])).toBe(true);
  });

  it("accepts a minimal photo", () => {
    expect(ok([minimal])).toBe(true);
  });

  it("rejects an alt without en", () => {
    expect(ok([{ ...minimal, alt: { fr: "Un lac." } }])).toBe(false);
  });

  it("rejects an empty alt.fr", () => {
    expect(ok([{ ...minimal, alt: { fr: "", en: "A lake." } }])).toBe(false);
  });

  it("rejects a blank alt.fr", () => {
    expect(ok([{ ...minimal, alt: { fr: "  ", en: "A lake." } }])).toBe(false);
  });

  it("rejects an id with spaces and capitals", () => {
    expect(ok([{ ...minimal, id: "Black and White" }])).toBe(false);
  });

  it("rejects an id starting with a dash", () => {
    expect(ok([{ ...minimal, id: "-a" }])).toBe(false);
  });

  it("rejects an unknown field such as gps", () => {
    expect(ok([{ ...minimal, gps: { latitude: 45, longitude: 6 } }])).toBe(
      false,
    );
  });

  it("rejects an uppercase file name", () => {
    expect(ok([{ ...minimal, file: "Lake.JPG" }])).toBe(false);
  });

  it("rejects two entries with the same id", () => {
    const result = photosSchema.safeParse([
      minimal,
      { ...minimal, source: "IMG_0002.jpg" },
    ]);
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toContain("duplicate id");
  });

  it("rejects two entries with the same source", () => {
    const result = photosSchema.safeParse([
      minimal,
      { ...minimal, id: "other", file: "other.jpg" },
    ]);
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toContain("duplicate source");
  });
});

describe("photoSchema creditUrl", () => {
  const base = {
    id: "black-and-white",
    file: "black-and-white.jpg",
    source: "IMG_0001.jpg",
    sourceHash: "a".repeat(64),
    width: 2560,
    height: 1707,
    blurDataURL: "data:image/jpeg;base64,AAAA",
    alt: { fr: "Un lac au matin.", en: "A lake in the morning." },
  };

  it("accepts a credit URL", () => {
    expect(
      photoSchema.safeParse({
        ...base,
        creditUrl: "https://www.instagram.com/nclsdtrz/",
      }).success,
    ).toBe(true);
  });

  it("rejects a credit URL that is not a URL", () => {
    expect(
      photoSchema.safeParse({ ...base, creditUrl: "nclsdtrz" }).success,
    ).toBe(false);
  });
});

describe("profileSchema sessionize", () => {
  it("accepts a sessionize URL", () => {
    expect(
      profileSchema.safeParse({
        jobTitle: { fr: "Développeur front" },
        worksFor: "AXA France",
        linkedin: "https://www.linkedin.com/in/juliengaudet/",
        github: "IvesPower",
        email: "julien@example.com",
        sessionize: "https://sessionize.com/julien-gaudet/",
      }).success,
    ).toBe(true);
  });
});

const accepted = (value: unknown) => talksSchema.safeParse(value).success;

describe("talksSchema", () => {
  const session = {
    slug: "devlille-2026",
    event: "DevLille",
    format: "talk",
    date: "2026-06-12",
    place: { fr: "Lille", en: "Lille" },
    coSpeakers: [],
    links: [{ kind: "replay", url: "https://example.com/replay" }],
  };
  const talk = {
    slug: "web-accessible",
    title: { fr: "Un web accessible", en: "An accessible web" },
    abstract: { fr: "Résumé.", en: "Abstract." },
    sessions: [
      session,
      { ...session, slug: "devfest-2025", event: "DevFest", date: "2025-11" },
    ],
  };

  it("accepts a session logo file name and a monogram", () => {
    expect(
      talksSchema.safeParse(
        withSession({ logo: "axa-france.webp", monogram: "DL" }),
      ).success,
    ).toBe(true);
  });

  it("rejects a session logo that is not a lowercase file name", () => {
    expect(
      talksSchema.safeParse(withSession({ logo: "AXA.png" })).success,
    ).toBe(false);
  });

  it("rejects a session monogram longer than 3 characters", () => {
    expect(
      talksSchema.safeParse(withSession({ monogram: "ABCD" })).success,
    ).toBe(false);
  });
  const withSession = (extra: Record<string, unknown>) => [
    { ...talk, sessions: [{ ...session, ...extra }] },
  ];

  it("accepts a talk with two sessions", () => {
    expect(accepted([talk])).toBe(true);
  });

  it.each(["2024", "2025-11", "2026-06-12", "2026-11-26T19:00"])(
    "accepts the date %s",
    (date) => {
      expect(accepted(withSession({ date }))).toBe(true);
    },
  );

  it.each(["2026-13", "2026-11-26 19:00", "26/11/2026"])(
    "rejects the date %s",
    (date) => {
      expect(accepted(withSession({ date }))).toBe(false);
    },
  );

  it("rejects an other link without a label", () => {
    expect(
      accepted(
        withSession({ links: [{ kind: "other", url: "https://example.com" }] }),
      ),
    ).toBe(false);
  });

  it("accepts an other link with a label", () => {
    expect(
      accepted(
        withSession({
          links: [
            {
              kind: "other",
              url: "https://example.com",
              label: { fr: "Blog" },
            },
          ],
        }),
      ),
    ).toBe(true);
  });

  it("rejects a link whose URL is invalid", () => {
    expect(
      accepted(withSession({ links: [{ kind: "post", url: "not a url" }] })),
    ).toBe(false);
  });

  it("rejects a talk without sessions", () => {
    expect(accepted([{ ...talk, sessions: [] }])).toBe(false);
  });

  it("rejects a session whose slug is the slug of a talk", () => {
    const result = talksSchema.safeParse([
      { ...talk, slug: "devlille-2026", sessions: [session] },
    ]);
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.message)).toContain(
      'duplicate slug "devlille-2026"',
    );
  });

  it("rejects two sessions of different talks with the same slug", () => {
    const result = talksSchema.safeParse([
      talk,
      { ...talk, slug: "other-talk", sessions: [session] },
    ]);
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toContain("duplicate slug");
  });

  it("rejects an unknown session field", () => {
    expect(accepted(withSession({ slides: "https://example.com" }))).toBe(
      false,
    );
  });
});

describe("podcastSchema", () => {
  const podcast = {
    feed: "https://anchor.fm/s/104d95800/podcast/rss",
    hosts: ["Julien Gaudet"],
    tagline: { fr: "Un podcast.", en: "A podcast." },
    intro: { fr: "Intro.", en: "Intro." },
    listen: [{ platform: "spotify", url: "https://open.spotify.com/show/x" }],
    follow: [
      {
        network: "instagram",
        handle: "@podcast",
        url: "https://www.instagram.com/podcast/",
      },
    ],
  };

  it("accepts the podcast", () => {
    expect(podcastSchema.safeParse(podcast).success).toBe(true);
  });

  it("rejects an empty listen list", () => {
    expect(podcastSchema.safeParse({ ...podcast, listen: [] }).success).toBe(
      false,
    );
  });

  it("rejects an unknown network", () => {
    expect(
      podcastSchema.safeParse({
        ...podcast,
        follow: [{ ...podcast.follow[0], network: "x" }],
      }).success,
    ).toBe(false);
  });
});

const month = (items: unknown[], extra: object = {}) => ({ items, ...extra });

const cover = (file: string) =>
  recoCoverSchema.safeParse({ file, width: 1, height: 1 }).success;

describe("recommendations", () => {
  const film = {
    id: "perfect-days",
    category: "film",
    title: { fr: "Perfect Days" },
    year: 2023,
    creator: "Wim Wenders",
    rating: 4.5,
    favorite: true,
    url: "https://letterboxd.com/ivespower/film/perfect-days/",
    cover: {
      file: "recommandations/2026-12/perfect-days.webp",
      width: 400,
      height: 600,
    },
  };

  it("parses a valid month", () => {
    const parsed = recoMonthSchema.parse(month([film]));
    expect(parsed.items[0]?.favorite).toBe(true);
  });

  it("defaults favorite to false", () => {
    const { favorite: _, ...plain } = film;
    expect(recoMonthSchema.parse(month([plain])).items[0]?.favorite).toBe(
      false,
    );
  });

  it.each([4.3, 0, 5.5])("rejects the rating %s", (rating) => {
    expect(
      recoMonthSchema.safeParse(month([{ ...film, rating }])).success,
    ).toBe(false);
  });

  it("refuses a favorite rated 2.5 or less", () => {
    const result = recoMonthSchema.safeParse(month([{ ...film, rating: 2.5 }]));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["items", 0, "favorite"]);
    expect(result.error?.issues[0]?.message).toBe(
      "a favorite must be rated above 2.5",
    );
  });

  it.each(["2026-13-01", "28/12/2026"])(
    "refuses the publication day %s",
    (publishedOn) => {
      const result = recoMonthSchema.safeParse({
        ...month([film]),
        publishedOn,
      });
      expect(result.success).toBe(false);
    },
  );

  it("refuses two items with the same id", () => {
    const dune = { ...film, id: "dune", favorite: false };
    const result = recoMonthSchema.safeParse(month([dune, dune]));
    expect(result.error?.issues[0]?.message).toBe('duplicate item "dune"');
  });

  const playlist = (url: string) =>
    recoMonthSchema.safeParse(
      month([], { playlist: { url, cover: film.cover } }),
    ).success;

  it("accepts only covers of the recommendations folders", () => {
    expect(cover("photos/x.webp")).toBe(false);
    expect(cover("recommandations/2026-12/perfect-days.webp")).toBe(true);
    expect(cover("recommandations/recap/2026/digger.webp")).toBe(true);
  });

  it("names month files YYYY-MM.json", () => {
    expect(recoMonthFileSchema.safeParse("2026-12.json").success).toBe(true);
    expect(recoMonthFileSchema.safeParse("2026-13.json").success).toBe(false);
    expect(recoMonthFileSchema.safeParse("decembre.json").success).toBe(false);
  });

  it("takes a playlist on Apple Music only", () => {
    expect(playlist("https://music.apple.com/fr/playlist/x/pl.1")).toBe(true);
    expect(playlist("https://open.spotify.com/playlist/1")).toBe(false);
  });
});
