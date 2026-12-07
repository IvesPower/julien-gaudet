"use client";

import { useTranslations } from "next-intl";
import { usePhotoSelection } from "./photo-selection";
import styles from "./photo-loader.module.css";

/** A spinner and, for screen readers, "Loading…". */
function Loader({ hidden, className }: { hidden: boolean; className: string }) {
  const t = useTranslations("PhotoPage");
  return (
    // <output> carries the "status" role: screen readers hear the text.
    <output className={className} hidden={hidden}>
      <span className={styles.spinner} aria-hidden="true" />
      <span className={styles.label}>{t("loading")}</span>
    </output>
  );
}

/** Centred over a positioned stage: the full page's photo while it loads. */
export function OverlayLoader({ hidden }: { hidden: boolean }) {
  return <Loader className={styles.onPhoto} hidden={hidden} />;
}

/**
 * Part of a photo: centred on it while it is the shown photo and its image
 * is not there yet. Hidden in the stacked list (no JavaScript).
 */
export function PhotoLoader({ id }: { id: string }) {
  const { enhanced, currentId, loaded } = usePhotoSelection();
  return (
    <Loader
      className={styles.onPhoto}
      hidden={!(enhanced && currentId === id && !loaded)}
    />
  );
}

/**
 * The empty frame's spinner, before hydration: no photo is chosen yet.
 * Without JavaScript, CSS hides it.
 */
export function PhotoFrameLoader() {
  const { hydrated } = usePhotoSelection();
  return <Loader className={styles.onFrame} hidden={hydrated} />;
}
