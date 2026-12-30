import { getTranslations } from "next-intl/server";
import { NavLink } from "@/components/nav-link";
import { NavPill } from "@/components/nav-pill";
import type { StaticPathname } from "@/lib/alternates";
import styles from "./site-header.module.css";

const sections = [
  { href: "/parcours", key: "experience" },
  { href: "/conferences", key: "talks" },
  { href: "/projets", key: "projects" },
  { href: "/photo", key: "photo" },
  { href: "/podcast", key: "podcast" },
  { href: "/recommandations", key: "recommendations" },
] as const satisfies ReadonlyArray<{ href: StaticPathname; key: string }>;

/**
 * Links to the sections: in the floating bar ("bar") or in the phone menu
 * ("menu"), which also lists the legal notice.
 */
export async function SiteNav({ variant }: { variant: "bar" | "menu" }) {
  const t = await getTranslations("Navigation");
  const linkClass = variant === "bar" ? styles.barLink : styles.menuLink;
  const list = (
    <ul className={variant === "bar" ? styles.barLinks : styles.menuLinks}>
      {sections.map(({ href, key }) => (
        <li key={href}>
          <NavLink href={href} className={linkClass}>
            {t(key)}
          </NavLink>
        </li>
      ))}
      {variant === "menu" && (
        <li>
          <NavLink href="/mentions-legales" className={styles.menuLegal}>
            {t("legal")}
          </NavLink>
        </li>
      )}
    </ul>
  );
  return variant === "bar" ? <NavPill>{list}</NavPill> : list;
}
