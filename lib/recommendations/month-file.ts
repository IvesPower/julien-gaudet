import type { RecoItem, RecoMonth } from "../schemas.ts";

/** The month with `item` in place of the one with the same id, or appended. */
export function upsertItem(month: RecoMonth, item: RecoItem): RecoMonth {
  const index = month.items.findIndex((i) => i.id === item.id);
  return {
    ...month,
    items:
      index === -1 ? [...month.items, item] : month.items.with(index, item),
  };
}

type HandWritten = Pick<RecoItem, "favorite" | "platform" | "note"> & {
  titleEn?: string;
};

/**
 * The fields no source can restore. Correcting a pick keeps its previous ones
 * unless new ones are given; a new sentence drops the old translation.
 */
export function keepHandWritten(
  previous: RecoItem | undefined,
  given: {
    titleEn?: string;
    platform?: string;
    favorite?: boolean;
    noteFr?: string;
    noteEn?: string;
  },
): HandWritten {
  const titleEn = given.titleEn ?? previous?.title.en;
  const platform = given.platform ?? previous?.platform;
  const noteFr = given.noteFr ?? previous?.note?.fr;
  const noteEn =
    given.noteEn ??
    (noteFr === previous?.note?.fr ? previous?.note?.en : undefined);
  if (noteEn && !noteFr) throw new Error("--note-en needs --note.");
  return {
    ...(titleEn ? { titleEn } : {}),
    ...(platform ? { platform } : {}),
    favorite: given.favorite ?? previous?.favorite ?? false,
    ...(noteFr
      ? { note: { fr: noteFr, ...(noteEn ? { en: noteEn } : {}) } }
      : {}),
  };
}
