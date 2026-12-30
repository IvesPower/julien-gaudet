import { ContactBlock } from "@/components/home/contact-block";
import { HomeHero } from "@/components/home/home-hero";
import { PosterCarousel } from "@/components/home/poster-carousel";
import { getPathname } from "@/i18n/navigation";
import { getHome, getProfile, getTalks } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import { getNewMonth } from "@/lib/recommendations";
import { getSiteUrl } from "@/lib/site-url";
import { jsonLdScript, personJsonLd } from "@/lib/structured-data";
import { getNextSession, todayInParis } from "@/lib/talks";
import styles from "./page.module.css";

// Regenerated daily so the banners follow the calendar.
export const revalidate = 86400;

export function generateMetadata({ params }: PageProps<"/[locale]">) {
  return pageMetadata(params, "HomePage", "/");
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const locale = await resolveLocale(params);
  const [home, talks, profile, newMonth] = await Promise.all([
    getHome(locale),
    getTalks(locale),
    getProfile(),
    getNewMonth(todayInParis()),
  ]);
  const siteUrl = getSiteUrl();
  const homeUrl = `${siteUrl.origin}${getPathname({ locale, href: "/" })}`;
  return (
    <div className={styles.home}>
      <HomeHero
        hero={home.hero}
        next={getNextSession(talks)}
        newMonth={newMonth}
      />
      <PosterCarousel posters={home.posters} />
      <ContactBlock profile={profile} locale={locale} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(personJsonLd(profile, homeUrl, siteUrl, locale)),
        }}
      />
    </div>
  );
}
