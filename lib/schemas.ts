import { z } from "zod";

/**
 * Shape of everything under `content/`. Content types are derived from these
 * schemas and declared nowhere else.
 */

const nonEmpty = z.string().trim().min(1);

/** A translatable text; a missing `en` falls back to French. */
export const localizedTextSchema = z.strictObject({
  fr: nonEmpty,
  en: nonEmpty.optional(),
});
export type LocalizedText = z.infer<typeof localizedTextSchema>;

/** A plain string (the same in every language) or a localized text. */
export const textSchema = z.union([nonEmpty, localizedTextSchema]);
export type Text = z.infer<typeof textSchema>;

/** A year (`2017`) or a month (`2024-01`). */
export const periodDateSchema = z
  .string()
  .regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, "expected YYYY or YYYY-MM");
export type PeriodDate = z.infer<typeof periodDateSchema>;

// A year-only start begins in January, a year-only end finishes in December.
const startMonth = (date: string) => (date.length === 4 ? `${date}-01` : date);
const endMonth = (date: string) => (date.length === 4 ? `${date}-12` : date);

/** An organisation logo: a lowercase file name in `public/experience/`. */
const logoFileSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*\.(webp|png|svg)$/,
    "expected a lowercase file name in public/experience/",
  );

/** One to three characters, shown when there is no logo. */
const monogramSchema = z.string().min(1).max(3);

export const experienceSchema = z
  .strictObject({
    kind: z.enum(["work", "education"]),
    contract: z.enum(["permanent", "fixed-term", "freelance"]).optional(),
    start: periodDateSchema,
    end: periodDateSchema.optional(),
    role: localizedTextSchema,
    org: textSchema,
    place: localizedTextSchema.optional(),
    highlights: z.array(localizedTextSchema).min(1),
    tags: z.array(textSchema),
    /** A file of `public/experience/`; without it, the monogram is shown. */
    logo: logoFileSchema.optional(),
    /** Overrides the initials of the organisation. */
    monogram: monogramSchema.optional(),
  })
  .refine(
    ({ start, end }) => end === undefined || endMonth(end) >= startMonth(start),
    { message: "end is before start", path: ["end"] },
  );
export type Experience = z.infer<typeof experienceSchema>;

export const experiencesSchema = z.array(experienceSchema);

/** The families of tags, in display order. */
export const TAG_FAMILIES = [
  "language",
  "framework",
  "method",
  "tool",
] as const;
export type TagFamily = (typeof TAG_FAMILIES)[number];

/** The icons drawn in `components/experience/tag-icon.tsx`. */
export const TAG_ICONS = [
  "react",
  "database",
  "cycle",
  "check",
  "spark",
  "globe",
  "server",
  "chat",
  "chip",
] as const;
export type TagIcon = (typeof TAG_ICONS)[number];

const tagFamilySchema = z.enum(TAG_FAMILIES);

/** The family and the mark of each tag, by its French text. */
export const tagsSchema = z.record(
  nonEmpty,
  z.union([
    z.strictObject({ family: tagFamilySchema, icon: z.enum(TAG_ICONS) }),
    z.strictObject({ family: tagFamilySchema, short: monogramSchema }),
  ]),
);
export type Tags = z.infer<typeof tagsSchema>;

export const projectFrontmatterSchema = z.strictObject({
  name: nonEmpty,
  tagline: nonEmpty,
  status: z.enum(["in-development", "usable", "archived"]),
  platforms: z.array(z.enum(["macos", "windows", "linux"])).min(1),
  stack: z.array(nonEmpty).min(1),
  repo: z.url().startsWith("https://github.com/"),
  license: nonEmpty,
  install: nonEmpty.optional(),
  order: z.int(),
});
export type ProjectFrontmatter = z.infer<typeof projectFrontmatterSchema>;

export const profileSchema = z.strictObject({
  /** Job title, shown in structured data and share images. */
  jobTitle: localizedTextSchema,
  /** Employer name, for the `Person` structured data. */
  worksFor: nonEmpty,
  linkedin: z.url(),
  github: nonEmpty,
  email: z.email(),
  instagram: z.url().optional(),
  sessionize: z.url().optional(),
  /** Letterboxd username: the 404 shows the last film rated there. */
  letterboxd: z
    .string()
    .regex(/^[A-Za-z0-9_]+$/, "expected a Letterboxd username")
    .optional(),
  /** Profiles linked from the recommendations, shown only when given. */
  babelio: z.url({ hostname: /^(www\.)?babelio\.com$/ }).optional(),
  appleMusic: z.url({ hostname: /^music\.apple\.com$/ }).optional(),
});
export type Profile = z.infer<typeof profileSchema>;

