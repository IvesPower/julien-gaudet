import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import type { z } from "zod";
import type { AppLocale, AppPathname } from "@/i18n/routing";
import {
  type PhotoCollection,
  photoCollections,
} from "@/lib/photos/collections";
import { getEpisodes } from "@/lib/podcast-feed";
import { getLatestCovers, type ResolvedCover } from "@/lib/recommendations";
import {
  type Episode,
  type Experience,
  experiencesSchema,
  type HomeSection,
  homeSchema,
  type PeriodDate,
  type Photo,
  photosSchema,
  type Podcast,
  podcastSchema,
  type Profile,
  profileSchema,
  type ProjectFrontmatter,
  projectFrontmatterSchema,
  type SessionDate,
  type Talk,
  type TalkFormat,
  type TalkLink,
  type TagFamily,
  TAG_FAMILIES,
  type TagIcon,
  type Tags,
  tagsSchema,
  talksSchema,
  type Text,
} from "@/lib/schemas";
import { isUpcoming, orderTalks, todayInParis } from "@/lib/talks";
import { featuredSession } from "@/lib/talks-nav";

/**
 * Reads `content/` at build time, validates it and resolves every text in the
 * page language. Server-only: pages call these functions while prerendering.
 */

const defaultContentDir = path.join(process.cwd(), "content");

/** A text in the page language, or in French when no translation exists. */
export type ResolvedText = { text: string; lang: AppLocale };

/** What is drawn next to a tag: an icon, or one to three characters. */
export type TagMark = { icon: TagIcon } | { short: string };

export type ResolvedTagFamily = {
  family: TagFamily;
  tags: { label: ResolvedText; mark: TagMark }[];
};

export type ResolvedExperience = {
  /** Page anchor, the same in every language. */
  slug: string;
  kind: Experience["kind"];
  contract?: Experience["contract"];
  start: PeriodDate;
  end?: PeriodDate;
  role: ResolvedText;
  org: ResolvedText;
  place?: ResolvedText;
  highlights: ResolvedText[];
  tags: ResolvedText[];
  /** The tags by family, without the empty families. */
  tagFamilies: ResolvedTagFamily[];
  /** Public URL of the organisation logo. */
  logo?: string;
  /** Shown when there is no logo. */
  monogram: string;
};

/** Invalid content: the message names the file and the field. */
export class ContentError extends Error {
  constructor(file: string, field: string, message: string) {
    super(field ? `${file}: ${field}: ${message}` : `${file}: ${message}`);
    this.name = "ContentError";
  }
}

export function resolveText(value: Text, locale: AppLocale): ResolvedText {
  if (typeof value === "string") return { text: value, lang: locale };
  const translated = value[locale];
  return translated === undefined
    ? { text: value.fr, lang: "fr" }
    : { text: translated, lang: locale };
}

/** Parses `data` with `schema`, or throws a ContentError for `file`. */
export function validate<T>(
  schema: z.ZodType<T>,
  data: unknown,
  file: string,
): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  throw new ContentError(
    file,
    issue ? issue.path.join(".") : "",
    issue?.message ?? "invalid",
  );
}

async function readJson(contentDir: string, file: string): Promise<unknown> {
  return JSON.parse(await readFile(path.join(contentDir, file), "utf8"));
}

// Compares periods as strings: a year sorts as its first month for the start
// and its last month for the end; an ongoing period is the most recent.
const startKey = (e: Experience) =>
  e.start.length === 4 ? `${e.start}-01` : e.start;
const endKey = (e: Experience) =>
  e.end === undefined ? "9999-12" : e.end.length === 4 ? `${e.end}-12` : e.end;

function newestFirst(a: Experience, b: Experience): number {
  return (
    startKey(b).localeCompare(startKey(a)) || endKey(b).localeCompare(endKey(a))
  );
}

/** Throws a ContentError naming `field` when `public/<dir>/<name>` is missing. */
export async function assertPublicFile(
  publicDir: string,
  dir: string,
  name: string,
  contentFile: string,
  field: string,
): Promise<void> {
  try {
    await access(path.join(publicDir, dir, name));
  } catch {
    throw new ContentError(
      contentFile,
      field,
      `missing file public/${dir}/${name}`,
    );
  }
}

