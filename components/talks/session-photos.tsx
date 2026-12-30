"use client";

import { Children, type ReactNode, useState } from "react";
import { useTranslations } from "next-intl";
import { useLayout } from "@/components/ui/use-anchor-panel";
import styles from "./session-photos.module.css";

/** Prints that stick out of the pile, the top one included. */
const VISIBLE = 4;

/**
 * The photos of a session, as a pile of prints. A click on the pile or an
 * arrow brings the next one on top, and it loops. Without JavaScript, every
 * print, one under the other.
 */
export function SessionPhotos({
  credits,
  children,
}: {
  /** The credit of each photo (or null), shown under the pile. */
  credits: ReactNode[];
  /** One server-rendered print per photo, in `credits` order. */
  children: ReactNode;
}) {
  const t = useTranslations("TalksPage");
  const piled = useLayout() !== "static";
  const [shown, setShown] = useState(0);
  const prints = Children.toArray(children);
  const count = prints.length;
  const move = (step: 1 | -1) => setShown((shown + step + count) % count);

  return (
    <div className={styles.media} data-single={piled ? "" : undefined}>
      <div className={styles.pile}>
        {prints.map((print, index) => {
          const depth = (index - shown + count) % count;
          return (
            <div
              // oxlint-disable-next-line react/no-array-index-key -- the photos never change order.
              key={index}
              className={styles.slot}
              data-depth={piled ? Math.min(depth, VISIBLE) : undefined}
              aria-hidden={piled && depth > 0 ? true : undefined}
              style={piled ? { zIndex: count - depth } : undefined}
            >
              {print}
            </div>
          );
        })}
        {/* A shortcut for the pointer, over the pile: the keyboard and screen
            readers have the arrows. */}
        {piled && count > 1 ? (
          <button
            type="button"
            className={styles.shortcut}
            tabIndex={-1}
            aria-hidden="true"
            data-pile-shortcut=""
            style={{ zIndex: count + 1 }}
            onClick={() => move(1)}
          />
        ) : null}
      </div>
      {piled && count > 1 ? (
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.arrow}
            aria-label={t("previousPhoto")}
            onClick={() => move(-1)}
          >
            ←
          </button>
          <span className={styles.counter} aria-live="polite">
            {shown + 1} / {count}
          </span>
          <button
            type="button"
            className={styles.arrow}
            aria-label={t("nextPhoto")}
            onClick={() => move(1)}
          >
            →
          </button>
        </div>
      ) : null}
      {piled && credits[shown] ? (
        <p className={styles.credit}>{credits[shown]}</p>
      ) : null}
    </div>
  );
}
