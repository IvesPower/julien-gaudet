import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import type { ResolvedPoster } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import styles from "./poster-carousel.module.css";
import { PosterIcon } from "./poster-icon";
import { PosterStack } from "./poster-stack";

/** One poster: a link to its section, named by its title. */
function PosterCard({
  poster,
  label,
  locale,
}: {
  poster: ResolvedPoster;
  label: string;
  locale: AppLocale;
}) {
  return (
    <Link
      href={poster.href}
      className={styles.poster}
      data-section={poster.section}
      aria-label={label}
      draggable={false}
    >
      {poster.image ? (
        <Image
          src={poster.image.src}
          width={poster.image.width}
          height={poster.image.height}
          alt=""
          sizes="(max-width: 760px) 70vw, 340px"
          draggable={false}
          placeholder={poster.image.blurDataURL ? "blur" : "empty"}
          blurDataURL={poster.image.blurDataURL}
          className={poster.fit === "contain" ? styles.logo : styles.cover}
        />
      ) : null}
      {poster.fit === "cover" && poster.image ? (
        <span className={styles.scrim} aria-hidden="true" />
      ) : null}
      <span className={styles.chip} aria-hidden="true">
        <PosterIcon section={poster.section} />
      </span>
      {poster.covers ? (
        <span className={styles.fan} aria-hidden="true">
          {poster.covers.map((cover) => (
            <Image
              key={cover.src}
              src={cover.src}
              width={cover.width}
              height={cover.height}
              alt=""
              sizes="140px"
              draggable={false}
            />
          ))}
        </span>
      ) : null}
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
        <span className={styles.cta} lang={langAttr(poster.cta, locale)}>
          {poster.cta.text} →
        </span>
      </span>
    </Link>
  );
}

/**
 * "Where to start?": one poster per section. Without JavaScript, a row of
 * links that scrolls natively; with it, the mockup's infinite stack.
 */
export async function PosterCarousel({
  posters,
}: {
  posters: ResolvedPoster[];
}) {
  const [t, locale] = await Promise.all([
    getTranslations("HomePage"),
    getLocale(),
  ]);
  const cards = posters.map((poster) => (
    <PosterCard
      key={poster.section}
      poster={poster}
      label={t("posterLabel", { title: poster.title.text })}
      locale={locale}
    />
  ));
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
      <PosterStack
        ids={posters.map((poster) => poster.section)}
        posters={cards}
        list={
          <ol id="poster-track" className={styles.track}>
            {cards.map((card, index) => (
              <li key={posters[index]?.section} className={styles.item}>
                {card}
              </li>
            ))}
          </ol>
        }
      />
    </section>
  );
}
