import { getTranslations } from "next-intl/server";
import { PhoneStrip } from "@/components/ui/phone-strip";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedExperience } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";

/** The logos above the cards of a phone, under the name of their group. */
export async function ExperienceStrip({
  groups,
  locale,
}: {
  groups: ReadonlyArray<{ label: string; entries: ResolvedExperience[] }>;
  locale: AppLocale;
}) {
  const t = await getTranslations("ExperiencePage");
  return (
    <PhoneStrip
      label={t("strip")}
      groups={groups.map(({ label, entries }) => ({
        id: label,
        label,
        items: entries.map((entry) => ({
          slug: entry.slug,
          mark: entry,
          name: entry.org.text,
          lang: langAttr(entry.org, locale),
        })),
      }))}
    />
  );
}
