import { getTranslations } from "next-intl/server";
import { PhoneStrip } from "@/components/ui/phone-strip";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedTalk } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import { TalkStripLink, TalkStripPill } from "./talks-explorer";

/** The logos above the cards of a phone: a talk's is its featured session's. */
export async function TalksStrip({
  groups,
  locale,
}: {
  groups: ReadonlyArray<{
    id: string;
    label: string;
    talks: ReadonlyArray<{ talk: ResolvedTalk }>;
  }>;
  locale: AppLocale;
}) {
  const t = await getTranslations({ locale, namespace: "TalksPage" });
  return (
    <PhoneStrip
      label={t("strip")}
      Pill={TalkStripPill}
      Link={TalkStripLink}
      groups={groups.map(({ id, label, talks }) => ({
        id,
        label,
        items: talks.flatMap(({ talk }) => {
          const mark = talk.sessions[talk.featured];
          if (!mark) return [];
          const lang = langAttr(talk.title, locale);
          return [{ slug: talk.slug, mark, name: talk.title.text, lang }];
        }),
      }))}
    />
  );
}
