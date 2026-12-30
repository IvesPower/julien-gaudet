import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  ContentError,
  getConferencePhotos,
  getExperiences,
  getHome,
  getPhotos,
  getPodcast,
  getProfile,
  getProjects,
  getTalks,
  resolveText,
} from "./content";

/** Writes the given files in a fresh temporary content folder. */
async function writeContent(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "content-"));
  await Promise.all(
    Object.entries(files).map(async ([name, body]) => {
      const file = path.join(dir, name);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, body);
    }),
  );
  return dir;
}

const entry = (fields: Record<string, unknown>) => ({
  kind: "work",
  role: { fr: "Rôle", en: "Role" },
  org: "Org",
  highlights: [{ fr: "Point." }],
  tags: [],
  ...fields,
});

const tags = {
  React: { family: "framework", icon: "react" },
  Scrum: { family: "method", icon: "cycle" },
  TypeScript: { family: "language", short: "TS" },
  Hébergement: { family: "tool", icon: "server" },
};

const ascending = (a: number, b: number) => a - b;

const timeline = (entries: unknown[]) =>
  writeContent({
    "parcours.json": JSON.stringify(entries),
    "tags.json": JSON.stringify(tags),
  });

describe("resolveText", () => {
  it("gives a plain string the page language", () => {
    expect(resolveText("AXA France", "en")).toEqual({
      text: "AXA France",
      lang: "en",
    });
  });

  it("picks the page language", () => {
    expect(resolveText({ fr: "Lille", en: "Lille, France" }, "en")).toEqual({
      text: "Lille, France",
      lang: "en",
    });
  });

  it("falls back to French", () => {
    expect(resolveText({ fr: "Diplôme" }, "en")).toEqual({
      text: "Diplôme",
      lang: "fr",
    });
  });
});

