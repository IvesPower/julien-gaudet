"use client";

import { Children, type ReactNode, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useLayout } from "@/components/ui/use-anchor-panel";
import styles from "./session-photos.module.css";

type Thumb = {
  src: string;
  width: number;
  height: number;
  blurDataURL: `data:image/${string}`;
};

/**
 * The photos of a session. With JavaScript, one photo at a time and, with two
 * photos or more, arrows and a row of thumbnails to pick it; otherwise every
 * photo, stacked.
 */
export function SessionPhotos({
  thumbs,
  credits,
  children,
}: {
  thumbs: Thumb[];
  /** The credit of each photo (or null), shown with the thumbnails. */
  credits: ReactNode[];
  /** One server-rendered figure per photo, in `thumbs` order. */
  children: ReactNode;
}) {
  const t = useTranslations("TalksPage");
  const single = useLayout() !== "static";
  const [shown, setShown] = useState(0);
  const photos = Children.toArray(children);
  const isFirst = shown === 0;
  const isLast = shown === thumbs.length - 1;

  return (
    <div className={styles.media} data-single={single ? "" : undefined}>
      <div className={styles.photos}>
        {photos.map((photo, index) => (
          <div
            key={thumbs[index]?.src ?? index}
            hidden={single && index !== shown}
          >
            {photo}
          </div>
        ))}
        {/* aria-disabled keeps the focus on the arrow that reaches an end. */}
        {single && thumbs.length > 1 ? (
          <>
            <button
              type="button"
              className={styles.previous}
              aria-label={t("previousPhoto")}
              aria-disabled={isFirst}
              onClick={() => {
                if (!isFirst) setShown(shown - 1);
              }}
            >
              ←
            </button>
            <button
              type="button"
              className={styles.next}
              aria-label={t("nextPhoto")}
              aria-disabled={isLast}
              onClick={() => {
                if (!isLast) setShown(shown + 1);
              }}
            >
              →
            </button>
          </>
        ) : null}
      </div>
      {single && (thumbs.length > 1 || credits[shown]) ? (
        <div className={styles.aside}>
          {thumbs.length > 1 ? (
            <div className={styles.thumbs}>
              {thumbs.map((thumb, index) => (
                <button
                  key={thumb.src}
                  type="button"
                  className={styles.thumb}
                  aria-label={t("photo", {
                    n: index + 1,
                    total: thumbs.length,
                  })}
                  aria-current={index === shown ? "true" : undefined}
                  onClick={() => setShown(index)}
                >
                  <Image
                    src={thumb.src}
                    width={thumb.width}
                    height={thumb.height}
                    alt=""
                    sizes="56px"
                    style={{ objectFit: "cover" }}
                    placeholder={thumb.blurDataURL}
                  />
                </button>
              ))}
            </div>
          ) : null}
          {credits[shown] ? (
            <p className={styles.credit}>{credits[shown]}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
