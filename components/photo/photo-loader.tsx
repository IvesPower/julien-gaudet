"use client";

import { useTranslations } from "next-intl";
import { usePhotoSelection } from "./photo-selection";
import styles from "./photo-loader.module.css";

/**
 * Shown over the stage until the photo is there: before hydration (the
 * frame is already on screen) and while the shown photo loads. Without
 * JavaScript, CSS hides it: the stacked list needs none.
 */
export function PhotoLoader() {
  const t = useTranslations("PhotoPage");
  const { hydrated, enhanced, loaded } = usePhotoSelection();
  return (
    // <output> carries the "status" role: screen readers hear the text.
    <output
      className={styles.loader}
      hidden={hydrated && (!enhanced || loaded)}
    >
      <span className={styles.spinner} aria-hidden="true" />
      <span className={styles.label}>{t("loading")}</span>
    </output>
  );
}