describe("getExperiences", () => {
  it("sorts by start date, newest first, within each group", async () => {
    const dir = await timeline([
      entry({ start: "2016-01", end: "2019-08" }),
      entry({ start: "2024-01" }),
      entry({ start: "2022-06", end: "2022-11" }),
      entry({ kind: "education", start: "2017", end: "2019" }),
    ]);
    const { work, education } = await getExperiences("fr", dir);
    expect(work.map((e) => e.start)).toEqual(["2024-01", "2022-06", "2016-01"]);
    expect(education).toHaveLength(1);
  });

  it("breaks a start tie with the end date, ongoing first", async () => {
    const dir = await timeline([
      entry({ start: "2022-11", end: "2023-02", org: "A" }),
      entry({ start: "2022-11", end: "2024-01", org: "B" }),
      entry({ start: "2022-11", org: "C" }),
    ]);
    const { work } = await getExperiences("fr", dir);
    expect(work.map((e) => e.end)).toEqual([undefined, "2024-01", "2023-02"]);
  });

  it("keeps the file order on a full tie", async () => {
    const dir = await timeline([
      entry({ start: "2020-01", org: "First" }),
      entry({ start: "2020-01", org: "Second" }),
    ]);
    const { work } = await getExperiences("fr", dir);
    expect(work.map((e) => e.org.text)).toEqual(["First", "Second"]);
  });

  it("throws a ContentError naming the file and the field", async () => {
    const { role: _role, ...noRole } = entry({ start: "2020-01" });
    const dir = await timeline([noRole]);
    await expect(getExperiences("fr", dir)).rejects.toThrow(
      /parcours\.json: 0\.role/,
    );
  });

  it("gives each entry an anchor from its organisation and start year", async () => {
    const dir = await timeline([
      entry({ org: "AXA France", start: "2024-01" }),
      entry({
        kind: "education",
        org: { fr: "Université de Lille", en: "University of Lille" },
        start: "2012",
      }),
      entry({ org: "Lesaffre · Phileo", start: "2023-12" }),
    ]);
    const both = await Promise.all([
      getExperiences("fr", dir),
      getExperiences("en", dir),
    ]);
    for (const { work, education } of both) {
      expect(work.map((e) => e.slug)).toEqual([
        "axa-france-2024",
        "lesaffre-phileo-2023",
      ]);
      expect(education[0]?.slug).toBe("universite-de-lille-2012");
    }
  });

  it("rejects two entries with the same anchor", async () => {
    const dir = await timeline([
      entry({ org: "Lesaffre", start: "2016-01" }),
      entry({ org: "Lesaffre", start: "2016-09" }),
    ]);
    const error = await getExperiences("fr", dir).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ContentError);
    expect(String(error)).toMatch(/parcours\.json.*lesaffre-2016/);
  });

  it("keeps freelance work apart from the other jobs", async () => {
    const dir = await timeline([
      entry({ org: "AXA France", start: "2024-01", contract: "permanent" }),
      entry({ org: "Lesaffre", start: "2023-12", contract: "freelance" }),
      entry({ org: "OVH", start: "2015-07", contract: undefined }),
    ]);
    const { work, freelance } = await getExperiences("fr", dir);
    expect(work.map((e) => e.org.text)).toEqual(["AXA France", "OVH"]);
    expect(freelance.map((e) => e.org.text)).toEqual(["Lesaffre"]);
  });

  it("resolves a logo to its public URL", async () => {
    const dir = await timeline([entry({ start: "2015-07", logo: "ovh.webp" })]);
    const publicDir = await mkdtemp(path.join(tmpdir(), "public-"));
    await mkdir(path.join(publicDir, "experience"));
    await writeFile(path.join(publicDir, "experience", "ovh.webp"), "");
    const { work } = await getExperiences("fr", dir, publicDir);
    expect(work[0]?.logo).toBe("/experience/ovh.webp");
  });

  it("fails when a logo file is missing", async () => {
    const dir = await timeline([
      entry({ start: "2015-07", logo: "nope.webp" }),
    ]);
    const publicDir = await mkdtemp(path.join(tmpdir(), "public-"));
    await expect(getExperiences("fr", dir, publicDir)).rejects.toThrow(
      /parcours\.json: 0\.logo/,
    );
  });

  it("uses the monogram of the file, else the initials", async () => {
    const dir = await timeline([
      entry({ start: "2024-01", org: "Trafic3w", monogram: "T3" }),
      entry({ start: "2023-01", org: "Néo Carbone" }),
      entry({ start: "2022-01", org: "BOLD" }),
      entry({ start: "2021-01", org: "Lycée Albert Châtelet" }),
    ]);
    const { work } = await getExperiences("fr", dir);
    expect(work.map((e) => e.monogram)).toEqual(["T3", "NC", "B", "LA"]);
  });

  it("loads the real content", async () => {
    const fr = await getExperiences("fr");
    expect(fr.work).toHaveLength(5);
    expect(fr.freelance).toHaveLength(2);
    expect(fr.education).toHaveLength(4);
    expect(fr.work[0]?.org.text).toBe("AXA France");
    expect(fr.work[1]?.org.text).toBe("BOLD");
    expect(fr.freelance[0]?.org.text).toBe("Lesaffre · Phileo");
    const en = await getExperiences("en");
    expect(en.education[2]?.org.text).toBe("University of Lille");
    const raw = z
      .array(z.object({ tags: z.array(z.unknown()) }))
      .parse(JSON.parse(await readFile("content/parcours.json", "utf8")));
    const shown = [...fr.work, ...fr.freelance, ...fr.education].map(
      (e) => e.tagFamilies.flatMap((family) => family.tags).length,
    );
    expect(shown.toSorted(ascending)).toEqual(
      raw.map((e) => e.tags.length).toSorted(ascending),
    );
  });

  it("groups tags by family, in order", async () => {
    const dir = await timeline([
      entry({ start: "2024-01", tags: ["Scrum", "React", "TypeScript"] }),
    ]);
    const { work } = await getExperiences("fr", dir);
    expect(work[0]?.tagFamilies.map((f) => f.family)).toEqual([
      "language",
      "framework",
      "method",
    ]);
  });

  it("keeps the family of a translated tag", async () => {
    const dir = await timeline([
      entry({
        start: "2024-01",
        tags: [{ fr: "Hébergement", en: "Hosting" }],
      }),
    ]);
    const { work } = await getExperiences("en", dir);
    expect(work[0]?.tagFamilies).toEqual([
      {
        family: "tool",
        tags: [
          { label: { text: "Hosting", lang: "en" }, mark: { icon: "server" } },
        ],
      },
    ]);
  });

  it("rejects a tag without a family", async () => {
    const dir = await timeline([entry({ start: "2024-01", tags: ["Rust"] })]);
    await expect(getExperiences("fr", dir)).rejects.toThrow(
      /parcours\.json: 0\.tags: unknown tag "Rust".*tags\.json/,
    );
  });
});

