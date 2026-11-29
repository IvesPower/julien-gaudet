import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { SiteNav } from "@/components/site-nav";
import { Link } from "@/i18n/navigation";
import styles from "./site-header.module.css";

const menuId = "mobile-menu";

/**
 * Floating glass header. Under 760 px the sections move to a menu opened by
 * the HTML `popover` attribute: no JavaScript involved.
 */
export async function SiteHeader() {
  const t = await getTranslations("Navigation");
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link href="/" className={styles.monogram} aria-label={t("monogram")}>
          JG
        </Link>
        <nav aria-label={t("label")} className={styles.nav}>
          <SiteNav variant="bar" />
          <span className={styles.divider} aria-hidden="true" />
          <LocaleSwitcher />
        </nav>
        <Link
          href={{ pathname: "/", hash: "contact" }}
          className={styles.contact}
        >
          {t("contact")}
        </Link>
        <button
          type="button"
          popoverTarget={menuId}
          aria-label={t("menu")}
          className={styles.burger}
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
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </div>
      <nav
        id={menuId}
        popover="auto"
        aria-label={t("menuLabel")}
        className={styles.menu}
      >
        <SiteNav variant="menu" />
      </nav>
    </header>
  );
}
