import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./editing-card.module.css";

/** Glass card to the projects page: the tools were built for the podcast. */
export function EditingCard() {
  const t = useTranslations("PodcastPage");
  return (
    <Link href="/projets" className={styles.card}>
      <span>
        <span className={styles.title}>{t("editing")}</span>{" "}
        <span className={styles.text}>{t("editingText")}</span>
      </span>
      <span className={styles.arrow} aria-hidden="true">
        →
      </span>
    </Link>
  );
}
