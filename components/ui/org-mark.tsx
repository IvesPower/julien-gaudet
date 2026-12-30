import Image from "next/image";
import styles from "./org-mark.module.css";

const logoSizes = { rail: "22px", strip: "32px", panel: "38px" };

/**
 * An organisation or event tile: its logo, else its monogram. Decorative:
 * the name is always written next to it.
 */
export function OrgMark({
  mark,
  size,
}: {
  mark: { logo?: string; monogram: string };
  size: "rail" | "strip" | "panel";
}) {
  return (
    <span className={styles[size]} aria-hidden="true">
      {mark.logo ? (
        <span className={styles.logo}>
          <Image src={mark.logo} alt="" fill sizes={logoSizes[size]} />
        </span>
      ) : (
        <span className={styles.monogram}>{mark.monogram}</span>
      )}
    </span>
  );
}
