import { getTranslations } from "next-intl/server";
import { OrgMark } from "@/components/ui/org-mark";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedExperience } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import { ExperienceStripLink } from "./experience-explorer";
import styles from "./experience-strip.module.css";

/** The logos above the cards of a phone: one anchor per entry, by group. */
export async function ExperienceStrip({
  groups,
  locale,
}: {
  groups: ReadonlyArray<{ label: string; entries: ResolvedExperience[] }>;
  locale: AppLocale;
}) {
  const t = await getTranslations("ExperiencePage");
  return (
    <nav className={styles.strip} aria-label={t("strip")}>
      {groups.map(({ label, entries }) => (
        <ol key={label} className={styles.group} aria-label={label}>
          {entries.map((entry) => (
            <li key={entry.slug}>
              <ExperienceStripLink slug={entry.slug} className={styles.link}>
                <OrgMark mark={entry} size="strip" />
                <span
                  className={styles.name}
                  lang={langAttr(entry.org, locale)}
                >
                  {entry.org.text}
                </span>
              </ExperienceStripLink>
            </li>
          ))}
        </ol>
      ))}
    </nav>
  );
}
