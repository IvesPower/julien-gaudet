import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getAlternates, type StaticPathname } from "@/lib/alternates";
import { resolveLocale } from "@/lib/locale";

/** Open Graph locale of each site locale. */
const OG_LOCALES = { fr: "fr_FR", en: "en_US" } as const;

/** Message namespaces of the pages that read their metadata from messages. */
export type PageNamespace =
  | "HomePage"
  | "ExperiencePage"
  | "ProjectsPage"
  | "PhotoPage"
  | "TalksPage"
  | "PodcastPage"
  | "RecommendationsPage"
  | "LegalPage";

/**
 * Title, description, hreflang alternates and sharing tags of a page, from
 * its messages. The share image comes from the page's `opengraph-image`.
 */
export async function pageMetadata(
  params: Promise<{ locale: string }>,
  namespace: PageNamespace,
  href: StaticPathname,
): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace });
  const layout = await getTranslations({ locale, namespace: "Layout" });
  const title = t("title");
  const description = t.has("description") ? t("description") : undefined;
  const alternates = await getAlternates(href, locale);
  return {
    // The home page title is the site name: skip the "%s · site name" template.
    title: href === "/" ? { absolute: title } : title,
    ...(description && { description }),
    alternates,
    openGraph: {
      type: "website",
      siteName: layout("siteName"),
      title,
      ...(description && { description }),
      url: alternates.canonical,
      locale: OG_LOCALES[locale],
      alternateLocale: Object.entries(OG_LOCALES)
        .filter(([other]) => other !== locale)
        .map(([, ogLocale]) => ogLocale),
    },
    twitter: { card: "summary_large_image" },
  };
}
