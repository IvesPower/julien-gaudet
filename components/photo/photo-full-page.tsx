"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { formatCounter } from "@/lib/panel-nav";
import { dismissSwipe, swipeStep } from "@/lib/photo-rail";
import { PlayPauseButton, StepButton } from "./photo-controls";
import { usePhotoSelection } from "./photo-selection";
import styles from "./photo-full-page.module.css";

/**
 * The shown photo in a full-window <dialog> (modal: focus kept inside,
 * Escape closes, the page behind is inert and does not scroll). Its image
 * reuses the shown figure's optimised `srcset` at the window's width.
 */
export function PhotoFullPage() {
  const t = useTranslations("PhotoPage");
  const { enhanced, currentId, order, position, advance, fullPage } =
    usePhotoSelection();
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const { open, close } = fullPage;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open]);

  // The page behind keeps still while the full page is open.
  useEffect(() => {
    if (!open) return undefined;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [open]);

  // The shown photo, at the window's width (same optimised URLs).
  useEffect(() => {
    const target = image.current;
    const source = document.getElementById(currentId)?.querySelector("img");
    if (!open || !target || !source) return;
    target.sizes = "100vw";
    target.srcset = source.srcset;
    target.src = source.src;
    target.alt = source.alt;
  }, [open, currentId]);

  // A finger: sideways changes the photo, downwards closes.
  useEffect(() => {
    const element = dialog.current;
    if (!element) return undefined;
    let start: { id: number; x: number; y: number } | null = null;
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const onUp = (event: PointerEvent) => {
      if (!start || event.pointerId !== start.id) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      start = null;
      if (dismissSwipe(dx, dy)) {
        close();
        return;
      }
      const step = swipeStep(dx, dy);
      if (step !== 0) advance(step, "visitor");
    };
    const onCancel = () => {
      start = null;
    };
    // A click beside the photo (the dialog or its stage) closes; the
    // keyboard has Escape and the × button.
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      // The second click of a double-click that opened the full page.
      if (event.detail > 1) return;
      if (
        target === element ||
        (target instanceof HTMLElement && target.dataset.stage !== undefined)
      ) {
        close();
      }
    };
    element.addEventListener("click", onClick);
    element.addEventListener("pointerdown", onDown);
    element.addEventListener("pointerup", onUp);
    element.addEventListener("pointercancel", onCancel);
    return () => {
      element.removeEventListener("click", onClick);
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointerup", onUp);
      element.removeEventListener("pointercancel", onCancel);
    };
  }, [advance, close]);

  if (!enhanced) return null;
  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label={t("fullPageLabel")}
      onClose={close}
    >
      <div className={styles.stage} data-stage="">
        {/* A plain <img>: it takes the shown figure's next/image srcset. */}
        {/* oxlint-disable-next-line nextjs/no-img-element */}
        <img ref={image} alt="" className={styles.image} />
      </div>
      <button
        type="button"
        className={styles.close}
        aria-label={t("closeFullPage")}
        onClick={close}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      <div className={styles.bar}>
        <PlayPauseButton className={styles.button} />
        <StepButton step={-1} label={t("previous")} className={styles.button}>
          ←
        </StepButton>
        <span className={styles.counter}>
          {formatCounter(position, order.length)}
        </span>
        <StepButton step={1} label={t("next")} className={styles.button}>
          →
        </StepButton>
      </div>
    </dialog>
  );
}
