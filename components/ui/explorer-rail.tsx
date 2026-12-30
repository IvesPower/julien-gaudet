import type { ReactNode } from "react";
import { ExplorerRailLink, ExplorerRailPill } from "./explorer";
import styles from "./explorer-rail.module.css";
import { OrgMark } from "./org-mark";

export type RailGroup = {
  id: string;
  label: string;
  /** Language of the label, when it is not the page's. */
  lang?: string;
  items: ReadonlyArray<{
    slug: string;
    mark: { logo?: string; monogram: string };
    when: string;
    title: ReactNode;
    detail: ReactNode;
  }>;
};

/**
 * The menu of Experience and Talks: one anchor link per entry, in foldable
 * groups. Without JavaScript it is a table of contents, which folds too.
 */
export function ExplorerRail({
  label,
  groups,
}: {
  label: string;
  groups: readonly RailGroup[];
}) {
  return (
    <nav className={styles.rail} aria-label={label}>
      <ExplorerRailPill>
        {groups.map((group) => (
          <details key={group.id} open>
            <summary className={styles.group}>
              <svg
                className={styles.chevron}
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
              <span lang={group.lang}>{group.label}</span>
              <span className={styles.count}>{group.items.length}</span>
            </summary>
            <ol className={styles.list}>
              {group.items.map(({ slug, mark, when, title, detail }) => (
                <li key={slug}>
                  <ExplorerRailLink slug={slug} className={styles.item}>
                    <OrgMark mark={mark} size="rail" />
                    <span className={styles.text}>
                      <span className={styles.when}>{when}</span>
                      <span className={styles.title}>{title}</span>
                      <span className={styles.org}>{detail}</span>
                    </span>
                  </ExplorerRailLink>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </ExplorerRailPill>
    </nav>
  );
}
