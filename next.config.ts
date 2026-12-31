import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Photos are served up to 2560 px at quality 90 only (no other quality is
  // allowed), in AVIF with a WebP fallback. `imageSizes` keeps its default.
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [90],
    deviceSizes: [640, 828, 1080, 1200, 1600, 2048, 2560],
    // Posters of the last Letterboxd film, on the 404 ticket, and TMDB posters
    // of the ranked lists (lib/ranked-film.ts).
    remotePatterns: [
      { protocol: "https", hostname: "a.ltrbxd.com", pathname: "/resized/**" },
      {
        protocol: "https",
        hostname: "image.tmdb.org",
        pathname: "/t/p/w780/**",
      },
    ],
  },
  // The tracer cannot tell that the ISR pages only check the public photo
  // folders for existence, so it would bundle every file of public/photos into
  // both functions. Conferences still needs public/conferences (checked at each
  // regeneration); the podcast and recommendations pages read no photo at all.
  // The home reads the gallery data without checking its files (lib/content.ts
  // getHome), but its upcoming talk still checks public/conferences through
  // getTalks. Keys match
  // routes as substrings: "/[locale]" also matches every page below it, which
  // is harmless as long as no other ISR page reads public/photos.
  outputFileTracingExcludes: {
    "/\\[locale\\]": ["public/photos/**/*"],
    "/\\[locale\\]/conferences": ["public/photos/**/*"],
    "/\\[locale\\]/podcast": ["public/photos/**/*", "public/conferences/**/*"],
    "/\\[locale\\]/recommandations": [
      "public/photos/**/*",
      "public/conferences/**/*",
    ],
  },
};

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// MDX files are imported by pages (content/projets/*.mdx), never routes, so
// `pageExtensions` stays the default. The frontmatter is read by
// lib/content.ts; remark-frontmatter keeps it out of the rendered body.
// Turbopack takes plugins by name.
const withMDX = createMDX({
  options: { remarkPlugins: ["remark-frontmatter"] },
});

export default withNextIntl(withMDX(nextConfig));
