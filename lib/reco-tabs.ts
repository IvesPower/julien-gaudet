/** Anchors of the tabs of Recommendations: months, tops, then catch-ups. */

/** Anchor of the catch-ups of a year; the top has the year itself. */
export const catchUpsAnchor = (year: string): string => `rattrapages-${year}`;

const nameOf = (hash: string) => (hash.startsWith("#") ? hash.slice(1) : hash);

/** Index of the tab whose anchors include `hash`; the first one otherwise. */
export function tabFromHash(
  hash: string,
  tabs: readonly (readonly string[])[],
): number {
  return Math.max(
    0,
    tabs.findIndex((anchors) => anchors.includes(nameOf(hash))),
  );
}

/** The year of a top or of catch-ups; undefined for a month. */
export function yearOfAnchor(hash: string): string | undefined {
  return /^(?:rattrapages-)?(\d{4})$/.exec(nameOf(hash))?.[1];
}

/** The anchor a yearly tab opens on: `year` when it has it, else the newest. */
export function tabTarget(
  anchors: readonly string[],
  year: string | undefined,
): string | undefined {
  return (
    anchors.find(
      (anchor) => year !== undefined && yearOfAnchor(anchor) === year,
    ) ?? anchors[0]
  );
}
