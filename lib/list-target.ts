/** Where a Letterboxd list is shown on the site. */
export type ListTarget = {
  kind: "top" | "catch-ups" | "season";
  /** The year, or the number of the podcast season. */
  key: string;
};

const PATTERNS = [
  ["top", /^mon-top-(\d{4})$/],
  ["catch-ups", /^mes-rattrapages-(\d{4})$/],
  ["season", /^pizza-ananar-saison-([1-9]\d*)$/],
] as const;

/** The place of a list, told by its slug; undefined for any other list. */
export function listTarget(slug: string): ListTarget | undefined {
  for (const [kind, pattern] of PATTERNS) {
    const key = pattern.exec(slug)?.[1];
    if (key) return { kind, key };
  }
  return undefined;
}

const PREFIX = {
  top: "mon-top-",
  "catch-ups": "mes-rattrapages-",
  season: "pizza-ananar-saison-",
} as const;

/** The slug of the list shown at a place. */
export const listSlug = ({ kind, key }: ListTarget): string =>
  `${PREFIX[kind]}${key}`;