const slug = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const photoIdSchema = z.string().regex(slug, "expected a kebab-case id");

/** Shooting data kept from the original; never contains GPS. */
export const photoExifSchema = z.strictObject({
  camera: nonEmpty.optional(),
  lens: nonEmpty.optional(),
  /** Focal length in millimetres. */
  focalLength: z.number().positive().optional(),
  aperture: z.number().positive().optional(),
  /** Exposure time in seconds. */
  exposureTime: z.number().positive().optional(),
  iso: z.int().positive().optional(),
});
export type PhotoExif = z.infer<typeof photoExifSchema>;

export const photoSchema = z.strictObject({
  id: photoIdSchema,
  /** Name of the served file under `public/photos/`, kept by the script. */
  file: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*\.jpg$/, "expected <id>.jpg"),
  /** Name of the original file the photo comes from. */
  source: nonEmpty,
  sourceHash: z.string().regex(/^[0-9a-f]{64}$/, "expected a SHA-256 hex"),
  width: z.int().positive(),
  height: z.int().positive(),
  blurDataURL: z.templateLiteral(["data:image/", z.string()]),
  takenAt: z
    .string()
    .regex(
      /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
      "expected YYYY-MM-DD",
    )
    .optional(),
  exif: photoExifSchema.optional(),
  alt: z.strictObject({ fr: nonEmpty, en: nonEmpty }),
  caption: localizedTextSchema.optional(),
  place: localizedTextSchema.optional(),
  credit: nonEmpty.optional(),
  creditUrl: z.url().optional(),
});
export type Photo = z.infer<typeof photoSchema>;

export const photosSchema = z
  .array(photoSchema)
  .superRefine((photos, ctx) => {
    const seen = new Set<string>();
    photos.forEach(({ id }, index) => {
      if (seen.has(id)) {
        ctx.addIssue({
          code: "custom",
          message: `duplicate id "${id}"`,
          path: [index, "id"],
        });
      }
      seen.add(id);
    });
  })
  .superRefine((photos, ctx) => {
    const seen = new Set<string>();
    photos.forEach(({ source }, index) => {
      if (seen.has(source)) {
        ctx.addIssue({
          code: "custom",
          message: `duplicate source "${source}"`,
          path: [index, "source"],
        });
      }
      seen.add(source);
    });
  });

/** A year, a month, a day, or a day with a start time (Paris time). */
export const sessionDateSchema = z
  .string()
  .regex(
    /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01])(T([01]\d|2[0-3]):[0-5]\d)?)?)?$/,
    "expected YYYY, YYYY-MM, YYYY-MM-DD or YYYY-MM-DDTHH:mm",
  );
export type SessionDate = z.infer<typeof sessionDateSchema>;

/** Last film rated on Letterboxd, read from the public RSS feed. */
export const lastFilmSchema = z.strictObject({
  title: nonEmpty,
  year: z.int().min(1870),
  watchedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD"),
  rating: z.number().min(0.5).max(5).multipleOf(0.5),
  /** Letterboxd page of the review. */
  reviewUrl: z.url(),
  /** Poster on the Letterboxd image host (a.ltrbxd.com), if any. */
  posterUrl: z.url().optional(),
});
export type LastFilm = z.infer<typeof lastFilmSchema>;

export const recoCategorySchema = z.enum(["film", "series", "book", "game"]);
export type RecoCategory = z.infer<typeof recoCategorySchema>;

/** A cover written by `pnpm recos:add` or `pnpm lists:sync` under `public/`. */
export const recoCoverSchema = z.strictObject({
  file: z
    .string()
    .regex(
      /^recommandations\/(\d{4}-(0[1-9]|1[0-2])|recap\/\d{4})\/[a-z0-9]+(-[a-z0-9]+)*\.webp$/,
      "expected recommandations/<YYYY-MM or recap/YYYY>/<id>.webp",
    ),
  width: z.int().positive(),
  height: z.int().positive(),
});
export type RecoCover = z.infer<typeof recoCoverSchema>;

/** Out of 5, by half stars. */
export const recoRatingSchema = z.number().min(0.5).max(5).multipleOf(0.5);