/** "Lesaffre · Phileo", "2023-12" → "lesaffre-phileo-2023". */
export function experienceSlug(
  org: Experience["org"],
  start: PeriodDate,
): string {
  const name = typeof org === "string" ? org : org.fr;
  const kebab = name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${kebab}-${start.slice(0, 4)}`;
}

/** Initials of the first two words: "Néo Carbone" → "NC". */
export function monogramOf(orgText: string): string {
  return orgText
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

/** The French text of a tag: its key in `tags.json`. */
const tagKey = (tag: Text) => resolveText(tag, "fr").text;

function resolveTagFamilies(
  tags: readonly Text[],
  known: Tags,
  locale: AppLocale,
): ResolvedTagFamily[] {
  return TAG_FAMILIES.map((family) => ({
    family,
    tags: tags.flatMap((tag) => {
      const entry = known[tagKey(tag)];
      if (entry?.family !== family) return [];
      const mark =
        "icon" in entry ? { icon: entry.icon } : { short: entry.short };
      return [{ label: resolveText(tag, locale), mark }];
    }),
  })).filter((group) => group.tags.length > 0);
}

function resolveExperience(
  e: Experience,
  tags: Tags,
  locale: AppLocale,
): ResolvedExperience {
  const org = resolveText(e.org, locale);
  return {
    slug: experienceSlug(e.org, e.start),
    kind: e.kind,
    contract: e.contract,
    start: e.start,
    end: e.end,
    role: resolveText(e.role, locale),
    org,
    place: e.place && resolveText(e.place, locale),
    highlights: e.highlights.map((h) => resolveText(h, locale)),
    tags: e.tags.map((t) => resolveText(t, locale)),
    tagFamilies: resolveTagFamilies(e.tags, tags, locale),
    logo: e.logo && `/experience/${e.logo}`,
    monogram: e.monogram ?? monogramOf(resolveText(e.org, "fr").text),
  };
}

const isFreelance = (e: Experience) => e.contract === "freelance";

/** The timeline, newest first, split into jobs, freelance work and education. */
export async function getExperiences(
  locale: AppLocale,
  contentDir: string = defaultContentDir,
  publicDir: string = path.join(process.cwd(), "public"),
): Promise<{
  work: ResolvedExperience[];
  freelance: ResolvedExperience[];
  education: ResolvedExperience[];
}> {
  const file = "parcours.json";
  const raw = validate(
    experiencesSchema,
    await readJson(contentDir, file),
    file,
  );
  const tagsFile = "tags.json";
  const tags = validate(
    tagsSchema,
    await readJson(contentDir, tagsFile),
    tagsFile,
  );
  const seen = new Set<string>();
  await Promise.all(
    raw.map(async (e, index) => {
      if (e.logo === undefined) return;
      await assertPublicFile(
        publicDir,
        "experience",
        e.logo,
        file,
        `${index}.logo`,
      );
    }),
  );
  raw.forEach((e, index) => {
    const slug = experienceSlug(e.org, e.start);
    if (seen.has(slug)) {
      throw new ContentError(
        file,
        `${index}.org`,
        `duplicate anchor ${slug}: two entries share an organisation and a start year`,
      );
    }
    seen.add(slug);
    const unknown = e.tags.map(tagKey).find((key) => !Object.hasOwn(tags, key));
    if (unknown !== undefined) {
      throw new ContentError(
        file,
        `${index}.tags`,
        `unknown tag "${unknown}": describe it in content/${tagsFile}`,
      );
    }
  });
  const entries = raw.toSorted(newestFirst); // stable: a full tie keeps the file order
  const group = (belongs: (e: Experience) => boolean) =>
    entries.filter(belongs).map((e) => resolveExperience(e, tags, locale));
  return {
    work: group((e) => e.kind === "work" && !isFreelance(e)),
    freelance: group((e) => e.kind === "work" && isFreelance(e)),
    education: group((e) => e.kind === "education"),
  };
}

export type ResolvedProject = Omit<ProjectFrontmatter, "tagline"> & {
  slug: string;
  tagline: ResolvedText;
  /** Language of the MDX file whose body is shown. */
  contentLocale: AppLocale;
};

/** Frontmatter fields that must be the same in every language file. */
const neutralFields = [
  "name",
  "status",
  "platforms",
  "stack",
  "repo",
  "license",
  "install",
  "order",
] as const satisfies ReadonlyArray<keyof ProjectFrontmatter>;

// A slug is lowercase words joined by hyphens: it becomes the page anchor and
// part of the MDX import path.
const projectFile = /^([a-z0-9]+(?:-[a-z0-9]+)*)\.(fr|en)\.mdx$/;

async function readFrontmatter(
  contentDir: string,
  file: string,
): Promise<ProjectFrontmatter> {
  const source = await readFile(path.join(contentDir, file), "utf8");
  return validate(projectFrontmatterSchema, matter(source).data, file);
}

async function loadProject(
  contentDir: string,
  slug: string,
  langs: ReadonlySet<AppLocale>,
  locale: AppLocale,
): Promise<ResolvedProject> {
  const file = (lang: AppLocale) => `projets/${slug}.${lang}.mdx`;
  if (!langs.has("fr")) {
    throw new ContentError(file("en"), "", "missing French source");
  }
  const fr = await readFrontmatter(contentDir, file("fr"));
  const en = langs.has("en")
    ? await readFrontmatter(contentDir, file("en"))
    : undefined;
  if (en) {
    for (const field of neutralFields) {
      if (JSON.stringify(en[field]) !== JSON.stringify(fr[field])) {
        throw new ContentError(
          file("en"),
          field,
          "differs from the French file",
        );
      }
    }
  }
  const contentLocale: AppLocale = locale === "en" && en ? "en" : "fr";
  const { tagline, ...neutral } = contentLocale === "en" && en ? en : fr;
  return {
    ...neutral,
    slug,
    tagline: { text: tagline, lang: contentLocale },
    contentLocale,
  };
}

/** The projects, in display order, each resolved in the page language. */
export async function getProjects(
  locale: AppLocale,
  contentDir: string = defaultContentDir,
): Promise<ResolvedProject[]> {
  const names = await readdir(path.join(contentDir, "projets"));
  const files = new Map<string, Set<AppLocale>>();
  for (const name of names) {
    // Other files (a README, notes) are ignored, but a misnamed MDX file would
    // silently drop a project: fail instead.
    if (!name.endsWith(".mdx")) continue;
    const [, slug, lang] = projectFile.exec(name) ?? [];
    if (!slug || (lang !== "fr" && lang !== "en")) {
      throw new ContentError(
        `projets/${name}`,
        "",
        "expected <slug>.fr.mdx or <slug>.en.mdx",
      );
    }
    const langs = files.get(slug) ?? new Set<AppLocale>();
    langs.add(lang);
    files.set(slug, langs);
  }

  const projects = await Promise.all(
    Array.from(files, ([slug, langs]) =>
      loadProject(contentDir, slug, langs, locale),
    ),
  );
  return projects.toSorted(
    (a, b) => a.order - b.order || a.slug.localeCompare(b.slug),
  );
}

export async function getProfile(
  contentDir: string = defaultContentDir,
): Promise<Profile> {
  const file = "profile.json";
  return validate(profileSchema, await readJson(contentDir, file), file);
}

export type ResolvedPhoto = {
  id: string;
  /** Public URL of the served file: "/<publicSubdir>/<id>.jpg". */
  src: string;
  width: number;
  height: number;
  blurDataURL: `data:image/${string}`;
  takenAt?: string;
  exif?: Photo["exif"];
  alt: string;
  caption?: ResolvedText;
  place?: ResolvedText;
  credit?: string;
  creditUrl?: string;
};

async function loadPhotoCollection(
  collection: PhotoCollection,
  locale: AppLocale,
  contentDir: string,
  publicDir: string,
  checkFiles = true,
): Promise<ResolvedPhoto[]> {
  const { json: file, publicSubdir } = photoCollections[collection];
  const photos = validate(photosSchema, await readJson(contentDir, file), file);
  return Promise.all(
    photos.map(async (p, index) => {
      if (p.file !== `${p.id}.jpg`) {
        throw new ContentError(
          file,
          `${index}.file`,
          "expected <id>.jpg: run pnpm photos:meta",
        );
      }
      if (checkFiles) {
        try {
          await access(path.join(publicDir, publicSubdir, p.file));
        } catch {
          throw new ContentError(
            file,
            `${index}.file`,
            `missing file public/${publicSubdir}/${p.file}`,
          );
        }
      }
      return {
        id: p.id,
        src: `/${publicSubdir}/${p.file}`,
        width: p.width,
        height: p.height,
        blurDataURL: p.blurDataURL,
        takenAt: p.takenAt,
        exif: p.exif,
        alt: p.alt[locale],
        caption: p.caption && resolveText(p.caption, locale),
        place: p.place && resolveText(p.place, locale),
        credit: p.credit,
        creditUrl: p.creditUrl,
      };
    }),
  );
}

/** The gallery photos in file order, each resolved in the page language. */
export function getPhotos(
  locale: AppLocale,
  contentDir: string = defaultContentDir,
  publicDir: string = path.join(process.cwd(), "public"),
): Promise<ResolvedPhoto[]> {
  return loadPhotoCollection("gallery", locale, contentDir, publicDir);
}

/** The conference photos, indexed by id. */
export async function getConferencePhotos(
  locale: AppLocale,
  contentDir: string = defaultContentDir,
  publicDir: string = path.join(process.cwd(), "public"),
): Promise<Map<string, ResolvedPhoto>> {
  const photos = await loadPhotoCollection(
    "conferences",
    locale,
    contentDir,
    publicDir,
  );
  return new Map(photos.map((photo) => [photo.id, photo]));
}

export type ResolvedTalkLink = {
  kind: TalkLink["kind"];
  url: string;
  label?: ResolvedText;
};

export type ResolvedTalkSession = {
  slug: string;
  event: ResolvedText;
  title?: ResolvedText;
  format: TalkFormat;
  date: SessionDate;
  place: ResolvedText;
  coSpeakers: string[];
  language?: AppLocale;
  note?: ResolvedText;
  links: ResolvedTalkLink[];
  photos: ResolvedPhoto[];
  upcoming: boolean;
  /** Public URL of the event logo. */
  logo?: string;
  /** Shown when there is no logo. */
  monogram: string;
};

export type ResolvedTalk = {
  slug: string;
  title: ResolvedText;
  abstract: ResolvedText;
  /** Most recent first. */
  sessions: ResolvedTalkSession[];
  /** True while at least one session is still to come. */
  upcoming: boolean;
  /** Index of the session opened with the talk (see `featuredSession`). */
  featured: number;
};

function resolveSession(
  session: Talk["sessions"][number],
  talkIndex: number,
  sessionIndex: number,
  locale: AppLocale,
  today: string,
  photoIndex: Map<string, ResolvedPhoto>,
): ResolvedTalkSession {
  const photos = (session.photos ?? []).map((id) => {
    const photo = photoIndex.get(id);
    if (!photo) {
      throw new ContentError(
        "conferences.json",
        `${talkIndex}.sessions.${sessionIndex}.photos`,
        `unknown photo "${id}"`,
      );
    }
    return photo;
  });
  const upcoming = isUpcoming(session.date, today);
  return {
    slug: session.slug,
    event: resolveText(session.event, locale),
    title: session.title && resolveText(session.title, locale),
    format: session.format,
    date: session.date,
    place: resolveText(session.place, locale),
    coSpeakers: session.coSpeakers,
    language: session.language,
    note: session.note && resolveText(session.note, locale),
    // Booking is over once the session is past.
    links: session.links
      .filter((link) => upcoming || link.kind !== "tickets")
      .map((link) => ({
        kind: link.kind,
        url: link.url,
        label:
          link.kind === "other" ? resolveText(link.label, locale) : undefined,
      })),
    photos,
    upcoming,
    logo: session.logo && `/experience/${session.logo}`,
    monogram:
      session.monogram ?? monogramOf(resolveText(session.event, "fr").text),
  };
}

/**
 * The talks, upcoming first then past, each with its sessions newest first.
 * `today` is a Paris date ("YYYY-MM-DD").
 */
export async function getTalks(
  locale: AppLocale,
  today: string = todayInParis(),
  contentDir: string = defaultContentDir,
  publicDir: string = path.join(process.cwd(), "public"),
): Promise<ResolvedTalk[]> {
  const file = "conferences.json";
  const talks = validate(talksSchema, await readJson(contentDir, file), file);
  // The photo collection is only needed when a session cites a photo.
  const usesPhotos = talks.some((talk) =>
    talk.sessions.some((session) => (session.photos ?? []).length > 0),
  );
  const photoIndex = usesPhotos
    ? await getConferencePhotos(locale, contentDir, publicDir)
    : new Map<string, ResolvedPhoto>();
  await Promise.all(
    talks.flatMap((talk, talkIndex) =>
      talk.sessions.map(async (session, sessionIndex) => {
        if (session.logo === undefined) return;
        await assertPublicFile(
          publicDir,
          "experience",
          session.logo,
          file,
          `${talkIndex}.sessions.${sessionIndex}.logo`,
        );
      }),
    ),
  );
  const resolved = talks.map((talk, talkIndex) => ({
    slug: talk.slug,
    title: resolveText(talk.title, locale),
    abstract: resolveText(talk.abstract, locale),
    sessions: talk.sessions.map((session, sessionIndex) =>
      resolveSession(
        session,
        talkIndex,
        sessionIndex,
        locale,
        today,
        photoIndex,
      ),
    ),
  }));
  return orderTalks(resolved, today).map(({ talk, upcoming }) =>
    Object.assign(talk, {
      upcoming,
      featured: featuredSession(talk.sessions),
    }),
  );
}

export type ResolvedPodcast = {
  feed: string;
  hosts: string[];
  tagline: ResolvedText;
  intro: ResolvedText;
  listen: Podcast["listen"];
  follow: Podcast["follow"];
  /** The most recent episodes, newest first. */
  episodes: Episode[];
};

/** The podcast presentation and its 6 latest episodes from the RSS feed. */
export async function getPodcast(
  locale: AppLocale,
  contentDir: string = defaultContentDir,
  env: Record<string, string | undefined> = process.env,
): Promise<ResolvedPodcast> {
  const file = "podcast.json";
  const podcast = validate(
    podcastSchema,
    await readJson(contentDir, file),
    file,
  );
  return {
    feed: podcast.feed,
    hosts: podcast.hosts,
    tagline: resolveText(podcast.tagline, locale),
    intro: resolveText(podcast.intro, locale),
    listen: podcast.listen,
    follow: podcast.follow,
    episodes: await getEpisodes(podcast.feed, 6, env),
  };
}

const sectionPathnames: Record<HomeSection, AppPathname> = {
  experience: "/parcours",
  talks: "/conferences",
  projects: "/projets",
  photo: "/photo",
  podcast: "/podcast",
  recommendations: "/recommandations",
};

export type ResolvedPosterImage = {
  src: string;
  width: number;
  height: number;
  blurDataURL?: `data:image/${string}`;
};

export type ResolvedPoster = {
  section: HomeSection;
  href: AppPathname;
  kicker: ResolvedText;
  title: ResolvedText;
  description: ResolvedText;
  cta: ResolvedText;
  image?: ResolvedPosterImage;
  fit: "cover" | "contain";
  /** Set on the projects poster only, in display order. */
  projectNames?: string[];
  /** Set on the recommendations poster only: covers of the latest month. */
  covers?: ResolvedCover[];
};

export type ResolvedHome = {
  hero: { heading: ResolvedText; intro: ResolvedText };
  posters: ResolvedPoster[];
};

/** The home page copy and its section posters, in file order. */
export async function getHome(
  locale: AppLocale,
  contentDir: string = defaultContentDir,
  publicDir: string = path.join(process.cwd(), "public"),
): Promise<ResolvedHome> {
  const file = "home.json";
  const home = validate(homeSchema, await readJson(contentDir, file), file);
  // Load a collection or the projects only when a poster needs them.
  const cites = (collection: "photos" | "conferences") =>
    home.posters.some(
      (p) =>
        p.image && "collection" in p.image && p.image.collection === collection,
    );
  // The served files are not checked: the home regenerates daily in a
  // function built without public/photos (next.config.ts); the photo and
  // talks pages check them at build time.
  const photoIndex = async (collection: PhotoCollection) =>
    new Map(
      (
        await loadPhotoCollection(
          collection,
          locale,
          contentDir,
          publicDir,
          false,
        )
      ).map((photo) => [photo.id, photo]),
    );
  const [gallery, conferences, projects, covers] = await Promise.all([
    cites("photos") ? photoIndex("gallery") : new Map<string, ResolvedPhoto>(),
    cites("conferences")
      ? photoIndex("conferences")
      : new Map<string, ResolvedPhoto>(),
    home.posters.some((p) => p.section === "projects")
      ? getProjects(locale, contentDir)
      : [],
    home.posters.some((p) => p.section === "recommendations")
      ? getLatestCovers(4, contentDir)
      : [],
  ]);

  const posters = home.posters.map((poster, index): ResolvedPoster => {
    let image: ResolvedPosterImage | undefined;
    if (poster.image && "collection" in poster.image) {
      const collection =
        poster.image.collection === "photos" ? gallery : conferences;
      const photo = collection.get(poster.image.id);
      if (!photo) {
        throw new ContentError(
          file,
          `posters.${index}.image`,
          `unknown photo "${poster.image.id}"`,
        );
      }
      image = {
        src: photo.src,
        width: photo.width,
        height: photo.height,
        blurDataURL: photo.blurDataURL,
      };
    } else if (poster.image) {
      image = {
        src: `/${poster.image.file}`,
        width: poster.image.width,
        height: poster.image.height,
      };
    }
    return {
      section: poster.section,
      href: sectionPathnames[poster.section],
      kicker: resolveText(poster.kicker, locale),
      title: resolveText(poster.title, locale),
      description: resolveText(poster.description, locale),
      cta: resolveText(poster.cta, locale),
      image,
      fit: poster.fit,
      projectNames:
        poster.section === "projects"
          ? projects.map((project) => project.name)
          : undefined,
      covers: poster.section === "recommendations" ? covers : undefined,
    };
  });
  return {
    hero: {
      heading: resolveText(home.hero.heading, locale),
      intro: resolveText(home.hero.intro, locale),
    },
    posters,
  };
}
