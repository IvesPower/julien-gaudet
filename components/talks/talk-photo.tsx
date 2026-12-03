import type { ReactNode } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { ResolvedPhoto } from "@/lib/content";
import styles from "./talk-photo.module.css";
import { ExternalLink } from "@/components/ui/external-link";

/** Renders the credit name as a link, or as plain text without a URL. */
const creditLink = (url: string | undefined) => (chunks: ReactNode) =>
  url ? <ExternalLink href={url}>{chunks}</ExternalLink> : chunks;

/** A talk photo, uncropped, with its anchor (the photo id) and its credit. */
export async function TalkPhoto({ photo }: { photo: ResolvedPhoto }) {
  const t = await getTranslations("PhotoPage");
  return (
    <figure id={photo.id} className={styles.figure}>
      <Image
        src={photo.src}
        width={photo.width}
        height={photo.height}
        alt={photo.alt}
        className={styles.image}
        // next/image sizes the blur placeholder from style.objectFit.
        style={{ objectFit: "contain" }}
        quality={90}
        placeholder="blur"
        blurDataURL={photo.blurDataURL}
        sizes="(min-width: 761px) calc(100vw - 420px), 100vw"
      />
      {photo.credit ? (
        <figcaption className={styles.credit}>
          {t.rich("credit", {
            name: photo.credit,
            link: creditLink(photo.creditUrl),
          })}
        </figcaption>
      ) : null}
    </figure>
  );
}
