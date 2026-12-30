import { getTranslations } from "next-intl/server";
import { ExplorerRail } from "@/components/ui/explorer-rail";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedExperience } from "@/lib/content";
import { formatPeriod } from "@/lib/format-period";
import { langAttr } from "@/lib/lang-attr";

/** The timeline menu: jobs, freelance work and education. */
export async function ExperienceRail({
  groups,
  locale,
}: {
  groups: ReadonlyArray<{ label: string; entries: ResolvedExperience[] }>;
  locale: AppLocale;
}) {
  const t = await getTranslations("ExperiencePage");
  return (
    <ExplorerRail
      label={t("rail")}
      groups={groups.map(({ label, entries }) => ({
        id: label,
        label,
        items: entries.map((entry) => ({
          slug: entry.slug,
          mark: entry,
          when: formatPeriod(entry.start, entry.end, locale, t("present")),
          title: (
            <span lang={langAttr(entry.role, locale)}>{entry.role.text}</span>
          ),
          detail: (
            <span lang={langAttr(entry.org, locale)}>{entry.org.text}</span>
          ),
        })),
      }))}
    />
  );
}
