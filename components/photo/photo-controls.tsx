"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { formatCounter } from "@/lib/panel-nav";
import { usePhotoSelection } from "./photo-selection";
import { AUTOPLAY_MS } from "./use-autoplay";
import styles from "./photo-explorer.module.css";

/** ← → or ↑ ↓: the previous or next photo, looping at both ends. */
export function StepButton({
  step,
  label,
  className,
  children,
}: {
  step: -1 | 1;
  label: string;
  className: string;
  children: ReactNode;
}) {
  const { advance } = usePhotoSelection();
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onClick={() => advance(step, "visitor")}
    >
      {children}
    </button>
  );
}

/** A die: the Random button's icon. */
function DieIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="9" cy="9" r="1" fill="currentColor" />
      <circle cx="15" cy="15" r="1" fill="currentColor" />
      <circle cx="15" cy="9" r="1" fill="currentColor" />
      <circle cx="9" cy="15" r="1" fill="currentColor" />
    </svg>
  );
}

/** ⏸ while the slideshow plays, ⏵ while it is off. */
function PlayPauseIcon({ playing }: { playing: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      {playing ? (
        <>
          <rect x="6" y="5" width="4" height="14" rx="1" />
          <rect x="14" y="5" width="4" height="14" rx="1" />
        </>
      ) : (
        <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
      )}
    </svg>
  );
}

/** Play / pause of the slideshow: the page's bar and the full page. */
export function PlayPauseButton({ className }: { className: string }) {
  const t = useTranslations("PhotoPage");
  const { autoplay } = usePhotoSelection();
  return (
    <button
      type="button"
      className={className}
      aria-label={t("autoplay")}
      aria-pressed={autoplay.playing}
      onClick={autoplay.toggle}
    >
      <PlayPauseIcon playing={autoplay.playing} />
    </button>
  );
}

/** Four corners pointing out: the full-page button's icon. */
function ExpandIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

/**
 * The time left before the next photo: a thin line that fills up, held
 * while the slideshow is held, gone while it is off.
 */
export function PhotoProgress({ className }: { className?: string }) {
  const { enhanced, autoplay } = usePhotoSelection();
  if (!enhanced || !autoplay.playing) return null;
  return (
    <div className={`${styles.progress} ${className ?? ""}`} aria-hidden="true">
      <div
        key={autoplay.cycle}
        className={styles.progressFill}
        style={{
          animationDuration: `${AUTOPLAY_MS}ms`,
          animationPlayState: autoplay.paused ? "paused" : "running",
        }}
      />
    </div>
  );
}

/**
 * The bar beside the caption: play / pause, Random, the counter, ← and →,
 * then `children` (Instagram, ©).
 */
export function PhotoControls({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslations("PhotoPage");
  const { order, position, enhanced, chooseRandom, fullPage } =
    usePhotoSelection();
  if (!enhanced) return null;
  return (
    <div className={className}>
      {children}
      <PlayPauseButton className={styles.arrow} />
      <button
        type="button"
        className={styles.arrow}
        aria-label={t("random")}
        onClick={chooseRandom}
      >
        <DieIcon />
      </button>
      <button
        type="button"
        className={styles.arrow}
        aria-label={t("fullPage")}
        onClick={fullPage.show}
      >
        <ExpandIcon />
      </button>
      <span className={styles.counter}>
        {formatCounter(position, order.length)}
      </span>
      <StepButton step={-1} label={t("previous")} className={styles.arrow}>
        ←
      </StepButton>
      <StepButton step={1} label={t("next")} className={styles.arrow}>
        →
      </StepButton>
    </div>
  );
}
