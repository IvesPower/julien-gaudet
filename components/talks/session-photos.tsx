"use client";

import { Children, type ReactNode, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useTalksEnhanced } from "./talks-explorer";
import styles from "./session-photos.module.css";

type Thumb = {
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
};

/**
 * The photos of a session. In the enhanced layout, one photo at a time and,
 * with two photos or more, a row of thumbnails to pick it; otherwise every
 * photo, stacked.
 */
export function SessionPhotos({
  thumbs,
  className,
  children,
}: {
  thumbs: Thumb[];
  className?: string;
  /** One server-rendered figure per photo, in `thumbs` order. */
  children: ReactNode;
}) {
  const t = useTranslations("TalksPage");
  const enhanced = useTalksEnhanced();
  const [shown, setShown] = useState(0);
  const photos = Children.toArray(children);

  return (
    <div className={className}>
      <div className={styles.photos}>
        {photos.map((photo, index) => (
          <div
            key={thumbs[index]?.src ?? index}
            className={styles.photo}
            hidden={enhanced && index !== shown}
          >
            {photo}
          </div>
        ))}
      </div>
      {enhanced && thumbs.length > 1 ? (
        <div className={styles.thumbs}>
          {thumbs.map((thumb, index) => (
            <button
              key={thumb.src}
              type="button"
              className={styles.thumb}
              aria-label={t("photo", { n: index + 1, total: thumbs.length })}
              aria-current={index === shown ? "true" : undefined}
              onClick={() => setShown(index)}
            >
              <Image
                src={thumb.src}
                width={thumb.width}
                height={thumb.height}
                alt=""
                sizes="56px"
                style={{ objectFit: "contain" }}
                placeholder="blur"
                blurDataURL={thumb.blurDataURL}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
