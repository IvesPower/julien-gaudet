import type { ReactNode } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ExternalLink } from "@/components/ui/external-link";
import type { ResolvedPhoto } from "@/lib/content";
import styles from "./talk-photo.module.css";

/** Renders the credit name as a link, or as plain text without a URL. */
const creditLink = (url: string | undefined) => (chunks: ReactNode) =>
  url ? <ExternalLink href={url}>{chunks}</ExternalLink> : chunks;

/** « Photo : <name> », the name linked when the photo has a credit URL. */
export async function TalkPhotoCredit({ photo }: { photo: ResolvedPhoto }) {
  if (!photo.credit) return null;
  const t = await getTranslations("PhotoPage");
  return t.rich("credit", {
    name: photo.credit,
    link: creditLink(photo.creditUrl),
  });
}

/**
 * A talk photo with its anchor (the photo id). In the list it keeps its
 * ratio with its credit underneath; in the panel it covers the dark frame,
 * as in the mockup, and the credit moves next to the thumbnails.
 */
export function TalkPhoto({ photo }: { photo: ResolvedPhoto }) {
  return (
    <figure id={photo.id} className={styles.figure}>
      <Image
        src={photo.src}
        width={photo.width}
        height={photo.height}
        alt={photo.alt}
        className={styles.image}
        // next/image sizes and places the preview from these.
        // Framed a little above the middle: in the panel the bottom of the
        // photo is under the text.
        style={{ objectFit: "cover", objectPosition: "50% 40%" }}
        quality={90}
        // Not "blur": see photo-figure.tsx.
        placeholder={photo.blurDataURL}
        sizes="(min-width: 761px) calc(100vw - 420px), 100vw"
      />
      {photo.credit ? (
        <figcaption className={styles.credit}>
          <TalkPhotoCredit photo={photo} />
        </figcaption>
      ) : null}
    </figure>
  );
}
