import type { HomeSection } from "@/lib/schemas";

// Stroke paths of the mockup's 22 px section icons.
const paths: Record<HomeSection, string[]> = {
  experience: [
    "M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z",
    "M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 13h18",
  ],
  talks: [
    "M4.5 4h15A1.5 1.5 0 0 1 21 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 14.5v-9A1.5 1.5 0 0 1 4.5 4z",
    "M12 16v4M8 20h8M7 12l3-3 2 2 4-4",
  ],
  projects: ["M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5.5l-3 13"],
  photo: [
    "M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z",
    "M15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z",
  ],
  podcast: [
    "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z",
    "M5 11a7 7 0 0 0 14 0M12 18v3",
  ],
  recommendations: [
    "M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z",
  ],
};

/** The icon of a home section, decorative. */
export function PosterIcon({ section }: { section: HomeSection }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[section].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
