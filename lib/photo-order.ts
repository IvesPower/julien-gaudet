/** A source of numbers in [0, 1), like `Math.random`. */
export type Random = () => number;

/** Where the browser keeps the last visit's arrival photo. */
export const LAST_ARRIVAL_KEY = "photo:last-arrival";

/**
 * A new order of `ids` (Fisher-Yates). `first`, when it is one of `ids`,
 * leads; otherwise the order never starts with `avoid` (unless it is the
 * only photo).
 */
export function shuffledOrder(
  ids: readonly string[],
  options: { first?: string; avoid?: string },
  random: Random = Math.random,
): string[] {
  const order = [...ids];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const { first, avoid } = options;
  if (first !== undefined && order.includes(first)) {
    return [first, ...order.filter((id) => id !== first)];
  }
  if (order.length > 1 && order[0] === avoid) {
    // Swap the avoided photo with one of the others, drawn at random.
    const j = 1 + Math.floor(random() * (order.length - 1));
    [order[0], order[j]] = [order[j], order[0]];
  }
  return order;
}

/** `index` brought back between 0 and `length - 1`, looping at both ends. */
export function wrapIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

/** A random index other than `current`; `current` when it is the only one. */
export function randomOther(
  length: number,
  current: number,
  random: Random = Math.random,
): number {
  if (length <= 1) return current;
  const drawn = Math.floor(random() * (length - 1));
  return drawn >= current ? drawn + 1 : drawn;
}

/** The arrival photo of the previous visit, if the browser kept it. */
export function readLastArrival(
  storage: Pick<Storage, "getItem"> | undefined,
): string | undefined {
  try {
    return storage?.getItem(LAST_ARRIVAL_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

/** Remembers this visit's arrival photo; a refusing storage is ignored. */
export function writeLastArrival(
  storage: Pick<Storage, "setItem"> | undefined,
  id: string,
): void {
  try {
    storage?.setItem(LAST_ARRIVAL_KEY, id);
  } catch {
    // Private browsing or a full storage: the next visit simply may repeat.
  }
}
