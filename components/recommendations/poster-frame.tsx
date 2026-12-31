import Image from "next/image";
import type { ResolvedCover } from "@/lib/ranked-film";
import styles from "./poster-frame.module.css";

/** A poster or a cover, whole, in the 2:3 frame shared by all of them. */
export function PosterFrame({
  cover,
  alt,
  sizes,
  first = false,
}: {
  cover: ResolvedCover;
  alt: string;
  sizes: string;
  /** True for the poster on screen on arrival: it loads at once. */
  first?: boolean;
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
          loading={first ? "eager" : "lazy"}
          fetchPriority={first ? "high" : undefined}
        />
      </span>
    </span>
  );
}
