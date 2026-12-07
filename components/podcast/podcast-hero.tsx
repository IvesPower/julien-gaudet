import Image from "next/image";
import { useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedPodcast } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import { ExternalLink } from "@/components/ui/external-link";
import { PlayIcon } from "@/components/ui/play-icon";
import styles from "./podcast-hero.module.css";

/**
 * First screen of the podcast page: the clay avatar at the mic, the tagline
 * as title and the listen buttons, the first platform highlighted.
 */
export function PodcastHero({
  podcast,
  locale,
}: {
  podcast: ResolvedPodcast;
  locale: AppLocale;
}) {
  const t = useTranslations("PodcastPage");
  return (
    <section className={styles.hero}>
      <div className={styles.inner}>
        <Image
          src="/avatars/mic.webp"
          width={1400}
          height={933}
          alt={t("avatarMicAlt")}
          sizes="(max-width: 760px) 94vw, 50vw"
          preload
          className={styles.avatar}
        />
        <div className={styles.text}>
          <p className={styles.eyebrow}>{t("heading")}</p>
          <h1 className={styles.title} lang={langAttr(podcast.tagline, locale)}>
            {podcast.tagline.text}
          </h1>
          <p className={styles.intro} lang={langAttr(podcast.intro, locale)}>
            {podcast.intro.text}
          </p>
          <ul className={styles.listen} aria-label={t("listenOn")}>
            {podcast.listen.map((link, index) => (
              <li key={link.platform}>
                <ExternalLink
                  href={link.url}
                  className={index === 0 ? styles.primary : styles.platform}
                >
                  {index === 0 ? <PlayIcon size={14} /> : null}
                  {t(`platforms.${link.platform}`)}
                </ExternalLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
