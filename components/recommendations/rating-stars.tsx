import { useTranslations } from "next-intl";
import { formatStars } from "@/lib/letterboxd-feed";
import styles from "./picks.module.css";

/** Stars for the eye, "4.5 out of 5" for screen readers. */
export function RatingStars({ rating }: { rating: number }) {
  const t = useTranslations("RecommendationsPage");
  return (
    <span className={styles.stars}>
      <span aria-hidden="true">{formatStars(rating)}</span>
      <span className={styles.visuallyHidden}>{t("rating", { rating })}</span>
    </span>
  );
}
