import { getTranslations } from "next-intl/server";
import { ExplorerRail } from "@/components/ui/explorer-rail";
import { PhoneStrip } from "@/components/ui/phone-strip";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedTalk } from "@/lib/content";
import { formatSessionDate } from "@/lib/format-session-date";
import { langAttr } from "@/lib/lang-attr";

type MenuProps = { talks: readonly ResolvedTalk[]; locale: AppLocale };

/** The desktop menu: a foldable group per talk, with its sessions. */
export async function TalksRail({ talks, locale }: MenuProps) {
  const t = await getTranslations({ locale, namespace: "TalksPage" });
  return (
    <ExplorerRail
      label={t("rail")}
      groups={talks.map((talk) => ({
        id: talk.slug,
        label: talk.title.text,
        lang: langAttr(talk.title, locale),
        items: talk.sessions.map((session) => {
          const date = formatSessionDate(session.date, locale, { time: false });
          return {
            slug: session.slug,
            mark: session,
            when: session.upcoming ? `${t("upcoming")} · ${date}` : date,
            title: (
              <span lang={langAttr(session.event, locale)}>
                {session.event.text}
              </span>
            ),
            detail: (
              <>
                {t(`formats.${session.format}`)}
                {" · "}
                <span lang={langAttr(session.place, locale)}>
                  {session.place.text}
                </span>
              </>
            ),
          };
        }),
      }))}
    />
  );
}

/** The logos above the cards of a phone, under the title of their talk. */
export async function TalksStrip({ talks, locale }: MenuProps) {
  const t = await getTranslations({ locale, namespace: "TalksPage" });
  return (
    <PhoneStrip
      label={t("strip")}
      groups={talks.map((talk) => ({
        id: talk.slug,
        label: talk.title.text,
        lang: langAttr(talk.title, locale),
        items: talk.sessions.map((session) => ({
          slug: session.slug,
          mark: session,
          name: session.event.text,
          lang: langAttr(session.event, locale),
        })),
      }))}
    />
  );
}
