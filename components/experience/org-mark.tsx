import Image from "next/image";
import type { ResolvedExperience } from "@/lib/content";
import styles from "./org-mark.module.css";

/**
 * The organisation tile: its logo, else its monogram. Decorative: the
 * organisation name is always written next to it.
 */
export function OrgMark({
  entry,
  size,
}: {
  entry: Pick<ResolvedExperience, "logo" | "monogram">;
  size: "rail" | "panel";
}) {
  return (
    <span className={styles[size]} aria-hidden="true">
      {entry.logo ? (
        <span className={styles.logo}>
          <Image
            src={entry.logo}
            alt=""
            fill
            sizes={size === "rail" ? "22px" : "38px"}
          />
        </span>
      ) : (
        <span className={styles.monogram}>{entry.monogram}</span>
      )}
    </span>
  );
}
