import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedTalk } from "@/lib/content";
import { formatSessionDate } from "@/lib/format-session-date";
import { langAttr } from "@/lib/lang-attr";
import { TalkSession } from "./talk-session";
import { SessionChip, SessionItem } from "./talks-explorer";
import styles from "./talk-article.module.css";

/**
 * A talk: its title, the chips to pick a session (with JavaScript only), its
 * abstract, then each session it was given in.
 */
export async function TalkArticle({
  talk,
  index,
  locale,
}: {
  talk: ResolvedTalk;
  /** Position of the talk in the rail. */
  index: number;
  locale: AppLocale;
}) {
  const t = await getTranslations({ locale, namespace: "TalksPage" });
  return (
    <article id={talk.slug} className={styles.talk}>
      <h3 className={styles.title} lang={langAttr(talk.title, locale)}>
        {talk.title.text}
      </h3>
      <p className={styles.chipsLabel}>
        {t("sessionsLabel", { count: talk.sessions.length })}
      </p>
      <ul className={styles.chips} aria-label={t("sessions")}>
        {talk.sessions.map((session, sessionIndex) => (
          <li key={session.slug}>
            <SessionChip
              talk={index}
              session={sessionIndex}
              className={styles.chip}
            >
              {/* One span: a flex item would trim the spaces around "·". */}
              <span>
                <span lang={langAttr(session.event, locale)}>
                  {session.event.text}
                </span>
                {" · "}
                <time dateTime={session.date}>
                  {formatSessionDate(session.date, locale, { time: false })}
                </time>
              </span>
            </SessionChip>
          </li>
        ))}
      </ul>
      <p className={styles.abstract} lang={langAttr(talk.abstract, locale)}>
        {talk.abstract.text}
      </p>
      <ol className={styles.sessions}>
        {talk.sessions.map((session, sessionIndex) => (
          <SessionItem
            key={session.slug}
            talk={index}
            session={sessionIndex}
            className={styles.session}
          >
            <TalkSession session={session} locale={locale} />
          </SessionItem>
        ))}
      </ol>
    </article>
  );
}
