import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedExperience } from "@/lib/content";
import { formatPeriod } from "@/lib/format-period";
import { langAttr } from "@/lib/lang-attr";
import { OrgMark } from "@/components/ui/org-mark";
import { TagFamilies } from "./tag-families";
import styles from "./experience-entry.module.css";

/** One job or degree, as a rust band and its white detail. */
export async function ExperienceEntry({
  entry,
  locale,
}: {
  entry: ResolvedExperience;
  locale: AppLocale;
}) {
  const t = await getTranslations("ExperiencePage");
  const kind =
    entry.kind === "work" && entry.end === undefined
      ? t("kind.current")
      : t(`kind.${entry.kind}`);
  const label = entry.contract
    ? `${kind} · ${t(`contract.${entry.contract}`)}`
    : kind;
  return (
    <article id={entry.slug} className={styles.entry}>
      <header className={styles.band}>
        <OrgMark mark={entry} size="panel" />
        <p className={styles.kicker}>
          {label} ·{" "}
          <time dateTime={entry.start}>
            {formatPeriod(entry.start, entry.end, locale, t("present"))}
          </time>
        </p>
        <h3 className={styles.role} lang={langAttr(entry.role, locale)}>
          {entry.role.text}
        </h3>
        <p className={styles.place}>
          <span lang={langAttr(entry.org, locale)}>{entry.org.text}</span>
          {entry.place && (
            <>
              {" · "}
              <span lang={langAttr(entry.place, locale)}>
                {entry.place.text}
              </span>
            </>
          )}
        </p>
      </header>
      <div className={styles.detail}>
        <ul className={styles.points}>
          {entry.highlights.map((h) => (
            <li key={h.text} lang={langAttr(h, locale)}>
              {h.text}
            </li>
          ))}
        </ul>
        {entry.tagFamilies.length > 0 && (
          <div className={styles.families}>
            <TagFamilies families={entry.tagFamilies} locale={locale} />
          </div>
        )}
      </div>
    </article>
  );
}
