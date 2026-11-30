import { HomeHero } from "@/components/home/home-hero";
import { PosterCarousel } from "@/components/home/poster-carousel";
import { getHome, getTalks } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import { getNextSession } from "@/lib/talks";
import styles from "./page.module.css";

// Regenerated daily so the "Upcoming" banner follows the calendar.
export const revalidate = 86400;

export function generateMetadata({ params }: PageProps<"/[locale]">) {
  return pageMetadata(params, "HomePage", "/");
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const locale = await resolveLocale(params);
  const [home, talks] = await Promise.all([getHome(locale), getTalks(locale)]);
  return (
    <div className={styles.home}>
      <HomeHero hero={home.hero} next={getNextSession(talks)} />
      <PosterCarousel posters={home.posters} />
    </div>
  );
}
