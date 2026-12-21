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
