import { describe, expect, it } from "vitest";
import type { RecoItem } from "@/lib/schemas";
import { upsertItem } from "./month-file";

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
