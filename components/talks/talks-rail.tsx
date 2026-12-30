import { getTranslations } from "next-intl/server";
import { OrgMark } from "@/components/ui/org-mark";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedTalk } from "@/lib/content";
import { formatSessionDate } from "@/lib/format-session-date";
import { langAttr } from "@/lib/lang-attr";
import { TalkRailLink, TalkRailPill } from "./talks-explorer";
import styles from "./talks-rail.module.css";

/**
 * The rail: one anchor link per talk, drawn from its featured session,
 * grouped like the page. Without JavaScript it is a table of contents.
 */
export async function TalksRail({
  groups,
  locale,
}: {
  groups: ReadonlyArray<{
    id: string;
    label: string;
    talks: ReadonlyArray<{ talk: ResolvedTalk; index: number }>;
  }>;
  locale: AppLocale;
}) {
  const t = await getTranslations({ locale, namespace: "TalksPage" });
  return (
    <nav className={styles.rail} aria-label={t("rail")}>
      <span className={styles.line} aria-hidden="true" />
      <TalkRailPill>
        {groups.map(({ id, label, talks }) => (
          <div key={id}>
            <p className={styles.group}>{label}</p>
            <ol className={styles.list}>
              {talks.map(({ talk, index }) => {
                const featured = talk.sessions[talk.featured];
                if (!featured) return null;
                const count = talk.sessions.length;
                return (
                  <li key={talk.slug}>
                    <TalkRailLink
                      index={index}
                      className={talk.upcoming ? styles.itemSoon : styles.item}
                    >
                      <OrgMark mark={featured} size="rail" />
                      <span className={styles.text}>
                        <span className={styles.when}>
                          {formatSessionDate(featured.date, locale)}
                        </span>
                        <span
                          className={styles.title}
                          lang={langAttr(talk.title, locale)}
                        >
                          {talk.title.text}
                        </span>
                        <span className={styles.org}>
                          <span lang={langAttr(featured.event, locale)}>
                            {featured.event.text}
                          </span>
                          {count > 1
                            ? ` · ${t("sessionCount", { count })}`
                            : null}
                        </span>
                      </span>
                    </TalkRailLink>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </TalkRailPill>
    </nav>
  );
}
