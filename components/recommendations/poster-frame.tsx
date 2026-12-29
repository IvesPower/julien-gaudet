import Image from "next/image";
import type { ResolvedCover } from "@/lib/recommendations";
import styles from "./poster-frame.module.css";

/** A poster or a cover, whole, in the 2:3 frame shared by all of them. */
export function PosterFrame({
  cover,
  alt,
  sizes,
}: {
  cover: ResolvedCover;
  alt: string;
  sizes: string;
}) {
  const image = { src: cover.src, width: cover.width, height: cover.height };
  return (
    <span className={styles.frame} data-poster="">
      <Image {...image} className={styles.fill} alt="" sizes="32px" />
      <span
        className={
          cover.width * 3 >= cover.height * 2 ? styles.wide : styles.tall
        }
        style={{ aspectRatio: `${cover.width} / ${cover.height}` }}
      >
        <Image
          {...image}
          className={styles.image}
          alt={alt}
          quality={90}
          sizes={sizes}
        />
      </span>
    </span>
  );
}
