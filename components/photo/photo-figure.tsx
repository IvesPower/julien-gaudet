import type { ReactNode } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedPhoto } from "@/lib/content";
import { formatExif } from "@/lib/format-exif";
import { langAttr } from "@/lib/lang-attr";
import { photoMeta } from "@/lib/photo-meta";
import { PhotoLoader } from "./photo-loader";
import styles from "./photo-figure.module.css";
import { ExternalLink } from "@/components/ui/external-link";

/** Renders the credit name as a link, or as plain text without a URL. */
const creditLink = (url: string | undefined) => (chunks: ReactNode) =>
  url ? <ExternalLink href={url}>{chunks}</ExternalLink> : chunks;

/**
 * One photo, uncropped, with its anchor (the photo id) and its caption:
 * title, place and date, shooting data, credit.
 */
export async function PhotoFigure({
  photo,
  locale,
}: {
  photo: ResolvedPhoto;
  locale: AppLocale;
}) {
  const t = await getTranslations("PhotoPage");
  const exif = formatExif(photo.exif, locale);
  const { place, date } = photoMeta(photo, locale);

  return (
    <figure id={photo.id} className={styles.figure}>
      <div className={styles.stage}>
        <Image
          src={photo.src}
          width={photo.width}
          height={photo.height}
          alt={photo.alt}
          quality={90}
          // The tiny preview as it is, which the browser smooths when it
          // stretches it. `placeholder="blur"` adds an SVG blur filter, whose
          // first drawing froze the page and the header's pill.
          placeholder={photo.blurDataURL}
          // Also sizes the preview: it stays inside the photo.
          style={{ objectFit: "contain" }}
          // The page stops widening at --page-max: the photo is then 1220 px.
          sizes="(min-width: 1472px) 1220px, (min-width: 761px) calc(100vw - 252px), 100vw"
        />
        <PhotoLoader id={photo.id} />
      </div>
      <figcaption className={styles.caption}>
        {photo.caption ? (
          <p className={styles.title} lang={langAttr(photo.caption, locale)}>
            {photo.caption.text}
          </p>
        ) : null}
        {place || date ? (
          <p className={styles.meta}>
            {place ? (
              <span lang={langAttr(place, locale)}>{place.text}</span>
            ) : null}
            {place && date ? " · " : null}
            {date ? <time dateTime={date.iso}>{date.text}</time> : null}
          </p>
        ) : null}
        {exif ? <p className={styles.meta}>{exif}</p> : null}
        {photo.credit ? (
          <p className={styles.meta}>
            {t.rich("credit", {
              name: photo.credit,
              link: creditLink(photo.creditUrl),
            })}
          </p>
        ) : null}
      </figcaption>
    </figure>
  );
}
