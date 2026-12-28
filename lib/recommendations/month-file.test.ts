import { describe, expect, it } from "vitest";
import type { RecoItem } from "@/lib/schemas";
import { keepHandWritten, upsertItem } from "./month-file";

const item = (id: string, rating = 3): RecoItem => ({
  id,
  category: "film",
  title: { fr: id },
  year: 2024,
  creator: "X",
  rating,
  favorite: false,
  url: `https://example.com/${id}`,
  cover: { file: `recommandations/2026-12/${id}.webp`, width: 1, height: 1 },
});

describe("upsertItem", () => {
  it("replaces an item with the same id in place", () => {
    const month = { items: [item("a"), item("b"), item("c")] };
    const next = upsertItem(month, item("b", 5));
    expect(next.items.map((i) => [i.id, i.rating])).toEqual([
      ["a", 3],
      ["b", 5],
      ["c", 3],
    ]);
  });

  it("appends a new item", () => {
    const next = upsertItem({ items: [item("a")] }, item("z"));
    expect(next.items.map((i) => i.id)).toEqual(["a", "z"]);
  });
});

describe("keepHandWritten", () => {
  const written: RecoItem = {
    ...item("a"),
    title: { fr: "a", en: "A" },
    platform: "Switch",
    favorite: true,
    note: { fr: "Ma phrase.", en: "My sentence." },
  };

  it("keeps what only Julien can give when a pick is corrected", () => {
    expect(keepHandWritten(written, {})).toEqual({
      titleEn: "A",
      platform: "Switch",
      favorite: true,
      note: { fr: "Ma phrase.", en: "My sentence." },
    });
  });

  it("takes the new values, and drops the translation of an old sentence", () => {
    expect(
      keepHandWritten(written, {
        favorite: false,
        noteFr: "Autre phrase.",
        platform: "PC",
        titleEn: "B",
      }),
    ).toEqual({
      titleEn: "B",
      platform: "PC",
      favorite: false,
      note: { fr: "Autre phrase." },
    });
  });

  it("adds a translation to the kept sentence", () => {
    expect(keepHandWritten(written, { noteEn: "Better." }).note).toEqual({
      fr: "Ma phrase.",
      en: "Better.",
    });
  });

  it("leaves a new pick without favorite or sentence", () => {
    expect(keepHandWritten(undefined, {})).toEqual({ favorite: false });
  });

  it("refuses a translation without its sentence", () => {
    expect(() => keepHandWritten(undefined, { noteEn: "Hi." })).toThrow(
      "--note-en needs --note",
    );
  });
});
