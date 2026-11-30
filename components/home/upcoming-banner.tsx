import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import type { ResolvedTalk, ResolvedTalkSession } from "@/lib/content";
import { formatSessionDate } from "@/lib/format-session-date";
import { langAttr } from "@/lib/lang-attr";
import styles from "./upcoming-banner.module.css";

/** The next talk, linked to its session on the talks page. */
export async function UpcomingBanner({
  talk,
  session,
  locale,
}: {
  talk: ResolvedTalk;
  session: ResolvedTalkSession;
  locale: AppLocale;
}) {
  const t = await getTranslations("HomePage");
  const title = session.title ?? talk.title;
  return (
    <Link
      href={{ pathname: "/conferences", hash: session.slug }}
      className={styles.banner}
    >
      <span className={styles.tag}>{t("upcoming")}</span>
      <span>
        <span lang={langAttr(title, locale)}>{title.text}</span>{" "}
        <span className={styles.meta}>
          · {formatSessionDate(session.date, locale)} @{" "}
          <span lang={langAttr(session.place, locale)}>
            {session.place.text}
          </span>
        </span>
      </span>
      <span className={styles.arrow} aria-hidden="true">
        →
      </span>
    </Link>
  );
}