const frontmatter = (fields: Record<string, string> = {}) => {
  const all = {
    name: "tool",
    tagline: "Une accroche.",
    status: "usable",
    platforms: "[macos]",
    stack: "[Python]",
    repo: "https://github.com/IvesPower/tool",
    license: "MIT",
    order: "1",
    ...fields,
  };
  const lines = Object.entries(all).map(([key, value]) => `${key}: ${value}`);
  return `---\n${lines.join("\n")}\n---\n\n- Un point.\n`;
};

describe("getProjects", () => {
  it("reads both languages", async () => {
    const dir = await writeContent({
      "projets/a.fr.mdx": frontmatter(),
      "projets/a.en.mdx": frontmatter({ tagline: "A tagline." }),
    });
    const [project] = await getProjects("en", dir);
    expect(project?.tagline).toEqual({ text: "A tagline.", lang: "en" });
    expect(project?.contentLocale).toBe("en");
  });

  it("falls back to French when the English file is missing", async () => {
    const dir = await writeContent({ "projets/a.fr.mdx": frontmatter() });
    const [project] = await getProjects("en", dir);
    expect(project?.contentLocale).toBe("fr");
    expect(project?.tagline.lang).toBe("fr");
  });

  it("rejects an English file without a French source", async () => {
    const dir = await writeContent({ "projets/b.en.mdx": frontmatter() });
    await expect(getProjects("en", dir)).rejects.toThrow(
      /b\.en\.mdx: missing French source/,
    );
  });

  it("rejects a neutral field that differs between languages", async () => {
    const dir = await writeContent({
      "projets/a.fr.mdx": frontmatter({ status: "usable" }),
      "projets/a.en.mdx": frontmatter({ status: "in-development" }),
    });
    await expect(getProjects("fr", dir)).rejects.toThrow(/status: differs/);
  });

  it("rejects a license that differs between languages", async () => {
    const dir = await writeContent({
      "projets/a.fr.mdx": frontmatter({ license: "MIT" }),
      "projets/a.en.mdx": frontmatter({ license: "Apache-2.0" }),
    });
    await expect(getProjects("fr", dir)).rejects.toThrow(
      /projets\/a\.en\.mdx.*license: differs/,
    );
  });

  it("ignores other files", async () => {
    const dir = await writeContent({
      "projets/a.fr.mdx": frontmatter(),
      "projets/README.md": "# Notes",
      "projets/notes.txt": "notes",
    });
    expect((await getProjects("fr", dir)).map((p) => p.slug)).toEqual(["a"]);
  });

  it.each(["tool.mdx", "tool.de.mdx", "My Tool.fr.mdx"])(
    "rejects a misnamed project file (%s)",
    async (name) => {
      const dir = await writeContent({ [`projets/${name}`]: frontmatter() });
      await expect(getProjects("fr", dir)).rejects.toThrow(
        `projets/${name}: expected <slug>.fr.mdx or <slug>.en.mdx`,
      );
    },
  );

  it("sorts by order, then slug", async () => {
    const dir = await writeContent({
      "projets/b.fr.mdx": frontmatter({ order: "1" }),
      "projets/a.fr.mdx": frontmatter({ order: "1" }),
      "projets/c.fr.mdx": frontmatter({ order: "0" }),
    });
    expect((await getProjects("fr", dir)).map((p) => p.slug)).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it("throws a ContentError on an invalid frontmatter", async () => {
    const dir = await writeContent({
      "projets/a.fr.mdx": frontmatter({ status: "done" }),
    });
    await expect(getProjects("fr", dir)).rejects.toThrow(
      "projets/a.fr.mdx: status",
    );
  });

  it("loads the real projects", async () => {
    const projects = await getProjects("fr");
    expect(projects.map((p) => p.slug)).toEqual([
      "podcleaner-clips",
      "podcleaner-editor",
    ]);
    expect(projects[0]?.status).toBe("usable");
    expect(projects[1]?.install).toBeUndefined();
  });
});

describe("getProfile", () => {
  it("loads the real profile", async () => {
    expect((await getProfile()).github).toBe("IvesPower");
  });
});

const photo = (id: string, fields: Record<string, unknown> = {}) => ({
  id,
  file: `${id}.jpg`,
  source: `${id}-original.jpg`,
  sourceHash: "a".repeat(64),
  width: 2560,
  height: 1440,
  blurDataURL: "data:image/webp;base64,AAAA",
  alt: { fr: "Alt FR", en: "Alt EN" },
  ...fields,
});

/** A content folder and a public folder holding the given served files. */
async function photoDirs(
  photos: unknown[],
  served: string[],
): Promise<{ contentDir: string; publicDir: string }> {
  const contentDir = await writeContent({
    "photos.json": JSON.stringify(photos),
  });
  const publicDir = await mkdtemp(path.join(tmpdir(), "public-"));
  await mkdir(path.join(publicDir, "photos"));
  await Promise.all(
    served.map((name) => writeFile(path.join(publicDir, "photos", name), "")),
  );
  return { contentDir, publicDir };
}

describe("getPhotos", () => {
  it("keeps the file order and resolves the texts", async () => {
    const { contentDir, publicDir } = await photoDirs(
      [
        photo("b", {
          caption: { fr: "Légende" },
          place: { fr: "Lille", en: "Lille, France" },
          credit: "Julien",
        }),
        photo("a", { takenAt: "2024-05-01", exif: { iso: 100 } }),
      ],
      ["a.jpg", "b.jpg"],
    );
    const photos = await getPhotos("en", contentDir, publicDir);
    expect(photos.map((p) => p.id)).toEqual(["b", "a"]);
    expect(photos[0]).toMatchObject({
      src: "/photos/b.jpg",
      width: 2560,
      height: 1440,
      alt: "Alt EN",
      caption: { text: "Légende", lang: "fr" },
      place: { text: "Lille, France", lang: "en" },
      credit: "Julien",
    });
    expect(photos[1]).toMatchObject({
      alt: "Alt EN",
      takenAt: "2024-05-01",
      exif: { iso: 100 },
    });
  });

  it("fails when a served file is missing", async () => {
    const { contentDir, publicDir } = await photoDirs([photo("a")], []);
    await expect(getPhotos("fr", contentDir, publicDir)).rejects.toThrow(
      "photos.json: 0.file: missing file public/photos/a.jpg",
    );
  });

  it("fails when the file is not <id>.jpg", async () => {
    const { contentDir, publicDir } = await photoDirs(
      [photo("a"), photo("b", { file: "other.jpg" })],
      ["a.jpg", "other.jpg"],
    );
    await expect(getPhotos("fr", contentDir, publicDir)).rejects.toThrow(
      "photos.json: 1.file: expected <id>.jpg: run pnpm photos:meta",
    );
  });

  it("names the file and the field of an invalid photo", async () => {
    const { contentDir, publicDir } = await photoDirs(
      [photo("a", { alt: { fr: "Alt", en: "" } })],
      ["a.jpg"],
    );
    const error = await getPhotos("fr", contentDir, publicDir).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ContentError);
    expect(error).toHaveProperty(
      "message",
      expect.stringContaining("photos.json"),
    );
    expect(error).toHaveProperty("message", expect.stringContaining("alt.en"));
  });

  it.each(["fr", "en"] as const)(
    "the real photos are valid in %s",
    async (locale) => {
      const photos = await getPhotos(locale);
      const raw: unknown = JSON.parse(
        await readFile(
          path.join(process.cwd(), "content", "photos.json"),
          "utf8",
        ),
      );
      expect(photos).toHaveLength(Array.isArray(raw) ? raw.length : -1);
      expect(photos.every((p) => p.alt.length > 0)).toBe(true);
    },
  );
});

/** Like `photoDirs`, for the conference collection. */
async function conferencePhotoDirs(
  photos: unknown[],
  served: string[],
): Promise<{ contentDir: string; publicDir: string }> {
  const contentDir = await writeContent({
    "conference-photos.json": JSON.stringify(photos),
  });
  const publicDir = await mkdtemp(path.join(tmpdir(), "public-"));
  await mkdir(path.join(publicDir, "conferences"));
  await Promise.all(
    served.map((name) =>
      writeFile(path.join(publicDir, "conferences", name), ""),
    ),
  );
  return { contentDir, publicDir };
}

describe("getConferencePhotos", () => {
  it("indexes the photos by id and serves them from /conferences/", async () => {
    const { contentDir, publicDir } = await conferencePhotoDirs(
      [
        photo("devlille-2026-1", {
          credit: "Nicolas",
          creditUrl: "https://www.instagram.com/nclsdtrz/",
        }),
        photo("devlille-2026-2"),
      ],
      ["devlille-2026-1.jpg", "devlille-2026-2.jpg"],
    );
    const photos = await getConferencePhotos("en", contentDir, publicDir);
    expect(photos).toBeInstanceOf(Map);
    expect([...photos.keys()]).toEqual(["devlille-2026-1", "devlille-2026-2"]);
    expect(photos.get("devlille-2026-1")).toMatchObject({
      src: "/conferences/devlille-2026-1.jpg",
      credit: "Nicolas",
      creditUrl: "https://www.instagram.com/nclsdtrz/",
    });
    expect(photos.get("devlille-2026-2")?.creditUrl).toBeUndefined();
  });

  it("fails with the conference folder when a served file is missing", async () => {
    const { contentDir, publicDir } = await conferencePhotoDirs(
      [photo("devlille-2026-1")],
      [],
    );
    const error = await getConferencePhotos("fr", contentDir, publicDir).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ContentError);
    expect(error).toHaveProperty(
      "message",
      expect.stringContaining("public/conferences/"),
    );
    expect(error).toHaveProperty(
      "message",
      expect.stringContaining("conference-photos.json"),
    );
  });
});

