import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type {
  ResolvedHome,
  ResolvedTalk,
  ResolvedTalkSession,
} from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import styles from "./home-hero.module.css";
import { Banners } from "./banner";
import { NewPicksBanner } from "./new-picks-banner";
import { UpcomingBanner } from "./upcoming-banner";

const shortcuts = [
  { href: "/parcours", label: "experience" },
  { href: "/conferences", label: "talks" },
  { href: "/podcast", label: "podcast" },
] as const;

/** The first screen: desk avatar, tagline, intro and section shortcuts. */
export async function HomeHero({
  hero,
  next,
  newMonth,
}: {
  hero: ResolvedHome["hero"];
  next?: { talk: ResolvedTalk; session: ResolvedTalkSession };
  /** The month of picks that just came out ("2026-11"). */
  newMonth?: string;
}) {
  const locale = await getLocale();
  const [t, nav, layout] = await Promise.all([
    getTranslations("HomePage"),
    getTranslations("Navigation"),
    getTranslations("Layout"),
  ]);
  return (
    <section
      className={styles.hero}
      aria-labelledby="hero-title"
      data-banners={[next, newMonth].filter(Boolean).length}
    >
      <span className={styles.glow} aria-hidden="true" />
      <Image
        src="/avatars/desk.webp"
        width={1400}
        height={926}
        alt={t("avatarDeskAlt")}
        sizes="(max-width: 1024px) 94vw, 58vw"
        preload
        className={styles.avatar}
      />
      {next || newMonth ? (
        <Banners>
          {next ? (
            <UpcomingBanner
              talk={next.talk}
              session={next.session}
              locale={locale}
            />
          ) : null}
          {newMonth ? (
            <NewPicksBanner month={newMonth} locale={locale} />
          ) : null}
        </Banners>
      ) : null}
      <div className={styles.text}>
        <p className={styles.name}>{layout("siteName")}</p>
        <h1
          id="hero-title"
          className={styles.heading}
          lang={langAttr(hero.heading, locale)}
        >
          {hero.heading.text}
        </h1>
        <p className={styles.intro} lang={langAttr(hero.intro, locale)}>
          {hero.intro.text}
        </p>
        <div className={styles.shortcuts}>
          <span className={styles.explore}>{t("explore")}</span>
          {shortcuts.map(({ href, label }) => (
            <Link key={href} href={href} className={styles.shortcut}>
              {nav(label)}
            </Link>
          ))}
        </div>
        <a href="#start" className={styles.down} aria-label={t("scrollDown")}>
          <span aria-hidden="true">↓</span>
        </a>
      </div>
    </section>
  );
}
