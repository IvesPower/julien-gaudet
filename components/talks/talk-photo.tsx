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
 * A talk photo as a print, with its anchor (the photo id). It is always whole:
 * the print takes the photo's shape, within a set height and the room left
 * around the pile (session-photos.module.css). Its credit is on the print in
 * the list; it moves under the pile.
 */
export function TalkPhoto({ photo }: { photo: ResolvedPhoto }) {
  return (
    <figure
      id={photo.id}
      className={styles.figure}
      style={{
        // 16px: the frame on both sides.
        width: `min(100% - var(--print-room), var(--print-height) * ${photo.width / photo.height} + 16px)`,
      }}
    >
      <Image
        src={photo.src}
        width={photo.width}
        height={photo.height}
        alt={photo.alt}
        className={styles.image}
        // next/image sizes and places the preview from these.
        style={{ objectFit: "contain" }}
        quality={90}
        // Not "blur": see photo-figure.tsx.
        placeholder={photo.blurDataURL}
        sizes="(min-width: 1101px) 480px, 300px"
      />
      {photo.credit ? (
        <figcaption className={styles.credit}>
          <TalkPhotoCredit photo={photo} />
        </figcaption>
      ) : null}
    </figure>
  );
}
