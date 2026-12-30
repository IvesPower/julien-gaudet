import type { ComponentType, ReactNode } from "react";
import { OrgMark } from "./org-mark";
import styles from "./phone-cards.module.css";

export type StripGroup = {
  id: string;
  label: string;
  items: ReadonlyArray<{
    slug: string;
    mark: { logo?: string; monogram: string };
    /** Read aloud: the logo is decorative. */
    name: string;
    lang?: string;
  }>;
};

/** The logos above the cards of a phone: one anchor per entry, by group. */
export function PhoneStrip({
  label,
  groups,
  Pill,
  Link,
}: {
  label: string;
  groups: readonly StripGroup[];
  /** The page's own pill and links, which know what is selected. */
  Pill: ComponentType<{ children: ReactNode }>;
  Link: ComponentType<{ slug: string; children: ReactNode }>;
}) {
  return (
    <nav className={styles.strip} aria-label={label}>
      <Pill>
        {groups.map((group) => (
          <div key={group.id} className={styles.group}>
            <p className={styles.label}>{group.label}</p>
            <ol className={styles.logos} aria-label={group.label}>
              {group.items.map(({ slug, mark, name, lang }) => (
                <li key={slug}>
                  <Link slug={slug}>
                    <OrgMark mark={mark} size="strip" />
                    <span className={styles.name} lang={lang}>
                      {name}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </Pill>
    </nav>
  );
}
