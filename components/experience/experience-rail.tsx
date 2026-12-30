import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedExperience } from "@/lib/content";
import { formatPeriod } from "@/lib/format-period";
import { langAttr } from "@/lib/lang-attr";
import { ExperienceRailLink, ExperienceRailPill } from "./experience-explorer";
import styles from "./experience-rail.module.css";
import { OrgMark } from "@/components/ui/org-mark";

/**
 * The timeline rail: one anchor link per entry, in foldable groups.
 * Without JavaScript it is a table of contents, which folds too.
 */
export async function ExperienceRail({
  groups,
  locale,
}: {
  groups: ReadonlyArray<{ label: string; entries: ResolvedExperience[] }>;
  locale: AppLocale;
}) {
  const t = await getTranslations("ExperiencePage");
  return (
    <nav className={styles.rail} aria-label={t("rail")}>
      <ExperienceRailPill>
        {groups.map(({ label, entries }) => (
          <details key={label} open>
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
              {label}
              <span className={styles.count}>{entries.length}</span>
            </summary>
            <ol className={styles.list}>
              {entries.map((entry) => (
                <li key={entry.slug}>
                  <ExperienceRailLink slug={entry.slug} className={styles.item}>
                    <OrgMark mark={entry} size="rail" />
                    <span className={styles.text}>
                      <span className={styles.when}>
                        {formatPeriod(
                          entry.start,
                          entry.end,
                          locale,
                          t("present"),
                        )}
                      </span>
                      <span
                        className={styles.title}
                        lang={langAttr(entry.role, locale)}
                      >
                        {entry.role.text}
                      </span>
                      <span
                        className={styles.org}
                        lang={langAttr(entry.org, locale)}
                      >
                        {entry.org.text}
                      </span>
                    </span>
                  </ExperienceRailLink>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </ExperienceRailPill>
    </nav>
  );
}
