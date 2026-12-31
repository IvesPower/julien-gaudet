import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { PhotoFigure } from "@/components/photo/photo-figure";
import {
  PhotoControls,
  PhotoProgress,
} from "@/components/photo/photo-controls";
import { PhotoFrameLoader } from "@/components/photo/photo-loader";
import { PhotoFullPage } from "@/components/photo/photo-full-page";
import { PhotoRail } from "@/components/photo/photo-rail";
import { PhotoExplorer, PhotoItem } from "@/components/photo/photo-selection";
import { getPhotos, getProfile } from "@/lib/content";
import { EARLY_PHOTO_SCRIPT } from "@/lib/early-photo";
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
  const ids = photos.map((photo) => photo.id);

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
    <PhotoExplorer ids={ids} className={styles.page}>
      <div className={styles.side}>
        <h1 className={styles.title}>{t("heading")}</h1>
        <p className={styles.intro}>{t("intro")}</p>
        <PhotoRail
          className={styles.railColumn}
          thumbnails={photos.map((photo) => ({
            id: photo.id,
            title: photo.caption?.text ?? photo.alt,
            image: (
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
            ),
          }))}
        />
      </div>
      <section aria-label={t("current")} className={styles.panel}>
        <ol className={styles.photos}>
          {photos.map((photo) => (
            <PhotoItem key={photo.id} id={photo.id} className={styles.item}>
              <PhotoFigure photo={photo} locale={locale} />
            </PhotoItem>
          ))}
        </ol>
        {/* Right after the list, which it reads. */}
        <script dangerouslySetInnerHTML={{ __html: EARLY_PHOTO_SCRIPT }} />
        <div className={styles.loader}>
          <PhotoFrameLoader />
        </div>
        <PhotoProgress className={styles.progress} />
      </section>
      <PhotoControls className={styles.controls}>
        {instagram}
        <p className={styles.copyright}>{t("copyright")}</p>
      </PhotoControls>
      <PhotoFullPage
        photos={photos.map((photo) => ({
          id: photo.id,
          src: photo.src,
          width: photo.width,
          height: photo.height,
          alt: photo.alt,
        }))}
      />
      <div className={styles.listFooter}>
        {instagram}
        <p className={styles.copyright}>{t("copyright")}</p>
      </div>
    </PhotoExplorer>
  );
}