const talkSession = (fields: Record<string, unknown>) => ({
  slug: "session",
  event: "Event",
  format: "talk",
  date: "2025-01-10",
  place: { fr: "Lille" },
  coSpeakers: [],
  links: [],
  ...fields,
});

const conferences = (talks: unknown[]) =>
  writeContent({ "conferences.json": JSON.stringify(talks) });

describe("getTalks", () => {
  const talks = [
    {
      slug: "old-talk",
      title: { fr: "Vieux talk", en: "Old talk" },
      abstract: { fr: "Résumé ancien." },
      sessions: [talkSession({ slug: "old-1", date: "2025-03-01" })],
    },
    {
      slug: "bmad",
      title: { fr: "BMAD", en: "BMAD" },
      abstract: { fr: "Résumé BMAD.", en: "BMAD abstract." },
      sessions: [
        talkSession({ slug: "bmad-1", date: "2026-06-12" }),
        talkSession({
          slug: "amsterdam-2026",
          date: "2026-12-05",
          title: { fr: "BMAD à Amsterdam", en: "BMAD in Amsterdam" },
          links: [
            {
              kind: "other",
              url: "https://example.com/x",
              label: { fr: "Autre", en: "Other" },
            },
          ],
        }),
      ],
    },
  ];

  it("puts upcoming talks first and flags their sessions", async () => {
    const dir = await conferences(talks);
    const result = await getTalks("en", "2026-11-20", dir);
    expect(result.map((t) => [t.slug, t.upcoming])).toEqual([
      ["bmad", true],
      ["old-talk", false],
    ]);
    const [bmad] = result;
    expect(bmad?.sessions.map((s) => [s.slug, s.upcoming])).toEqual([
      ["amsterdam-2026", true],
      ["bmad-1", false],
    ]);
    expect(bmad?.sessions[0]?.title).toEqual({
      text: "BMAD in Amsterdam",
      lang: "en",
    });
    expect(bmad?.sessions[0]?.links[0]?.label).toEqual({
      text: "Other",
      lang: "en",
    });
  });

  it("resolves a session logo and falls back to the event initials", async () => {
    const dir = await conferences([
      {
        slug: "t",
        title: { fr: "T" },
        abstract: { fr: "R." },
        sessions: [
          talkSession({
            slug: "a",
            date: "2026-03-01",
            logo: "axa-france.webp",
          }),
          talkSession({ slug: "b", date: "2026-02-01", monogram: "DL" }),
          talkSession({
            slug: "c",
            date: "2026-01-01",
            event: "Epitech Summit Lille",
          }),
        ],
      },
    ]);
    const publicDir = await mkdtemp(path.join(tmpdir(), "public-"));
    await mkdir(path.join(publicDir, "experience"));
    await writeFile(path.join(publicDir, "experience", "axa-france.webp"), "");
    const [talk] = await getTalks("fr", "2026-11-20", dir, publicDir);
    expect(talk?.sessions.map((s) => [s.logo, s.monogram])).toEqual([
      ["/experience/axa-france.webp", "E"],
      [undefined, "DL"],
      [undefined, "ES"],
    ]);
  });

  it("fails when a session logo file is missing", async () => {
    const dir = await conferences([
      {
        slug: "t",
        title: { fr: "T" },
        abstract: { fr: "R." },
        sessions: [talkSession({ slug: "a", logo: "nope.webp" })],
      },
    ]);
    const publicDir = await mkdtemp(path.join(tmpdir(), "public-"));
    await expect(getTalks("fr", "2026-11-20", dir, publicDir)).rejects.toThrow(
      /conferences\.json.*0\.sessions\.0\.logo.*public\/experience\/nope\.webp/,
    );
  });

  it("drops the ticket link once a session is past", async () => {
    const tickets = { kind: "tickets", url: "https://example.com/tickets" };
    const replay = { kind: "replay", url: "https://example.com/replay" };
    const dir = await conferences([
      {
        slug: "t",
        title: { fr: "T" },
        abstract: { fr: "R." },
        sessions: [
          talkSession({ slug: "soon", date: "2026-12-10", links: [tickets] }),
          talkSession({
            slug: "done",
            date: "2026-11-26T19:00",
            links: [tickets, replay],
          }),
        ],
      },
    ]);
    const [talk] = await getTalks("fr", "2026-12-03", dir);
    expect(
      talk?.sessions.map((s) => [s.slug, s.links.map((l) => l.kind)]),
    ).toEqual([
      ["soon", ["tickets"]],
      ["done", ["replay"]],
    ]);
  });

  it("features the soonest upcoming session, else the most recent", async () => {
    const dir = await conferences([
      {
        slug: "t",
        title: { fr: "T" },
        abstract: { fr: "R." },
        sessions: [
          talkSession({ slug: "jan", date: "2026-01-01" }),
          talkSession({ slug: "sep", date: "2026-09-01" }),
          talkSession({ slug: "jul", date: "2026-07-01" }),
        ],
      },
    ]);
    const [soon] = await getTalks("fr", "2026-06-01", dir);
    expect(soon?.sessions[soon.featured]?.slug).toBe("jul");
    const [later] = await getTalks("fr", "2027-01-01", dir);
    expect(later?.sessions[later.featured]?.slug).toBe("sep");
  });

  it("falls back to French for a talk without an English translation", async () => {
    const dir = await conferences(talks);
    const result = await getTalks("en", "2026-11-20", dir);
    expect(result[1]?.abstract).toEqual({
      text: "Résumé ancien.",
      lang: "fr",
    });
  });

  it("resolves the photos cited by a session", async () => {
    const { contentDir, publicDir } = await conferencePhotoDirs(
      [photo("p1")],
      ["p1.jpg"],
    );
    await writeFile(
      path.join(contentDir, "conferences.json"),
      JSON.stringify([
        {
          ...talks[0],
          sessions: [talkSession({ photos: ["p1"] })],
        },
      ]),
    );
    const [talk] = await getTalks("fr", "2026-11-20", contentDir, publicDir);
    expect(talk?.sessions[0]?.photos.map((p) => p.src)).toEqual([
      "/conferences/p1.jpg",
    ]);
  });

  it("fails on an unknown photo id, naming the session", async () => {
    const { contentDir, publicDir } = await conferencePhotoDirs(
      [photo("p1")],
      ["p1.jpg"],
    );
    await writeFile(
      path.join(contentDir, "conferences.json"),
      JSON.stringify([
        {
          ...talks[0],
          sessions: [talkSession({ photos: ["p1", "x"] })],
        },
      ]),
    );
    const error = await getTalks(
      "fr",
      "2026-11-20",
      contentDir,
      publicDir,
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ContentError);
    expect(error).toHaveProperty(
      "message",
      'conferences.json: 0.sessions.0.photos: unknown photo "x"',
    );
  });

  it("loads the real content", async () => {
    const realTalks = await getTalks("fr", "2026-11-28");
    expect(realTalks).toHaveLength(3);
    expect(realTalks.flatMap((talk) => talk.sessions)).toHaveLength(8);
    expect((await getConferencePhotos("en")).size).toBe(20);
  });
});

