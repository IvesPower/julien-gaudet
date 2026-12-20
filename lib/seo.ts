import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { StaticPathname } from "@/lib/alternates";

type Env = Readonly<Record<string, string | undefined>>;

const staticPathnames = Object.keys(routing.pathnames).filter(
  (pathname): pathname is StaticPathname => !pathname.includes("["),
);

/** Every page in every language, each with its hreflang alternates. */
export function sitemapEntries(siteUrl: URL): MetadataRoute.Sitemap {
  const absolute = (path: string) => new URL(path, siteUrl).href;
  return staticPathnames.flatMap((href) => {
    const languages = {
      fr: absolute(getPathname({ locale: "fr", href })),
      en: absolute(getPathname({ locale: "en", href })),
      "x-default": absolute("/"),
    };
    return routing.locales.map((locale) => ({
      url: languages[locale],
      alternates: { languages },
    }));
  });
}

/**
 * True only for the production deployment on a custom domain: previews,
 * local builds and the `*.vercel.app` host stay out of search engines
 * until the domain is attached.
 */
export function isIndexable(env: Env): boolean {
  const host = env.VERCEL_PROJECT_PRODUCTION_URL;
  return (
    env.VERCEL_ENV === "production" &&
    host !== undefined &&
    !host.endsWith(".vercel.app")
  );
}

export function robotsRules(siteUrl: URL, env: Env): MetadataRoute.Robots {
  if (!isIndexable(env)) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
