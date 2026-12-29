import type { RecoCategory } from "@/lib/schemas";

export type Kind = RecoCategory | "music";

// Stroke paths of the mockup's icons.
const paths: Record<Kind, string[]> = {
  film: [
    "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
    "M8 4v16M16 4v16M3 12h18M3 8h5M3 16h5M16 8h5M16 16h5",
  ],
  book: [
    "M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2z",
    "M12 6v14",
  ],
  series: [
    "M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z",
    "M8 3l4 4 4-4",
  ],
  game: [
    "M7 7h10a5 5 0 0 1 5 5c0 3-1 6-3 6-1.5 0-2.5-3-4-3H9c-1.5 0-2.5 3-4 3-2 0-3-3-3-6a5 5 0 0 1 5-5z",
    "M8 9.5v4M6 11.5h4M15.5 12.5h.01M18 10.5h.01",
  ],
  music: [
    "M9 18V6l11-2v12",
    "M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
  ],
};

/** The icon of a kind of work, decorative: its name is always written. */
export function KindIcon({ kind, size }: { kind: Kind; size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[kind].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
