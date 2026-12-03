import type { ComponentProps } from "react";
import { useTranslations } from "next-intl";
import styles from "./external-link.module.css";

/**
 * A link to another site: it opens in a new tab, so the visitor keeps this
 * site open, and tells screen readers so.
 */
export function ExternalLink({
  children,
  "aria-label": label,
  ...props
}: Omit<ComponentProps<"a">, "target" | "rel"> & { href: string }) {
  const t = useTranslations("Layout");
  return (
    <a
      {...props}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label ? `${label} ${t("newTab")}` : undefined}
    >
      {children}
      {label ? null : <span className={styles.hint}> {t("newTab")}</span>}
    </a>
  );
}
