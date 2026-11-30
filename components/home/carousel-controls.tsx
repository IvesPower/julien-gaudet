"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import styles from "./poster-carousel.module.css";

const noop = () => () => {};

/** Index of the item whose centre is nearest the track's centre. */
function centredIndex(track: HTMLElement): number {
  const box = track.getBoundingClientRect();
  const centre = box.left + box.width / 2;
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  Array.from(track.children).forEach((item, index) => {
    const rect = item.getBoundingClientRect();
    const distance = Math.abs(rect.left + rect.width / 2 - centre);
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}

/**
 * Previous / next arrows and dots for a horizontal scroll-snap track. Rendered
 * only once hydrated: without JavaScript the track still scrolls natively.
 */
export function CarouselControls({
  trackId,
  count,
}: {
  trackId: string;
  count: number;
}) {
  const t = useTranslations("HomePage");
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = document.getElementById(trackId);
    if (!track) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => setActive(centredIndex(track));
    // `scrollend` where supported, else a short debounce of `scroll`.
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(update, 100);
    };
    track.addEventListener("scrollend", update);
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      track.removeEventListener("scrollend", update);
      track.removeEventListener("scroll", onScroll);
    };
  }, [trackId]);

  const go = useCallback(
    (index: number) => {
      const item = document.getElementById(trackId)?.children[index];
      if (!item) return;
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      item.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "nearest",
        inline: "center",
      });
      setActive(index);
    },
    [trackId],
  );

  if (!hydrated) return null;
  // `aria-disabled` rather than `disabled`: a disabled button drops the
  // keyboard focus to <body> when the end of the track is reached.
  return (
    <div className={styles.controls}>
      <button
        type="button"
        className={styles.arrow}
        aria-label={t("previousPoster")}
        aria-disabled={active === 0}
        onClick={() => {
          if (!(active === 0)) go(active - 1);
        }}
      >
        <span aria-hidden="true">←</span>
      </button>
      <div className={styles.dots} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <span
            key={index}
            className={index === active ? styles.dotActive : styles.dot}
          />
        ))}
      </div>
      <button
        type="button"
        className={styles.arrow}
        aria-label={t("nextPoster")}
        aria-disabled={active === count - 1}
        onClick={() => {
          if (!(active === count - 1)) go(active + 1);
        }}
      >
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
