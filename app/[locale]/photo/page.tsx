import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { PhotoFigure } from "@/components/photo/photo-figure";
import {
  PhotoControls,
  PhotoExplorer,
  PhotoItem,
  PhotoRail,
  PhotoRailLink,
} from "@/components/photo/photo-explorer";
import { getPhotos, getProfile } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import styles from "./page.module.css";
import { ExternalLink } from "@/components/ui/external-link";

/** Thumbnail width in the rail (mockup); the height follows the photo. */
const THUMB_WIDTH = 130;

export function generateMetadata({ params }: PageProps<"/[locale]/photo">) {
  return pageMetadata(params, "PhotoPage", "/photo");
}

export default async function Page({ params }: PageProps<"/[locale]/photo">) {
  const locale = await resolveLocale(params);
  const [t, photos, profile] = await Promise.all([
    getTranslations("PhotoPage"),
    getPhotos(locale),
    getProfile(),
  ]);
  const slugs = photos.map((photo) => photo.id);

  const instagram = profile.instagram ? (
    <ExternalLink href={profile.instagram} className={styles.instagram}>
      {t("instagram")}
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
      </svg>
    </ExternalLink>
  ) : null;

  return (
    <PhotoExplorer slugs={slugs} className={styles.page}>
      <div className={styles.side}>
        <h1 className={styles.title}>{t("heading")}</h1>
        <p className={styles.intro}>{t("intro")}</p>
        <PhotoRail
          label={t("rail")}
          previousLabel={t("previous")}
          nextLabel={t("next")}
          className={styles.railColumn}
        >
          {photos.map((photo, index) => (
            <PhotoRailLink
              key={photo.id}
              slug={photo.id}
              label={t("thumb", {
                n: index + 1,
                title: photo.caption?.text ?? photo.alt,
              })}
            >
              <Image
                src={photo.src}
                width={THUMB_WIDTH}
                height={Math.round((THUMB_WIDTH * photo.height) / photo.width)}
                alt=""
                sizes={`${THUMB_WIDTH}px`}
                draggable={false}
                // The exact ratio: a thumbnail keeps its height when it
                // loads, so the selected one stays centred in the rail.
                style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
              />
            </PhotoRailLink>
          ))}
        </PhotoRail>
      </div>
      <section aria-label={t("current")} className={styles.panel}>
        <ol className={styles.photos}>
          {photos.map((photo, index) => (
            <PhotoItem key={photo.id} slug={photo.id} className={styles.item}>
              <PhotoFigure
                photo={photo}
                locale={locale}
                priority={index === 0}
              />
            </PhotoItem>
          ))}
        </ol>
        <PhotoControls
          previousLabel={t("previous")}
          nextLabel={t("next")}
          className={styles.controls}
        >
          {instagram}
          <p className={styles.copyright}>{t("copyright")}</p>
        </PhotoControls>
      </section>
      <div className={styles.listFooter}>
        {instagram}
        <p className={styles.copyright}>{t("copyright")}</p>
      </div>
    </PhotoExplorer>
  );
}
