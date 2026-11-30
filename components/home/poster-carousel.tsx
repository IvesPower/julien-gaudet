import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ResolvedPoster } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import { CarouselControls } from "./carousel-controls";
import styles from "./poster-carousel.module.css";
import { PosterIcon } from "./poster-icon";

const trackId = "poster-track";

/** "Where to start?": one poster per section in a native scroll-snap track. */
export async function PosterCarousel({
  posters,
}: {
  posters: ResolvedPoster[];
}) {
  const [t, locale] = await Promise.all([
    getTranslations("HomePage"),
    getLocale(),
  ]);
  return (
    <section
      id="start"
      className={styles.section}
      aria-labelledby="start-title"
    >
      <div className={styles.header}>
        <h2 id="start-title" className={styles.heading}>
          {t("startHeading")}
        </h2>
        <p className={styles.intro}>{t("startIntro")}</p>
      </div>
      <ol id={trackId} className={styles.track}>
        {posters.map((poster) => (
          <li
            key={poster.section}
            className={styles.item}
            data-section={poster.section}
          >
            <Link
              href={poster.href}
              className={styles.poster}
              aria-label={t("posterLabel", { title: poster.title.text })}
            >
              {poster.image ? (
                <Image
                  src={poster.image.src}
                  width={poster.image.width}
                  height={poster.image.height}
                  alt=""
                  sizes="320px"
                  placeholder={poster.image.blurDataURL ? "blur" : "empty"}
                  blurDataURL={poster.image.blurDataURL}
                  className={
                    poster.fit === "contain" ? styles.logo : styles.cover
                  }
                />
              ) : null}
              {poster.fit === "cover" && poster.image ? (
                <span className={styles.scrim} aria-hidden="true" />
              ) : null}
              <span className={styles.chip} aria-hidden="true">
                <PosterIcon section={poster.section} />
              </span>
              {poster.projectNames ? (
                <span className={styles.body} aria-hidden="true">
                  {poster.projectNames.join("\n")}
                </span>
              ) : null}
              <span className={styles.caption} aria-hidden="true">
                <span className={styles.kicker}>{poster.kicker.text}</span>
                <span className={styles.title}>{poster.title.text}</span>
              </span>
              <span className={styles.panel}>
                <span
                  className={styles.panelTitle}
                  lang={langAttr(poster.title, locale)}
                >
                  {poster.title.text}
                </span>
                <span
                  className={styles.description}
                  lang={langAttr(poster.description, locale)}
                >
                  {poster.description.text}
                </span>
                <span
                  className={styles.cta}
                  lang={langAttr(poster.cta, locale)}
                >
                  {poster.cta.text} →
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <CarouselControls trackId={trackId} count={posters.length} />
    </section>
  );
}