export const recoItemSchema = z
  .strictObject({
    id: z.string().regex(slug, "expected a kebab-case id"),
    category: recoCategorySchema,
    title: localizedTextSchema,
    year: z.int(),
    /** Director, author or studio. */
    creator: nonEmpty,
    /** Where a series or a game is found, e.g. "Apple TV+". */
    platform: nonEmpty.optional(),
    rating: recoRatingSchema,
    favorite: z.boolean().default(false),
    /** Julien's one sentence. */
    note: localizedTextSchema.optional(),
    url: z.url(),
    cover: recoCoverSchema,
  })
  .refine(({ favorite, rating }) => !favorite || rating > 2.5, {
    message: "a favorite must be rated above 2.5",
    path: ["favorite"],
  });
export type RecoItem = z.infer<typeof recoItemSchema>;

/** One file of `content/recommandations/`, named by its month. */
export const recoMonthSchema = z.strictObject({
  /** The day the month comes out: the home page announces it for a week. */
  publishedOn: z.iso.date().optional(),
  playlist: z
    .strictObject({
      url: z.url().startsWith("https://music.apple.com/"),
      cover: recoCoverSchema,
    })
    .optional(),
  items: z.array(recoItemSchema).superRefine((items, ctx) => {
    const seen = new Set<string>();
    items.forEach(({ id }, index) => {
      if (seen.has(id)) {
        ctx.addIssue({
          code: "custom",
          message: `duplicate item "${id}"`,
          path: [index, "id"],
        });
      }
      seen.add(id);
    });
  }),
});
export type RecoMonth = z.infer<typeof recoMonthSchema>;

export const recoMonthFileSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])\.json$/, "expected YYYY-MM.json");

/** A poster on image.tmdb.org, e.g. "/abc.jpg". */
export const tmdbPosterPathSchema = z
  .string()
  .regex(/^\/[\w-]+\.(jpg|png|webp)$/, "expected a TMDB poster path");

/** What TMDB says of a film; the English title is the Letterboxd one. */
export const tmdbFilmSchema = z.strictObject({
  id: z.int().positive(),
  /** French title. */
  title: nonEmpty,
  poster: z
    .strictObject({ fr: tmdbPosterPathSchema, en: tmdbPosterPathSchema })
    .optional(),
});
export type TmdbFilm = z.infer<typeof tmdbFilmSchema>;

/** A film of a yearly Letterboxd list, in its rank. */
export const recapFilmSchema = z.strictObject({
  rank: z.int().positive(),
  title: nonEmpty,
  year: z.int(),
  url: z.url(),
  rating: recoRatingSchema.optional(),
  /** Poster chosen by hand: it wins over the TMDB one. */
  cover: recoCoverSchema.optional(),
  tmdb: tmdbFilmSchema.optional(),
});
export type RecapFilm = z.infer<typeof recapFilmSchema>;

/** `content/recommandations/recap/<YYYY>.json`, written by `pnpm lists:sync`. */
export const recapSchema = z.strictObject({
  topFilms: z.array(recapFilmSchema),
  catchUps: z.array(recapFilmSchema),
});
export type Recap = z.infer<typeof recapSchema>;

/** A poster of a podcast season, under `public/podcast/`. */
const seasonCoverSchema = recoCoverSchema.extend({
  file: z
    .string()
    .regex(
      /^podcast\/saison-[1-9]\d*\/[a-z0-9]+(-[a-z0-9]+)*\.webp$/,
      "expected podcast/saison-<n>/<title>.webp",
    ),
});

/** `content/podcast-saisons/<n>.json`, written by `pnpm lists:sync`. */
export const podcastSeasonSchema = z.strictObject({
  films: z
    .array(recapFilmSchema.extend({ cover: seasonCoverSchema.optional() }))
    .min(1),
});
export type PodcastSeason = z.infer<typeof podcastSeasonSchema>;

export const talkFormatSchema = z.enum([
  "talk",
  "keynote",
  "bof",
  "meetup",
  "round-table",
]);
export type TalkFormat = z.infer<typeof talkFormatSchema>;

export const talkLinkSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.enum([
      "replay",
      "interview",
      "slides",
      "feedback",
      "session-page",
      "tickets",
      "post",
    ]),
    url: z.url(),
  }),
  z.strictObject({
    kind: z.literal("other"),
    url: z.url(),
    label: localizedTextSchema,
  }),
]);
export type TalkLink = z.infer<typeof talkLinkSchema>;