describe("getPodcast", () => {
  it("resolves the texts and reads 6 episodes from the feed file", async () => {
    const dir = await writeContent({
      "podcast.json": JSON.stringify({
        feed: "https://example.com/rss",
        hosts: ["Julien Gaudet"],
        tagline: { fr: "Cinéma", en: "Movies" },
        intro: { fr: "Intro" },
        listen: [{ platform: "spotify", url: "https://example.com/s" }],
        follow: [],
      }),
    });
    const podcast = await getPodcast("en", dir, {
      PODCAST_FEED_FILE: path.join(
        process.cwd(),
        "features",
        "fixtures",
        "podcast-feed.xml",
      ),
    });
    expect(podcast.episodes).toHaveLength(6);
    expect(podcast.tagline).toEqual({ text: "Movies", lang: "en" });
    expect(podcast.intro).toEqual({ text: "Intro", lang: "fr" });
  });
});

const poster = (section: string, fields: Record<string, unknown> = {}) => ({
  section,
  kicker: { fr: "Accroche", en: "Kicker" },
  title: { fr: `Titre ${section}`, en: `Title ${section}` },
  description: { fr: "Description." },
  cta: { fr: "Voir", en: "See" },
  fit: "cover",
  ...fields,
});

/** A content folder with a home page, both photo collections and a project. */
async function homeDirs(
  home: unknown,
): Promise<{ contentDir: string; publicDir: string }> {
  const contentDir = await writeContent({
    "home.json": JSON.stringify(home),
    "photos.json": JSON.stringify([photo("a")]),
    "conference-photos.json": JSON.stringify([photo("talk-1")]),
    "projets/tool.fr.mdx": frontmatter({ name: "tool-one" }),
    "projets/other.fr.mdx": frontmatter({ name: "tool-two", order: "2" }),
  });
  const publicDir = await mkdtemp(path.join(tmpdir(), "public-"));
  await mkdir(path.join(publicDir, "photos"));
  await mkdir(path.join(publicDir, "conferences"));
  await writeFile(path.join(publicDir, "photos", "a.jpg"), "");
  await writeFile(path.join(publicDir, "conferences", "talk-1.jpg"), "");
  return { contentDir, publicDir };
}

