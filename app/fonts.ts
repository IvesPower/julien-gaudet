import { Inter, Inter_Tight } from "next/font/google";

/** Body text: Inter 400 and 500, self-hosted at build time. */
export const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-body",
});

/** Headings and monogram: Inter Tight 500. */
export const heading = Inter_Tight({
  subsets: ["latin"],
  weight: "500",
  display: "swap",
  variable: "--font-heading",
});