export const talkSessionSchema = z.strictObject({
  slug: z.string().regex(slug, "expected a kebab-case slug"),
  event: textSchema,
  title: localizedTextSchema.optional(),
  format: talkFormatSchema,
  date: sessionDateSchema,
  place: localizedTextSchema,
  coSpeakers: z.array(nonEmpty),
  language: z.enum(["fr", "en"]).optional(),
  note: localizedTextSchema.optional(),
  links: z.array(talkLinkSchema),
  photos: z.array(photoIdSchema).optional(),
  /** Event or organiser logo, a file of `public/experience/`. */
  logo: logoFileSchema.optional(),
  /** Overrides the initials of the event. */
  monogram: monogramSchema.optional(),
});
export type TalkSession = z.infer<typeof talkSessionSchema>;

export const talkSchema = z.strictObject({
  slug: z.string().regex(slug, "expected a kebab-case slug"),
  title: localizedTextSchema,
  abstract: localizedTextSchema,
  sessions: z.array(talkSessionSchema).min(1),
});
export type Talk = z.infer<typeof talkSchema>;

/** Talk and session slugs share one namespace within the file. */
export const talksSchema = z.array(talkSchema).superRefine((talks, ctx) => {
  const seen = new Set<string>();
  const check = (value: string, path: (string | number)[]) => {
    if (seen.has(value)) {
      ctx.addIssue({
        code: "custom",
        message: `duplicate slug "${value}"`,
        path,
      });
    }
    seen.add(value);
  };
  talks.forEach((talk, talkIndex) => {
    check(talk.slug, [talkIndex, "slug"]);
    talk.sessions.forEach((session, sessionIndex) => {
      check(session.slug, [talkIndex, "sessions", sessionIndex, "slug"]);
    });
  });
});

export const podcastSchema = z.strictObject({
  feed: z.url(),
  hosts: z.array(nonEmpty).min(1),
  tagline: localizedTextSchema,
  intro: localizedTextSchema,
  listen: z
    .array(
      z.strictObject({
        platform: z.enum(["spotify", "apple-podcasts", "deezer", "youtube"]),
        url: z.url(),
      }),
    )
    .min(1),
  follow: z.array(
    z.strictObject({
      network: z.enum([
        "instagram",
        "twitch",
        "tiktok",
        "letterboxd",
        "linktree",
      ]),
      handle: nonEmpty,
      url: z.url(),
    }),
  ),
});
export type Podcast = z.infer<typeof podcastSchema>;

export const episodeSchema = z.strictObject({
  title: nonEmpty,
  publishedAt: z.iso.datetime(),
  durationSeconds: z.int().positive().optional(),
  excerpt: z.string(),
  /** The whole description, one paragraph after another. */
  description: z.array(nonEmpty),
  url: z.url(),
});
export type Episode = z.infer<typeof episodeSchema>;

/** The sections a home poster can lead to. */
export const homeSectionSchema = z.enum([
  "experience",
  "talks",
  "projects",
  "photo",
  "podcast",
  "recommendations",
]);
export type HomeSection = z.infer<typeof homeSectionSchema>;

/** A photo of a collection, or a file under `public/home/` or `public/podcast/`. */
export const posterImageSchema = z.union([
  z.strictObject({
    collection: z.enum(["photos", "conferences"]),
    id: photoIdSchema,
  }),
  z.strictObject({
    file: z
      .string()
      .regex(
        /^(home|podcast)\/[a-z0-9]+(-[a-z0-9]+)*\.(jpg|webp)$/,
        "expected home/<name>.jpg|webp or podcast/<name>.jpg|webp",
      ),
    width: z.int().positive(),
    height: z.int().positive(),
  }),
]);
export type PosterImage = z.infer<typeof posterImageSchema>;

export const posterSchema = z.strictObject({
  section: homeSectionSchema,
  kicker: localizedTextSchema,
  title: localizedTextSchema,
  description: localizedTextSchema,
  cta: localizedTextSchema,
  image: posterImageSchema.optional(),
  fit: z.enum(["cover", "contain"]),
});
export type Poster = z.infer<typeof posterSchema>;

export const homeSchema = z.strictObject({
  hero: z.strictObject({
    heading: localizedTextSchema,
    intro: localizedTextSchema,
  }),
  posters: z
    .array(posterSchema)
    .min(1)
    .superRefine((posters, ctx) => {
      const seen = new Set<string>();
      posters.forEach(({ section }, index) => {
        if (seen.has(section)) {
          ctx.addIssue({
            code: "custom",
            message: `duplicate section "${section}"`,
            path: [index, "section"],
          });
        }
        seen.add(section);
      });
    }),
});
export type Home = z.infer<typeof homeSchema>;