const hero = {
  heading: { fr: "Créatif,\ncurieux.", en: "Creative,\ncurious." },
  intro: { fr: "Bonjour." },
};

const pick = (id: string, fields: Record<string, unknown> = {}) => ({
  id,
  category: "film",
  title: { fr: id },
  creator: "Someone",
  year: 2026,
  rating: 4,
  url: "https://example.com/film",
  cover: {
    file: `recommandations/2026-11/${id}.webp`,
    width: 400,
    height: 600,
  },
  ...fields,
});

describe("getHome", () => {
  it("resolves the hero and posters in the given language", async () => {
    const { contentDir, publicDir } = await homeDirs({
      hero,
      posters: [poster("experience")],
    });
    const home = await getHome("en", contentDir, publicDir);
    expect(home.hero.heading).toEqual({
      text: "Creative,\ncurious.",
      lang: "en",
    });
    expect(home.hero.intro).toEqual({ text: "Bonjour.", lang: "fr" });
    expect(home.posters[0]).toMatchObject({
      section: "experience",
      href: "/parcours",
      title: { text: "Title experience", lang: "en" },
      description: { text: "Description.", lang: "fr" },
      fit: "cover",
    });
  });

  it("takes a poster image from the photo collections", async () => {
    const { contentDir, publicDir } = await homeDirs({
      hero,
      posters: [
        poster("photo", { image: { collection: "photos", id: "a" } }),
        poster("talks", {
          image: { collection: "conferences", id: "talk-1" },
        }),
        poster("podcast", {
          image: { file: "podcast/logo.webp", width: 900, height: 883 },
          fit: "contain",
        }),
      ],
    });
    const [photoPoster, talksPoster, podcastPoster] = (
      await getHome("fr", contentDir, publicDir)
    ).posters;
    expect(photoPoster?.image).toMatchObject({
      src: "/photos/a.jpg",
      width: 2560,
      height: 1440,
    });
    expect(photoPoster?.image?.blurDataURL).toMatch(/^data:image\//);
    expect(talksPoster?.image?.src).toBe("/conferences/talk-1.jpg");
    expect(talksPoster?.href).toBe("/conferences");
    expect(podcastPoster?.image).toEqual({
      src: "/podcast/logo.webp",
      width: 900,
      height: 883,
    });
  });

  it("does not need the served photo files", async () => {
    // The home's ISR function is built without public/photos (next.config.ts):
    // the photo and talks pages already check the files at build time.
    const { contentDir } = await homeDirs({
      hero,
      posters: [poster("photo", { image: { collection: "photos", id: "a" } })],
    });
    const emptyPublic = await mkdtemp(path.join(tmpdir(), "public-"));
    const [photoPoster] = (await getHome("fr", contentDir, emptyPublic))
      .posters;
    expect(photoPoster?.image?.src).toBe("/photos/a.jpg");
  });

  it("fails on an unknown photo id", async () => {
    const { contentDir, publicDir } = await homeDirs({
      hero,
      posters: [
        poster("photo", { image: { collection: "photos", id: "gone" } }),
      ],
    });
    await expect(getHome("fr", contentDir, publicDir)).rejects.toThrow(
      'home.json: posters.0.image: unknown photo "gone"',
    );
  });

  it("rejects two posters for the same section", async () => {
    const { contentDir, publicDir } = await homeDirs({
      hero,
      posters: [poster("photo"), poster("photo")],
    });
    await expect(getHome("fr", contentDir, publicDir)).rejects.toThrow(
      /duplicate section "photo"/,
    );
  });

  it("fans the covers of the latest month on the recommendations poster", async () => {
    const home = {
      hero,
      posters: [poster("recommendations"), poster("photo")],
    };
    const { contentDir, publicDir } = await homeDirs(home);
    const [empty] = (await getHome("fr", contentDir, publicDir)).posters;
    expect(empty?.covers).toEqual([]);

    await mkdir(path.join(contentDir, "recommandations"));
    await writeFile(
      path.join(contentDir, "recommandations", "2026-11.json"),
      JSON.stringify({
        items: [
          pick("a"),
          pick("b"),
          pick("c"),
          pick("d"),
          pick("e", { favorite: true }),
        ],
      }),
    );
    const [recos, photoPoster] = (await getHome("fr", contentDir, publicDir))
      .posters;
    expect(recos?.href).toBe("/recommandations");
    expect(recos?.covers?.map((cover) => cover.src)).toEqual(
      ["e", "a", "b", "c"].map((id) => `/recommandations/2026-11/${id}.webp`),
    );
    expect(photoPoster?.covers).toBeUndefined();
  });

  it("lists the project names on the projects poster", async () => {
    const { contentDir, publicDir } = await homeDirs({
      hero,
      posters: [poster("projects"), poster("photo")],
    });
    const [projects, photoPoster] = (await getHome("fr", contentDir, publicDir))
      .posters;
    expect(projects?.projectNames).toEqual(["tool-one", "tool-two"]);
    expect(photoPoster?.projectNames).toBeUndefined();
  });

  it("reads the real content folder", async () => {
    const homes = await Promise.all([getHome("fr"), getHome("en")]);
    for (const home of homes) {
      expect(home.posters.map((p) => p.section)).toEqual([
        "experience",
        "talks",
        "projects",
        "photo",
        "podcast",
        "recommendations",
      ]);
    }
  });
});
