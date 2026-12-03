"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { formatCounter } from "@/lib/panel-nav";
import { usePhotoSelection } from "./photo-selection";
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

/**
 * The bar beside the caption: Random, the counter, ← and →, then
 * `children` (Instagram, ©).
 */
export function PhotoControls({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslations("PhotoPage");
  const { order, position, enhanced, chooseRandom } = usePhotoSelection();
  if (!enhanced) return null;
  return (
    <div className={className}>
      {children}
      <button
        type="button"
        className={styles.arrow}
        aria-label={t("random")}
        onClick={chooseRandom}
      >
        <DieIcon />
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
