import { useTranslations } from "next-intl";
import type { ResolvedPodcast } from "@/lib/content";
import { ExternalLink } from "@/components/ui/external-link";
import styles from "./follow-grid.module.css";

/**
 * Where to follow the show: one glass card per network. The handle is part
 * of the link's name, so two cards of the same network stay distinct.
 */
export function FollowGrid({ follow }: { follow: ResolvedPodcast["follow"] }) {
  const t = useTranslations("PodcastPage");
  return (
    <ul className={styles.grid}>
      {follow.map((link) => (
        <li key={link.url}>
          <ExternalLink href={link.url} className={styles.card}>
            <span>
              <span className={styles.network}>
                {t(`networks.${link.network}`)}
              </span>{" "}
              <span className={styles.handle}>{link.handle}</span>
            </span>
            <span className={styles.arrow} aria-hidden="true">
              ↗
            </span>
          </ExternalLink>
        </li>
      ))}
    </ul>
  );
}
