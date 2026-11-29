import { getTranslations } from "next-intl/server";
import { NavLink } from "@/components/nav-link";
import styles from "./site-footer.module.css";

/** Legal notice link and copyright; the year is the build year. */
export async function SiteFooter() {
  const [tNav, tFooter] = await Promise.all([
    getTranslations("Navigation"),
    getTranslations("Footer"),
  ]);
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <NavLink href="/mentions-legales" className={styles.legal}>
          {tNav("legal")}
        </NavLink>
        <span className={styles.copyright}>
          {tFooter("copyright", { year: new Date().getFullYear() })}
        </span>
      </div>
    </footer>
  );
}
