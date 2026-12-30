"use client";

import { useEffect, useMemo, useRef } from "react";
import { getImageProps } from "next/image";
import { useTranslations } from "next-intl";
import { wrapIndex } from "@/lib/photo-order";
import { formatCounter } from "@/lib/panel-nav";
import { dismissSwipe, swipeStep } from "@/lib/photo-rail";
import { PhotoProgress, PlayPauseButton, StepButton } from "./photo-controls";
import { OverlayLoader } from "./photo-loader";
import { usePhotoSelection } from "./photo-selection";
import styles from "./photo-full-page.module.css";

/** What the full page needs to request a photo from the image optimiser. */
export type FullPagePhoto = {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
};

/** The `<img>` props of a photo at the window's width (next/image URLs). */
function fullPageImage(photo: FullPagePhoto) {
  return getImageProps({
    src: photo.src,
    width: photo.width,
    height: photo.height,
    alt: photo.alt,
    sizes: "100vw",
    quality: 90,
    loading: "eager",
  }).props;
}

/**
 * The shown photo in a full-window <dialog> (modal: focus kept inside,
 * Escape closes, the page behind is inert and does not scroll), at the
 * window's width. Each photo gets its own image, invisible until loaded,
 * with a centred loader meanwhile: the previous photo never shows in its
 * place. The next photo of the order is fetched in advance at that size.
 */
export function PhotoFullPage({ photos }: { photos: FullPagePhoto[] }) {
  const t = useTranslations("PhotoPage");
  const { enhanced, currentId, order, position, advance, fullPage } =
    usePhotoSelection();
  const dialog = useRef<HTMLDialogElement>(null);
  const { open, close, loaded, markLoaded } = fullPage;
  const byId = useMemo(
    () => new Map(photos.map((photo) => [photo.id, photo])),
    [photos],
  );
  const shown = byId.get(currentId);
  const nextId = order[wrapIndex(position + 1, order.length)];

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

  // Once the shown photo is there, fetch the next one at the same size.
  useEffect(() => {
    const next = nextId === undefined ? undefined : byId.get(nextId);
    if (!open || !loaded || !next) return;
    const props = fullPageImage(next);
    const preload = new Image();
    preload.sizes = props.sizes ?? "100vw";
    if (props.srcSet) preload.srcset = props.srcSet;
    else preload.src = props.src;
  }, [open, loaded, nextId, byId]);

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
        {open && shown ? (
          // A plain <img> with next/image's props (getImageProps): a new
          // element per photo (key), shown once loaded.
          // oxlint-disable-next-line nextjs/no-img-element
          <img
            key={shown.id}
            {...fullPageImage(shown)}
            alt={shown.alt}
            className={styles.image}
            data-loaded={loaded ? "" : undefined}
            onLoad={() => markLoaded(shown.id)}
            onError={() => markLoaded(shown.id)}
          />
        ) : null}
        <OverlayLoader hidden={!open || loaded} />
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
      {open ? <PhotoProgress className={styles.progress} /> : null}
    </dialog>
  );
}
